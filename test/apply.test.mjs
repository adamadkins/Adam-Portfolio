import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { onRequestPost, JOBS } from "../functions/api/apply.js";

const good = {
  job: "sales-rep", name: "Jamie Cole", email: "jamie@example.com", phone: "(606) 555-0123", town: "Ashland",
  sold: "A little, like a side job or a fundraiser", proud: "I ran the bake sale at church for three years.",
  first: "The coffee shop on Winchester, since their site is hard to use on a phone.", hours: "5 to 10", start: "Right away",
  agree: "yes", _e: "60000",
};
function setup(options = {}) {
  const sent = [], receipts = [], pings = [];
  const env = {
    CONTACT_RATE_LIMIT: { limit: async () => ({ success: options.allowed !== false }) },
    CONTACT_EMAIL: { send: async (m) => { sent.push(m); return { messageId: "m1" }; } },
    CONTACT_CONFIRMATION_EMAIL: { send: async (m) => { receipts.push(m); return { messageId: "r1" }; } },
    DB: { prepare: () => ({ bind: (...a) => ({ run: async () => { pings.push(a); } }) }) },
  };
  return { env, sent, receipts, pings };
}
function req(fields = good, file, headers = {}) {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) data.set(k, v);
  if (file) data.set("resume", file, file.name);
  return new Request("https://tlt-studios.com/api/apply", { method: "POST", headers: { Origin: "https://tlt-studios.com", "CF-Connecting-IP": "192.0.2.1", ...headers }, body: data });
}
const pdf = (size = 200) => { const b = new Uint8Array(size); b.set([0x25, 0x50, 0x44, 0x46]); return new File([b], "Jamie Cole resume.pdf", { type: "application/pdf" }); };

test("a sales rep application is emailed to the studio with every answer, a ping, and a receipt", async () => {
  const { env, sent, receipts, pings } = setup();
  const r = await onRequestPost({ request: req(good, pdf()), env });
  assert.equal(r.status, 200); assert.equal((await r.json()).accepted, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "hello@tlt-studios.com"); assert.equal(sent[0].replyTo.email, "jamie@example.com");
  assert.equal(sent[0].subject, "Application: Jamie Cole (Sales rep)");
  assert.match(sent[0].text, /bake sale/); assert.match(sent[0].text, /Right away/);
  assert.ok(!/agree/i.test(sent[0].text.split("\n").filter((l) => /^yes$/.test(l)).join("")));
  assert.equal(sent[0].attachments.length, 2); assert.equal(sent[0].attachments[1].filename, "Jamie Cole resume.pdf");
  assert.equal(receipts.length, 1); assert.equal(receipts[0].to, "jamie@example.com"); assert.match(receipts[0].text, /sales rep/);
  assert.equal(pings.length, 1); assert.match(pings[0][1], /Jamie Cole/);
});

test("answers are checked against the job's own questions", async () => {
  const bad = [
    { ...good, name: "" }, { ...good, email: "nope" }, { ...good, phone: "call me" }, { ...good, hours: "40 a day" },
    { ...good, proud: "short" }, { ...good, agree: undefined }, { ...good, town: "<b>x</b>" }, { ...good, job: "ceo" },
    { ...good, link: "javascript alert(1)" },
  ];
  for (const f of bad) {
    const { env, sent } = setup();
    const r = await onRequestPost({ request: req(f), env });
    assert.equal(r.status, 400, JSON.stringify(f)); assert.equal(sent.length, 0);
  }
});

test("a resume must really be a PDF or Word file, under 5 MB", async () => {
  const fake = new File([new TextEncoder().encode("<html>hi</html>")], "resume.pdf", { type: "application/pdf" });
  for (const file of [fake, new File([new Uint8Array(10)], "resume.exe")]) {
    const { env, sent } = setup();
    assert.equal((await onRequestPost({ request: req(good, file), env })).status, 400); assert.equal(sent.length, 0);
  }
  const { env } = setup();
  assert.equal((await onRequestPost({ request: req(good, pdf(5 * 1024 * 1024 + 10)), env })).status, 400);
});

test("bots get a thank-you and nothing is sent", async () => {
  for (const f of [{ ...good, _honey: "x" }, { ...good, _e: "900" }, { ...good, _e: undefined }, { ...good, name: "www.spam.com" }]) {
    const { env, sent } = setup();
    const r = await onRequestPost({ request: req(f), env });
    assert.equal(r.status, 200); assert.equal((await r.json()).accepted, true); assert.equal(sent.length, 0);
  }
});

test("other sites can't post, and the rate limit holds", async () => {
  let { env, sent } = setup();
  assert.equal((await onRequestPost({ request: req(good, null, { Origin: "https://evil.example" }), env })).status, 403);
  ({ env, sent } = setup({ allowed: false }));
  assert.equal((await onRequestPost({ request: req(good), env })).status, 429); assert.equal(sent.length, 0);
});

test("the general application works without the contractor box", async () => {
  const { env, sent } = setup();
  const r = await onRequestPost({ request: req({ job: "general", name: "Sam Lee", email: "sam@example.com", phone: "6065550100", town: "Flatwoods", role: "Web design", about: "I design posters and want to learn websites.", hours: "Under 5", _e: "9000" }), env });
  assert.equal(r.status, 200); assert.equal(sent[0].subject, "Application: Sam Lee (Something else)");
});

test("every job in jobs.js has its write-up on the careers page, and every card opens one", () => {
  const html = readFileSync(new URL("../careers.html", import.meta.url), "utf8");
  for (const job of JOBS) {
    assert.ok(html.includes(`id="job-${job.id}"`), job.id);
    assert.ok(html.includes(`data-apply="${job.id}"`), job.id);
  }
  for (const [, id] of html.matchAll(/class="cr-card[^"]*" href="#([\w-]+)"/g)) assert.ok(JOBS.some((j) => j.id === id), id);
});
