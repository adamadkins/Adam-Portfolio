// Writes the "Who it's for" pages, for/<slug>.html, from scripts/industries.mjs, with the shared header and footer.
// Run: node scripts/build-industries.mjs   (add --check to fail if a page is out of date)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { header, footer, INDUSTRIES } from "./shell.mjs";
import { INDUSTRY_PAGES } from "./industries.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
export const VERSION = "20261211a"; // the ?v= on site.css, site.js, and motion.js, the same on every page

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tap = (on) => (on ? " f-tap" : "");

// One block of a phone screen (see the list at the top of industries.mjs).
const block = (b) => {
  if (b.photo !== undefined) return `<div class="f-photo${b.short ? " is-short" : ""}"><img src="${b.photo}" alt="" loading="lazy" style="object-position:${b.pos || "50% 50%"}">${b.title ? `<b>${esc(b.title)}</b>` : ""}</div>`;
  if (b.h) return `<p class="f-h">${esc(b.h)}</p>`;
  if (b.line) return `<p class="f-line">${esc(b.line)}</p>`;
  if (b.pill) return `<p class="f-pill"><i></i>${esc(b.pill)}</p>`;
  if (b.chips) return `<div class="f-group">${b.label ? `<p class="f-label">${esc(b.label)}</p>` : ""}<p class="f-chips">${b.chips.map((c, i) => `<span${i === b.pick ? ' class="is-picked"' : ""}>${esc(c)}</span>`).join("")}</p></div>`;
  if (b.rows) return `<ul class="f-rows">${b.rows.map(([a, c], i) => `<li${i === b.pick ? ' class="is-picked"' : ""}><span>${esc(a)}</span><b>${esc(c)}</b></li>`).join("")}</ul>`;
  if (b.grid) return `<ul class="f-grid">${b.grid.map((g, i) => `<li${i === b.tap ? ' class="f-tap"' : ""}><span class="f-tile" style="${g.tone ? `background:${g.tone}` : ""}">${g.img ? `<img src="${g.img}" alt="" loading="lazy" style="object-position:${g.pos || "50% 50%"}">` : ""}</span>${g.name ? `<span class="f-tile-name">${esc(g.name)}</span><b>${esc(g.price)}</b>` : ""}</li>`).join("")}</ul>`;
  if (b.field) return `<div class="f-field"><p class="f-label">${esc(b.field)}</p><p class="f-input">${esc(b.value)}</p></div>`;
  if (b.btns) return `<p class="f-btns">${b.btns.map((x) => `<span class="f-btn${x.alt ? " is-alt" : ""}${tap(x.tap)}">${esc(x.btn)}</span>`).join("")}</p>`;
  if (b.btn) return `<p class="f-btns"><span class="f-btn${b.alt ? " is-alt" : ""}${tap(b.tap)}">${esc(b.btn)}</span></p>`;
  if (b.notice) return `<div class="f-notice"><p class="f-notice-top"><span>${esc(b.notice.app)}</span><span>${esc(b.notice.time)}</span></p><p class="f-notice-title">${esc(b.notice.title)}</p><p>${esc(b.notice.body)}</p></div>`;
  throw new Error("Unknown block: " + JSON.stringify(b));
};

const status = `<div class="f-status"><span>9:41</span><i></i></div>`;
const screen = (flow, step, i) => {
  if (step.img) return `<div class="f-screen is-shot${i === 0 ? " is-on" : ""}"><img src="${step.img}" srcset="${step.img} 390w, ${step.img.replace("-390.webp", ".webp")} 780w" sizes="260px" width="390" height="844" alt="" loading="lazy"></div>`;
  if (step.owner) return `<div class="f-screen is-owner${i === 0 ? " is-on" : ""}"><div class="f-lock"><p class="f-lock-time">10:42</p><p class="f-lock-date">Tuesday, June 9</p></div><div class="f-body">${step.screen.map(block).join("")}</div></div>`;
  const foot = step.screen.filter((b) => b.foot);
  const body = step.screen.filter((b) => !b.foot);
  return `<div class="f-screen${i === 0 ? " is-on" : ""}">${status}<div class="f-bar"><b>${esc(flow.brand)}</b><i></i></div><div class="f-body">${body.map(block).join("")}</div>${foot.length ? `<div class="f-foot">${foot.map(block).join("")}</div>` : ""}</div>`;
};
const phone = (flow) => {
  const steps = flow.shots || flow.steps;
  const t = flow.theme || {};
  const vars = flow.shots ? "" : ` style="--s-bg:${t.bg};--s-ink:${t.ink};--s-muted:${t.muted};--s-accent:${t.accent};--s-on:${t.on};--s-line:${t.line};--s-soft:${t.soft};--s-head:${t.head === "serif" ? "var(--serif)" : "var(--font)"}"`;
  return `<div class="h-how-art f-art${t.head === "sans" ? " f-sans" : ""}" aria-hidden="true"${vars}>
            <div class="f-phone"><div class="f-glass">
              ${steps.map((s, i) => screen(flow, s, i)).join("\n              ")}
            </div></div>
          </div>`;
};

