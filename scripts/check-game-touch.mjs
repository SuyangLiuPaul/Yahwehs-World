#!/usr/bin/env node
// A whole game played with one finger, as Paul plays it: every quest of the ark, the tabernacle and the temple, half the words dragged into the
// picture and half tapped, nothing else touched. It fails if a quest will not take a finger, if the page itself scrolls or bounces under a drag,
// if the line above the buttons ever goes empty, or if the browser logs an error.
//   GAMES_URL=http://127.0.0.1:5198 node scripts/check-game-touch.mjs [--game=temple] [--size=393x852] [--lang=zh-Hans] [--shots=dir] [--skip-checks]
import { mkdirSync } from 'node:fs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) ?? '').split('=')[1];
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:5198', shots = arg('shots'); if (shots) mkdirSync(shots, { recursive: true });
const [width, height] = (arg('size') ?? '393x852').split('x').map(Number);
const GAMES = (arg('game') ?? 'ark,tabernacle,temple').split(','), locale = arg('lang') ?? 'zh-Hans';
const fails = [], seen = { quests: 0, drags: 0, taps: 0, scenes: 0, checks: 0 }, skipChecks = process.argv.includes('--skip-checks');
// a control can go while the eye is on it (a moment opens, the card changes): try, and look again
const softly = async (fn, what, fails) => { try { await fn(); return true; } catch (e) { if (!/absent|covered/.test(e.message)) fails.push(`${what}: ${e.message.slice(0, 120)}`); return false; } };
const state = page => page.evaluate(() => { const g = window.__game, q = window.__gameMetrics; if (!g || !q) return { none: true, url: location.pathname }; return { at: g.state.at, phase: g.state.phase, quest: q.quest, misses: g.state.misses,
    task: document.querySelector('.g-task span')?.textContent ?? '', count: document.querySelector('.g-task b')?.textContent ?? '',
    left: document.querySelectorAll('.g-card .take[aria-pressed=false]').length, done: Number(document.querySelector('.g-task b')?.textContent?.split('/')[0] ?? 0), total: Number(document.querySelector('.g-task b')?.textContent?.split('/')[1] ?? 0),   // the counter, which counts the words of the whole quest, not of the card on screen
    ready: document.querySelector('[data-k=build]')?.getAttribute('aria-disabled') !== 'true',   // what the button itself tells a screen reader, not a class caught mid-repaint
    skip: !!document.querySelector('.g-skip'), moment: !!document.querySelector('.g-moment .g-btn--go'), start: !!document.querySelector('.g-start .g-btn--go'),
    final: !!document.querySelector('.g-card.g-final'), watch: !!document.querySelector('.g-actions.n2 .g-btn--quiet'), scroll: [scrollY, Math.round(visualViewport?.offsetTop ?? 0)] }; });
