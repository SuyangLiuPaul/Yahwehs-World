// Works out the distant hills' numbers for each walk and writes public/walks/far/<walk>.bin.gz for phones and
// <walk>.wide.bin.gz for the finer grid of tablets and desktops (src/walk/render/far-data.ts).
//   node scripts/far-data.mjs http://127.0.0.1:8861 [walk,walk]     (a dev server; run again whenever a walk's far height function or a sun changes)
import { gzipSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [base, only] = process.argv.slice(2);
const WALKS = { tabernacle: [''], temple: [''], palace: [''], ark: ['', 'storm'], nehemiah: ['', 'dedication'], herod: [''], jericho: ['', 'dawn', 'fallen'], sinai: ['', 'cloud', 'late'], ezekiel: [''], crossing: ['', 'night', 'watch', 'morning'], babylon: ['', 'night', 'late'], 'new-jerusalem': [''] };
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-mock-keychain', '--password-store=basic'] });
mkdirSync(new URL('../public/walks/far/', import.meta.url), { recursive: true });
for (const walk of only ? only.split(',') : Object.keys(WALKS)) for (const [tier, end] of [['phone', ''], ['desktop', '.wide']]) {
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } });
  await page.goto(`${base}/${walk}.html?capture=1&stop=0&tier=${tier}`);
  await page.waitForFunction(() => window.__far, null, { timeout: 120000 });
  const got = await page.evaluate(async ([name, variants]) => {
    const { o, workOutBand, packFarData } = window.__far;
    const { resolveLook, sunVector } = await import('/src/walk/render/looks.ts');
    const { BAND_EXTENT } = await import('/src/walk/render/farcards.ts');
    const A = o.angular ?? 720, R = o.radial ?? 48, bands = [...o.bands].sort((a, b) => b[0] - a[0]), suns = {}, lit = {};
    let out = []; const t0 = performance.now();
    for (const v of variants) {
      const look = resolveLook(name, v || null), s = sunVector(look);
      if (look.sun.on === false) s.setScalar(0);
      suns[v] = [s.x, s.y, s.z];
      const got = bands.map(([r0, r1]) => ({ r0, r1: r1 * BAND_EXTENT, ...workOutBand(o, r0, r1 * BAND_EXTENT, s, A, R) }));
      lit[v] = got.map((b) => b.bits); out = got;
    }
    return { ms: Math.round(performance.now() - t0), bytes: Array.from(packFarData(A, R, out, suns, lit)), suns };
  }, [walk, WALKS[walk]]);
  const gz = gzipSync(Buffer.from(got.bytes), { level: 9 });
  writeFileSync(new URL(`../public/walks/far/${walk}${end}.bin.gz`, import.meta.url), gz);
  console.log(walk + end, `${got.ms} ms`, JSON.stringify(got.suns), got.bytes.length, '->', gz.length);
  await page.close();
}
await browser.close();
