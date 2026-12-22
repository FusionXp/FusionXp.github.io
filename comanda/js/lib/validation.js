import { LIMITS } from "../config.js";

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

export function isValidPhone(phone) {
  return /^09\d{8}$/.test(phone);
}

// Returns the errors by field. The database checks everything again.
export function validateCustomer(customer) {
  const errors = {};
  if (customer.name.length < 2 || customer.name.length > LIMITS.name) errors.name = "Escribe tu nombre.";
  if (!isValidPhone(customer.phone)) errors.phone = "Escribe un celular como 0991234567.";
  if (customer.deliveryType === "delivery" && customer.address.length < 5) {
    errors.address = "Escribe la dirección y una referencia.";
  }
  return errors;
}

// "4,75" -> 475.  Returns null when it is not a price.
export function parsePrice(value) {
  const text = String(value).trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text) * 100);
  return cents > 0 && cents <= 50000 ? cents : null;
}
