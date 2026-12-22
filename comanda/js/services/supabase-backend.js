// Talks to Supabase with fetch. Only the functions of supabase/schema.sql can be called.
import { SUPABASE_KEY, SUPABASE_URL } from "../config.js";
import { ApiError } from "../lib/errors.js";

// The session lives only in memory: closing or reloading the page signs the owner out,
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

export function getMenu(shopId) {
  return callPublic("get_menu", { p_shop: shopId });
}

export function createOrder(order) {
  return callPublic("create_order", {
    p_shop: order.shopId,
    p_request_id: order.requestId,
    p_items: order.items,
    p_customer_name: order.name,
    p_phone: order.phone,
    p_delivery_type: order.deliveryType,
    p_address: order.address,
    p_payment: order.payment,
    p_notes: order.notes,
  });
}

export function getMyShops() {
  return callPrivate("get_my_shops", {});
}

export function getOrders(shopId) {
  return callPrivate("get_orders", { p_shop: shopId });
}

export function setOrderStatus(shopId, orderId, status) {
  return callPrivate("set_order_status", { p_shop: shopId, p_order_id: orderId, p_status: status });
}

export function saveProduct(shopId, product) {
  return callPrivate("save_product", {
    p_shop: shopId,
    p_id: product.id,
    p_category: product.category,
    p_name: product.name,
    p_description: product.description,
    p_price_cents: product.price_cents,
    p_image: product.image,
    p_is_available: product.is_available,
  });
}

export function setShopOpen(shopId, isOpen) {
  return callPrivate("set_shop_open", { p_shop: shopId, p_is_open: isOpen });
}
