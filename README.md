# Adam Adkins portfolio

Static HTML/CSS/JS portfolio deployed as a **Cloudflare Worker with static assets** from branch `main`. `wrangler.jsonc` defines the Worker entry point (`worker.js`) and asset binding (`ASSETS`). The Worker routes `/api/contact` to Cloudflare Email Sending and `/api/payments/*` to the existing Stripe handlers under `functions/`; all other requests are served as static assets. `.assetsignore` excludes backend/configuration files from public assets. **Deploy using Wrangler configuration from this repository**, not a static-assets-only upload. If Cloudflare's Git deployment ignores Wrangler configuration, set the Worker build/deploy command to `npx wrangler deploy` with repository root as working directory, or recreate the deployment as a Git-connected Worker with this configuration. Confirm that the deployment logs show a Worker script, not only static assets.

## Writing and design rules (2026-12-12)

Adam: "We need to identify what ai language is. Because this is obviously AI ... always apply those rules", with the
"is made up, drawn here to show how a café website should flow" note and an "Open now" pill with a green dot as examples.
The rules, with an example of each tell and what to write instead, are in Client-Portal's `docs/WRITING.md`; they apply
to every word and every drawn screen on this site. `test/plain-writing.test.mjs` fails on the tells it can catch:
brochure words, "drawn here" notes, "X, not Y" lines, em dashes and arrows, headings that end in punctuation, start with
"Let's", go "From X to Y", or read as a two-part slogan, "New" badges, status pills, fake phone status bars, and headings
that move a word at a time. When a new tell turns up, add it to the test and to `docs/WRITING.md`.

What changed that day: every heading became a plain label ("Prices", "How booking works", "Start a project"); the
leads say what the thing is and what it costs; the turning word on the homepage and the word-by-word heading rise went
(headings now ease in whole); the "New" badges, the drawn phones' 9:41 bars, the green-dot pill, and the trades page's
lock-screen notification went; the drawn phones are captioned "Example café" and the like. Decided for Adam (confirm):
the new headings and leads, "Who I build for" in place of the turning word, and "What style do you like" with plain
"and" choices on the contact form.

## How the site is laid out (redesigned 2026-12-10)

Adam asked for a site that feels like a solid, real business rather than something "AI-ey" (squareup.com was his example of
solid; it's inspiration only, nothing of Square's is copied). The layout and feel changed; the wording mostly didn't.

- **Pages:** on the new look (`<body class="t">`, `site.css` only): the homepage (`index.html`), **Websites**
  (`websites.html`, `/websites`), **Online booking** (`/booking`), **Rewards** (`/rewards`), **How it works** (`process.html`, `/process`),
  **Pricing** (`/pricing`), **About** (`/about`), **Contact** (`/contact`), and the five **Who it's for** pages
  (`for/*.html`). The rest (Payments, Careers, Client portal, Privacy, Terms, Hello, and the work pages) still load
  `styles.css` for their own parts, with `site.css` after it for the shared header, footer, and a small "older pages"
  block at its end.
