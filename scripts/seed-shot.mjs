#!/usr/bin/env node
// Fast iteration: seed a save so every quest before <quest> is done, open the game, Continue, then shoot.
//   node scripts/seed-shot.mjs --game=tabernacle --quest=t5.5 --size=375x812 --out=/tmp/x [--finish-quest]
// --finish-quest takes every take, taps Build and shoots the moment at 0.3 s, 1.5 s, 3 s.
import { mkdirSync } from 'node:fs';
import { webkit } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=')[1];
const game = arg('game', 'tabernacle'), quest = arg('quest', 't5.5'), [w, h] = arg('size', '375x812').split('x').map(Number), out = arg('out', '/tmp/seed');
mkdirSync(out, { recursive: true }); await gate('seed-shot');
const b = await webkit.launch(), page = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(arg("dpr", 3)), hasTouch: true })).newPage();
page.on('pageerror', e => console.log('pageerror', e.message));
const url = `${process.env.GAMES_URL ?? 'http://localhost:5191'}/game-${game}.html`;
await page.goto(url);
await page.evaluate(async ({ game, quest }) => {
  const st = await import('/src/games/core/state.ts'), g = (await import(`/src/games/data/${game}.json`)).default, all = st.quests(g);
  const i = all.findIndex(v => v.id === quest);
  const replay = all.slice(0, i).map(v => ({ quest: v.id, choice: st.correctChoice(v, g) }));
  localStorage.setItem('yw.games.v1', JSON.stringify({ v: 1, settings: { sound: false, assist: false, motion: 'full', grid: false }, games: { [game]: { replay, cardsRead: [], hints: 0, playMs: 0 } }, achievements: {} }));
}, { game, quest });
await page.reload();
await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 });
await page.waitForTimeout(800);
await page.locator('.g-start .g-btn--go').first().tap(); await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/${quest}-start.png` });
if (process.argv.includes('--finish-quest')) {
  const watch = !(await page.locator('[data-k=build]').count());
  if (watch && process.argv.includes('--natural')) await page.waitForFunction(q => window.__gameMetrics?.phase !== 'playing', quest, { timeout: 60000 });
  else if (watch) await page.locator('.g-actions .g-btn--quiet, .g-skip').first().tap();
  else { const takes = page.locator('.take'); for (let j = 0; j < await takes.count(); j++) { await takes.nth(j).tap(); await page.waitForTimeout(600); }
  await page.screenshot({ path: `${out}/${quest}-taken.png` });
  await page.locator('[data-k=build]').tap(); }
  for (const ms of [300, 1200, 1500]) { await page.waitForTimeout(ms); await page.screenshot({ path: `${out}/${quest}-after-${ms}.png` }); }
}
await b.close();
