import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const norm = (list) => list.split(",").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean).sort();

// motion.js reveals what site.css hides until it arrives; if the lists drift apart, something could stay hidden.
test("the motion lists in motion.js and site.css match", () => {
  const js = read("motion.js");
  const css = read("site.css");
  const list = (name) => norm(js.match(new RegExp(`const ${name} = "([^"]+)"`))[1]);
  const hidden = [...css.matchAll(/html\.motion body\.t :is\(([^)]*(?:\([^)]*\)[^)]*)*)\)(?::not\(\.is-split\))?\{/g)].map((m) => norm(m[1]));
  for (const name of ["RISE", "SLIDE", "WIPE", "WORDS"]) {
    assert.ok(hidden.some((h) => JSON.stringify(h) === JSON.stringify(list(name))), `site.css has no hidden-until-arrived rule for motion.js ${name}`);
  }
});

test("pages with motion load motion.js and the head flag that undoes itself", () => {
  const pages = ["index.html", "booking.html", "pricing.html", "websites.html", "process.html", "about.html",
    "for/cafes.html", "for/salons.html", "for/pet-care.html", "for/shops.html", "for/trades.html"];
  for (const file of pages) {
    const html = read(file);
    assert.match(html, /<script src="\/motion\.js\?v=[\w]+" defer><\/script>/, `${file} doesn't load motion.js`);
    const head = html.slice(0, html.indexOf("</head>"));
    assert.match(head, /prefers-reduced-motion: reduce[^<]*classList\.add\("motion"\)[^<]*motion-on[^<]*classList\.remove\("motion"\)/, `${file} is missing the motion flag`);
  }
});

test("the turning word reads as one plain heading", () => {
  const html = read("index.html");
  const h2 = html.match(/<h2[^>]*id="who-title"[^>]*>([\s\S]*?)<\/h2>/)[1];
  assert.match(h2, /<span class="h-rotor" aria-hidden="true"><span>places<\/span>/);
  assert.match(h2, /<span class="tlt-sr">places<\/span>/);
  for (const word of ["cafés", "barbers", "florists", "groomers", "garages"]) {
    assert.match(html, new RegExp(`<li data-word="${word}">`), `no photo for ${word}`);
    assert.match(h2, new RegExp(`<span>${word}</span>`), `the heading never says ${word}`);
  }
});
