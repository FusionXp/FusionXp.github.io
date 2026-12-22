import { IS_DEMO } from "./config.js";
import { buildCalendarFile } from "./lib/calendar-file.js";
import { addDays, dayToDate, formatDateTime, formatHour, formatLongDay, getDay, getDayParts } from "./lib/dates.js";
import { byId, h, showToast } from "./lib/dom.js";
import { getErrorText } from "./lib/errors.js";
import { MODE_LABELS, STATUS_LABELS } from "./lib/labels.js";
import { cleanText, formatCode, isValidCode, normalizeCode, normalizePhone, validatePatient } from "./lib/validation.js";
import { api } from "./services/api.js";
import { startBreathe } from "./ui/breathe.js";
import { startMenu } from "./ui/menu.js";
import { formatPrice, renderServiceCards, renderServiceOptions } from "./ui/services.js";

const form = byId("book-form");

let services = [];
let hours = [];
let selectedDay = null;
let selectedHour = null;
let requestId = crypto.randomUUID();
let sending = false;
let foundCode = null;
let calendarUrl = null;

// ---------- calendar ----------

function getFreeHours(day) {
  return hours.filter((hour) => getDay(hour.starts_at) === day && hour.is_free);
}

function getMode() {
  return document.querySelector("input[name=mode]:checked").value;
}

function getService() {
  const id = document.querySelector("input[name=service]:checked")?.value;
  return services.find((service) => String(service.id) === id);
}

// Monday is 0, so the days line up with the names above them.
function getColumn(day) {
  return (dayToDate(day).getUTCDay() + 6) % 7;
}

function createDay(day, isFirst) {
  const { number, month } = getDayParts(day);
  const free = getFreeHours(day).length;
  const freeText = free === 1 ? "1 libre" : `${free} libres`;
  return h("button", {
    class: "date", type: "button", disabled: free === 0,
    "aria-pressed": day === selectedDay ? "true" : "false",
    "aria-label": `${formatLongDay(dayToDate(day))}, ${free === 0 ? "sin horas libres" : freeText}`,
    dataset: { day },
  }, h("b", {}, number), h("small", {}, isFirst || number === "1" ? month : ""), h("i", {}, free === 0 ? "" : freeText));
}

function renderDays() {
  if (hours.length === 0) {
    byId("days").replaceChildren();
    return;
  }
  const first = getDay(hours[0].starts_at);
  const last = getDay(hours.at(-1).starts_at);
  const cells = Array.from({ length: getColumn(first) }, () => h("span"));
  for (let day = first; day <= last; day = addDays(day, 1)) cells.push(createDay(day, day === first));
  byId("days").replaceChildren(...cells);
}

function createHour(hour) {
  const text = formatHour(hour.starts_at);
  return h("button", {
    class: "hour", type: "button", disabled: !hour.is_free,
    "aria-pressed": hour.starts_at === selectedHour ? "true" : "false",
    "aria-label": hour.is_free ? text : `${text}, ocupada`,
    dataset: { hour: hour.starts_at },
  }, text);
}

function renderHours() {
  const list = hours.filter((hour) => getDay(hour.starts_at) === selectedDay);
  if (list.length === 0) {
    byId("hours").replaceChildren(h("p", {}, "No hay horas libres en las próximas tres semanas."));
    return;
  }
  const morning = list.filter((hour) => formatHour(hour.starts_at) < "12:00");
  const afternoon = list.filter((hour) => formatHour(hour.starts_at) >= "12:00");
  const parts = [["Mañana", morning], ["Tarde", afternoon]].filter((part) => part[1].length > 0);
  byId("hours").replaceChildren(...parts.map(([name, partHours]) =>
    h("div", {}, h("p", {}, name), h("div", { class: "hour-row" }, ...partHours.map(createHour))),
  ));
}

function renderSummary() {
  const service = getService();
  byId("summary-when").textContent = selectedHour ? formatDateTime(selectedHour) : "Elige un día y una hora";
  byId("summary-service").textContent = service ? `${service.name}, ${service.minutes} minutos` : "";
  byId("summary-mode").textContent = MODE_LABELS[getMode()];
  byId("summary-price").textContent = service ? formatPrice(service) : "";
  byId("book-button").disabled = !selectedHour || sending;
  byId("simulate").hidden = !IS_DEMO || !selectedHour;
}