const photo = (name, w, sizes, cls = "") => `<img${cls ? ` class="${cls}"` : ""} src="/images/photos/${name}-640.webp" srcset="/images/photos/${name}-640.webp 640w, /images/photos/${name}-1000.webp ${w}w" sizes="${sizes}" width="640" height="800" alt="">`;

const proof = (p, page) => {
  if (p.kind === "split") return `
    <section class="t-section i-proof" aria-labelledby="proof-title">
      <div class="t-wrap i-split">
        <figure class="i-split-photo"><img src="/images/photos/${p.img}-720.webp" srcset="/images/photos/${p.img}-720.webp 720w, /images/photos/${p.img}-1200.webp 1200w" sizes="(max-width: 900px) 92vw, 560px" width="720" height="540" alt="" loading="lazy"></figure>
        <div class="i-split-copy">
          <h2 class="t-h2" id="proof-title">${p.h2}</h2>
          ${p.text.map((t) => `<p class="t-lead">${t}</p>`).join("\n          ")}
        </div>
      </div>
    </section>`;
  if (p.kind === "work") return `
    <section class="t-section i-proof" aria-labelledby="proof-title">
      <div class="t-wrap i-split">
        <a class="i-work-art" href="/work/${p.slug}" tabindex="-1" aria-hidden="true">
          <div class="h-work-art" style="--panel:${p.panel}">
            <div class="t-browser"><img src="/images/work/${p.desktop}.webp" width="960" height="600" alt="" loading="lazy"></div>
            <div class="t-phone"><img src="/images/work/${p.phone}.webp" width="390" height="844" alt="" loading="lazy"></div>
          </div>
        </a>
        <div class="i-split-copy">
          <h2 class="t-h2" id="proof-title">${p.h2}</h2>
          <p class="t-lead">${p.text}</p>
          <p class="t-actions"><a class="tlt-btn tlt-btn-secondary" href="/work/${p.slug}">See the project</a><a class="t-link" href="/work">All our work</a></p>
        </div>
      </div>
    </section>`;
  if (p.kind === "booking") return `
    <section class="t-panel t-dark h-booking i-booking" aria-labelledby="proof-title">
      <div class="t-wrap h-booking-grid">
        <div class="h-booking-copy">
          <h2 class="t-h2" id="proof-title">Run the day from your phone.</h2>
          <p class="t-lead">Every booking lands in your client portal, next to your website: today’s dogs, requests to confirm, and each customer’s pets and notes.</p>
          <p class="t-big-price"><strong>$10</strong><span>a month, on top of your website</span></p>
          <div class="t-actions">
            <a class="tlt-btn tlt-btn-light" href="/booking">How booking works</a>
            <a class="tlt-btn tlt-btn-ghost-light" href="/contact?package=booking">Ask about it</a>
          </div>
        </div>
        <div class="t-combo">
          <img class="t-combo-photo" src="/images/photos/groomer-480.webp" srcset="/images/photos/groomer-480.webp 480w, /images/photos/groomer-800.webp 800w" sizes="(max-width: 900px) 80vw, 420px" width="480" height="600" alt="" loading="lazy">
          <div class="t-phone"><img src="/images/booking/owner-phone-v2-390.webp" srcset="/images/booking/owner-phone-v2-390.webp 390w, /images/booking/owner-phone-v2.webp 780w" sizes="210px" width="390" height="844" alt="" loading="lazy"></div>
        </div>
      </div>
    </section>`;
  throw new Error("Unknown proof kind in " + page.slug);
};

const render = (p) => {
  const path = `/for/${p.slug}`;
  const title = `${p.title} | The Little Things Studios`;
  const steps = p.flow.shots || p.flow.steps;
  const others = INDUSTRIES.filter((i) => i.slug !== p.slug);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#ffffff" />
  <meta name="description" content="${esc(p.description)}" />
  <link rel="canonical" href="https://tlt-studios.com${path}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="The Little Things Studios" />
  <meta property="og:url" content="https://tlt-studios.com${path}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(p.description)}" />
  <meta property="og:image" content="https://tlt-studios.com/social-preview.png?v=5" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="The Little Things Studios — The difference between good and great is the little things." />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(p.description)}" />
  <meta name="twitter:image" content="https://tlt-studios.com/social-preview.png?v=5" />
  <link rel="icon" href="/favicon.svg?v=3" type="image/svg+xml" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=4" />
  <link rel="preload" href="/fonts/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/newsreader.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/site.css?v=${VERSION}" />
  <script>/* motion: hidden-until-arrived starts now; motion.js takes over, or this undoes it */(function(d){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;d.classList.add("motion");setTimeout(function(){if(!d.classList.contains("motion-on"))d.classList.remove("motion")},3000)})(document.documentElement)</script>
  <title>${esc(title)}</title>
