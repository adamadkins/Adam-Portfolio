// What I do: four service cards in a grid. Each card's illustration plays while the card is on screen and rests when
// it isn't (the redesign card's before/after slider loops, so it only runs while it can be seen). With reduced motion
// or without JavaScript the illustrations show finished and still (styles.css).
// Until 2026-12-02 this drove a pinned sideways slide through the four services; Adam wanted section 2 refined.
(() => {
  const panels = [...document.querySelectorAll(".svc-grid .hs-panel")];
  if (!panels.length) return;
  if (!("IntersectionObserver" in window)) { panels.forEach(panel => panel.classList.add("is-in")); return; }
  const watch = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.target.classList.toggle("is-in", entry.isIntersecting));
  }, { threshold: 0.45 });
  panels.forEach(panel => watch.observe(panel));
})();