function renderNextHour() {
  const next = hours.find((hour) => hour.is_free);
  byId("next-hour").hidden = !next;
  if (next) byId("next-hour-button").textContent = formatDateTime(next.starts_at);
}

function renderCalendar() {
  renderDays();
  renderHours();
  renderSummary();
  renderNextHour();
}

async function loadHours() {
  hours = await api.getHours();
  if (!hours.some((hour) => hour.starts_at === selectedHour && hour.is_free)) selectedHour = null;
  if (!selectedDay || getFreeHours(selectedDay).length === 0) {
    const next = hours.find((hour) => hour.is_free);
    selectedDay = next ? getDay(next.starts_at) : null;
  }
  renderCalendar();
}

function chooseDay(event) {
  const button = event.target.closest("[data-day]");
  if (!button) return;
  selectedDay = button.dataset.day;
  selectedHour = null;
  renderCalendar();
  document.querySelector(`[data-day="${selectedDay}"]`).focus({ preventScroll: true });
}

function chooseHour(event) {
  const button = event.target.closest("[data-hour]");
  if (!button) return;
  selectedHour = button.dataset.hour;
  requestId = crypto.randomUUID();
  hideError("form-error");
  renderHours();
  renderSummary();
  document.querySelector(`[data-hour="${selectedHour}"]`).focus({ preventScroll: true });
}

function chooseNextHour() {
  const next = hours.find((hour) => hour.is_free);
  selectedDay = getDay(next.starts_at);
  selectedHour = next.starts_at;
  requestId = crypto.randomUUID();
  renderCalendar();
  byId("book").scrollIntoView();
}

function chooseService(event) {
  const link = event.target.closest("[data-service]");
  if (!link) return;
  document.querySelector(`input[name=service][value="${Number(link.dataset.service)}"]`).checked = true;
  renderSummary();
}

// ---------- booking ----------

function showError(id, text) {
  byId(id).textContent = text;
  byId(id).hidden = false;
}

function hideError(id) {
  byId(id).hidden = true;
}

function showFieldErrors(errors) {
  for (const field of ["name", "phone", "consent"]) {
    if (errors[field]) showError(`${field}-error`, errors[field]);
    else hideError(`${field}-error`);
    byId(field).setAttribute("aria-invalid", errors[field] ? "true" : "false");
  }
  const firstWrong = ["name", "phone", "consent"].find((field) => errors[field]);
  if (firstWrong) byId(firstWrong).focus();
}

function showDone(appointment) {
  byId("done-when").textContent = `${formatDateTime(appointment.starts_at)}. ${appointment.service}, ${MODE_LABELS[appointment.mode].toLowerCase()}.`;
  byId("done-code").textContent = formatCode(appointment.code);
  if (calendarUrl) URL.revokeObjectURL(calendarUrl);
  calendarUrl = URL.createObjectURL(new Blob([buildCalendarFile(appointment)], { type: "text/calendar" }));
  byId("calendar-link").href = calendarUrl;
  byId("form-step").hidden = true;
  byId("done-step").hidden = false;
  byId("done-title").focus();
}

async function sendAppointment(event) {
  event.preventDefault();
  if (sending || !selectedHour) return;

  const patient = {
    name: cleanText(byId("name").value),
    phone: normalizePhone(byId("phone").value),
    consent: byId("consent").checked,
  };
  const errors = validatePatient(patient);
  showFieldErrors(errors);
  if (Object.keys(errors).length > 0) return;

  sending = true;
  hideError("form-error");
  byId("book-button").textContent = "Reservando…";
  renderSummary();
  try {
    const appointment = await api.bookAppointment({
      ...patient,
      requestId,
      startsAt: selectedHour,
      serviceId: getService().id,
      mode: getMode(),
    });
    form.reset();
    selectedHour = null;
    requestId = crypto.randomUUID();
    showDone(appointment);
    await loadHours().catch(() => {});
  } catch (error) {
    if (["HOUR_TAKEN", "INVALID_HOUR"].includes(error.code)) await loadHours().catch(() => {});
    showError("form-error", getErrorText(error));
  }
  sending = false;
  byId("book-button").textContent = "Reservar esta cita";
  renderSummary();
}

// Only for the demo: books the chosen hour with another name.
async function simulateOtherPatient() {
  await api.bookAppointment({
    startsAt: selectedHour, serviceId: 1, mode: "online", name: "Otra persona de ejemplo", phone: "0990000099",
  });
  showToast("Listo: otra persona acaba de reservar esa hora. Intenta reservarla tú.");
  byId("simulate").hidden = true;
}

