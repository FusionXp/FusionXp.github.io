-- Agenda: database for booking appointments (PostgreSQL / Supabase).
-- Run this file first, then seed.sql, in the Supabase SQL editor.
--
-- Main idea: the tables live in the "private" schema, which the public API cannot see.
-- The website can only call the functions at the end of this file.
-- The reason for the visit is never asked or stored.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------- tables ----------

create table private.services (
  id integer primary key,
  name text not null check (char_length(name) between 2 and 60),
  minutes integer not null check (minutes between 10 and 240),
  price_cents integer not null check (price_cents >= 0)
);

-- weekday: 0 is Sunday, 6 is Saturday.
create table private.work_hours (
  weekday integer not null check (weekday between 0 and 6),
  start_time time not null,
  primary key (weekday, start_time)
);

create table private.appointments (
  id bigint generated always as identity primary key,
  request_id uuid not null unique,
  code text not null unique,
  starts_at timestamptz not null,
  service_id integer not null references private.services (id),
  mode text not null check (mode in ('office', 'online')),
  patient_name text not null check (char_length(patient_name) between 3 and 80),
  phone text not null check (phone ~ '^09[0-9]{8}$'),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'attended', 'missed', 'cancelled')),
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Two active appointments can never have the same hour, even if two people book at the same second.
create unique index one_appointment_per_hour on private.appointments (starts_at)
  where status <> 'cancelled';

create table private.blocked_hours (
  starts_at timestamptz primary key
);

-- Who can open the panel.
create table private.staff (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- What was done in the panel and when, to notice strange access.
create table private.activity (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  action text not null,
  appointment_id bigint,
  created_at timestamptz not null default now()
);

-- Used to slow down people who send too many requests.
create table private.request_log (
  visitor text not null,
  action text not null,
  created_at timestamptz not null default now()
);

create index request_log_by_visitor on private.request_log (action, visitor, created_at);

create table private.settings (
  only_row boolean primary key default true check (only_row),
  visitor_salt text not null default gen_random_uuid()::text
);

insert into private.settings default values;

-- Second lock: even if someone exposes the schema by mistake, no row can be read.
alter table private.services enable row level security;
alter table private.work_hours enable row level security;
alter table private.appointments enable row level security;
alter table private.blocked_hours enable row level security;
alter table private.staff enable row level security;
alter table private.activity enable row level security;
alter table private.request_log enable row level security;
alter table private.settings enable row level security;

-- ---------- internal helpers ----------

create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Guayaquil')::date;
$$;

-- The IP address is never stored, only a salted hash of it.
create function private.get_visitor() returns text
language plpgsql set search_path = '' as $$
declare
  headers json := nullif(current_setting('request.headers', true), '')::json;
  ip text;
  salt text;
begin
  ip := coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-forwarded-for', 'unknown');
  select visitor_salt into salt from private.settings;
  return encode(sha256(convert_to(ip || salt, 'UTF8')), 'hex');
end;
$$;

-- Counts one more request and stops the visitor who passed the limit.
create function private.count_request(p_action text, p_limit integer, p_window interval) returns void
language plpgsql set search_path = '' as $$
declare
  this_visitor text := private.get_visitor();
begin
  perform pg_advisory_xact_lock(hashtext(p_action || this_visitor));
  if (select count(*) from private.request_log
      where action = p_action and visitor = this_visitor and created_at > now() - p_window) >= p_limit
  then
    raise exception 'TOO_MANY_REQUESTS';
  end if;
  delete from private.request_log where created_at < now() - interval '2 days';
  insert into private.request_log (visitor, action) values (this_visitor, p_action);
end;
$$;

-- Removes line breaks and hidden characters, and repeated spaces.
create function private.clean_text(value text) returns text
language sql immutable set search_path = '' as $$
  select trim(regexp_replace(
    regexp_replace(coalesce(value, ''), '[\u0001-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]', ' ', 'g'),
    '\s+', ' ', 'g'));
$$;

create function private.require_staff() returns void
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from private.staff where user_id = auth.uid()) then
    raise exception 'NOT_ALLOWED';
  end if;
