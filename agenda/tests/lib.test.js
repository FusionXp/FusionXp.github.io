import test from "node:test";
import assert from "node:assert/strict";
import { buildCalendarFile } from "../js/lib/calendar-file.js";
import { addDays, formatHour, getDay } from "../js/lib/dates.js";
import { formatCode, isValidCode, normalizeCode, normalizePhone, validatePatient } from "../js/lib/validation.js";

test("dates are always in Ecuador time", () => {
  assert.equal(getDay("2026-12-22T02:00:00Z"), "2026-12-21");
  assert.equal(formatHour("2026-12-22T14:00:00Z"), "09:00");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("codes can be written with spaces, dashes or small letters", () => {
  assert.equal(normalizeCode("ab12-cd34 ef56"), "AB12CD34EF56");
  assert.equal(formatCode("AB12CD34EF56"), "AB12-CD34-EF56");
  assert.ok(isValidCode("AB12CD34EF56"));
  for (const code of ["", "AB12", "ZZZZZZZZZZZZ", "AB12CD34EF56'"]) assert.ok(!isValidCode(code), code);
});

test("the patient data is checked", () => {
  assert.equal(normalizePhone("+593 99 123 4567"), "0991234567");
  assert.deepEqual(Object.keys(validatePatient({ name: "", phone: "1", consent: false })), ["name", "phone", "consent"]);
  assert.deepEqual(validatePatient({ name: "Ana Prueba", phone: "0991234567", consent: true }), {});
});

test("the calendar file does not say that it is therapy", () => {
  const file = buildCalendarFile({ starts_at: "2026-12-22T14:00:00Z", minutes: 50, service: "Terapia individual", code: "AB12CD34EF56" });
  assert.match(file, /DTSTART:20261222T140000Z/);
  assert.match(file, /DTEND:20261222T145000Z/);
  assert.match(file, /SUMMARY:Cita\r\n/);
  assert.ok(!/terapia|psic|AB12/i.test(file));
});
