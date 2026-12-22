import { FOOD_IMAGES, IS_DEMO, PANEL_IDLE_MS, REFRESH_ORDERS_MS } from "./config.js";
import { byId, h, showToast } from "./lib/dom.js";
import { getErrorText } from "./lib/errors.js";
import { dayInEcuador, DELIVERY_LABELS, formatMoney, formatTime, PAYMENT_LABELS } from "./lib/format.js";
import { cleanText, parsePrice } from "./lib/validation.js";
import { api } from "./services/api.js";
import { resetDemo } from "./services/demo-backend.js";

const FILTERS = [
  { id: "new", label: "Nuevos", statuses: ["new"], empty: "No hay pedidos nuevos. Cuando llegue uno, aparece aquí." },
  { id: "preparing", label: "En cocina", statuses: ["preparing"], empty: "No hay nada en cocina." },
  { id: "ready", label: "Listos", statuses: ["ready"], empty: "No hay pedidos esperando entrega." },
  { id: "done", label: "Terminados", statuses: ["delivered", "cancelled"], empty: "Aquí quedan los pedidos entregados y cancelados." },
];
const NEXT_STEP = {
  new: { status: "preparing", label: "Pasar a cocina" },
  preparing: { status: "ready", label: "Marcar listo" },
  ready: { status: "delivered", label: "Marcar entregado" },
};

let shopId = "";
let shop = null;
let products = [];
let orders = [];
let filter = "new";
let editedProduct = null;
let refreshTimer = null;
let lastActivity = Date.now();

// ---------- session ----------

async function signIn(event) {
  event.preventDefault();
  const button = byId("login-button");
  byId("login-error").hidden = true;
  button.disabled = true;
  button.textContent = "Entrando…";
  try {
    await api.signIn(byId("email").value.trim(), byId("password").value);
    const shops = await api.getMyShops();
    if (shops.length === 0) {
      await api.signOut();
      throw Object.assign(new Error(), { code: "NOT_ALLOWED" });
    }
    if (!IS_DEMO) byId("password").value = "";
    byId("shop-select").replaceChildren(...shops.map((item) => h("option", { value: item.id }, item.name)));
    shopId = shops[0].id;
    lastActivity = Date.now();
    byId("login-view").hidden = true;
    byId("panel-view").hidden = false;
    await loadShop();
  } catch (error) {
    byId("login-error").textContent = getErrorText(error);
    byId("login-error").hidden = false;
  }
  button.disabled = false;
  button.textContent = IS_DEMO ? "Entrar a la demo" : "Entrar";
}

function closePanel(message) {
  api.signOut();
  clearTimeout(refreshTimer);
  orders = [];
  products = [];
  byId("tickets").replaceChildren();
  byId("product-rows").replaceChildren();
  byId("product-dialog").close();
  byId("panel-view").hidden = true;
  byId("login-view").hidden = false;
  document.title = "Comanda | Panel del dueño";
  if (message) {
    byId("login-error").textContent = message;
    byId("login-error").hidden = false;
  }
}

function handleError(error) {
  if (error.code === "SESSION_ENDED") closePanel(getErrorText(error));
  else showToast(getErrorText(error));
}

// ---------- loading ----------

async function loadOrders() {
  orders = await api.getOrders(shopId);
  renderOrders();
}

async function loadMenu() {
  const menu = await api.getMenu(shopId);
  shop = menu.shop;
  products = menu.products;
  renderOpenToggle();
  renderProducts();
}

async function loadShop() {
  try {
    await loadMenu();
    await loadOrders();
    scheduleRefresh();
  } catch (error) {
    handleError(error);
  }
}

function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refresh, REFRESH_ORDERS_MS);
}

async function refresh() {
  if (Date.now() - lastActivity > PANEL_IDLE_MS && !IS_DEMO) {
    closePanel("Cerramos el panel porque nadie lo usó en 30 minutos.");
    return;
  }
  try {
    const known = new Set(orders.map((order) => order.id));
    if (!document.hidden) {
      await loadOrders();
      const added = orders.filter((order) => !known.has(order.id));
      if (added.length > 0) showToast(added.length === 1 ? "Llegó un pedido nuevo" : `Llegaron ${added.length} pedidos nuevos`);
    }
  } catch (error) {
    handleError(error);
  }
  if (!byId("panel-view").hidden) scheduleRefresh();
}

// ---------- orders ----------

