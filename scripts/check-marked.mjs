// Paul, 2026-12-27: everything he must press has to be marked. For every quest: what is on the screen, and is each pressable thing framed?
import { mkdirSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const questIds = g => JSON.parse(readFileSync(new URL(`../src/games/data/${g}.json`, import.meta.url), 'utf8')).stages.flatMap(s => s.quests.map(q => q.id));
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const GAMES = { ark: 17, tabernacle: 17, temple: 18 };
await locked('marked', async () => {
  const b = await launch();
  const { ctx, page, wait, finger, middle } = await phone(b, { width: 393, height: 852, locale: 'zh-Hans' });
  const bad = [];
  for (const [game, n] of Object.entries(GAMES)) {
    const ids = questIds(game);
    for (const id of ids.slice(0, n)) {
      await page.goto(`${process.env.GAMES_URL}/game-${game}.html?game=capture&quest=${id}`); await ready(page); await wait(900);
      const look = () => page.evaluate(() => {
        const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight; };
        const takes = [...document.querySelectorAll('.g-card .take')].filter(vis);
        const press = [...document.querySelectorAll('button:not([disabled])')].filter(vis).filter(e => !e.closest('.g-top') && !e.closest('.g-cam'));
        return { quest: window.__gameMetrics.quest, think: !!window.__game.think,
          takes: takes.length, chips: takes.filter(e => e.querySelector('.g-chip')).length,
          untakenShown: takes.filter(e => e.getAttribute('aria-pressed') === 'false').length,
          untakenAll: document.querySelectorAll('.g-card .take[aria-pressed=false]').length,
          now: document.querySelectorAll('.take.now').length, spots: [...document.querySelectorAll('.g-spot')].filter(e => e.style.display !== 'none').length,
          rolled: !!document.querySelector('.g-card.rolled'),
          pads: [...document.querySelectorAll('.g-card .g-pad button, .g-card .g-items button')].filter(vis).length,
          task: document.querySelector('.g-task span')?.textContent ?? '',
          unframed: press.filter(e => { const s = getComputedStyle(e); return s.borderStyle === 'none' && s.backgroundImage === 'none' && s.backgroundColor === 'rgba(0, 0, 0, 0)' && !e.closest('.g-card .take'); })
            .map(e => e.dataset.k || e.className).filter(k => !String(k).includes('g-reading-all')) };
      });
      const start = await look();
      const THINK = ['a4.2', 's3.3', 's4.1', 's5.2', 't3.3', 't4.3'].includes(id);
      if (start.takes !== start.chips) bad.push(`${game} ${id}: ${start.takes - start.chips} word(s) without a gold frame`);
      if (start.takes && start.now !== (THINK ? 0 : 1)) bad.push(`${game} ${id}: ${start.now} words marked as next (want ${THINK ? 0 : 1})`);
      if (start.unframed.length) bad.push(`${game} ${id}: pressable but unframed: ${start.unframed.join(', ')}`);
      if (!start.task) bad.push(`${game} ${id}: the task line is empty`);
      // and now the two states the first check never saw: every word in, and one Undo after that
      for (let i = 0; i < 9; i++) { const box = await middle('.g-card .take[aria-pressed=false]').catch(() => null); if (!box) break; await finger.tap(box); await wait(650); }
      await wait(500);
      const full = await look();
      if (start.pads && !full.pads) bad.push(`${game} ${id}: the quest's own buttons (${start.pads}) are gone once the words are in`);
      if (!full.task) bad.push(`${game} ${id}: the task line is empty once the words are in`);
      if (start.takes) {
        await page.locator('[data-k=undo]').click({ force: true }).catch(() => {});
        await wait(800);
        const back = await look();
        if (back.untakenAll && !back.untakenShown) bad.push(`${game} ${id}: after Undo the word to take again is shut inside the card`);
        if (back.untakenAll && back.rolled) bad.push(`${game} ${id}: after Undo the card is still rolled up`);
        if (!back.task) bad.push(`${game} ${id}: the task line is empty after Undo`);
      }
      console.log(game, id, JSON.stringify({ start: { takes: start.takes, now: start.now, pads: start.pads, spots: start.spots }, full: { rolled: full.rolled, pads: full.pads } }));
    }
  }
  console.log(bad.length ? bad.map(s => 'FAIL ' + s).join('\n') : 'every word is framed, one word is marked as next, every pressable thing is framed');
  await ctx.close(); await b.close();
});
