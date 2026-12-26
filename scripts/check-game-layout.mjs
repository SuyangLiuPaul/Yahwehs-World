#!/usr/bin/env node
// No control may overlap or be covered by another, in the ark and the tabernacle, at every size, in every UI state.
//   GAMES_URL=http://localhost:5190 node scripts/check-game-layout.mjs [--game=ark|tabernacle] [--shots=dir]
import { mkdirSync } from 'node:fs';
import { webkit, chromium, devices } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
import { hitReport, verseTapReport, signReport, sheetInsetReport, actionBarReport, finishReport, momentReport, finalReport, bowReport } from './lib/hitcheck.mjs';
import { seedSave } from './lib/seed.mjs';
const base = process.env.GAMES_URL ?? 'http://localhost:5190', only = (process.argv.find(a => a.startsWith('--game=')) ?? '').split('=')[1];
const sizeOnly = (process.argv.find(a => a.startsWith('--size=')) ?? '').split('=')[1];
const langOnly = (process.argv.find(a => a.startsWith('--lang=')) ?? '').split('=')[1];
const shots = (process.argv.find(a => a.startsWith('--shots=')) ?? '').split('=')[1]; if (shots) mkdirSync(shots, { recursive: true });
const SIZES = [['phone-390x844', 390, 844], ['small-375x667', 375, 667], ['phone-375x812', 375, 812], ['tablet-768x1024', 768, 1024], ['tablet-1024x768', 1024, 768], ['landscape-844x390', 844, 390], ['desk-1440x900', 1440, 900]];
const GAMES = { ark: { build: 'a1.1', other: 'a3.1', scroll: 'a4.3', watch: 'a5.2', stage: 'a1.3' }, tabernacle: { build: 't1.1', other: 't3.2', scroll: 't5.4', watch: 't5.5', stage: 't1.2' }, temple: { build: 's1.1', other: 's3.1', scroll: 's4.3', watch: 's6.3', stage: 's1.2' } };
await gate('layout');
const fails = [];
/* B4R3 item 18 (R2-P2-16): the check says what it measured, so a green run that measured nothing is visible. */
const measured = { states: 0, controls: 0, labelSpans: 0, momentRects: 0, finalVerses: 0, finishCards: 0, momentCards: 0, finalCards: 0, bows: 0 };
const tally = async page => { const m = await page.evaluate(() => { const o = { controls: window.__hitControls ?? 0, labelSpans: window.__labelSpans ?? 0, momentRects: window.__momentRects ?? 0, finalVerses: window.__finalVerses ?? 0, bows: window.__bows ?? 0, finishCards: document.querySelector('.g-finish') ? 1 : 0, momentCards: document.querySelector('.g-moment') ? 1 : 0, finalCards: document.querySelector('.g-final') ? 1 : 0 }; window.__hitControls = window.__labelSpans = window.__momentRects = window.__finalVerses = window.__bows = 0; return o; }); measured.states++; for (const k of Object.keys(m)) measured[k] += m[k]; };
for (const [game, q] of Object.entries(GAMES)) {
  if (only && only !== game) continue;
  for (const [label, w, h, locale] of SIZES.flatMap(size => ['en', 'zh-Hans', 'ru'].map(locale => [...size, locale]))) {
    if (sizeOnly && !label.startsWith(sizeOnly)) continue;
    if (langOnly && locale !== langOnly) continue;
    const desk = w >= 1440, b = desk ? await chromium.launch({ channel: 'chrome' }) : await webkit.launch();
    const ctx = await b.newContext({ ...(desk ? { hasTouch: true } : devices['iPhone 15']), viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript(locale => localStorage.setItem('ydh.locale', locale), locale);
    let page = await ctx.newPage(); const fresh = async () => { await page.close(); page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message)); };
    page.on('pageerror', e => console.log('pageerror', e.message));
    const url = `${base}/game-${game}.html`;
    /* B4R1 step 1: a page that has been played saves its own in-memory state on pagehide, which overwrote the next seed on reload (a1.3 came back as a fresh game and Build never revealed the stage). Every open starts on a fresh page. */
    const open = async quest => { await fresh(); await page.goto(url); await seedSave(page, game, quest); await page.reload(); await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 }); await page.waitForTimeout(600); };
    const report = async state => {
      await page.waitForTimeout(700);
      const bad = await hitReport(page), tag = `${game} ${locale} ${label} ${state}`;
      bad.push(...await verseTapReport(page), ...await signReport(page), ...await actionBarReport(page), ...await finishReport(page), ...await momentReport(page), ...await finalReport(page));
      await tally(page);
      if (w <= 430) bad.push(...await sheetInsetReport(page));
      if (w < 768 && h > w) {
        const scroll = await page.evaluate(() => {
          const card = document.querySelector('.g-card'); if (!card || card.matches('.g-card--taps:not(.rolled)')) return null;
          const r = card.getBoundingClientRect(), roll = card.querySelector('.g-roll')?.getBoundingClientRect();
          // Includes both wooden ends and the roll's expanded hit area.
          return (Math.max(r.bottom + 6, roll ? roll.bottom + 8 : 0) - (r.top - 6)) / innerHeight;
        });
        if (scroll !== null && scroll > .4) bad.push(`scroll covers ${(scroll * 100).toFixed(1)}% of viewport (limit 40%)`);
      }
      if (shots) await page.screenshot({ path: `${shots}/${game}-${locale}-${label}-${state}.png` });
      console.log(bad.length ? 'FAIL' : 'ok  ', tag); for (const m of bad) { console.log('       ', m); fails.push(`${tag}: ${m}`); }
    };
    const tap = async sel => {
      try { await page.locator(sel).first().tap({ timeout: 15000 }); return true; }
      catch (e) {
        // Say what covered or replaced the control, so a failure is diagnosable (B4R1 step 1: elementsFromPoint at its centre).
        const why = await page.evaluate(s => { const b = document.querySelector(s); if (!b) return `absent; ui children: ${[...document.querySelector('.g-ui')?.children ?? []].map(c => c.className).join(' / ')}`; const r = b.getBoundingClientRect(); return `covered by ${document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).slice(0, 3).map(n => n.tagName + '.' + n.className).join(' > ')}`; }, sel).catch(() => 'page gone');
        console.log('FAIL', `${game} ${label}: cannot tap ${sel} (${why})`); fails.push(`${game} ${label}: cannot tap ${sel} (${why})`); return false;
      }
    };
    const takeAll = async () => {
      for (let i = 0; i < 50 && await page.locator('.g-card .take[aria-pressed=false]').count(); i++) {
        if (!await tap('.g-card .take[aria-pressed=false]')) break;
        await page.waitForTimeout(300);
      }
    };
    await open(q.build); await report('start');
    await tap('.g-start .g-btn--go'); await page.waitForSelector('.g-card'); await report('playing');
    await takeAll(); await report('taken');
    if (await page.locator('.g-cam-fab').isVisible()) { await tap('.g-cam-fab'); await report('camera-open'); await tap('.g-cam-fab'); }
    await tap('.g-roll'); await report('rolled'); await tap('.g-roll');
    await tap('.g-prog'); await report('quest-sheet'); await tap('.sheet-close');
    await tap('.g-settings'); await report('settings'); await tap('.sheet-close');
    await tap('[data-k=learn]'); await report('learn'); await tap('.sheet-close');
    await open(q.other); await tap('.g-start .g-btn--go'); await page.waitForSelector('.g-card'); await report('other-quest');
    await open(q.scroll); await tap('.g-start .g-btn--go'); await page.waitForSelector('.g-card'); await report('long-scroll');
    await open(q.watch); await tap('.g-start .g-btn--go'); await page.waitForSelector('.g-card, .g-skip'); await report('watch-quest');
    await open(q.stage); await tap('.g-start .g-btn--go'); await page.waitForSelector('.g-card');
    await takeAll(); await tap('[data-k=build]');
    await page.waitForSelector('.g-moment, .g-skip', { timeout: 20000 }).catch(() => { fails.push(`${game} ${locale} ${label}: stage did not reveal`); });
    await report('reveal'); if (await page.locator('.g-skip').count()) { await tap('.g-skip'); await page.waitForSelector('.g-moment', { timeout: 20000 }).catch(() => { fails.push(`${game} ${locale} ${label}: stage card did not open`); }); await report('stage-card'); }
    await open('finish'); await report('finish-or-final');
    await b.close();
  }
}
/* B4R3 items 1 to 3 (R2-P1-3, -4, -5): the three screens the grid above passed while they were cut. A narrow pass, four languages, both
   browsers' engines by size (WebKit for phones and tablets, Chrome for desktop):
     finish      360x740, 375x667, 375x812, 390x844            three games
     stage end   812x375, 667x375, 844x390, 768x1024, 820x1180, 1024x768   three games
     final card  375x812, 768x1024, 1440x900, 812x375, 667x375  tabernacle and temple, light and dark */
