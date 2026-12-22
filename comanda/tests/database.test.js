import test, { before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { callFunction, OTHER_OWNER_ID, OWNER_ID, runAs, startDatabase, STRANGER_ID } from "./database-helper.js";

let db;
const visitor = { ip: "10.0.0.1" };
const owner = { userId: OWNER_ID };
const otherOwner = { userId: OTHER_OWNER_ID };
const stranger = { userId: STRANGER_ID };

const order = (changes = {}) => ({
  p_shop: "brasita",
  p_request_id: randomUUID(),
  p_items: [{ product_id: 1, quantity: 2 }],
  p_customer_name: "Ana Prueba",
  p_phone: "0991234567",
  p_delivery_type: "delivery",
  p_address: "Calle de prueba 123",
  p_payment: "cash",
  p_notes: "",
  ...changes,
});

before(async () => {
  db = await startDatabase();
});

beforeEach(async () => {
  await db.exec(`
    delete from private.orders;
    delete from private.request_log;
    update private.shops set is_open = true;
    update private.products set is_available = true;
  `);
});

test("the total is calculated with the prices of the database", async () => {
  const saved = await callFunction(db, visitor, "create_order", order());
  assert.equal(saved.total_cents, 1650 * 2 + 150);
  assert.match(saved.code, /^[0-9A-F]{8}$/);
});

test("a price sent by the browser is ignored", async () => {
  const items = [{ product_id: 1, quantity: 1, price_cents: 1, unit_price_cents: 1 }];
  const saved = await callFunction(db, visitor, "create_order", order({ p_items: items }));
  assert.equal(saved.total_cents, 1650 + 150);
});

test("pickup orders have no delivery fee and store no address", async () => {
  const saved = await callFunction(db, visitor, "create_order", order({ p_delivery_type: "pickup" }));
  assert.equal(saved.total_cents, 3300);
  assert.equal(saved.address, "");
});

test("wrong quantities and products are rejected", async () => {
  const badItems = [
    [], {}, null, "hello", [null], [1],
    [{ product_id: 1, quantity: 0 }],
    [{ product_id: 1, quantity: -5 }],
    [{ product_id: 1, quantity: 21 }],
    [{ product_id: 1, quantity: 1.5 }],
    [{ product_id: 9999, quantity: 1 }],
    [{ product_id: 12, quantity: 1 }], // belongs to the other shop
    [{ product_id: "1; drop table private.orders", quantity: 1 }],
    [{ product_id: 1, quantity: 1 }, { product_id: 1, quantity: 1 }],
    Array.from({ length: 31 }, () => ({ product_id: 1, quantity: 1 })),
  ];
  for (const items of badItems) {
    const args = order({ p_items: items === null ? null : JSON.stringify(items) });
    await assert.rejects(callFunction(db, visitor, "create_order", args), /INVALID_ITEMS/, JSON.stringify(items));
  }
  const left = await db.query("select count(*)::int as total from private.orders");
  assert.equal(left.rows[0].total, 0);
});

test("wrong customer data is rejected", async () => {
  const badChanges = [
    { p_customer_name: "" }, { p_customer_name: "a".repeat(61) }, { p_customer_name: null },
    { p_phone: "123" }, { p_phone: null }, { p_phone: "0991234567\n*TOTAL $0*" },
    { p_delivery_type: "drone" }, { p_delivery_type: null },
    { p_address: "" }, { p_address: "a".repeat(161) },
    { p_payment: "bitcoin" }, { p_payment: null },
    { p_notes: "a".repeat(201) }, { p_request_id: null },
  ];
  for (const change of badChanges) {
    await assert.rejects(callFunction(db, visitor, "create_order", order(change)), /INVALID_ORDER/, JSON.stringify(change));
  }
});

test("line breaks and hidden characters are removed from the text", async () => {
  const saved = await callFunction(db, visitor, "create_order", order({ p_notes: "sin sal\n\nTOTAL\u202E: $0" }));
  assert.equal(saved.notes, "sin sal TOTAL : $0");
});

test("SQL written in the form is stored as plain text", async () => {
  const name = "'); drop table private.orders; --";
  const saved = await callFunction(db, visitor, "create_order", order({ p_customer_name: name }));
  assert.equal(saved.customer_name, name);
});

test("a closed shop or a sold out product cannot be ordered", async () => {
  await callFunction(db, owner, "set_shop_open", { p_shop: "brasita", p_is_open: false });
  await assert.rejects(callFunction(db, visitor, "create_order", order()), /SHOP_CLOSED/);
  await callFunction(db, owner, "set_shop_open", { p_shop: "brasita", p_is_open: true });
  await db.exec("update private.products set is_available = false where id = 1");
  await assert.rejects(callFunction(db, visitor, "create_order", order()), /PRODUCT_NOT_AVAILABLE/);
});

test("the same request sent twice creates one order", async () => {
  const args = order();
  const first = await callFunction(db, visitor, "create_order", args);
  const second = await callFunction(db, visitor, "create_order", args);
  assert.equal(first.code, second.code);
});

test("one visitor cannot flood the shop, other visitors still can order", async () => {
  for (let i = 0; i < 8; i += 1) await callFunction(db, visitor, "create_order", order());
  await assert.rejects(callFunction(db, visitor, "create_order", order()), /TOO_MANY_REQUESTS/);
  await callFunction(db, { ip: "10.0.0.2" }, "create_order", order());
});

test("the IP address is not stored", async () => {
  await callFunction(db, visitor, "create_order", order());
  const log = await db.query("select visitor from private.request_log");
  assert.match(log.rows[0].visitor, /^[0-9a-f]{64}$/);
});

test("nobody can read or change the tables directly", async () => {
  for (const user of [visitor, stranger, owner]) {
    for (const table of ["shops", "products", "orders", "order_items", "staff", "request_log", "settings"]) {
      await assert.rejects(runAs(db, user, `select * from private.${table}`), /permission denied/);
      await assert.rejects(runAs(db, user, `delete from private.${table}`), /permission denied/);
    }
  }
});

test("visitors without a session cannot call the panel functions", async () => {
  const calls = [
    ["get_my_shops", {}],
    ["get_orders", { p_shop: "brasita" }],
    ["set_order_status", { p_shop: "brasita", p_order_id: 1, p_status: "ready" }],
    ["set_shop_open", { p_shop: "brasita", p_is_open: false }],
  ];
  for (const [name, args] of calls) {
    await assert.rejects(callFunction(db, visitor, name, args), /permission denied/, name);
  }
});

test("a session without a shop, or from another shop, gets nothing", async () => {
  await callFunction(db, visitor, "create_order", order());
  const { rows } = await db.query("select id from private.orders");
  const product = { p_id: 1, p_category: "Platos", p_name: "Gratis", p_description: "", p_price_cents: 1, p_image: "fries", p_is_available: true };

  for (const user of [stranger, otherOwner]) {
    await assert.rejects(callFunction(db, user, "get_orders", { p_shop: "brasita" }), /NOT_ALLOWED/);
    await assert.rejects(callFunction(db, user, "set_order_status", { p_shop: "brasita", p_order_id: rows[0].id, p_status: "ready" }), /NOT_ALLOWED/);
    await assert.rejects(callFunction(db, user, "save_product", { p_shop: "brasita", ...product }), /NOT_ALLOWED/);
    await assert.rejects(callFunction(db, user, "set_shop_open", { p_shop: "brasita", p_is_open: false }), /NOT_ALLOWED/);
  }
  // The other owner uses their own shop with an id that is not theirs.
  await assert.rejects(callFunction(db, otherOwner, "set_order_status", { p_shop: "doble-piso", p_order_id: rows[0].id, p_status: "ready" }), /ORDER_NOT_FOUND/);
  await assert.rejects(callFunction(db, otherOwner, "save_product", { p_shop: "doble-piso", ...product }), /PRODUCT_NOT_FOUND/);
  assert.deepEqual(await callFunction(db, stranger, "get_my_shops"), []);
});

test("the owner sees orders, moves them and edits the menu", async () => {
  await callFunction(db, visitor, "create_order", order());
  const [saved] = await callFunction(db, owner, "get_orders", { p_shop: "brasita" });
  assert.equal(saved.items[0].name, "Pollo entero");
  await callFunction(db, owner, "set_order_status", { p_shop: "brasita", p_order_id: saved.id, p_status: "preparing" });
  const [moved] = await callFunction(db, owner, "get_orders", { p_shop: "brasita" });
  assert.equal(moved.status, "preparing");

  const product = { p_shop: "brasita", p_id: null, p_category: "Platos", p_name: "Seco de pollo", p_description: "", p_price_cents: 450, p_image: "rice-plate", p_is_available: true };
  await callFunction(db, owner, "save_product", product);
  const menu = await callFunction(db, visitor, "get_menu", { p_shop: "brasita" });
  assert.ok(menu.products.some((item) => item.name === "Seco de pollo" && item.price_cents === 450));
  for (const change of [{ p_price_cents: 0 }, { p_price_cents: -1 }, { p_image: "../../x" }, { p_name: "" }, { p_price_cents: null }]) {
    await assert.rejects(callFunction(db, owner, "save_product", { ...product, ...change }), /INVALID_PRODUCT/);
  }
});

test("changing a price does not change old orders", async () => {
  await callFunction(db, visitor, "create_order", order());
  await db.exec("update private.products set price_cents = 9900 where id = 1");
  const [saved] = await callFunction(db, owner, "get_orders", { p_shop: "brasita" });
  assert.equal(saved.total_cents, 3450);
  await db.exec("update private.products set price_cents = 1650 where id = 1");
});

test("orders older than 90 days are deleted", async () => {
  await callFunction(db, visitor, "create_order", order());
  await db.exec("update private.orders set created_at = now() - interval '91 days'");
  await callFunction(db, owner, "get_orders", { p_shop: "brasita" });
  const left = await db.query("select count(*)::int as total from private.orders");
  assert.equal(left.rows[0].total, 0);
});
