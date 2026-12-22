// Settings of the site.

// Leave these two empty to use the demo (everything stays in the visitor's browser).
// With a Supabase project, write its URL and its PUBLISHABLE key here.
// Never write a secret key or the service_role key in this file: everyone can read it.
export const SUPABASE_URL = "";
export const SUPABASE_KEY = "";

export const IS_DEMO = SUPABASE_URL === "";

export const MAX_QUANTITY = 20;
export const REFRESH_ORDERS_MS = 15000;
export const PANEL_IDLE_MS = 30 * 60 * 1000;

// Same limits as supabase/schema.sql
export const LIMITS = { name: 60, address: 160, notes: 200 };

// File name in img/food and the name the owner sees.
export const FOOD_IMAGES = {
  "whole-chicken": "Pollo entero",
  "half-chicken": "Medio pollo",
  "quarter-chicken": "Cuarto de pollo",
  wings: "Alitas",
  "rice-plate": "Plato con arroz",
  fries: "Papas fritas",
  "cheese-fries": "Papas con queso",
  salad: "Ensalada",
  juice: "Jarra de jugo",
  soda: "Botella de gaseosa",
  "soda-cup": "Vaso de gaseosa",
  shake: "Batido",
  "burger-one": "Hamburguesa simple",
  "burger-two": "Hamburguesa doble",
  "burger-three": "Hamburguesa triple",
  "burger-chicken": "Hamburguesa de pollo",
  "burger-combo": "Combo",
};

export const SHOP_TEXTS = {
  brasita: { tagline: "Pollo a la brasa, papas recién hechas y salsa de la casa.", heroImage: "whole-chicken" },
  "doble-piso": { tagline: "Hamburguesas por pisos. Tú decides hasta dónde subes.", heroImage: "burger-three" },
};
