// B4R3 verification shoot (B4R3-FIX-REPORT section 4). Headless Playwright only.
//   OUT=<dir> GAMES_URL=http://127.0.0.1:8794 node scripts/capture-games-b4r3.mjs <webkit|chromium> <set[,set...]> [nameFilter,...]
// sets: fin (finish), end (stage end), final (final cards), cher, ox, flood, tab, temple, ark, states, dtl (dark/zh-Hant/ru), pills, cut, mason, edges, door, rain, bow, altar, rooms, notes, settings, coll, night
// Output: <OUT>/<browser>-<name>.png ; crops <OUT>/crops/<browser>-<name>--<tag>.png ; log <OUT>/_log-<browser>-<sets>.jsonl
import { chromium, webkit } from 'playwright';
import { mkdirSync, appendFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:8794', out = process.env.OUT;
if (!out) throw new Error('OUT');
mkdirSync(out + '/crops', { recursive: true });
const [bname, sets = 'fin', only = ''] = process.argv.slice(2), SETS = sets.split(',');
const log = `${out}/_log-${bname}-${SETS.join('+')}.jsonl`; writeFileSync(log, ''); const note = o => appendFileSync(log, JSON.stringify(o) + '\n');
const waitLoad = async () => { for (;;) { const l = Number(execFileSync('sysctl', ['-n', 'vm.loadavg'], { encoding: 'utf8' }).trim().replace(/[{}]/g, '').trim().split(/\s+/)[0]); if (l < 8) return; await new Promise(r => setTimeout(r, 30000)); } };
const br = bname === 'chromium' ? await chromium.launch({ channel: 'chrome' }) : await webkit.launch();
let n = 0;
import { existsSync } from 'node:fs';
async function run(name, { size, lang = 'en', theme = 'light', url, steps, reduced = false, wait = 1000, crops, lab = false }) {
  if (existsSync(`${out}/${bname}-${name}.png`) && !process.env.REDO) { n++; return; }   // resume after an interrupted run
  const [w, h] = size.split('x').map(Number); await waitLoad();
  const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 768 || h < 500 ? 2 : 1, hasTouch: true, isMobile: w < 768 || h < 500, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(({ lang, theme }) => { try { localStorage.setItem('ydh.locale', lang); localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme })); } catch {} }, { lang, theme });
  const page = await ctx.newPage();
  page.on('pageerror', e => note({ kind: 'pageerror', name, text: e.message.slice(0, 300) }));
  page.on('console', m => m.type() === 'error' && note({ kind: 'console', name, text: m.text().slice(0, 300) }));
  try {
    await page.goto(base + url); await page.waitForFunction(() => document.body.dataset.gameReady === 'true' || document.body.dataset.ready === '1', null, { timeout: 120000 }); await page.waitForTimeout(wait);
    if (steps) await steps(page);
    await page.screenshot({ path: `${out}/${bname}-${name}.png` }); n++;
    for (const c of crops ? await crops(page) : []) {
      if (c.at) { const q = await page.evaluate(([x, y, z, zoom, turns]) => { const s = (window.__game ?? window).scene ?? window.__game.scene; for (let i = 0; i < Math.abs(turns); i++) s.rotate(Math.sign(turns)); s.rig.zoom = zoom; const k = y * 1.732; s.rig.target.set(x - Math.sin(s.rig.yaw) * k, 0, z - Math.cos(s.rig.yaw) * k); /* B4R4: a point above the ground is brought to the middle (the camera looks 30 degrees down), as the lab close-ups do */ s.userMoved = true; s.requestRender?.(); return new Promise(r => setTimeout(() => r(s.project(x, y, z)), 900)); }, [c.at[0], c.at[1], c.at[2], c.zoom ?? 6, c.turns ?? 0]); c.x = q.x; c.y = q.y; }
      const x = Math.max(0, Math.min(w - c.w, Math.round(c.x - c.w / 2))), y = Math.max(0, Math.min(h - c.h, Math.round(c.y - c.h / 2)));
      await page.screenshot({ path: `${out}/crops/${bname}-${name}--${c.tag}.png`, clip: { x, y, width: c.w, height: c.h } }); n++;
    }
  } catch (e) { note({ kind: 'unreached', name, text: String(e.message).split('\n')[0] }); }
  await ctx.close();
}
const tap = async (p, sel, ms = 500) => { await p.locator(sel).first().click({ timeout: 6000 }); await p.waitForTimeout(ms); };
const cap = (g, q, extra = '') => `/game-${g}.html?game=capture&quest=${q}${extra}`;
const choose = (choice, ms = 900) => async p => { await p.evaluate(c => window.__game.send({ type: 'choose', choice: c }), choice); await p.waitForTimeout(ms); };
const seq = (...fs) => async p => { for (const f of fs) await f(p); };
const turnCam = (k, tx, tz) => async p => { await p.evaluate(([k, tx, tz]) => { const s = window.__game.scene; for (let i = 0; i < k; i++) s.rotate(1); if (tx !== undefined) s.rig.target.set(tx, 0, tz); s.requestRender?.(); }, [k, tx, tz]); await p.waitForTimeout(1200); };
/* B4R4 (REVIEW-B4R3 section 7): after a turn the room is brought back to the middle of the clear part of the screen. The camera's ground target is
   moved until the point (x, y, z) projects onto the centre of the scene's own safe rectangle (two probe moves give the screen step of a cubit). */
