// The shared header: the Services menu on a computer, the menu sheet on a phone. Also fills in the year.
(() => {
  "use strict";
  const header = document.getElementById("tlt-header");
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  // Someone who came from Little Things Games (its links end in ?from=games): remembered on this device for 30 days, so an
  // inquiry they send says so (inquiry.js), then taken out of the address so a link they pass on doesn't carry it.
  try {
    const url = new URL(location.href);
    if (url.searchParams.get("from") === "games") {
      localStorage.setItem("tlt:from", JSON.stringify({ from: "games", at: Date.now() }));
      url.searchParams.delete("from");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }
  } catch {}
  if (!header) return;

  // Services: opens on click (and on hover with a mouse), closes on Escape, a click elsewhere, or moving away.
  const button = header.querySelector(".tlt-services-button");
  const panel = document.getElementById("tlt-services");
  const wrap = header.querySelector(".tlt-menu-wrap");
  let timer = 0;
  const setServices = (open) => {
    if (!button || !panel) return;
    clearTimeout(timer);
    button.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
  };
  if (button && panel) {
    button.addEventListener("click", () => setServices(panel.hidden));
    if (matchMedia("(hover: hover)").matches) {
      wrap.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { clearTimeout(timer); timer = setTimeout(() => setServices(true), 90); } });
      wrap.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(timer); timer = setTimeout(() => setServices(false), 180); } });
    }
    panel.addEventListener("focusout", (e) => { if (!wrap.contains(e.relatedTarget)) setServices(false); });
  }

  // Phones: the menu button opens a sheet under the bar.
  const menu = header.querySelector(".tlt-menu-button");
  const sheet = document.getElementById("tlt-sheet");
  const panels = sheet ? [...sheet.querySelectorAll(".tlt-sheet-panel")] : [];
  // Show one of the menu's pages: the short main list, or Services or Who it's for (with Back).
  const show = (target, how) => {
    panels.forEach((p) => { p.hidden = p !== target; p.classList.remove("is-in", "is-back"); });
    if (how) { target.classList.add(how); target.addEventListener("animationend", () => target.classList.remove(how), { once: true }); }
    sheet.querySelectorAll("[data-open]").forEach((b) => b.setAttribute("aria-expanded", String(b.dataset.open === target.id)));
    sheet.scrollTop = 0;
  };
  const setSheet = (open) => {
    if (!menu || !sheet) return;
    if (panels[0]) show(panels[0]);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    sheet.hidden = !open;
    document.body.classList.toggle("tlt-menu-open", open);
  };
  menu?.addEventListener("click", () => setSheet(sheet.hidden));
  sheet?.addEventListener("click", (e) => {
    if (e.target.closest("a")) return setSheet(false);
    const opener = e.target.closest("[data-open]");
    if (opener) { const sub = document.getElementById(opener.dataset.open); show(sub, "is-in"); sub.querySelector("[data-back]").focus(); return; }
    const from = e.target.closest("[data-back]") && e.target.closest(".tlt-sheet-panel");
    if (from) { show(panels[0], "is-back"); sheet.querySelector(`[data-open="${from.id}"]`)?.focus(); }
  });
  addEventListener("resize", () => { if (sheet && !sheet.hidden && matchMedia("(min-width: 1081px)").matches) setSheet(false); });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (panel && !panel.hidden) { setServices(false); button.focus(); }
    if (sheet && !sheet.hidden) {
      const sub = panels.find((p) => p !== panels[0] && !p.hidden);
      if (sub) { show(panels[0], "is-back"); sheet.querySelector(`[data-open="${sub.id}"]`)?.focus(); }
      else { setSheet(false); menu.focus(); }
    }
  });
  document.addEventListener("pointerdown", (e) => {
    if (panel && !panel.hidden && !wrap.contains(e.target)) setServices(false);
  });
})();

// Pages: the round arrows beside a row that scrolls sideways, and the steps whose picture follows the open one.
(() => {
  "use strict";
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll(".t-arrows[data-for]").forEach((arrows) => {
    const row = document.getElementById(arrows.dataset.for);
    if (!row) return;
    const [back, next] = arrows.querySelectorAll("[data-step]");
    const update = () => {
      back.disabled = row.scrollLeft <= 4;
      next.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
    };
    arrows.addEventListener("click", (e) => {
      const b = e.target.closest("[data-step]");
      if (!b) return;
      const card = row.firstElementChild;
      const step = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap || 0) : row.clientWidth;
      row.scrollBy({ left: Number(b.dataset.step) * step, behavior: still.matches ? "auto" : "smooth" });
    });
    row.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  });

  // How it works: <details name="how"> opens one step at a time; the picture beside it follows.
  document.querySelectorAll(".h-how-grid").forEach((grid) => {
    const steps = [...grid.querySelectorAll(".h-how-steps details")];
    // a picture per step, or, on the "Who it's for" pages, a phone whose screen follows the step
    const art = [...grid.querySelectorAll(".h-how-art > :not(.f-phone), .f-screen")];
    steps.forEach((d, i) => d.addEventListener("toggle", () => {
      if (d.open) {
        art.forEach((a, j) => a.classList.toggle("is-on", j === i));
        // older browsers don't close the others on their own
        steps.forEach((o) => { if (o !== d && o.open) o.open = false; });
      }
    }));
  });
})();

// The grand opening offer (Adam, 2026-12-11): 20% off Website Essentials and 30% off Lifetime Support through
// January 30, 2027 (Eastern). While it runs, prices marked data-sale show the sale price, and a small pill offers it
// on every page but Pricing, Contact, Join the team, and the quote. Closing the pill keeps it closed on this device. It all stops by itself.
(() => {
  "use strict";
  const ENDS = Date.parse("2027-01-31T05:00:00Z"); // the end of January 30 in Kentucky
  if (Date.now() >= ENDS) return;
  document.documentElement.classList.add("offer-on");
  document.querySelectorAll(".p-plan-price[data-sale]").forEach((p) => {
    const price = p.querySelector("strong");
    if (!price || p.querySelector(".p-was")) return;
    const was = document.createElement("s");
    was.className = "p-was";
    was.textContent = price.textContent;
    was.setAttribute("aria-label", "was " + price.textContent);
    price.textContent = p.dataset.sale;
    p.prepend(was);
    const row = document.createElement("span");
    row.className = "p-sale-row";
    const tag = document.createElement("b");
    tag.className = "p-sale-tag";
    tag.textContent = "Grand opening, " + p.dataset.off + "% off until January 30";
    row.append(tag);
    p.append(row);
  });

  const page = location.pathname.replace(/\.html$/, "").replace(/\/$/, "");
  if (page === "/pricing" || page === "/contact" || page === "/careers" || page === "/quote") return;
  let closed = false;
  try { closed = localStorage.getItem("tlt:offer-closed") === "2027-01"; } catch {}
  if (closed) return;
  const pill = document.createElement("aside");
  pill.className = "tlt-offer";
  pill.setAttribute("aria-label", "Grand opening offer");
  pill.innerHTML = '<a class="tlt-offer-link" href="/pricing#websites"><b>Grand opening</b>'
    + '<span>20% off Essentials, 30% off Lifetime Support, until January 30</span></a>'
    + '<button class="tlt-offer-close" type="button" aria-label="Close the offer">'
    + '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>';
  pill.querySelector("button").addEventListener("click", () => {
    try { localStorage.setItem("tlt:offer-closed", "2027-01"); } catch {}
    pill.classList.remove("is-in");
    setTimeout(() => pill.remove(), 300);
  });
  document.body.append(pill);
  setTimeout(() => pill.classList.add("is-in"), 1200);
})();
