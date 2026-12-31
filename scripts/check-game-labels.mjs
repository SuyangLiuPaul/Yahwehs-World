#!/usr/bin/env node
// Every measuring label on the real page stands by its own part, with its line, clear of every control and of the other labels; the three storeys of
// 1 Kgs 6:6 stand in their order; a refusal is seen and one touch puts it right.
//   GAMES_URL=http://localhost:5198 node scripts/check-game-labels.mjs [--shots=dir] [--quest=s2.3] [--lang=zh-Hans]
import { mkdirSync } from 'node:fs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) ?? '').split('=')[1];
const base = process.env.GAMES_URL ?? 'http://localhost:5198', shots = arg('shots'); if (shots) mkdirSync(shots, { recursive: true });
const SIZES = [[375, 812], [393, 660], [393, 852], [375, 667], [820, 1180], [1024, 768], [844, 390], [1440, 900]].filter(s => !arg('size') || arg('size') === String(s[0]));
const QUESTS = { ark: ['a1.2'], tabernacle: ['t2.1', 't3.1', 't3.2', 't4.1', 't5.1', 't5.3'], temple: ['s2.1', 's2.2', 's2.3', 's3.2', 's4.2', 's5.1'] };
const LANGS = (arg('lang') ?? 'zh-Hans,ru').split(','), fails = []; let seen = 0;
const look = page => page.evaluate(() => {
  const g = window.__game, q = document.querySelector('.g-handles'), bad = [], hs = [...q.querySelectorAll('.g-handle')].filter(h => h.offsetWidth);
  const id = window.__gameMetrics.quest, pts = g.scene.handlePoints(id, g.state.choice), box = h => h.getBoundingClientRect();
  const gap = (r, p) => Math.hypot(Math.max(0, r.left - p.ax, p.ax - r.right), Math.max(0, r.top - p.ay, p.ay - r.bottom));
  for (const h of hs) {
    const r = box(h), me = pts[h.dataset.slot], own = gap(r, me);
    if (/[123]\s|width|girth\d/.test(h.firstChild.textContent + ' ')) bad.push(`label says "${h.textContent}"`);
    if (id !== 's2.3') for (const o of hs) if (o !== h && gap(r, pts[o.dataset.slot]) < own - 6) bad.push(`${h.textContent} is nearer to the part of ${o.textContent}`);
    for (const o of hs) if (o !== h) { const s = box(o); if (r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top) bad.push(`${h.textContent} lies on ${o.textContent}`); }
    for (const c of document.querySelectorAll('.g-card, .g-actions .g-btn, .g-cam-fab, .g-top > *, .g-quests, .g-toast:not(:empty)')) { const s = box(c); if (s.width && r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top) bad.push(`${h.textContent} lies under ${c.className}`); }
    if (r.left < 0 || r.right > innerWidth) bad.push(`${h.textContent} is cut by the edge`);
  }
  if (id === 's2.3') { const y = k => { const h = hs.find(v => v.dataset.slot === k); return box(h).top; }; if (!(y('width1') > y('width2') && y('width2') > y('width3'))) bad.push('storeys out of order'); }
  return { bad, text: hs.map(h => h.textContent) };
});
await locked('labels', async () => {
  const b = await launch();
  try {
    for (const lang of LANGS) for (const [width, height] of SIZES) for (const [game, list] of Object.entries(QUESTS)) for (const quest of list) {
      if (arg('quest') && arg('quest') !== quest) continue;
      const { ctx, page, tapOn, wait, errors } = await phone(b, { width, height, locale: lang });
      await page.goto(`${base}/game-${game}.html?game=capture&quest=${quest}&motion=full`); await ready(page); await wait(700);
      const tag = `${quest} ${lang} ${width}x${height}`, check = async state => { const r = await look(page); seen++; for (const m of r.bad) fails.push(`${tag} ${state}: ${m}`); if (shots && (width === 393 || quest === 's2.3')) await page.screenshot({ path: `${shots}/${quest}-${lang}-${width}x${height}-${state}.png` }); return r; };
      await check('empty');
      if (quest === 's2.3') {
        // Paul's screen: the lowest storey has 6, the middle 7, the top 5
        await page.evaluate(() => window.__game.send({ type: 'choose', choice: { dims: { width1: 6, width2: 7, width3: 5 } } })); await wait(500); await check('swapped');
        await tapOn('[data-k=build]'); await wait(700);
        const wrong = await page.locator('.g-handle.wrong').count(); if (wrong !== 3) fails.push(`${tag}: ${wrong} labels marked after the refusal, 3 expected`);
        const said = await page.evaluate(() => [...document.querySelectorAll('.g-toast, .g-status')].filter(e => e.getBoundingClientRect().height > 8).map(e => e.textContent).join(' | ')); if (!said.trim()) fails.push(`${tag}: the refusal says nothing`);
        await check('refused');
        for (let i = 0; i < 3; i++) { await tapOn('.g-handle.wrong'); await wait(1300); }
        const r = await check('mended'); console.log(tag, said, '→', r.text.join(', '));
      } else {
        // take the last word first, then the others: the order must not matter
        for (let i = 0; i < 6; i++) { const left = page.locator('.g-card .take[aria-pressed=false]'), n = await left.count(); if (!n) break; await page.evaluate(() => { const l = document.querySelectorAll('.g-card .take[aria-pressed=false]'); document.querySelector('[data-last]')?.removeAttribute('data-last'); l[l.length - 1].setAttribute('data-last', ''); }); await tapOn('[data-last]'); await wait(1100); }
        await check('taken');
      }
      const before = await page.evaluate(() => window.__game.state.at); await tapOn('[data-k=build]'); await wait(500);
      const after = await page.evaluate(() => ({ at: window.__game.state.at, misses: window.__game.state.misses, c: window.__game.state.choice })); if (after.at !== before + 1) fails.push(`${tag}: Build did not accept ${JSON.stringify(after)}`);
      for (const e of errors) fails.push(`${tag}: ${e}`);
      await ctx.close();
    }
  } finally { await b.close(); }
});
console.log(`${seen} pictures measured`); for (const f of fails) console.log('FAIL', f); process.exit(fails.length ? 1 : 0);
