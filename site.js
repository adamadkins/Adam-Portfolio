// The shared header: the Services menu on a computer, the menu sheet on a phone. Also fills in the year.
(() => {
  "use strict";
  const header = document.getElementById("tlt-header");
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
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
  const setSheet = (open) => {
    if (!menu || !sheet) return;
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    sheet.hidden = !open;
    document.body.classList.toggle("tlt-menu-open", open);
  };
  menu?.addEventListener("click", () => setSheet(sheet.hidden));
  sheet?.addEventListener("click", (e) => { if (e.target.closest("a")) setSheet(false); });
  addEventListener("resize", () => { if (sheet && !sheet.hidden && matchMedia("(min-width: 1081px)").matches) setSheet(false); });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (panel && !panel.hidden) { setServices(false); button.focus(); }
    if (sheet && !sheet.hidden) { setSheet(false); menu.focus(); }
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
