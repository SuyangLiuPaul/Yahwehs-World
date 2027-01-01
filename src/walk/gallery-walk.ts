// The gate uses native details for More. Only the header height depends on layout.
const root = document.documentElement;

// ── the top bar's height, for the intro card's place under it ─────────────────────────────────────────────────────────
const nav = document.querySelector<HTMLElement>('.sitenav');
if (nav) {
  const measure = () => { if (nav.offsetHeight) root.style.setProperty('--walk-nav', `${nav.offsetHeight}px`); };
  measure();
  new ResizeObserver(measure).observe(nav);
}
