// The walks' fixed screenshot review set (spec 2026-11-22 §6), for before/after comparison at identical viewpoints.
//
//   node scripts/capture-walk-review.mjs --url http://127.0.0.1:PORT --out DIR [--walks tabernacle,ark]
//        [--devices phone,ipad-p,ipad-l,mac] [--variants clean,hud] [--views s01,T-A]
//
// Runs against the dev server of the gallery surface (`VITE_SURFACE=gallery npx vite --port PORT`), because the walks expose
// their debug handle (`__walk`, `__ark`) there. File names: <device>-<walk>-<view>-<clean|hud|hud8>[-storm].png.
// `clean` hides every piece of chrome (art review); `hud` keeps the real interface at t = 1.5 s after arrival (title card up)
// and `hud8` at t = 8 s (chrome faded). On a build with the shared stage (src/walk/render/stage.ts) the page is put in
// `shot` mode: fixed seed, time frozen at 2.0 s after arrival, exposure settled, so two captures are pixel-identical.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:5391');
const OUT = resolve(arg('--out', 'shots'));
const list = (k, d) => (arg(k) ? arg(k).split(',') : d);
const WALKS = list('--walks', ['tabernacle', 'ark']);
const DEVICES = list('--devices', ['phone', 'ipad-p', 'ipad-l', 'mac']);
const VARIANTS = list('--variants', ['clean', 'hud']);
const ONLY = arg('--views') ? arg('--views').split(',') : null;
mkdirSync(OUT, { recursive: true });

const DEV = {
  phone: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true },
  'ipad-p': { viewport: { width: 1024, height: 1366 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  'ipad-l': { viewport: { width: 1366, height: 1024 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  mac: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
};

import { VIEWS } from './lib/walk-views.mjs';

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const CLEAN_CSS = `*{visibility:hidden!important} #stage{visibility:visible!important} #view-transition{display:none!important}`;
let n = 0;
try {
  for (const walk of WALKS) {
    const W = VIEWS[walk];
    for (const device of DEVICES) {
      const ctx = await browser.newContext({ ...DEV[device] });
      await ctx.addInitScript(() => { try { localStorage.setItem('ydh.locale', 'en'); } catch {} });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${URL0}/${W.page}?shot=1&tier=${device === 'phone' ? 'phone' : device.startsWith('ipad') ? 'tablet' : 'desktop'}`, { waitUntil: 'load', timeout: 180000 });
      await page.waitForFunction((h) => window[h], W.handle, { timeout: 180000 });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate((h) => Promise.all([window[h].ready, window[h].materialsReady, window.__stage?.ready]), W.handle);
      const hasStage = await page.evaluate(() => Boolean(window.__stage));
      const jobs = [];
      for (const s of W.stops) jobs.push({ view: `s${String(s).padStart(2, '0')}`, stop: s - 1 });
      for (const [k, v] of Object.entries(W.free)) jobs.push({ view: k, free: v });
      for (const s of W.storm ?? []) jobs.push({ view: `s${String(s).padStart(2, '0')}`, stop: s - 1, storm: true });
      for (const job of jobs) {
        if (ONLY && !ONLY.includes(job.view)) continue;
        for (const variant of VARIANTS) {
          const times = variant === 'hud' ? [['hud', 1.5], ['hud8', 8]] : [['clean', 2.0]];
          for (const [tag, at] of times) {
            if (tag === 'hud8' && !hasStage) continue;
            await page.evaluate(({ h, job }) => {
              const w = window[h];
              if (job.storm !== undefined && w.setAtmosphere) w.setAtmosphere(job.storm ? 'storm' : 'dawn');
              else if (w.setAtmosphere) w.setAtmosphere('dawn');
              w.inspectStop(job.free?.stop ?? job.stop ?? 0);
              if (job.free?.state && w.setWalkState) w.setWalkState(job.free.state, true);
              else if (job.free && job.free.x !== undefined) {
                const c = w.CUBIT;
                const f = job.free;
                const ground = w.standY ? w.standY(f.x * c, f.z * c) : w.floorY ? w.floorY(f.x * c, f.z * c) : 0;
                w.walker.setPose({ x: f.x * c, z: f.z * c, y: (Number.isFinite(ground) ? ground : 0) + f.y * c,
                  yaw: Math.atan2(-(f.at.x - f.x), -(f.at.z - f.z)), pitch: f.pitch ?? (f.lookUp ? Math.atan2(f.lookUp, Math.hypot(f.at.x - f.x, f.at.z - f.z)) : 0) });
              }
              w.updateHud?.();
            }, { h: W.handle, job });
            await page.evaluate((t) => window.__stage?.shotAt?.(t), at);
            await page.waitForTimeout(hasStage ? 300 : 1500);
            await page.evaluate(() => window.__stage?.settle?.());
            const css = tag === 'clean' ? await page.addStyleTag({ content: CLEAN_CSS }) : null;
            const state = W.states ? await page.evaluate((h) => window[h].walkState ?? null, W.handle) : null;
            const file = `${device}-${walk}-${job.view}${state ? '-' + state : ''}-${tag}${job.storm ? '-storm' : ''}.png`;
            await page.screenshot({ path: join(OUT, file) });
            if (css) await css.evaluate((el) => el.remove());
            n++;
          }
        }
      }
      if (errors.length) console.error(`${walk} ${device}: page errors:\n  ${errors.join('\n  ')}`);
      await ctx.close();
      console.log(`${walk} ${device}: done (${n} shots so far)`);
    }
  }
} finally {
  await browser.close();
}
console.log(`Saved ${n} shots to ${OUT}`);
