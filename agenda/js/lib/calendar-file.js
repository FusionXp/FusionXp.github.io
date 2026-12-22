// Makes the text of an .ics file, so the patient can add the appointment to a calendar.
// The title is only "Cita": other people can see the calendar of a phone.

function toIcsDate(date) {
  return new Date(date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function buildCalendarFile(appointment) {
  const end = new Date(appointment.starts_at).getTime() + appointment.minutes * 60000;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FusionXp//Agenda//ES",
    "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}`,
    `DTSTAMP:${toIcsDate(Date.now())}`,
    `DTSTART:${toIcsDate(appointment.starts_at)}`,
    `DTEND:${toIcsDate(end)}`,
    "SUMMARY:Cita",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
