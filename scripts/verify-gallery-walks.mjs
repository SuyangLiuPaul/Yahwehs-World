// The five 3D walks of the gallery build, in a real browser with WebGL and touch emulation (2026-11-22):
//
//   node scripts/verify-gallery-walks.mjs [--dir dist | --url http://127.0.0.1:PORT] [--shots DIR] [--only tabernacle,ark]
//                                        [--sizes phone,ipad,mac] [--langs en,zh-Hans] [--shots-only]
//
// For each walk at iPhone 440x956 (touch), iPad 1032x1376 (touch) and Mac 1440x900, in English and 简体:
//   the page loads and lifts its loading screen with no page error; the gallery bar is there (Home, Explore, Pictures, Bible and the
//   four-language menu); no link on the page goes to a page this build does not ship; on a phone the intro leaves the 3D
//   view visible; the guided tour starts and moves; every HUD control is at least 44 px and on screen; the measurements
//   panel opens with cards and closes; on touch, a thumb on the left half walks (the plan's dot moves) and a drag on the
//   right half turns; the average frame rate over the first seconds of the tour is logged (headless Chrome on this
//   machine, not a phone: a number to compare, not a claim).
// --shots DIR keeps a screenshot of the intro, a tour stop and the measurements panel for each case.
// --shots-only takes the screenshots and skips the gallery-only checks (used for the "before" set on the full surface).
import { isOpenWalk } from '../src/gallery/walks.ts';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDist } from './lib/dist-server.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const DIR = resolve(ROOT, arg('--dir', 'dist'));
const SHOTS = argv.includes('--shots') ? resolve(arg('--shots')) : null;
const SHOTS_ONLY = argv.includes('--shots-only');
const WALKS = ['tabernacle', 'temple', 'ark', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'new-jerusalem'].filter((w) => argv.includes('--only') || isOpenWalk(w)).filter((w) => !argv.includes('--only') || arg('--only').split(',').includes(w));
const SIZES = { phone: [440, 956, true], ipad: [1032, 1376, true], mac: [1440, 900, false] };
const sizes = Object.entries(SIZES).filter(([k]) => !argv.includes('--sizes') || arg('--sizes').split(',').includes(k));
const LANGS = argv.includes('--langs') ? arg('--langs').split(',') : ['en', 'zh-Hans'];
// --dpr N renders at that device pixel ratio (an iPhone is 3); --cpu N slows the CPU N times while the frame rate is measured
const DPR = Number(arg('--dpr', 1));
const CPU = Number(arg('--cpu', 1));

let bad = 0, ok = 0;
const pass = (m) => { ok++; console.log(`ok   ${m}`); };
const fail = (m) => { bad++; console.error(`FAIL ${m}`); };
const check = (c, good, badMsg) => (c ? pass(good) : fail(badMsg ?? good));

/** Where a link on a walk may go in this build. Everything else (the globe, the figures, the panorama, the three walks that
 *  are not in this release, a /#ref= that names the globe) is a link to a page the reader cannot open. */
const SHIPPED = /^\/(?:$|index\.html|explore\.html|bible\.html|scenes\.html|privacy\.html|camp\.html|game-(?:ark|tabernacle|temple|nehemiah)\.html|(?:tabernacle|temple|ark|palace|nehemiah|herod|jericho|sinai|ezekiel|crossing|babylon|capernaum|bethlehem|egypt|voyage|new-jerusalem)\.html)(?:[#?].*)?$/;

const { base, close } = argv.includes('--url') ? { base: arg('--url'), close: () => {} } : await serveDist(DIR);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const fps = [];
const shot = async (page, name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); } };

/** One finger (or two) moved on the canvas through CDP, the way a thumb arrives: touchstart, a run of touchmoves, touchend. */
async function drag(cdp, from, to, ms = 900, steps = 18) {
  const pt = (p) => ({ x: p[0], y: p[1], id: 1, radiusX: 8, radiusY: 8, force: 1 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt(from)] });
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [pt([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k])] });
    await new Promise((r) => setTimeout(r, ms / steps));
  }
  // hold at the end: a stick walks while it is held
  await new Promise((r) => setTimeout(r, ms));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

