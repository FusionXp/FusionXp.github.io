// Talks to Supabase with fetch. Only the functions of supabase/schema.sql can be called.
import { SUPABASE_KEY, SUPABASE_URL } from "../config.js";
import { ApiError } from "../lib/errors.js";

// The session lives only in memory: closing or reloading the page signs the psychologist out,
// and there is no token saved in the browser to steal.
let session = null;

async function send(path, body, token) {
  const headers = { "Content-Type": "application/json", apikey: SUPABASE_KEY };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(SUPABASE_URL + path, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      credentials: "omit",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ApiError("NO_CONNECTION");
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiError("SERVER_ERROR");
  }
  if (response.ok) return data;
  if (response.status === 429) throw new ApiError("TOO_MANY_REQUESTS");
  if (response.status === 401 && token) throw new ApiError("SESSION_ENDED");
  throw new ApiError(data?.message ?? "SERVER_ERROR");
}

function saveSession(data) {
  session = {
    token: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

async function getToken() {
  if (!session) throw new ApiError("SESSION_ENDED");
  if (Date.now() > session.expiresAt - 60000) {
    try {
      saveSession(await send("/auth/v1/token?grant_type=refresh_token", { refresh_token: session.refreshToken }));
    } catch (error) {
      if (error.code === "NO_CONNECTION") throw error;
      session = null;
      throw new ApiError("SESSION_ENDED");
    }
  }
  return session.token;
}

function callPublic(name, args) {
  return send(`/rest/v1/rpc/${name}`, args);
}

async function callPrivate(name, args) {
  return send(`/rest/v1/rpc/${name}`, args, await getToken());
}

export async function signIn(email, password) {
  let data;
  try {
    data = await send("/auth/v1/token?grant_type=password", { email, password });
  } catch (error) {
    if (error.code === "NO_CONNECTION" || error.code === "TOO_MANY_REQUESTS") throw error;
    throw new ApiError("WRONG_LOGIN");
  }
  saveSession(data);
}

export async function signOut() {
  const token = session?.token;
  session = null;
  if (token) await send("/auth/v1/logout?scope=local", {}, token).catch(() => {});
}

export function getServices() {
  return callPublic("get_services", {});
}

export function getHours() {
  return callPublic("get_hours", {});
}

export function bookAppointment(appointment) {
  return callPublic("book_appointment", {
    p_request_id: appointment.requestId,
    p_starts_at: appointment.startsAt,
    p_service_id: appointment.serviceId,
    p_mode: appointment.mode,
    p_patient_name: appointment.name,
    p_phone: appointment.phone,
    p_consent: appointment.consent,
  });
}

export function findAppointment(code) {
  return callPublic("find_appointment", { p_code: code });
}

export function cancelAppointment(code) {
  return callPublic("cancel_appointment", { p_code: code });
}

export function startPanel() {
  return callPrivate("start_panel", {});
}

export function getAgenda(from, to) {
  return callPrivate("get_agenda", { p_from: from, p_to: to });
}

export function setStatus(id, status) {
  return callPrivate("set_appointment_status", { p_id: id, p_status: status });
}

export function deleteAppointment(id) {
  return callPrivate("delete_appointment", { p_id: id });
}

export function setHourBlocked(startsAt, isBlocked) {
  return callPrivate("set_hour_blocked", { p_starts_at: startsAt, p_is_blocked: isBlocked });
}

export function getActivity() {
  return callPrivate("get_activity", {});
}
