// Each stock photo is used in one place only (Adam, 2026-12-11: "make sure that we're not reusing stock images").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const pages = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".") || name === "node_modules" || name === "demos") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (name.endsWith(".html")) pages.push(path);
  }
};
walk(root);

test("no stock photo shows on more than one page, or twice on one page", () => {
  const seen = new Map();
  for (const page of pages) {
    const keys = new Set();
    for (const [, key] of readFileSync(page, "utf8").matchAll(/\/images\/photos\/([a-z0-9-]+?)-\d+\.webp/g)) keys.add(key);
    for (const key of keys) {
      assert.ok(!seen.has(key), `${key} is on ${seen.get(key)} and ${page.slice(root.length)}`);
      seen.set(key, page.slice(root.length));
    }
  }
  assert.ok(seen.size > 10);
});

test("every photo a page uses exists, and CREDITS.md names it", () => {
  const credits = readFileSync(join(root, "images/photos/CREDITS.md"), "utf8");
  for (const page of pages) {
    for (const [file, key] of readFileSync(page, "utf8").matchAll(/\/images\/photos\/([a-z0-9-]+?)-\d+\.webp/g)) {
      assert.ok(existsSync(join(root, file)), `${file} is missing (${page.slice(root.length)})`);
      assert.ok(credits.includes(key), `${key} isn't in CREDITS.md`);
    }
  }
});
