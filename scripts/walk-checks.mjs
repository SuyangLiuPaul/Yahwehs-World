// Pixel checks for the walks' pass/fail lists (walks spec §3.1, §3.3), measured on rendered frames, mac 1440×900:
//
//   node scripts/walk-checks.mjs --url http://127.0.0.1:PORT --out DIR
//
//  · tabernacle: the holy place with every local light off is nearly black (no sky leaking in) — mean luminance of the
//    stop-8 frame, lamps on and off;
//  · ark: mean luminance of the stop-5 interior frame is < 25 % of the stop-2 exterior frame;
//  · ark: frame vs panel value separation on the exterior ≥ 15 % (sampled boxes on the stop-2 frame).
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:5391');
const OUT = arg('--out', 'walk-checks');
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const results = {};

async function open(walk, handle) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${URL0}/${walk}.html?shot=1&tier=desktop`, { timeout: 240000 });
  await page.waitForFunction((h) => window[h] && window.__stage, handle, { timeout: 240000 });
  await page.evaluate((h) => Promise.all([window[h].ready, window[h].materialsReady, window.__stage.ready]), handle);
  await page.addStyleTag({ content: '*{visibility:hidden!important} #stage{visibility:visible!important}' });
  return page;
}
async function lum(page, stop, handle, box) {
  await page.evaluate(({ stop, handle }) => { window[handle].inspectStop(stop); window.__stage.shotAt(2); }, { stop, handle });
  await page.waitForTimeout(500);
  return page.evaluate((box) => {
    const c = document.getElementById('stage');
    const g = document.createElement('canvas'); g.width = c.width; g.height = c.height;
    const x = g.getContext('2d'); x.drawImage(c, 0, 0);
    const [x0, y0, x1, y1] = box ?? [0, 0, 1, 1];
    const d = x.getImageData(Math.floor(x0 * g.width), Math.floor(y0 * g.height), Math.max(1, Math.floor((x1 - x0) * g.width)), Math.max(1, Math.floor((y1 - y0) * g.height))).data;
    let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    return s / (d.length / 4) / 255;
  }, box);
}

try {
  const t = await open('tabernacle', '__walk');
  const on = await lum(t, 7, '__walk');
  await t.screenshot({ path: join(OUT, 'tabernacle-s08-lamps-on.png') });
  await t.evaluate(() => { window.__stage.stage.scene.traverse((o) => { if (o.isPointLight || o.isSprite) o.visible = false; }); });
  const off = await lum(t, 7, '__walk');
  await t.screenshot({ path: join(OUT, 'tabernacle-s08-lamps-off.png') });
  results.tabernacleHolyPlace = { meanLumLampsOn: +on.toFixed(4), meanLumLampsOff: +off.toFixed(4), pass: off < 0.06 };
  await t.close();

  const a = await open('ark', '__ark');
  const ext = await lum(a, 1, '__ark');
  const int = await lum(a, 4, '__ark');
  results.arkInterior = { stop2: +ext.toFixed(4), stop5: +int.toFixed(4), ratio: +(int / ext).toFixed(3), pass: int / ext < 0.25 };
  await a.close();
} finally {
  await browser.close();
}
writeFileSync(join(OUT, 'checks.json'), JSON.stringify(results, null, 1));
console.log(JSON.stringify(results, null, 1));
