// Two made-up businesses for the demo. scripts/make-seed.js turns this file into supabase/seed.sql.

export const DEMO_SHOPS = [
  {
    id: "brasita",
    name: "La Brasita",
    whatsapp: null,
    delivery_fee_cents: 150,
    is_open: true,
    products: [
      { category: "Pollo a la brasa", name: "Pollo entero", description: "Con papas, arroz, ensalada y salsas. Comen cuatro.", price_cents: 1650, image: "whole-chicken" },
      { category: "Pollo a la brasa", name: "Medio pollo", description: "Con papas, arroz y ensalada. Comen dos.", price_cents: 875, image: "half-chicken" },
      { category: "Pollo a la brasa", name: "Cuarto de pollo", description: "Pierna o pechuga, con papas y ensalada.", price_cents: 475, image: "quarter-chicken" },
      { category: "Platos", name: "Alitas BBQ", description: "Ocho alitas con papas y salsa de la casa.", price_cents: 650, image: "wings" },
      { category: "Platos", name: "Arroz con menestra y pollo", description: "Menestra de fréjol, patacones y un cuarto de pollo.", price_cents: 525, image: "rice-plate" },
      { category: "Para acompañar", name: "Papas fritas", description: "Porción grande.", price_cents: 225, image: "fries" },
      { category: "Para acompañar", name: "Ensalada fresca", description: "Lechuga, tomate, pepino y limón.", price_cents: 175, image: "salad" },
      { category: "Bebidas", name: "Jugo de maracuyá", description: "Jarra de un litro.", price_cents: 300, image: "juice" },
      { category: "Bebidas", name: "Gaseosa", description: "Botella de 1,35 litros.", price_cents: 200, image: "soda" },
    ],
  },
  {
    id: "doble-piso",
    name: "Doble Piso",
    whatsapp: null,
    delivery_fee_cents: 125,
    is_open: true,
    products: [
      { category: "Hamburguesas", name: "Planta baja", description: "Carne, queso, lechuga y tomate.", price_cents: 375, image: "burger-one" },
      { category: "Hamburguesas", name: "Doble piso", description: "Doble carne, doble queso y pepinillos.", price_cents: 575, image: "burger-two" },
      { category: "Hamburguesas", name: "Penthouse", description: "Triple carne, tocino, queso y cebolla.", price_cents: 795, image: "burger-three" },
      { category: "Hamburguesas", name: "La azotea", description: "Pollo crocante, lechuga y salsa de ajo.", price_cents: 495, image: "burger-chicken" },
      { category: "Combos", name: "Combo doble piso", description: "Doble piso, papas y gaseosa.", price_cents: 775, image: "burger-combo" },
      { category: "Para acompañar", name: "Papas con queso", description: "Queso cheddar y tocino.", price_cents: 325, image: "cheese-fries" },
      { category: "Para acompañar", name: "Papas fritas", description: "Porción mediana.", price_cents: 200, image: "fries" },
      { category: "Bebidas", name: "Batido de vainilla", description: "Con crema y una cereza.", price_cents: 350, image: "shake" },
      { category: "Bebidas", name: "Gaseosa", description: "Vaso de 16 onzas.", price_cents: 150, image: "soda-cup" },
    ],
  },
];

// Product ids are 1, 2, 3... in the same order as the lists above.
let nextId = 1;
for (const shop of DEMO_SHOPS) {
  for (const product of shop.products) {
    product.id = nextId;
    product.is_available = true;
    nextId += 1;
  }
}
