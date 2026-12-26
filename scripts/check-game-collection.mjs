#!/usr/bin/env node
// Supervisor browser acceptance: shelves, every card, 44pt hits, modal keyboard/focus, save reload.
// GAMES_URL=http://localhost:5190 node scripts/check-game-collection.mjs
import { webkit, chromium } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
import { hitReport } from './lib/hitcheck.mjs';
await gate('collection');
const base = process.env.GAMES_URL ?? 'http://localhost:5190', failures = [];
let cards = 0, dialogs = 0;
for (const [width, height] of [[390, 844], [375, 667], [375, 812], [768, 1024], [1440, 900]]) {
  const browser = width === 1440 ? await chromium.launch({ channel: 'chrome' }) : await webkit.launch();
  try {
    for (const locale of ['en', 'zh-Hans', 'zh-Hant', 'ru']) {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, deviceScaleFactor: 1 });
      await context.addInitScript(locale => localStorage.setItem('ydh.locale', locale), locale);
      const page = await context.newPage(), tag = `${locale}/${width}x${height}`;
      page.on('pageerror', error => failures.push(`${tag}: ${error.message}`));
      async function shelfScan(where) {
        const shelfCards = page.locator('.g-collection-card');
        for (let i = 0; i < await shelfCards.count(); i++) {
          const card = shelfCards.nth(i); await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(150);
          failures.push(...(await hitReport(page, { scrolls: true })).map(b => `${where}/${tag}/${i}: ${b}`));
          // the card just scrolled to must itself be on screen and hit-testable at its centre
          const reach = await card.evaluate(el => { const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y); return x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight && !!top && (top === el || el.contains(top)); });
          if (!reach) failures.push(`${where}/${tag}/${i}: card not reachable after scrolling to it`);
          if (!await card.getAttribute('aria-label')) failures.push(`${where}/${tag}/${i}: missing label`);
          cards++;
        }
        const card = shelfCards.first(); await card.scrollIntoViewIfNeeded(); await card.click();
        await page.waitForSelector('dialog[data-collection-dialog][open] .g-verse'); dialogs++; await page.waitForTimeout(450);  // let the dialog's entry transition settle
        failures.push(...(await hitReport(page, { scrolls: true })).map(b => `${where}/${tag}/dialog: ${b}`));
        // Native dialog must contain keyboard focus, then restore it to the invoking button.
        /* B4R3 item 17 (R2-P3-2): the dialog opens with its heading focused and no ring on Close */
        { const f = await page.evaluate(() => { const d = document.querySelector('dialog[data-collection-dialog][open]'), a = document.activeElement, c = d?.querySelector('.g-collection-close'), cs = c ? getComputedStyle(c) : null; return { heading: !!a && a.tagName === 'H2' && !!a.closest('dialog[open]'), ring: !!cs && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 }; });
          if (!f.heading) failures.push(`${where}/${tag}: the dialog did not open with its heading focused`); if (f.ring) failures.push(`${where}/${tag}: Close shows a focus ring when the dialog opens`); }
        for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); if (!await page.evaluate(() => !!document.activeElement?.closest('dialog[open]'))) failures.push(`${where}/${tag}: focus escaped dialog`); }
        await page.keyboard.press('Escape'); await page.waitForSelector('dialog[data-collection-dialog]', { state: 'detached' });
        if (!await card.evaluate(el => el === document.activeElement)) failures.push(`${where}/${tag}: opener focus not restored`);
      }
      for (const game of ['ark', 'tabernacle', 'temple']) {
        await page.goto(`${base}/game-${game}.html?game=capture&quest=finish`);
        await page.waitForSelector('.g-finish .g-collection-open', { timeout: 120000 });
        await page.waitForFunction(() => document.getElementById('loading')?.classList.contains('done') ?? true, null, { timeout: 120000 });
        await page.locator('.g-finish .g-collection-open').tap(); await page.waitForSelector('.g-scrim:not([hidden]) .g-collection-card', { timeout: 30000 });
        await shelfScan(game);
        if (await page.locator('.g-scrim:not([hidden]) .sheet-close').count()) await page.locator('.g-scrim:not([hidden]) .sheet-close').tap();
      }
      await page.goto(`${base}/home.html`); await page.waitForSelector('#hm-games-shelf .g-collection-card', { timeout: 120000 });
      await page.evaluate(async () => {
        const { correctChoice, quests } = await import('/src/games/core/state.ts'), { freshSave } = await import('/src/games/core/save.ts');
        const record = freshSave();
        for (const id of ['ark', 'tabernacle', 'temple']) {
          const game = (await import(`/src/games/data/${id}.json`)).default;
          const prefix = quests(game).slice(0, 6);
          record.games[id] = { replay: prefix.map(q => ({ quest: q.id, choice: correctChoice(q, game) })), hints: 0, cardsRead: [], playMs: 0 };
        }
        localStorage.setItem('yw.games.v1', JSON.stringify(record));
      });
      await page.reload();
      await page.waitForFunction(() => document.querySelectorAll('.g-collection h3').length === 3 && [...document.querySelectorAll('.g-collection h3')].every(h => h.textContent.includes('6 / ')));
      await shelfScan('home'); await context.close();
    }
  } finally { await browser.close(); }
}
console.log(JSON.stringify({ cards, dialogs, failures }, null, 2)); process.exitCode = failures.length ? 1 : 0;
