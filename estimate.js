// The website quote at /quote (Adam, 2026-12-11: "a custom quote questionnaire type thing where they are asked questions
// about their needs and it collects their contact info and gives them a quote based on their answers. I just want to test
// this out. Also want to give financing options"). Shared by the page (quote.js, which builds the steps from STEPS) and the
// server (functions/api/quote.js, which checks every answer against STEPS and works the price out again with estimate()),
// so a question or a price changes in one place. Live at /quote, linked from nowhere and kept out of search while Adam
// tries it; the prices on /pricing stay as they are.
//
// A step: id, title, an optional when(answers), and questions. A question: id, label, type ("cards" or "choice" for one
// pick, "multi" for any number, "text", "email", "tel", "url", or "long"), and optionally hint (text, or a function of the
// answers), required, max (characters), auto (autocomplete), when(answers), and options ({ value, label, line, tag, for }).
// An option's tag is the price shown beside it (text, or a function of whether the grand opening is on); `for` limits it
// to some kinds of site. when() only ever looks at answers to earlier questions, so the server can check them in order.

export const SALE_ENDS = Date.parse("2027-01-31T05:00:00Z"); // the grand opening's end, the same as site.js
export const onSale = (now = Date.now()) => now < SALE_ENDS;

export const PRICES = {
  essentials: 750, essentialsSale: 600,
  lifetime: 1500, lifetimeSale: 1050,
  portfolio: 500,
  pages: { few: 0, some: 200, many: 400 },
  shop: 250,
  news: 250, newsMonthly: 15,
  booking: 15, rewards: 15, bookingAndRewards: 25,
  eventSetup: 150, eventMonthly: 15,
};
export const MAX_PAYMENTS = 6;

export const money = (n) => "$" + Number(n).toLocaleString("en-US");

// The kinds of business, the same as the contact form's (KINDS in functions/api/contact.js).
const KINDS = ["Café or restaurant", "Salon or barber", "Groomer or pet care", "Shop or maker", "Trades or home services", "Something else"];
const SITE = { id: "site", label: "Do you have a website now?", type: "choice", required: true, options: [
  { value: "none", label: "No, this would be my first" },
  { value: "redo", label: "Yes, but it needs a redo" },
  { value: "builder", label: "Yes, on Square, Wix, or the like" },
] };
const SITE_URL = { id: "site_url", label: "Its address", type: "url", max: 300, when: (a) => a.site && a.site !== "none" };