end;
$$;

create function private.save_activity(p_action text, p_appointment_id bigint) returns void
language sql set search_path = '' as $$
  insert into private.activity (user_id, action, appointment_id) values (auth.uid(), p_action, p_appointment_id);
$$;

-- Every working hour between two dates.
create function private.list_hours(p_from date, p_to date) returns setof timestamptz
language sql stable set search_path = '' as $$
  select (day::date + w.start_time) at time zone 'America/Guayaquil'
  from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') day
  join private.work_hours w on w.weekday = extract(dow from day)
  order by 1;
$$;

-- What the patient can see of an appointment. The name and the phone are not included.
create function private.appointment_to_patient(p_code text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'code', a.code, 'starts_at', a.starts_at, 'service', s.name,
    'minutes', s.minutes, 'mode', a.mode, 'status', a.status
  )
  from private.appointments a join private.services s on s.id = a.service_id
  where a.code = p_code;
$$;

-- ---------- functions for patients ----------

create function public.get_services() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'name', name, 'minutes', minutes, 'price_cents', price_cents
  ) order by id), '[]'::jsonb)
  from private.services;
$$;

-- The next 21 days. It only says if an hour is free, never who has it or why it is taken.
create function public.get_hours() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'starts_at', h.starts_at,
    'is_free', not exists (
      select 1 from private.appointments a where a.starts_at = h.starts_at and a.status <> 'cancelled'
    ) and not exists (
      select 1 from private.blocked_hours b where b.starts_at = h.starts_at
    )
  ) order by h.starts_at), '[]'::jsonb)
  from private.list_hours(private.today() + 1, private.today() + 21) h (starts_at);
$$;

create function public.book_appointment(
  p_request_id uuid,
  p_starts_at timestamptz,
  p_service_id integer,
  p_mode text,
  p_patient_name text,
  p_phone text,
  p_consent boolean
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  clean_name text := private.clean_text(p_patient_name);
  new_code text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  old_code text;
begin
  -- The same request sent twice (double tap, bad connection) is only one appointment.
  select code into old_code from private.appointments where request_id = p_request_id;
  if found then return private.appointment_to_patient(old_code); end if;

  if p_request_id is null
    or p_consent is not true
    or p_starts_at is null
    or p_mode is null or p_mode not in ('office', 'online')
    or char_length(clean_name) not between 3 and 80
    or p_phone is null or p_phone !~ '^09[0-9]{8}$'
    or not exists (select 1 from private.services where id = p_service_id)
  then
    raise exception 'INVALID_APPOINTMENT';
  end if;

  if p_starts_at not in (select private.list_hours(private.today() + 1, private.today() + 21)) then
    raise exception 'INVALID_HOUR';
  end if;

  perform private.count_request('book', 5, interval '1 day');

  -- Booking and blocking wait for each other.
  perform pg_advisory_xact_lock(hashtext('agenda'));
  if (select count(*) from private.appointments where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'TOO_MANY_REQUESTS';
  end if;
  if exists (select 1 from private.blocked_hours where starts_at = p_starts_at) then
    raise exception 'HOUR_TAKEN';
  end if;

  insert into private.appointments (request_id, code, starts_at, service_id, mode, patient_name, phone)
  values (p_request_id, new_code, p_starts_at, p_service_id, p_mode, clean_name, p_phone);

  return private.appointment_to_patient(new_code);
exception
  when unique_violation then raise exception 'HOUR_TAKEN';
end;
$$;

-- A wrong code answers null instead of an error: an error would undo the request count,
-- and then somebody could try codes without a limit.
create function public.find_appointment(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.count_request('code', 10, interval '15 minutes');
  return private.appointment_to_patient(upper(p_code));
end;
$$;

create function public.cancel_appointment(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.count_request('code', 10, interval '15 minutes');
  update private.appointments set status = 'cancelled'
    where code = upper(p_code) and status in ('pending', 'confirmed') and starts_at > now() + interval '12 hours';
  return private.appointment_to_patient(upper(p_code));
end;
$$;

-- ---------- functions for the panel (they all check private.staff) ----------

create function public.start_panel() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_staff();
  -- Personal data is not kept forever.
  delete from private.appointments
    where starts_at < now() - interval '180 days'
      or (status = 'cancelled' and starts_at < now() - interval '30 days');
  delete from private.blocked_hours where starts_at < now() - interval '30 days';
  delete from private.activity where created_at < now() - interval '365 days';
  perform private.save_activity('sign_in', null);
end;
$$;

create function public.get_agenda(p_from date, p_to date) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_staff();
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 31 then
    raise exception 'INVALID_DATES';
  end if;
  return jsonb_build_object(
    'hours', (
      select coalesce(jsonb_agg(h), '[]'::jsonb) from private.list_hours(p_from, p_to) h
    ),
    'blocked', (
      select coalesce(jsonb_agg(b.starts_at), '[]'::jsonb) from private.blocked_hours b
      where (b.starts_at at time zone 'America/Guayaquil')::date between p_from and p_to
    ),
    'appointments', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'starts_at', a.starts_at, 'service', s.name, 'mode', a.mode,
        'patient_name', a.patient_name, 'phone', a.phone, 'status', a.status
      ) order by a.starts_at, a.id), '[]'::jsonb)
      from private.appointments a join private.services s on s.id = a.service_id
      where (a.starts_at at time zone 'America/Guayaquil')::date between p_from and p_to
    )
  );
