// Tap audit: every visible control on Home, Bible, Scenes and the five walks must respond to ONE tap within 500 ms.
//
//   npm run tap-audit                       # builds nothing; audits dist-shell/ (run `npm run app:dist` first)
//   node scripts/tap-audit.mjs --engines webkit --pages home,tabernacle --json /tmp/tap.json
//   node scripts/tap-audit.mjs --stop-noop  # simulate a WKWebView whose window.stop() does not cancel a navigation
//
// Engines: WebKit with devices['iPhone 15'] (touch, isMobile; the same engine as iOS), taps are real touch events
// (touchscreen.tap at the control's centre, the same input page.tap sends after its actionability checks; those checks
// would hide a covered control by waiting, so this script hit-tests itself and reports what covers it). Chrome
// (channel 'chrome') at 1440×900 with a mouse.
//
// A control PASSES when one tap produced its expected effect within 500 ms. If not, it is tapped again (up to 3 times);
// a control that needed a second tap, or never responded, FAILS the run (exit 1). Document navigations after the page
// under test has loaded are answered 204 (the browser stays put) and counted as the effect.
//
// The page served is the shell build with the app's CSP (src-tauri/tauri.conf.json), as the WKWebView sees it.
import { isOpenWalk } from '../src/gallery/walks.ts';
import { webkit, chromium, devices } from 'playwright';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { serveDist } from './lib/dist-server.mjs';
import { isOpenWalk } from '../src/gallery/walks.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? def : process.argv[i + 1]; };
const flag = (name) => process.argv.includes(`--${name}`);
const ENGINES = arg('engines', 'webkit,chrome,webkit-mac').split(',');
const WALK_IDS = ['tabernacle', 'temple', 'ark', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'voyage', 'new-jerusalem'].filter(isOpenWalk);   // a closed walk's address answers with Home
const PAGES = arg('pages', ['home', 'bible', 'scenes', ...WALK_IDS].join(',')).split(',');
// The Mac app's WKWebView (WebKit, mouse, no pointer lock granted): Home and one walk unless --pages says otherwise.
const pagesFor = (engine) => (engine === 'webkit-mac' && !arg('pages', null) ? ['home', 'tabernacle'] : PAGES);
const DIR = arg('dir', `${ROOT}dist-shell`);
const JSON_OUT = arg('json', null);
const STOP_NOOP = flag('stop-noop');
const WINDOW = 500;           // ms a tap has to show its effect in
const ATTEMPTS = 3;
const VERBOSE = flag('verbose');

if (!existsSync(`${DIR}/index.html`)) { console.error(`tap-audit: no build at ${DIR}; run npm run app:dist`); process.exit(2); }

// ── the machine gate: a loaded machine makes every timing in here meaningless ───────────────────────────────────────
async function gate() {
  if (flag('no-gate') || process.platform !== 'darwin') return;
  for (;;) {
    const load = Number(execSync('sysctl -n vm.loadavg').toString().trim().replace(/[{}]/g, '').trim().split(/\s+/)[0]);
    const swap = execSync('sysctl -n vm.swapusage').toString();
    const free = Number(/free = ([\d.]+)M/.exec(swap)?.[1] ?? 1e9);
    if (load < 10 && free > 500) return;
    console.log(`  [gate] load ${load}, swap free ${free} MB: waiting 60 s`);
    await new Promise((r) => setTimeout(r, 60000));
  }
}

// ── the app's CSP, as the Tauri shell sends it ────────────────────────────────────────────────────────────────────────
const csp = Object.entries(JSON.parse(readFileSync(`${ROOT}src-tauri/tauri.conf.json`, 'utf8')).app.security.csp)
  .map(([k, v]) => `${k} ${k === 'script-src' ? `${v} 'unsafe-inline'` : v}`).join('; ');

// ── in-page probes: main-thread gaps (rAF), click delivery, mutations ─────────────────────────────────────────────────
const PROBE = `(() => {
  const P = window.__tap = { gaps: [], maxGap: 0, last: 0, clicks: [], muts: 0, t0: performance.now() };
  const frame = (t) => { if (P.last) { const g = t - P.last; if (g > P.maxGap) P.maxGap = g; if (g > 100) P.gaps.push([Math.round(P.last), Math.round(g)]); } P.last = t; requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  addEventListener('click', (e) => { P.clicks.push({ t: performance.now(), path: e.composedPath().filter((n) => n.nodeType === 1).slice(0, 8) }); }, true);
  const noisy = (n) => { const el = n.nodeType === 1 ? n : n.parentElement; return !el || el.closest('canvas,progress,#loading,#loading-bar,.ld-art,#tour-bar,#plan,#stick,#view-transition,video,.tour-card,.tour-prompt,[data-tap-noisy]'); };
  const start = () => new MutationObserver((list) => { for (const m of list) if (!noisy(m.target)) P.muts++; })
    .observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  if (document.documentElement) start(); else addEventListener('DOMContentLoaded', start);
  ${STOP_NOOP ? 'window.stop = () => {};' : ''}
})();`;

