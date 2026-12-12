// The header and footer every page shares. `node scripts/build-shell.mjs` writes them into each page (between the
// <!-- shell:header --> and <!-- shell:footer --> markers), and build-work.mjs and build-industries.mjs use them for
// the pages they write, so every page has the same menu. Change the menu here, then run all three (a test fails if a
// page is out of date).

// What the studio offers. The menu, the phone menu, and the footer all list these.
export const SERVICES = [
  { name: "Websites", href: "/websites", line: "Designed and built for your business, and made to work on every phone.", price: "From $500", page: "websites" },
  { name: "Online booking", href: "/booking", line: "Customers book appointments on your website, any time of day.", price: "$15 a month", isNew: true, page: "booking" },
  { name: "Rewards", href: "/rewards", line: "A stamp card your regulars keep on their phone.", price: "$15 a month", isNew: true, page: "rewards" },
  { name: "Event websites", href: "/pricing#events", line: "The date, the schedule, and the RSVPs, together in one place.", price: "$150, then $15 a month" },
  { name: "Website care", href: "/pricing#care", line: "Fixes and small changes after launch, or support for good.", price: "Changes from $50" },
];

// Who it's for: a page each (for/<slug>.html, written by build-industries.mjs from scripts/industries.mjs).
export const INDUSTRIES = [
  { slug: "cafes", name: "Cafés and restaurants" },
  { slug: "salons", name: "Salons and barbers" },
  { slug: "pet-care", name: "Groomers and pet care" },
  { slug: "shops", name: "Shops and makers" },
  { slug: "trades", name: "Trades and home services" },
];

const LINKS = [
  { name: "Our work", href: "/work", page: "work" },
  { name: "How it works", href: "/process", page: "process" },
  { name: "Pricing", href: "/pricing", page: "pricing" },
  { name: "About", href: "/about", page: "about" },
];

const here = (page, key) => (key && key === page ? ' aria-current="page"' : "");
const tag = (s) => (s.isNew ? ' <b class="tlt-new">New</b>' : "");
const chevron = '<svg class="tlt-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const next = '<svg class="tlt-sheet-next" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const back = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const inServices = (page) => SERVICES.some((s) => s.page === page) || INDUSTRIES.some((i) => "for-" + i.slug === page);

