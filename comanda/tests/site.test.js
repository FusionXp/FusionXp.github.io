// Checks the files of the site: security rules and things that are easy to forget.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { FOOD_IMAGES, SHOP_TEXTS, SUPABASE_KEY, SUPABASE_URL } from "../js/config.js";
import { DEMO_SHOPS } from "../js/data/demo-shops.js";
import { buildSeed } from "../scripts/make-seed.js";

const root = new URL("..", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const scripts = readdirSync(new URL("js", root), { recursive: true }).filter((name) => name.endsWith(".js")).map((name) => `js/${name}`);
const pages = ["index.html", "panel.html", "credits.html"];

for (const page of pages) {
  const html = read(page);

  test(`${page}: strict Content-Security-Policy`, () => {
    const policy = /Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
    assert.match(policy, /default-src 'none'/);
    assert.match(policy, /script-src 'self';/);
    assert.ok(!policy.includes("unsafe"));
    if (SUPABASE_URL) assert.ok(policy.includes(SUPABASE_URL), "add SUPABASE_URL to connect-src");
  });

  test(`${page}: no inline code and nothing loaded from other sites`, () => {
    assert.ok(!/<script(?![^>]*\bsrc=)/.test(html));
    assert.ok(!/<style|\sstyle="|\son[a-z]+="/.test(html));
    assert.ok(!/<(?:script|link|img)[^>]+(?:src|href)="https?:/.test(html));
    for (const link of html.match(/<a\b[^>]*target="_blank"[^>]*>/g) ?? []) assert.match(link, /rel="noopener noreferrer"/);
  });
}

test("every id used by the scripts exists in its page", () => {
  for (const [script, page] of [["js/shop.js", "index.html"], ["js/ui/menu-view.js", "index.html"], ["js/ui/shop-view.js", "index.html"], ["js/panel.js", "panel.html"]]) {
    for (const [, id] of read(script).matchAll(/byId\("([^"]+)"\)/g)) assert.ok(read(page).includes(`id="${id}"`), `${page} #${id}`);
  }
});

test("the scripts never build HTML from text or run text as code", () => {
  for (const script of scripts) assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/.test(read(script)), script);
});

test("there is no secret key in the site", () => {
  assert.ok(!SUPABASE_KEY.startsWith("sb_secret_"));
  if (SUPABASE_KEY.startsWith("eyJ")) {
    assert.equal(JSON.parse(atob(SUPABASE_KEY.split(".")[1])).role, "anon");
  }
});

test("the seed file and the images are up to date", () => {
  assert.equal(read("supabase/seed.sql"), buildSeed());
  for (const image of Object.keys(FOOD_IMAGES)) assert.ok(existsSync(new URL(`img/food/${image}.webp`, root)), image);
  for (const shop of DEMO_SHOPS) {
    assert.ok(SHOP_TEXTS[shop.id]);
    assert.ok(read("js/boot.js").includes(`"${shop.id}"`));
    for (const product of shop.products) assert.ok(product.image in FOOD_IMAGES, product.image);
    for (const file of [`hero/${shop.id}.webp`, `hero/${shop.id}-phone.webp`, `${shop.id}-mark.svg`, `story/${shop.id}-3.webp`]) assert.ok(existsSync(new URL(`img/${file}`, root)), file);
    assert.ok(shop.products.some((product) => product.id === SHOP_TEXTS[shop.id].star));
  }
});
