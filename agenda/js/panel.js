import { IS_DEMO, PANEL_IDLE_MS } from "./config.js";
import { addDays, formatDateTime, formatHour, formatLongDay, dayToDate, getDay, getDayParts } from "./lib/dates.js";
import { byId, h, showToast } from "./lib/dom.js";
import { getErrorText } from "./lib/errors.js";
import { ACTIVITY_LABELS, MODE_LABELS, STATUS_LABELS } from "./lib/labels.js";
import { api } from "./services/api.js";
import { resetDemo } from "./services/demo-backend.js";

let weekStart = "";
let selectedDay = "";
let agenda = { hours: [], blocked: [], appointments: [] };
let namesHidden = false;
let idleTimer = null;

// ---------- session ----------

async function signIn(event) {
  event.preventDefault();
  const button = byId("login-button");
  byId("login-error").hidden = true;
  button.disabled = true;
  button.textContent = "Entrando…";
  try {
    await api.signIn(byId("email").value.trim(), byId("password").value);
    await api.startPanel();
    if (!IS_DEMO) byId("password").value = "";
    byId("login-view").hidden = true;
    byId("panel-view").hidden = false;
    restartIdleTimer();
    goToToday();
    await loadAgenda();
  } catch (error) {
    api.signOut();
    byId("login-error").textContent = getErrorText(error);
    byId("login-error").hidden = false;
  }
  button.disabled = false;
  button.textContent = IS_DEMO ? "Entrar a la demo" : "Entrar";
}

function closePanel(message) {
  api.signOut();
  clearTimeout(idleTimer);
  agenda = { hours: [], blocked: [], appointments: [] };
  byId("day-list").replaceChildren();
  byId("activity-list").replaceChildren();
  byId("panel-view").hidden = true;
  byId("login-view").hidden = false;
  if (message) {
    byId("login-error").textContent = message;
    byId("login-error").hidden = false;
  }
}

function restartIdleTimer() {
  clearTimeout(idleTimer);
  if (byId("panel-view").hidden) return;
  idleTimer = setTimeout(() => closePanel("Cerramos el panel porque nadie lo usó en 15 minutos."), PANEL_IDLE_MS);
}

function handleError(error) {
  if (error.code === "SESSION_ENDED") closePanel(getErrorText(error));
  else showToast(getErrorText(error));
}

// ---------- agenda ----------

function goToToday() {
  selectedDay = getDay(Date.now());
  const weekday = dayToDate(selectedDay).getUTCDay();
  if (weekday === 0) selectedDay = addDays(selectedDay, 1);
  weekStart = weekday === 0 ? selectedDay : addDays(selectedDay, 1 - weekday);
}

async function loadAgenda() {
  agenda = await api.getAgenda(weekStart, addDays(weekStart, 5));
  renderAgenda();
}

async function moveWeek(days) {
  weekStart = addDays(weekStart, days);
  selectedDay = addDays(selectedDay, days);
  try {
    await loadAgenda();
  } catch (error) {
    handleError(error);
  }
}

function getActive(day) {
  return agenda.appointments.filter((item) => getDay(item.starts_at) === day && item.status !== "cancelled");
}

function renderDays() {
  const days = [0, 1, 2, 3, 4, 5].map((count) => addDays(weekStart, count));
  byId("days").replaceChildren(...days.map((day) => {
    const { weekday, number, month } = getDayParts(day);
    const count = getActive(day).length;
    return h("button", { class: "day", type: "button", "aria-pressed": day === selectedDay ? "true" : "false", dataset: { day } },
      h("span", {}, weekday), h("b", {}, number), h("span", {}, month), h("small", {}, count === 1 ? "1 cita" : `${count} citas`));
  }));
}

function createActionButton(label, action, data, className = "btn small") {
  return h("button", { class: className, type: "button", dataset: { action, ...data } }, label);
}

function createAppointment(item) {
  const name = namesHidden ? "Paciente" : item.patient_name;
  const isPast = new Date(item.starts_at) < new Date();
  const actions = [];
  if (item.status === "pending") actions.push(createActionButton("Confirmar", "confirmed", { id: item.id }, "btn small primary"));
  if (isPast && ["pending", "confirmed"].includes(item.status)) {
    actions.push(createActionButton("Asistió", "attended", { id: item.id }), createActionButton("No asistió", "missed", { id: item.id }));
  }
  if (!isPast && item.status !== "cancelled") actions.push(createActionButton("Cancelar", "cancelled", { id: item.id }));
  if (item.status !== "confirmed" && item.status !== "pending") actions.push(createActionButton("Borrar datos", "delete", { id: item.id }));

  return h("li", { class: `slot ${item.status}` },
    h("time", { dateTime: item.starts_at }, formatHour(item.starts_at)),
    h("div", {},
      h("h3", {}, name),
      h("p", {}, `${item.service}, ${MODE_LABELS[item.mode].toLowerCase()}`),
      namesHidden ? null : h("a", { href: `tel:${item.phone}` }, item.phone),
      h("p", { class: "status" }, STATUS_LABELS[item.status]),
    ),
    h("div", { class: "actions" }, ...actions),
  );
}