</head>
<body class="t">
  <!-- written by scripts/build-industries.mjs from scripts/industries.mjs; edit those, not this file -->
  <!-- shell:header -->
  ${header("for-" + p.slug)}
  <!-- /shell:header -->

  <main id="main">
    <section class="i-hero t-wrap" aria-labelledby="hero-title">
      <div class="i-hero-copy">
        <p class="i-crumb"><a href="/websites">Websites</a><span aria-hidden="true">/</span>${p.name}</p>
        <h1 class="t-h1" id="hero-title">${p.h1}</h1>
        <p class="t-lead">${p.lead}</p>
        <div class="t-actions">
          <a class="tlt-btn tlt-btn-primary" href="/contact?for=${p.slug}">Start a project</a>
          <a class="tlt-btn tlt-btn-secondary" href="#flow">See how it works</a>
        </div>
      </div>
      <figure class="i-hero-photo">${photo(p.photo.src, p.photo.w, "(max-width: 900px) 92vw, 520px")}<figcaption>${p.photo.caption}</figcaption></figure>
    </section>

    <section class="t-panel t-mist i-flow" id="flow" aria-labelledby="flow-title">
      <div class="t-wrap h-how-grid">
        <div class="i-flow-head">
          <h2 class="t-h2" id="flow-title">${p.flow.h2}</h2>
          <p class="t-lead">${p.flow.lead}</p>
        </div>
        ${phone(p.flow)}
        <div class="h-how-steps">
          ${steps.map((s, i) => `<details name="flow"${i === 0 ? " open" : ""}><summary><span>${i + 1}</span>${s.title}</summary><p>${s.text}</p></details>`).join("\n          ")}
          <p class="i-flow-note">${p.flow.note}</p>
        </div>
      </div>
    </section>

    <section class="t-section i-feats" aria-labelledby="feats-title">
      <div class="t-wrap">
        <div class="t-head"><h2 class="t-h2" id="feats-title">${p.feats.h2}</h2></div>
        <ul class="b-feats" role="list">
          ${p.feats.list.map(([t, d]) => `<li><strong>${t}</strong><span>${d}</span></li>`).join("\n          ")}
        </ul>
      </div>
    </section>
${proof(p.proof, p)}

    <section class="t-section i-faq" aria-labelledby="faq-title">
      <div class="t-wrap i-faq-grid">
        <h2 class="t-h2" id="faq-title">Questions owners ask.</h2>
        <div class="i-faq-list">
          ${p.faq.map((f) => `<details class="pr-fine"><summary>${f.q}</summary><div class="pr-fine-body"><p>${f.a}</p></div></details>`).join("\n          ")}
        </div>
      </div>
    </section>

    <section class="t-panel t-mist i-others" aria-labelledby="others-title">
      <div class="t-wrap i-others-grid">
        <h2 class="t-h3" id="others-title">Not quite your kind of business?</h2>
        <ul role="list">
          ${others.map((o) => `<li><a href="/for/${o.slug}">${o.name}</a></li>`).join("\n          ")}
          <li><a href="/websites">Something else</a></li>
        </ul>
      </div>
    </section>

    <section class="t-section t-close" aria-labelledby="close-title">
      <div class="t-wrap">
        <h2 class="t-display" id="close-title">${p.close.h2}</h2>
        <p class="t-lead">${p.close.lead}</p>
        <div class="t-actions">
          <a class="tlt-btn tlt-btn-primary" href="/contact?for=${p.slug}">Start a project</a>
          <a class="tlt-btn tlt-btn-secondary" href="/pricing">See pricing</a>
        </div>
        <p class="t-note">No payment to ask. A plan and a price come first.</p>
      </div>
    </section>
  </main>

  <!-- shell:footer -->
  ${footer()}
  <!-- /shell:footer -->

  <script src="/site.js?v=${VERSION}" defer></script>
  <script src="/motion.js?v=${VERSION}" defer></script>
  <script src="/season.js" defer></script>
</body>
</html>
`;
};

// The menu's list and this one must name the same pages, in the same order.
const menu = INDUSTRIES.map((i) => i.slug).join(","), pages = INDUSTRY_PAGES.map((p) => p.slug).join(",");
if (menu !== pages) { console.error(`shell.mjs INDUSTRIES (${menu}) and industries.mjs (${pages}) differ`); process.exit(1); }

if (!existsSync(join(root, "for"))) mkdirSync(join(root, "for"));
const stale = [];
for (const p of INDUSTRY_PAGES) {
  const file = join(root, "for", p.slug + ".html");
  const html = render(p);
  if ((existsSync(file) ? readFileSync(file, "utf8") : "") !== html) { stale.push("for/" + p.slug + ".html"); if (!check) writeFileSync(file, html); }
}
if (check && stale.length) { console.error("Out of date (run node scripts/build-industries.mjs): " + stale.join(", ")); process.exit(1); }
console.log(check ? "Industry pages are up to date." : stale.length ? "Wrote " + stale.join(", ") : "Nothing to update.");