// What a control looks like from outside: enough to see a dialog/menu open, a toggle flip, a hidden flip, a URL change.
const SIG = () => {
  const open = [...document.querySelectorAll('dialog[open],[role=dialog]:not([hidden]),[role=menu]:not([hidden])')]
    .filter((d) => d.getClientRects().length).map((d) => d.id || d.className).join('|');
  const attrs = [...document.querySelectorAll('[aria-expanded],[aria-pressed],[aria-checked],[aria-selected],[aria-current]')]
    .map((e) => `${e.getAttribute('aria-expanded')}${e.getAttribute('aria-pressed')}${e.getAttribute('aria-checked')}${e.getAttribute('aria-selected')}${e.getAttribute('aria-current')}`).join('');
  const hidden = [...document.querySelectorAll('#gate,#hud,#tour-bar,#tour-toggle,dialog,[role=menu],[role=listbox],.sheet,.gx-sheet')]
    .map((e) => `${e.hidden}${e.className}`).join('|');
  const sel = [...document.querySelectorAll('select')].map((s) => s.value).join('|');
  return { url: location.href, open, attrs, hidden, sel, lang: document.documentElement.lang, muts: window.__tap?.muts ?? 0, active: document.activeElement?.id || document.activeElement?.tagName };
};

const results = [];
const perf = [];
const notes = [];
let ctxName = '';
const record = (r) => {
  results.push({ engine: ctxName, ...r });
  const mark = r.status === 'ok' ? '✓' : r.status === 'retry' ? '↻' : r.status === 'skip' ? '·' : '✗';
  if (r.status !== 'ok' || VERBOSE) console.log(`  ${mark} ${r.page.padEnd(10)} ${r.control.slice(0, 60).padEnd(60)} ${r.status}${r.attempts > 1 ? ` (${r.attempts} taps)` : ''}${r.ms != null ? ` ${r.ms} ms` : ''}${r.why ? ` — ${r.why}` : ''}`);
};

class Session {
  constructor(page, touch) {
    this.page = page; this.touch = touch; this.navs = []; this.popups = 0; this.block = false;
    page.on('popup', (p) => { this.popups++; p.close().catch(() => {}); });
    page.context().on('page', (p) => { if (p !== page) { this.popups++; p.close().catch(() => {}); } });
  }
  async install() {
    const isDoc = (url) => { const u = new URL(url); return u.hostname === '127.0.0.1' && (/\.html$/.test(u.pathname) || u.pathname.endsWith('/') || !/\.[a-z0-9]+$/i.test(u.pathname)); };
    await this.page.route(isDoc, async (route) => {
      const req = route.request();
      if (req.isNavigationRequest() && req.frame() === this.page.mainFrame()) {
        if (this.block) { this.navs.push(req.url()); return route.fulfill({ status: 204, body: '' }); }
        this.navs.push(req.url());
      }
      return route.continue().catch(() => {});
    });
  }
  async goto(path, { until = 'load' } = {}) {
    this.block = false;
    await this.page.goto(`${this.base}${path}`, { waitUntil: until, timeout: 60000 });
    this.navs = [];
  }
  async tapPoint(x, y) { if (this.touch) await this.page.touchscreen.tap(x, y); else await this.page.mouse.click(x, y); }
}

/** Where to tap a control, and what (if anything) covers that point. */
async function aim(page, handle) {
  return handle.evaluate((el) => {
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return null;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    const ok = !!hit && (hit === el || el.contains(hit) || (el.labels && [...el.labels].some((l) => l.contains(hit))));
    const name = (n) => n ? `${n.tagName.toLowerCase()}${n.id ? `#${n.id}` : ''}${n.classList.length ? `.${[...n.classList].join('.')}` : ''}` : 'nothing';
    return { x, y, w: r.width, h: r.height, covered: ok ? null : name(hit) };
  });
}

/**
 * Tap a control and wait for its effect. `expect(before, s)` (Node side) returns true once the effect is visible;
 * by default any of: a document navigation, a popup, a dialog/menu/toggle/hidden/url/lang change, or DOM mutations.
 */
