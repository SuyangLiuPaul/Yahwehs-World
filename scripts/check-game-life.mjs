// The quests about the people, the animals and the door, as a phone shows them: at the start, and once the words are in and the card rolls up.
import { mkdirSync } from 'node:fs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const QUESTS = [['ark', 'a1.1'], ['ark', 'a3.1'], ['ark', 'a4.2'], ['ark', 'a4.3'], ['ark', 'a5.1'], ['tabernacle', 't1.2'], ['temple', 's1.2']];
await locked('life', async () => {
  const b = await launch();
  const { ctx, page, finger, middle, wait } = await phone(b, { width: 393, height: 852, locale: 'zh-Hans' });
  for (const [game, q] of QUESTS) {
    await page.goto(`${process.env.GAMES_URL}/game-${game}.html?game=capture&quest=${q}`); await ready(page); await wait(1400);
    await page.screenshot({ path: `${out}/${game}-${q}-a.png` });
    for (let i = 0; i < 8; i++) { const box = await middle('.g-card .take[aria-pressed=false]').catch(() => null); if (!box) break; await finger.tap(box); await wait(700); }
    await wait(900);
    const m = await page.evaluate(() => ({ zoom: Math.round(window.__game.scene.rig.zoom * 100) / 100,
      personPx: Math.round(4 * window.__game.scene.rig.zoom * window.__game.scene.pipeline.k / window.__game.scene.pipeline.dpr),
      rolled: !!document.querySelector('.g-card.rolled'), card: Math.round((document.querySelector('.g-card')?.getBoundingClientRect().height ?? 0) / 852 * 100) }));
    console.log(game, q, JSON.stringify(m));
    await page.screenshot({ path: `${out}/${game}-${q}-b.png` });
  }
  await ctx.close(); await b.close();
});
