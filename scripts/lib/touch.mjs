// Real fingers for the game checks: Chrome touch events through CDP, never synthetic clicks.
import { mkdirSync, rmdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright';
import { gate } from './browser-gate.mjs';
const LOCK = `${homedir()}/offload-internal/world/.gpu-lock`, wait = ms => new Promise(r => setTimeout(r, ms));
/** One browser job at a time on this machine: take the shared lock, run, give back our own. */
export async function locked(name, job) {
  for (let i = 0; ; i++) { try { mkdirSync(LOCK); break; } catch { if (i % 6 === 0) console.log(`${name}: another browser job holds the lock, waiting`); await wait(10000); } }
  const free = () => { try { rmdirSync(LOCK); } catch {} };
  process.once('SIGINT', () => { free(); process.exit(130); }); process.once('SIGTERM', () => { free(); process.exit(143); });
  try { await gate(name); return await job(); } finally { free(); }
}
export const launch = () => chromium.launch({ channel: 'chrome', args: ['--use-mock-keychain', '--password-store=basic'] });
export async function phone(browser, { width, height, locale = 'zh-Hans', reduced = false, dpr = 2 }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: true, isMobile: width < 1100, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(l => localStorage.setItem('ydh.locale', l), locale);
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const send = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ x: p.x, y: p.y, id, radiusX: 9, radiusY: 9, force: .6 })) });
  const finger = {
    async tap(p) { await send('touchStart', [p]); await wait(50); await send('touchEnd', []); },
    async drag(a, b, { steps = 14, hold = 0, during } = {}) {
      await send('touchStart', [a]); await wait(40);
      for (let i = 1; i <= steps; i++) { const u = i / steps; await send('touchMove', [{ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }]); await wait(16); }
      if (hold) await wait(hold);
      if (during) await during();
      await send('touchEnd', []);
    },
    /** Follow a way of points with the finger down; `hold` ms at the start, then on along it, `ms` for each step. */
    async path(way, { ms = 16, hold = 0, per = 1 } = {}) {
      await send('touchStart', [way[0]]); await wait(40); if (hold) await wait(hold);
      for (let i = 1; i < way.length; i++) for (let k = 1; k <= per; k++) { const u = k / per; await send('touchMove', [{ x: way[i - 1].x + (way[i].x - way[i - 1].x) * u, y: way[i - 1].y + (way[i].y - way[i - 1].y) * u }]); await wait(ms); }
      await send('touchEnd', []);
    },
  };
  /** Middle of an element that a finger can really reach, or an error that says what is in the way. */
  const middle = sel => page.evaluate(s => {
    const list = [...document.querySelectorAll(s)]; if (!list.length) throw Error(`absent: ${s}`);
    const b = list[0]; b.scrollIntoView({ block: 'nearest' });
    const r = (b.querySelector('.g-chip') ?? b).getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, at = document.elementFromPoint(x, y);
    if (!at || !(b === at || b.contains(at))) throw Error(`${s} is covered by ${at?.className ?? 'nothing'}`);
    return { x, y };
  }, sel);
  return { ctx, page, finger, middle, errors, wait, tapOn: async sel => finger.tap(await middle(sel)) };
}
export const ready = page => page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 });
