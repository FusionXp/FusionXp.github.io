import test, { before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { callFunction, OWNER_ID, runAs, startDatabase, STRANGER_ID } from "./database-helper.js";

let db;
let freeHours;
const visitor = { ip: "10.0.0.1" };
const owner = { userId: OWNER_ID };
const stranger = { userId: STRANGER_ID };

const appointment = (changes = {}) => ({
  p_request_id: randomUUID(),
  p_starts_at: freeHours[0],
  p_service_id: 1,
  p_mode: "office",
  p_patient_name: "Paciente Prueba",
  p_phone: "0991234567",
  p_consent: true,
  ...changes,
});
const book = (changes, user = visitor) => callFunction(db, user, "book_appointment", appointment(changes));
const dayOf = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });

before(async () => {
  db = await startDatabase();
});

beforeEach(async () => {
  await db.exec("delete from private.appointments; delete from private.blocked_hours; delete from private.request_log; delete from private.activity;");
  freeHours = (await callFunction(db, visitor, "get_hours")).map((hour) => hour.starts_at);
});

test("the hours follow the schedule in Ecuador time", () => {
  assert.ok(freeHours.length > 80);
  const today = dayOf(new Date());
  for (const hour of freeHours) {
    const text = new Date(hour).toLocaleString("en-US", { timeZone: "America/Guayaquil", weekday: "short", hour: "2-digit", hourCycle: "h23" });
    assert.ok(!text.startsWith("Sun"));
    assert.ok(dayOf(hour) > today);
  }
});

test("booking takes the hour and nobody else can have it", async () => {
  const saved = await book();
  assert.match(saved.code, /^[0-9A-F]{12}$/);
  assert.equal(saved.status, "pending");
  const hours = await callFunction(db, visitor, "get_hours");
  assert.equal(hours[0].is_free, false);
  await assert.rejects(book({}, { ip: "10.0.0.2" }), /HOUR_TAKEN/);
});

test("the unique index stops a double booking even without the checks of the function", async () => {
  await book();
  await assert.rejects(db.exec(`
    insert into private.appointments (request_id, code, starts_at, service_id, mode, patient_name, phone)
    select gen_random_uuid(), 'OTHER', starts_at, 1, 'online', 'Otra persona', '0990000000' from private.appointments
  `), /one_appointment_per_hour/);
});

test("the public hours say nothing about the patients", async () => {
  await book();
  const hours = await callFunction(db, visitor, "get_hours");
  assert.deepEqual(Object.keys(hours[0]).sort(), ["is_free", "starts_at"]);
});

test("wrong data is rejected", async () => {
  const badChanges = [
    { p_consent: false }, { p_consent: null }, { p_mode: "home" }, { p_mode: null },
    { p_patient_name: "" }, { p_patient_name: "a".repeat(81) }, { p_phone: "123" }, { p_phone: null },
    { p_service_id: 99 }, { p_service_id: null }, { p_starts_at: null }, { p_request_id: null },
  ];
  for (const change of badChanges) await assert.rejects(book(change), /INVALID_APPOINTMENT/, JSON.stringify(change));
});

test("only real working hours can be booked", async () => {
  const strangeHour = new Date(new Date(freeHours[0]).getTime() + 7 * 60000).toISOString();
  for (const hour of [strangeHour, "2020-01-06T14:00:00Z", "2090-01-06T14:00:00Z"]) {
    await assert.rejects(book({ p_starts_at: hour }), /INVALID_HOUR/, hour);
  }
});

test("a blocked hour cannot be booked and a booked hour cannot be blocked", async () => {
  await callFunction(db, owner, "set_hour_blocked", { p_starts_at: freeHours[0], p_is_blocked: true });
  await assert.rejects(book(), /HOUR_TAKEN/);
  await callFunction(db, owner, "set_hour_blocked", { p_starts_at: freeHours[0], p_is_blocked: false });
  await book();
  await assert.rejects(callFunction(db, owner, "set_hour_blocked", { p_starts_at: freeHours[0], p_is_blocked: true }), /HOUR_TAKEN/);
});

test("the same request sent twice is one appointment", async () => {
  const id = randomUUID();
  const first = await book({ p_request_id: id });
  const second = await book({ p_request_id: id });
  assert.equal(first.code, second.code);
});

