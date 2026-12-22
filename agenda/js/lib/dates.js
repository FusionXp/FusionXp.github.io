import { TIME_ZONE } from "../config.js";

// Every date is shown in Ecuador time, also when the visitor is in another country.

function format(date, options) {
  return new Intl.DateTimeFormat("es-EC", { timeZone: TIME_ZONE, ...options }).format(new Date(date));
}

// "2026-12-22"
export function getDay(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date(date));
}

// Ecuador is always UTC-5. Noon keeps the day safe from time zone changes.
export function dayToDate(day) {
  return new Date(`${day}T12:00:00-05:00`);
}

export function addDays(day, count) {
  return getDay(dayToDate(day).getTime() + count * 24 * 60 * 60 * 1000);
}

export function formatHour(date) {
  return format(date, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

export function formatLongDay(date) {
  return format(date, { weekday: "long", day: "numeric", month: "long" });
}

export function getDayParts(day) {
  const date = dayToDate(day);
  return {
    weekday: format(date, { weekday: "short" }).replace(".", ""),
    number: format(date, { day: "numeric" }),
    month: format(date, { month: "short" }).replace(".", ""),
  };
}

export function formatDateTime(date) {
  return `${formatLongDay(date)}, ${formatHour(date)}`;
}