async function copyCode() {
  try {
    await navigator.clipboard.writeText(byId("done-code").textContent);
    showToast("Código copiado");
  } catch {
    showToast("No se pudo copiar. Escríbelo o toma una captura.");
  }
}

function bookAnother() {
  byId("form-step").hidden = false;
  byId("done-step").hidden = true;
  byId("book").scrollIntoView();
}

// ---------- my appointment ----------

function showFound(appointment) {
  const canCancel = ["pending", "confirmed"].includes(appointment.status)
    && new Date(appointment.starts_at) - Date.now() > 12 * 60 * 60 * 1000;
  byId("found-when").textContent = formatDateTime(appointment.starts_at);
  byId("found-service").textContent = appointment.service;
  byId("found-mode").textContent = MODE_LABELS[appointment.mode];
  byId("found-status").textContent = STATUS_LABELS[appointment.status];
  byId("cancel-button").textContent = "Cancelar mi cita";
  byId("cancel-button").hidden = !canCancel;
  byId("found").hidden = false;
}

async function findAppointment(event) {
  event.preventDefault();
  hideError("code-error");
  byId("found").hidden = true;
  const code = normalizeCode(byId("code").value);
  if (!isValidCode(code)) {
    showError("code-error", "El código tiene 12 letras y números, como AB12-CD34-EF56.");
    return;
  }
  byId("code-button").disabled = true;
  try {
    const appointment = await api.findAppointment(code);
    if (appointment) {
      foundCode = code;
      showFound(appointment);
    } else {
      showError("code-error", "No encontramos una cita con ese código. Revisa que esté completo.");
    }
  } catch (error) {
    showError("code-error", getErrorText(error));
  }
  byId("code-button").disabled = false;
}

async function cancelAppointment() {
  const button = byId("cancel-button");
  if (button.textContent !== "Sí, cancelar mi cita") {
    button.textContent = "Sí, cancelar mi cita";
    return;
  }
  button.disabled = true;
  try {
    const appointment = await api.cancelAppointment(foundCode);
    showFound(appointment);
    showToast(appointment.status === "cancelled" ? "Tu cita quedó cancelada" : "Esta cita ya no se puede cancelar desde aquí");
    await loadHours().catch(() => {});
  } catch (error) {
    showError("code-error", getErrorText(error));
  }
  button.disabled = false;
}

// ---------- start ----------

async function start() {
  byId("demo-bar").hidden = !IS_DEMO;
  startMenu();
  startBreathe();
  byId("consent-text").textContent = IS_DEMO
    ? "Acepto que se guarden mis datos para la cita. En esta demo se quedan en mi navegador."
    : "Acepto que se guarden mi nombre y celular para organizar esta cita.";
  byId("privacy-text").textContent = IS_DEMO
    ? "En esta demo, nada sale de tu navegador. En una consulta real se guardan tu nombre, tu celular y la cita, y se borran a los 180 días. Nunca se pregunta el motivo."
    : "Tu nombre, tu celular y la cita. Solo los ve la psicóloga y se borran a los 180 días. Nunca preguntamos el motivo de tu consulta.";

  byId("days").addEventListener("click", chooseDay);
  byId("hours").addEventListener("click", chooseHour);
  byId("next-hour-button").addEventListener("click", chooseNextHour);
  byId("services").addEventListener("change", renderSummary);
  byId("service-list").addEventListener("click", chooseService);
  for (const input of document.querySelectorAll("input[name=mode]")) input.addEventListener("change", renderSummary);
  form.addEventListener("submit", sendAppointment);
  byId("simulate").addEventListener("click", simulateOtherPatient);
  byId("copy-code").addEventListener("click", copyCode);
  byId("book-another").addEventListener("click", bookAnother);
  byId("code-form").addEventListener("submit", findAppointment);
  byId("cancel-button").addEventListener("click", cancelAppointment);

  try {
    services = await api.getServices();
    renderServiceCards(services);
    renderServiceOptions(services);
    await loadHours();
  } catch (error) {
    const retry = h("button", { class: "btn", type: "button" }, "Intentar otra vez");
    retry.addEventListener("click", () => window.location.reload());
    byId("hours").replaceChildren(h("p", {}, getErrorText(error)), retry);
    renderSummary();
  }
}

start();
