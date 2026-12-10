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
