// The few behaviours the gallery's dress for the five walks needs (src/walk/gallery-walk.css). Loaded only on the gallery
// surface, beside the walk's own module, by scripts/lib/vite-gallery-surface.mjs. It never touches the walk itself.
import { onLocale, t } from '../locale.ts';

const root = document.documentElement;

// ── the top bar's height, for the intro card's place under it ─────────────────────────────────────────────────────────
const nav = document.querySelector<HTMLElement>('.sitenav');
if (nav) {
  const measure = () => { if (nav.offsetHeight) root.style.setProperty('--walk-nav', `${nav.offsetHeight}px`); };
  measure();
  new ResizeObserver(measure).observe(nav);
}

// ── a long introduction folds to a few lines on a small screen, with More / Less ─────────────────────────────────────
const lede = document.querySelector<HTMLElement>('#gate .lede');
if (lede) {
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'gw-more';
  more.hidden = true;
  lede.after(more);
  let open = false;
  const label = () => {
    more.textContent = open ? t('Less', '收起', 'Свернуть') : t('More', '展开', 'Ещё');
    more.setAttribute('aria-expanded', String(open));
  };
  const fit = () => {
    // The gate is not laid out while the walk loads: every height is 0 then, and a long lede was judged short and never
    // folded again (temple and ark on a phone: the main button under the fold). The observer below calls again when it is.
    if (open || !lede.offsetParent || !lede.clientWidth) return;
    lede.classList.add('is-folded');
    // only a lede that is actually cut gets the button
    more.hidden = lede.scrollHeight <= lede.clientHeight + 2;
    if (more.hidden) lede.classList.remove('is-folded');
  };
  more.addEventListener('click', () => {
    open = !open;
    lede.classList.toggle('is-folded', !open);
    label();
    if (!open) fit();
  });
  label();
  // the walk's own module writes the lede's language (applyStatic); fold after it, and again when the language or the width changes
  requestAnimationFrame(fit);
  onLocale(() => { label(); requestAnimationFrame(fit); });
  // the box itself, not the window: it also changes when the gate appears and when the webfont lands
  new ResizeObserver(() => requestAnimationFrame(fit)).observe(lede);
}
