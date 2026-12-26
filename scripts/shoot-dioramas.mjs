#!/usr/bin/env node
// Contact sheet of every collection diorama at card size: node scripts/shoot-dioramas.mjs <outdir> [--theme=dark] [--built=0]
//   GAMES_URL=http://localhost:5190
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.GAMES_URL ?? 'http://localhost:5190', out = process.argv[2] ?? 'dio', dark = process.argv.includes('--theme=dark');
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }), ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript(d => { try { localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: d ? 'dark' : 'light' })); } catch {} }, dark);
for (const game of ['ark', 'tabernacle', 'temple']) {
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(`${base}/game-${game}.html?game=capture&quest=finish${dark ? '&dark=1' : ''}`); await page.waitForSelector('.g-collection-open'); await page.waitForTimeout(1200);
  await page.locator('.g-collection-open').click(); await page.waitForSelector('.g-collection-card');
  const n = await page.locator('.g-collection-card').count();
  for (let i = 0; i < n; i++) {
    const card = page.locator('.g-collection-card').nth(i); await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(260);
    const data = await card.locator('canvas').evaluate(c => c.toDataURL('image/png'));
    writeFileSync(`${out}/${game}-${String(i + 1).padStart(2, '0')}.png`, Buffer.from(data.split(',')[1], 'base64'));
  }
  await page.close();
}
await b.close();
