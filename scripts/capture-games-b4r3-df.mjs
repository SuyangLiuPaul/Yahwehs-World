// B4R3: Home (gallery surface) and all 52 dioramas.  OUT=<dir> node scripts/capture-games-b4r3-df.mjs [D|F|DF]
import { chromium, webkit } from 'playwright';
import { mkdirSync, appendFileSync, writeFileSync } from 'node:fs';
import { seedSave } from '/Users/pliu0036/offload-internal/world/wt-games/scripts/lib/seed.mjs';
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:8794', gallery = process.env.GALLERY_URL ?? 'http://127.0.0.1:8795', out = process.env.OUT, D = out + '/dio'; if (!process.env.OUT) throw new Error('OUT');
const which = process.argv[2] ?? 'DF'; mkdirSync(D, { recursive: true });
const log = `${out}/_log-df.jsonl`; writeFileSync(log, ''); const note = o => appendFileSync(log, JSON.stringify(o) + '\n');
const brs = { webkit: await webkit.launch(), chromium: await chromium.launch({ channel: 'chrome' }) };
// D: Home from the gallery surface (VITE_SURFACE=gallery, GALLERY_URL), three themes, full and empty save, both browsers, two sizes
if (which.includes('D')) for (const [bn, b] of Object.entries(brs)) for (const [w, h] of [[390, 844], [1440, 900]]) for (const theme of ['light', 'paper', 'dark']) for (const full of [true, false]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 768 ? 2 : 1 });
  await ctx.addInitScript(t => { try { localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: t })); localStorage.setItem('ydh.locale', 'en'); } catch {} }, theme);
  const page = await ctx.newPage(); await page.goto(`${gallery}/game-ark.html`);
  if (full) for (const g of ['ark', 'tabernacle', 'temple']) await seedSave(page, g, 'finish');
  await page.goto(`${gallery}/home.html`); await page.waitForSelector('.g-collection', { timeout: 90000 }); await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('#hm-games-shelf')?.scrollIntoView()); await page.waitForTimeout(1800);
  const quests = await page.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('yw.games.v1')); return Object.fromEntries(Object.entries(s.games).map(([k, v]) => [k, v.replay.length])); } catch { return {}; } });
  await page.screenshot({ path: `${out}/${bn}-home-${theme}-${full ? 'full' : 'empty'}-${w}x${h}.png` }); note({ kind: 'home', bn, theme, full, w, quests });
  await ctx.close();
}
// F: all 52 dioramas at card size (from the shelf, via the canvas) and at dialog size, light and dark, WebKit and Chromium
if (which.includes('F')) for (const [bn, bb] of Object.entries(brs)) for (const dark of [false, true]) {
  const ctx = await bb.newContext({ viewport: { width: 1000, height: 900 } });
  await ctx.addInitScript(d => { try { localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: d ? 'dark' : 'light' })); } catch {} }, dark);
  for (const g of ['ark', 'tabernacle', 'temple']) {
    const page = await ctx.newPage(); await page.goto(`${base}/game-${g}.html?game=capture&quest=finish${dark ? '&dark=1' : ''}`); await page.waitForSelector('.g-collection-open'); await page.waitForTimeout(1200);
    await page.locator('.g-collection-open').click(); await page.waitForSelector('.g-collection-card'); const n = await page.locator('.g-collection-card').count();
    for (let i = 0; i < n; i++) {
      const card = page.locator('.g-collection-card').nth(i); await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
      const tag = `${bn}-${g}-${String(i + 1).padStart(2, '0')}-${dark ? 'dark' : 'light'}`;
      await card.locator('canvas').screenshot({ path: `${D}/card-${tag}.png` });
      await card.click(); await page.waitForSelector('dialog[open] .g-diorama--large', { timeout: 8000 }).catch(() => note({ kind: 'nodialog', tag })); await page.waitForTimeout(500);
      const big = page.locator('dialog[open] .g-diorama--large').first(); if (await big.count()) await big.screenshot({ path: `${D}/dialog-${tag}.png` });
      if ((g === 'tabernacle' && i === 7) || (g === 'temple' && i === 16)) await page.screenshot({ path: `${out}/${bn}-dialog-${g}-${i + 1}-${dark ? 'dark' : 'light'}.png` });
      await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    }
    await page.close();
  }
  await ctx.close();
}
for (const b of Object.values(brs)) await b.close(); console.log('df done');
