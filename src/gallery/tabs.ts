// A tab click opts in to restoring a position. Shared links and browser history own their own addresses.
export type Position = { hash: string; y: number; n?: number };
const key = (path: string) => 'gx.tab:' + path;

export function getPosition(path: string): Position | undefined {
  try {
    const p = JSON.parse(sessionStorage.getItem(key(path)) ?? 'null');
    if (p && typeof p.hash === 'string' && /^(#.*)?$/.test(p.hash) && Number.isFinite(p.y)) return p;
  } catch { /* blocked storage */ }
}

export function tabPosition(): Position | undefined {
  try {
    const path = location.pathname;
    const requested = sessionStorage.getItem('gx.restore');
    sessionStorage.removeItem('gx.restore');
    const p = getPosition(path);
    if (requested === path && p?.hash === location.hash) return p;
  } catch { /* direct visit */ }
}

export function mountTabs() {
  const current = document.querySelector<HTMLAnchorElement>('a.tb[aria-current]');
  const bar = document.querySelector<HTMLElement>('.tabbar');
  if (bar && 'ResizeObserver' in window) new ResizeObserver(() => {
    if (bar.offsetHeight) document.documentElement.style.setProperty('--tabbar-h', bar.offsetHeight + 'px');
  }).observe(bar);
  if (current) {
    const save = () => {
      const n = document.getElementById('sc-grid')?.childElementCount;
      try { sessionStorage.setItem(key(current.pathname), JSON.stringify({ hash: location.hash, y: scrollY, n })); } catch { /* optional */ }
    };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  }
  document.addEventListener('click', e => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a.tab, a.tb');
    if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.hasAttribute('aria-current')) {
      e.preventDefault();
      window.scrollTo(0, 0);
      return;
    }
    const saved = getPosition(link.pathname);
    if (saved) {
      try { sessionStorage.setItem('gx.restore', link.pathname); } catch { return; }
      e.preventDefault();
      location.assign(link.pathname + saved.hash);
    }
  });
}
