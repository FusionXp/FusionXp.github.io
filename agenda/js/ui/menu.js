import { byId } from "../lib/dom.js";

// The menu of small screens.
export function startMenu() {
  const button = byId("menu-button");

  function setOpen(isOpen) {
    button.setAttribute("aria-expanded", String(isOpen));
    byId("menu").classList.toggle("open", isOpen);
  }

  button.addEventListener("click", () => setOpen(button.getAttribute("aria-expanded") !== "true"));
  byId("menu").addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || button.getAttribute("aria-expanded") !== "true") return;
    setOpen(false);
    button.focus();
  });
}
