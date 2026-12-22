// Writes supabase/seed.sql from js/data/demo-shops.js.  Run: npm run seed
import { writeFileSync } from "node:fs";
import { DEMO_SHOPS } from "../js/data/demo-shops.js";

export function buildSeed() {
  const text = (value) => (value === null ? "null" : `'${value.replaceAll("'", "''")}'`);
  const lines = ["-- Made by scripts/make-seed.js. Change js/data/demo-shops.js instead of this file.", ""];

  for (const shop of DEMO_SHOPS) {
    lines.push(
      "insert into private.shops (id, name, whatsapp, delivery_fee_cents, is_open)",
      `values (${text(shop.id)}, ${text(shop.name)}, ${text(shop.whatsapp)}, ${shop.delivery_fee_cents}, ${shop.is_open});`,
      "",
      "insert into private.products (id, shop_id, category, name, description, price_cents, image) values",
    );
    const rows = shop.products.map((p) =>
      `  (${p.id}, ${text(shop.id)}, ${text(p.category)}, ${text(p.name)}, ${text(p.description)}, ${p.price_cents}, ${text(p.image)})`,
    );
    lines.push(rows.join(",\n") + ";", "");
  }

  lines.push("select setval(pg_get_serial_sequence('private.products', 'id'), (select max(id) from private.products));", "");
  return lines.join("\n");
}

if (process.argv[1]?.endsWith("make-seed.js")) {
  writeFileSync(new URL("../supabase/seed.sql", import.meta.url), buildSeed());
}
