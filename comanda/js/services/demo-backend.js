// The demo: same functions as supabase-backend.js, but the data never leaves the browser.
// This is not security, it only lets people try the system without a server.
import { DEMO_SHOPS } from "../data/demo-shops.js";
import { ApiError } from "../lib/errors.js";
import { readStorage, removeStorage, writeStorage } from "./storage.js";

const KEY = "comanda:demo";
const VERSION = 2; // Change it when the demo menu changes.
let signedIn = false;

function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60000).toISOString();
}

function makeSampleOrders() {
  return {
    brasita: [
      { id: 2, code: "DEMO-002", customer_name: "Cliente de ejemplo", phone: "0990000002", delivery_type: "delivery", address: "Dirección de ejemplo, casa azul", payment: "transfer", notes: "Sin ensalada", delivery_fee_cents: 150, total_cents: 2225, status: "new", created_at: minutesAgo(4), items: [{ name: "Pollo entero", quantity: 1, unit_price_cents: 1650 }, { name: "Limonada", quantity: 1, unit_price_cents: 200 }, { name: "Papas fritas", quantity: 1, unit_price_cents: 225 }] },
      { id: 1, code: "DEMO-001", customer_name: "Cliente de ejemplo", phone: "0990000001", delivery_type: "pickup", address: "", payment: "cash", notes: "", delivery_fee_cents: 0, total_cents: 1300, status: "preparing", created_at: minutesAgo(16), items: [{ name: "Alitas BBQ", quantity: 2, unit_price_cents: 650 }] },
    ],
    "doble-piso": [
      { id: 1, code: "DEMO-001", customer_name: "Cliente de ejemplo", phone: "0990000001", delivery_type: "pickup", address: "", payment: "cash", notes: "La carne bien cocida", delivery_fee_cents: 0, total_cents: 895, status: "new", created_at: minutesAgo(6), items: [{ name: "Doble piso", quantity: 1, unit_price_cents: 695 }, { name: "Papas fritas", quantity: 1, unit_price_cents: 200 }] },
    ],
  };
}

function loadData() {
  const saved = readStorage(KEY);
  if (saved?.version === VERSION && Array.isArray(saved.shops) && saved.orders) return saved;
  return { version: VERSION, shops: structuredClone(DEMO_SHOPS), orders: makeSampleOrders() };
}

function saveData(data) {
  writeStorage(KEY, data);
}

function findShop(data, shopId) {
  const shop = data.shops.find((item) => item.id === shopId);
  if (!shop) throw new ApiError("SHOP_NOT_FOUND");
  return shop;
}

function requireSession() {
  if (!signedIn) throw new ApiError("SESSION_ENDED");
}

export function resetDemo() {
  removeStorage(KEY);
}

export async function signIn() {
  signedIn = true;
}

export async function signOut() {
  signedIn = false;
}

export async function getMenu(shopId) {
  const { products, ...shop } = findShop(loadData(), shopId);
  return { shop, products };
}

export async function createOrder(order) {
  const data = loadData();
  const shop = findShop(data, order.shopId);
  if (!shop.is_open) throw new ApiError("SHOP_CLOSED");

  const items = order.items.map((item) => {
    const product = shop.products.find((candidate) => candidate.id === item.product_id);
    if (!product) throw new ApiError("INVALID_ITEMS");
    if (!product.is_available) throw new ApiError("PRODUCT_NOT_AVAILABLE");
    return { name: product.name, unit_price_cents: product.price_cents, quantity: item.quantity };
  });
  const fee = order.deliveryType === "delivery" ? shop.delivery_fee_cents : 0;
  const total = items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, fee);
  const orders = data.orders[shop.id];

  const newOrder = {
    id: orders.length + 1,
    code: crypto.randomUUID().slice(0, 8).toUpperCase(),
    customer_name: order.name,
    phone: order.phone,
    delivery_type: order.deliveryType,
    address: order.deliveryType === "delivery" ? order.address : "",
    payment: order.payment,
    notes: order.notes,
    delivery_fee_cents: fee,
    total_cents: total,
    status: "new",
    created_at: new Date().toISOString(),
    items,
  };
  orders.unshift(newOrder);
  saveData(data);
  return newOrder;
}

export async function getMyShops() {
  requireSession();
  return loadData().shops.map((shop) => ({ id: shop.id, name: shop.name }));
}

export async function getOrders(shopId) {
  requireSession();
  return loadData().orders[shopId];
}

export async function setOrderStatus(shopId, orderId, status) {
  requireSession();
  const data = loadData();
  const order = data.orders[shopId].find((item) => item.id === orderId);
  if (!order) throw new ApiError("ORDER_NOT_FOUND");
  order.status = status;
  saveData(data);
}

export async function saveProduct(shopId, product) {
  requireSession();
  const data = loadData();
  const shop = findShop(data, shopId);
  if (product.id === null) {
    const ids = data.shops.flatMap((item) => item.products.map((existing) => existing.id));
    shop.products.push({ ...product, id: Math.max(...ids) + 1 });
  } else {
    shop.products = shop.products.map((item) => (item.id === product.id ? product : item));
  }
  saveData(data);
}

export async function setShopOpen(shopId, isOpen) {
  requireSession();
  const data = loadData();
  findShop(data, shopId).is_open = isOpen;
  saveData(data);
}
