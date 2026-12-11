// Writes the shared header and footer (scripts/shell.mjs) into every page, between the shell markers.
// Run: node scripts/build-shell.mjs   (add --check to fail if a page is out of date)
// The work pages are written by build-work.mjs, which uses the same header and footer.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { header, footer } from "./shell.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
// Each page, and which menu item it is (so the menu marks it as the current page).
export const PAGES = {
  "index.html": "home", "websites.html": "websites", "process.html": "process", "booking.html": "booking",
  "rewards.html": "rewards", "pricing.html": "pricing", "about.html": "about",
  "contact.html": "", "payments.html": "", "careers.html": "", "hello.html": "", "client-portal.html": "",
  "privacy.html": "", "terms.html": "", "quote.html": "",
};
const swap = (html, name, block) => {
  const re = new RegExp(`(<!-- shell:${name} -->)[\\s\\S]*?(<!-- /shell:${name} -->)`);
  if (!re.test(html)) throw new Error(`missing <!-- shell:${name} --> markers`);
  // a function, so "$" in the header (prices) is copied as is
  return html.replace(re, (_, open, close) => `${open}\n  ${block}\n  ${close}`);
};
let stale = [];
for (const [file, page] of Object.entries(PAGES)) {
  const path = join(root, file);
  const before = readFileSync(path, "utf8");
  const after = swap(swap(before, "header", header(page)), "footer", footer());
  if (after !== before) { stale.push(file); if (!check) writeFileSync(path, after); }
}
if (check && stale.length) { console.error("Out of date (run node scripts/build-shell.mjs): " + stale.join(", ")); process.exit(1); }
console.log(check ? "Shell is up to date." : stale.length ? "Updated " + stale.join(", ") : "Nothing to update.");
