import { SERVICE_DETAILS } from "../config.js";
import { byId, h } from "../lib/dom.js";

export function formatPrice(service) {
  return `$${(service.price_cents / 100).toFixed(2)}`;
}

// The cards with a photo. The link goes to the calendar with that service chosen.
export function renderServiceCards(services) {
  byId("service-list").replaceChildren(...services.map((service) => {
    const { photo = "service-1", alt = "", text = "" } = SERVICE_DETAILS[service.id] ?? {};
    return h("li", {},
      h("img", { class: "arch", src: `img/${photo}.webp`, alt, width: 600, height: 760, loading: "lazy" }),
      h("h3", {}, service.name),
      h("p", {}, text),
      h("p", { class: "price" }, h("strong", {}, formatPrice(service)), `, ${service.minutes} min`),
      h("a", { class: "btn", href: "#book", dataset: { service: service.id }, "aria-label": `Elegir hora para ${service.name}` }, "Elegir hora"),
    );
  }));
}

// The same services as options of the booking form.
export function renderServiceOptions(services) {
  byId("services").replaceChildren(...services.map((service, index) =>
    h("label", { class: "choice" },
      h("input", { type: "radio", name: "service", value: service.id, checked: index === 0 }),
      h("span", {}, service.name, h("small", {}, `${service.minutes} min, ${formatPrice(service)}`)),
    ),
  ));
}
