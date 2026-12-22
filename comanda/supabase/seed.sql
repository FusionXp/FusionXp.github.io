-- Made by scripts/make-seed.js. Change js/data/demo-shops.js instead of this file.

insert into private.shops (id, name, whatsapp, delivery_fee_cents, is_open)
values ('brasita', 'La Brasita', null, 150, true);

insert into private.products (id, shop_id, category, name, description, price_cents, image) values
  (1, 'brasita', 'Pollo a la brasa', 'Pollo entero', 'Con papas, arroz, ensalada y salsas. Comen cuatro.', 1650, 'whole-chicken'),
  (2, 'brasita', 'Pollo a la brasa', 'Medio pollo', 'Con papas, arroz y ensalada. Comen dos.', 875, 'half-chicken'),
  (3, 'brasita', 'Pollo a la brasa', 'Cuarto de pollo', 'Pierna o pechuga, con papas y ensalada.', 475, 'quarter-chicken'),
  (4, 'brasita', 'Platos', 'Alitas BBQ', 'Ocho alitas con papas y salsa de la casa.', 650, 'wings'),
  (5, 'brasita', 'Platos', 'Arroz con menestra y pollo', 'Menestra de fréjol, patacones y un cuarto de pollo.', 525, 'rice-plate'),
  (6, 'brasita', 'Para acompañar', 'Papas fritas', 'Porción grande.', 225, 'fries'),
  (7, 'brasita', 'Para acompañar', 'Ensalada fresca', 'Lechuga, tomate, pepino y limón.', 175, 'salad'),
  (8, 'brasita', 'Bebidas', 'Jugo de maracuyá', 'Jarra de un litro.', 300, 'juice'),
  (9, 'brasita', 'Bebidas', 'Gaseosa', 'Botella de 1,35 litros.', 200, 'soda');

insert into private.shops (id, name, whatsapp, delivery_fee_cents, is_open)
values ('doble-piso', 'Doble Piso', null, 125, true);

insert into private.products (id, shop_id, category, name, description, price_cents, image) values
  (10, 'doble-piso', 'Hamburguesas', 'Planta baja', 'Carne, queso, lechuga y tomate.', 375, 'burger-one'),
  (11, 'doble-piso', 'Hamburguesas', 'Doble piso', 'Doble carne, doble queso y pepinillos.', 575, 'burger-two'),
  (12, 'doble-piso', 'Hamburguesas', 'Penthouse', 'Triple carne, tocino, queso y cebolla.', 795, 'burger-three'),
  (13, 'doble-piso', 'Hamburguesas', 'La azotea', 'Pollo crocante, lechuga y salsa de ajo.', 495, 'burger-chicken'),
  (14, 'doble-piso', 'Combos', 'Combo doble piso', 'Doble piso, papas y gaseosa.', 775, 'burger-combo'),
  (15, 'doble-piso', 'Para acompañar', 'Papas con queso', 'Queso cheddar y tocino.', 325, 'cheese-fries'),
  (16, 'doble-piso', 'Para acompañar', 'Papas fritas', 'Porción mediana.', 200, 'fries'),
  (17, 'doble-piso', 'Bebidas', 'Batido de vainilla', 'Con crema y una cereza.', 350, 'shake'),
  (18, 'doble-piso', 'Bebidas', 'Gaseosa', 'Vaso de 16 onzas.', 150, 'soda-cup');

select setval(pg_get_serial_sequence('private.products', 'id'), (select max(id) from private.products));
