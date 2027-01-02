// Plays a hands-on game (joseph, ruth, david, jonah, nehemiah, daniel, elijah, manna, esther, voyage, sower, samaritan, gideon, lost, rebekah, loaves, passover, builder) with a real finger: it does what the game's own hint shows, from the first screen to the last.
//   GAMES_URL=http://127.0.0.1:5232 node scripts/play-field.mjs --game=joseph [--size=375x667] [--lang=zh-Hans] [--shots=dir] [--still] [--stage=j2]
// --still takes one picture of every stage's opening and the finish through the capture route instead of playing.
import { mkdirSync } from 'node:fs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) ?? '').split('=')[1] ?? d, has = k => process.argv.includes(`--${k}`);
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:5232', game = arg('game', 'joseph'), sizes = arg('size', '375x667').split(',').map(s => s.split('x').map(Number)), langs = arg('lang', 'zh-Hans').split(','), shots = arg('shots');
if (shots) mkdirSync(shots, { recursive: true });
const STAGES = { joseph: ['j1', 'j2', 'j3', 'j4', 'j5'], ruth: ['r1', 'r2', 'r3', 'r4', 'r5'], david: ['d1', 'd2', 'd3', 'd4', 'd5'], jonah: ['o1', 'o2', 'o3', 'o4', 'o5'], nehemiah: ['n1', 'n2', 'n3', 'n4', 'n5'], daniel: ['b1', 'b2', 'b3', 'b4', 'b5'], elijah: ['e1', 'e2', 'e3', 'e4', 'e5'], manna: ['m1', 'm2', 'm3', 'm4', 'm5'], esther: ['s1', 's2', 's3', 's4', 's5'], voyage: ['v1', 'v2', 'v3', 'v4', 'v5'], sower: ['w1', 'w2', 'w3', 'w4', 'w5'], samaritan: ['p1', 'p2', 'p3', 'p4', 'p5'], gideon: ['g1', 'g2', 'g3', 'g4', 'g5'], lost: ['l1', 'l2', 'l3', 'l4', 'l5'], rebekah: ['k1', 'k2', 'k3', 'k4', 'k5'], loaves: ['f1', 'f2', 'f3', 'f4', 'f5'], passover: ['p1', 'p2', 'p3', 'p4', 'p5'], builder: ['h1', 'h2', 'h3', 'h4', 'h5'] }[game], only = arg('stage');
await locked(`play-field ${game}`, async () => {
  const browser = await launch(), fails = [];
  try {
    for (const [width, height] of sizes) for (const locale of langs) {
      const p = await phone(browser, { width, height, locale, dpr: Number(arg('dpr', width < 768 ? 2 : 1)) }), { page, finger, wait } = p, name = `${game}-${width}x${height}-${locale}`;
      const shot = async n => { if (shots) await page.screenshot({ path: `${shots}/${name}-${n}.png` }); };
      if (has('still')) {
        for (const s of only ? only.split(',') : ['title', ...STAGES, 'finish']) {
          await page.goto(`${base}/game-${game}.html?game=capture${s === 'title' ? '' : `&stage=${s}`}${arg('q', '') && '&' + decodeURIComponent(arg('q', ''))}`); await ready(page); await wait(700); await shot(s);
        }
      } else {
        const t0 = Date.now(); await page.goto(`${base}/game-${game}.html`); await ready(page); await wait(500); await shot('0-title');
        await p.tapOn('[data-k=start]'); let moves = 0, stage = -1, idle = 0; const at = [];
        for (;;) {
          const st = await page.evaluate(() => { const f = window.__field; return { mode: f.mode, at: f.save.at, busy: f.scene.busy, ask: !!document.querySelector('dialog.ck'), next: f.mode === 'play' ? f.next() : null, count: f.run?.count() }; });
          if (st.mode === 'finish') break;
          if (st.ask) { if (await page.locator('.ck-reading').isVisible()) { await shot('reading'); await page.locator('.ck-reading').tap(); continue; }
            await page.waitForSelector('.ck-choice'); if (stage === 0 && !at.wrong) at.wrong = true; await shot(`${stage + 1}-q`);
            for (let i = 0; i < 3; i++) { const b = page.locator('.ck-choice:not([aria-disabled=true])').first(); if (!await page.locator('.ck-next').isVisible()) { await b.tap(); await wait(80); } }
            await page.locator('.ck-next').tap(); await wait(400); continue; }
          if (st.mode === 'between') { await wait(300); await shot(`${st.at}-between`); await p.tapOn('[data-k=next]'); await wait(1100); continue; }
          if (st.at !== stage) { stage = st.at; await wait(1000); at.push(Math.round((Date.now() - t0) / 1000)); await shot(`${stage + 1}-start`); continue; }   // look again: the view may have settled since
          if (!st.next) { if (++idle > 260) { fails.push(`${name}: nothing to do at stage ${stage + 1}`); break; } await wait(100); continue; }
          idle = 0; const h = st.next;
          // a doing of the stage's own: every third time by touch alone, else as the hand shows it
          if (h.own) {
            if (moves % 5 === 3 && h.own !== 'hold') { await finger.tap(h.own === 'lead' ? h.way.at(-1) : h.tap); if (h.own === 'swing') { await wait(2700); await finger.tap(h.tap); } }
            else if (h.own === 'hold') await finger.path([h.tap, { x: h.tap.x + 2, y: h.tap.y }], { hold: Number(arg('hold', 5600)) });
            else if (h.own === 'rub') await finger.path([...h.way, ...h.way.slice().reverse()], { per: 5 });
            else await finger.path(h.way, { per: h.own === 'lead' ? 8 : 2, ms: h.own === 'swing' ? 30 : 16 });
            moves++; await wait(h.own === 'swing' ? 1500 : 500); await shot(`${stage + 1}-own${moves}`); if (moves > 400) break; continue;
          }
          if (h.from) await finger.drag(h.from, { x: h.to.x, y: h.to.y + 34 }, { steps: 8, during: moves % 9 === 4 ? () => shot(`${stage + 1}-hold${moves}`) : undefined }); else await finger.tap(h.tap);
          moves++; await wait(Number(arg('pace', 330))); if (moves % 7 === 0) await shot(`${stage + 1}-m${moves}`);
          if (moves > 400) { fails.push(`${name}: 400 moves and no end`); break; }
        }
        await wait(1500); await shot('9-finish');
        const m = await page.evaluate(() => window.__gameMetrics); console.log(name, 'moves', moves, 'seconds', Math.round((Date.now() - t0) / 1000), 'stage starts', at.join(), JSON.stringify(m));
      }
      if (p.errors.length) fails.push(`${name}: ${p.errors.join(' | ')}`);
      await p.ctx.close();
    }
  } finally { await browser.close(); }
  if (fails.length) { console.error(fails.join('\n')); process.exitCode = 1; } else console.log('ok');
});
