import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

test("work pages are up to date with work/projects.json", () => {
  assert.doesNotThrow(() => execFileSync("node", ["scripts/build-work.mjs", "--check"], { stdio: "pipe" }));
});

test("every page carries the current shared header and footer", () => {
  assert.doesNotThrow(() => execFileSync("node", ["scripts/build-shell.mjs", "--check"], { stdio: "pipe" }));
});

test("the shared header keeps its prices exactly as written", async () => {
  const { readFileSync } = await import("node:fs");
  const { SERVICES } = await import("../scripts/shell.mjs");
  for (const file of ["index.html", "booking.html", "pricing.html", "about.html", "contact.html", "work.html"]) {
    const html = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    for (const s of SERVICES) assert.ok(html.includes(s.price), `${file} is missing “${s.price}”`);
  }
});

test("the Who it's for pages match scripts/industries.mjs", () => {
  assert.doesNotThrow(() => execFileSync("node", ["scripts/build-industries.mjs", "--check"], { stdio: "pipe" }));
});
