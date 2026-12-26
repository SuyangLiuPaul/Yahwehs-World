// Colour checks by material (tech roadmap 2026-11-23 §9, acceptance of 1.0 steps 4 and 5).
//
//   node scripts/walk-hue.mjs --url http://127.0.0.1:PORT [--tier desktop] [--out docs/evidence/walks/hue.json]
//
// For each check below it renders the view in shot mode, casts a ray through every cell of a 64 × 40 grid, keeps the
// cells whose first hit carries a material whose name matches, and reads the DISPLAY colour of the frame there (HSV of
// the final sRGB pixel). It passes when the median hue of those cells is inside the range (and, where given, the median
// saturation is at most the limit). Cells darker than value 0.08 are skipped: hue there is noise.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { VIEWS } from './lib/walk-views.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:5391');
const TIER = arg('--tier', 'desktop');
const OUT = arg('--out', 'docs/evidence/walks/hue.json');
const ONLY = arg('--only', ''); const CHECKS0 = [
  // step 4: gold reads as gold, not green (§4.2)
  { walk: 'temple', stop: 7, what: 'gold (lampstands, walls)', mat: /gold/i, hue: [36, 54] },
  { walk: 'temple', stop: 11, what: 'gold (oracle)', mat: /gold/i, hue: [36, 54] },
  { walk: 'tabernacle', stop: 11, what: 'gold (holy place)', mat: /gold/i, hue: [36, 54] },
  { walk: 'palace', stop: 11, what: 'gold (throne)', mat: /gold/i, hue: [36, 54] },
  { walk: 'temple', stop: 5, what: 'bronze oxen', mat: /^ox|oxen|bronze/i, hue: [20, 36] },
  // step 5: limestone in shade is warm and quiet (§3.6)
  { walk: 'nehemiah', free: 'N-A', what: 'limestone', mat: /^(?!.*(Ground|terrain|Sky|grass)).*Batched/i, hue: [25, 60], sat: 0.22 },   // masonry is batched, its materials unnamed: every batched static but the ground
  // (s02's masonry is not batched under a name the ray can tell from the ground: N-A carries the check)
  // { walk: 'nehemiah', stop: 2, what: 'limestone', mat: /^(?!.*(Ground|terrain|Sky|grass)).*Batched/i, hue: [25, 60], sat: 0.22 },   // masonry is batched, its materials unnamed: every batched static but the ground
];
const CHECKS = ONLY ? CHECKS0.filter((c) => ONLY.split(',').includes(c.walk)) : CHECKS0;

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const rows = [];
let fails = 0;
try {
  for (const c of CHECKS) {
    const W = VIEWS[c.walk];
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${URL0}/${W.page}?shot=1&tier=${TIER}`, { timeout: 240000 });
    await page.waitForFunction((h) => window[h] && window.__stage, W.handle, { timeout: 240000 });
    await page.evaluate((h) => Promise.all([window[h].ready, window[h].materialsReady, window.__stage.ready]), W.handle);
    const f = c.free ? W.free[c.free] : null;
    await page.evaluate(({ h, stop, f }) => {
      const w = window[h];
      w.inspectStop(stop);
      if (f && f.x !== undefined) {
        const C = w.CUBIT, g = w.floorY ? w.floorY(f.x * C, f.z * C) : 0;
        w.walker.setPose({ x: f.x * C, z: f.z * C, y: (Number.isFinite(g) ? g : 0) + f.y * C,
          yaw: Math.atan2(-(f.at.x - f.x), -(f.at.z - f.z)), pitch: f.pitch ?? (f.lookUp ? Math.atan2(f.lookUp, Math.hypot(f.at.x - f.x, f.at.z - f.z)) : 0) });
      }
    }, { h: W.handle, stop: c.free ? 0 : c.stop - 1, f });
    await page.evaluate(() => window.__stage.shotAt(2));
    await page.waitForTimeout(250);
    await page.evaluate(() => window.__stage.settle());
    await page.waitForTimeout(100);
    const r = await page.evaluate(({ src, flags }) => {
      const S = window.__stage.stage, T = window.__stage.THREE, re = new RegExp(src, flags);
      S.render(0);
      const cv0 = S.renderer.domElement, GW = 64, GH = 40;
      const cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
      const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(cv0, 0, 0, GW, GH);
      const px = g.getImageData(0, 0, GW, GH).data;
      const ray = new T.Raycaster(); ray.camera = S.camera;
      const roots = [...S.statics, ...(S.dynamics ?? [])];
      const hues = [], sats = [];
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        ray.setFromCamera(new T.Vector2((x + 0.5) / GW * 2 - 1, 1 - (y + 0.5) / GH * 2), S.camera);
        const h = ray.intersectObjects(roots, true).find((k) => k.object.visible && k.object.isMesh && !(k.object.material && k.object.material.transparent));
        if (!h) continue;
        const m = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material;
        const name = `${m?.name ?? ''} ${h.object.name ?? ''}`;
        if (!re.test(name)) continue;
        const i = (y * GW + x) * 4, R = px[i] / 255, G = px[i + 1] / 255, B = px[i + 2] / 255;
        const mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
        if (mx < 0.08 || d < 1e-4) continue;
        let hue = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
        hue = (hue * 60 + 360) % 360;
        hues.push(hue); sats.push(d / mx);
      }
      const med = (a) => { const s = a.slice().sort((p, q) => p - q); return s.length ? s[s.length >> 1] : null; };
      return { cells: hues.length, hue: med(hues), sat: med(sats) };
    }, { src: c.mat.source, flags: c.mat.flags });
    const ok = r.cells >= 20 && r.hue >= c.hue[0] && r.hue <= c.hue[1] && (c.sat === undefined || r.sat <= c.sat);
    if (!ok) fails++;
    const view = c.free ?? `s${String(c.stop).padStart(2, '0')}`;
    rows.push({ walk: c.walk, view, what: c.what, ...r, target: { hue: c.hue, sat: c.sat }, ok });
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.walk.padEnd(10)} ${view.padEnd(5)} ${c.what.padEnd(26)} hue ${r.hue?.toFixed(1) ?? '—'}° (${c.hue[0]}–${c.hue[1]})${c.sat !== undefined ? `  sat ${(r.sat * 100).toFixed(0)} % (≤ ${c.sat * 100})` : ''}  ${r.cells} cells`);
    await page.close();
  }
} finally {
  await browser.close();
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString().slice(0, 10), tier: TIER, rows }, null, 1));
console.log(fails ? `\n${fails} colour check(s) failed — ${OUT}` : `\ncolour checks pass — ${OUT}`);
process.exit(fails ? 1 : 0);
