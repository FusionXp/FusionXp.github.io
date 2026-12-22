// Checks the files of the site: security rules and things that are easy to forget.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { SERVICE_DETAILS, SUPABASE_KEY, SUPABASE_URL } from "../js/config.js";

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
  const uiScripts = scripts.filter((name) => name.startsWith("js/ui/")).map((name) => [name, "index.html"]);
  for (const [script, page] of [["js/site.js", "index.html"], ["js/panel.js", "panel.html"], ...uiScripts]) {
    for (const [, id] of read(script).matchAll(/byId\("([^"]+)"\)/g)) assert.ok(read(page).includes(`id="${id}"`), `${page} #${id}`);
  }
});

test("every photo exists and has a description", () => {
  for (const page of pages) {
    for (const [tag] of read(page).matchAll(/<(?:img|source)\b[^>]*>/g)) {
      assert.ok(existsSync(new URL(/src(?:set)?="([^"]+)"/.exec(tag)[1], root)), tag);
      if (tag.startsWith("<img")) assert.match(tag, /alt="[^"]{10,}"/);
    }
  }
  for (const { photo, alt, text } of Object.values(SERVICE_DETAILS)) {
    assert.ok(existsSync(new URL(`img/${photo}.webp`, root)), photo);
    assert.ok(alt && text);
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