for (const [size, [w, h, touch]] of sizes) {
  for (const lang of LANGS) {
    for (const walk of WALKS) {
      const tag = `${size} ${lang} ${walk}`;
      const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, hasTouch: touch, isMobile: size === 'phone', deviceScaleFactor: DPR });
      await ctx.addInitScript((l) => { try { localStorage.setItem('ydh.locale', l); } catch { /* */ } }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|GL_INVALID|WebGL/.test(m.text())) errors.push(m.text()); });
      try {
        await page.goto(`${base}/${walk}.html`);
        await page.waitForFunction(() => document.getElementById('loading')?.classList.contains('done'), null, { timeout: 120000 });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(600);
        await shot(page, `${size}-${lang}-${walk}-1-intro`);

        if (!SHOTS_ONLY) {
          const chrome = await page.evaluate(() => ({
            tabs: [...document.querySelectorAll('.sitenav ol .tab')].map((a) => a.getAttribute('href')).join(','),
            bar: [...document.querySelectorAll('.tabbar .tb')].map((a) => a.getAttribute('href')).join(','),
            langs: document.querySelectorAll('.lang-pop [role="menuitemradio"]').length,
            surface: document.documentElement.dataset.surface, walk: document.documentElement.dataset.walk,
            old: !!document.querySelector('.lang-switch, #walkmenu, #allmenu, #routes-open'),
            links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')),
            lang: document.documentElement.lang,
          }));
          check(chrome.surface === 'gallery' && chrome.walk === walk && chrome.tabs === '/,/explore.html,/scenes.html,/bible.html' && chrome.bar === '/,/explore.html,/scenes.html,/bible.html' && chrome.langs === 4 && !chrome.old,
            `${tag}: the gallery bar (Home, Explore, Pictures, Bible, four readings) and none of the old one`, `${tag}: chrome ${JSON.stringify({ ...chrome, links: undefined })}`);
          const stray = chrome.links.filter((u) => u.startsWith('/') && !SHIPPED.test(u));
          check(!stray.length, `${tag}: every link goes to a page this build ships (${chrome.links.filter((u) => u.startsWith('/')).length} links)`, `${tag}: links to unshipped pages: ${stray.join(' ')}`);
          check(chrome.links.some((u) => u.startsWith('/bible.html#ref=')), `${tag}: the intro links to the passage in the Bible reader`);
          check(chrome.lang === lang, `${tag}: the page is in ${lang}`, `${tag}: <html lang> ${chrome.lang}`);
          const gate = await page.evaluate(() => { const r = document.querySelector('.gate-inner').getBoundingClientRect(); return { top: r.top, h: r.height, vh: innerHeight }; });
          if (size === 'phone') check(gate.h <= gate.vh * 0.62 && gate.top >= gate.vh * 0.3, `${tag}: the intro is a sheet over the lower part of the screen (${Math.round(gate.h)} of ${gate.vh} px), the model shows above it`, `${tag}: intro covers ${Math.round(gate.h)} of ${gate.vh} px from ${Math.round(gate.top)}`);
          else check(gate.h <= gate.vh, `${tag}: the intro card fits the screen (${Math.round(gate.h)} px)`);
          await page.click('.gx-notes summary');
          const actions = await page.evaluate(() => ['#tour', '#enter', '#gate-measures', '.gx-notes summary', '.sitenav .gx-help'].filter((s) => document.querySelector(s)).map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, Math.round(r.height), r.top >= 0 && r.bottom <= innerHeight]; }));
          await page.click('.gx-notes summary');
          check(actions.every(([, hh]) => hh >= 44), `${tag}: the intro's ${actions.length} actions are 44 px or taller`, `${tag}: ${JSON.stringify(actions)}`);
        }

        // ── the guided tour ──
        await page.click('#tour');
        await page.waitForFunction(() => document.body.dataset.guide === 'ready' && document.documentElement.classList.contains('walk-ui') && !document.getElementById('hud').hidden, null, { timeout: 30000 });   // the tour is loaded after the walk
        await page.waitForTimeout(400);
        if (!SHOTS_ONLY) check(!await page.locator('.gx-lesson').isVisible(), `${tag}: guided tour starts without a lesson`);
        const stop0 = await page.locator('#tour-stop').inputValue().catch(() => '');
        // frame rate over the opening of the tour
        const throttle = CPU > 1 ? await ctx.newCDPSession(page) : null;
        if (throttle) await throttle.send('Emulation.setCPUThrottlingRate', { rate: CPU });
        const perf = await page.evaluate(() => new Promise((res) => {
          const t0 = performance.now(); let n = 0;
          const f = (now) => { n++; if (now - t0 < 6000) requestAnimationFrame(f); else res({ fps: n * 1000 / (now - t0) }); };
          requestAnimationFrame(f);
        }));
        if (throttle) { await throttle.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await throttle.detach(); }
        const gl = await page.evaluate(() => { const c = document.getElementById('stage'); const g = c.getContext('webgl2') || c.getContext('webgl'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
        const dpr = await page.evaluate(() => { const c = document.getElementById('stage'); return +(c.width / c.clientWidth).toFixed(2); });
        fps.push({ size, lang, walk, fps: +perf.fps.toFixed(1), devicePixelRatio: DPR, cpuSlowdown: CPU, canvasScale: dpr, gl });
        console.log(`     ${tag}: ${perf.fps.toFixed(1)} fps over the first 6 s of the tour (device ${DPR}x, CPU /${CPU}), canvas at ${dpr}x (${gl})`);
        await shot(page, `${size}-${lang}-${walk}-2-tour`);
        if (!SHOTS_ONLY) {
          const hud = await page.evaluate(() => {
            const vis = (e) => getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
            return [...document.querySelectorAll('#hud button, #hud select')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { id: e.id, w: Math.round(r.width), h: Math.round(r.height), in: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= -0.5 }; });
          });
          const small = hud.filter((c) => c.w < 44 || c.h < 44);
          const out = hud.filter((c) => !c.in);
          check(hud.length >= 5 && !small.length && !out.length, `${tag}: ${hud.length} HUD controls, every one at least 44 px and on screen`, `${tag}: HUD ${JSON.stringify({ small, out })}`);
          const moved = await page.locator('#tour-stop').inputValue().catch(() => '');
          const where = (await page.locator('#where').textContent()) ?? '';   // on a phone the title card stands in for the line at first
          check(stop0 !== '' && where.trim().length > 0, `${tag}: the tour runs (stop ${Number(moved) + 1}, "${where.trim().slice(0, 40)}")`, `${tag}: tour stop "${stop0}" where "${where}"`);
          check(perf.fps > 0, `${tag}: frames are drawn during the tour`);
          if (size === 'phone') {
            const bars = await page.evaluate(() => [...document.querySelectorAll('.sitenav, .tabbar')].every((e) => getComputedStyle(e).display === 'none'));
            check(bars, `${tag}: while walking, the phone gives the whole screen to the walk (the bars come back on Exit)`);
          }
        }

        // the bar rests during the tour; a touch or the mouse brings it back
        if (touch) await page.touchscreen.tap(w / 2, h * 0.3); else await page.mouse.move(w / 2, h * 0.4);
        await page.waitForTimeout(400);
        // ── the measurements panel ──
        if (await page.locator('#measures').count()) {   // Jericho has none: Scripture gives no measurement of the city
        if (await page.locator('#walk-more').isVisible()) await page.click('#walk-more');   // a phone keeps the page's tools under More
        await page.click('#measures');
        await page.waitForSelector('#measures-panel[open]', { timeout: 10000 });
        await page.waitForTimeout(1500);
        await shot(page, `${size}-${lang}-${walk}-3-measures`);
        if (!SHOTS_ONLY) {
          const mp = await page.evaluate(() => { const d = document.getElementById('measures-panel'); const r = d.getBoundingClientRect(); const c = d.querySelector('.dialog-close'); const cr = c?.getBoundingClientRect(); return { cards: d.querySelectorAll('.mp-card').length, fits: r.width <= innerWidth + 1 && r.height <= innerHeight + 1, close: cr ? [Math.round(cr.width), Math.round(cr.height)] : null }; });
          check(mp.cards > 0 && mp.fits && mp.close && mp.close[0] >= 44 && mp.close[1] >= 44, `${tag}: the measurements panel opens with ${mp.cards} cards, fits the screen, and its close button is 44 px`, `${tag}: panel ${JSON.stringify(mp)}`);
        }
        await page.locator('#measures-panel .dialog-close').first().click();
        await page.waitForTimeout(300);
        if (!SHOTS_ONLY) check(!(await page.locator('#measures-panel[open]').count()), `${tag}: the panel closes`);
        }

        // ── walking by touch: the stick on the left, looking on the right ──
        if (touch && !SHOTS_ONLY) {
          await page.click('#walk-exit');
          await page.waitForTimeout(300);
          const barsBack = await page.evaluate(() => getComputedStyle(document.querySelector('.sitenav')).display !== 'none');
          check(barsBack && await page.locator('#gate').isVisible(), `${tag}: Exit brings the intro and the bars back`);
          await page.click('#enter');
          await page.waitForTimeout(500);
          const help = page.locator('.gx-help:visible');
          const lesson = page.locator('.gx-lesson');
          if (!await lesson.isVisible()) await help.click();
          await lesson.locator('button').last().click();
          check(!await lesson.isVisible(), `${tag}: Skip dismisses the lesson`);
          await help.click();
          const before = await lesson.locator('[role=status]').innerText();
          await lesson.locator('button').first().click();
          await page.waitForFunction(text => document.querySelector('.gx-lesson [role=status]').innerText !== text, before);
          check(await lesson.isVisible(), `${tag}: Help replays Look and the turn button advances to Walk`);
          await lesson.locator('button').last().click();
          const cdp = await ctx.newCDPSession(page);
          const dot = () => page.evaluate(() => { const p = document.getElementById('p-you'); return [Number(p.getAttribute('cx')), Number(p.getAttribute('cy'))]; });
          const a = await dot();
          await drag(cdp, [w * 0.22, h * 0.55], [w * 0.22, h * 0.40]);   // left thumb pushes forward
          const b = await dot();
          const moved = Math.hypot(b[0] - a[0], b[1] - a[1]);
          check(moved > 0.2, `${tag}: a thumb on the left half walks (the plan's dot moved ${moved.toFixed(1)})`, `${tag}: the dot did not move (${a} -> ${b})`);
          const runVisible = await page.locator('#walk-run').isVisible();
          check(runVisible, `${tag}: on touch the Run and Jump buttons are shown`);
          const view = () => page.screenshot({ clip: { x: 0, y: h * 0.15, width: w, height: h * 0.3 } }).then((b) => b.toString('base64'));
          const look0 = await view();
          await drag(cdp, [w * 0.75, h * 0.5], [w * 0.45, h * 0.5], 500, 10);  // right thumb turns
          const look1 = await view();
          check(look0 !== look1, `${tag}: a drag on the right half turns the view`);
          await cdp.detach();
        }
        check(!errors.length, `${tag}: no page error`, `${tag}: page errors: ${errors.slice(0, 3).join(' | ')}`);
      } catch (e) {
        fail(`${tag}: ${String(e).split('\n')[0]}`);
        await shot(page, `${size}-${lang}-${walk}-x-failure`).catch(() => {});
      }
      await ctx.close();
    }
  }
}
await browser.close(); close();
if (SHOTS) writeFileSync(join(SHOTS, 'fps.json'), `${JSON.stringify(fps, null, 2)}\n`);
console.log(bad ? `\n${bad} problem(s), ${ok} ok` : `\nall ${ok} checks ok`);
process.exit(bad ? 1 : 0);
