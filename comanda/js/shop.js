import { IS_DEMO, SHOP_TEXTS } from "./config.js";
import { changeQuantity, getCartLines, getCount, getSubtotal, readSavedCart } from "./lib/cart.js";
import { byId, h, showToast } from "./lib/dom.js";
import { getErrorText } from "./lib/errors.js";
import { formatMoney } from "./lib/format.js";
import { buildOrderMessage, buildWhatsAppUrl } from "./lib/message.js";
import { cleanText, normalizePhone, validateCustomer } from "./lib/validation.js";
import { api } from "./services/api.js";
import { readStorage, writeStorage } from "./services/storage.js";
import { startEmbers } from "./ui/embers.js";
import { createCounter, renderDishButtons, renderMenu, setupMenu } from "./ui/menu-view.js";
import { renderCover, renderShop, setupShopView } from "./ui/shop-view.js";

const checkout = byId("checkout");
const form = byId("order-form");

let shopId = document.documentElement.dataset.shop;
let shop = null;
let products = [];
let cart = {};
let requestId = crypto.randomUUID();
let sending = false;

// ---------- cart ----------

function getCartKey() {
  return `comanda:cart:${shopId}`;
}

function createLines(lines) {
  if (lines.length === 0) return h("p", { class: "empty" }, "Aún no agregas nada. Elige algo del menú.");
  return h("ul", { class: "lines" }, ...lines.map((line) =>
    h("li", {},
      h("img", { src: `img/food/${line.product.image}.webp`, alt: "", width: 720, height: 720 }),
      h("span", { class: "line-name" }, line.product.name),
      createCounter(line.product, line.quantity, shop.is_open),
      h("span", { class: "line-total" }, formatMoney(line.total)),
    ),
  ));
}

function getDeliveryType() {
  return form.elements.delivery.value;
}

function renderCart() {
  const lines = getCartLines(cart, products);
  const subtotal = getSubtotal(lines);
  const count = getCount(lines);
  const fee = getDeliveryType() === "delivery" ? shop.delivery_fee_cents : 0;
  const canOrder = count > 0 && shop.is_open;

  byId("checkout-lines").replaceChildren(createLines(lines));
  byId("checkout-total").textContent = formatMoney(count > 0 ? subtotal + fee : 0);
  form.hidden = count === 0;
  byId("cart-label").textContent = count > 0 ? formatMoney(subtotal) : "Tu pedido";
  byId("cart-count").textContent = String(count);
  byId("cart-count").hidden = count === 0;
  byId("bottom-count").textContent = count === 1 ? "Ver 1 producto" : `Ver ${count} productos`;
  byId("bottom-total").textContent = formatMoney(subtotal);
  byId("bottom-bar").hidden = !canOrder;
  byId("send-order").disabled = !canOrder || sending;
  byId("address-field").hidden = getDeliveryType() === "pickup";
}

function renderAll() {
  renderDishButtons(products, cart, shop.is_open);
  renderCart();
}

function addToCart(productId, change) {
  cart = changeQuantity(cart, productId, change);
  requestId = crypto.randomUUID();
  writeStorage(getCartKey(), cart);
  renderAll();
  byId("open-cart").classList.remove("bump");
  void byId("open-cart").offsetWidth; // Restarts the small jump of the cart button.
  byId("open-cart").classList.add("bump");
}

function handleCounterClick(event) {
  const button = event.target.closest("[data-change]");
  if (!button) return;
  const container = button.closest("#panels, #checkout-lines");
  const { product, change } = button.dataset;
  addToCart(product, Number(change));

  // The buttons were made again, so give the keyboard focus back.
  const same = container.querySelector(`[data-product="${product}"][data-change="${change}"]`);
  const other = container.querySelector(`[data-product="${product}"]`);
  (same ?? other)?.focus({ preventScroll: true });
}

// ---------- order ----------

function openCheckout() {
  byId("checkout-step").hidden = false;
  byId("done-step").hidden = true;
  byId("form-error").hidden = true;
  renderCart();
  checkout.showModal();
  checkout.scrollTop = 0;
}

function readCustomer() {
  return {
    name: cleanText(form.elements.name.value),
    phone: normalizePhone(form.elements.phone.value),
    deliveryType: getDeliveryType(),
    address: getDeliveryType() === "delivery" ? cleanText(form.elements.address.value) : "",
    payment: form.elements.payment.value,
    notes: cleanText(form.elements.notes.value),
  };
}

function showFieldErrors(errors) {
  for (const field of ["name", "phone", "address"]) {
    const message = byId(`${field}-error`);
    message.textContent = errors[field] ?? "";
    message.hidden = !errors[field];
    byId(field).setAttribute("aria-invalid", errors[field] ? "true" : "false");
  }
  const firstWrong = ["address", "phone", "name"].filter((field) => errors[field]).pop();
  if (firstWrong) byId(firstWrong).focus();
}