export const header = (page = "") => `<a class="skip-link tlt-skip" href="#main">Skip to content</a>
  <header class="tlt-header" id="tlt-header">
    <div class="tlt-bar">
      <a class="tlt-brand" href="/" aria-label="The Little Things Studios, home">
        <img class="tlt-brand-mark" src="/favicon.svg?v=3" alt="" width="36" height="36" />
        <span class="tlt-wordmark">the little things<span>.</span></span>
      </a>
      <nav class="tlt-nav" aria-label="Main">
        <div class="tlt-menu-wrap">
          <button class="tlt-nav-link tlt-services-button" type="button" aria-expanded="false" aria-controls="tlt-services"${inServices(page) ? ' data-current="true"' : ""}>Services ${chevron}</button>
          <div class="tlt-services" id="tlt-services" hidden>
            <div class="tlt-services-inner">
              <div class="tlt-services-make">
                <p class="tlt-services-head" id="tlt-make">What I make</p>
                <div class="tlt-services-grid" role="group" aria-labelledby="tlt-make">
${SERVICES.map((s) => `                  <a class="tlt-service" href="${s.href}"${here(page, s.page)}><strong>${s.name}${tag(s)}</strong><span>${s.line}</span><em>${s.price}</em></a>`).join("\n")}
                </div>
              </div>
              <div class="tlt-services-for">
                <p class="tlt-services-head" id="tlt-for">Who it’s for</p>
                <ul role="list" aria-labelledby="tlt-for">
${INDUSTRIES.map((i) => `                  <li><a href="/for/${i.slug}"${here(page, "for-" + i.slug)}>${i.name}</a></li>`).join("\n")}
                </ul>
              </div>
            </div>
            <p class="tlt-services-foot"><a href="/pricing">See all pricing</a><a href="/process">How a project works</a><a href="/contact">Not sure what you need? Ask me</a></p>
          </div>
        </div>
${LINKS.map((l) => `        <a class="tlt-nav-link" href="${l.href}"${here(page, l.page)}>${l.name}</a>`).join("\n")}
      </nav>
      <div class="tlt-actions">
        <a class="tlt-login" href="https://portal.tlt-studios.com/">Client login</a>
        <a class="tlt-cta" href="/contact">Start a project</a>
        <button class="tlt-menu-button" type="button" aria-expanded="false" aria-controls="tlt-sheet" aria-label="Open menu"><span></span><span></span></button>
      </div>
    </div>
    <div class="tlt-sheet" id="tlt-sheet" hidden>
      <div class="tlt-sheet-panel" data-panel="main">
        <ul class="tlt-sheet-links">
          <li><button type="button" data-open="tlt-sheet-services" aria-expanded="false" aria-controls="tlt-sheet-services"${inServices(page) && !page.startsWith("for-") ? ' data-current="true"' : ""}>Services ${next}</button></li>
          <li><button type="button" data-open="tlt-sheet-for" aria-expanded="false" aria-controls="tlt-sheet-for"${page.startsWith("for-") ? ' data-current="true"' : ""}>Who it’s for ${next}</button></li>
${LINKS.map((l) => `          <li><a href="${l.href}"${here(page, l.page)}>${l.name}</a></li>`).join("\n")}
        </ul>
        <div class="tlt-sheet-actions">
          <a class="tlt-btn tlt-btn-primary" href="/contact">Start a project</a>
          <a class="tlt-btn tlt-btn-secondary" href="https://portal.tlt-studios.com/">Client login</a>
        </div>
      </div>
      <div class="tlt-sheet-panel" id="tlt-sheet-services" data-panel="sub" hidden>
        <button class="tlt-sheet-back" type="button" data-back>${back}Back</button>
        <p class="tlt-sheet-head" id="tlt-sheet-services-head">Services</p>
        <ul class="tlt-sheet-links" aria-labelledby="tlt-sheet-services-head">
${SERVICES.map((s) => `          <li><a href="${s.href}"${here(page, s.page)}>${s.name}${tag(s)}</a></li>`).join("\n")}
        </ul>
      </div>
      <div class="tlt-sheet-panel" id="tlt-sheet-for" data-panel="sub" hidden>
        <button class="tlt-sheet-back" type="button" data-back>${back}Back</button>
        <p class="tlt-sheet-head" id="tlt-sheet-for-head">Who it’s for</p>
        <ul class="tlt-sheet-links" aria-labelledby="tlt-sheet-for-head">
${INDUSTRIES.map((i) => `          <li><a href="/for/${i.slug}"${here(page, "for-" + i.slug)}>${i.name}</a></li>`).join("\n")}
        </ul>
      </div>
    </div>
  </header>`;

export const footer = () => `<footer class="tlt-footer">
    <div class="tlt-footer-main">
      <div class="tlt-footer-about">
        <a class="tlt-footer-brand" href="/" aria-label="The Little Things Studios, home"><img class="tlt-footer-mark" src="/favicon.svg?v=3" alt="" width="32" height="32" /><span class="tlt-wordmark">the little things<span>.</span></span></a>
        <p>Websites for local businesses, made in Ashland, Kentucky.</p>
        <p><a href="mailto:hello@tlt-studios.com">hello@tlt-studios.com</a></p>
        <a class="tlt-btn tlt-btn-light tlt-footer-cta" href="/contact">Start a project</a>
      </div>
      <nav class="tlt-footer-cols" aria-label="Footer">
        <div><p class="tlt-footer-head">Services</p><ul>
${SERVICES.map((s) => `          <li><a href="${s.href}">${s.name}</a></li>`).join("\n")}
          <li><a href="/pricing">Pricing</a></li>
        </ul></div>
        <div><p class="tlt-footer-head">Who it’s for</p><ul>
${INDUSTRIES.map((i) => `          <li><a href="/for/${i.slug}">${i.name}</a></li>`).join("\n")}
        </ul></div>
        <div><p class="tlt-footer-head">Studio</p><ul>
          <li><a href="/work">Our work</a></li>
          <li><a href="/process">How it works</a></li>
          <li><a href="/about">About</a></li>
          <li><a href="/careers">Join the team</a></li>
          <li><a href="https://games.tlt-studios.com/">Games</a></li>
        </ul></div>
        <div><p class="tlt-footer-head">Clients</p><ul>
          <li><a href="https://portal.tlt-studios.com/">Client login</a></li>
          <li><a href="/payments">Pay an invoice</a></li>
          <li><a href="/client-portal">About the client portal</a></li>
          <li><a href="/contact">Contact</a></li>
        </ul></div>
      </nav>
    </div>
    <div class="tlt-footer-legal">
      <p>© <span data-year>2026</span> The Little Things Studios. The difference is in the details.</p>
      <p><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a><a href="https://github.com/adamadkins" target="_blank" rel="noopener noreferrer">GitHub</a></p>
    </div>
  </footer>`;