function createTicket(order) {
  const next = NEXT_STEP[order.status];
  const isOpen = Boolean(next);
  const place = order.delivery_type === "delivery" ? order.address : DELIVERY_LABELS.pickup;

  return h("article", { class: `ticket order ${order.status}` },
    h("div", { class: "order-head" }, h("h2", {}, order.code), h("time", { dateTime: order.created_at }, formatTime(order.created_at))),
    order.status === "cancelled" ? h("p", { class: "cancelled-label" }, "Cancelado") : null,
    h("ul", { class: "order-items" }, ...order.items.map((item) =>
      h("li", {}, h("b", {}, String(item.quantity)), h("span", {}, item.name)),
    )),
    order.notes ? h("p", { class: "order-notes" }, order.notes) : null,
    h("p", {}, order.customer_name, h("br"), h("a", { href: `tel:${order.phone}` }, order.phone)),
    h("p", {}, place),
    h("p", { class: "ticket-total" }, h("span", {}, PAYMENT_LABELS[order.payment]), h("strong", {}, formatMoney(order.total_cents))),
    isOpen ? h("div", { class: "order-actions" },
      h("button", { class: "btn primary", type: "button", dataset: { order: order.id, status: next.status } }, next.label),
      h("button", { class: "btn", type: "button", dataset: { order: order.id, status: "cancelled" } }, "Cancelar"),
    ) : null,
  );
}

function renderOrders() {
  const current = FILTERS.find((item) => item.id === filter);
  byId("status-filters").replaceChildren(...FILTERS.map((item) => {
    const count = orders.filter((order) => item.statuses.includes(order.status)).length;
    return h("button", { type: "button", "aria-pressed": item.id === filter ? "true" : "false", dataset: { filter: item.id } },
      `${item.label} `, h("b", {}, String(count)));
  }));

  const visible = orders.filter((order) => current.statuses.includes(order.status));
  byId("tickets").replaceChildren(
    ...(visible.length > 0 ? visible.map(createTicket) : [h("p", { class: "empty" }, current.empty)]),
  );

  const today = dayInEcuador(new Date());
  const sold = orders.filter((order) => order.status !== "cancelled" && dayInEcuador(order.created_at) === today);
  byId("today-total").textContent = formatMoney(sold.reduce((sum, order) => sum + order.total_cents, 0));

  const newCount = orders.filter((order) => order.status === "new").length;
  document.title = newCount > 0 ? `(${newCount}) Pedidos nuevos` : "Comanda | Panel del dueño";
}

async function handleOrderClick(event) {
  const button = event.target.closest("[data-status]");
  if (!button) return;
  const { order, status } = button.dataset;
  if (status === "cancelled" && button.textContent !== "Sí, cancelar") {
    button.textContent = "Sí, cancelar";
    return;
  }
  button.disabled = true;
  try {
    await api.setOrderStatus(shopId, Number(order), status);
    await loadOrders();
  } catch (error) {
    button.disabled = false;
    handleError(error);
  }
}

// ---------- menu ----------

function renderOpenToggle() {
  byId("open-toggle").setAttribute("aria-checked", String(shop.is_open));
  byId("open-toggle").textContent = shop.is_open ? "Local abierto" : "Local cerrado";
}

async function toggleOpen() {
  try {
    await api.setShopOpen(shopId, !shop.is_open);
    await loadMenu();
    showToast(shop.is_open ? "Ya recibes pedidos" : "Ya no recibes pedidos");
  } catch (error) {
    handleError(error);
  }
}

function renderProducts() {
  byId("product-rows").replaceChildren(...products.map((product) =>
    h("li", { class: product.is_available ? "" : "sold-out" },
      h("img", { src: `img/food/${product.image}.webp`, alt: "", width: 72, height: 72 }),
      h("div", {}, h("b", {}, product.name), h("span", {}, `${product.category}, ${formatMoney(product.price_cents)}`)),
      h("button", { class: "btn small", type: "button", dataset: { toggle: product.id } }, product.is_available ? "Marcar agotado" : "Volver a vender"),
      h("button", { class: "btn small", type: "button", dataset: { edit: product.id } }, "Editar"),
    ),
  ));
}

