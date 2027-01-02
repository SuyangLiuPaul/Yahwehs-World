#!/usr/bin/env node
// The Home tiles of the hands-on games, drawn by the games themselves (their finishing pictures, without the cards; Jonah's is the ship in the storm Daniel's the open window and Esther's the king's court, which tell more at that size), as capture-game-stills.mjs does for the first three.
//   OUT=<dir> GAMES_URL=http://127.0.0.1:5232 node scripts/capture-field-stills.mjs && python3 -I scripts/game-stills-webp.py <dir> joseph ruth
import { mkdirSync } from 'node:fs';
import { launch, locked, ready } from './lib/touch.mjs';
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:5232', out = process.env.OUT; if (!out) throw new Error('OUT'); mkdirSync(out, { recursive: true });
await locked('field-stills', async () => {
  const b = await launch(), ctx = await b.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  for (const g of process.env.GAMES?.split(',') ?? ['joseph', 'ruth', 'david', 'jonah', 'nehemiah', 'daniel', 'elijah', 'manna', 'esther', 'voyage', 'sower', 'samaritan', 'gideon', 'lost', 'rebekah', 'loaves', 'passover', 'builder']) {
    const page = await ctx.newPage(); await page.goto(`${base}/game-${g}.html?game=capture${['jonah', 'daniel', 'esther', 'voyage', 'sower', 'samaritan', 'gideon', 'lost', 'rebekah', 'loaves', 'passover', 'builder'].includes(g) ? '' : '&stage=finish'}`); await ready(page);
    await page.addStyleTag({ content: '.f-ui,.f-pins{display:none!important}' }); await page.evaluate(() => window.__field.scene.setSafe({ left: 48, right: 48, top: 20, bottom: 20 })); await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${g}.png` }); await page.close(); console.log('still', g);
  }
  await b.close();
});
