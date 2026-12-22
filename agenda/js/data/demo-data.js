// Made-up data for the demo. Same services and hours as supabase/seed.sql.

export const DEMO_SERVICES = [
  { id: 1, name: "Terapia individual", minutes: 50, price_cents: 3000 },
  { id: 2, name: "Terapia de pareja", minutes: 60, price_cents: 4000 },
  { id: 3, name: "Terapia familiar", minutes: 60, price_cents: 4500 },
  { id: 4, name: "Niños y adolescentes", minutes: 50, price_cents: 3000 },
];

const WEEK_HOURS = ["09:00", "10:00", "11:00", "15:00", "16:00", "17:00"];
const SATURDAY_HOURS = ["09:00", "10:00", "11:00"];

// Weekday: 0 is Sunday, 6 is Saturday.
export function getWorkHours(weekday) {
  if (weekday === 0) return [];
  return weekday === 6 ? SATURDAY_HOURS : WEEK_HOURS;
}
