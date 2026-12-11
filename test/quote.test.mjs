import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { onRequestPost } from "../functions/api/quote.js";
import { estimate, checkAnswers, split, planLine, monthlyLine, stepsFor, STEPS, SALE_ENDS, PRICES } from "../estimate.js";

const SALE = SALE_ENDS - 86400000, AFTER = SALE_ENDS + 1;
const business = {
  need: "business", trade: "Salon or barber", site: "redo", site_url: "ashandivy.com", pages: "some",
  features: ["gallery", "booking", "rewards"], support: "three", domain: "need", ready: "some", when: "soon", pay: "6",
  name: "Jamie Cole", business: "Ash & Ivy", email: "jamie@example.com", phone: "(606) 555-0123", notes: "We open at 9.",
};

function setup(options = {}) {
  const sent = [], receipts = [], pings = [];
  const env = {
    CONTACT_RATE_LIMIT: { limit: async () => ({ success: options.allowed !== false }) },
    CONTACT_EMAIL: { send: async (m) => { if (options.fail) throw new Error("down"); sent.push(m); return { messageId: "m1" }; } },
    CONTACT_CONFIRMATION_EMAIL: { send: async (m) => { receipts.push(m); return { messageId: "r1" }; } },
    DB: { prepare: () => ({ bind: (...a) => ({ run: async () => { pings.push(a); } }) }) },
  };
  return { env, sent, receipts, pings };
}
const req = (body, headers = {}) => new Request("https://tlt-studios.com/api/quote", {
  method: "POST", headers: { "Content-Type": "application/json", Origin: "https://tlt-studios.com", "CF-Connecting-IP": "192.0.2.1", ...headers },
  body: typeof body === "string" ? body : JSON.stringify(body),
});

test("a business website is Essentials plus what it needs, and the grand opening price while it runs", () => {
  const a = checkAnswers(business).answers;
  const sale = estimate(a, SALE), after = estimate(a, AFTER);
  assert.equal(sale.total, 600 + 200); assert.equal(after.total, 750 + 200);
  assert.deepEqual(sale.lines.map((l) => [l.label, l.amount, l.was]), [["Website Essentials", 600, 750], ["6 to 10 pages", 200, undefined]]);
  assert.equal(after.lines[0].was, null);
  assert.deepEqual(sale.monthly, [{ label: "online booking and rewards", amount: 25 }]);
  assert.equal(monthlyLine(sale), "Plus $25 a month for online booking and rewards, once they’re live.");
  assert.match(sale.notes.join(" "), /domain name, at cost/);
  const life = estimate({ ...a, support: "lifetime" }, SALE);
  assert.equal(life.lines[0].label, "Website + Lifetime Support"); assert.equal(life.lines[0].amount, 1050); assert.equal(life.total, 1250);
  assert.equal(estimate({ ...a, support: "lifetime" }, AFTER).lines[0].amount, 1500);
});

test("selling online and posting news add their prices, and only business sites get booking and rewards", () => {
  const p = checkAnswers({ ...business, need: "portfolio", field: "Photography", features: ["gallery", "shop", "news"], pages: "many" }).answers;
  assert.equal(p.support, undefined); assert.equal(p.trade, undefined); assert.equal(p.business, undefined);
  const e = estimate(p, SALE);
  assert.equal(e.total, PRICES.portfolio + 400 + 250 + 250);
  assert.deepEqual(e.monthly, [{ label: "posting your own news and events", amount: 15 }]);
  assert.match(e.notes.join(" "), /more than 10 pages/i);
  assert.equal(checkAnswers({ ...business, need: "portfolio", field: "Photography", features: ["booking"] }).step, "needs");
  assert.deepEqual(estimate({ ...checkAnswers(business).answers, features: ["booking"] }, SALE).monthly, [{ label: "online booking", amount: 15 }]);
  assert.equal(monthlyLine(estimate({ ...checkAnswers(business).answers, features: ["rewards"] }, SALE)), "Plus $15 a month for rewards, once it’s live.");
});

test("an event is $150 to set up and $15 a month for the months it's up", () => {
  const a = checkAnswers({ need: "event", occasion: "A wedding", months: "3", when: "months", name: "Jamie", email: "jamie@example.com", pay: "6" }).answers;
  assert.equal(a.pay, undefined);
  const e = estimate(a, SALE);
  assert.equal(e.total, 195); assert.equal(e.plan, null);
  assert.equal(e.summary, "$150 to set it up, then $15 a month for 3 months.");
  assert.equal(estimate({ ...a, months: "12" }).summary, "$150 to set it up, then $15 a month for a year.");
});

test("payments split into whole dollars, the leftover on the first, up to 6", () => {
  assert.deepEqual(split(850, 6), { count: 6, first: 145, each: 141 });
  assert.deepEqual(split(750, 6), { count: 6, first: 125, each: 125 });
  assert.deepEqual(split(1050, 4), { count: 4, first: 264, each: 262 });
  assert.deepEqual(split(600, 1), { count: 1, first: 600, each: 600 });
  assert.equal(split(600, 12).count, 6);
  for (const [t, n] of [[850, 6], [1050, 4], [1250, 3], [999, 2]]) { const p = split(t, n); assert.equal(p.first + p.each * (p.count - 1), t); }
  assert.equal(planLine(split(750, 6)), "6 payments of $125: the first starts the work, then one a month. No interest.");
  assert.equal(planLine(split(850, 6)), "6 payments: $145 to start the work, then $141 a month for 5 months. No interest.");
  assert.equal(planLine(split(850, 1)), "Paid all at once when the work starts.");
});

