// App Store captures. They shoot dist-shell/ (npm run app:dist), the build the apps carry: the website build
// used to drop the walks' Cycles bakes; since 2026-12-26 it carries them too.
//
// The set and its order follow Fable's review (api-workers/fable-storeshots-REVIEW.md §1) as ruled by the owner on
// 2026-11-25: a walk first, then the picture with its passage, Home, the tabernacle, the gallery, the ark, the parallel
// editions, the palace. Walk shots use the walks' capture mode (src/walk/capture.ts: ?capture=1&stop=N), so they are
// full-bleed renders with no panel, hint or title. `views` gives each device its stop and, where the stop's own camera
// does not suit that aspect, a capture-only camera (`cam` = x,z,y,atX,atZ,atY in cubits, empty keeps the stop's; `fov`
// in degrees). That is a parameter of this script, never a change to the tour.
//
//   node scripts/store-shots.mjs [--devices iphone,ipad,mac] [--langs en,…] [--scenes temple,…] [--out dir]
//                                [--view 'stop=6;cam=…;fov=…|stop=0']   (try cameras on the selected walk shots: one file each, -v1, -v2…)
const SCENES = [
  { name: 'temple', walk: '/temple.html', views: {
    // stop 7 "The south side — five lampstands of gold", from the east end of the row, closer and lower than the stop, so
    // the lampstands fill the top two-thirds. Looking west-south-west keeps the golden altar's smoke out of frame.
    iphone: { stop: 6, cam: '8,-5,1.0,-2,-7.2,2.0', fov: 55 },
    // stop 1 "The whole house on Mount Moriah", closer than the stop (from 170,112 at 62 cubits up): the house, the porch
    // pillars, the altar and the sea fill the frame instead of sitting small in the desert
    ipad: { stop: 0, cam: '95,40,28,0,0,10' }, mac: { stop: 0, cam: '95,40,28,0,0,10' },
  } },
  { name: 'picture', url: '/scenes.html#p=genesis-15-1', wait: '.yr-passage .yr-v' },
  { name: 'home', url: '/', wait: '#hm-title:not(:has(.gx-sk))', clean: true, reach: { iphone: 320 } },
  { name: 'tabernacle', walk: '/tabernacle.html', views: {
    // stop 1 "The whole court — a hundred cubits by fifty", but from inside the court, west of the altar (x 28): the tent,
    // its door and the hangings, the massif behind. The altar and its smoke are behind the camera (D2); the priest is
    // whole (D12); on iPhone a narrower lens.
    iphone: { stop: 0, cam: '26,-20,8,-15,0,0.5', fov: 48 },
    ipad: { stop: 0, cam: '20,-18,7,-15,0,4' }, mac: { stop: 0, cam: '20,-18,7,-15,0,4' },
  } },
  // Every thumbnail in frame was looked at full size for light beams / "presence" rays from the sky (D1). iPhone shows the
  // first six of 2 Samuel (all clean; 7:1, 22:1 and 24:1 further down are not). iPad and Mac show more than six, so they
  // take Esther, whose twelve have none. Genesis, Exodus (13:17, the pillar of fire) and 1 Samuel (3:1, 7:1, 8:1, 12:1) do.
  { name: 'gallery', url: { iphone: '/scenes.html#b=10', ipad: '/scenes.html#b=17', mac: '/scenes.html#b=17' }, wait: '.sc-card', clean: true },
  { name: 'ark', walk: '/ark.html', views: {
    // stop 5 "The lower deck — three hundred cubits of colonnaded nave": the exterior (stop 1, and closer three-quarter
    // tries) reads as a long grey wall against the sun; the deck has depth and warm timber
    iphone: { stop: 4 }, ipad: { stop: 4 }, mac: { stop: 4 },
  } },
  // the two-edition text fills the frame: scrolled so the picture is gone (D4). English pairs two English editions (D18).
  { name: 'parallel', url: '/scenes.html#p=genesis-15-1', wait: '.yr-passage .yr-v', parallel: true, scrollTo: '.yr-passage', clean: true },
  { name: 'palace', walk: '/palace.html', views: {
    // stop 11 "Solomon's throne", centred on the axis from the foot of the steps (the stop stands on the steps, 9 cubits
    // from the throne); on iPhone higher and looking down, so the six steps and the lions fill the frame below the throne
    iphone: { stop: 10, cam: '0,20,7,0,34,3.5' },
    ipad: { stop: 10, cam: '0,18,4.5,0,37,7' }, mac: { stop: 10, cam: '0,18,4.5,0,37,7' },
  } },
];
// The second edition of the parallel shot, per language (the first is the language's default edition).
const PARALLEL = { en: ['bsb-yhwh', 'web-yhwh'], 'zh-Hans': ['cuvs-yhwh', 'bsb-yhwh'], 'zh-Hant': ['cuvs-yhwh-tr', 'bsb-yhwh'], ru: ['rst-yhwh', 'bsb-yhwh'] };
// Things a store shot must never be cut through: cards, rows, headings, a verse, a picture.
const ATOMS = 'a, span, b, small, [class*="head"], [class*="seg"], .sc-card, .hm-card, [class*="card"], [class*="row"], h1, h2, h3, .yr-v, .yr-hd, .yr-pv, figure, img, p, li, button, .gx-mono';