export const STEPS = [
  {
    id: "start", title: "What you need",
    questions: [
      { id: "need", label: "What can I make for you?", type: "cards", required: true, options: [
        { value: "business", label: "A website for my business", line: "What you do, your hours, and how to reach you, made to work on every phone." },
        { value: "portfolio", label: "A portfolio", line: "A polished home for your work and your story." },
        { value: "event", label: "A website for an event", line: "A wedding, a reunion, or a fundraiser: the date, the schedule, and the RSVPs." },
      ] },
    ],
  },
  {
    id: "business", title: "Your business", when: (a) => a.need === "business",
    questions: [
      { id: "trade", label: "What kind of business is it?", type: "choice", required: true, options: KINDS.map((k) => ({ value: k, label: k })) },
      SITE, SITE_URL,
    ],
  },
  {
    id: "work", title: "Your work", when: (a) => a.need === "portfolio",
    questions: [
      { id: "field", label: "What kind of work will it show?", hint: "Photography, design, writing, music, anything.", type: "text", required: true, max: 120 },
      SITE, SITE_URL,
    ],
  },
  {
    id: "event", title: "Your event", when: (a) => a.need === "event",
    questions: [
      { id: "occasion", label: "What’s the occasion?", type: "choice", required: true, options: ["A wedding", "A reunion", "A fundraiser", "A church event", "Something else"].map((k) => ({ value: k, label: k })) },
      { id: "months", label: "How long should it stay up?", hint: "It’s $15 a month while it’s live. Most people keep it up a month or so past the day.", type: "choice", required: true, options: [
        { value: "1", label: "1 month" }, { value: "2", label: "2 months" }, { value: "3", label: "3 months" },
        { value: "6", label: "6 months" }, { value: "12", label: "A year" },
      ] },
      { id: "date", label: "When is it?", type: "text", max: 80 },
    ],
  },
  {
    id: "needs", title: "What it needs", when: (a) => a.need === "business" || a.need === "portfolio",
    questions: [
      { id: "pages", label: "About how many pages?", type: "cards", required: true, options: [
        { value: "few", label: "Up to 5", line: "Like home, about, services, photos, and contact.", tag: "Included" },
        { value: "some", label: "6 to 10", tag: "+$200" },
        { value: "many", label: "More than 10", tag: "+$400" },
      ] },
      { id: "features", label: "What should it do?", type: "multi",
        hint: (a) => a.need === "business" ? "Pick any that fit. Online booking and a rewards card together are $25 a month." : "Pick any that fit.",
        options: [
          { value: "menu", label: "A menu, services, or price list", tag: "Included", for: ["business"] },
          { value: "gallery", label: "A photo gallery", tag: "Included" },
          { value: "videos", label: "Videos from YouTube", tag: "Included" },
          { value: "edit", label: "Change the words and photos myself", tag: "Included" },
          { value: "booking", label: "Online booking", line: "Customers book appointments on your website, any time of day.", tag: "$15 a month", for: ["business"] },
          { value: "rewards", label: "A rewards card", line: "A stamp card your regulars keep on their phone.", tag: "$15 a month", for: ["business"] },
          { value: "shop", label: "Sell products online", line: "Checkout on your website, paid to your own account.", tag: "+$250" },
          { value: "news", label: "Post my own news and events often", line: "Your own place to add posts, events, and pages any time.", tag: "+$250, then $15 a month" },
        ] },
    ],
  },
  {
    id: "after", title: "After launch", when: (a) => a.need === "business" || a.need === "portfolio",
    questions: [
      { id: "support", label: "Help after launch", type: "cards", required: true, when: (a) => a.need === "business", options: [
        { value: "three", label: "3 months of help", line: "Fixes and small changes to words and photos for 3 months after launch.", tag: "Included" },
        { value: "lifetime", label: "Lifetime support", line: "Fixes and small changes for as long as the website is live, with no subscription.",
          tag: (sale) => sale ? "+$450 during the grand opening" : "+$750" },
      ] },
      { id: "domain", label: "Do you have a domain name, like yourbusiness.com?", type: "choice", required: true, options: [
        { value: "have", label: "Yes, I have one" }, { value: "need", label: "No, I’ll need one" }, { value: "unsure", label: "I’m not sure" },
      ] },
      { id: "ready", label: "Are your words and photos ready?", type: "choice", required: true, options: [
        { value: "yes", label: "Yes" }, { value: "some", label: "Some of them" }, { value: "no", label: "Not yet" },
      ] },
    ],
  },
  {
    id: "timing", title: "Timing and paying",
    questions: [
      { id: "when", label: "When would you like it live?", type: "choice", required: true, options: [
        { value: "soon", label: "As soon as I can" }, { value: "months", label: "In a month or two" }, { value: "looking", label: "Just getting prices for now" },
      ] },
      { id: "pay", label: "How would you like to pay?", hint: "No interest and no fees. The first payment starts the work, and the rest come once a month.",
        type: "cards", required: true, when: (a) => a.need !== "event", options: [
          { value: "1", label: "All at once" },
          { value: "2", label: "2 monthly payments" },
          { value: "3", label: "3 monthly payments" },
          { value: "4", label: "4 monthly payments" },
          { value: "6", label: "6 monthly payments" },
        ] },
    ],
  },
  {
    id: "you", title: "Your details", last: true,
    questions: [
      { id: "name", label: "Your name", type: "text", required: true, max: 120, auto: "name" },
      { id: "business", label: "Business name", type: "text", max: 120, auto: "organization", when: (a) => a.need === "business" },
      { id: "email", label: "Email", hint: "Your estimate goes here too.", type: "email", required: true, max: 254, auto: "email" },
      { id: "phone", label: "Phone", type: "tel", max: 40, auto: "tel" },
      { id: "notes", label: "Anything else I should know?", type: "long", max: 2000 },
    ],
  },
];

const shows = (thing, a) => !thing.when || thing.when(a);
export const stepsFor = (a) => STEPS.filter((s) => shows(s, a));
export const questionsOf = (step, a) => step.questions.filter((q) => shows(q, a));
export const optionsFor = (q, a) => (q.options || []).filter((o) => !o.for || o.for.includes(a.need));
export const hintOf = (q, a) => typeof q.hint === "function" ? q.hint(a) : q.hint || "";
export const tagOf = (o, now = Date.now()) => typeof o.tag === "function" ? o.tag(onSale(now)) : o.tag || "";
export const labelOf = (q, value) => (q.options || []).find((o) => o.value === value)?.label || value;

const EMAIL = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/;
const CONTROL = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;