end;
$$;

create function public.set_appointment_status(p_id bigint, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_staff();
  if p_status is null or p_status not in ('pending', 'confirmed', 'attended', 'missed', 'cancelled') then
    raise exception 'INVALID_STATUS';
  end if;
  update private.appointments set status = p_status where id = p_id;
  if not found then raise exception 'APPOINTMENT_NOT_FOUND'; end if;
  perform private.save_activity(p_status, p_id);
exception
  when unique_violation then raise exception 'HOUR_TAKEN';
end;
$$;

create function public.delete_appointment(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_staff();
  delete from private.appointments where id = p_id;
  if not found then raise exception 'APPOINTMENT_NOT_FOUND'; end if;
  perform private.save_activity('delete', p_id);
end;
$$;

create function public.set_hour_blocked(p_starts_at timestamptz, p_is_blocked boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_staff();
  if p_starts_at is null or p_is_blocked is null then raise exception 'INVALID_HOUR'; end if;
  perform pg_advisory_xact_lock(hashtext('agenda'));
  if p_is_blocked then
    if exists (select 1 from private.appointments where starts_at = p_starts_at and status <> 'cancelled') then
      raise exception 'HOUR_TAKEN';
    end if;
    insert into private.blocked_hours values (p_starts_at) on conflict do nothing;
    perform private.save_activity('block', null);
  else
    delete from private.blocked_hours where starts_at = p_starts_at;
    perform private.save_activity('unblock', null);
  end if;
end;
$$;

create function public.get_activity() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_staff();
  return (
    select coalesce(jsonb_agg(jsonb_build_object('action', action, 'created_at', created_at) order by id desc), '[]'::jsonb)
    from (select * from private.activity order by id desc limit 50) last_activity
  );
end;
$$;

-- ---------- permissions ----------

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.get_services() to anon, authenticated;
grant execute on function public.get_hours() to anon, authenticated;
grant execute on function public.book_appointment(uuid, timestamptz, integer, text, text, text, boolean) to anon, authenticated;
grant execute on function public.find_appointment(text) to anon, authenticated;
grant execute on function public.cancel_appointment(text) to anon, authenticated;

grant execute on function public.start_panel() to authenticated;
grant execute on function public.get_agenda(date, date) to authenticated;
grant execute on function public.set_appointment_status(bigint, text) to authenticated;
grant execute on function public.delete_appointment(bigint) to authenticated;
grant execute on function public.set_hour_blocked(timestamptz, boolean) to authenticated;
grant execute on function public.get_activity() to authenticated;
