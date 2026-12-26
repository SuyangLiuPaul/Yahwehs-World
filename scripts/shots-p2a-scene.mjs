#!/usr/bin/env node
// Scene screenshots from the dev lab (needs `npx vite --port 5199`). Usage: node scripts/shots-p2a-scene.mjs <set> [out]
import { chromium, webkit, devices } from 'playwright';
import { execSync } from 'node:child_process';
import { loadavg } from 'node:os';
import { mkdirSync } from 'node:fs';
const base = process.env.LAB ?? 'http://localhost:5199', out = process.argv[3] ?? 'handoff/games/shots-p2a/scene', set = process.argv[2] ?? 'basic';
mkdirSync(out, { recursive: true });
async function gate() { for (;;) { const load = loadavg()[0], swap = Number(/free = ([\d.]+)M/.exec(execSync('sysctl vm.swapusage').toString())?.[1] ?? 0); if (load < 10 && swap > 500) return; console.log(`gate: load ${load.toFixed(1)} swap free ${swap}M, waiting 60 s`); await new Promise(r => setTimeout(r, 15000)); } }
const SIZES = { phone: { viewport: { width: 390, height: 844 }, dpr: 3, safe: 'sl=0&st=300&sr=0&sb=160' }, land: { viewport: { width: 844, height: 390 }, dpr: 3, safe: 'sl=324&st=56&sr=0&sb=70' }, desk: { viewport: { width: 1440, height: 900 }, dpr: 1, safe: 'sl=430&st=84&sr=0&sb=110' } };
const shots = {
  basic: [['phone', 'a1.2'], ['phone', 'a1.2', 'dark=1'], ['desk', 'a4.2'], ['desk', 'a4.2', 'dark=1'], ['land', 'a1.2'], ['desk', 'finish'], ['phone', 'finish']],
  tt: [['desk', process.env.GAME === 'temple' ? 's2.1' : 't2.2'], ['desk', process.env.GAME === 'temple' ? 's6.3' : 't5.5'], ['desk', 'finish'], ['phone', process.env.GAME === 'temple' ? 's3.2' : 't4.3', 'dark=1']],
  fxs: [['desk', 'a1.2', 'fx=grow&wait=900'], ['desk', 'a6.1', 'fx=rain&draft=0&at=a6.1'], ['desk', 'a6.4', 'fx=lapse&wait=11000&draft=0'], ['desk', 'a4.2', 'zoomfire=1']],
  rot: [['desk', 'a2.2', 'rot=1&cut=1'], ['desk', 'a4.2', 'rot=-1']],
  api: [['desk', 'a1.2', 'api=1']],
  all: ['a1.1', 'a1.2', 'a1.3', 'a2.1', 'a2.2', 'a2.3', 'a3.1', 'a3.2', 'a4.1', 'a4.2', 'a4.3', 'a5.1', 'a5.2', 'a6.1', 'a6.2', 'a6.3', 'a6.4', 'finish'].flatMap(a => [['phone', a], ['desk', a]]),
  moments: [['desk', 'a1.3', 'moment=scale&t=.3'], ['desk', 'a1.3', 'moment=scale&t=1'], ['desk', 'a2.3', 'moment=pitch&t=.4'], ['desk', 'a2.3', 'moment=pitch&t=.8'], ['desk', 'a3.2', 'moment=daylight&t=.6'], ['desk', 'a4.3', 'moment=parade&t=.5'], ['desk', 'a5.2', 'moment=hush&t=.5'], ['desk', 'a6.1', 'moment=flood&t=.5'], ['desk', 'a6.4', 'moment=bow&t=.6']],
}; const list = set.split(',').flatMap(k => shots[k] ?? []);
const only = process.env.ENGINE ?? 'both';
for (const [name, type] of [['chrome', chromium], ['webkit', webkit]]) {
  if (only !== 'both' && only !== name) continue;
  await gate();
  const browser = await (name === 'chrome' ? type.launch({ channel: 'chrome', headless: true }) : type.launch({ headless: true }));
  try {
    for (const [size, at, extra] of list) {
      if (name === 'webkit' && size === 'desk' && !process.env.WK_DESK) continue;
      if (name === 'chrome' && size !== 'desk' && !process.env.CH_PHONE) continue;
      const cfg = SIZES[size], ctx = await browser.newContext({ viewport: cfg.viewport, deviceScaleFactor: cfg.dpr, ...(name === 'webkit' && size !== 'desk' ? { hasTouch: true, isMobile: true } : {}) });
      const page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300)); });
      await page.goto(`${base}/game-lab.html?game=${process.env.GAME ?? 'ark'}&at=${at}&${cfg.safe}&${extra ?? ''}`);
      try { await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); } catch { console.log('timeout', size, at); }
      const file = `${out}/${name}-${size}-${at}${extra ? '-' + extra.replace(/[=&.]/g, '') : ''}.png`;
      if (extra === 'api=1') await page.waitForFunction(() => document.body.dataset.api, null, { timeout: 30000 }).catch(() => {});
      await page.screenshot({ path: file }); if (extra === 'api=1') console.log(await page.evaluate(() => document.body.dataset.api)); console.log(file, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } finally { await browser.close(); }
}
