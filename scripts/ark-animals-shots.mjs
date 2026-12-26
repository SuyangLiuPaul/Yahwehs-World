// Every ark stop, at 1440x900 and at 390x844 (?tier=phone), in Chrome and WebKit, with renderer.info and the lightmap flag.
//   node scripts/ark-animals-shots.mjs http://127.0.0.1:5290 handoff/ark-animals/shots [chrome|webkit|both] [stops e.g. 0,4,5]
// Wait for a quiet machine first (load < 10, swap free > 500 MB) — this script does not.
import { chromium, webkit } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const [, , base = 'http://127.0.0.1:5290', dir = 'handoff/ark-animals/shots', which = 'chrome', only] = process.argv;
await mkdir(dir, { recursive: true });
const engines = which === 'both' ? ['chrome', 'webkit'] : [which];
const stops = only ? only.split(',').map(Number) : Array.from({ length: 15 }, (_, i) => i);
const results = [];
for (const engine of engines) {
  const browser = await (engine === 'webkit' ? webkit.launch() : chromium.launch({ channel: 'chrome' }));
  for (const [name, w, h, q] of [['desktop', 1440, 900, ''], ['phone', 390, 844, '&tier=phone']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    for (const i of stops) {
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
      await page.goto(`${base}/ark.html?capture=1&stop=${i}${q}`);
      await page.waitForFunction(() => document.body.dataset.capture === 'settled', null, { timeout: 180000 });
      await page.waitForTimeout(600);
      const file = `${dir}/${engine}-${name}-stop${String(i + 1).padStart(2, '0')}.jpg`;
      await page.screenshot({ path: file, type: "jpeg", quality: 86 });
      const m = await page.evaluate(() => {
        const a = globalThis.__ark; const r = a.renderer.info;
        return { lightmap: document.body.dataset.lightmap, calls: r.render.calls, triangles: r.render.triangles, geometries: r.memory.geometries, textures: r.memory.textures,
          animals: a.counts.animals, kinds: a.counts.kinds };
      });
      results.push({ engine, viewport: name, stop: i + 1, ...m, errors });
      console.log(engine, name, i + 1, JSON.stringify(m), errors.length ? errors : '');
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
}
await writeFile(`${dir}/info-${which}${only ? '-partial' : ''}.json`, JSON.stringify(results, null, 1) + '\n');