const LANGS = ['en', 'zh-Hans', 'zh-Hant', 'ru'];
const NARROW = [
  ...[[360, 740], [375, 667], [375, 812], [390, 844]].map(([w, h]) => ({ kind: 'finish', w, h, games: ['ark', 'tabernacle', 'temple'] })),
  ...[[812, 375], [667, 375], [844, 390]].map(([w, h]) => ({ kind: 'stage-end', w, h, games: ['ark', 'tabernacle', 'temple'] })),
  /* B4R4 item 1 (R3-P1-3): the stage-end card on tablets, upright and on its side */
  ...[[768, 1024], [820, 1180], [1024, 768]].map(([w, h]) => ({ kind: 'stage-end', w, h, games: ['ark', 'tabernacle', 'temple'] })),
  /* B4R4 item 7 (R3-P1-6): the bow in its own quest (a6.4) and on the ark's finish lies inside the safe rectangle */
  ...[[375, 667], [375, 812], [390, 844], [812, 375], [1024, 768], [1440, 900]].flatMap(([w, h]) => ['bow', 'bow-finish'].map(kind => ({ kind, w, h, games: ['ark'] }))),
  ...[[375, 812], [768, 1024], [1440, 900], [812, 375], [667, 375]].flatMap(([w, h]) => [false, true].map(dark => ({ kind: 'final', w, h, dark, games: ['tabernacle', 'temple'] }))),
];
if (!process.argv.includes('--no-narrow')) for (const row of NARROW) for (const game of row.games) for (const locale of LANGS) {
  if (only && only !== game) continue;
  if (langOnly && locale !== langOnly) continue;
  if (sizeOnly && !`${row.w}x${row.h}`.startsWith(sizeOnly) && sizeOnly !== row.kind) continue;
  await gate('layout-narrow');
  const desk = row.w >= 1440, b = desk ? await chromium.launch({ channel: 'chrome' }) : await webkit.launch();
  const ctx = await b.newContext({ ...(desk ? { hasTouch: true } : devices['iPhone 15']), viewport: { width: row.w, height: row.h }, deviceScaleFactor: 1 });
  await ctx.addInitScript(locale => localStorage.setItem('ydh.locale', locale), locale);
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message));
  const tag = `${game} ${locale} ${row.w}x${row.h} ${row.kind}${row.dark ? ' dark' : ''}`, bad = [];
  const query = row.kind === 'bow' ? 'quest=a6.4&moment=bow&t=.999' : row.kind === 'finish' || row.kind === 'bow-finish' ? 'quest=finish' : row.kind === 'stage-end' ? `quest=${GAMES[game].stage}&end=1` : `at=final${row.dark ? '&dark=1' : ''}`;
  await page.goto(`${base}/game-${game}.html?game=capture&${query}`);
  await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 });
  const want = row.kind === 'bow' ? '.g-card' : row.kind === 'finish' || row.kind === 'bow-finish' ? '.g-finish' : row.kind === 'stage-end' ? '.g-moment' : '.g-final';
  await page.waitForSelector(want, { timeout: 20000 }).catch(() => bad.push(`${want} did not open`));
  await page.waitForTimeout(900);
  bad.push(...await hitReport(page), ...await finishReport(page), ...await momentReport(page), ...await finalReport(page));
  if (row.kind === 'bow' || row.kind === 'bow-finish' || (row.kind === 'finish' && game === 'ark')) bad.push(...await bowReport(page));
  if (row.kind === 'final') {
    /* scroll the card to its end: the last line of the last verse must be whole inside the card (the English card ended on a sliced line) */
    bad.push(...await page.evaluate(() => { const body = document.querySelector('.g-final-scroll'), out = []; if (!body) return out; body.scrollTop = body.scrollHeight; const box = body.getBoundingClientRect(), rng = document.createRange(), verses = body.querySelectorAll('.g-verse'), last = verses[verses.length - 1]; if (!last) return ['final card has no verse']; rng.selectNodeContents(last); const rects = [...rng.getClientRects()].filter(r => r.width > 0), end = rects[rects.length - 1]; if (!end) return ['final verse has no text']; if (end.bottom > box.bottom + .5 || end.top < box.top - .5) out.push(`the last line of the final card is cut (${end.top | 0}..${end.bottom | 0} in ${box.top | 0}..${box.bottom | 0})`); return out; }));
  }
  await tally(page);
  if (shots) await page.screenshot({ path: `${shots}/narrow-${game}-${locale}-${row.w}x${row.h}-${row.kind}${row.dark ? '-dark' : ''}.png` });
  console.log(bad.length ? 'FAIL' : 'ok  ', tag); for (const m of bad) { console.log('       ', m); fails.push(`${tag}: ${m}`); }
  await b.close();
}
console.log(`MEASURED: ${measured.states} states; ${measured.controls} controls hit-tested; ${measured.labelSpans} label spans; ${measured.finishCards} finish cards; ${measured.momentCards} stage-end cards (${measured.momentRects} rectangles); ${measured.finalCards} final cards (${measured.finalVerses} verses); ${measured.bows} bows`);
if (!only && !sizeOnly && !langOnly && !process.argv.includes('--no-narrow')) for (const [k, min] of [['controls', 3000], ['labelSpans', 400], ['finishCards', 72], ['momentCards', 72], ['finalCards', 80], ['finalVerses', 80], ['bows', 64]]) if (measured[k] < min) fails.push(`the check measured only ${measured[k]} ${k} (at least ${min} expected): a green run must have looked`);
console.log(fails.length ? `FAILED: ${fails.length}` : 'NO OVERLAPS');
process.exit(fails.length ? 1 : 0);
