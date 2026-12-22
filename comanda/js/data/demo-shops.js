// Two made-up businesses for the demo. scripts/make-seed.js turns this file into supabase/seed.sql.

export const DEMO_SHOPS = [
  {
    id: "brasita",
    name: "La Brasita",
    whatsapp: null,
    delivery_fee_cents: 150,
    is_open: true,
    products: [
      { category: "Pollo", name: "Pollo entero", description: "Asado con romero y limón a la brasa. Comen cuatro.", price_cents: 1650, image: "whole-chicken" },
      { category: "Pollo", name: "Medio pollo", description: "Con papas, aguacate y salsa criolla. Comen dos.", price_cents: 875, image: "half-chicken" },
      { category: "Pollo", name: "Cuarto de pollo", description: "Pierna y pechuga con arroz, puré y ensalada.", price_cents: 475, image: "quarter-chicken" },
      { category: "Piqueos", name: "Alitas BBQ", description: "Bañadas en salsa BBQ con ají.", price_cents: 650, image: "wings" },
      { category: "Piqueos", name: "Pollo crocante", description: "Con papas gajo y salsa agridulce.", price_cents: 595, image: "crispy-chicken" },
      { category: "Piqueos", name: "Nuggets", description: "Diez unidades con dos salsas.", price_cents: 450, image: "nuggets" },
      { category: "Acompañantes", name: "Papas fritas", description: "Porción grande, con sal en grano.", price_cents: 225, image: "fries" },
      { category: "Acompañantes", name: "Ensalada fresca", description: "Rúcula, pepino y tomate cherry.", price_cents: 275, image: "salad" },
      { category: "Acompañantes", name: "Aros de cebolla", description: "Crocantes por fuera, suaves por dentro.", price_cents: 250, image: "onion-rings" },
      { category: "Bebidas", name: "Limonada", description: "Con hielo, limón y hierbabuena.", price_cents: 200, image: "lemonade" },
      { category: "Bebidas", name: "Gaseosa", description: "Vaso de 16 onzas.", price_cents: 150, image: "cola" },
      { category: "Bebidas", name: "Té helado", description: "Con limón y mucho hielo.", price_cents: 175, image: "iced-tea" },
    ],
  },
  {
    id: "doble-piso",
    name: "Doble Piso",
    whatsapp: null,
    delivery_fee_cents: 125,
    is_open: true,
    products: [
      { category: "Hamburguesas", name: "Planta baja", description: "Carne, cheddar, tomate, cebolla y lechuga.", price_cents: 450, image: "burger-classic" },
      { category: "Hamburguesas", name: "Doble piso", description: "Tocino, aros de cebolla, cheddar y salsa BBQ.", price_cents: 695, image: "burger-bacon" },
      { category: "Hamburguesas", name: "El balcón", description: "Aguacate, jalapeño, cebolla encurtida y queso.", price_cents: 625, image: "burger-avocado" },
      { category: "Hamburguesas", name: "El sótano", description: "Champiñones, cebolla caramelizada y queso suizo.", price_cents: 595, image: "burger-mushroom" },
      { category: "Hamburguesas", name: "La azotea", description: "Pollo crocante, ensalada de col y pepinillos.", price_cents: 575, image: "burger-crispy" },
      { category: "Hamburguesas", name: "La terraza", description: "Piña asada, salsa teriyaki y ajonjolí.", price_cents: 595, image: "burger-teriyaki" },
      { category: "Para picar", name: "Papas fritas", description: "Porción mediana, con sal en grano.", price_cents: 200, image: "fries" },
      { category: "Para picar", name: "Aros de cebolla", description: "Crocantes por fuera, suaves por dentro.", price_cents: 250, image: "onion-rings" },
      { category: "Para picar", name: "Dedos de queso", description: "Con salsa de tomate de la casa.", price_cents: 350, image: "mozzarella" },
      { category: "Bebidas", name: "Malteada de vainilla", description: "Con canela por encima.", price_cents: 350, image: "shake-vanilla" },
      { category: "Bebidas", name: "Malteada de chocolate", description: "Con crema y trozos de chocolate.", price_cents: 375, image: "shake-chocolate" },
      { category: "Bebidas", name: "Gaseosa", description: "Vaso de 16 onzas.", price_cents: 150, image: "cola" },
      { category: "Postres", name: "Copa de helado", description: "Vainilla, chocolate caliente y una cereza.", price_cents: 325, image: "sundae" },
      { category: "Postres", name: "Galleta gigante", description: "Con chispas de chocolate.", price_cents: 175, image: "cookie" },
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
