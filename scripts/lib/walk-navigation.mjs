// First-paint navigation, shared by the generated full and gallery shells. This must run before the walk module:
// a failed bundle or a synchronous WebGL bootstrap must not be required to make the loading screen escapable.
import { readFileSync } from 'node:fs';
import { WALKS } from '../../src/gallery/walks.ts';
import { GAMES } from '../../src/gallery/games.ts';

/** Self-contained browser code: serialized below, and exercised with a DOM harness in the gallery tests. */
export function installWalkNavigation(walks) {
  // iOS gives :active (the pressed state, build-shell.mjs TOUCH) only to a page that listens for touchstart.
  document.addEventListener('touchstart', () => {}, { passive: true });
  const capture = new URLSearchParams(location.search).get('capture') === '1';
  if (capture) return;
  const own = walks.find((w) => w.href === location.pathname);
  const source = location.href;
  const sourceUrl = new URL(source);
  // Custom WKWebView schemes can have an opaque URL.origin. Compare protocol + host, never two "null" origins.
  const sameApp = (url) => url.protocol === sourceUrl.protocol && url.host === sourceUrl.host;
  const key = 'ydh.walk-entry';
  // Which page this walk or game was opened from. Unlike the entry above it is kept, so that leaving
  // can go back to the row of the Explore list it was opened from.
  const rowKey = 'ydh.walk-row';
  // A Cancel pressed on the "opening…" overlay after the navigation began. window.stop() does not reliably cancel a
  // provisional navigation in a WKWebView (the app's custom scheme): the walk page may commit anyway. It reads this and
  // goes straight back, so Cancel holds wherever the navigation had got to.
  const cancelKey = 'ydh.walk-cancelled';
  const text = (en, hans, hant, ru) => ({ en, 'zh-Hans': hans, 'zh-Hant': hant, ru });
  const homeLabel = text('Home', '首页', '首頁', 'Главная');
  const cancelLabel = text('Cancel', '取消', '取消', 'Отмена');
  const openingLabel = text('Opening…', '正在打开…', '正在打開…', 'Открываем…');
  const labels = [];
  const localized = (el, readings, attribute = null) => {
    labels.push([el, readings, attribute]);
    const value = readings[document.documentElement.lang] || readings.en;
    if (attribute) el.setAttribute(attribute, value);
    else el.textContent = value;
    return el;
  };
  const makeLink = (id, readings) => {
    const a = localized(document.createElement('a'), readings);
    a.id = id;
    a.href = '/';
    a.className = 'walk-leave';
    return a;
  };
  const forget = () => { try { sessionStorage.removeItem(key); } catch { /* storage may be disabled */ } };
  if (own) {
    let cancelled = null;
    try { cancelled = JSON.parse(sessionStorage.getItem(cancelKey) || 'null'); sessionStorage.removeItem(cancelKey); } catch { /* none */ }
    const age = Date.now() - (cancelled?.at ?? 0);
    if (cancelled?.to === location.pathname && age >= 0 && age < 60000) {
      forget();
      window.stop();
      let back = '/';
      try { const from = new URL(cancelled.from, source); if (sameApp(from) && !walks.some((w) => w.href === from.pathname)) back = from.href; } catch { /* Home */ }
      location.replace(back);
      return;
    }
  }
  const leave = (back) => {
    window.stop();
    if (document.pointerLockElement) document.exitPointerLock();
    let from = null;
    try {
      const entry = JSON.parse(sessionStorage.getItem(key) || 'null');
      const age = Date.now() - entry?.at;
      if (entry?.to === location.pathname && age >= 0 && age < 120000) from = new URL(entry.from, source);
    } catch { /* direct entry */ }
    if (!from && document.referrer) {
      try { from = new URL(document.referrer); } catch { /* absent/invalid referrer */ }
    }
    forget();
    // A referrer/entry does not prove what is immediately behind us in session history. Go deterministically. Cancel
    // replaces the walk's history entry: a walk the reader cancelled must not reopen from the Back button.
    const go = (url) => (back ? location.replace(url) : location.assign(url));
    let list = null;
    try {
      const row = JSON.parse(sessionStorage.getItem(rowKey) || 'null');
      const url = row?.to === location.pathname ? new URL(row.from, source) : null;
      if (url && sameApp(url) && url.pathname === '/explore.html') {
        sessionStorage.setItem('gx.restore', url.pathname); // Explore restores its scroll position (src/gallery/tabs.ts)
        list = url;
      }
    } catch { /* storage may be disabled */ }
    if (list) go(list.href);
    else if (back && from && sameApp(from) && !walks.some((w) => w.href === from.pathname)) go(from.href);
    else go('/');
  };

  if (own) {
    const gameHome = document.getElementById('game-home');
    document.documentElement.setAttribute('data-walk-navigation', '');
    const home = gameHome || makeLink('walk-home', homeLabel);
    home.addEventListener('click', (e) => { e.preventDefault(); leave(false); });
    // A game page brings its own #game-home link and loading Cancel; walk pages get the labelled nav and button.
    const homeNav = gameHome ? null : localized(document.createElement('nav'), homeLabel, 'aria-label');
    if (homeNav) {
      homeNav.id = 'walk-home-nav';
      homeNav.append(home);
      document.body.prepend(homeNav);
    }
    const loading = document.getElementById('loading');
    if (loading) {
      const cancel = document.getElementById('loading-cancel') || localized(document.createElement('button'), cancelLabel);
      cancel.id = 'loading-cancel';
      if (!cancel.className) cancel.className = 'walk-leave';
      if (cancel.tagName.toLowerCase() === 'button') cancel.type = 'button';
      cancel.addEventListener('click', (e) => { e.preventDefault(); leave(true); });
      if (!cancel.parentNode) loading.append(cancel);
      const loaded = () => { if (loading.classList.contains('done')) forget(); };
      new MutationObserver(loaded).observe(loading, { attributes: true, attributeFilter: ['class'] });
      loaded();
    }
    // Modal dialogs live above z-index and make the rest of the document inert. Keep the SAME Home link in the
    // active dialog's top layer, returning its labelled nav just after the site nav when it closes.
    const keepReachable = () => {
      // only the two dialogs that keep a row for it: on any other it would sit on what the dialog holds
      const dialogs = [...document.querySelectorAll('#measures-panel[open], #assumptions[open]')];
      const dialog = dialogs[dialogs.length - 1];
      // On a game page the sign lives in the game's own top bar (.g-top) and is never re-parented.
      if (!homeNav) return;
      const siteNav = document.querySelector('.sitenav');
      if (dialog) { if (homeNav.parentNode !== dialog) dialog.append(homeNav); }
      else if (siteNav) { if (homeNav.previousElementSibling !== siteNav) siteNav.after(homeNav); }
      else if (homeNav.parentNode !== document.body) document.body.prepend(homeNav);
      // Where a header with a Home link of its own shows, a second Home floating over it is one too many.
      const header = !dialog && [...document.querySelectorAll('.sitenav a[href="/"], .tabbar a[href="/"]')]
        .some((a) => a.getBoundingClientRect().width > 0 && getComputedStyle(a).visibility !== 'hidden');
      if (homeNav.hidden !== header) homeNav.hidden = header;
    };
    // The first-paint script runs before the parser reaches .sitenav; childList observes its arrival too.
    new MutationObserver(keepReachable).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'hidden'] });
    keepReachable();
    window.addEventListener('resize', keepReachable);
    window.addEventListener('load', keepReachable);
    new MutationObserver(keepReachable).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('pagehide', forget);
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || !loading || loading.classList.contains('done') || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      leave(true);
    }, true);
  }

  const OPEN_DELAY = 120;
  let overlay = null, cancel = null, title = null, image = null, status = null;
  let pending = false, started = false, generation = 0, trigger = null, target = null;
  const dismiss = () => {
    generation++;
    pending = false;
    if (started) {
      try { sessionStorage.setItem(cancelKey, JSON.stringify({ to: target, from: source, at: Date.now() })); } catch { /* best effort */ }
      window.stop();
    }
    started = false;
    forget();
    overlay?.close();
    trigger?.focus();
    // Usually the old document's URL never changed. Restore it if a provisional navigation already changed it.
    if (location.href !== source) location.replace(source);
  };
  const createOverlay = () => {
    overlay = document.createElement('dialog');
    overlay.id = 'walk-opening';
    overlay.setAttribute('aria-labelledby', 'walk-opening-title');
    const content = document.createElement('div');
    content.className = 'walk-opening-content';
    image = document.createElement('img');
    image.alt = '';
    image.width = 960; image.height = 540;
    title = document.createElement('h2');
    title.id = 'walk-opening-title';
    status = localized(document.createElement('p'), openingLabel);
    status.setAttribute('role', 'status');
    cancel = localized(document.createElement('button'), cancelLabel);
    cancel.type = 'button';
    cancel.id = 'walk-opening-cancel';
    cancel.addEventListener('click', dismiss);
    overlay.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(); });
    content.append(image, title, status, cancel);
    overlay.append(content);
    document.body.append(overlay);
  };
  // Delegation also covers pc-walk, dynamically drawn menus, reader bridges and future links to the five walks.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    const url = new URL(a.href, source);
    const walk = sameApp(url) && walks.find((w) => w.href === url.pathname);
    if (!walk) return;
    e.preventDefault();
    if (pending) return;
    if (!overlay) createOverlay();
    trigger = a;
    image.src = walk.still;
    title.textContent = walk.title[document.documentElement.lang] || walk.title.en;
    status.textContent = openingLabel[document.documentElement.lang] || openingLabel.en;
    cancel.textContent = cancelLabel[document.documentElement.lang] || cancelLabel.en;
    pending = true;
    overlay.showModal(); // visible synchronously, within this click's frame; native focus trap and Escape
    cancel.focus();
    const ticket = ++generation;
    target = url.pathname;
    try { sessionStorage.removeItem(cancelKey); } catch { /* none */ }
    // Paint the overlay, then hold the navigation a moment (~150 ms in all) so a Cancel pressed straight away never
    // races a navigation at all; only a later Cancel has to undo one (cancelKey above).
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
      if (!pending || ticket !== generation) return;
      try { sessionStorage.setItem(key, JSON.stringify({ to: url.pathname, from: source, at: Date.now() })); } catch { /* referrer fallback */ }
      try { sessionStorage.setItem(rowKey, JSON.stringify({ to: url.pathname, from: location.href })); } catch { /* Home then */ }
      started = true;
      location.assign(url.href);
    }, OPEN_DELAY)));
  });
  window.addEventListener('pageshow', () => {
    // BFCache restores the source DOM exactly as it was when navigation began, including an open entry dialog.
    if (pending || overlay?.open) dismiss();
  });
  new MutationObserver(() => {
    for (const [el, readings, attribute] of labels) {
      const value = readings[document.documentElement.lang] || readings.en;
      if (attribute) el.setAttribute(attribute, value);
      else el.textContent = value;
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}

const hant = JSON.parse(readFileSync(new URL('../../public/data/zh-hant.json', import.meta.url), 'utf8')).chars;
const entries = [...WALKS,...GAMES].map((w) => ({ href: w.href, still: w.still,
  title: { en: w.title.en, 'zh-Hans': w.title.zh, 'zh-Hant': [...w.title.zh].map((c) => hant[c] || c).join(''), ru: w.title.ru } }));
export const WALK_NAVIGATION = `(${installWalkNavigation.toString()})(${JSON.stringify(entries).replace(/</g, '\\u003c')})`;

// Critical CSS in the shared head, available before any module stylesheet. The exit does not inherit HUD idle fading.
export const WALK_NAV_CSS = `
.walk-leave,#walk-opening-cancel{touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
.walk-leave:active,#walk-opening-cancel:active{background:#2a4d72;transform:scale(.97)}
@media (hover:hover) and (pointer:fine){.walk-leave:hover,#walk-opening-cancel:hover{background:#17334e}}
.walk-leave{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:calc(env(safe-area-inset-left,0px) + 8px);z-index:1001;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:44px;min-height:44px;padding:10px 16px;border:1px solid #b8cce0;border-radius:10px;background:#0a1e36;color:#fff;text-decoration:none;font:600 16px/1.3 system-ui;cursor:pointer;pointer-events:auto}
@media not all and (min-width:768px) and (pointer:fine){html[data-walk-navigation] .sitenav .brand{visibility:hidden}}
html[data-walk-navigation]:has(#loading:not(.done)) :is(.sitenav,.tabbar){z-index:55}
#loading-cancel{top:auto;left:auto;position:relative;order:2;z-index:auto}
.walk-leave:focus-visible,#walk-opening-cancel:focus-visible{outline:3px solid #f8d66d;outline-offset:3px}
html[data-capture-loading] .walk-leave,html.walk-capture .walk-leave{display:none!important}
@media (min-width:768px) and (pointer:fine){#walk-home{display:none}}
/* Where Home shows, an open dialog holds it (keepReachable): both dialogs give it a row of its own beside Close, above the title. */
@media not all and (min-width:768px) and (pointer:fine){
html[data-walk-navigation] #measures-panel:has(#walk-home-nav) .mp-head{padding-top:8px}
html[data-walk-navigation] #measures-panel:has(#walk-home-nav) .mp-head-top{position:relative;padding-top:52px}
html[data-walk-navigation] #measures-panel:has(#walk-home-nav) .mp-head-top .dialog-close{position:absolute;top:0;right:0;width:44px;height:44px}
html[data-walk-navigation] #measures-panel:has(#walk-home-nav) .walk-leave{position:absolute;top:calc(env(safe-area-inset-top,0px) + 8px);left:calc(env(safe-area-inset-left,0px) + 16px)}
html[data-walk-navigation] #assumptions[open]:has(#walk-home-nav){display:grid;grid-template-columns:auto 1fr;padding-top:0}
html[data-walk-navigation] #assumptions:has(#walk-home-nav)>*{grid-column:1/-1;min-width:0}
html[data-walk-navigation] #assumptions:has(#walk-home-nav)>form{grid-row:1;position:sticky;top:0;z-index:1;display:flex;justify-content:flex-end;padding:12px 0;background:var(--surface,#102d4d)}
html[data-walk-navigation] #assumptions:has(#walk-home-nav)>#walk-home-nav{grid-row:1;grid-column:1;position:sticky;top:12px;z-index:2;align-self:start;margin-top:12px}
html[data-walk-navigation] #assumptions:has(#walk-home-nav) .walk-leave{position:static;color:#fff}
}
#walk-opening{position:fixed;inset:0;box-sizing:border-box;margin:0;border:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;padding:calc(env(safe-area-inset-top,0px) + 20px) 20px calc(env(safe-area-inset-bottom,0px) + 20px);background:#0a1e36;color:#f1f6ff;text-align:center;overflow-y:auto}
#walk-opening[open]{display:grid;place-items:center}
.walk-opening-content{display:grid;justify-items:center;gap:16px;width:min(100%,520px);margin:auto}
#walk-opening img{display:block;width:100%;height:auto;max-height:40dvh;object-fit:cover;border-radius:12px;aspect-ratio:16/9;background:#17334e}
#walk-opening h2,#walk-opening p{margin:0;font:600 clamp(20px,5vw,28px)/1.4 system-ui;overflow-wrap:anywhere}
#walk-opening p{font-size:18px;color:#c6d8ec}
#walk-opening-cancel{min-width:44px;min-height:44px;padding:10px 24px;border:1px solid #b8cce0;border-radius:10px;background:#17334e;color:#fff;font:600 16px/1.3 system-ui;cursor:pointer}
`;
