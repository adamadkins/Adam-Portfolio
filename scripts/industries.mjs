// The "Who it's for" pages: one per kind of business, written to for/<slug>.html by build-industries.mjs.
// Each page shows the few things a customer comes to that kind of website to do, played through on a phone. The
// businesses in the phones are made up (and the pages say so); the photos are stock, for the feel only (see
// images/photos/CREDITS.md); and the real work shown is the studio's own clients. Every claim here has to be true of
// what the studio and its portal do today: no invented reviews or numbers.
//
// A phone screen is a list of blocks, drawn by build-industries.mjs:
//   { photo, title }            a photo with words over it
//   { h } / { line } / { pill } a heading, a small line, an "open now" style pill
//   { chips: [...], pick, label } a row of choices, one picked
//   { rows: [[a, b], ...], pick } a list with prices or times on the right
//   { grid: [{ img, tone, name, price }], tap } product or photo tiles
//   { field, value }            a filled-in form box
//   { btn, tap, alt } / { btns: [...] } buttons; tap marks the one the customer taps next
//   { notice: { app, time, title, body } } a notification, for the owner's side
// Or, for the pet care page, `shots`: real screenshots of the studio's online booking.

const FAQ_TIME = { q: "How long does it take?", a: "Usually one to two weeks from the go-ahead, depending on how many projects I have going. I’ll tell you before we start." };
const FAQ_ASK = { q: "Do I pay anything to ask?", a: "No. Tell me about your business and I’ll send a plan and a price in writing. You pay only once you’ve agreed to it." };

