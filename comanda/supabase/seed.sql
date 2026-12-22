-- Made by scripts/make-seed.js. Change js/data/demo-shops.js instead of this file.

insert into private.shops (id, name, whatsapp, delivery_fee_cents, is_open)
values ('brasita', 'La Brasita', null, 150, true);

insert into private.products (id, shop_id, category, name, description, price_cents, image) values
  (1, 'brasita', 'Pollo', 'Pollo entero', 'Asado con romero y limón a la brasa. Comen cuatro.', 1650, 'whole-chicken'),
  (2, 'brasita', 'Pollo', 'Medio pollo', 'Con papas, aguacate y salsa criolla. Comen dos.', 875, 'half-chicken'),
  (3, 'brasita', 'Pollo', 'Cuarto de pollo', 'Pierna y pechuga con arroz, puré y ensalada.', 475, 'quarter-chicken'),
  (4, 'brasita', 'Piqueos', 'Alitas BBQ', 'Bañadas en salsa BBQ con ají.', 650, 'wings'),
  (5, 'brasita', 'Piqueos', 'Pollo crocante', 'Con papas gajo y salsa agridulce.', 595, 'crispy-chicken'),
  (6, 'brasita', 'Piqueos', 'Nuggets', 'Diez unidades con dos salsas.', 450, 'nuggets'),
  (7, 'brasita', 'Acompañantes', 'Papas fritas', 'Porción grande, con sal en grano.', 225, 'fries'),
  (8, 'brasita', 'Acompañantes', 'Ensalada fresca', 'Rúcula, pepino y tomate cherry.', 275, 'salad'),
  (9, 'brasita', 'Acompañantes', 'Aros de cebolla', 'Crocantes por fuera, suaves por dentro.', 250, 'onion-rings'),
  (10, 'brasita', 'Bebidas', 'Limonada', 'Con hielo, limón y hierbabuena.', 200, 'lemonade'),
  (11, 'brasita', 'Bebidas', 'Gaseosa', 'Vaso de 16 onzas.', 150, 'cola'),
  (12, 'brasita', 'Bebidas', 'Té helado', 'Con limón y mucho hielo.', 175, 'iced-tea');

insert into private.shops (id, name, whatsapp, delivery_fee_cents, is_open)
values ('doble-piso', 'Doble Piso', null, 125, true);

insert into private.products (id, shop_id, category, name, description, price_cents, image) values
  (13, 'doble-piso', 'Hamburguesas', 'Planta baja', 'Carne, cheddar, tomate, cebolla y lechuga.', 450, 'burger-classic'),
  (14, 'doble-piso', 'Hamburguesas', 'Doble piso', 'Tocino, aros de cebolla, cheddar y salsa BBQ.', 695, 'burger-bacon'),
  (15, 'doble-piso', 'Hamburguesas', 'El balcón', 'Aguacate, jalapeño, cebolla encurtida y queso.', 625, 'burger-avocado'),
  (16, 'doble-piso', 'Hamburguesas', 'El sótano', 'Champiñones, cebolla caramelizada y queso suizo.', 595, 'burger-mushroom'),
  (17, 'doble-piso', 'Hamburguesas', 'La azotea', 'Pollo crocante, ensalada de col y pepinillos.', 575, 'burger-crispy'),
  (18, 'doble-piso', 'Hamburguesas', 'La terraza', 'Piña asada, salsa teriyaki y ajonjolí.', 595, 'burger-teriyaki'),
  (19, 'doble-piso', 'Para picar', 'Papas fritas', 'Porción mediana, con sal en grano.', 200, 'fries'),
  (20, 'doble-piso', 'Para picar', 'Aros de cebolla', 'Crocantes por fuera, suaves por dentro.', 250, 'onion-rings'),
  (21, 'doble-piso', 'Para picar', 'Dedos de queso', 'Con salsa de tomate de la casa.', 350, 'mozzarella'),
  (22, 'doble-piso', 'Bebidas', 'Malteada de vainilla', 'Con canela por encima.', 350, 'shake-vanilla'),
  (23, 'doble-piso', 'Bebidas', 'Malteada de chocolate', 'Con crema y trozos de chocolate.', 375, 'shake-chocolate'),
  (24, 'doble-piso', 'Bebidas', 'Gaseosa', 'Vaso de 16 onzas.', 150, 'cola'),
  (25, 'doble-piso', 'Postres', 'Copa de helado', 'Vainilla, chocolate caliente y una cereza.', 325, 'sundae'),
  (26, 'doble-piso', 'Postres', 'Galleta gigante', 'Con chispas de chocolate.', 175, 'cookie');

select setval(pg_get_serial_sequence('private.products', 'id'), (select max(id) from private.products));
