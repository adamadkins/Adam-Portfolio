// The site should read like Adam talking to a shop owner, not like an AI wrote it (Adam, 2026-12-12). The rules and
// their reasons are in the Client-Portal repo's docs/WRITING.md; this test catches the tells it lists. Add new ones to
// both. Scripts that put words on pages (jobs, the quote, the contact form, motion) are checked too.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const PAGES = [
  ...readdirSync(".").filter((f) => f.endsWith(".html")),
  ...readdirSync("for").map((f) => "for/" + f),
  ...readdirSync("work").filter((f) => f.endsWith(".html")).map((f) => "work/" + f),
];
const SCRIPTS = ["jobs.js", "estimate.js", "quote.js", "contact-flow.js", "careers.js", "motion.js", "site.js", "scripts/shell.mjs", "scripts/industries.mjs"];
// Legal pages say "we" and "not" on purpose; they're checked for the design tells only.
const LEGAL = new Set(["privacy.html", "terms.html", "client-portal.html"]);

const decode = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&rsquo;|&#8217;/g, "’").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const visible = (html) => decode(html
  .replace(/<!--[\s\S]*?-->/g, " ")
  .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ")
  .replace(/<[^>]+>/g, " "))
  .replace(/\s+/g, " ");
const headings = (html) => [...html.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => decode(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim());
// Only the words inside quotes in a script (what reaches a page), not its code or comments.
const strings = (js) => [...js.replace(/^\s*\/\/.*$/gm, "").matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2]).join(" \n ");

const WORDS = [
  "considered", "polished", "thoughtful", "seamless", "seamlessly", "effortless", "effortlessly", "elevate", "elevates",
  "crafted", "curated", "peace of mind", "front and center", "journey", "delight", "delightful", "empower", "unlock",
  "game-changer", "next level", "in today’s", "whether you’re", "look no further", "handled", "nestled", "vibrant",
  "tailored", "bespoke", "hassle-free", "one-stop", "cutting-edge", "state-of-the-art", "robust", "leverage",
];
const PHRASES = [
  [/drawn here/i, "explains the page to the reader"],
  [/\bto show how\b/i, "explains the page to the reader"],
  [/\bnot just\b/i, "“not just” contrast"],
  [/,\s*not (?:a|an|one|the|mock-ups|dragged|an immediate)\b/i, "“X, not Y” contrast"],
  [/instead of a shrug/i, "a punchline"],
  [/\bso you can keep pouring\b/i, "a themed sign-off"],
  [/\bI’ll tell you honestly\b/i, "announced honesty"],
  [/—/, "an em dash"],
  [/→/, "an arrow on a link"],
];
const DESIGN = [
  [/class="[^"]*\bf-pill\b/, "a status pill with a dot"],
  [/class="[^"]*\btlt-new\b/, "a “New” badge"],
  [/<p class="t-pill">New<\/p>/, "a “New” pill"],
  [/class="[^"]*\bf-status\b/, "a fake 9:41 phone status bar"],
  [/\bpill:\s*"/, "a status pill in the drawn phones"],
  [/\bisNew:\s*true/, "a “New” badge"],
];

function check(file, text, heads, legal) {
  const found = [];
  if (!legal) {
    for (const w of WORDS) if (new RegExp(`(^|[^a-z])${w.replace(/[-’]/g, (c) => "\\" + c)}([^a-z]|$)`, "i").test(text)) found.push(`“${w}”`);
    for (const [re, why] of PHRASES) { const m = text.match(re); if (m) found.push(`${why}: “${text.slice(Math.max(0, m.index - 30), m.index + 40).trim()}”`); }
    for (const h of heads) {
      if (/[.?!]$/.test(h)) found.push(`a heading ending in punctuation: “${h}”`);
      if (/^Let’s\b/.test(h)) found.push(`a sign-off heading: “${h}”`);
      if (/^From \w+ to \w+/i.test(h)) found.push(`a “From X to Y” heading: “${h}”`);
      if (/^\S[^.]*\.\s+\S/.test(h)) found.push(`a slogan in two fragments: “${h}”`);
    }
  }
  return found.map((f) => `${file}: ${f}`);
}

test("pages read like a person wrote them (docs/WRITING.md in Client-Portal)", () => {
  const problems = [];
  for (const file of PAGES) {
    const html = readFileSync(file, "utf8");
    problems.push(...check(file, visible(html), headings(html), LEGAL.has(file)));
    for (const [re, why] of DESIGN) if (re.test(html)) problems.push(`${file}: ${why}`);
  }
  for (const file of SCRIPTS) {
    const js = readFileSync(file, "utf8");
    problems.push(...check(file, strings(js), [], false));
    for (const [re, why] of DESIGN) if (re.test(js)) problems.push(`${file}: ${why}`);
  }
  assert.deepEqual(problems, []);
});

test("headings stay still: no rotating, typing, or word-by-word headings", () => {
  const html = readFileSync("index.html", "utf8");
  assert.doesNotMatch(html, /data-words|h-turn|data-rotate|h-rotor/);
  const motion = readFileSync("motion.js", "utf8");
  assert.doesNotMatch(motion, /m-words|dataset\.words|h-rotor|typewriter/);
  assert.doesNotMatch(readFileSync("site.css", "utf8"), /\.m-words|\.h-rotor/);
});