import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDist } from './lib/dist-server.mjs';
import { BROWSER_LOCALES, DEVICES, LANGS, captureUrl, checkPngSize, cleanScroll, parseArgs, select, shotPath } from './lib/store-shots.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = parseArgs(process.argv.slice(2));
const devices = select(args.devices, Object.keys(DEVICES), 'devices');
const langs = select(args.langs, LANGS, 'languages');
const names = select(args.scenes, SCENES.map((s) => s.name), 'scenes');
const outRoot = args.out || 'store-shots';
const viewArgs = args.view ? args.view.split('|').map((v) => { const o = Object.fromEntries(v.split(';').map((kv) => kv.split('='))); return { stop: Number(o.stop), cam: o.cam, fov: o.fov && Number(o.fov) }; }) : null;
const server = args.base ? { base: args.base.replace(/\/$/, ''), close() {} } : await serveDist(join(ROOT, args.dir || 'dist-shell'));
const frames = (page, n) => page.evaluate((n) => new Promise((resolve) => { let i = 0; const tick = () => (++i >= n ? resolve() : requestAnimationFrame(tick)); requestAnimationFrame(tick); }), n);

async function settleImages(page) {
  await page.waitForFunction(() => {
    const visible = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && s.visibility !== 'hidden' && s.display !== 'none'; };
    return [...document.querySelectorAll('img')].filter(visible).every((img) => img.complete && img.naturalWidth > 0) && ![...document.querySelectorAll('.gx-sk')].some(visible);
  }, null, { timeout: 30000 });
  await page.evaluate(async () => {
    const visible = (img) => { const r = img.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && getComputedStyle(img).visibility !== 'hidden'; };
    await Promise.all([...document.images].filter(visible).map((img) => img.decode()));
  });
}