- **The phone menu is short on purpose** (Adam, 2026-12-12: the full list of services, prices, and businesses was "SO
  overwhelming"): Services, Who it's for, Our work, How it works, Pricing, and About, then Start a project and Client
  login. Services and Who it's for each open their own page inside the menu with a Back button (Escape goes back too),
  names only, no prices or lines; the menu always opens on the short list. Written in `scripts/shell.mjs`, run by
  `site.js`. Decided for Adam (confirm): no prices in the phone menu (they're on Pricing and each page), and the computer's
  Services panel stays as it is.
- **Clean addresses:** links use `/websites`, `/process`, `/for/cafes`, and so on. The Worker serves `x.html` at `/x`
  and sends `.html` addresses to the clean one (keeping `?package=` and the like), so old links keep working.
- **Shared header and footer:** written once in `scripts/shell.mjs` (`SERVICES` is the Services menu: name, line, price, link)
  and copied into every page between `<!-- shell:header -->` / `<!-- shell:footer -->` markers by `node scripts/build-shell.mjs`
  (the work pages get them from `scripts/build-work.mjs`, the Who it's for pages from `scripts/build-industries.mjs`).
  Change the menu there and run all three. The tests fail if a page
  is out of date, or if a price in the menu doesn't come through exactly.
- **Header:** the logo, a **Services** menu (**What I make**: Websites, Online booking, Rewards, Event websites, Website care, each
  with its price; Websites takes the whole top row so the rest pair up; **Who it's for**: the five kinds of business; then pricing, how a project works, and "Not sure what you
  need?"; on phones the menu button opens a full sheet with the same), Our work, How it works, Pricing, About, Client
  login, and Start a project (`site.js`). Games moved to the footer.
- **Look (second pass, the same day: Adam said the first "missed the mark a little" and sent a scroll through Square's
  site):** photographs of people at work, big serif headings, and rounded panels. Headings, prices, and the quote are
  **Newsreader** (a serif: its display optical size, weights 360 to 560 plus an italic, cut down to Latin letters; `fonts/newsreader*.woff2`, license in `fonts/OFL-newsreader.txt`); everything you read or tap is **Schibsted
  Grotesk** (`fonts/`, OFL). Sections are plain white, or panels (`.t-panel`: light `.t-mist` or navy `.t-dark`) set
  12px in from the window's edge (8px on phones) with 28px corners. Buttons are pills. The footer is navy, the width of
  the window, on every page.
- **Motion (2026-12-10, third pass; Adam: "I need animations, transitions, etc, just like square up"):** `motion.js`, on
  the homepage, booking, rewards, pricing, websites, how it works, about, and the Who it's for pages. Headings, text, cards, and
  plans ease up as they arrive (whatever arrives together goes in order); photos open out from a smaller frame; the
  client sites slide in from the right; panels grow from slightly smaller to full size as they come up the screen; the
  top photo card eases back and its photo drifts slower than the page; the collage photos each drift at their own pace;
  the booking page's schedule tips up from lying back. Hovering a collage photo lights it. How it works plays its four steps by
  itself while it's on screen (a line fills under the open step, twice round), and stops for good once someone taps a step (scrolling past it with a finger doesn't stop it).
  The work row drags with a mouse. On every page, going from page to page cross-fades while the header stays put
  (browsers that support it), the Services menu and phone menu slide in, and buttons give a little when pressed.
  - **How it stays safe:** an inline script in each of those pages' heads adds `html.motion` before anything shows,
    so what's about to arrive starts hidden (styles at the end of `site.css`), and removes it after 3 seconds if
    `motion.js` hasn't run. With "reduce motion" on (or no JavaScript), nothing hides or moves. Headings carry their
    words in `aria-label`, so screen readers read them once. The lists of what arrives are in both `motion.js` and
    `site.css`; `test/motion.test.mjs` checks they match. Only transforms and opacity animate, positions come from
    layout (not the screen), and scroll work happens once a frame.
- **Homepage, top to bottom:** a photo card (a baker; on phones a tall crop) with the heading over it; "For the places
  your town runs on" with five photos of local businesses (cafés, barbers, florists, groomers, garages) laid around it
  like a collage (three above and two below it on phones); the client sites as big cards in a row that scrolls sideways (round arrows on
  a computer); online booking on navy (a groomer photo with the booking page in front of it); the services as a plain
  list; how it works as four steps that open one at a time (`<details name="how">`) with a picture that follows the open
  one (`site.js`); prices on navy with hairlines between the plans; about; the games; and a centered "Have something good
  in mind?".
- **The flow (fourth pass, 2026-12-10; Adam: "go the extra mile as far as flow goes ... high tier professionalism ... They
  shouldn't have to feel trapped into trying to design a square site themselves"):** every page leads somewhere, and the
  pages answer what a business owner actually wonders, in order.
  - **Websites** (`/websites`): what you get instead of building it yourself (a side-by-side of "On your own" and "With
    us"), the three things a good small-business website does (find you, choose, do it), what comes with every website,
    the editor (drawn in HTML with a made-up café), the tools they keep (Square, Stripe, Toast, Clover, Shopify, YouTube,
    their booking tool), the plans, and questions.
  - **How it works** (`/process`): the project at a glance, six steps each saying what Adam does and what the business
    does, what to have ready, the client portal (drawn with the same made-up café), and questions.
  - **Who it's for** (`/for/cafes`, `/for/salons`, `/for/pet-care`, `/for/shops`, `/for/trades`; written by
    `scripts/build-industries.mjs` from `scripts/industries.mjs`): a page per kind of business. Each plays the few taps a
    customer makes on that kind of website on a phone drawn in HTML (the `f-*` styles; the tap that comes next has a
    ring), with an example business captioned "Example café" and so on, and no status bar, status pill, or pop-up
    notification drawn in the phone (the pet care page uses real screenshots of online
    booking instead), then what every such website has, the tools they keep, real client work, questions, and the
    other kinds of business. Change the words in `industries.mjs` and run the builder (a test fails if a page is stale).
  - **About** is on the new look: the gallery story, Adam, the saying behind the name on navy, and four ways he works.
  - **Contact** is on the new look with a "What happens next" panel beside the form, and asks **what kind of business**
    it is (and its name, optional) after the path question; `?for=cafes` and the other slugs pick the kind (the Who it's
    for pages' buttons). The kind and name lead the email's details (`KINDS` in `functions/api/contact.js`).
  - **Homepage:** each collage photo opens its Who it's for page, Websites in the services list opens `/websites`, and
    how it works ends with a link to `/process`.
- **Rewards** (`/rewards`, 2026-12-11; Adam said yes to giving the portal's stamp card its own spot): the hero is a photo
  of a regular at a shop counter with a stamp card drawn in HTML in front of it (`.r-card`; its stamps press in one at a time on arrival), then how
  customers use it (three real phone screens), staff stamping on navy (two staff phones: the stamp page, and a card
  opened by a scan; redone 2026-12-11 when the portal's counter and iPads gave way to staff scanning the card's code,
  `.r-staff`), four sample cards for other kinds of business (`.r-kinds`, drawn in HTML, captions name a kind of business:
  groomers, car washes, shops, then cafés), their own address, the little things, and a close. **Not coffee-first**
  (Adam, 2026-12-11: "too coffee centric ... this would deter people"): the sample business is a made-up salon,
  **Ash & Ivy** (plum, star stamps, 8 for a free blowout), and the page says it's made up; the lead names a blowout, a
  nail trim, a car wash, and a coffee; the close names salons, barbershops, groomers, car washes, shops, and cafés. Pricing
  has a "Booking and rewards" group (events got their own group), the homepage's extras list it, the contact form has
  **Rewards ($15/mo)** (`?package=rewards`, which asks what a full card gets them), and the cafés, salons, pet care, and shops pages each answer it.
- **Pictures:** `images/photos/` are stock photos from Pexels (free for business use), there for the feel only and **never
  presented as clients**: captions name a kind of business, never a business, and their alt text is empty. Credits and
  rules for picking more are in `images/photos/CREDITS.md`. **Each photo is used in one place only, and no two come from the same shoot** (Adam, 2026-12-11: no reused stock images); `test/photos.test.mjs` fails if a photo shows on two pages. `images/booking/` are screenshots of the portal's booking
  pages with a made-up sample shop (Sudsy Paws Grooming, no address); `images/rewards/` are screenshots of the
  portal's rewards (joining, the card with its code, a reward ready, and the staff stamp page before and after a scan)
  with the made-up salon Ash & Ivy; `images/work/` are the client sites.
- **Contact form:** `?package=booking` (the "Ask about online booking" buttons) picks **Online booking ($15/mo)**, skips the
  vibe question, and asks what they take appointments for. `?package=rewards` does the same for **Rewards ($15/mo)**
  and asks what a full card gets them. Every plan on the form must be in `TYPES` in
  `functions/api/contact.js` (a test checks).

## Project inquiry and approval workflow

Website Essentials is $750 and Website + Lifetime Support is $1,500, both one-time package prices. Package buttons open the dedicated `/contact.html` project inquiry page and preselect the chosen option on its contact form. The homepage includes a brief Next Step call-to-action linking to this page. Clients are **not charged** at inquiry. Adam reviews the project, confirms the scope, timeline, written agreement and support terms, then manually sends a Stripe invoice or deposit request. Work starts after payment is verified.

The payment API only exposes invoice lookup, not public package checkout. Existing Stripe Price IDs may remain configured but are unused.

Lifetime support includes reasonable fixes, troubleshooting, minor content changes and compatibility updates for the original delivered website while operational and while Adam continues providing website services. It excludes redesigns, major features, replacement websites, hosting, domains, third-party fees and guaranteed response times. Terms are agreed before purchase.

## Custom invoices and quote-based deposits

Create a custom invoice in Stripe for the agreed quote or deposit, assign the customer's billing email, and finalize it. Clients enter the Stripe invoice number and matching billing email on `/payments.html` to open the Stripe-hosted invoice payment page. Amounts are controlled by the invoice. This is a separate workflow from purchasing a full website package. Invoice number plus email is **not strong identity verification**; consider email OTP verification before enabling public lookup, or send Stripe-hosted invoice links directly. Add Cloudflare rate limiting and bot protection for the payment API.

## Activation and testing

1. Configure `STRIPE_SECRET_KEY` as a Cloudflare Worker secret. Price IDs are not required for invoice-only payments.
2. Test package inquiries and invoice lookup in Stripe test mode before accepting live payments.
3. Check the Stripe Dashboard for successful payment before starting work. A success-page redirect alone is not payment verification. This site does not automatically provision services, issue custom invoices, or process payment webhooks.
4. Define a signed project agreement, fulfillment timeline, refund/cancellation terms, scope of work, and lifetime support policy before accepting live purchases. Set up Stripe receipts and applicable taxes in Stripe. Never commit Stripe secret keys or customer data to GitHub.

## Contact

The contact form posts to `/api/contact` on this Worker. The `CONTACT_EMAIL` binding is restricted to `hello@tlt-studios.com`. Inquiry emails use that same verified-domain sender, the visitor’s name/address as Reply-To, and branded HTML plus plain text. Both inbox notifications and visitor acknowledgments include the exact site logo as an inline Content-ID PNG rather than relying on Gmail to load a remote SVG or website URL. The `CONTACT_CONFIRMATION_EMAIL` binding is restricted to sending from `hello@tlt-studios.com` and addresses the validated visitor email only. After the inquiry notification is accepted, the Worker attempts to send one branded confirmation; failure to send a receipt never tells the visitor to re-submit an accepted inquiry. Repeated confirmations to a recipient are capped by a separate recipient key in `CONTACT_RATE_LIMIT` (five per minute). Cloudflare Email Routing for hello@ must continue forwarding to your verified inbox.

Deploy with `npx wrangler@latest deploy` (Wrangler 4.36.0 or newer is required for rate limiting). The tracked configuration creates CONTACT_EMAIL, CONTACT_CONFIRMATION_EMAIL, and CONTACT_RATE_LIMIT on **adam-portfolio**, separately from the portal’s EMAIL binding. Domain sending must be enabled. Verify hello@ is an allowed/verified destination if Cloudflare requests it. No SMTP credentials are needed.

The endpoint validates bounded input, escapes HTML, rejects cross-origin browser submissions, traps the existing honeypot, and limits requests to five per minute per connecting IP per Cloudflare location. This is basic abuse mitigation, not a global quota or a CAPTCHA. It never accepts a client-supplied recipient, sender, or subject. Failed submissions preserve the form in JavaScript-enabled browsers; native form submission gets a styled result page.

**Notifications (2026-11-24):** once an inquiry, a demo reply, or a Join the team form is accepted, the form also leaves a
line in the portal's `studio_pings` table (the `DB` binding, the portal's database `adam-portfolio-db`), and the portal
pushes it to Adam's devices within a minute ("New project inquiry from …"). It never gets in the way: with no database,
no table yet, or any error, the form carries on exactly as before. See the portal's `src/pings.js`.

Run `node --test test/contact.test.mjs`. Tests use mocked email/rate-limit bindings and send no real email. After deployment, submit one inquiry from an email address you control and verify both messages: the studio notification arriving in Gmail with the correct Reply-To and the visitor's branded acknowledgment with a visible inline PNG logo. Also verify the mobile form layout and the ability to reply to the acknowledgment. Provider acceptance is not proof of inbox delivery. FormSubmit is no longer used.

## Seasonal themes

The studio switches the site's holiday dress-up from the client portal (Settings, "Seasonal themes"), with no redeploy. `season.js`
(loaded on every page) asks `https://portal.tlt-studios.com/api/site/theme` which theme is live, remembers the answer in
`localStorage` so repeat visits dress instantly, and only then downloads `season.css` and `season-art.js`. With no theme on, nothing else
is fetched. Themes: `valentines`, `easter`, `july4`, `halloween`, `thanksgiving`, `christmas`, `newyear`.

Add `?season=halloween` (or any theme name, or `off`) to any page to preview a theme without changing what visitors see.

Hanging strips (Christmas lights, bunting, eggs, hearts, stars): strung along the thin line under the header, the whole width of
the page, swagging between hooks, and they stay with the header as the page scrolls (`strip()` in `season-art.js`; Adam, 2026-12-10:
"the lights can go on that little line below the header now that it's back"). From 2026-12-02 until the redesign the header
floated and the wire wrapped the menu pill instead. They step aside while the phone menu or the Services panel is open, since both
open right at that line. The costumed logos sit over `.tlt-brand-mark` and `.tlt-footer-mark`, and the dark closing band
(`.tlt-cta-band`) takes the season's dark color.

To add a theme: draw its pieces in `season-art.js` (a function in `themes`, plus an entry in `icons` for the lightbulb's replacement),
style them in `season.css`, add its name to `NAMES` in `season.js`, and add it to `THEMES` in the portal's `src/site-theme.js` with its dates.
Keep moving parts to one transform or opacity animation each (a falling effect is one tiled layer), so a theme stays light on phones.

Images under `/images/` (and the font under `/fonts/`) are cached by browsers for a week (see `_headers`), so when a picture changes, give it a new file name (for example `leaves-near-v3.webp`) and update the reference; otherwise visitors keep seeing the old one.

## Work pages

The showcase (`work.html`) and one page per project (`work/<slug>.html`) are generated from `work/projects.json`, so adding a project never means editing HTML.

To add a project:

1. Add an entry to `work/projects.json` (copy an existing one: name, category, colour, summary, facts, notes, phone captions). New categories go in `categories`.
2. Put its screenshots in `images/work/page/`: `<slug>-tall.webp` (a tall full-page desktop screenshot, about 960px wide) and `<slug>-m-1.webp`, `-m-2.webp`, `-m-3.webp` (phone screenshots, 390px wide). Rename an image if you replace it, because images are cached for 7 days.
3. Run `node scripts/build-work.mjs`, then commit the generated files.

`node --test test/contact.test.mjs test/work.test.mjs` fails if the generated pages are out of date. The first project with `"featured": true` is shown large at the top; the filter chips and the previous / next links appear on their own as projects are added. The header and footer come from `scripts/shell.mjs`.

## Games

The studio's free daily games live at games.tlt-studios.com (built in the `Client-Portal` repo, `games/`). This site points
there in three places: **Games** in the header on every page (straight to games.tlt-studios.com), the homepage's games section
("A little puzzle, every day.", `#games`, near the end, with each game's icon from `images/games/`), and **Games** in the
footer's Studio column (both from `scripts/shell.mjs`). When a game is added, add its card to the section and its icon to `images/games/` (a new file name, since images
are cached for a week).

The games point back here too (2026-12-20, Adam: "I want to advertise TLT studios on games somehow. You decide."): a card on
their home page, a row on each finished screen, and a line in their emails, all linking to `/?from=games`. `site.js` keeps
that on the device for 30 days (`tlt:from` in localStorage) and takes it out of the address; `inquiry.js` then sends
`from=games` with the contact form, and `functions/api/contact.js` adds "Found the studio through Little Things Games" to
the inquiry email's details (project inquiries only, not demo replies or Join the team).

## Prices for booking and rewards (2026-12-11)

Adam: booking $15 a month, rewards $15 a month, or both for $25, with texts to customers included in all three. The
contact form has **Booking and rewards · $25/mo** (`?package=booking-rewards`), and `functions/api/contact.js` still
accepts the old $10 values so an open page can send. `privacy.html#texts` and `terms.html#texts` cover the texts (what's
sent, how often, STOP and HELP, no sharing of mobile numbers for marketing); the carriers' verification links to them,
so keep those addresses.

## Grand opening offer (2026-12-11 to 2027-01-30)

Adam: 20% off Website Essentials ($600 instead of $750) and 30% off Website + Lifetime Support ($1,050 instead of
$1,500), ending January 30, 2027. `site.js` does it all and stops by itself at the end of January 30 Eastern
(`2027-01-31T05:00:00Z`): prices marked `data-sale` and `data-off` (homepage, Websites, and Pricing) show the old price
struck out, the sale price, and a "Grand opening" tag, and a small pill sits at the bottom of the window on every page
but Pricing and Contact, linking to `/pricing#websites`. Closing it keeps it closed on that device. The Pricing page's
fine print has the terms, and `functions/api/contact.js` adds "Grand opening offer: 20% off, $600" (or 30%, $1,050) to
an Essentials or Lifetime inquiry's details while it runs. After it ends, nothing needs undoing; delete the code then if
you like. Decided for Adam (confirm): the offer is for projects asked about by January 30 (the price goes in the
agreement even if the work finishes later), and it doesn't cover Portfolio sites, monthly plans, event sites, or
upgrading to Lifetime later.

## Join the team (/careers, 2026-12-11)

Adam: "a preview on the left of the position and then click the job and open. build a whole apply process". The open
jobs are cards on the left; the one you pick opens on the right (on a phone it takes the screen, with All jobs to go
back; `#sales-rep` in the address opens it). **Apply for this job** opens the application, one step at a time, with a
progress bar, chips for choices, an optional resume (PDF or Word, up to 5 MB), a Check and send step with Edit links,
and a done screen. Answers stay on that device until they're sent.

- **The jobs and their questions** are in `jobs.js`, shared by the page (`careers.js`) and the server
  (`functions/api/apply.js`), which checks every answer against them. Each job's write-up is an
  `<article id="job-<id>">` in `careers.html`, and its card in the list links to `#<id>`; a test checks they match.
  To add a job: its questions in `jobs.js`, its card and article in `careers.html`.
- **What happens on send:** `/api/apply` emails the application to hello@ from forms@ (Reply-To the applicant, the resume
  attached), adds a `studio_pings` line so the portal pushes "New application from …" to Adam's phone, and sends the
  applicant a short "We got your application" email. The same spam checks as the contact form (a hidden field, time on
  the page, links for names, spam words) and its rate limit apply.
- Decided for Adam (confirm): the questions, "he reads every one himself" and "he'll email you to set up a short call",
  the four steps of how applying works, the contractor box, and the grand opening pill not showing on this page.
- Not built yet: a list of applicants in the portal (with "Make them a rep").

## Website quote (/quote, trying it out, 2026-12-11)

Adam: "make it like a custom quote questionnaire type thing where they are asked questions about their needs and it
collects their contact info and gives them a quote based on their answers. I just want to test this out. Also want to
give financing options". **Live at tlt-studios.com/quote, linked from nowhere and kept out of search** (a test checks
both); `/pricing` keeps its prices. Send the link to whoever should try it.

- **The questions** (`estimate.js`, shared by the page and the server): what they need (a business website, a
  portfolio, or an event), then the business (kind, current website), what it needs (pages, and what it should do), after
  launch (3 months of help or Lifetime support, a domain, words and photos ready), timing and paying, and their details.
  An event asks the occasion and how many months it stays up instead. Each step is one screen; answers stay on the device
  until sent. The price is shown only at the end, after their details; prices of extras show beside them as they pick.
- **The price** (`estimate()`): Essentials $750 (Lifetime $1,500), with the grand opening's $600 and $1,050 until
  January 30 (the same end as `site.js`); Portfolio $500; 6 to 10 pages +$200, more than 10 +$400 (and "I'll take a look");
  selling online +$250; posting their own news and events +$250 and $15 a month; booking $15, rewards $15, or both $25 a
  month; a domain at cost. Events are $150 plus $15 a month for the months chosen. One price, plus any monthly line.
- **Paying over time:** all at once, or 2, 3, 4, or 6 monthly payments, no interest and no fees, in whole dollars with
  any leftover on the first (`split()`, $850 over 6 is $145 then $141). The first payment starts the work. Not for events.
  It's the studio's own plan, not a lender: Stripe's pay-later options (Affirm, Klarna) are for shoppers, not
  businesses, and don't work with invoices. The portal's payment plans send each payment as an invoice (Client-Portal: a
  new invoice's **Payments** choice; its CLAUDE.md, Payment plans).
- **Sending** (`functions/api/quote.js`, `/api/quote`): every answer is checked against the questions and the price is
  worked out again on the server (anything the page sends as a price is ignored). It emails hello@ from forms@ ("Quote
  request: Jamie Cole (Ash & Ivy), $850", Reply-To them, with the estimate and every answer), pushes "New quote request
  from …" to Adam's phone, emails them their estimate from hello@, and shows it: the price, the payments, what's in it,
  and "This is an estimate. I'll look it over and confirm the price in writing before anything starts. Nothing is
  charged now." The same spam checks and limit as the other forms. The grand opening pill stays off this page.
- Decided for Adam (confirm): the questions and their wording; +$200 for 6 to 10 pages and +$400 for more than 10;
  +$250 to sell online; the unconfirmed editable-website price (+$250 and $15 a month) for posting news and events;
  Lifetime support offered on business sites only; up to 6 payments with the leftover dollars on the first; no payment
  plan for events; the price shown only after their details; the estimate kept on their device for 30 days.
