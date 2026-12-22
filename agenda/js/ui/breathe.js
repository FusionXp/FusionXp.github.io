import { byId } from "../lib/dom.js";

// Breathing exercise: the sun goes up while you breathe in and down while you breathe out.
const BREATHE_IN_MS = 4000;
const BREATHE_OUT_MS = 6000;
const TOTAL = 6;

let timer = null;
let count = 0;

function show(step, text) {
  byId("scene").dataset.step = step;
  byId("breathe-text").textContent = text;
}

function finish(text) {
  clearTimeout(timer);
  timer = null;
  show("", text);
  byId("breathe-button").textContent = "Empezar otra vez";
}

function breatheOut() {
  show("out", "Exhala");
  timer = setTimeout(breatheIn, BREATHE_OUT_MS);
}

function breatheIn() {
  if (count === TOTAL) {
    finish("Listo. Vuelve cuando lo necesites.");
    return;
  }
  count += 1;
  show("in", "Inhala");
  timer = setTimeout(breatheOut, BREATHE_IN_MS);
}

export function startBreathe() {
  byId("breathe-button").addEventListener("click", () => {
    if (timer) {
      finish("Cuando quieras");
      return;
    }
    count = 0;
    byId("breathe-button").textContent = "Parar";
    breatheIn();
  });
}