await locked('touch', async () => {
  const b = await launch();
  try {
    for (const game of GAMES) {
      const { ctx, page, finger, middle, wait, tapOn, errors } = await phone(b, { width, height, locale });
      page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 120)}`); });
      await page.goto(`${base}/game-${game}.html`); await ready(page); await wait(700);
      const t0 = Date.now(); let last = '', stuck = 0, n = 0;
      for (let step = 0; step < 400; step++) {
        const s = await state(page), tag = `${game} ${s.quest}`;
        // the stage question: answer it (trying choices until one is right, so a wrong one is met too) or, with --skip-checks, skip it
        if (await page.evaluate(() => !!document.querySelector('dialog.ck[open]'))) {
          if (skipChecks) await softly(() => tapOn('dialog.ck .ck-skip'), tag, fails);
          else {
            for (let i = 1; i <= 3 && await page.evaluate(() => document.querySelector('dialog.ck .ck-next')?.hidden); i++) { await softly(() => tapOn(`dialog.ck .ck-choice:nth-child(${i})`), tag, fails); await wait(250); if (shots && i === 1) await page.screenshot({ path: `${shots}/${game}-check-${seen.checks}.png` }); }
            await softly(() => tapOn('dialog.ck .ck-next'), tag, fails);
          }
          seen.checks++; await wait(700); stuck = 0; continue;
        }
        if (s.none) { await wait(1000); if ((await state(page)).none) { fails.push(`${game}: the page is no longer the game (${s.url})`); break; } continue; }
        if (s.phase === 'finished' || s.final) break;   // the house stands: played to its end
        const mark = `${s.at}|${s.left}|${s.phase}`;
        if (mark === last) { if (++stuck > 4) { fails.push(`${tag}: stuck at quest ${s.at} (${JSON.stringify(s)})`); break; } } else { stuck = 0; last = mark; }
        if (s.start) { await softly(() => tapOn('.g-start .g-btn--go'), tag, fails); await wait(900); continue; }
        if (s.skip) { await softly(() => tapOn('.g-skip'), tag, fails); await wait(1200); continue; }
        if (s.moment) { await softly(() => tapOn('.g-moment .g-btn--go'), tag, fails); await wait(1200); continue; }
        if (s.watch) { await softly(() => tapOn('.g-actions.n2 .g-btn--quiet'), tag, fails); await wait(1200); continue; }
        if (s.phase !== 'playing') { await wait(900); continue; }   // a moment or the closing replay is running: nothing to touch
        if (!s.task.trim()) fails.push(`${tag}: the line above the buttons is empty`);
        if (s.left) {
          const drag = n % 2 === 0;
          // nothing may move when a word is taken: the words still to come keep their places to the pixel (Paul, 2026-12-26)
          const before = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.g-card .take')].map(b => { const r = b.querySelector('.g-chip').getBoundingClientRect(); return [b.dataset.take, `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)}`]; })));
          const from = await middle('.g-card .take[aria-pressed=false]').catch(e => { fails.push(`${tag}: ${e.message}`); return null; });
          if (!from) break;
          if (drag) {
            // into the middle of the picture, between the foot of the verse card and the line above the buttons: where a finger would let go
            const band = await page.evaluate(() => { const c = document.querySelector('.g-card')?.getBoundingClientRect(), t = document.querySelector('.g-task')?.getBoundingClientRect(); return { top: c ? c.bottom + 24 : 120, bottom: t ? t.top - 16 : innerHeight - 120 }; });
            await finger.drag(from, { x: Math.round(width * .45), y: Math.round((band.top + band.bottom) / 2) }, { steps: 14, hold: 120 });
            seen.drags++;
            const after = await state(page);
            if (after.scroll[0] || after.scroll[1]) fails.push(`${tag}: the page itself moved while a word was dragged (${after.scroll})`);
          } else { await finger.tap(from); seen.taps++; }   // half the words by a tap, half pulled down
          n++; await wait(1050);
          await page.waitForFunction(() => !document.querySelector('.g-fly'), null, { timeout: 4000 }).catch(() => {});
          const moved = await page.evaluate(b => [...document.querySelectorAll('.g-card .take[aria-pressed=false]')].filter(e => b[e.dataset.take] && b[e.dataset.take] !== (r => `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)}`)(e.querySelector('.g-chip').getBoundingClientRect())).map(e => `${e.textContent.trim()} ${b[e.dataset.take]} → here`), before);
          if (moved.length) fails.push(`${tag}: taking a word moved ${moved.length} other words (${moved[0]})`);
          const after = await state(page);
          if (!after.none && after.done <= s.done && after.at === s.at) fails.push(`${tag}: ${drag ? 'a drag' : 'a tap'} took no word (${s.count} → ${after.count})`);
          continue;
        }
        // every word is in: the count reads n/n and Build is green
        // the counter counts the words of the whole quest; the screen shows one verse card at a time, so a quest can have words still to come
        if (s.total && s.done < s.total) { await wait(700); continue; }
        if (!s.ready) { await wait(700); const again = await state(page); if (!again.ready) { const why = await page.evaluate(() => ({ bar: document.querySelector('.g-actions')?.outerHTML.slice(0, 300), task: document.querySelector('.g-task')?.textContent, teach: !!document.querySelector('[data-k=gotit]') }));
          fails.push(`${tag}: every word of the quest is taken (${again.count}) and Build was still grey 700 ms later — ${JSON.stringify(why)}`); } }
        if (!await softly(() => tapOn('[data-k=build]'), tag, fails)) { await wait(600); continue; }
        seen.quests++; await wait(1400);
        const after = await state(page);
        if (after.at === s.at && after.phase === 'playing' && !after.skip && !after.moment) fails.push(`${tag}: Build did not accept (${after.misses} misses, ${after.task})`);
        if (shots && seen.quests % 6 === 1) await page.screenshot({ path: `${shots}/${game}-${s.quest}.png` });
      }
      const s = await state(page);
      console.log(`${game}: ${s.phase} at quest ${s.at} after ${((Date.now() - t0) / 1000) | 0} s`);
      if (s.phase !== 'finished' && !s.final) fails.push(`${game}: the game did not reach its end by finger (stopped at ${s.at}/${s.quest})`);
      for (const e of errors.slice(0, 5)) fails.push(`${game}: ${e}`);
      if (shots) await page.screenshot({ path: `${shots}/${game}-end.png` });
      await ctx.close();
    }
  } finally { await b.close(); }
});
console.log(`${seen.quests} Builds, ${seen.drags} drags, ${seen.taps} taps, ${seen.checks} questions${skipChecks ? ' skipped' : ' answered'}`);
for (const f of fails) console.log('FAIL', f);
process.exit(fails.length ? 1 : 0);
