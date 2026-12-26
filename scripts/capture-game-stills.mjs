#!/usr/bin/env node
// The three Home tiles of the games, rendered from the game itself (games-design-SPEC: "The stills are rendered at build time from the game itself
// to public/games/<id>.webp"; REVIEW-B4R3 R3-P3-5: the tiles showed the 3D walk, not the pixel game they open). Headless WebKit, the dev lab page
// (no UI over the scene), the finished build at 960 x 540. PNGs go to OUT; scripts/game-stills-webp.py writes the webp files.
//   OUT=<dir> GAMES_URL=http://127.0.0.1:8794 node scripts/capture-game-stills.mjs && python3 -I scripts/game-stills-webp.py <dir>
import { webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
import { gate } from './lib/browser-gate.mjs';
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:8794', out = process.env.OUT; if (!out) throw new Error('OUT');
mkdirSync(out, { recursive: true }); await gate('game-stills');
const br = await webkit.launch(), ctx = await br.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
for (const g of ['ark', 'tabernacle', 'temple']) {
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', g, e.message));
  await page.goto(`${base}/game-lab.html?game=${g}&at=finish&reduced=1&sl=48&sr=48&st=36&sb=36`); await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 120000 }); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/${g}.png` }); await page.close(); console.log('still', g);
}
await br.close();
