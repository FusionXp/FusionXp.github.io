-- Example services and working hours. Change them for the real ones.

insert into private.services (id, name, minutes, price_cents) values
  (1, 'Terapia individual', 50, 3000),
  (2, 'Terapia de pareja', 60, 4000),
  (3, 'Terapia familiar', 60, 4500),
  (4, 'Niños y adolescentes', 50, 3000);

-- Monday to Friday, morning and afternoon.
insert into private.work_hours (weekday, start_time)
select weekday, start_time::time
from generate_series(1, 5) weekday,
  unnest(array['09:00', '10:00', '11:00', '15:00', '16:00', '17:00']) start_time;

-- Saturday morning.
insert into private.work_hours (weekday, start_time) values (6, '09:00'), (6, '10:00'), (6, '11:00');