// Checks a set of answers, question by question in order, keeping only questions that apply to the earlier answers.
// Returns { answers } (clean, with only what applies) or { error, question } (the first one to fix).
export function checkAnswers(raw) {
  const a = {};
  for (const step of STEPS) {
    if (!shows(step, a)) continue;
    for (const q of step.questions) {
      if (!shows(q, a)) continue;
      const fail = (error) => ({ error, question: q.id, step: step.id });
      if (q.type === "multi") {
        const list = Array.isArray(raw?.[q.id]) ? raw[q.id].map(String) : [];
        const allowed = optionsFor(q, a).map((o) => o.value);
        if (list.some((v) => !allowed.includes(v)) || list.length > allowed.length) return fail(`Please check your answers to “${q.label}”`);
        a[q.id] = allowed.filter((v) => list.includes(v));
        continue;
      }
      const value = typeof raw?.[q.id] === "string" ? raw[q.id].trim() : "";
      if (!value) {
        if (q.required) return fail(q.type === "cards" || q.type === "choice" ? `Please pick an answer for “${q.label}”` : `Please fill in “${q.label}”`);
        continue;
      }
      if (q.type === "cards" || q.type === "choice") {
        if (!optionsFor(q, a).some((o) => o.value === value)) return fail(`Please pick an answer for “${q.label}”`);
        a[q.id] = value;
        continue;
      }
      const long = q.type === "long";
      if (value.length > (q.max || 300) || CONTROL.test(value) || (!long && /[\r\n]/.test(value))) return fail(`Please check your answer to “${q.label}”`);
      if (q.type === "email" && !EMAIL.test(value)) return fail("Please check your email address.");
      if (q.type === "tel" && !/^[0-9+().\-\s]{7,40}$/.test(value)) return fail("Please check your phone number.");
      if (q.type === "url" && !/^https?:\/\/[^\s<>]+$/i.test(value) && !/^[\w-]+(\.[\w-]+)+(\/[^\s<>]*)?$/.test(value)) return fail("Please check your website’s address.");
      if ((q.type === "text" || q.type === "tel") && /[<>]/.test(value)) return fail(`Please check your answer to “${q.label}”`);
      a[q.id] = value;
    }
  }
  return { answers: a };
}

// Splits a price into whole-dollar payments, one a month: any leftover dollars go on the first one.
export function split(total, count) {
  const n = Math.max(1, Math.min(MAX_PAYMENTS, Math.floor(Number(count) || 1)));
  const each = Math.floor(total / n);
  return { count: n, first: total - each * (n - 1), each };
}

export function planLine(plan) {
  if (plan.count === 1) return "Paid all at once when the work starts.";
  if (plan.first === plan.each) return `${plan.count} payments of ${money(plan.each)}: the first starts the work, then one a month. No interest.`;
  return `${plan.count} payments: ${money(plan.first)} to start the work, then ${money(plan.each)} a month for ${plan.count - 1} months. No interest.`;
}

// The estimate for a set of checked answers: the one price, what's in it, what's monthly, and how it would be paid.
export function estimate(a, now = Date.now()) {
  const sale = onSale(now), P = PRICES;
  const lines = [], monthly = [], notes = [];
  const features = new Set(a.features || []);
  if (a.need === "event") {
    const months = Number(a.months) || 1;
    const live = months === 12 ? "a year" : months === 1 ? "1 month" : months + " months";
    lines.push({ label: "Event website setup", amount: P.eventSetup });
    lines.push({ label: `Live for ${live}, at $15 a month`, amount: P.eventMonthly * months });
    const total = P.eventSetup + P.eventMonthly * months;
    return { kind: a.need, total, sale, lines, monthly, notes, plan: null,
      summary: `${money(P.eventSetup)} to set it up, then $15 a month for ${live}.` };
  }
  if (a.need === "business") {
    const life = a.support === "lifetime";
    const full = life ? P.lifetime : P.essentials;
    const price = sale ? (life ? P.lifetimeSale : P.essentialsSale) : full;
    lines.push({ label: life ? "Website + Lifetime Support" : "Website Essentials", amount: price, was: price < full ? full : null });
  } else {
    lines.push({ label: "Portfolio website", amount: P.portfolio });
  }
  if (a.pages === "some") lines.push({ label: "6 to 10 pages", amount: P.pages.some });
  if (a.pages === "many") lines.push({ label: "More than 10 pages", amount: P.pages.many });
  if (features.has("shop")) lines.push({ label: "Selling online", amount: P.shop });
  if (features.has("news")) {
    lines.push({ label: "Posting your own news and events", amount: P.news });
    monthly.push({ label: "posting your own news and events", amount: P.newsMonthly });
  }
  if (a.need === "business") {
    if (features.has("booking") && features.has("rewards")) monthly.push({ label: "online booking and rewards", amount: P.bookingAndRewards });
    else if (features.has("booking")) monthly.push({ label: "online booking", amount: P.booking });
    else if (features.has("rewards")) monthly.push({ label: "rewards", amount: P.rewards });
  }
  if (a.domain === "need") notes.push("A domain name, at cost: usually $10 to $15 a year.");
  if (a.pages === "many") notes.push("For more than 10 pages, I’ll take a look and confirm the price.");
  const total = lines.reduce((sum, l) => sum + l.amount, 0);
  const plan = split(total, a.pay);
  return { kind: a.need, total, sale, lines, monthly, notes, plan, summary: planLine(plan) };
}

// "Plus $25 a month for online booking and rewards, once it's live." (or nothing)
export function monthlyLine(est) {
  if (!est.monthly.length) return "";
  const sum = est.monthly.reduce((s, m) => s + m.amount, 0);
  const what = est.monthly.map((m) => m.label).join(" and ");
  return `Plus ${money(sum)} a month for ${what}, once ${est.monthly.length > 1 || /\band\b/.test(what) ? "they’re" : "it’s"} live.`;
}

export const FINE_PRINT = "This is an estimate. I’ll look it over and confirm the price in writing before anything starts. Nothing is charged now.";
