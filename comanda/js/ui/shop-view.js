// Cover, kitchen, photo strip and facts of the selected shop.
import { SHOP_TEXTS } from "../config.js";
import { byId, h } from "../lib/dom.js";
import { formatMoney } from "../lib/format.js";
import { showSection } from "./menu-view.js";

// Shows the colors and the cover at once, before the menu arrives.
export function renderCover(shopId) {
  document.documentElement.dataset.shop = shopId;
  byId("hero-phone").srcset = `img/hero/${shopId}-phone.webp`;
  byId("hero-photo").src = `img/hero/${shopId}.webp`;
  for (const id of ["hero-mark", "nav-mark", "footer-mark"]) byId(id).src = `img/${shopId}-mark.svg`;
  byId("shop-tagline").textContent = SHOP_TEXTS[shopId].tagline;
  for (const link of document.querySelectorAll("[data-shop-link]")) {
    if (link.dataset.shopLink === shopId) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function renderKitchen(shopId, texts) {
  byId("story-title").textContent = texts.storyTitle;
  byId("story-text").textContent = texts.story;
  const photos = texts.photoTexts.map((text, index) =>
    h("button", { class: "print", type: "button", "aria-label": `Traer al frente: ${text}` },
      h("img", { src: `img/story/${shopId}-${index + 1}.webp`, alt: text, width: 560, height: 700, loading: "lazy" }),
    ),
  );
  const recipe = h("button", { class: "print recipe", type: "button" },
    h("b", {}, texts.recipeTitle),
    ...texts.recipe.map((line) => h("span", {}, line)),
  );
  byId("prints").replaceChildren(...photos, recipe);
}

function renderStrip(products) {
  const categories = [...new Set(products.map((product) => product.category))];
  const photos = categories.flatMap((category) => products.filter((product) => product.category === category).slice(1, 3));
  byId("strip").replaceChildren(...photos.slice(0, 5).map((product) =>
    h("button", { type: "button", "aria-label": `Ver ${product.name} en el menú`, dataset: { category: product.category } },
      h("img", { src: `img/food/${product.image}.webp`, alt: "", width: 720, height: 720, loading: "lazy" }),
    ),
  ));
}

export function renderShop(shop, products) {
  const texts = SHOP_TEXTS[shop.id];
  document.title = `${shop.name} | Pide en línea`;
  byId("shop-name").textContent = shop.name;
  byId("nav-name").textContent = shop.name;
  byId("open-state").textContent = shop.is_open ? "Abierto, recibimos pedidos" : "Cerrado por ahora. Puedes ver el menú.";
  byId("open-state").classList.toggle("closed", !shop.is_open);
  byId("open-state").hidden = false;
  byId("delivery-label").textContent = `A domicilio (${formatMoney(shop.delivery_fee_cents)})`;
  byId("fact-delivery").textContent = `${formatMoney(shop.delivery_fee_cents)} a domicilio, gratis si lo retiras`;
  byId("fact-hours").textContent = texts.hours;

  const star = products.find((product) => product.id === texts.star && product.is_available);
  byId("add-star").hidden = !star || !shop.is_open;
  if (star) {
    byId("add-star").textContent = `Agregar ${star.name}, ${formatMoney(star.price_cents)}`;
    byId("add-star").dataset.product = star.id;
  }

  renderKitchen(shop.id, texts);
  renderStrip(products);
}

export function setupShopView() {
  let top = 10;
  byId("prints").addEventListener("click", (event) => {
    const print = event.target.closest(".print");
    if (!print) return;
    for (const other of byId("prints").children) other.classList.toggle("front", other === print);
    top += 1;
    print.style.zIndex = top;
  });
  byId("strip").addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (button) showSection(button.dataset.category, true);
  });
}
