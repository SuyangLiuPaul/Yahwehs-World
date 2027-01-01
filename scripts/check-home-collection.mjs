#!/usr/bin/env node
// B4 P1-6: every text node in the Home shelf and its dialog is >= 4.5:1 against its own background, in light, paper and dark.
//   GAMES_URL=http://localhost:5190 node scripts/check-home-collection.mjs [--shots=dir]     (the server must be the gallery surface: npm run dev:gallery)
import { mkdirSync } from 'node:fs';
import { webkit } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
import { seedSave } from './lib/seed.mjs';
const base = process.env.GAMES_URL ?? 'http://localhost:5190';
await gate('home-collection');
const shots = (process.argv.find(a => a.startsWith('--shots=')) ?? '').split('=')[1]; if (shots) mkdirSync(shots, { recursive: true });
const fails = [];
const b = await webkit.launch();
// Follow each game through its real Settings sheet, including before the first move.
async function openCollection(page, game) {
  await page.goto(`${base}/game-${game}.html`);
  await page.locator('.g-top [data-k=settings]').click();
  await page.locator('.g-sheet [data-k=collection]').click();
  await page.waitForSelector('.g-shelf-sheet .g-collection');
  const count = await page.locator('.g-shelf-sheet .g-collection-card').count();
  if (count !== { ark: 17, tabernacle: 18, temple: 19 }[game]) fails.push(`${game}: ${count} cards`);
}
for (const [gw, gh] of [[390, 844], [1440, 900]]) for (const theme of ['light', 'paper', 'dark']) for (const full of [true, false]) {
  const ctx = await b.newContext({ viewport: { width: gw, height: gh } });
  await ctx.addInitScript(t => { try { localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: t })); localStorage.setItem('ydh.locale', 'en'); } catch {} }, theme);
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(`${base}/game-ark.html`);
  if (full) for (const g of ['ark', 'tabernacle', 'temple']) await seedSave(page, g, 'finish');
  await page.goto(`${base}/`);
  await page.waitForSelector('#hm-title:not(:has(.gx-sk))');
  if (await page.evaluate(() => document.documentElement.scrollHeight > 2 * innerHeight || !!document.querySelector('.g-collection, #hm-books'))) fails.push('Home too long or still has shelves');
  if (shots) await page.screenshot({ path: `${shots}/home-${gw}-${theme}-${full}-page.png`, fullPage: true });
  await page.goto(`${base}/explore.html#games`);
  await page.waitForSelector('#ex-games a');
  const layout = await page.evaluate(() => {
    const bad = [], root = document.documentElement, want = innerWidth >= 1100 ? 32 : innerWidth >= 768 ? 24 : 16;
    if (root.dataset.surface !== 'gallery') return ['this is not the gallery surface (html has no data-surface="gallery"): start the server with `npm run dev:gallery`; --gutter and the plates come from chrome.css, which only that surface loads'];
    const gutter = parseFloat(getComputedStyle(root).getPropertyValue('--gutter')); if (!(gutter >= 16)) bad.push(`--gutter is ${getComputedStyle(root).getPropertyValue('--gutter') || 'not defined'}`);
    if (root.scrollWidth > innerWidth + 1) bad.push(`the page scrolls sideways (${root.scrollWidth} > ${innerWidth})`);
    const shelf = document.getElementById('ex-games');
    if (!shelf?.closest('#explore')) return [...bad, 'no Games list'];
    for (const a of shelf.querySelectorAll('a')) {
      const r = a.getBoundingClientRect();
      if (r.left < want - .5 || r.right > innerWidth - want + .5) bad.push('game outside gutter');
      const img = a.querySelector('img').getBoundingClientRect();
      if (Math.abs(img.width / img.height - 4 / 3) > .03 || img.width > 112.5 || img.right >= a.querySelector('strong').getBoundingClientRect().left || r.height < 88)
        bad.push('expected an 88px or taller game row with a 4:3 picture on the left');
    }
    return bad;
  });
  fails.push(...layout);
  for (const [i, game] of ['ark', 'tabernacle', 'temple'].entries()) {
    await openCollection(page, game);
    const even = await page.evaluate(() => {
      const rows = new Map();
      for (const card of document.querySelectorAll('.g-shelf-sheet .g-collection-card')) {
        const r = card.getBoundingClientRect(), y = Math.round(r.top), h = Math.round(r.height);
        if (rows.has(y) && rows.get(y) !== h) return false;
        rows.set(y, h);
      }
      return rows.size > 1;
    });
    if (!even) fails.push(game + ' cards differ in height or missing grid');
    if (shots) await page.screenshot({ path: `${shots}/game-${gw}-${theme}-${full}-${i + 1}-shelf.png` });
    await page.locator('.g-sheet .sheet-close').click();
    if (await page.locator('.g-sheet').isVisible()) fails.push(game + ' collection did not close');
  }
  await ctx.close();
}
for (const game of ['ark', 'tabernacle', 'temple']) for (const theme of ['light', 'paper', 'dark']) for (const full of [true, false]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(t => { try { localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: t })); localStorage.setItem('ydh.locale', 'en'); } catch {} }, theme);
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(`${base}/game-ark.html`);
  if (full) for (const g of ['ark', 'tabernacle', 'temple']) await seedSave(page, g, 'finish');
  await openCollection(page, game);
  await page.waitForTimeout(1200);
  const measure = () => page.evaluate(() => {
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(Number); return { c: p.slice(0, 3), a: p[3] ?? 1 }; };
    const bgOf = el => { let c = [255, 255, 255]; const chain = []; for (let n = el; n; n = n.parentElement) chain.push(n); for (const n of chain.reverse()) { const p = parse(getComputedStyle(n).backgroundColor); if (p && p.a > 0) c = c.map((v, i) => v * (1 - p.a) + p.c[i] * p.a); } return c; };
    const out = [], roots = [...document.querySelectorAll('.g-collection, dialog[data-collection-dialog][open]')];
    for (const root of roots) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) {
      if (!n.data.trim() || !n.parentElement.checkVisibility?.()) continue;
      const fg = parse(getComputedStyle(n.parentElement).color); if (!fg) continue;
      const bg = bgOf(n.parentElement), l1 = lum(fg.c), l2 = lum(bg), ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
      out.push({ t: n.data.trim().slice(0, 20), ratio: +ratio.toFixed(2) }); } }
    return out;
  });
  // N-P1-5: every picture is in colour for a finished save and in no colour for an empty one. Dioramas paint lazily, so scroll each into view first.
  const chroma = async () => { const n = await page.locator('canvas.g-diorama').count(); const out = [];
    for (let i = 0; i < n; i++) { const c = page.locator('canvas.g-diorama').nth(i); await c.scrollIntoViewIfNeeded(); await page.waitForTimeout(250);
      out.push(await c.evaluate(cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let best = 0; for (let k = 0; k < d.length; k += 4) { const mx = Math.max(d[k], d[k + 1], d[k + 2]), mn = Math.min(d[k], d[k + 1], d[k + 2]); if (d[k + 3] > 0 && mx - mn > best) best = mx - mn; } return best; })); }
    return out; };
  const ch = await chroma(), pics = ch.length, flat = ch.filter(v => v <= 40).length, colour = ch.filter(v => v > 40).length;
  const picBad = !pics || (full ? flat > 0 : colour > 0);
  console.log(picBad ? 'FAIL' : 'ok  ', `home ${theme} ${full ? 'full' : 'empty'}: ${pics} pictures, ${colour} saturated (chroma over 40), ${flat} grey`);
  if (picBad) fails.push(`pictures ${theme} ${full}`);
  await page.evaluate(() => scrollTo(0, 0));
  let rows = await measure();
  const card = page.locator('.g-collection-card').first();
  if (await card.count()) { await card.click().catch(() => {}); await page.waitForTimeout(700); rows = rows.concat(await measure()); }
  const bad = rows.filter(r => r.ratio < 4.5);
  console.log(bad.length || !rows.length ? 'FAIL' : 'ok  ', `home ${theme} ${full ? 'full' : 'empty'}: ${rows.length} text nodes`, bad.slice(0, 4).map(r => `${r.t}=${r.ratio}`).join('; '));
  if (bad.length || !rows.length) fails.push(`${theme} ${full}`);
  await ctx.close();
}
await b.close();
console.log(fails.length ? `FAILED: ${fails.length}` : 'HOME SHELF CONTRAST OK');
process.exit(fails.length ? 1 : 0);