async function tapCheck(s, page, label, handle, { expect = null, settle = null, retry = true } = {}) {
  const t0 = Date.now();
  let attempts = 0, why = '', covered = null, box = null;
  for (; attempts < (retry ? ATTEMPTS : 1);) {
    box = await aim(page, handle).catch(() => null);
    if (!box) { record({ page: s.pageName, control: label, status: 'skip', why: 'not rendered' }); return false; }
    covered = box.covered;
    const before = { ...(await page.evaluate(SIG)), navs: s.navs.length, popups: s.popups, clicks: await page.evaluate(() => window.__tap?.clicks.length ?? 0) };
    attempts++;
    const tapStart = Date.now();
    await s.tapPoint(box.x, box.y);
    let ok = false, ms = 0;
    while ((ms = Date.now() - tapStart) <= WINDOW) {
      try {
        if (expect ? await expect(before, s) : await anyEffect(page, s, before)) { ok = true; break; }
      } catch { /* the page may be navigating */ ok = s.navs.length > before.navs; if (ok) break; }
      await new Promise((r) => setTimeout(r, 25));
    }
    if (ok) {
      record({ page: s.pageName, control: label, status: attempts === 1 ? 'ok' : 'retry', attempts, ms: Date.now() - tapStart, size: [Math.round(box.w), Math.round(box.h)], covered });
      if (settle) await settle(s);
      return true;
    }
    why = covered ? `covered by ${covered}` : 'no effect in 500 ms';
    const clicked = await page.evaluate((n) => (window.__tap?.clicks.length ?? 0) > n, before.clicks).catch(() => false);
    if (!clicked) why += ' (no click event reached the page)';
  }
  record({ page: s.pageName, control: label, status: 'fail', attempts, why, ms: Date.now() - t0, size: box && [Math.round(box.w), Math.round(box.h)], covered });
  if (settle) await settle(s).catch(() => {});
  return false;
}

async function anyEffect(page, s, before) {
  if (s.navs.length > before.navs || s.popups > before.popups) return true;
  const now = await page.evaluate(SIG);
  return now.url !== before.url || now.open !== before.open || now.attrs !== before.attrs || now.hidden !== before.hidden
    || now.sel !== before.sel || now.lang !== before.lang || now.muts > before.muts;
}

/** Close whatever a tap opened: Escape, then a reload if a dialog/menu is still up or the URL moved. */
async function restore(s, path) {
  const page = s.page;
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(150);
  const dirty = await page.evaluate((p) => location.pathname + location.search !== p.split('#')[0] || !!document.querySelector('dialog[open]') || !!document.querySelector('[aria-expanded=true]'), path).catch(() => true);
  if (dirty) { await s.goto(path); await page.waitForTimeout(800); }
  s.block = true;
}

