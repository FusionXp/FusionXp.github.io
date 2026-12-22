// The demo: same functions as supabase-backend.js, but the data never leaves the browser.
// This is not security, it only lets people try the system without a server.
import { DEMO_SERVICES, getWorkHours } from "../data/demo-data.js";
import { addDays, dayToDate, getDay } from "../lib/dates.js";
import { ApiError } from "../lib/errors.js";
import { readStorage, removeStorage, writeStorage } from "./storage.js";

const KEY = "agenda:demo";
const DAYS_AHEAD = 21;
let signedIn = false;

function listHours(from, to) {
  const hours = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    for (const hour of getWorkHours(dayToDate(day).getUTCDay())) {
      hours.push(new Date(`${day}T${hour}:00-05:00`).toISOString());
    }
  }
  return hours;
}

function makeCode() {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
}

// Fills around a third of the calendar so it looks like a real one.
function makeSampleData() {
  const today = getDay(Date.now());
  const hours = listHours(today, addDays(today, DAYS_AHEAD));
  const appointments = [];
  hours.forEach((startsAt, index) => {
    if (index % 7 !== 1 && index % 5 !== 3) return;
    const id = appointments.length + 1;
    appointments.push({
      id,
      code: makeCode(),
      starts_at: startsAt,
      service_id: (index % 4) + 1,
      mode: index % 3 === 0 ? "online" : "office",
      patient_name: `Paciente de ejemplo ${id}`,
      phone: `09900000${String(id % 100).padStart(2, "0")}`,
      status: id % 3 === 0 ? "pending" : "confirmed",
    });
  });
  return { version: 1, appointments, blocked: hours.filter((_, index) => index % 11 === 6 && index % 5 !== 3), activity: [] };
}

function loadData() {
  const saved = readStorage(KEY);
  if (saved?.version === 1 && Array.isArray(saved.appointments) && Array.isArray(saved.blocked) && Array.isArray(saved.activity)) {
    return saved;
  }
  const data = makeSampleData();
  saveData(data);
  return data;
}

function saveData(data) {
  writeStorage(KEY, data);
}

function isTaken(data, startsAt) {
  return data.blocked.includes(startsAt)
    || data.appointments.some((item) => item.starts_at === startsAt && item.status !== "cancelled");
}

function findService(id) {
  return DEMO_SERVICES.find((service) => service.id === id);
}

function toPatient(appointment) {
  if (!appointment) return null;
  const service = findService(appointment.service_id);
  const { code, starts_at, mode, status } = appointment;
  return { code, starts_at, mode, status, service: service.name, minutes: service.minutes };
}

function requireSession() {
  if (!signedIn) throw new ApiError("SESSION_ENDED");
}

function addActivity(data, action) {
  data.activity.unshift({ action, created_at: new Date().toISOString() });
  data.activity = data.activity.slice(0, 50);
}

export function resetDemo() {
  removeStorage(KEY);
}

// ---------- patients ----------

export async function getServices() {
  return DEMO_SERVICES;
}

export async function getHours() {
  const data = loadData();
  const today = getDay(Date.now());
  return listHours(addDays(today, 1), addDays(today, DAYS_AHEAD))
    .map((startsAt) => ({ starts_at: startsAt, is_free: !isTaken(data, startsAt) }));
}

export async function bookAppointment(appointment) {
  const data = loadData();
  if (isTaken(data, appointment.startsAt)) throw new ApiError("HOUR_TAKEN");
  const saved = {
    id: Math.max(0, ...data.appointments.map((item) => item.id)) + 1,
    code: makeCode(),
    starts_at: appointment.startsAt,
    service_id: appointment.serviceId,
    mode: appointment.mode,
    patient_name: appointment.name,
    phone: appointment.phone,
    status: "pending",
  };
  data.appointments.push(saved);
  saveData(data);
  return toPatient(saved);
}

export async function findAppointment(code) {
  return toPatient(loadData().appointments.find((item) => item.code === code));
}

export async function cancelAppointment(code) {
  const data = loadData();
  const appointment = data.appointments.find((item) => item.code === code);
  const isEarly = appointment && new Date(appointment.starts_at) - Date.now() > 12 * 60 * 60 * 1000;
  if (isEarly && ["pending", "confirmed"].includes(appointment.status)) {
    appointment.status = "cancelled";
    saveData(data);
  }
  return toPatient(appointment);
}

// ---------- panel ----------

export async function signIn() {
  signedIn = true;
}

export async function signOut() {
  signedIn = false;
}

export async function startPanel() {
  requireSession();
  const data = loadData();
  addActivity(data, "sign_in");
  saveData(data);
}

export async function getAgenda(from, to) {
  requireSession();
  const data = loadData();
  const isInside = (startsAt) => getDay(startsAt) >= from && getDay(startsAt) <= to;
  return {
    hours: listHours(from, to),
    blocked: data.blocked.filter(isInside),
    appointments: data.appointments
      .filter((item) => isInside(item.starts_at))
      .map((item) => ({ ...item, service: findService(item.service_id).name })),
  };
}

export async function setStatus(id, status) {
  requireSession();
  const data = loadData();
  const appointment = data.appointments.find((item) => item.id === id);
  if (!appointment) throw new ApiError("APPOINTMENT_NOT_FOUND");
  appointment.status = status;
  addActivity(data, status);
  saveData(data);
}

export async function deleteAppointment(id) {
  requireSession();
  const data = loadData();
  data.appointments = data.appointments.filter((item) => item.id !== id);
  addActivity(data, "delete");
  saveData(data);
}

export async function setHourBlocked(startsAt, isBlocked) {
  requireSession();
  const data = loadData();
  if (isBlocked && isTaken(data, startsAt)) throw new ApiError("HOUR_TAKEN");
  data.blocked = data.blocked.filter((item) => item !== startsAt);
  if (isBlocked) data.blocked.push(startsAt);
  addActivity(data, isBlocked ? "block" : "unblock");
  saveData(data);
}

export async function getActivity() {
  requireSession();
  return loadData().activity;
}
