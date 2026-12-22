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
  "half-chicken": "Medio pollo con papas",
  "quarter-chicken": "Pollo con arroz",
  wings: "Alitas",
  "crispy-chicken": "Pollo crocante",
  nuggets: "Nuggets",
  "burger-classic": "Hamburguesa con queso",
  "burger-bacon": "Hamburguesa con tocino",
  "burger-avocado": "Hamburguesa con aguacate",
  "burger-mushroom": "Hamburguesa con champiñones",
  "burger-crispy": "Hamburguesa de pollo",
  "burger-teriyaki": "Hamburguesa con piña",
  fries: "Papas fritas",
  "onion-rings": "Aros de cebolla",
  mozzarella: "Dedos de queso",
  salad: "Ensalada",
  lemonade: "Limonada",
  cola: "Gaseosa",
  "iced-tea": "Té helado",
  "shake-vanilla": "Malteada de vainilla",
  "shake-chocolate": "Malteada de chocolate",
  sundae: "Copa de helado",
  cookie: "Galleta",
};

// Texts of each shop. "star" is the product id offered on the cover.
export const SHOP_TEXTS = {
  brasita: {
    tagline: "Pollo asado a la brasa, con romero, limón y paciencia.",
    star: 1,
    storyTitle: "Fuego lento desde la mañana",
    story: "El pollo pasa la noche en adobo y entra a la brasa cuando el carbón ya está blanco. Por eso sale dorado por fuera y jugoso por dentro.",
    recipeTitle: "El adobo",
    recipe: ["Ajo y comino", "Romero fresco", "Limón", "Ají molido", "Una noche de espera"],
    photoTexts: ["Pechuga a la brasa con marcas de parrilla", "Ají molido sobre madera", "Pollo asado con sal en grano"],
    hours: "Todos los días, de 11:00 a 22:00",
  },
  "doble-piso": {
    tagline: "Hamburguesas por pisos. Tú decides hasta dónde subes.",
    star: 14,
    storyTitle: "Cada piso se arma al momento",
    story: "La carne se muele el mismo día y toca la plancha solo cuando haces el pedido. El pan se tuesta en la misma plancha, con mantequilla.",
    recipeTitle: "La salsa",
    recipe: ["Tomate asado", "Mostaza", "Pepinillo picado", "Humo de leña", "Un toque de miel"],
    photoTexts: ["Carne con marcas de parrilla", "Salsa de tomate de la casa", "Hamburguesa con berenjena y queso"],
    hours: "Martes a domingo, de 17:00 a 23:30",
  },
};
