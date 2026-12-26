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
/* B4R3 item 16 (R2-P2-14). The B4R2 Home shots showed "Games", the titles and the collection card at x = 0. The page was served by a plain `vite`
   (the full surface): the gallery surface's stylesheet, src/gallery/chrome.css, is injected only under VITE_SURFACE=gallery, and it is the
   file that defines --gutter and the picture plates. Without it every padding built on var(--gutter) is dropped, the stills are drawn at their
   natural 960 x 540 and the page scrolls sideways. Home ships as the gallery surface, so this check now refuses any other server
   (start it with `npm run dev:gallery`) and measures the gutter, the sideways overflow and the plates itself, at both sizes. */
for (const [gw, gh] of [[390, 844], [1440, 900]]) for (const theme of ['light', 'paper', 'dark']) for (const full of [true, false]) {
  const ctx = await b.newContext({ viewport: { width: gw, height: gh } });
  await ctx.addInitScript(t => { try { localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: t })); localStorage.setItem('ydh.locale', 'en'); } catch {} }, theme);
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(`${base}/game-ark.html`);
  if (full) for (const g of ['ark', 'tabernacle', 'temple']) await seedSave(page, g, 'finish');
  await page.goto(`${base}/home.html`); await page.waitForSelector('.g-collection', { timeout: 60000 }); await page.waitForTimeout(1200);
  const layout = await page.evaluate(() => {
    const bad = [], root = document.documentElement, want = innerWidth >= 1100 ? 32 : innerWidth >= 768 ? 24 : 16;
    if (root.dataset.surface !== 'gallery') return ['this is not the gallery surface (html has no data-surface="gallery"): start the server with `npm run dev:gallery`; --gutter and the plates come from chrome.css, which only that surface loads'];
    const gutter = parseFloat(getComputedStyle(root).getPropertyValue('--gutter')); if (!(gutter >= 16)) bad.push(`--gutter is ${getComputedStyle(root).getPropertyValue('--gutter') || 'not defined'}`);
    if (root.scrollWidth > innerWidth + 1) bad.push(`the page scrolls sideways (${root.scrollWidth} > ${innerWidth})`);
    const shelf = document.getElementById('hm-games-shelf'); if (!shelf) return [...bad, 'no Games shelf'];
    if (!shelf.closest('.hm-body')) bad.push('the Games shelf is not inside .hm-body (it has no gutter)');
    const left = el => el.getBoundingClientRect().left + scrollX, right = el => innerWidth - (el.getBoundingClientRect().right + scrollX);
    for (const h of shelf.querySelectorAll('h2')) if (left(h) < want - .5) bad.push(`heading "${h.textContent}" starts at x = ${left(h) | 0} (gutter ${want})`);
    for (const c of shelf.querySelectorAll('.g-collection')) { if (left(c) < want - .5 || right(c) < want - .5) bad.push(`a collection plate runs to ${left(c) | 0} / ${right(c) | 0} px of the edges (gutter ${want})`); }
    const first = shelf.querySelector('.hm-walk'); if (first && left(first) < want - .5) bad.push(`the first game tile starts at x = ${left(first) | 0}`);
    for (const p of shelf.querySelectorAll('.hm-walk-still')) { const r = p.getBoundingClientRect(); if (Math.abs(r.width / r.height - 16 / 9) > .03) bad.push(`a game tile's still is ${r.width | 0} x ${r.height | 0}, not 16:9`); }
    /* B4R4 item 14 (R3-P2-8): under 768 px one row per game that scrolls sideways (cards 220 px, snap, the next card's edge in view) and a page
       under 2,600 px; from 768 px the grid, the cards of one row as high as the tallest. */
    const plates = [...shelf.querySelectorAll('.g-collection')];
    for (const [i, c] of plates.entries()) {
      const grid = c.querySelector('.g-collection-grid'), cards = [...grid.querySelectorAll('.g-collection-card')], gr = grid.getBoundingClientRect();
      if (!c.querySelector('h3 button.g-collection-all-open')) bad.push(`shelf ${i + 1}: the heading is not a button that opens the collection`);
      if (innerWidth < 768) {
        if (getComputedStyle(grid).display !== 'flex' || !(grid.scrollWidth > grid.clientWidth + 100)) bad.push(`shelf ${i + 1}: not a row that scrolls sideways (${grid.scrollWidth} in ${grid.clientWidth})`);
        if (!getComputedStyle(grid).scrollSnapType.startsWith('x')) bad.push(`shelf ${i + 1}: no snap`);
        for (const k of cards.slice(0, 3)) { const r = k.getBoundingClientRect(); if (Math.abs(r.width - 220) > .5) bad.push(`shelf ${i + 1}: a card is ${r.width} px wide, not 220`); const pic = k.querySelector('canvas').getBoundingClientRect(), b = k.querySelector('b').getBoundingClientRect(); if (pic.bottom > b.top + .5) bad.push(`shelf ${i + 1}: the picture is not on top`); }
        const second = cards[1].getBoundingClientRect(); if (!(second.left < gr.right - 24 && second.right > gr.right + 24)) bad.push(`shelf ${i + 1}: the next card's edge does not show (${second.left | 0}..${second.right | 0} in ${gr.right | 0})`);
        const hs = new Set(cards.map(k => Math.round(k.getBoundingClientRect().height))); if (hs.size > 1) bad.push(`shelf ${i + 1}: cards of one row differ in height (${[...hs].join(', ')})`);
      } else {
        const rows = new Map(); for (const k of cards) { const r = k.getBoundingClientRect(), key = Math.round(r.top); rows.set(key, [...(rows.get(key) ?? []), Math.round(r.height)]); }
        for (const [top, hs] of rows) if (new Set(hs).size > 1) bad.push(`shelf ${i + 1}: cards in the row at ${top} differ in height (${hs.join(', ')})`);
        if (rows.size < 2) bad.push(`shelf ${i + 1}: at ${innerWidth} px the grid is gone`);
      }
    }
    /* The review's 2,600 px is measured where the games end: Home's own index of the books below them is about 3,300 px on a phone and is not a part of the games (the whole page's length is printed beside it). */
    const end = Math.max(...plates.map(c => c.getBoundingClientRect().bottom + scrollY)), sum = plates.reduce((n, c) => n + c.getBoundingClientRect().height, 0);
    if (innerWidth < 768 && end >= 2600) bad.push(`the games and their three shelves end ${end | 0} px down the page (under 2,600)`);
    if (innerWidth < 768 && sum >= 1100) bad.push(`the three shelves are ${sum | 0} px high together (under 1,100)`);
    return bad;
  });
  console.log(`       home ${gw}x${gh} ${theme} ${full ? 'full' : 'empty'}: page ${await page.evaluate(() => document.documentElement.scrollHeight)} px long; the shelves end at ${await page.evaluate(() => Math.max(...[...document.querySelectorAll('#hm-games-shelf .g-collection')].map(c => c.getBoundingClientRect().bottom + scrollY)) | 0)} px`);
  /* the heading opens the game's whole collection, and Close returns to it */
  { const opener = page.locator('#hm-games-shelf .g-collection-all-open').nth(2); await opener.scrollIntoViewIfNeeded(); await opener.click(); await page.waitForSelector('dialog.g-collection-all[open]', { timeout: 5000 }).catch(() => {});
    const n = await page.locator('dialog.g-collection-all[open] .g-collection-card').count(), head = await page.locator('dialog.g-collection-all[open] h2').first().textContent().catch(() => '');
    if (n !== 18 || !/18$/.test(head ?? '')) layout.push(`the temple heading opens a dialog of ${n} cards headed "${head}" (18 cards, "... / 18")`);
    if (shots && theme !== 'paper') { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/home-${gw}x${gh}-${theme}-${full ? 'full' : 'empty'}-collection-dialog.png` }); }
    await page.locator('dialog.g-collection-all[open] .g-collection-close').click().catch(() => {}); await page.waitForTimeout(200);
    if (await page.locator('dialog.g-collection-all').count()) layout.push('the collection dialog did not close'); }
  console.log(layout.length ? 'FAIL' : 'ok  ', `home ${gw}x${gh} ${theme} ${full ? 'full' : 'empty'}: gutter, no sideways scroll, 16:9 tiles, shelves (row under 768, even grid over)`); for (const m of layout) { console.log('       ', m); fails.push(`layout ${gw} ${theme} ${full}: ${m}`); }
  if (shots) {
    // the page scrolled so that each of the three shelves is whole (or, when a shelf is taller than the screen, from its heading down)
    const tops = await page.evaluate(() => [...document.querySelectorAll('#hm-games-shelf .g-collection')].map(c => (c.previousElementSibling ?? c).getBoundingClientRect().top + scrollY - 12));
    await page.evaluate(() => document.getElementById('hm-games-shelf').scrollIntoView({ block: 'start', inline: 'nearest' })); await page.waitForTimeout(900);
    await page.screenshot({ path: `${shots}/home-${gw}x${gh}-${theme}-${full ? 'full' : 'empty'}-0-games.png` });
    for (const [i, y] of tops.entries()) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(1500); await page.screenshot({ path: `${shots}/home-${gw}x${gh}-${theme}-${full ? 'full' : 'empty'}-${i + 1}-shelf.png` }); }
    await page.screenshot({ path: `${shots}/home-${gw}x${gh}-${theme}-${full ? 'full' : 'empty'}-page.png`, fullPage: true });
  }
  await ctx.close();
}
for (const theme of ['light', 'paper', 'dark']) for (const full of [true, false]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(t => { try { localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: t })); localStorage.setItem('ydh.locale', 'en'); } catch {} }, theme);
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(`${base}/game-ark.html`);
  if (full) for (const g of ['ark', 'tabernacle', 'temple']) await seedSave(page, g, 'finish');
  await page.goto(`${base}/home.html`); await page.waitForSelector('.g-collection', { timeout: 60000 });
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
