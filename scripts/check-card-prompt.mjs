#!/usr/bin/env node
// B4 P1-5: on a portrait phone, every quest shows its prompt in the card, or (when the card would exceed 42% of the height)
// the prompt as a visible toast on quest entry. Also asserts the verse taps check still holds.
//   GAMES_URL=... node scripts/check-card-prompt.mjs [--game=ark] [--langs=en,ru] [--sizes=375x812,375x667]
import { webkit, devices } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
import { seedSave } from './lib/seed.mjs';
import { verseTapReport } from './lib/hitcheck.mjs';
const base = process.env.GAMES_URL ?? 'http://localhost:5190', arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) ?? '').split('=')[1];
const games = (arg('game') ?? 'ark,tabernacle,temple').split(','), langs = (arg('langs') ?? 'en,zh-Hans,zh-Hant,ru').split(','), sizes = (arg('sizes') ?? '375x812,375x667').split(',');
await gate('card-prompt');
const fails = []; let n = 0;
const b = await webkit.launch();
for (const size of sizes) { const [w, h] = size.split('x').map(Number);
  for (const lang of langs) {
    const ctx = await b.newContext({ ...devices['iPhone 15'], viewport: { width: w, height: h } });
    await ctx.addInitScript(l => localStorage.setItem('ydh.locale', l), lang);
    const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message));
    for (const game of games) {
      await page.goto(`${base}/game-${game}.html`);
      const ids = await page.evaluate(async g => { const st = await import('/src/games/core/state.ts'); return st.quests((await import(`/src/games/data/${g}.json`)).default).filter(q => q.mech !== 'watch').map(q => q.id); }, game);
      for (const id of ids) {
        await seedSave(page, game, id); await page.reload();
        await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 });
        await page.locator('.g-start .g-btn--go').first().tap(); await page.waitForSelector('.g-card', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(500);
        const r = await page.evaluate(() => {
          const vis = e => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
          const card = document.querySelector('.g-card'), prompt = card?.querySelector('.g-prompt'), toast = document.querySelector('.g-toast');
          return { card: !!card, prompt: vis(prompt) && prompt.textContent.trim().length > 0, toast: vis(toast) && toast.textContent.trim().length > 0, tight: card?.classList.contains('tight'), h: card ? card.getBoundingClientRect().height / innerHeight : 0 };
        });
        const bad = await verseTapReport(page); n++;
        const tag = `${game} ${id} ${lang} ${size}`;
        if (!r.card) continue;  // a card-less quest (final text card) has nothing to teach
        if (!r.prompt && !r.toast) fails.push(`${tag}: neither prompt nor toast (card ${(r.h * 100) | 0}%)`);
        if (r.prompt && r.h > .42 + .02 && !r.tight) fails.push(`${tag}: prompt kept on a ${(r.h * 100) | 0}% card`);
        for (const m of bad) fails.push(`${tag}: ${m}`);
      }
      console.log('done', game, lang, size, 'fails so far', fails.length);
    }
    await ctx.close();
  } }
await b.close();
for (const f of fails) console.log('FAIL', f);
console.log(fails.length ? `FAILED: ${fails.length} of ${n}` : `PROMPT OK (${n} quests)`);
process.exit(fails.length ? 1 : 0);