function openProduct(product) {
  editedProduct = product;
  byId("product-title").textContent = product.id === null ? "Agregar producto" : "Editar producto";
  byId("product-name").value = product.name;
  byId("product-category").value = product.category;
  byId("product-description").value = product.description;
  byId("product-price").value = product.price_cents ? (product.price_cents / 100).toFixed(2) : "";
  byId("product-image").value = product.image;
  byId("product-preview").src = `img/food/${product.image}.webp`;
  byId("product-error").hidden = true;
  const categories = [...new Set(products.map((item) => item.category))];
  byId("category-list").replaceChildren(...categories.map((value) => h("option", { value })));
  byId("product-dialog").showModal();
}

async function handleProductClick(event) {
  const { edit, toggle } = event.target.closest("button")?.dataset ?? {};
  const product = products.find((item) => String(item.id) === (edit ?? toggle));
  if (!product) return;
  if (edit) {
    openProduct(product);
    return;
  }
  try {
    await api.saveProduct(shopId, { ...product, is_available: !product.is_available });
    await loadMenu();
  } catch (error) {
    handleError(error);
  }
}

async function saveProduct(event) {
  event.preventDefault();
  const product = {
    ...editedProduct,
    name: cleanText(byId("product-name").value),
    category: cleanText(byId("product-category").value),
    description: cleanText(byId("product-description").value),
    price_cents: parsePrice(byId("product-price").value),
    image: byId("product-image").value,
  };
  let problem = "";
  if (product.name.length < 2) problem = "Escribe el nombre del producto.";
  else if (product.category.length < 2) problem = "Escribe la categoría.";
  else if (product.price_cents === null) problem = "Escribe un precio entre 0.01 y 500, por ejemplo 4.75.";

  if (!problem) {
    try {
      await api.saveProduct(shopId, product);
      byId("product-dialog").close();
      await loadMenu();
      showToast("Producto guardado");
      return;
    } catch (error) {
      if (error.code === "SESSION_ENDED") {
        handleError(error);
        return;
      }
      problem = getErrorText(error);
    }
  }
  byId("product-error").textContent = problem;
  byId("product-error").hidden = false;
}

function showSection(name) {
  byId("orders-section").hidden = name !== "orders";
  byId("menu-section").hidden = name !== "menu";
  byId("orders-tab").setAttribute("aria-pressed", String(name === "orders"));
  byId("menu-tab").setAttribute("aria-pressed", String(name === "menu"));
}

// ---------- start ----------

function start() {
  // Another site must not be able to show the panel inside a frame.
  if (window.top !== window.self) {
    document.body.replaceChildren();
    return;
  }

  if (IS_DEMO) {
    byId("login-help").textContent = "Demo: los datos ya están puestos, solo entra. No escribas una contraseña tuya.";
    byId("email").value = "dueno@ejemplo.com";
    byId("password").value = "demo-demo";
    byId("email").readOnly = true;
    byId("password").readOnly = true;
    byId("login-button").textContent = "Entrar a la demo";
    byId("demo-note").hidden = false;
  }

  byId("product-image").replaceChildren(...Object.entries(FOOD_IMAGES).map(([image, label]) => h("option", { value: image }, label)));

  byId("login-form").addEventListener("submit", signIn);
  byId("sign-out").addEventListener("click", () => closePanel());
  byId("open-toggle").addEventListener("click", toggleOpen);
  byId("orders-tab").addEventListener("click", () => showSection("orders"));
  byId("menu-tab").addEventListener("click", () => showSection("menu"));
  byId("tickets").addEventListener("click", handleOrderClick);
  byId("product-rows").addEventListener("click", handleProductClick);
  byId("product-form").addEventListener("submit", saveProduct);
  byId("cancel-product").addEventListener("click", () => byId("product-dialog").close());
  byId("product-image").addEventListener("change", (event) => {
    byId("product-preview").src = `img/food/${event.target.value}.webp`;
  });
  byId("add-product").addEventListener("click", () => {
    openProduct({ id: null, name: "", category: "", description: "", price_cents: null, image: products[0]?.image ?? "fries", is_available: true });
  });
  byId("status-filters").addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    filter = button.dataset.filter;
    renderOrders();
    document.querySelector(`[data-filter="${filter}"]`).focus();
  });
  byId("shop-select").addEventListener("change", (event) => {
    shopId = event.target.value;
    loadShop();
  });
  byId("reset-demo").addEventListener("click", () => {
    resetDemo();
    loadShop();
    showToast("Demo reiniciada");
  });
  for (const name of ["pointerdown", "keydown"]) {
    document.addEventListener(name, () => {
      lastActivity = Date.now();
    });
  }
}

start();