export const INDUSTRY_PAGES = [
  {
    slug: "cafes",
    name: "Cafés and restaurants",
    title: "Websites for cafés and restaurants",
    description: "Café and restaurant websites with your menu, your hours, and ordering ahead, designed and built for you by a small studio in Ashland, Kentucky.",
    photo: { src: "barista-hero", w: 900, caption: "Cafés" },
    h1: "A café website that gets people to the counter.",
    lead: "Your menu, your hours, and a way to order ahead, laid out so a hungry person can find them with one thumb. I design it, build it, and keep it working, so you can keep pouring.",
    flow: {
      h2: "Three taps from hungry to ordered.",
      lead: "Most people find a café on their phone, already deciding where to go. Each screen should answer the next question before they have to ask it.",
      note: "Juniper & Rye is made up, drawn here to show how a café website should flow.",
      theme: { bg: "#f4f6f1", ink: "#1d2a25", muted: "#5d6b64", accent: "#2f5d50", on: "#ffffff", line: "#dde3dc", soft: "#e6ece4", head: "serif" },
      brand: "Juniper & Rye",
      steps: [
        { title: "Know you’re open", text: "Today’s hours sit at the top, with the menu and directions one tap away. No digging, and no guessing.",
          screen: [{ photo: "/images/photos/bread-hero-640.webp", title: "Coffee, fresh bread, and a good seat.", pos: "50% 25%" }, { pill: "Open now, until 3 PM" }, { btns: [{ btn: "See the menu", tap: true }, { btn: "Directions", alt: true }] }, { rows: [["Monday to Friday", "7 to 3"], ["Saturday", "8 to 2"], ["Sunday", "Closed"]] }, { btn: "Order ahead", alt: true, foot: true }] },
        { title: "Pick something good", text: "A menu written to be read on a phone: short sections, real prices, and nothing hiding in a PDF.",
          screen: [{ h: "Menu" }, { chips: ["Coffee", "Tea", "Food"], pick: 0 }, { rows: [["Latte", "$4.75"], ["Cortado", "$4.25"], ["Maple oat cold brew", "$5.25"], ["Breakfast sandwich", "$7.50"], ["Blueberry scone", "$3.50"]] }, { btn: "Order ahead", tap: true, foot: true }] },
        { title: "Order ahead", text: "The button goes straight to the ordering you already use, like Square, Toast, or Clover, so nothing changes behind the counter.",
          screen: [{ h: "Your order" }, { rows: [["Latte, oat milk", "$4.75"], ["Blueberry scone", "$3.50"]] }, { chips: ["8:15", "8:30", "8:45"], pick: 1, label: "Pick it up at" }, { btn: "Place order, $8.25", tap: true, foot: true }] },
      ],
    },
    feats: {
      h2: "What every café website I build has.",
      list: [
        ["Hours that are always right", "Change them yourself from your client portal in a minute, holidays included."],
        ["A menu you can update", "Add a special or change a price yourself, without waiting on anyone."],
        ["Ordering, front and center", "Linked to the ordering you already use, everywhere it helps."],
        ["Directions and a call button", "One tap to your door, or to your phone."],
        ["Catering and big orders", "A short form that emails you the details and their number."],
        ["Quick on a phone", "Light pages that open fast, even on one bar of signal."],
      ],
    },
    proof: {
      kind: "split",
      img: "barista-smile",
      h2: "Keep the tools you already have.",
      text: ["If you take orders with Square, Toast, or Clover, keep doing it. Your website is the front door: it should make your food look good and make ordering the obvious next step.", "The ordering itself stays where your staff already knows it, so there’s nothing new to learn on a busy morning."],
    },
    faq: [
      { q: "I already have a Square website. Why switch?", a: "You don’t have to give up Square. Keep it for payments and ordering, and let your website be designed around your café instead of a template. I’ll link the two so ordering works just like it does now." },
      { q: "Can I change the menu myself?", a: "Yes. In your client portal you click the words on your live website, type, and publish. Or send me a message and I’ll do it." },
      FAQ_TIME,
      { q: "Can you do a rewards card for our regulars?", a: "Yes. The studio’s <a class=\"t-link\" href=\"/rewards\">rewards</a> are a stamp card your regulars keep on their phone, and your staff scan it with their own phones to add a stamp. It’s $15 a month with texts included, or $25 with online booking, on top of your website." },
      { q: "What does it cost?", a: "A café website usually fits Website Essentials, $750, paid once. There’s no monthly subscription for a regular website." },
      FAQ_ASK,
    ],
    close: { h2: "Let’s make your café easy to order from.", lead: "Tell me about your place. I’ll send a plan and a price before you pay anything." },
  },

  {
    slug: "salons",
    name: "Salons and barbers",
    title: "Websites for salons and barbers",
    description: "Salon and barbershop websites that show your work and make booking easy, designed and built for you by a small studio in Ashland, Kentucky.",
    photo: { src: "stylist-hero", w: 1000, caption: "Salons" },
    h1: "Show your best work. Fill your chair.",
    lead: "A website that puts your cuts, color, and style up front, then makes booking the easy part. Designed and built for your shop, not dragged together from a template.",
    flow: {
      h2: "From scrolling to booked, without a phone call.",
      lead: "People choose a stylist with their eyes. Show them your work, make the prices clear, and put a time in front of them before they lose interest.",
      note: "Ash & Ivy is made up, drawn here to show how a salon website should flow.",
      theme: { bg: "#f9f1ee", ink: "#1f1a1d", muted: "#6c5f63", accent: "#1f1a1d", on: "#ffffff", line: "#eadcd7", soft: "#f0e3de", head: "sans" },
      brand: "Ash & Ivy",
      steps: [
        { title: "See your work", text: "Real photos of your cuts and color, big and sharp, right on the first screen.",
          screen: [{ h: "Cuts, color, and care." }, { grid: [{ img: "/images/photos/salon-dryer-300.webp" }, { img: "/images/photos/salon-shop-300.webp" }, { img: "/images/photos/salon-scissors-300.webp" }, { tone: "#e6cfc6" }] }, { btn: "Book a visit", tap: true, foot: true }] },
        { title: "Pick a service", text: "Every service with how long it takes and what it starts at, so nobody’s surprised at the register.",
          screen: [{ h: "Services" }, { rows: [["Haircut", "45 min, $35"], ["Beard trim", "20 min, $18"], ["Color", "from $85"], ["Blowout", "30 min, $40"]], pick: 0 }, { btn: "Choose a time", tap: true, foot: true }] },
        { title: "Pick a time", text: "Linked to the booking you already use, or ask about the studio’s own online booking, which lives right on your website.",
          screen: [{ h: "Haircut" }, { chips: ["Tue 14", "Wed 15", "Thu 16"], pick: 1, label: "Day" }, { chips: ["10:00", "11:30", "1:15", "3:45"], pick: 1, label: "Time" }, { btn: "Book 11:30", tap: true, foot: true }] },
      ],
    },
    feats: {
      h2: "What every salon website I build has.",
      list: [
        ["A gallery you keep fresh", "Add photos of new work from your client portal whenever you’re proud of something."],
        ["Prices people can trust", "Clear prices and times for every service, before anyone sits down."],
        ["Booking, everywhere", "On every page, and kept in reach at the bottom of the screen on phones."],
        ["Meet the team", "Each stylist or barber with a photo, what they’re best at, and a way to book them."],
        ["Policies, said kindly", "Late arrivals and cancellations, written plainly before anyone books."],
        ["Directions and parking", "Where you are, where to park, and a tap to call."],
      ],
    },
    proof: { kind: "work", slug: "wonderfully-made", desktop: "wonderfully-desktop-960", phone: "page/wonderfully-made-m-1", panel: "#d9ceb6", h2: "A real one: Wonderfully Made.", text: "A faith-centered hair salon in Worthington, Kentucky, with a site that feels as warm as the chair: easy to book, and her real work front and center." },
    faq: [
      { q: "Can it work with the booking I already use?", a: "Yes. I’ll link it so booking is one tap from every page. If you’d rather have booking on your own website, ask about the studio’s online booking." },
      { q: "Can I add photos of new work myself?", a: "Yes. Swap or add photos from your client portal, see them on your site before anyone else does, and publish when they look right." },
      FAQ_TIME,
      { q: "Can my regulars earn something?", a: "Yes. The studio’s <a class=\"t-link\" href=\"/rewards\">rewards</a> are a stamp card your clients keep on their phone, like a free blowout after eight visits, and your staff scan it with their own phones. It’s $15 a month with texts included, or $25 with online booking, on top of your website." },
      { q: "What does it cost?", a: "A salon or barbershop website usually fits Website Essentials, $750, paid once. There’s no monthly subscription for a regular website." },
      FAQ_ASK,
    ],
    close: { h2: "Let’s fill your chair.", lead: "Tell me about your shop. I’ll send a plan and a price before you pay anything." },
  },

  {
    slug: "pet-care",
    name: "Groomers and pet care",
    title: "Websites and online booking for groomers",
    description: "Grooming websites with online booking built for dogs: sizes, breeds, and groomers, with reminders by text and email. $15 a month for booking, texts included.",
    photo: { src: "dog-brush-hero", w: 1000, caption: "Pet care" },
    h1: "Let them book the bath while you’re giving one.",
    lead: "Online booking built for grooming, with dog sizes, breeds, and groomers, and reminders sent for you. On a website designed around your shop.",
    flow: {
      h2: "Booked in three taps, while your hands are full.",
      lead: "Customers book on your website at any hour, and you see every booking on your phone. No more calling back between dogs.",
      note: "These are real screens from the studio’s online booking, shown with a made-up shop.",
      shots: [
        { title: "Pick a service", text: "Prices and times follow the dog’s size, so customers see the right ones for their dog.", img: "/images/booking/customer-service-v2-390.webp" },
        { title: "Pick a day", text: "Only open days show, worked out from your hours, your time off, and the bookings you already have.", img: "/images/booking/customer-day-v2-390.webp" },
        { title: "Pick a time", text: "Then their name, number, and dog. They get a confirmation right away and a reminder the day before.", img: "/images/booking/customer-time-v2-390.webp" },
      ],
    },
    feats: {
      h2: "Made for how a grooming shop runs.",
      list: [
        ["Requests, if you want them", "Confirm each online booking yourself, or let customers book straight in."],
        ["Your day on one page", "Every dog of the day, with one tap to check in and one to mark done."],
        ["Phone calls and walk-ins", "Add bookings yourself, and squeeze one in when you need to."],
        ["Every groomer’s week", "Each groomer’s hours, days off, and how many dogs they take at once."],
        ["Repeat customers remembered", "Matched by phone number, so their dogs and details are already there."],
        ["Reminders, sent for you", "The day before, so fewer people forget, and changes right from the email."],
      ],
    },
    proof: { kind: "booking" },
    faq: [
      { q: "Does it work with more than one groomer?", a: "Yes. Each groomer has their own hours and time off, and customers can pick one or take whoever’s free." },
      { q: "Can I still take bookings by phone?", a: "Yes. Add them yourself in a few taps, and squeeze one in when you need to." },
      { q: "What does it cost?", a: "Online booking is $15 a month with texts included, on top of your website. A grooming website usually fits Website Essentials, $750, paid once." },
      { q: "Can I reward my regulars too?", a: "Yes. With the studio’s <a class=\"t-link\" href=\"/rewards\">rewards</a>, each visit is a stamp on a card they keep on their phone, and a full card earns what you choose, like a free nail trim. Online booking and rewards together are $25 a month, texts included." },
      { q: "What about cats, boarding, or daycare?", a: "Booking was built first for grooming dogs. Tell me how your shop works and I’ll tell you honestly how it would fit." },
      FAQ_ASK,
    ],
    close: { h2: "Let’s get you off the phone.", lead: "Tell me about your shop. I’ll set up booking with you and send a price before you pay anything." },
  },

  {
    slug: "shops",
    name: "Shops and makers",
    title: "Websites for shops, florists, and makers",
    description: "Websites for local shops, florists, and makers that show your work at its best and make it easy to buy, pick up, or come by.",
    photo: { src: "wrapping-hero", w: 1000, caption: "Shops and makers" },
    h1: "A shop people enjoy browsing.",
    lead: "Florists, boutiques, gift shops, and makers: a website that shows what you make at its best, and makes it easy to buy, pick it up, or come by.",
    flow: {
      h2: "From browsing to bought, without a fight.",
      lead: "A good shop website feels like walking into a good shop: the best things up front, the price on the tag, and someone ready to ring you up.",
      note: "Fern & Finch is made up, drawn here to show how a shop website should flow.",
      theme: { bg: "#ffffff", ink: "#2a1f2c", muted: "#6e6271", accent: "#5e3a63", on: "#ffffff", line: "#ebe4ec", soft: "#f3eef4", head: "serif" },
      brand: "Fern & Finch",
      steps: [
        { title: "Browse the good stuff", text: "Your best pieces up front, in sharp photos, with the price right there.",
          screen: [{ h: "Fresh this week" }, { grid: [{ img: "/images/photos/bouquet-garden-300.webp", name: "Garden bouquet", price: "$45" }, { img: "/images/photos/bouquet-tulips-300.webp", name: "Market bunch", price: "$32" }, { img: "/images/photos/bouquet-dried-300.webp", name: "Dried flowers", price: "$24" }, { tone: "#e9dcea", name: "Gift card", price: "from $25" }], tap: 0 }, { btn: "See everything", alt: true, foot: true }] },
        { title: "Choose the details", text: "Sizes, colors, and a note for the card, without a maze of options.",
          screen: [{ photo: "/images/photos/bouquet-garden-300.webp", title: "", pos: "50% 40%", short: true }, { h: "Garden bouquet" }, { chips: ["Small", "Classic", "Grand"], pick: 1, label: "Size" }, { field: "Note for the card", value: "Happy birthday, Mom!" }, { btn: "Add to bag, $45", tap: true, foot: true }] },
        { title: "Buy it, or come by", text: "Checkout runs through the shop you already use, like Square or Shopify, or they pick it up in store. For print-on-demand goods, I can build checkout right into your website.",
          screen: [{ h: "Your bag" }, { rows: [["Garden bouquet, classic", "$45"]] }, { chips: ["Pick up", "Delivery"], pick: 0, label: "How" }, { line: "Ready Saturday after 10 AM" }, { btn: "Check out", tap: true, foot: true }] },
      ],
    },
    feats: {
      h2: "What every shop website I build has.",
      list: [
        ["Photos that sell", "Big, sharp photos, cropped and placed with care on every screen size."],
        ["Prices on the tag", "Every item shows its price, so nobody has to ask."],
        ["Update it yourself", "Swap a photo, change a price, or add something new from your client portal."],
        ["Pickup and delivery, explained", "Where, when, and how much, said plainly before checkout."],
        ["Custom orders", "A short request form for weddings, gifts, and big orders that emails you the details."],
        ["Your shop, in person", "Hours, directions, and parking, one tap away."],
      ],
    },
    proof: { kind: "work", slug: "chasing606", desktop: "chasing-desktop-960", phone: "page/chasing606-m-1", panel: "#c3c8a8", h2: "A real one: Chasing606.", text: "An outdoor-inspired brand from eastern Kentucky, and a storefront built so exploring the catalog feels as considered as the brand itself." },
    faq: [
      { q: "I already sell on Square or Shopify. Do I have to move?", a: "No. Keep selling where you do now. I’ll design your website around your shop and link checkout so buying is one easy step." },
      { q: "Can you build a full online store?", a: "For print-on-demand products, yes: checkout built into your website, paid to your own Stripe account. For everything else, we’ll talk through what fits best." },
      FAQ_TIME,
      { q: "Can I give my regulars a rewards card?", a: "Yes. The studio’s <a class=\"t-link\" href=\"/rewards\">rewards</a> are a stamp card your customers keep on their phone, like $10 off after eight visits, and your staff scan it at the counter with their own phones. It’s $15 a month with texts included, on top of your website." },
      { q: "What does it cost?", a: "A shop website usually fits Website Essentials, $750, paid once. A big catalog is priced after we talk." },
      FAQ_ASK,
    ],
    close: { h2: "Let’s put your best work in the window.", lead: "Tell me about your shop. I’ll send a plan and a price before you pay anything." },
  },

  {
    slug: "trades",
    name: "Trades and home services",
    title: "Websites for trades and home services",
    description: "Websites for plumbers, mechanics, cleaners, and contractors that say what you do and where, and make calling or asking for a quote take one tap.",
    photo: { src: "handyman-hero", w: 1000, caption: "Trades" },
    h1: "More calls from people who need you.",
    lead: "Plumbers, mechanics, cleaners, and contractors: a website that says what you do and where you work, and makes calling or asking for a quote take one tap.",
    flow: {
      h2: "From a problem to a phone call.",
      lead: "When something’s broken, nobody wants to read. They want to know you do it, that you come to them, and how to reach you, fast.",
      note: "Stillwater Plumbing is made up, drawn here to show how a trades website should flow.",
      theme: { bg: "#ffffff", ink: "#10263d", muted: "#55657a", accent: "#f2b632", on: "#10263d", line: "#e2e7ee", soft: "#eef2f6", head: "sans" },
      brand: "Stillwater Plumbing",
      steps: [
        { title: "See that you do it", text: "What you fix, where you go, and a call button that’s always in reach.",
          screen: [{ h: "Leaks, drains, and water heaters." }, { line: "Serving Ashland, Flatwoods, and nearby" }, { rows: [["Leak repair", "›"], ["Drain cleaning", "›"], ["Water heaters", "›"]] }, { btns: [{ btn: "Call now" }, { btn: "Get a quote", alt: true, tap: true }], foot: true }] },
        { title: "Ask for a quote", text: "A short form that asks the right questions, so you can size up the job before you call back.",
          screen: [{ h: "Get a quote" }, { chips: ["Leak", "Drain", "Heater", "Other"], pick: 0, label: "What do you need?" }, { field: "Town", value: "Flatwoods" }, { field: "Best number", value: "(606) 555-0142" }, { field: "Tell us more", value: "Kitchen sink drips under the cabinet." }, { btn: "Send request", tap: true, foot: true }] },
        { title: "It lands in your inbox", text: "Each request comes straight to your email with their number, ready for a call back.",
          screen: [{ notice: { app: "Mail", time: "now", title: "New quote request from your website", body: "Leak, Flatwoods. Kitchen sink drips under the cabinet. (606) 555-0142" } }], owner: true },
      ],
    },
    feats: {
      h2: "What every trades website I build has.",
      list: [
        ["A call button that stays put", "Kept at the bottom of the screen on phones, so calling is always one tap."],
        ["Quote requests that make sense", "The right questions for your work, emailed to you the moment they’re sent."],
        ["Where you work", "The towns you serve, so people know before they call."],
        ["Your work, shown", "Before-and-after photos you can add yourself from your client portal."],
        ["Credentials up front", "Licenses, insurance, and years in business, right where people decide."],
        ["Quick on a phone", "Light pages that open fast, even from a driveway with one bar."],
      ],
    },
    proof: { kind: "work", slug: "porter", desktop: "porter-desktop-960", phone: "page/porter-m-1", panel: "#e5cf92", h2: "A real one: Porter Property Maintenance.", text: "A family-owned pressure-washing business, redesigned so a homeowner can understand what they do and reach them easily." },
    faq: [
      { q: "Most of my work comes from word of mouth. Do I need a website?", a: "Word of mouth usually ends with someone looking you up. A clear website turns that search into a call instead of a shrug." },
      { q: "Can I change my prices or service area myself?", a: "Yes. Click the words on your live website in your client portal, type, and publish. Or message me and I’ll do it." },
      FAQ_TIME,
      { q: "What does it cost?", a: "A trades website usually fits Website Essentials, $750, paid once. There’s no monthly subscription for a regular website." },
      FAQ_ASK,
    ],
    close: { h2: "Let’s make you easy to call.", lead: "Tell me about your business. I’ll send a plan and a price before you pay anything." },
  },
];
