// Control characters, invisible characters and text direction tricks.
// eslint-disable-next-line no-control-regex
const HIDDEN_CHARACTERS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export function cleanText(value) {
  return String(value ?? "").replace(HIDDEN_CHARACTERS, " ").replace(/\s+/g, " ").trim();
}

// "+593 99 123 4567" -> "0991234567"
export function normalizePhone(value) {
  let phone = String(value ?? "").replace(/[\s\-().]/g, "");
  if (phone.startsWith("+593")) phone = "0" + phone.slice(4);
  return phone;
}

// "ab12 cd34-ef56" -> "AB12CD34EF56"
export function normalizeCode(value) {
  return String(value ?? "").replace(/[\s-]/g, "").toUpperCase();
}

export function isValidCode(code) {
  return /^[0-9A-F]{12}$/.test(code);
}

// "AB12CD34EF56" -> "AB12-CD34-EF56"
export function formatCode(code) {
  return code.match(/.{1,4}/g).join("-");
}

// Returns the errors by field. The database checks everything again.
export function validatePatient(patient) {
  const errors = {};
  if (patient.name.length < 3 || patient.name.length > 80) errors.name = "Escribe tu nombre y apellido.";
  if (!/^09\d{8}$/.test(patient.phone)) errors.phone = "Escribe un celular como 0991234567.";
  if (!patient.consent) errors.consent = "Necesitamos tu permiso para guardar la cita.";
  return errors;
}
