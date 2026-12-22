// The menu: one tab with a photo per section. All the sections are built once,
// so changing from one to another only shows and hides what is already there.
import { byId, h } from "../lib/dom.js";
import { formatMoney } from "../lib/format.js";

export function createCounter(product, quantity, isOpen) {
  if (quantity === 0) {
    return h("button", {
      class: "btn add", type: "button", disabled: !isOpen, "aria-label": `Agregar ${product.name}`,
      dataset: { change: "1", product: product.id },
    }, "Agregar");
  }
  return h("div", { class: "counter" },
    h("button", { type: "button", "aria-label": `Quitar uno de ${product.name}`, dataset: { change: "-1", product: product.id } }, "−"),
    h("span", {}, String(quantity)),
    h("button", { type: "button", "aria-label": `Agregar uno de ${product.name}`, dataset: { change: "1", product: product.id } }, "+"),
  );
}

function createDish(product) {
  return h("li", { class: product.is_available ? "dish" : "dish sold-out" },
    h("div", { class: "dish-photo" },
      h("img", { src: `img/food/${product.image}.webp`, alt: product.name, width: 720, height: 720 }),
      h("strong", { class: "price" }, formatMoney(product.price_cents)),
    ),
    h("div", { class: "dish-text" },
      h("h3", {}, product.name),
      h("p", {}, product.description),
      h("div", { class: "dish-action", dataset: { slot: product.id } }),
    ),
  );
}

export function showSection(category, moveToTabs = false) {
  for (const tab of byId("tabs").children) {
    const selected = tab.dataset.category === category;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  for (const panel of byId("panels").children) panel.hidden = panel.dataset.category !== category;
  if (moveToTabs) byId("tabs").scrollIntoView({ block: "start" });
}

export function renderMenu(products) {
  const categories = [...new Set(products.map((product) => product.category))];
  const selected = byId("tabs").querySelector("[aria-selected=true]")?.dataset.category;

  byId("tabs").replaceChildren(...categories.map((category, index) => {
    const first = products.find((product) => product.category === category);
    return h("button", { class: "tab", type: "button", role: "tab", id: `tab-${index}`, "aria-controls": `panel-${index}`, dataset: { category } },
      h("img", { src: `img/food/${first.image}.webp`, alt: "", width: 720, height: 720 }),
      h("span", {}, category),
    );
  }));

  byId("panels").replaceChildren(...categories.map((category, index) => {
    const next = categories[(index + 1) % categories.length];
    return h("div", { class: "panel", role: "tabpanel", id: `panel-${index}`, "aria-labelledby": `tab-${index}`, dataset: { category } },
      h("ul", { class: "dishes" }, ...products.filter((product) => product.category === category).map(createDish)),
      h("button", { class: "btn next-section", type: "button", dataset: { next } }, `Siguiente: ${next}`),
    );
  }));

  showSection(categories.includes(selected) ? selected : categories[0]);

  // Gets the hidden photos ready, so a section never appears with empty boxes.
  for (const photo of byId("panels").querySelectorAll("img")) photo.decode().catch(() => {});
}

// Changes only the buttons of the dishes, not the whole menu.
export function renderDishButtons(products, cart, isOpen) {
  for (const product of products) {
    const slot = byId("panels").querySelector(`[data-slot="${product.id}"]`);
    if (!product.is_available) slot.replaceChildren("Agotado");
    else slot.replaceChildren(createCounter(product, cart[product.id] ?? 0, isOpen));
  }
}

export function setupMenu() {
  const tabs = byId("tabs");
  tabs.addEventListener("click", (event) => {
    const tab = event.target.closest(".tab");
    if (tab) showSection(tab.dataset.category);
  });
  tabs.addEventListener("keydown", (event) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    const list = [...tabs.children];
    const next = list[(list.indexOf(document.activeElement) + move + list.length) % list.length];
    showSection(next.dataset.category);
    next.focus();
  });
  byId("panels").addEventListener("click", (event) => {
    const button = event.target.closest("[data-next]");
    if (button) showSection(button.dataset.next, true);
  });
}