// ── gallery pages: every visible control, deduplicated by kind (three of each card kind) ────────────────────────────
const CONTROL = 'a[href],button,select,input:not([type=hidden]),summary,[role=button],[role=tab],[role=menuitemradio],[role=option],[tabindex]:not([tabindex="-1"])';
async function controlsOf(page) {
  return page.evaluate((sel) => {
    const seen = new Map();
    const out = [];
    const vis = (el) => {
      if (el.closest('dialog:not([open]),[hidden],[inert],[aria-hidden=true]')) return false;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    let i = 0;
    for (const el of document.querySelectorAll(sel)) {
      if (!vis(el)) continue;
      if (el.closest('.source-credit,footer')) continue; // credits: external links, audited by hand in the report
      const kind = `${el.tagName}.${[...el.classList].sort().join('.')}<${el.parentElement?.className ?? ''}`;
      const n = seen.get(kind) ?? 0;
      seen.set(kind, n + 1);
      if (n >= 3) continue;
      el.setAttribute('data-tap-id', String(i));
      const text = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('href') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40);
      const state = el.disabled || el.getAttribute('aria-disabled') === 'true' ? 'disabled'
        : ['aria-pressed', 'aria-checked', 'aria-selected'].some((a) => el.getAttribute(a) === 'true') || el.getAttribute('aria-current') === 'page' ? 'current' : null;
      out.push({ id: i++, label: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : ''} "${text}"`, external: el.tagName === 'A' && el.target === '_blank', state });
    }
    return out;
  }, CONTROL);
}

async function auditGallery(s, path) {
  const page = s.page;
  await s.goto(path);
  await page.waitForTimeout(800);
  s.block = true;
  const list = await controlsOf(page);
  for (const c of list) {
    let h = await page.$(`[data-tap-id="${c.id}"]`);
    if (!h) { // the page was reloaded after the previous tap: find the same control again, by its label
      const fresh = await controlsOf(page);
      const again = fresh.find((x) => x.label === c.label);
      h = again ? await page.$(`[data-tap-id="${again.id}"]`) : null;
      if (h) await h.evaluate((el, id) => el.setAttribute('data-tap-id', id), String(c.id));
      if (!h) { record({ page: s.pageName, control: c.label, status: 'skip', why: 'gone after reload' }); continue; }
    }
    // walk links open the "opening…" overlay: their own flow below
    const href = await h.evaluate((el) => el.getAttribute('href') || '');
    if (WALK_IDS.some((w) => href === `/${w}.html`)) { record({ page: s.pageName, control: c.label, status: 'skip', why: 'walk link: see opening flow' }); continue; }
    if (c.state === 'disabled') { record({ page: s.pageName, control: c.label, status: 'skip', why: 'disabled' }); continue; }
    // The option already chosen (a pressed segment, the current tab) has nothing to change: the tap must still reach it.
    // An external link (target=_blank) leaves for the system browser in the app: the tap reaching it is its effect.
    const reached = async (b) => page.evaluate(({ n, id }) => window.__tap.clicks.slice(n).some((c) => c.path.some((el) => el.getAttribute?.('data-tap-id') === id)), { n: b.clicks, id: String(c.id) });
    await tapCheck(s, page, c.state === 'current' ? `${c.label} (already selected: tap must reach it)` : c.label, h, { expect: c.state === 'current' ? reached : c.external ? async (b) => s.popups > b.popups || reached(b) : null, settle: (ss) => restore(ss, path) });
    // A menu or sheet that opened: audit the controls inside it once (language items, search field...)
  }
}

// The language menu and the search sheet, opened, then their insides.
async function auditMenus(s, path) {
  const page = s.page;
  await s.goto(path); s.block = true;
  const lang = await page.$('.lang-btn');
  if (lang && await lang.isVisible()) {
    await tapCheck(s, page, 'language button → menu', lang, { expect: async () => page.evaluate(() => document.querySelector('.lang-btn')?.getAttribute('aria-expanded') === 'true') });
    const item = await page.$('[role=menuitemradio][aria-checked=false]');
    if (item) await tapCheck(s, page, 'language menu item', item, { expect: async (b) => (await page.evaluate(() => document.documentElement.lang)) !== b.lang });
    await page.evaluate(() => { localStorage.removeItem('ydh.locale'); });
    await s.goto(path); s.block = true;
  }
  const search = await page.$('[data-gx-search]');
  if (search && await search.isVisible()) {
    await tapCheck(s, page, 'search button → palette', search, { expect: async () => page.evaluate(() => !!document.querySelector('dialog[open]') || document.activeElement?.tagName === 'INPUT') });
    const input = await page.$('dialog[open] input');
    if (input) await tapCheck(s, page, 'search field', input, { expect: async () => page.evaluate(() => document.activeElement?.tagName === 'INPUT') });
    await restore(s, path);
  }
}

// ── Home: walk card → "opening…" → Cancel stays on Home ─────────────────────────────────────────────────────────────
async function auditOpening(s) {
  const page = s.page;
  for (const [variant, delayDoc, cancelAfter] of [['fast', 0, 120], ['slow nav', 900, 300], ['slow nav, late cancel', 1500, 700]]) {
    try { await openingVariant(s, variant, delayDoc, cancelAfter); }
    catch (e) { record({ page: 'home', control: `opening overlay [${variant}]`, status: 'fail', why: String(e.message).split('\n')[0] }); }
    serverDelay = 0;
  }
}
async function openingVariant(s, variant, delayDoc, cancelAfter) {
  const page = s.page;
  {
    await s.goto('/');
    s.block = false; serverDelay = delayDoc;
    const card = await page.$('a[href="/tabernacle.html"]');
    if (!card) { record({ page: 'home', control: 'walk card', status: 'fail', why: 'no walk card on Home' }); return; }
    const opened = await tapCheck(s, page, `walk card → "opening…" overlay [${variant}]`, card, { retry: false,
      expect: async () => page.evaluate(() => !!document.querySelector('#walk-opening[open]')).catch(() => false) });
    if (!opened) { serverDelay = 0; return; }
    await page.waitForTimeout(cancelAfter);
    const cancel = await page.$('#walk-opening-cancel').catch(() => null);
    const label = `opening overlay Cancel at ${cancelAfter} ms [${variant}${STOP_NOOP ? ', window.stop no-op' : ''}]`;
    if (!cancel) {
      // The walk page had already committed (Chromium does, fast): then ITS Cancel must take the reader back Home.
      serverDelay = 0;
      await page.waitForLoadState('domcontentloaded').catch(() => {});
      const own = await page.waitForSelector('#loading-cancel', { state: 'visible', timeout: 5000 }).catch(() => null);
      if (!own) { record({ page: 'home', control: label, status: 'fail', why: 'overlay gone and no walk Cancel either' }); return; }
      await page.waitForTimeout(300); // the walk's first paint
      await tapCheck(s, page, `${label} → walk had committed: its loading Cancel`, own, { retry: true,
        expect: async () => page.evaluate(() => location.pathname === '/' || location.pathname === '/index.html').catch(() => false) });
      return;
    }
    await tapCheck(s, page, label, cancel, { retry: false,
      expect: async () => page.evaluate(() => !document.querySelector('#walk-opening[open]')).catch(() => false) })
      .catch((e) => record({ page: 'home', control: label, status: 'fail', why: String(e.message).split('\n')[0] }));
    // and it must STAY on Home: no walk page commits afterwards (or, if one did, it sends the reader straight back)
    await page.waitForTimeout(delayDoc + 2500);
    await page.waitForLoadState('load').catch(() => {});
    const where = await page.evaluate(() => location.pathname).catch(() => '?');
    record({ page: 'home', control: `${label}: still on Home 2.5 s later`, status: where === '/' || where === '/index.html' ? 'ok' : 'fail', attempts: 1, why: where === '/' || where === '/index.html' ? '' : `ended on ${where}` });
    serverDelay = 0;
  }
}

// ── a walk ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const visible = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); if (!e || e.closest('[hidden]')) return false; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0; }, sel);

async function leaveControl(page) {
  for (const sel of ['#loading-cancel', '#walk-home', '.sitenav a.tab[href="/"]', '.tabbar a[href="/"]', '.sitenav a.brand']) {
    if (await visible(page, sel)) return sel;
  }
  return null;
}

async function auditWalkLoading(s, id) {
  const page = s.page;
  for (const at of [1000, 3000]) {
    for (const which of ['cancel', 'home']) {
      await s.goto('/'); // so the walk has somewhere to go back to
      s.block = false;
      await page.goto(`${s.base}/${id}.html`, { waitUntil: 'commit' });
      const t0 = Date.now();
      s.navs = [];
      await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
      const stillLoading = await page.evaluate(() => !document.getElementById('loading')?.classList.contains('done')).catch(() => true);
      s.block = true;
      let sel = which === 'cancel' ? '#loading-cancel' : null;
      if (which === 'home') for (const q of ['#walk-home', '.sitenav a.tab[href="/"]', '.tabbar a[href="/"]']) if (await visible(page, q)) { sel = q; break; }
      const label = `${which === 'cancel' ? 'loading Cancel' : 'Home'} during loading at ${at / 1000} s${stillLoading ? '' : ' (already loaded)'}`;
      if (!sel || !(await visible(page, sel))) {
        const alt = await leaveControl(page);
        record({ page: id, control: label, status: alt ? 'skip' : 'fail', why: alt ? `not shown at this size; ${alt} is` : 'no visible way out of the loading screen' });
        continue;
      }
      const h = await page.$(sel);
      await tapCheck(s, page, `${label} [${sel}]`, h, { retry: true,
        expect: async (b) => s.navs.some((u) => { const p = new URL(u).pathname; return p === '/' || p === '/index.html'; }) });
    }
  }
}

async function auditWalk(s, id) {
  const page = s.page;
  await s.goto('/');
  s.block = false;
  const t0 = Date.now();
  await page.goto(`${s.base}/${id}.html`, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.getElementById('loading')?.classList.contains('done') || document.getElementById('loading')?.classList.contains('failed'), null, { timeout: 180000, polling: 250 });
  const loadMs = Date.now() - t0;
  const probe = await page.evaluate(() => ({ maxGap: Math.round(window.__tap.maxGap), gaps: window.__tap.gaps, failed: document.getElementById('loading').classList.contains('failed') }));
  perf.push({ engine: ctxName, walk: id, loadMs, maxGapMs: probe.maxGap, gapsOver100: probe.gaps.length, worst: probe.gaps.sort((a, b) => b[1] - a[1]).slice(0, 5) });
  console.log(`  [${id}] loaded in ${loadMs} ms; longest main-thread gap ${probe.maxGap} ms; ${probe.gaps.length} gaps > 100 ms`);
  if (probe.failed) { record({ page: id, control: 'walk load', status: 'fail', why: 'loading failed' }); return; }
  await page.waitForTimeout(600);
  s.block = true;
  s.pageName = id;
  const tapSel = async (label, sel, expect, opts = {}) => {
    if (!(await visible(page, sel))) { record({ page: id, control: label, status: opts.optional ? 'skip' : 'fail', why: `${sel} not visible` }); return false; }
    return tapCheck(s, page, label, await page.$(sel), { expect, ...opts });
  };
  const dialogOpen = (q) => async () => page.evaluate((x) => !!document.querySelector(`${x}[open]`), q);
  const closeDialog = async (q) => {
    const btn = await page.$(`${q}[open] .dialog-close, ${q}[open] [data-close], ${q}[open] button[aria-label="Close"], ${q}[open] form[method=dialog] button`);
    if (btn && await btn.isVisible()) await tapCheck(s, page, `${q} Close`, btn, { expect: async () => page.evaluate((x) => !document.querySelector(`${x}[open]`), q) });
    else { record({ page: id, control: `${q} Close`, status: 'fail', why: 'no visible close button' }); await page.keyboard.press('Escape'); }
  };
  const gateShown = () => page.evaluate(() => !document.getElementById('gate').classList.contains('hidden') && !document.getElementById('gate').hidden);

  // the intro sheet
  if (await visible(page, '#gate .gw-more')) await tapSel('intro More', '#gate .gw-more', async () => page.evaluate(() => document.querySelector('#gate .gw-more').getAttribute('aria-expanded') === 'true'), { optional: true });
  if (await visible(page, '#gate-measures')) {
    await tapSel('intro "The measurements"', '#gate-measures', dialogOpen('#measures-panel'));
    await closeDialog('#measures-panel');
  } else record({ page: id, control: 'intro "The measurements"', status: 'skip', why: 'not on this page' });
  for (const [label, q] of [['intro Read', '#gate a.gate-back[href^="/bible"]'], ['intro See the scene', '#gate a.gate-back[href^="/scenes"]']]) {
    await tapSel(label, q, async (b) => s.navs.length > b.navs, { optional: true });
  }
  await tapSel('intro "Walk me through"', '#tour', async () => !(await gateShown()) && page.evaluate(() => !document.getElementById('hud').hidden));
  await page.waitForTimeout(400);
  // the tour HUD
  const stopIndex = () => page.evaluate(() => document.getElementById('tour-stop').value);
  await tapSel('HUD › next', '#tour-next', async () => (await stopIndex()) !== '0' && (await stopIndex()) !== '');
  await tapSel('HUD ‹ previous', '#tour-prev', async (b) => (await stopIndex()) === '0');
  const toggleLabel = () => page.evaluate(() => document.getElementById('tour-toggle').getAttribute('aria-label'));
  const wasLabel = await toggleLabel();
  await tapSel('HUD play/pause', '#tour-toggle', async () => (await toggleLabel()) !== wasLabel);
  if (await page.$('#measures')) {
    await tapSel('HUD Measures', '#measures', dialogOpen('#measures-panel'));
    await closeDialog('#measures-panel');
  } else record({ page: id, control: 'HUD Measures', status: 'skip', why: 'not on this page' });   // Jericho: Scripture gives no measurement of the city
  await tapSel('HUD Evidence', '#model-info', dialogOpen('#assumptions'));
  await closeDialog('#assumptions');
  const sound = await page.$('#hud button[id*=sound], #hud .walk-sound, #hud button[aria-label*=ound]');
  if (sound && await sound.isVisible()) await tapCheck(s, page, 'HUD Sound', sound, { expect: anyEffect.bind(null, page, s) });
  else record({ page: id, control: 'HUD Sound', status: 'skip', why: 'no sound button' });
  // the stop picker: a tap must reach the select (the native picker itself is out of reach of automation)
  if (await visible(page, '#tour-stop')) {
    const h = await page.$('#tour-stop');
    const box = await aim(page, h);
    record({ page: id, control: 'HUD stop select (hit test)', status: box?.covered ? 'fail' : 'ok', attempts: 1, why: box?.covered ? `covered by ${box.covered}` : '', size: box && [Math.round(box.w), Math.round(box.h)] });
    const before = await stopIndex();
    await h.selectOption(before === '2' ? '3' : '2');
    await page.waitForTimeout(WINDOW);
    const after = await stopIndex();
    record({ page: id, control: 'HUD stop select → jump', status: after !== before ? 'ok' : 'fail', attempts: 1 });
  } else record({ page: id, control: 'HUD stop select', status: 'fail', why: 'not visible' });
  const home = await leaveControl(page);
  if (home) await tapSel(`HUD Home [${home}]`, home, async (b) => s.navs.length > b.navs);
  await tapSel('HUD Exit', '#walk-exit', async () => gateShown());
  await page.waitForTimeout(300);
  // Walk it myself, and drag to look (no pointer lock in a WKWebView)
  await tapSel('intro "Walk it myself"', '#enter', async () => !(await gateShown()));
  await page.waitForTimeout(500);
  if (await page.evaluate(() => !!document.pointerLockElement)) {
    // Pointer lock granted (desktop Chrome): the mouse belongs to the view and Esc is the way back, as the intro says.
    await page.keyboard.press('Escape');
    await page.waitForTimeout(WINDOW);
    const back = await gateShown();
    record({ page: id, control: '"Walk it myself" with pointer lock: Esc returns to the intro', status: back ? 'ok' : 'fail', attempts: 1 });
    return;
  }
  const canvas = await page.$('canvas#stage');
  if (canvas) {
    const shot = () => page.screenshot({ type: 'jpeg', quality: 40 });
    const a = await shot();
    const vp = page.viewportSize();
    const y = vp.height * 0.45, x0 = vp.width * 0.3, x1 = vp.width * 0.7;
    if (s.touch) {
      // a one-finger swipe on the right of the screen looks around (hud-input.ts); dispatch it as real touches
      // Playwright's touchscreen has only tap: a swipe is synthetic Touch + Pointer events at the canvas
      await page.evaluate(({ x0, x1, y }) => new Promise((done) => {
        const el = document.elementFromPoint(x0, y);
        // WebKit on macOS has no Touch constructor: an Event carrying the touch lists the handlers read
        const send = (type, x) => {
          const t = { identifier: 7, target: el, clientX: x, clientY: y, pageX: x, pageY: y };
          const e = new Event(type, { bubbles: true, cancelable: true });
          for (const [k, v] of Object.entries({ touches: type === 'touchend' ? [] : [t], targetTouches: type === 'touchend' ? [] : [t], changedTouches: [t] })) Object.defineProperty(e, k, { value: v });
          el.dispatchEvent(e);
        };
        const ptr = (type, x) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 7, isPrimary: true, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1 }));
        send('touchstart', x0); ptr('pointerdown', x0);
        let i = 0; const step = () => { i++; const x = x0 + (x1 - x0) * i / 10; send('touchmove', x); ptr('pointermove', x); if (i < 10) requestAnimationFrame(step); else { send('touchend', x); ptr('pointerup', x); setTimeout(done, 300); } };
        requestAnimationFrame(step);
      }), { x0: vp.width * 0.55, x1: vp.width * 0.9, y });
    } else {
      await page.mouse.move(x0, y); await page.mouse.down(); await page.mouse.move(x1, y, { steps: 10 }); await page.mouse.up();
      await page.waitForTimeout(300);
    }
    const b = await shot();
    const changed = !a.equals(b);
    record({ page: id, control: `"Walk it myself": drag to look${s.touch ? ' (touch swipe)' : ' (mouse, no pointer lock)'}`, status: changed ? 'ok' : 'fail', attempts: 1, why: changed ? '' : 'view did not turn' });
  }
  await tapSel('HUD Exit (after walking)', '#walk-exit', async () => gateShown());
}

// ── static: iOS turns the first tap into a hover when a :hover rule applies outside (hover:hover) ───────────────────
async function auditHover(s, path) {
  const page = s.page;
  await s.goto(path);
  const bad = await page.evaluate(() => {
    const out = [];
    const walk = (rules, guarded) => {
      for (const r of rules) {
        if (r instanceof CSSMediaRule) walk(r.cssRules, guarded || /hover:\s*hover/.test(r.conditionText || r.media.mediaText));
        else if (r.cssRules && !(r instanceof CSSStyleRule)) walk(r.cssRules, guarded);
        else if (r instanceof CSSStyleRule && /:hover/.test(r.selectorText) && !guarded) out.push(r.selectorText.slice(0, 90));
        if (r instanceof CSSStyleRule && r.cssRules?.length) walk(r.cssRules, guarded);
      }
    };
    for (const sh of document.styleSheets) { try { walk(sh.cssRules, false); } catch { /* cross-origin */ } }
    return [...new Set(out)];
  });
  record({ page: s.pageName, control: `CSS :hover outside @media (hover:hover) — ${bad.length} rule(s)`, status: bad.length ? 'fail' : 'ok', attempts: 1, why: bad.slice(0, 6).join(' ; ') });
  if (bad.length) notes.push({ engine: ctxName, page: s.pageName, hover: bad });
}

// ── run ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A slow app scheme: walk pages answered late (Session.delayDoc), by the server rather than by request interception,
// which in Chromium changes how a pending navigation behaves.
let serverDelay = 0;
const server = await serveDist(DIR, { headers: { 'content-security-policy': csp }, handler: (req, res, u) => {
  if (!serverDelay || !WALK_IDS.some((w) => u.pathname === `/${w}.html`)) return false;
  const body = readFileSync(`${DIR}/${u.pathname}`);
  setTimeout(() => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp, 'cache-control': 'no-store' }); res.end(body); }, serverDelay);
  return true;
} });
const CONTEXTS = {
  webkit: () => ({ launch: () => webkit.launch(), options: { ...devices['iPhone 15'] }, touch: true }),
  'webkit-mac': () => ({ launch: () => webkit.launch(), options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, touch: false }),
  chrome: () => ({ launch: () => chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-unsafe-swiftshader'] }), options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, touch: false }),
};
for (const engine of ENGINES) {
  await gate();
  ctxName = engine;
  console.log(`\n== ${engine}${engine === 'webkit' ? ' (iPhone 15, touch)' : ' (1440×900, mouse)'} ==`);
  if (engine === 'webkit-mac') console.log('  (WebKit desktop: the Mac app\'s engine; pointer lock is refused there, so Walk it myself must fall back to drag-to-look)');
  const conf = CONTEXTS[engine]();
  const browser = await conf.launch();
  const fresh = async () => {
    const context = await browser.newContext({ ...conf.options, locale: 'en-US', serviceWorkers: 'block' });
    await context.addInitScript(PROBE);
    await context.addInitScript(() => { try { localStorage.setItem('ydh.locale', 'en'); } catch {} });
    const page = await context.newPage();
    page.on('pageerror', (e) => VERBOSE && console.log(`    [pageerror] ${e.message}`));
    const s = new Session(page, conf.touch);
    s.base = server.base;
    await s.install();
    return s;
  };
  for (const name of pagesFor(engine)) {
    const s = await fresh();
    s.pageName = name;
    try {
      if (name === 'home') { await auditHover(s, '/'); await auditMenus(s, '/'); await auditOpening(s); await auditGallery(s, '/'); }
      else if (name === 'bible') { await auditHover(s, '/bible.html'); await auditMenus(s, '/bible.html'); await auditGallery(s, '/bible.html'); }
      else if (name === 'scenes') { await auditHover(s, '/scenes.html'); await auditGallery(s, '/scenes.html'); }
      else if (WALK_IDS.includes(name)) { await auditHover(s, `/${name}.html`); await auditWalkLoading(s, name); await auditWalk(s, name); }
    } catch (e) {
      record({ page: name, control: 'audit run', status: 'fail', why: String(e.message).split('\n')[0] });
    }
    await s.page.context().close();
  }
  await browser.close();
}
server.close();

// ── summary ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const by = (st) => results.filter((r) => r.status === st);
const small = results.filter((r) => r.size && (r.size[0] < 44 || r.size[1] < 44) && r.engine === 'webkit');
console.log('\n== summary ==');
for (const engine of ENGINES) {
  const rs = results.filter((r) => r.engine === engine);
  console.log(`${engine}: ${rs.filter((r) => r.status === 'ok').length} first-tap, ${rs.filter((r) => r.status === 'retry').length} needed retaps, ${rs.filter((r) => r.status === 'fail').length} failed, ${rs.filter((r) => r.status === 'skip').length} skipped`);
}
for (const p of perf) console.log(`  perf ${p.engine} ${p.walk}: load ${p.loadMs} ms, longest gap ${p.maxGapMs} ms, ${p.gapsOver100} gaps > 100 ms`);
if (small.length) console.log(`  ${small.length} tapped controls smaller than 44×44 pt on the phone (see --json)`);
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ when: new Date().toISOString(), stopNoop: STOP_NOOP, results, perf, small, notes }, null, 1));
process.exit(by('retry').length || by('fail').length ? 1 : 0);