function showDone(order, expectedTotal) {
  byId("done-code").textContent = order.code;
  byId("done-total").textContent = formatMoney(order.total_cents);
  byId("price-changed").hidden = order.total_cents === expectedTotal;
  byId("done-text").textContent = IS_DEMO
    ? "Es una demo: el pedido aparece en el panel de este navegador. Si abres WhatsApp, elige enviártelo a ti."
    : "Envíalo por WhatsApp para que el local lo confirme contigo.";
  byId("whatsapp-link").href = buildWhatsAppUrl(shop.whatsapp, buildOrderMessage(shop.name, order));
  byId("checkout-step").hidden = true;
  byId("done-step").hidden = false;
  byId("done-title").focus();
}

async function sendOrder(event) {
  event.preventDefault();
  if (sending) return;

  const customer = readCustomer();
  const errors = validateCustomer(customer);
  showFieldErrors(errors);
  if (Object.keys(errors).length > 0) return;

  const lines = getCartLines(cart, products);
  if (lines.length === 0) return;
  const fee = customer.deliveryType === "delivery" ? shop.delivery_fee_cents : 0;

  sending = true;
  byId("send-order").textContent = "Guardando tu pedido…";
  byId("form-error").hidden = true;
  renderCart();

  try {
    const order = await api.createOrder({
      ...customer,
      shopId,
      requestId,
      items: lines.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
    });
    cart = {};
    requestId = crypto.randomUUID();
    writeStorage(getCartKey(), cart);
    form.elements.notes.value = "";
    showDone(order, getSubtotal(lines) + fee);
  } catch (error) {
    byId("form-error").textContent = getErrorText(error);
    byId("form-error").hidden = false;
    if (["PRODUCT_NOT_AVAILABLE", "INVALID_ITEMS", "SHOP_CLOSED"].includes(error.code)) await loadMenu().catch(() => {});
  }

  sending = false;
  byId("send-order").textContent = "Hacer el pedido";
  renderAll();
}

// ---------- start ----------

async function loadMenu() {
  const wantedShop = shopId;
  const menu = await api.getMenu(wantedShop);
  if (!menu) throw new Error("Shop not found");
  if (wantedShop !== shopId) return; // Another shop was chosen while this one was loading.
  shop = menu.shop;
  products = menu.products;
  cart = readSavedCart(readStorage(getCartKey()), products);
  renderShop(shop, products);
  renderMenu(products);
  renderAll();
}

function showLoadError(error) {
  const retry = h("button", { class: "btn primary", type: "button" }, "Intentar otra vez");
  retry.addEventListener("click", () => window.location.reload());
  byId("panels").replaceChildren(h("p", {}, getErrorText(error)), retry);
}

// Changes the shop without loading the page again.
async function openShop(newShopId) {
  shopId = newShopId;
  requestId = crypto.randomUUID();
  renderCover(shopId);
  try {
    await loadMenu();
  } catch (error) {
    showLoadError(error);
  }
}

function readShopFromAddress() {
  const wanted = new URLSearchParams(window.location.search).get("shop");
  return Object.hasOwn(SHOP_TEXTS, wanted) ? wanted : Object.keys(SHOP_TEXTS)[0];
}

function handleShopLink(event) {
  const link = event.target.closest("[data-shop-link]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (link.dataset.shopLink === shopId) return;
  window.history.pushState(null, "", link.getAttribute("href"));
  window.scrollTo(0, 0);
  openShop(link.dataset.shopLink);
}

function start() {
  byId("demo-bar").hidden = !IS_DEMO;
  byId("privacy-text").textContent = IS_DEMO
    ? "Esta es una demo con un negocio inventado. Lo que escribas se queda en tu navegador y no llega a ningún servidor."
    : "Usamos tu nombre, celular y dirección solo para preparar y entregar tu pedido. Los borramos después de 90 días.";

  setupMenu();
  setupShopView();
  startEmbers(byId("embers"));

  document.addEventListener("click", handleCounterClick);
  document.addEventListener("click", handleShopLink);
  window.addEventListener("popstate", () => {
    if (readShopFromAddress() !== shopId) openShop(readShopFromAddress());
  });
  byId("add-star").addEventListener("click", (event) => {
    addToCart(event.currentTarget.dataset.product, 1);
    showToast("Agregado a tu pedido");
  });
  byId("open-cart").addEventListener("click", openCheckout);
  byId("open-cart-mobile").addEventListener("click", openCheckout);
  byId("close-checkout").addEventListener("click", () => checkout.close());
  checkout.addEventListener("click", (event) => {
    if (event.target === checkout) checkout.close();
  });
  byId("new-order").addEventListener("click", () => checkout.close());
  form.addEventListener("submit", sendOrder);
  form.addEventListener("change", renderCart);

  openShop(shopId);
}

start();
