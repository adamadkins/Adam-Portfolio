// Motion for the pages on the new look (home, booking, rewards, pricing). Headings rise into place a word at a time, blocks and
// photos ease in as they arrive, panels grow into place, photos drift at their own pace as the page scrolls, the
// "For the places your town runs on" word turns over, and the steps of "How your website comes together" play through
// by themselves until someone touches them.
// Only when the device allows motion: an inline script in each page's head adds html.motion before anything shows (the
// styles hide what's about to arrive), and takes it away again after 3 seconds if this file hasn't run, so nothing can
// stay hidden. The selector lists below match the ones in site.css (a test checks).
(() => {
  "use strict";
  const html = document.documentElement;
  if (!html.classList.contains("motion") || !("IntersectionObserver" in window)) { html.classList.remove("motion"); return; }
  html.classList.add("motion-on");

  const RISE = ".t-lead, .t-actions, .t-note, .t-pill, .t-big-price, .h-hero-copy > p, .h-work-head .t-arrows, .h-work-foot, .h-list li, .h-how-steps, .p-plan, .p-addon, .p-more, .h-about-copy > p, .h-games-copy > p, .h-games-copy > .tlt-btn, .h-games li, .t-combo .t-phone, .b-steps > li, .b-feats > li, .b-url, .b-honest > *, .pr-group > header > p, .pr-card, .pr-fine, .i-crumb, .i-flow-note, .i-others li, .i-work-art, .w-hero-caption, .w-fan .t-phone, .w-compare-row, .w-steps > li, .w-for, .w-chips li, .w-editor-note, .c-glance, .c-who, .c-ready-list li, .c-portal-list li, .c-portal-note, .a-hero-copy > p:not([class]), .a-prose > p:not([class]), .a-name-intro, .a-name-copy, .a-ways > li, .r-hero-card, .r-kinds > li";
  const SLIDE = ".h-work-row > li";
  const WIPE = ".h-how-art, .h-about-photo, .t-combo-photo, .h-who-tiles figure, .i-hero-photo, .i-split-photo, .w-mock, .c-card";
  const WORDS = ".t-display, .t-h1, .t-h2, .h-about-copy blockquote, .a-quote";
  const SCRUB = ".h-hero-card, .t-panel, .h-who-stage, .h-about-photo, .t-combo, .b-owner-shot";
  const main = document.getElementById("main");
  if (!main) return;
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const all = (sel, root = main) => [...root.querySelectorAll(sel)];

  // Headings: each word in its own mask, so it can rise from under the line. Screen readers get the heading's words
  // once, from aria-label; the masked copy is hidden from them.
  const split = (h) => {
    const clone = h.cloneNode(true);
    clone.querySelectorAll("[aria-hidden='true']").forEach((n) => n.remove());
    clone.querySelectorAll("br").forEach((n) => n.replaceWith(" "));
    const label = clone.textContent.replace(/\s+/g, " ").trim();
    const shown = document.createElement("span");
    shown.className = "m-words";
    shown.setAttribute("aria-hidden", "true");
    let n = 0;
    const word = (content) => {
      const w = document.createElement("span");
      const inner = document.createElement("span");
      w.className = "w";
      inner.style.setProperty("--wi", n++);
      inner.append(content);
      w.append(inner);
      return w;
    };
    for (const node of [...h.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) {
        for (const part of node.textContent.split(/(\s+)/)) {
          if (part) shown.append(/^\s+$/.test(part) ? document.createTextNode(" ") : word(part));
        }
      } else if (node.nodeName === "BR") shown.append(node);
      else if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains("tlt-sr")) shown.append(word(node));
    }
    h.textContent = "";
    h.append(shown);
    h.setAttribute("aria-label", label);
    h.dataset.words = n;
    h.classList.add("is-split");
  };
  all(WORDS).forEach(split);

  // Arriving: whatever comes into view together goes in order, each a beat after the one before.
  const words = (el) => Number(el.dataset.words) || 0;
  const reveal = new IntersectionObserver((entries) => {
    const batch = entries.filter((e) => e.isIntersecting).map((e) => e.target)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    let t = 0;
    for (const el of batch) {
      reveal.unobserve(el);
      el.style.setProperty("--d", `${t}ms`);
      el.classList.add("is-in");
      const n = words(el);
      // masks and clips come off once it's in place, so nothing (an italic's tail, a shadow) stays cut off
      setTimeout(() => el.classList.add("is-done"), t + n * 38 + 1300);
      t = Math.min(t + (n ? Math.min(n * 38, 360) : 90), 720);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  const targets = all(`${RISE}, ${SLIDE}, ${WIPE}, ${WORDS}`);
  for (const el of targets) {
    // something inside another arriving block comes in with it
    if (el.parentElement.closest(`${RISE}, ${SLIDE}, ${WIPE}`)) el.classList.add("is-in", "is-done");
    else reveal.observe(el);
  }

  // Scrolling: hero, panels, and photos read how far along they are (0 to 1) from CSS variables:
  //   --enter    0 as the top comes up past the bottom of the window, 1 once it's a quarter of the way down from the top
  //   --through  0 as it appears at the bottom, 1 as it leaves at the top
  //   --out      0 at rest, 1 once it has scrolled all the way up and out
  // Positions come from layout (offsetTop), not the screen, so an element's own scaling never feeds back into it.
  const scrubs = all(SCRUB);
  const live = new Set();
  const place = new Map();
  const measure = () => {
    for (const el of scrubs) {
      let y = 0;
      for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
      place.set(el, { top: y, height: el.offsetHeight || 1 });
    }
    queue();
  };
  let queued = false;
  const frame = () => {
    queued = false;
    const vh = innerHeight, y = scrollY;
    for (const el of live) {
      const { top, height } = place.get(el) || { top: 0, height: 1 };
      const r = top - y;
      el.style.setProperty("--enter", clamp((vh - r) / (vh * 0.75)).toFixed(4));
      el.style.setProperty("--through", clamp((vh - r) / (vh + height)).toFixed(4));
      el.style.setProperty("--out", clamp(-r / height).toFixed(4));
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? live.add(e.target) : live.delete(e.target);
    queue();
  }, { rootMargin: "30% 0px" });
  scrubs.forEach((el) => near.observe(el));
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", measure);
  addEventListener("load", measure);
  document.fonts?.ready.then(measure);
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(main);
  measure();

  // "For the places your town runs on": the word turns over, and the photo it names lights up.
  const rotor = main.querySelector(".h-rotor");
  if (rotor) {
    const list = [...rotor.children];
    const tiles = all(".h-who-tiles li");
    const stage = rotor.closest(".h-who-stage") || rotor;
    let at = 0, timer = 0, inView = false, started = false;
    const fit = () => { rotor.style.width = `${Math.ceil(list[at].getBoundingClientRect().width)}px`; };
    const turn = () => {
      const was = list[at];
      at = (at + 1) % list.length;
      was.classList.remove("is-on");
      was.classList.add("is-off");
      setTimeout(() => was.classList.remove("is-off"), 800);
      list[at].classList.add("is-on");
      fit();
      const name = list[at].textContent;
      tiles.forEach((t) => t.classList.toggle("is-lit", t.dataset.word === name));
    };
    const run = () => {
      clearTimeout(timer);
      if (inView && !document.hidden) timer = setTimeout(() => { turn(); run(); }, started ? 2200 : 1800);
      started = true;
    };
    rotor.classList.add("is-live");
    list[0].classList.add("is-on");
    fit();
    document.fonts?.ready.then(fit);
    addEventListener("resize", fit);
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; run(); }, { threshold: 0.3 }).observe(stage);
    document.addEventListener("visibilitychange", run);
  }

  // How your website comes together: the steps play through by themselves while they're in view, a line filling
  // under the open one, twice round at most. Touching or tabbing into them stops it for good.
  all(".h-how-grid").forEach((grid) => {
    const steps = all(".h-how-steps details", grid);
    const box = grid.querySelector(".h-how-steps");
    if (steps.length < 2 || !box) return;
    steps.forEach((d) => {
      const bar = document.createElement("span");
      bar.className = "h-how-bar";
      bar.setAttribute("aria-hidden", "true");
      bar.append(document.createElement("i"));
      d.append(bar);
    });
    let rounds = 0, inView = false;
    const sync = () => grid.classList.toggle("is-paused", !inView || document.hidden);
    const stop = () => grid.classList.remove("is-auto");
    grid.classList.add("is-auto");
    sync();
    grid.addEventListener("animationend", (e) => {
      if (e.animationName !== "how-fill" || !grid.classList.contains("is-auto")) return;
      const next = (steps.findIndex((d) => d.open) + 1) % steps.length;
      if (next === 0 && ++rounds >= 2) stop();
      steps[next].open = true;
    });
    ["pointerdown", "keydown", "focusin"].forEach((type) => box.addEventListener(type, stop));
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.4 }).observe(grid);
    document.addEventListener("visibilitychange", sync);
  });

  // The work row: drag it sideways with a mouse, like a phone swipe. A drag never opens the card it ends on.
  all(".h-work-row").forEach((row) => {
    let down = false, moved = false, x0 = 0, left0 = 0, lastX = 0, lastT = 0, speed = 0;
    row.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true; moved = false;
      x0 = lastX = e.clientX; lastT = e.timeStamp; left0 = row.scrollLeft; speed = 0;
    });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) { moved = true; row.classList.add("is-dragging"); }
      row.scrollLeft = left0 - dx;
      const dt = e.timeStamp - lastT;
      if (dt > 0) { speed = (e.clientX - lastX) / dt; lastX = e.clientX; lastT = e.timeStamp; }
    });
    addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      if (!moved) return;
      // settle on the nearest card, carried a little further by a quick throw
      const cards = [...row.children];
      const first = cards[0]?.offsetLeft || 0;
      const max = row.scrollWidth - row.clientWidth;
      const aim = row.scrollLeft - speed * 280;
      const stops = cards.map((c) => Math.min(max, c.offsetLeft - first));
      const to = stops.reduce((best, s) => (Math.abs(s - aim) < Math.abs(best - aim) ? s : best), 0);
      row.scrollTo({ left: to, behavior: "smooth" });
      let done = false;
      const settle = () => { if (!done) { done = true; row.classList.remove("is-dragging"); } };
      row.addEventListener("scrollend", settle, { once: true });
      setTimeout(settle, 700);
    });
    row.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    row.addEventListener("dragstart", (e) => e.preventDefault());
  });
})();
