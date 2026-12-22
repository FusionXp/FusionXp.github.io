// Starts a real PostgreSQL in memory and prepares it like a Supabase project.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

export const OWNER_ID = "11111111-1111-4111-8111-111111111111";
export const OTHER_OWNER_ID = "22222222-2222-4222-8222-222222222222";
export const STRANGER_ID = "33333333-3333-4333-8333-333333333333";

export async function startDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claims', true)::json ->> 'sub', '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  await db.exec(read("supabase/schema.sql"));
  await db.exec(read("supabase/seed.sql"));
  await db.exec(`
    insert into auth.users values ('${OWNER_ID}'), ('${OTHER_OWNER_ID}'), ('${STRANGER_ID}');
    insert into private.staff values ('${OWNER_ID}', 'brasita'), ('${OTHER_OWNER_ID}', 'doble-piso');
  `);
  return db;
}

// Runs something with the same role and headers that Supabase would use.
export async function runAs(db, { userId = null, ip = "10.0.0.1" }, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.headers', $1, true)", [JSON.stringify({ "cf-connecting-ip": ip })]);
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(userId ? { sub: userId } : {})]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return tx.query(sql, params);
  });
}

export async function callFunction(db, user, name, args = {}) {
  const names = Object.keys(args);
  const list = names.map((key, index) => `${key} => $${index + 1}`).join(", ");
  const result = await runAs(db, user, `select public.${name}(${list}) as value`, Object.values(args));
  return result.rows[0].value;
}
