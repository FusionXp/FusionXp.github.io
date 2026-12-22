// Runs js/services/supabase-backend.js against the real SQL, with a small fake of the Supabase web server.
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import * as api from "../js/services/supabase-backend.js";
import { createFakeSupabase } from "./fake-supabase.js";

const order = {
  shopId: "brasita", requestId: randomUUID(), items: [{ product_id: 3, quantity: 2 }],
  name: "Ana Prueba", phone: "0991234567", deliveryType: "pickup", address: "", payment: "cash", notes: "",
};

before(async () => {
  const supabase = await createFakeSupabase();
  globalThis.fetch = async (path, options) => {
    const { status, body } = await supabase.answer(path, options.headers, JSON.parse(options.body));
    return new Response(JSON.stringify(body), { status });
  };
});

test("a customer reads the menu and orders", async () => {
  const menu = await api.getMenu("brasita");
  assert.equal(menu.products.length, 12);
  const saved = await api.createOrder(order);
  assert.equal(saved.total_cents, 950);
});

test("the panel needs a session", async () => {
  await assert.rejects(api.getOrders("brasita"), { code: "SESSION_ENDED" });
  await assert.rejects(api.signIn("dueno@ejemplo.com", "wrong"), { code: "WRONG_LOGIN" });
  await assert.rejects(api.getOrders("brasita"), { code: "SESSION_ENDED" });
});

test("the owner signs in, works and signs out", async () => {
  await api.signIn("dueno@ejemplo.com", "correct-password");
  assert.deepEqual(await api.getMyShops(), [{ id: "brasita", name: "La Brasita" }]);
  const [saved] = await api.getOrders("brasita");
  await api.setOrderStatus("brasita", saved.id, "ready");
  await api.setShopOpen("brasita", false);
  await assert.rejects(api.createOrder({ ...order, requestId: randomUUID() }), { code: "SHOP_CLOSED" });
  await api.setShopOpen("brasita", true);
  await assert.rejects(api.getOrders("doble-piso"), { code: "NOT_ALLOWED" });

  const menu = await api.getMenu("brasita");
  await api.saveProduct("brasita", { ...menu.products[2], price_cents: 500 });
  assert.equal((await api.getMenu("brasita")).products[2].price_cents, 500);

  await api.signOut();
  await assert.rejects(api.getOrders("brasita"), { code: "SESSION_ENDED" });
});