const centreOn = (x, y, z) => async p => {
  for (let pass = 0; pass < 2; pass++) await p.evaluate(async ([x, y, z]) => {
    const s = window.__game.scene, t = s.rig.target, wait = () => new Promise(r => setTimeout(r, 250)), at = async (tx, tz) => { t.set(tx, 0, tz); s.userMoved = true; s.requestRender?.(); await wait(); return s.project(x, y, z); };
    const c = s.canvas.getBoundingClientRect(), want = { x: (s.safe.left + c.width - s.safe.right) / 2, y: (s.safe.top + c.height - s.safe.bottom) / 2 };
    const x0 = t.x, z0 = t.z, p0 = await at(x0, z0), px = await at(x0 + 1, z0), pz = await at(x0, z0 + 1);
    const a = px.x - p0.x, b = pz.x - p0.x, cc = px.y - p0.y, d = pz.y - p0.y, det = a * d - b * cc || 1, ex = want.x - p0.x, ey = want.y - p0.y;
    await at(x0 + (ex * d - b * ey) / det, z0 + (a * ey - cc * ex) / det);
  }, [x, y, z]);
  await p.waitForTimeout(600);
};
const cutOn = async p => { await p.locator('[data-k=cut]').first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(700); };
const G = ['ark', 'tabernacle', 'temple'], L4 = ['en', 'zh-Hans', 'zh-Hant', 'ru'], S2 = ['375x812', '1440x900'];
const mid = { ark: 'a1.2', tabernacle: 't2.1', temple: 's2.1' }, SE = { ark: 'a1.3', tabernacle: 't1.2', temple: 's1.2' };
const jobs = [], has = s => SETS.includes(s);
const J = (name, url, o = {}) => jobs.push([name, { url, ...o }]);
const dk = t => t === 'dark' ? '&dark=1' : '';
if (has('fin')) {
  for (const size of ['360x740', '375x667', '375x812', '390x844']) for (const g of G) for (const lang of L4) J(`fin-${g}-finish-${size}-${lang}-light`, cap(g, 'finish'), { size, lang, wait: 1500 });
  for (const g of G) for (const lang of ['ru', 'zh-Hant']) J(`fin-${g}-finish-375x812-${lang}-dark`, cap(g, 'finish', '&dark=1'), { size: '375x812', lang, theme: 'dark', wait: 1500 });
}
if (has('end')) for (const size of ['812x375', '667x375', '844x390']) for (const g of G) for (const lang of L4) J(`end-${g}-stageend-${size}-${lang}-light`, cap(g, SE[g], '&end=1'), { size, lang, wait: 1500 });
if (has('final')) for (const size of ['375x812', '1440x900', '812x375', '667x375', '768x1024']) for (const g of ['tabernacle', 'temple']) for (const lang of L4) for (const theme of ['light', 'dark']) J(`final-${g}-final-card-${size}-${lang}-${theme}`, cap(g, 'x', '&at=final' + dk(theme)), { size, lang, theme, wait: 2000 });
if (has('cher')) for (const size of S2) {
  J(`cher-temple-s3.3-quest-${size}`, cap('temple', 's3.3'), { size });
  J(`cher-temple-s3.3-drafted-${size}`, cap('temple', 's3.3'), { size, steps: choose({ count: 2, set: ['olive'], dims: { height: 10 }, facing: 90 }) });
  J(`cher-temple-s3.3-end-${size}`, cap('temple', 's3.3', '&end=1'), { size });
}
if (has('ox')) for (const size of ['375x812', '768x1024', '1440x900']) {
  const sides = ['n', 'w', 's', 'e'];
  J(`ox-temple-s5.2-open-${size}`, cap('temple', 's5.2'), { size });
  for (let k = 1; k <= 4; k++) J(`ox-temple-s5.2-group${k}-turned-${size}`, cap('temple', 's5.2'), { size, steps: choose({ count: 12, set: sides.slice(0, k) }) });
  J(`ox-temple-s5.2-moment-${size}`, cap('temple', 's5.2', '&moment=oxen&t=.7'), { size });
  J(`ox-temple-s5.2-end-${size}`, cap('temple', 's5.2', '&end=1'), { size });
}
if (has('flood')) for (const size of S2) for (const theme of ['light', 'dark']) for (const t of ['.12', '.43', '.8']) J(`flood-ark-a6.1-t${t}-${size}-${theme}`, cap('ark', 'a6.1', `&moment=flood&t=${t}` + dk(theme)), { size, theme, crops: theme === 'light' && t === '.43' ? async p => { const w = await p.evaluate(() => { const v = window.__game.scene.world; return [v.flood, v.width]; }); return [{ tag: 'hull-waterline', at: [0, w[0], w[1] / 2], zoom: 8, w: 360, h: 260 }]; } : undefined });
if (has('tab')) {
  for (const size of S2) { J(`tab-tabernacle-finish-${size}`, cap('tabernacle', 'finish'), { size, wait: 1500 }); for (const q of ['t4.1', 't4.2', 't4.3', 't4.4', 't4.5']) J(`tab-tabernacle-${q}-cutaway-${size}`, cap('tabernacle', q), { size, steps: cutOn }); }
}
if (has('temple')) for (const size of S2) {
  J(`temple-s6.1-ten-placed-${size}`, cap('temple', 's6.1'), { size, steps: choose({ count: 10 }) });
  J(`temple-s6.2-carried-${size}`, cap('temple', 's6.2'), { size, steps: async p => { await p.evaluate(() => { const g = window.__game, r = g.scene.game.zones.wings.rect; g.send({ type: 'choose', choice: { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, rot: 0 } }); }); await p.waitForTimeout(900); } });
  J(`temple-s4.3-last-row-${size}`, cap('temple', 's4.3'), { size, steps: choose({ count: 200 }) });
  J(`temple-finish-${size}`, cap('temple', 'finish'), { size, wait: 1500 });
  if (size === '1440x900') J(`temple-s1.2-${size}`, cap('temple', 's1.2'), { size });
}
if (has('ark')) {
  for (const q of ['a4.2', 'a4.3']) for (const t of ['.08', '.5', '.92']) J(`ark-${q}-parade-t${t}-1440x900`, cap('ark', q, `&moment=parade&t=${t}`), { size: '1440x900' });
  J('ark-a6.4-1440x900', cap('ark', 'a6.4', '&moment=bow&t=.999'), { size: '1440x900' });
  for (const size of ['812x375', '667x375']) J(`ark-finish-${size}`, cap('ark', 'finish'), { size, wait: 1500 });
}
if (has('states')) for (const lang of ['en', 'ru']) for (const g of G) J(`states-${g}-show-me-bar-375x812-${lang}`, cap(g, { ark: 'a1.1', tabernacle: 't2.1', temple: 's2.1' }[g]), { size: '375x812', lang, steps: async p => { for (let i = 0; i < 2; i++) { await p.locator('.take').first().click(); await p.waitForTimeout(300); await tap(p, '[data-k=build]', 600); } } });
if (has('dtl')) for (const lang of ['zh-Hant', 'ru']) for (const theme of ['light', 'dark']) for (const g of G) {
  const o = { size: '375x812', lang, theme }, d = dk(theme);
  J(`dtl-${g}-finish-${lang}-${theme}`, cap(g, 'finish', d), { ...o, wait: 1500 });
  if (g !== 'ark') J(`dtl-${g}-final-card-${lang}-${theme}`, cap(g, 'x', '&at=final' + d), { ...o, wait: 2000 });
  J(`dtl-${g}-learn-${lang}-${theme}`, cap(g, mid[g], d), { ...o, steps: p => tap(p, '[data-k=learn]') });
  J(`dtl-${g}-stageend-${lang}-${theme}`, cap(g, SE[g], '&end=1' + d), { ...o, wait: 1500 });
}
if (has('r4')) {
  for (const size of ['768x1024', '820x1180', '1024x768']) for (const g of G) for (const lang of L4) J(`r4-${g}-stageend-${size}-${lang}`, cap(g, SE[g], '&end=1'), { size, lang, wait: 1500 });
  for (const lang of L4) for (const g of G) J(`r4-${g}-learn-${lang}-dark`, cap(g, mid[g], '&dark=1'), { size: '375x812', lang, theme: 'dark', steps: p => tap(p, '[data-k=learn]') });
  for (const size of S2) for (const theme of ['light', 'dark']) {
    const d = dk(theme), o = { size, theme };
    J(`r4-temple-s6.1-quest-${size}-${theme}`, cap('temple', 's6.1', d), o);
    J(`r4-temple-s6.1-five-placed-${size}-${theme}`, cap('temple', 's6.1', d), { ...o, steps: choose({ count: 5 }) });
    J(`r4-temple-s6.1-ten-placed-${size}-${theme}`, cap('temple', 's6.1', d), { ...o, steps: choose({ count: 10 }) });
    J(`r4-temple-s6.2-carried-${size}-${theme}`, cap('temple', 's6.2', d), { ...o, steps: async p => { await p.evaluate(() => { const g = window.__game, r = g.scene.game.zones.wings.rect; g.send({ type: 'choose', choice: { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, rot: 0 } }); }); await p.waitForTimeout(900); } });
    J(`r4-temple-s6.2-moment-${size}-${theme}`, cap('temple', 's6.2', '&moment=procession&t=.6' + d), o);
    J(`r4-temple-s6.2-set-${size}-${theme}`, cap('temple', 's6.3', d), o);
  }
  for (const size of S2) { J(`r4-tabernacle-t4.1-open-${size}`, cap('tabernacle', 't4.1'), { size }); J(`r4-tabernacle-t4.1-two-tapped-${size}`, cap('tabernacle', 't4.1'), { size, steps: choose({ dims: { length: 2.5, height: 1.5 } }) }); J(`r4-temple-s3.4-quest-${size}`, cap('temple', 's3.4'), { size }); }
  for (const t of ['.08', '.5', '.92']) for (const size of ['1100x800', '1440x900']) J(`r4-ark-a4.3-parade-t${t}-${size}`, cap('ark', 'a4.3', `&moment=parade&t=${t}`), { size });
  for (const size of ['1100x800', '1440x900']) J(`r4-ark-a4.2-quest-${size}`, cap('ark', 'a4.2'), { size });
  // the final card from 768 px (card and Next one group) and in landscape (the first line under the rod)
  for (const size of ['1440x900', '768x1024', '812x375']) for (const lang of ['en', 'ru']) J(`r4-temple-final-card-${size}-${lang}`, cap('temple', 'x', '&at=final'), { size, lang, wait: 2000 });
  // gaps of REVIEW-B4R3 section 7: the final card scrolled to its end; the notes with the card scrolled to the note
  const toEnd = async p => { await p.evaluate(() => { const b = document.querySelector('.g-final-scroll'); if (b) b.scrollTop = b.scrollHeight; }); await p.waitForTimeout(500); };
  for (const g of ['tabernacle', 'temple']) { J(`r4-${g}-final-card-568x320-ru-top`, cap(g, 'x', '&at=final'), { size: '568x320', lang: 'ru', wait: 2000 }); J(`r4-${g}-final-card-568x320-ru-end`, cap(g, 'x', '&at=final'), { size: '568x320', lang: 'ru', wait: 2000, steps: toEnd }); }
  const toNote = async p => { await p.evaluate(() => { const n = document.querySelector('.g-card .g-note'); n?.scrollIntoView({ block: 'end' }); }); await p.waitForTimeout(600); };
  for (const lang of L4) { J(`r4-notes-ark-a4.3-note-${lang}`, cap('ark', 'a4.3'), { size: '375x812', lang, steps: toNote }); J(`r4-notes-temple-s6.2-card-note-${lang}`, cap('temple', 's6.2'), { size: '375x812', lang, steps: toNote }); }
  for (const lang of L4) J(`r4-settings-credits-${lang}-375x812`, '/game-ark.html?game=capture&quest=a1.1', { size: '375x812', lang, steps: async p => { await tap(p, '.g-settings'); await p.evaluate(() => document.querySelector('.g-credits')?.scrollIntoView({ block: 'end' })); await p.waitForTimeout(500); } });
}
if (has('pills')) {
  for (const size of S2) {
    const U = cap('temple', 's5.2'); const o = { size };
    J(`pills-temple-s5.2-open-${size}-en`, U, o);
    J(`pills-temple-s5.2-one-turned-${size}-en`, U, { ...o, steps: async p => { await tap(p, '.g-handle--group'); await tap(p, '.g-pad button', 900); } });
    J(`pills-temple-s5.2-all-turned-${size}-en`, U, { ...o, steps: async p => { for (let i = 0; i < 4; i++) await tap(p, '.g-pad button', 700); await p.waitForTimeout(500); } });
  }
  for (const lang of L4) J(`pills-temple-s5.2-open-375x812-${lang}`, cap('temple', 's5.2'), { size: '375x812', lang });
}
if (has('cut')) {
  for (const [g, q, cx, cy, cz] of [['temple', 's3.3', -20, 5, 0], ['temple', 's3.4', 0, 8, 0], ['temple', 's6.1', 10, 4, 0], ['tabernacle', 't4.5', -8, 4, 0]]) {
    for (let k = 0; k < 4; k++) J(`cut-${g}-${q}-turn${k}-1440x900`, cap(g, q), { size: '1440x900', steps: seq(cutOn, turnCam(k), centreOn(cx, cy, cz)) });
    J(`cut-${g}-${q}-375x812`, cap(g, q), { size: '375x812', steps: cutOn });
  }
}
if (has('mason')) for (const size of S2) {
  for (const q of ['s2.1', 's2.3', 's4.1']) J(`mason-temple-${q}-${size}`, cap('temple', q), { size });
  J(`mason-temple-finish-${size}`, cap('temple', 'finish'), { size, wait: 1500, crops: size === '1440x900' ? async () => [{ tag: 'long-wall', at: [0, 22, 11.1], zoom: 8, w: 420, h: 320 }, { tag: 'long-wall-shadow', at: [0, 22, -9.9], zoom: 8, w: 420, h: 320, turns: 1 }, { tag: 'court-paving', at: [10, 0, 28], zoom: 8, w: 420, h: 320, turns: -1 }] : undefined });
}
if (has('edges')) {
  J('edges-temple-s3.3-end-1440x900', cap('temple', 's3.3', '&end=1'), { size: '1440x900', crops: async () => [{ tag: 'cherubim', at: [-20, 5, 0], zoom: 6, w: 420, h: 340 }] });
  J('edges-temple-s4.3-1440x900', cap('temple', 's4.3'), { size: '1440x900', crops: async () => [{ tag: 'capital-shaft', at: [36, 12, 5], zoom: 10, w: 300, h: 300 }] });
  /* B4R4: in the parade a walker's x, z are where it set out, not where it is drawn (the crop showed a rock): the elephants are shot where they wait, in the quest's own state */
  J('edges-ark-a4.2-waiting-1440x900', cap('ark', 'a4.2'), { size: '1440x900', crops: async p => { const f = await p.evaluate(() => { const o = window.__game.scene.world.figs.find(f => f.kind === 'elephant' && f.role === 'graze'); return o ? [o.x, (o.y ?? 0) + 1.5, o.z] : null; }); return f ? [{ tag: 'elephant', at: f, zoom: 8, w: 240, h: 200 }] : []; } });
  for (const g of G) J(`edges-${g}-wide-1440x900`, cap(g, 'finish'), { size: '1440x900', wait: 1500 });
}
if (has('door')) for (const size of S2) { for (const q of ['a3.1', 'a5.1']) J(`door-ark-${q}-${size}`, cap('ark', q), { size }); for (const t of ['.5', '.92']) J(`door-ark-a4.2-parade-t${t}-${size}`, cap('ark', 'a4.2', `&moment=parade&t=${t}`), { size }); }
if (has('rain')) for (const size of S2) for (const theme of ['light', 'dark']) J(`rain-ark-a6.1-t.12-reduced-${size}-${theme}`, cap('ark', 'a6.1', '&moment=flood&t=.12' + dk(theme)), { size, theme, reduced: true });
if (has('bow')) for (const size of ['1440x900', '1024x768', '812x375', '375x667', '375x812', '390x844']) { J(`bow-ark-a6.4-${size}`, cap('ark', 'a6.4', '&moment=bow&t=.999'), { size }); J(`bow-ark-finish-${size}`, cap('ark', 'finish'), { size, wait: 1500 }); }
if (has('altar')) { for (const theme of ['light', 'dark']) J(`altar-temple-top-1440x900-${theme}`, cap('temple', 's6.1', dk(theme)), { size: '1440x900', theme, steps: async p => { await p.evaluate(() => { const s = window.__game.scene; s.rig.zoom = 9; s.rig.target.set(30, 0, 0); s.userMoved = true; s.requestRender?.(); }); await p.waitForTimeout(1000); } }); J('altar-temple-finish-dark-1440x900', cap('temple', 'finish', '&dark=1'), { size: '1440x900', theme: 'dark', wait: 1500 }); }
if (has('rooms')) for (const size of S2) for (const [g, q] of [['tabernacle', 't4.2'], ['tabernacle', 't4.3'], ['tabernacle', 't4.4'], ['tabernacle', 't4.5'], ['temple', 's3.2'], ['temple', 's6.1']]) J(`rooms-${g}-${q}-quest-${size}`, cap(g, q), { size });
if (has('notes')) for (const lang of L4) {
  const o = { size: '375x812', lang };
  J(`notes-ark-a4.3-${lang}`, cap('ark', 'a4.3'), o);
  J(`notes-ark-a3.1-learn-${lang}`, cap('ark', 'a3.1'), { ...o, steps: p => tap(p, '[data-k=learn]') });
  J(`notes-tabernacle-t3.3-learn-${lang}`, cap('tabernacle', 't3.3'), { ...o, steps: p => tap(p, '[data-k=learn]') });
  J(`notes-temple-s6.2-card-${lang}`, cap('temple', 's6.2', '&end=1'), { ...o, wait: 1500 });
}
if (has('settings')) J('settings-zh-Hant-title-375x812', '/game-ark.html?game=capture&quest=a1.1', { size: '375x812', lang: 'zh-Hant', steps: p => tap(p, '.g-settings') });
if (has('coll')) for (const g of G) for (const theme of ['light', 'dark']) {
  const u = cap(g, 'finish', dk(theme)), o = { size: '375x812', theme, wait: 1500 };
  J(`coll-${g}-tap-${theme}`, u, { ...o, steps: async p => { await tap(p, '.g-collection-open', 900); } });
  J(`coll-${g}-keyboard-${theme}`, u, { ...o, steps: async p => { await p.locator('.g-collection-open').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(900); } });
}
if (has('night')) { J('night-tabernacle-finish-1440x900', cap('tabernacle', 'finish', '&dark=1'), { size: '1440x900', theme: 'dark', wait: 1500 }); J('night-temple-s6.1-1440x900', cap('temple', 's6.1', '&dark=1'), { size: '1440x900', theme: 'dark' }); }
if (has('finalscroll')) { J('finalscroll-temple-ru-667x375-end', cap('temple', 'x', '&at=final'), { size: '667x375', lang: 'ru', wait: 2000, steps: async p => { await p.evaluate(() => { const b = document.querySelector('.g-final .body, .g-final-body, [class*=final] [class*=body]'); if (b) b.scrollTop = b.scrollHeight; }); await p.waitForTimeout(500); } }); }
const todo = only ? jobs.filter(([name]) => only.split(',').some(o => name.includes(o))) : jobs;
for (const [name, o] of todo) await run(name, o);
await br.close(); console.log('done', bname, sets, n, 'shots,', todo.length, 'jobs');