let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  for (const device of devices) for (const lang of langs) {
    const spec = DEVICES[device];
    const context = await browser.newContext({ viewport: spec.viewport, deviceScaleFactor: spec.deviceScaleFactor, hasTouch: device !== 'mac', isMobile: device === 'iphone', colorScheme: 'dark', reducedMotion: 'reduce', locale: BROWSER_LOCALES[lang], serviceWorkers: 'block' });
    try {
      await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
      // about:blank has no storage and would throw here, so the guard.
      await context.addInitScript(([locale, parallel]) => {
        try { localStorage.setItem('ydh.locale', locale); localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: 'dark', parallel })); } catch { /* about:blank */ }
      }, [lang, PARALLEL[lang]]);
      const page = await context.newPage();
      page.on('pageerror', (e) => console.warn(`pageerror ${lang}/${device}: ${e.message}`));
      page.on('requestfailed', (r) => console.warn(`requestfailed ${r.url()} ${r.failure()?.errorText}`));
      for (const [index, scene, variant, forced] of SCENES.flatMap((s, i) => (s.walk && viewArgs ? viewArgs.map((v, k) => [i, s, `-v${k + 1}`, v]) : [[i, s, '', null]]))) {
        if (!names.includes(scene.name)) continue;
        await page.goto('about:blank');
        let note = '';
        if (scene.walk) {
          const view = forced ?? scene.views[device];
          note = JSON.stringify(view);
          await page.goto(server.base + captureUrl(scene.walk, view));
          await page.waitForSelector('#loading.done', { timeout: 120000 });
          // materials=ready is set before the bake is applied; lightmap=ready after it. Check both so a failed bake is loud.
          const flags = await page.evaluate(() => ({ materials: document.body.dataset.materials, lightmap: document.body.dataset.lightmap }));
          // the palace never sets the materials flag, so only an explicit 'fallback' is a failure
          if (flags.materials === 'fallback') throw new Error(`${scene.name}: walk materials ${flags.materials}`);
          if (flags.lightmap !== 'ready') throw new Error(`${scene.name}: walk lightmap ${flags.lightmap}`);
          await page.waitForFunction(() => document.body.dataset.capture === 'settled' && Number(getComputedStyle(document.getElementById('view-transition')).opacity) === 0, null, { timeout: 30000 });
          // the stop's lighting zone cross-fades over a few frames
          await frames(page, 60);
        } else {
          await page.goto(server.base + (typeof scene.url === 'string' ? scene.url : scene.url[device]));
          await page.waitForSelector(scene.wait, { timeout: 30000 });
          if (scene.parallel) {
            await page.click('.yr-passage [data-act="parallelToggle"]');
            await page.waitForSelector('.yr-passage .yr-pv');
          }
        }
        const lang_ = await page.evaluate(() => document.documentElement.lang);
        if (lang_ !== lang) throw new Error(`${scene.name}: html lang is ${lang_}, expected ${lang}`);
        await page.addStyleTag({ content: '#vite-error-overlay, vite-error-overlay, [data-debug-overlay], .debug-overlay, #cookie-banner, .cookie-banner, .gx-toast, .yr-toast, #consent-banner, .consent-banner { display: none !important }' });
        await page.evaluate(() => document.fonts.ready);
        if (scene.clean) {
          await settleImages(page);
          // Scroll to a clean break (D8): neither the line under the top bar nor the line over the tab bar cuts a card,
          // a row or a line of text. scrollTo first brings that element's top under the bar.
          const geo = await page.evaluate(([sel, atomSel]) => {
            const bar = (q) => { const el = document.querySelector(q); if (!el) return 0; const r = el.getBoundingClientRect(), s = getComputedStyle(el); return s.display === 'none' || s.visibility === 'hidden' || r.height === 0 ? null : r; };
            const nav = bar('.sitenav'), tabs = bar('.tabbar');
            const top = nav && nav.top <= 1 ? nav.bottom : 0;
            const bottom = tabs && tabs.bottom >= innerHeight - 1 ? innerHeight - tabs.top : 0;
            const se = document.scrollingElement;
            const target = sel ? document.querySelector(sel) : null;
            let from = target ? Math.max(0, target.getBoundingClientRect().top + scrollY - top - 8) : 0;
            // and past the picture, where it sits beside the passage instead of above it (Mac): the text alone fills the frame
            const plate = sel ? document.querySelector('.gx-plate') : null;
            if (plate) from = Math.max(from, plate.getBoundingClientRect().bottom + scrollY - top + 4);
            // bars and anything else pinned to the viewport do not scroll, so they are not atoms
            const pinned = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
            const els = [...document.querySelectorAll(atomSel)].filter((el) => !pinned(el) && el.getBoundingClientRect().height > 0 && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height < innerHeight * 0.8);
            const span = (el) => { const r = el.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; };
            const pictorial = (el) => el.matches('img, .gx-plate, figure') || !!el.querySelector('img');
            return { top, bottom, from, atoms: els.map(span), topAtoms: els.filter((el) => !pictorial(el)).map(span), max: se.scrollHeight - innerHeight, height: innerHeight };
          }, [scene.scrollTo ?? null, ATOMS]);
          // A clean break within 48 px (Home: 320 px, where the hero picture may slide under the bar) of the natural position (the top of the page, or the passage under the bar) is
          // taken as it is. Otherwise the page stays where it is and every item the bottom line would slice, and all
          // below it, is made invisible (visibility only: the layout does not move), so the shot ends on whole rows over
          // the plain background instead of on half a card (D8). Searching further only scrolled Home's
          // "Today's scene" off the top.
          const y = cleanScroll(geo.atoms, { ...geo, topAtoms: scene.reach?.[device] ? geo.topAtoms : geo.atoms, max: Math.min(geo.max, geo.from + (scene.reach?.[device] ?? 48)), step: 1 });
          const at = y >= 0 && y >= geo.from ? y : geo.from;
          await page.evaluate((y) => window.scrollTo(0, y), at);
          // the mask runs either way: it hides nothing when the bottom line is clean, and catches a layout that moved after measuring
          await page.waitForTimeout(400);
          const masked = await page.evaluate(([atomSel, bottom]) => {
            const line = innerHeight - bottom;
            const pinned = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
            const all = [...document.querySelectorAll(atomSel)].filter((el) => !pinned(el));
            const leaves = all.filter((el) => !all.some((o) => o !== el && el.contains(o)));
            const rect = (el) => el.getBoundingClientRect();
            // a card is one thing: whatever crosses the line (a card, a tile, a row — not a whole section) goes with its card
            const unit = (el) => el.closest('a, li, .sc-card, [class*="card"], [class*="tile"]') ?? el;
            const cut = all.filter((el) => { const r = rect(el); return r.height > 0 && r.height < innerHeight * 0.5 && r.top < line - 0.5 && r.bottom > line + 0.5; }).map(unit);
            if (!cut.length) return 0;
            const y0 = Math.min(...cut.map((el) => rect(el).top));
            // ...and everything that starts at or below the first cut thing
            const hide = new Set([...cut, ...leaves.filter((el) => rect(el).top >= y0 - 1).map(unit)]);
            for (const el of hide) el.style.visibility = 'hidden';
            return hide.size;
          }, [ATOMS, geo.bottom]);
          if (process.env.STORE_DEBUG) console.log(JSON.stringify(geo.top), geo.bottom, await page.evaluate((b) => [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((fy) => [0.25, 0.75].map((fx) => `${fx},${(innerHeight - b) - 6 - fy * 60}: ` + document.elementsFromPoint(innerWidth * fx, innerHeight - b - 6 - fy * 60).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}${getComputedStyle(e).visibility === 'hidden' ? '(h)' : ''}`).join(' < '))).join('\n'), geo.bottom));
          note = `scroll ${Math.round(at)}${masked ? `, ${masked} items under the bottom line hidden` : ''}`;
          await page.waitForTimeout(300);
        }
        if (scene.parallel) {
          // On the wide layout (Mac) the picture has its own column and the passage scrolls in .pc-right, so the picture
          // cannot leave the frame: the text column is scrolled to verse 5 ("count the stars") instead, so the shot is
          // not shot 2 again (D4).
          const inner = await page.evaluate(() => {
            const v = document.querySelectorAll('.yr-passage .yr-pv')[4];
            if (!v) return '';
            let col = v.parentElement;
            while (col && col !== document.body && !(/(auto|scroll)/.test(getComputedStyle(col).overflowY) && col.scrollHeight > col.clientHeight + 2)) col = col.parentElement;
            if (!col || col === document.body || !document.querySelector('.pc-right')?.contains(col) || getComputedStyle(document.querySelector('.pc-right')).position !== 'sticky') return '';
            col.scrollTop += v.getBoundingClientRect().top - col.getBoundingClientRect().top - 12;
            return 'text column at verse 5';
          });
          if (inner) note += ` ${inner}`;
          await page.waitForTimeout(300);
        }
        await settleImages(page);
        await page.waitForTimeout(700);
        if (scene.name === 'gallery') {
          // every thumbnail in frame, for the by-eye check for light beams (D1)
          const ids = await page.evaluate(() => [...document.querySelectorAll('.sc-card')].filter((a) => { const r = a.querySelector('img')?.getBoundingClientRect(); return r && r.bottom > 0 && r.top < innerHeight && getComputedStyle(a).visibility !== 'hidden'; }).map((a) => a.dataset.id));
          note += ` thumbs ${ids.join(' ')}`;
        }
        const file = join(ROOT, shotPath(lang, device, index + 1, scene.name + variant, outRoot));
        await mkdir(dirname(file), { recursive: true });
        await page.screenshot({ path: file, type: 'png' });
        try { checkPngSize(await readFile(file), spec.width, spec.height); } catch (error) { throw new Error(`${file}: ${error.message}`); }
        console.log(`${file}  ${note}`);
      }
    } finally { await context.close(); }
  }
} finally { if (browser) await browser.close(); await server.close(); }
