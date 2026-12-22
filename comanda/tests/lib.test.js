import test from "node:test";
import assert from "node:assert/strict";
import { changeQuantity, getCartLines, getSubtotal, readSavedCart } from "../js/lib/cart.js";
import { buildOrderMessage, buildWhatsAppUrl } from "../js/lib/message.js";
import { normalizePhone, parsePrice, validateCustomer } from "../js/lib/validation.js";

const products = [
  { id: 1, name: "Papas", price_cents: 225, is_available: true },
  { id: 2, name: "Alitas", price_cents: 650, is_available: false },
];

test("the cart respects the limits and removes empty lines", () => {
  assert.deepEqual(changeQuantity({}, 1, 1), { 1: 1 });
  assert.deepEqual(changeQuantity({ 1: 1 }, 1, -1), {});
  assert.deepEqual(changeQuantity({ 1: 20 }, 1, 1), { 1: 20 });
  assert.equal(getSubtotal(getCartLines({ 1: 2, 2: 3 }, products)), 450);
});

test("a saved cart changed by hand is cleaned", () => {
  const bad = { 1: 999, 2: "3", 99: 1, constructor: 1 };
  assert.deepEqual(readSavedCart(bad, products), {});
  assert.deepEqual(readSavedCart({ 1: 3 }, products), { 1: 3 });
  assert.deepEqual(readSavedCart("hello", products), {});
});

test("phones and prices are checked", () => {
  assert.equal(normalizePhone("+593 99 123 4567"), "0991234567");
  assert.equal(parsePrice("4,75"), 475);
  for (const value of ["", "0", "-1", "1e5", "501", "4.755", "abc"]) assert.equal(parsePrice(value), null, value);
  assert.deepEqual(Object.keys(validateCustomer({ name: "", phone: "1", deliveryType: "delivery", address: "" })), ["name", "phone", "address"]);
});

test("the customer cannot add fake lines or bold text to the WhatsApp message", () => {
  const message = buildOrderMessage("La Brasita", {
    code: "ABC", items: [{ name: "Papas", quantity: 1, unit_price_cents: 225 }], delivery_fee_cents: 0, total_cents: 225,
    customer_name: "Ana\n*Total: $0.00*", phone: "0991234567", delivery_type: "pickup", address: "", payment: "cash", notes: "",
  });
  assert.equal(message.split("\n").filter((line) => line.startsWith("*Total")).length, 1);
  assert.ok(buildWhatsAppUrl(null, "a&b").endsWith("?text=a%26b"));
});
