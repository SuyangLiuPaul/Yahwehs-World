// Capture every stop of the given walks in capture mode (src/walk/capture.ts) and record document.body.dataset.lightmap.
//   node scripts/bake-captures.mjs --walks tabernacle,temple --engine webkit|chromium --out handoff/bake/before [--url http://127.0.0.1:5391]
// One page per stop; stops are discovered until the page answers data-capture="bad-stop". Writes <out>/<walk>-<engine>-NN.png
// and <out>/lightmap-<engine>.json ({walk: [state per stop]}). Exits 1 if any stop is not lightmap=ready (unless --allow-none).
import { chromium, webkit } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const walks = arg('--walks', 'tabernacle,temple,ark,palace,nehemiah').split(',');
const engine = arg('--engine', 'webkit');
const out = arg('--out', 'handoff/bake/after');
const url = arg('--url', 'http://127.0.0.1:5391');
const noShots = argv.includes('--no-shots');
mkdirSync(out, { recursive: true });
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const result = {}, details = {}; let bad = 0;
try {
  for (const walk of walks) {
    result[walk] = []; details[walk] = [];
    for (let stop = 0; ; stop++) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(`${url}/${walk}.html?capture=1&stop=${stop}`, { timeout: 240000 });
      await page.waitForFunction(() => ['settled', 'bad-stop'].includes(document.body.dataset.capture), null, { timeout: 300000 });
      const st = await page.evaluate(() => ({ c: document.body.dataset.capture, l: document.body.dataset.lightmap, atlas: document.body.dataset.lightmapName ?? 'none', layout: document.body.dataset.lightmapLayout ?? 'none' }));
      if (st.c === 'bad-stop') { await page.close(); break; }
      result[walk].push(st.l); details[walk].push({ stop, ...st });
      if (st.l !== 'ready') bad++;
      if (!noShots) await page.screenshot({ path: `${out}/${walk}-${engine}-${String(stop + 1).padStart(2, '0')}.png` });
      console.log(`${engine} ${walk} stop ${stop + 1}: lightmap=${st.l} atlas=${st.atlas} layout=${st.layout}${errs.length ? ' errors: ' + errs.join(' | ') : ''}`);
      await page.close();
    }
  }
} finally { await browser.close(); writeFileSync(`${out}/lightmap-${engine}.json`, JSON.stringify(result, null, 1) + '\n'); writeFileSync(`${out}/lightmap-detail-${engine}.json`, JSON.stringify(details, null, 1) + '\n'); }
console.log(bad ? `${bad} stops not ready` : 'all ready');
process.exit(bad && !argv.includes('--allow-none') ? 1 : 0);
