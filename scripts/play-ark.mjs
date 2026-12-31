#!/usr/bin/env node
// Plays the whole ark game with real touch taps (Playwright WebKit, devices['iPhone 15']), one tap per control, no retries:
// every control must respond to its FIRST tap. Checks saving and resuming (a reload in stage 3) and the finish screen.
// Needs a dev or preview server:  GAMES_URL=http://localhost:5190 node scripts/play-ark.mjs [--desktop] [--chrome: the phone in Chrome, where WebKit is not installed] [--shots=dir]
import { mkdirSync, readFileSync } from 'node:fs';
import { webkit, chromium, devices } from 'playwright';
import { gate } from './lib/browser-gate.mjs';
import { hitReport } from './lib/hitcheck.mjs';
const base = process.env.GAMES_URL ?? 'http://localhost:5190', desktop = process.argv.includes('--desktop');
const game = (process.argv.find(a => a.startsWith('--game=')) ?? '--game=ark').split('=')[1];
if (!['ark', 'tabernacle', 'temple'].includes(game)) throw new Error(`Unsupported game: ${game}`);
const locale = (process.argv.find(a => a.startsWith('--locale=')) ?? '--locale=en').split('=')[1];
const reduced = process.argv.includes('--reduced'), natural = process.argv.includes('--natural'), tablet = process.argv.includes('--tablet');
const demo = process.argv.includes('--demo');
const shots = (process.argv.find(a => a.startsWith('--shots=')) ?? '').split('=')[1];
if (shots) mkdirSync(shots, { recursive: true });
await gate('play-ark');
const browser = desktop || process.argv.includes('--chrome') ? await chromium.launch({ channel: 'chrome' }) : await webkit.launch();
const ctx = await browser.newContext({ ...(desktop ? { viewport: { width: 1440, height: 900 }, hasTouch: true } : { ...devices['iPhone 15'], viewport: tablet ? { width: 768, height: 1024 } : { width: process.argv.includes('--iphone390') ? 390 : 375, height: process.argv.includes('--short') ? 667 : process.argv.includes('--iphone390') ? 844 : 812 } }), reducedMotion: reduced ? 'reduce' : 'no-preference' });
const page = await ctx.newPage(), errors = [], fails = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(({locale,reduced}) => { if (!sessionStorage.getItem('x')) { localStorage.clear(); sessionStorage.setItem('x', '1'); localStorage.setItem('ydh.locale', locale); localStorage.setItem('yr.prefs.v1', JSON.stringify({ theme: 'light' })); localStorage.setItem('yw.games.v1',JSON.stringify({v:1,settings:{sound:false,assist:false,motion:reduced?'reduced':'full',grid:false},games:{},achievements:{}})); } }, {locale,reduced});
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) fails.push(what); };
const state = () => page.evaluate(() => ({ quest: window.__gameMetrics?.quest, phase: window.__gameMetrics?.phase, completed: window.__game?.state.progress.replay.at(-1)?.quest }));
const tap = async (sel, what) => { await page.locator(sel).first().tap({ timeout: 8000 }); console.log('  tap', what ?? sel); };
const noCover = async what => { const bad = await hitReport(page); check(bad.length === 0, `no control covered or overlapped: ${what}${bad.length ? '\n    ' + bad.join('\n    ') : ''}`); };
// A measure quest puts a number on the handle that is aimed, so a player aims the handle first when the verse names the measures in another order
// (the Chinese Sea reads height, diameter, circumference). The script does what a player does: tap the handle that matches the take.
const gameData = JSON.parse(readFileSync(new URL(`../src/games/data/${game}.json`, import.meta.url), 'utf8'));
const questData = id => gameData.stages.flatMap(st => st.quests).find(q => q.id === id);
const aim = async (id, text) => {
  const q = questData(id), want = q && Object.values(q.takes ?? {}).flat().find(t => text.trim() === t.text.trim() && q.expect?.dims && t.slot in q.expect.dims)?.slot;
  if (!want) return;
  const h = page.locator(`.g-handle[data-slot="${want}"]`);
  if (await h.count() && !(await h.first().getAttribute('class')).split(' ').includes('aim')) { await h.first().tap({ timeout: 4000 }); console.log('  aim', want); await page.waitForTimeout(250); }
};
/** The question that comes after a stage's card: answered by tapping until it is right, then Next. */
const answer = async () => {
  if (!await page.waitForSelector('dialog.ck[open] .ck-choice', { timeout: 1500 }).catch(() => null)) return false;
  for (let i = 0; i < 3 && !await page.locator('.ck-next').isVisible(); i++) { await page.locator('.ck-choice:not([aria-disabled=true])').first().tap(); await page.waitForTimeout(150); }
  await tap('.ck-next', 'question answered'); await page.waitForTimeout(400); return true;
};
const shot = async name => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
await page.goto(`${base}/game-${game}.html`);
await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 });
await page.waitForTimeout(800);
if (demo) {
  let resumedDemo = false;
  await tap('.g-start .g-btn--quiet', 'Watch');
  const deadline = Date.now() + 360000;
  let previous = '';
  while (Date.now() < deadline) {
    const s = await state(), key = `${s.quest}-${s.phase}`;
    if (key !== previous) { await shot(`watch-${key}`); previous = key; }
    if (s.phase === 'finished') break;
    if (s.quest === (game === 'temple' ? 's3.1' : game === 'tabernacle' ? 't3.1' : 'a3.1') && !resumedDemo) {
      resumedDemo = true; await page.reload(); await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, {timeout:120000});
      check((await state()).quest === s.quest, 'watch save resumes at the same quest');
      await tap('.g-start .g-btn--quiet', 'Watch (resume)');
    }
    await page.waitForTimeout(200);
  }
  check((await state()).phase === 'finished', 'self-playing watch reaches the finish without takes or Build taps');
  check(resumedDemo, 'watch save/resume was exercised');
  check(errors.length === 0, 'watch has no console errors');
  await browser.close();
  console.log(fails.length ? fails.join('\n') : 'WATCH OK');
  process.exit(fails.length || errors.length ? 1 : 0);
}
await tap('.g-start .g-btn--go', 'Start');
await page.waitForSelector('.g-card', { timeout: 5000 });
check(true, 'Start -> card on the first tap');
await page.waitForTimeout(600); await noCover('first card');
// camera cluster, roll tab, quest sheet and settings: first-tap checks
if (!desktop && !tablet) { await tap('.g-cam-fab', 'camera button'); check(await page.locator('.g-cam:not(.closed)').count() === 1, 'camera button opens the cluster'); }
await tap('.g-cam button:nth-child(6)', 'cutaway'); check(await page.locator('.g-cam button:nth-child(6)').getAttribute('aria-pressed') === 'true', 'cutaway toggles on');
await tap('.g-cam button:nth-child(6)', 'cutaway'); check(await page.locator('.g-cam button:nth-child(6)').getAttribute('aria-pressed') === 'false', 'cutaway toggles off');
for (let i = 1; i <= 5; i++) await tap(`.g-cam button:nth-child(${i})`, 'camera control ' + i);
if (!desktop && !tablet) { await tap('.g-cam-fab', 'camera button (close)'); check(await page.locator('.g-cam.closed').count() === 1, 'camera button closes the cluster'); }
await tap('.g-roll', 'roll'); await page.waitForTimeout(300); check(await page.locator('.g-card.rolled').count() === 1, 'roll tab rolls the scroll up');
await tap('.g-roll', 'roll'); await page.waitForTimeout(300); check(await page.locator('.g-card.rolled').count() === 0, 'roll tab opens it again');
await tap('.g-prog', 'quest chip'); check(await page.locator('.g-scrim:not([hidden])').count() === 1, 'quest chip opens the sheet'); await tap('.sheet-close', 'close'); check(await page.locator('.g-scrim:not([hidden])').count() === 0, 'close closes it');
await tap('.g-settings', 'settings'); check(await page.locator('.g-scrim:not([hidden])').count() === 1, 'settings opens');
const sw = page.locator('.g-switch').nth(1), was = await sw.getAttribute('aria-checked'); await sw.tap(); check(await sw.getAttribute('aria-checked') !== was, 'a switch flips on its first tap'); await sw.tap();
await tap('.sheet-close'); 
await tap('[data-k=learn]', 'Learn'); check(await page.waitForSelector('.g-scrim:not([hidden])', { timeout: 3000 }).then(() => true, () => false), 'Learn opens on the tap'); await tap('.sheet-close');
// the first take: aria-pressed on the first tap, Undo takes it back
const take0 = page.locator('.take').first();
await take0.tap(); check(await take0.getAttribute('aria-pressed') === 'true', 'a take is taken on its first tap');
await tap('[data-k=undo]', 'Undo'); check(await page.locator('.take').first().getAttribute('aria-pressed') === 'false', 'Undo gives it back on the first tap');
// whole game
let step = 0, resumed = false, last = '';
for (;;) {
  const s = await state();
  if (s.phase === 'finished') break;
  if (++step > 200) { check(false, 'game finishes within 200 steps'); break; }
  if (s.phase === 'title' || await page.locator('.g-start .g-btn--go').count()) { await page.waitForTimeout(800); console.log('  (dev server reloaded the page; continuing from the save)'); await tap('.g-start .g-btn--go', 'Continue'); await page.waitForTimeout(500); continue; }
  const key = `${s.quest}/${s.phase}`;
  if (key !== last) { console.log(key); last = key; }
  const resumeQuest = game === 'temple' ? 's3.1' : game === 'tabernacle' ? 't3.1' : 'a3.1';
  if (s.quest === resumeQuest && !resumed && s.phase === 'playing') { // save and resume
    resumed = true; await page.waitForTimeout(500); await page.reload(); await page.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 });
    await page.waitForTimeout(600); const r = await state(); check(r.quest === resumeQuest, `reload resumes at ${resumeQuest} (got ${r.quest})`);
    await tap('.g-start .g-btn--go', 'Continue'); continue;
  }
  if (s.phase === 'playing') {
    const isWatch = await page.locator('.g-actions .g-btn--quiet').count() && !(await page.locator('[data-k=build]').count());
    await shot(`scene-${s.quest}`);
    if (isWatch) {
      await shot(`play-${s.quest}`);
      if (reduced) { await tap('.g-actions .g-btn--go', 'Next still (watch)'); }
      else if (natural) await page.waitForFunction(q => window.__gameMetrics?.quest !== q || window.__gameMetrics?.phase !== 'playing', s.quest, {timeout:30000});
      else await tap('.g-actions .g-btn--quiet', 'Skip (watch)');
      await page.waitForTimeout(500); await shot(`quest-end-${s.quest}`); continue;
    }
    // On a phone only the active verse card is shown, so the next card's takes appear once the last one is taken: keep tapping the first untaken take until none is left.
    for (let n = 0; n < 24 && await page.locator('.take[aria-pressed=false]').count(); n++) {
      const next = page.locator('.take[aria-pressed=false]').first();
      await aim(s.quest, await next.evaluate(b => { const c = b.cloneNode(true); c.querySelectorAll('.g-edge').forEach(e => e.remove()); return c.textContent ?? ''; }));
      await next.tap({ timeout: 4000 }); await page.waitForTimeout(650);
    }
    await shot(`play-${s.quest}-taken`); await noCover(`${s.quest} after takes`);
    await tap('[data-k=build]', 'Build'); await page.waitForTimeout(500);
    await shot(`quest-end-${s.quest}`);
    const t = await state(); if (t.quest === s.quest && t.phase === 'playing') { console.log('  state at fail', JSON.stringify(await page.evaluate(() => ({ choice: window.__game?.state.choice, misses: window.__game?.state.misses, takes: [...document.querySelectorAll('.take')].map(e => e.getAttribute('aria-pressed') + ':' + e.textContent.slice(0, 20)), ui: document.querySelector('.g-ui')?.className })))); check(false, `Build advanced from ${s.quest}`); }
  } else if (s.phase === 'reveal') {
    if (await page.locator('.g-skip').count()) { await page.waitForTimeout(1500); { const live = await page.evaluate(() => window.__game.scene.mo?.kind ?? ''); await shot(live ? `moment-${s.completed ?? s.quest}` : `timelapse-${s.completed ?? s.quest}`); console.log('  moment state', live || '(time-lapse of the save)'); } if (natural) await page.waitForSelector('.g-moment, .g-finish', {timeout:30000}); else await page.locator('.g-skip').first().tap({ timeout: 2000 }); await page.waitForTimeout(500); }
    await page.waitForSelector('.g-moment, .g-final, .g-skip, .g-finish, .g-actions .g-btn--go', { timeout: 60000 });
    if (await answer()) continue;   // the game goes on by itself after it
    if (await page.locator('.g-moment').count()) { await shot(`end-${s.completed ?? s.quest}`); await noCover('stage card'); await tap('.g-moment .g-btn--go', 'Next'); await page.waitForTimeout(400); }
    else if (await page.locator('.g-final').count()) { await shot('final-card'); check(await page.locator('canvas.game-canvas:visible').count() === 0, 'final card has no scene behind it'); await tap('[data-k=final-next]', 'Next (final card)'); await page.waitForTimeout(400); }
    else if (await page.locator('.g-actions .g-btn--go').count()) { await shot('time-lapse-still-' + step); await tap('.g-actions .g-btn--go', 'Next (time-lapse still)'); await page.waitForTimeout(400); }
    else if (await page.locator('.g-skip').count()) { await page.locator('.g-skip').first().tap({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(600); }
    else await page.waitForTimeout(500);
  } else await page.waitForTimeout(300);
}
await page.waitForSelector('.g-finish', { timeout: 20000 }); await answer();
await shot('finish'); await noCover('finish');
check(await page.locator('.g-finish').count() === 1, 'the finish card shows');
check(resumed, 'save/resume was exercised');
check(!await page.locator('.g-ui').textContent().then(text => /TODO[_-]CONTENT/.test(text)), 'no content placeholder on the finish');
await tap('.g-finish .g-btn--quiet', 'Start again'); check(await page.locator('.g-scrim:not([hidden])').count() === 1, 'Start again asks first');
await browser.close();
console.log(errors.length ? 'CONSOLE ERRORS\n' + errors.join('\n') : 'no console errors');
console.log(fails.length ? `FAILED: ${fails.length}\n${fails.join('\n')}` : 'ALL TAPS OK');
process.exit(fails.length || errors.length ? 1 : 0);