test("answers are checked against the questions, in order, and the ones that don't apply are dropped", () => {
  assert.equal(checkAnswers({}).step, "start");
  assert.equal(checkAnswers({ ...business, need: "shop" }).step, "start");
  assert.equal(checkAnswers({ ...business, trade: "Bank" }).step, "business");
  assert.equal(checkAnswers({ ...business, features: ["gallery", "spaceship"] }).step, "needs");
  assert.equal(checkAnswers({ ...business, pay: "12" }).step, "timing");
  assert.equal(checkAnswers({ ...business, email: "nope" }).step, "you");
  assert.equal(checkAnswers({ ...business, name: "" }).step, "you");
  assert.equal(checkAnswers({ ...business, phone: "<script>" }).step, "you");
  assert.equal(checkAnswers({ ...business, site_url: "javascript alert(1)" }).step, "business");
  const none = checkAnswers({ ...business, site: "none" }).answers;
  assert.equal(none.site_url, undefined);
  assert.deepEqual(stepsFor({ need: "business" }).map((s) => s.id), ["start", "business", "needs", "after", "timing", "you"]);
  assert.deepEqual(stepsFor({ need: "event" }).map((s) => s.id), ["start", "event", "timing", "you"]);
  // Every option a question can show has a value and a label, and no two share a value.
  for (const s of STEPS) for (const q of s.questions) if (q.options) {
    assert.equal(new Set(q.options.map((o) => o.value)).size, q.options.length, q.id);
    for (const o of q.options) assert.ok(o.value && o.label, q.id);
  }
});

test("a quote request emails the studio, pings Adam's phone, sends the estimate, and returns it", async () => {
  const { env, sent, receipts, pings } = setup();
  const r = await onRequestPost({ request: req({ answers: business, _e: 60000 }), env });
  assert.equal(r.status, 200);
  const data = await r.json();
  assert.equal(data.accepted, true); assert.equal(data.emailed, true);
  assert.equal(data.estimate.total, estimate(checkAnswers(business).answers).total);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "hello@tlt-studios.com"); assert.equal(sent[0].replyTo.email, "jamie@example.com");
  assert.match(sent[0].subject, /^Quote request: Jamie Cole \(Ash & Ivy\), \$\d/);
  assert.match(sent[0].text, /6 payments/); assert.match(sent[0].text, /Salon or barber/); assert.match(sent[0].text, /We open at 9\./);
  assert.match(sent[0].text, /A photo gallery, Online booking, A rewards card/);
  assert.equal(sent[0].text.match(/Do you have a website now\?/g).length, 1);
  assert.equal(receipts.length, 1); assert.equal(receipts[0].to, "jamie@example.com");
  assert.match(receipts[0].subject, /^Your website estimate: \$/); assert.match(receipts[0].text, /confirm the price in writing/);
  assert.equal(pings.length, 1); assert.match(pings[0][1], /New quote request from Ash & Ivy/);
});

test("a price sent by the page is ignored: the server works it out", async () => {
  const { env, sent } = setup();
  const r = await onRequestPost({ request: req({ answers: { ...business, total: 1 }, estimate: { total: 1 }, _e: 60000 }), env });
  const data = await r.json();
  assert.notEqual(data.estimate.total, 1); assert.match(sent[0].text, new RegExp("Estimate: \\$" + data.estimate.total.toLocaleString("en-US")));
});

test("bad requests, bots, and limits are turned away without email", async () => {
  for (const [request, status] of [
    [req({ answers: { ...business, email: "x" }, _e: 60000 }), 400],
    [req("not json"), 400],
    [req({ answers: business, _e: 60000 }, { Origin: "https://evil.example" }), 403],
    [new Request("https://tlt-studios.com/api/quote", { method: "POST", headers: { Origin: "https://tlt-studios.com" }, body: "a=b" }), 415],
  ]) {
    const { env, sent } = setup();
    const r = await onRequestPost({ request, env });
    assert.equal(r.status, status); assert.equal(sent.length, 0);
  }
  const limited = setup({ allowed: false });
  assert.equal((await onRequestPost({ request: req({ answers: business, _e: 60000 }), env: limited.env })).status, 429);
  for (const body of [{ answers: business, _e: 60000, _honey: "x" }, { answers: business, _e: 500 }, { answers: business }]) {
    const { env, sent } = setup();
    const r = await onRequestPost({ request: req(body), env });
    assert.equal(r.status, 200); assert.equal((await r.json()).accepted, true); assert.equal(sent.length, 0);
  }
  const down = setup({ fail: true });
  assert.equal((await onRequestPost({ request: req({ answers: business, _e: 60000 }), env: down.env })).status, 502);
});

test("the quote page is unlisted: out of search, and linked from no other page", () => {
  const page = readFileSync(new URL("../quote.html", import.meta.url), "utf8");
  assert.match(page, /<meta name="robots" content="noindex, nofollow" \/>/);
  assert.match(page, /\/quote\.js\?v=/);
  const others = ["index.html", "pricing.html", "websites.html", "contact.html", "booking.html", "rewards.html", "about.html", "process.html", "scripts/shell.mjs"];
  for (const f of others) assert.ok(!/href="\/quote/.test(readFileSync(new URL("../" + f, import.meta.url), "utf8")), f);
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  assert.match(worker, /"\/api\/quote": \{ POST: quote \}/);
});
