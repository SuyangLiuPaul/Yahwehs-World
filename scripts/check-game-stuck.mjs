#!/usr/bin/env node
// Paul's evening with temple s2.3 (2026-12-26), by touch: tap top, lowest, middle; undo all; tap in the natural order; three empty Builds and then the
// hint alone. Every road must end in an accepted Build.
import { launch, locked, phone, ready } from './lib/touch.mjs';
const base = process.env.GAMES_URL ?? 'http://localhost:5198', shot = process.argv[2], fails = [];
await locked('stuck', async () => {
  const b = await launch();
  try {
    for (const locale of ['zh-Hans', 'zh-Hant', 'en', 'ru']) {
      const { ctx, page, tapOn, wait } = await phone(b, { width: 393, height: 660, locale });
      const open = async () => { await page.goto(`${base}/game-temple.html?game=capture&quest=s2.3&motion=full`); await ready(page); await wait(600); };
      const word = async n => { await tapOn(`.take[data-take]:nth-of-type(${n})`); await wait(900); }, dims = () => page.evaluate(() => JSON.stringify(window.__game.state.choice.dims ?? {})), at = () => page.evaluate(() => window.__game.state.at);
      await open(); const start = await at();
      for (const n of [3, 1, 2]) await word(n);
      console.log(locale, 'words 3,1,2 →', await dims());
      for (let i = 0; i < 3; i++) { await tapOn('[data-k=undo]'); await wait(300); }
      if (await dims() !== '{}') fails.push(`${locale}: undo left ${await dims()}`);
      for (const n of [1, 2, 3]) await word(n);
      await tapOn('[data-k=build]'); await wait(500); if (await at() !== start + 1) fails.push(`${locale}: refused after undo, ${await dims()}`);
      await open();
      for (let i = 0; i < 2; i++) { await tapOn('[data-k=build]'); await wait(500); }
      const hint = '.g-actions .g-btn--gold'; await tapOn(hint); await wait(500);
      if (shot) await page.screenshot({ path: `${shot}/hint-${locale}.png` });
      for (let i = 0; i < 3; i++) { await tapOn(hint); await wait(1300); }
      if (shot) await page.screenshot({ path: `${shot}/hinted-${locale}.png` });
      console.log(locale, 'hint alone →', await dims());
      await tapOn('[data-k=build]'); await wait(500); if (await at() !== start + 1) fails.push(`${locale}: refused after the hint`);
      await ctx.close();
    }
  } finally { await b.close(); }
});
for (const f of fails) console.log('FAIL', f); console.log(fails.length ? 'not good' : 'all roads end in an accepted Build'); process.exit(fails.length ? 1 : 0);