function createFreeHour(startsAt) {
  const isBlocked = agenda.blocked.includes(startsAt);
  const isPast = new Date(startsAt) < new Date();
  let button = null;
  if (!isPast) button = createActionButton(isBlocked ? "Liberar" : "Bloquear", isBlocked ? "unblock" : "block", { hour: startsAt });
  return h("li", { class: isBlocked ? "slot blocked" : "slot free" },
    h("time", { dateTime: startsAt }, formatHour(startsAt)),
    h("p", {}, isBlocked ? "Bloqueada" : "Libre"),
    h("div", { class: "actions" }, button),
  );
}

function renderAgenda() {
  renderDays();
  byId("day-title").textContent = formatLongDay(dayToDate(selectedDay));

  const appointments = agenda.appointments.filter((item) => getDay(item.starts_at) === selectedDay);
  const taken = appointments.filter((item) => item.status !== "cancelled").map((item) => item.starts_at);
  const freeHours = agenda.hours.filter((hour) => getDay(hour) === selectedDay && !taken.includes(hour));
  const rows = [
    ...appointments.map((item) => ({ time: item.starts_at, element: createAppointment(item) })),
    ...freeHours.map((hour) => ({ time: hour, element: createFreeHour(hour) })),
  ];
  rows.sort((a, b) => new Date(a.time) - new Date(b.time));
  byId("day-list").replaceChildren(...rows.map((row) => row.element));
}

async function handleAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action, id, hour } = button.dataset;

  if (["cancelled", "delete"].includes(action) && !button.dataset.sure) {
    button.dataset.sure = "yes";
    button.textContent = action === "delete" ? "Sí, borrar para siempre" : "Sí, cancelar";
    return;
  }

  button.disabled = true;
  try {
    if (action === "block" || action === "unblock") await api.setHourBlocked(hour, action === "block");
    else if (action === "delete") await api.deleteAppointment(Number(id));
    else await api.setStatus(Number(id), action);
    await loadAgenda();
    showToast(ACTIVITY_LABELS[action]);
  } catch (error) {
    button.disabled = false;
    handleError(error);
  }
}

function toggleNames() {
  namesHidden = !namesHidden;
  byId("hide-names").setAttribute("aria-pressed", String(namesHidden));
  byId("hide-names").textContent = namesHidden ? "Mostrar nombres" : "Ocultar nombres";
  renderAgenda();
}

// ---------- activity ----------

async function showSection(name) {
  byId("agenda-section").hidden = name !== "agenda";
  byId("activity-section").hidden = name !== "activity";
  byId("agenda-tab").setAttribute("aria-pressed", String(name === "agenda"));
  byId("activity-tab").setAttribute("aria-pressed", String(name === "activity"));
  if (name !== "activity") return;
  try {
    const activity = await api.getActivity();
    byId("activity-list").replaceChildren(...activity.map((item) =>
      h("li", {}, h("span", {}, ACTIVITY_LABELS[item.action] ?? item.action), h("time", { dateTime: item.created_at }, formatDateTime(item.created_at))),
    ));
  } catch (error) {
    handleError(error);
  }
}

// ---------- start ----------

function start() {
  // Another site must not be able to show the panel inside a frame.
  if (window.top !== window.self) {
    document.body.replaceChildren();
    return;
  }

  if (IS_DEMO) {
    byId("login-help").textContent = "Demo: los datos ya están puestos, solo entra. No escribas una contraseña tuya.";
    byId("email").value = "psicologa@ejemplo.com";
    byId("password").value = "demo-demo";
    byId("email").readOnly = true;
    byId("password").readOnly = true;
    byId("login-button").textContent = "Entrar a la demo";
    byId("demo-note").hidden = false;
  }

  byId("login-form").addEventListener("submit", signIn);
  byId("sign-out").addEventListener("click", () => closePanel());
  byId("hide-names").addEventListener("click", toggleNames);
  byId("previous-week").addEventListener("click", () => moveWeek(-7));
  byId("next-week").addEventListener("click", () => moveWeek(7));
  byId("agenda-tab").addEventListener("click", () => showSection("agenda"));
  byId("activity-tab").addEventListener("click", () => showSection("activity"));
  byId("day-list").addEventListener("click", handleAction);
  byId("days").addEventListener("click", (event) => {
    const button = event.target.closest("[data-day]");
    if (!button) return;
    selectedDay = button.dataset.day;
    renderAgenda();
    document.querySelector(`[data-day="${selectedDay}"]`).focus();
  });
  byId("reset-demo").addEventListener("click", () => {
    resetDemo();
    showSection("agenda");
    loadAgenda();
    showToast("Demo reiniciada");
  });
  for (const name of ["pointerdown", "keydown"]) document.addEventListener(name, restartIdleTimer);
}

start();
