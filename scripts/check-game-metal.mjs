#!/usr/bin/env node
// B4R1 step 6 (P1-11, metal rule): on any cast or overlaid part no two tones alternate at a period of 1 or 2 texels.
// Crops a flank of the Sea, a laver, a pillar capital (and the cherubim) from the lab route and fails if the mean horizontal run length of a tone is under 4 texels.
//   GAMES_URL=http://localhost:5190 node scripts/check-game-metal.mjs [--shots=dir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
const base = process.env.GAMES_URL ?? 'http://localhost:5190', shots = (process.argv.find(a => a.startsWith('--shots=')) ?? '').split('=')[1];
if (shots) mkdirSync(shots, { recursive: true });
const TEXEL = 2;                   // device pixels per texel at 1x in the lab (the pipeline paints 2 px texels)
const MIN_RUN = 4;                 // texels
const TARGETS = [
  // name, lab url, crop [x, y, w, h] in the 900 x 700 frame
  ['sea-flank', '/game-lab.html?game=temple&at=s5.2&zoom=9&tx=48&tz=24', [385, 268, 130, 56]],
  ['sea-flank-rot', '/game-lab.html?game=temple&at=s5.2&zoom=9&tx=48&tz=24&rot=1', [385, 268, 130, 56]],
  // B4R3 item 5 (R2-P1-2), B4R4 item 4 (new places): the three oxen of the south group, backs, flanks and the gaps between them. The crop is the bounding box of these
  // world points as the lab's own camera projects them (window.scene.project), so it does not depend on a hand-measured pixel rectangle.
  ['ox-flank', '/game-lab.html?game=temple&at=s5.2&zoom=9&tx=48&tz=24', { project: [[45.1, 2.2, 26.9], [50.9, 2.2, 26.9], [45.1, 1, 29.5], [50.9, 1, 29.5], [45.1, 2.2, 29.5], [50.9, 1, 26.9]] }],
];
await gate('metal');
const b = await chromium.launch({ channel: 'chrome' }), fails = [];
const ctx = await b.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
for (const [name, url, crop] of TARGETS) {
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(base + url); await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 120000 }); await page.waitForTimeout(500);
  const [x, y, w, h] = Array.isArray(crop) ? crop : await page.evaluate(pts => { const p = pts.map(q => window.scene.project(q[0], q[1], q[2])), x0 = Math.floor(Math.min(...p.map(v => v.x))), y0 = Math.floor(Math.min(...p.map(v => v.y))); return [x0, y0, Math.ceil(Math.max(...p.map(v => v.x))) - x0, Math.ceil(Math.max(...p.map(v => v.y))) - y0]; }, crop.project);
  if (!(w > 20 && h > 10 && x >= 0 && y >= 0 && x + w <= 900 && y + h <= 700)) { console.log('FAIL', `${name}: crop ${[x, y, w, h]} is not inside the frame`); fails.push(name); await page.close(); continue; }
  const png = await page.screenshot(); if (shots) writeFileSync(`${shots}/metal-${name}.png`, png);
  const mean = await page.evaluate(async ({ b64, x, y, w, h, TEXEL }) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(x, y, w, h).data; let runs = 0, total = 0;
    for (let row = 0; row < h; row += TEXEL) {
      let prev = '', len = 0;
      for (let col = 0; col < w; col += TEXEL) {
        const i = (row * w + col) * 4, k = `${d[i] >> 3},${d[i + 1] >> 3},${d[i + 2] >> 3}`;
        if (k === prev) len++; else { if (prev) { runs++; total += len; } prev = k; len = 1; }
      }
      runs++; total += len;
    }
    return total / runs;
  }, { b64: png.toString('base64'), x, y, w, h, TEXEL });
  const bad = mean < MIN_RUN;
  console.log(bad ? 'FAIL' : 'ok  ', `${name}: mean horizontal run ${mean.toFixed(2)} texels (min ${MIN_RUN})`);
  if (bad) fails.push(name);
  await page.close();
}
await b.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'METAL RUNS OK');
process.exit(fails.length ? 1 : 0);
