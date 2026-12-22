// Settings of the site.

// Leave these two empty to use the demo (everything stays in the visitor's browser).
// With a Supabase project, write its URL and its PUBLISHABLE key here.
// Never write a secret key or the service_role key in this file: everyone can read it.
export const SUPABASE_URL = "";
export const SUPABASE_KEY = "";

export const IS_DEMO = SUPABASE_URL === "";

export const TIME_ZONE = "America/Guayaquil";
export const PANEL_IDLE_MS = 15 * 60 * 1000;

// Photo and text of each service, by its id in the database.
export const SERVICE_DETAILS = {
  1: { photo: "service-1", alt: "Una mano escribe con lápiz en un cuaderno", text: "Un espacio solo para ti, para entender qué te pasa y qué quieres cambiar." },
  2: { photo: "service-2", alt: "Dos personas tomadas de la mano", text: "Para volver a hablar sin que todo termine en discusión." },
  3: { photo: "service-3", alt: "Una mamá y su hija miran el atardecer sobre el mar", text: "Para ordenar la convivencia y que cada uno tenga su turno." },
  4: { photo: "service-4", alt: "Caja de crayones junto a un niño que dibuja", text: "Con juego y dibujo para los más chicos, y conversación para los más grandes." },
};
