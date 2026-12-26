// Exposure meter for the walks' zones (tech roadmap 2026-11-23 §3.5, step 7 of the 1.0 plan).
//
//   node scripts/walk-meter.mjs --url http://127.0.0.1:PORT [--walks temple,palace] [--tier desktop]
//
// For each tour stop and free view (scripts/lib/walk-views.mjs) it renders in shot mode, reads the DISPLAY median luma
// (sRGB 0–255, Rec. 709 weights) of the frame, and compares it with the target range of the stop's zone. It prints the
// zone EV that would put the median in the middle of its range — for a person to review and write into the walk's
// zone table; it never edits a file. Zone EV is clamped to +2.5 by the roadmap: a dark room is never lifted to day.
import { chromium } from 'playwright';
import { VIEWS } from './lib/walk-views.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:5391');
const WALKS = arg('--walks', 'temple,palace').split(',');
const TIER = arg('--tier', 'desktop');
// display median targets per zone (sRGB 0–255)
const TARGET = {
  court: [105, 125], yard: [105, 125], outdoor: [105, 125], default: [105, 125],
  porch: [85, 100], gate: [85, 100], lookout: [85, 110],
  hall: [60, 80], throne: [60, 80],
  hekhal: [50, 65], holy: [50, 65], decks: [45, 60],
  oracle: [18, 30], 'most-holy': [18, 30],
};

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const byZone = {};
try {
  for (const walk of WALKS) {
    const W = VIEWS[walk];
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${URL0}/${W.page}?shot=1&tier=${TIER}`, { timeout: 240000 });
    await page.waitForFunction((h) => window[h] && window.__stage, W.handle, { timeout: 240000 });
    await page.evaluate((h) => Promise.all([window[h].ready, window[h].materialsReady, window.__stage.ready]), W.handle);
    for (const s of W.stops) {
      await page.evaluate(({ h, i }) => { window[h].inspectStop(i); }, { h: W.handle, i: s - 1 });
      await page.evaluate(() => window.__stage.shotAt(2));
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const S = window.__stage.stage; S.render(0);
        const src = S.renderer.domElement, cv = document.createElement('canvas'); cv.width = 128; cv.height = 80;
        const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, 128, 80);
        const px = g.getImageData(0, 0, 128, 80).data, L = [];
        for (let i = 0; i < px.length; i += 4) L.push(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]);
        L.sort((a, b) => a - b);
        const z = S.zone;
        return { zone: z.name, zoneEv: z.ev, median: L[L.length >> 1] };
      });
      const t = TARGET[r.zone] ?? TARGET.default;
      const mid = (t[0] + t[1]) / 2;
      // display ≈ scene^(1/2.2) around the middle: a stop of exposure moves the display median by about 2^(1/2.2)
      const dEv = 2.2 * Math.log2(mid / Math.max(r.median, 1));
      const ok = r.median >= t[0] && r.median <= t[1];
      console.log(`${ok ? 'ok  ' : 'MISS'} ${walk.padEnd(9)} s${String(s).padStart(2, '0')} zone ${r.zone.padEnd(9)} median ${r.median.toFixed(0).padStart(3)} (target ${t[0]}–${t[1]})  zone ev ${r.zoneEv} → ${Math.min(2.5, r.zoneEv + dEv).toFixed(2)}`);
      (byZone[`${walk}/${r.zone}`] ??= []).push(r.zoneEv + dEv);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('\nsuggested zone EV (mean over its stops, clamped to +2.5):');
for (const [k, v] of Object.entries(byZone)) console.log(`  ${k.padEnd(20)} ${Math.min(2.5, v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)}`);
