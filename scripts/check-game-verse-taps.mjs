#!/usr/bin/env node
// Full DOM containment scan, with no inner scroll/scrollIntoView allowed on verse takes.
// GAMES_URL=http://localhost:5190 node scripts/check-game-verse-taps.mjs
import { readFileSync } from 'node:fs';
import { webkit } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
import { verseTapReport, hitReport, lineStartReport } from './lib/hitcheck.mjs';
await gate('verse taps');
const base = process.env.GAMES_URL ?? 'http://localhost:5190', failures = [];
let scans = 0, fragments = 0;
const browser = await webkit.launch();
try {
  for (const [width, height] of [[390, 844], [375, 667]]) for (const locale of ['en', 'zh-Hans', 'zh-Hant', 'ru']) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, deviceScaleFactor: 1 });
    await context.addInitScript(locale => localStorage.setItem('ydh.locale', locale), locale);
    const page = await context.newPage(); page.on('pageerror', error => failures.push(`pageerror ${error.message}`));
    for (const id of ['ark', 'tabernacle', 'temple']) {
      const game = JSON.parse(readFileSync(`src/games/data/${id}.json`, 'utf8'));
      for (const quest of game.stages.flatMap(s => s.quests).filter(q => Object.values(q.takes).some(t => t.length))) {
        await page.goto(`${base}/game-${id}.html?game=capture&quest=${quest.id}&motion=full`);
        await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 });
        const tag = `${id}/${quest.id}/${locale}/${width}x${height}`;
        for (let step = 0; step < 32; step++) {
          await page.waitForTimeout(650);
          const bad = [...await verseTapReport(page), ...await hitReport(page), ...await lineStartReport(page)]; scans++;
          fragments += await page.locator('.g-card .take').evaluateAll(takes => takes.reduce((n, t) => n + t.getClientRects().length, 0));
          failures.push(...bad.map(b => `${tag}/take-${step}: ${b}`));
          const next = page.locator('.g-card .take[aria-pressed=false]').first();
          if (!await next.count()) break;
          // DOM click avoids Playwright silently scrolling a clipped take into view.
          await next.evaluate(take => take.click());
          if (step === 31) failures.push(`${tag}: take loop did not finish`);
        }
      }
    }
    await context.close();
  }
} finally { await browser.close(); }
console.log(JSON.stringify({ scans, fragments, failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