test("one visitor cannot fill the calendar", async () => {
  for (let i = 0; i < 5; i += 1) await book({ p_starts_at: freeHours[i] });
  await assert.rejects(book({ p_starts_at: freeHours[6] }), /TOO_MANY_REQUESTS/);
  await book({ p_starts_at: freeHours[6] }, { ip: "10.0.0.2" });
});

test("the patient can see and cancel with the code, without personal data in the answer", async () => {
  const saved = await book({ p_starts_at: freeHours[20] });
  const found = await callFunction(db, visitor, "find_appointment", { p_code: saved.code.toLowerCase() });
  assert.deepEqual(Object.keys(found).sort(), ["code", "minutes", "mode", "service", "starts_at", "status"]);
  const cancelled = await callFunction(db, visitor, "cancel_appointment", { p_code: saved.code });
  assert.equal(cancelled.status, "cancelled");
  const hours = await callFunction(db, visitor, "get_hours");
  assert.equal(hours[20].is_free, true);
});

test("an appointment cannot be cancelled when it is about to start", async () => {
  const saved = await book();
  await db.exec("update private.appointments set starts_at = now() + interval '2 hours'");
  const same = await callFunction(db, visitor, "cancel_appointment", { p_code: saved.code });
  assert.equal(same.status, "pending");
});

test("trying codes is stopped after 10 attempts, also when they are wrong", async () => {
  for (let i = 0; i < 10; i += 1) {
    assert.equal(await callFunction(db, visitor, i % 2 ? "find_appointment" : "cancel_appointment", { p_code: `WRONG${i}` }), null);
  }
  await assert.rejects(callFunction(db, visitor, "find_appointment", { p_code: "WRONG" }), /TOO_MANY_REQUESTS/);
});

test("nobody can read or change the tables directly", async () => {
  for (const user of [visitor, stranger, owner]) {
    for (const table of ["services", "work_hours", "appointments", "blocked_hours", "staff", "activity", "request_log", "settings"]) {
      await assert.rejects(runAs(db, user, `select * from private.${table}`), /permission denied/);
      await assert.rejects(runAs(db, user, `delete from private.${table}`), /permission denied/);
    }
    await assert.rejects(runAs(db, user, "select private.appointment_to_patient('X')"), /permission denied/);
  }
});

test("visitors and accounts that are not staff cannot use the panel", async () => {
  await book();
  const { rows } = await db.query("select id from private.appointments");
  const calls = [
    ["start_panel", {}],
    ["get_agenda", { p_from: "2026-01-01", p_to: "2026-01-02" }],
    ["set_appointment_status", { p_id: rows[0].id, p_status: "confirmed" }],
    ["delete_appointment", { p_id: rows[0].id }],
    ["set_hour_blocked", { p_starts_at: freeHours[3], p_is_blocked: true }],
    ["get_activity", {}],
  ];
  for (const [name, args] of calls) {
    await assert.rejects(callFunction(db, visitor, name, args), /permission denied/, name);
    await assert.rejects(callFunction(db, stranger, name, args), /NOT_ALLOWED/, name);
  }
});

test("the psychologist works with the agenda and every change is saved in the activity", async () => {
  await book();
  await callFunction(db, owner, "start_panel");
  const day = dayOf(freeHours[0]);
  const agenda = await callFunction(db, owner, "get_agenda", { p_from: day, p_to: day });
  assert.equal(agenda.appointments[0].patient_name, "Paciente Prueba");
  const { id } = agenda.appointments[0];
  await callFunction(db, owner, "set_appointment_status", { p_id: id, p_status: "confirmed" });
  await assert.rejects(callFunction(db, owner, "set_appointment_status", { p_id: id, p_status: "hacked" }), /INVALID_STATUS/);
  await assert.rejects(callFunction(db, owner, "get_agenda", { p_from: "2020-01-01", p_to: "2030-01-01" }), /INVALID_DATES/);
  await callFunction(db, owner, "delete_appointment", { p_id: id });
  const activity = await callFunction(db, owner, "get_activity");
  assert.deepEqual(activity.map((item) => item.action), ["delete", "confirmed", "sign_in"]);
});

test("old personal data is deleted", async () => {
  await book();
  await db.exec("update private.appointments set starts_at = now() - interval '181 days'");
  await callFunction(db, owner, "start_panel");
  const left = await db.query("select count(*)::int as total from private.appointments");
  assert.equal(left.rows[0].total, 0);
});
