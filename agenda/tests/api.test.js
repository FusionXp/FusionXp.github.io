// Runs js/services/supabase-backend.js against the real SQL, with a small fake of the Supabase web server.
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import * as api from "../js/services/supabase-backend.js";
import { createFakeSupabase } from "./fake-supabase.js";

let hour;
let code;

before(async () => {
  const supabase = await createFakeSupabase();
  globalThis.fetch = async (path, options) => {
    const { status, body } = await supabase.answer(path, options.headers, JSON.parse(options.body));
    return new Response(JSON.stringify(body), { status });
  };
});

test("a patient books, looks for the appointment and cancels it", async () => {
  const [service] = await api.getServices();
  hour = (await api.getHours())[30].starts_at;
  const data = { requestId: randomUUID(), startsAt: hour, serviceId: service.id, mode: "online", name: "Paciente Prueba", phone: "0991234567", consent: true };
  ({ code } = await api.bookAppointment(data));
  await assert.rejects(api.bookAppointment({ ...data, requestId: randomUUID() }), { code: "HOUR_TAKEN" });
  assert.equal((await api.findAppointment(code)).status, "pending");
  assert.equal((await api.cancelAppointment(code)).status, "cancelled");
  assert.equal(await api.findAppointment("000000000000"), null);
});

test("the panel needs a session", async () => {
  await assert.rejects(api.getActivity(), { code: "SESSION_ENDED" });
  await assert.rejects(api.signIn("psicologa@ejemplo.com", "wrong"), { code: "WRONG_LOGIN" });
});

test("the psychologist signs in, works and signs out", async () => {
  await api.signIn("psicologa@ejemplo.com", "correct-password");
  await api.startPanel();
  await api.setHourBlocked(hour, true);
  const day = hour.slice(0, 10);
  const agenda = await api.getAgenda(day, day);
  assert.equal(agenda.appointments[0].status, "cancelled");
  assert.deepEqual(agenda.blocked, [hour]);
  await api.deleteAppointment(agenda.appointments[0].id);
  assert.equal((await api.getActivity()).length, 3);
  await api.signOut();
  await assert.rejects(api.getAgenda(day, day), { code: "SESSION_ENDED" });
});
