import { IS_DEMO, SHOP_TEXTS } from "./config.js";
import { changeQuantity, getCartLines, getCount, getSubtotal, readSavedCart } from "./lib/cart.js";
import { byId, h, showToast } from "./lib/dom.js";
import { getErrorText } from "./lib/errors.js";
import { formatMoney } from "./lib/format.js";
import { buildOrderMessage, buildWhatsAppUrl } from "./lib/message.js";
import { cleanText, normalizePhone, validateCustomer } from "./lib/validation.js";
import { api } from "./services/api.js";
import { readStorage, writeStorage } from "./services/storage.js";

const shopId = document.documentElement.dataset.shop;
const cartKey = `comanda:cart:${shopId}`;
const checkout = byId("checkout");
const form = byId("order-form");

let shop = null;
let products = [];
let cart = {};
let requestId = crypto.randomUUID();
let sending = false;

// ---------- menu ----------

function createCounter(product) {
  const quantity = cart[product.id] ?? 0;
  if (quantity === 0) {
    return h("button", {
      class: "btn add", type: "button", disabled: !shop.is_open,
      "aria-label": `Agregar ${product.name}`,
      dataset: { change: "1", product: product.id },
    }, "Agregar");
  }
  return h("div", { class: "counter" },
    h("button", { type: "button", "aria-label": `Quitar uno de ${product.name}`, dataset: { change: "-1", product: product.id } }, "−"),
    h("span", {}, String(quantity)),
    h("button", { type: "button", "aria-label": `Agregar uno de ${product.name}`, dataset: { change: "1", product: product.id } }, "+"),
  );
}

function createProduct(product) {
  return h("li", { class: product.is_available ? "product" : "product sold-out" },
    h("img", { src: `img/food/${product.image}.svg`, alt: "", width: 240, height: 200, loading: "lazy" }),
    h("div", { class: "product-text" },
      h("h3", {}, product.name),
      h("p", {}, product.description),
      h("strong", {}, formatMoney(product.price_cents)),
    ),
    h("div", { class: "product-action" }, product.is_available ? createCounter(product) : "Agotado"),
  );
}

function renderMenu() {
  const categories = [...new Set(products.map((product) => product.category))];
  const sections = categories.map((category, index) =>
    h("section", { id: `category-${index}` },
      h("h2", {}, category),
      h("ul", { class: "products" }, ...products.filter((product) => product.category === category).map(createProduct)),
    ),
  );
  byId("menu").replaceChildren(...sections);
  byId("category-links").replaceChildren(
    ...categories.map((category, index) => h("a", { href: `#category-${index}` }, category)),
  );
}

function renderShop() {
  const texts = SHOP_TEXTS[shopId];
  document.title = `${shop.name} | Pide en línea`;
  byId("shop-name").textContent = shop.name;
  byId("shop-tagline").textContent = texts.tagline;
  byId("hero-image").src = `img/food/${texts.heroImage}.svg`;
  byId("open-state").textContent = shop.is_open ? "Abierto ahora" : "Cerrado por ahora. Puedes ver el menú.";
  byId("open-state").classList.toggle("closed", !shop.is_open);
  byId("open-state").hidden = false;
  byId("delivery-label").textContent = `A domicilio (${formatMoney(shop.delivery_fee_cents)})`;
}

// ---------- cart ----------

function createLines(lines) {
  if (lines.length === 0) return h("p", { class: "empty" }, "Aún no agregas nada. Elige algo del menú.");
  return h("ul", { class: "lines" }, ...lines.map((line) =>
    h("li", {},
      h("span", { class: "line-name" }, line.product.name),
      createCounter(line.product),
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

  byId("side-lines").replaceChildren(createLines(lines));
  byId("checkout-lines").replaceChildren(createLines(lines));
  byId("side-total").textContent = formatMoney(subtotal);
  byId("checkout-total").textContent = formatMoney(count > 0 ? subtotal + fee : 0);
  byId("bottom-count").textContent = count === 1 ? "Ver 1 producto" : `Ver ${count} productos`;
  byId("bottom-total").textContent = formatMoney(subtotal);
  byId("bottom-bar").hidden = !canOrder;
  byId("open-checkout").disabled = !canOrder;
  byId("send-order").disabled = !canOrder || sending;
  byId("address-field").hidden = getDeliveryType() === "pickup";
}

function handleCounterClick(event) {
  const button = event.target.closest("[data-change]");
  if (!button) return;
  const container = button.closest("#menu, #side-lines, #checkout-lines");
  const productId = button.dataset.product;

  cart = changeQuantity(cart, productId, Number(button.dataset.change));
  requestId = crypto.randomUUID();
  writeStorage(cartKey, cart);
  renderMenu();
  renderCart();

  // The buttons were made again, so give the keyboard focus back.
  const same = container.querySelector(`[data-product="${productId}"][data-change="${button.dataset.change}"]`);
  const other = container.querySelector(`[data-product="${productId}"]`);
  (same ?? other)?.focus({ preventScroll: true });
}

// ---------- order ----------

function openCheckout() {
  byId("checkout-step").hidden = false;
  byId("done-step").hidden = true;
  byId("form-error").hidden = true;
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
    writeStorage(cartKey, cart);
    form.elements.notes.value = "";
    showDone(order, getSubtotal(lines) + fee);
  } catch (error) {
    byId("form-error").textContent = getErrorText(error);
    byId("form-error").hidden = false;
    if (["PRODUCT_NOT_AVAILABLE", "INVALID_ITEMS", "SHOP_CLOSED"].includes(error.code)) await loadMenu().catch(() => {});
  }

  sending = false;
  byId("send-order").textContent = "Hacer el pedido";
  renderMenu();
  renderCart();
}

// ---------- start ----------

async function loadMenu() {
  const menu = await api.getMenu(shopId);
  if (!menu) throw new Error("Shop not found");
  shop = menu.shop;
  products = menu.products;
  cart = readSavedCart(readStorage(cartKey), products);
  renderShop();
  renderMenu();
  renderCart();
}

async function start() {
  byId("demo-bar").hidden = !IS_DEMO;
  document.querySelector(`[data-shop-link="${shopId}"]`)?.setAttribute("aria-current", "page");
  byId("privacy-text").textContent = IS_DEMO
    ? "Esta es una demo. Lo que escribas se queda en tu navegador y no llega a ningún servidor. Usa datos inventados."
    : "Usamos tu nombre, celular y dirección solo para preparar y entregar tu pedido. Los borramos después de 90 días.";

  document.addEventListener("click", handleCounterClick);
  byId("open-checkout").addEventListener("click", openCheckout);
  byId("open-checkout-mobile").addEventListener("click", openCheckout);
  byId("close-checkout").addEventListener("click", () => checkout.close());
  byId("new-order").addEventListener("click", () => checkout.close());
  form.addEventListener("submit", sendOrder);
  form.addEventListener("change", renderCart);

  try {
    await loadMenu();
  } catch (error) {
    byId("shop-name").textContent = "Menú no disponible";
    const retry = h("button", { class: "btn primary", type: "button" }, "Intentar otra vez");
    retry.addEventListener("click", () => window.location.reload());
    byId("menu").replaceChildren(h("p", {}, getErrorText(error)), retry);
    showToast(getErrorText(error));
  }
}

start();
