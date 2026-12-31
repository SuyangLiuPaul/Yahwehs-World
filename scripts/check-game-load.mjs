// What Paul sees when he opens the temple again: a game saved halfway, the plain page (no capture route), a processor four times slower,
// and a picture every few tenths of a second until it is playable.
import { mkdirSync } from 'node:fs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
await locked('savedLoad', async () => {
  const b = await launch();
  const { ctx, page, finger, wait, middle } = await phone(b, { width: 393, height: 852, locale: 'zh-Hans' });
  // play six quests for real, so the save is the game's own
  await page.goto('http://127.0.0.1:5198/game-temple.html'); await ready(page); await wait(800);
  await page.locator('.g-start .g-btn--go').click({ force: true }).catch(() => {});
  for (let i = 0; i < 60; i++) {
    const st = await page.evaluate(() => ({ at: window.__game?.state.at, phase: window.__game?.state.phase, left: document.querySelectorAll('.g-card .take[aria-pressed=false]').length,
      build: !!document.querySelector('[data-k=build]'), skip: !!document.querySelector('.g-skip'), moment: !!document.querySelector('.g-moment .g-btn--go') }));
    if ((st.at ?? 0) >= 6 && st.phase === 'playing') break;
    if (st.skip) { await page.locator('.g-skip').click({ force: true }); await wait(1100); continue; }
    if (st.moment) { await page.locator('.g-moment .g-btn--go').click({ force: true }); await wait(1100); continue; }
    if (st.left) { await finger.tap(await middle('.g-card .take[aria-pressed=false]')); await wait(800); continue; }
    if (st.build) { await page.locator('[data-k=build]').click({ force: true }); await wait(1300); continue; }
    await wait(600);
  }
  const save = await page.evaluate(() => localStorage.getItem('yw.games.v1'));
  console.log('saved at quest', await page.evaluate(() => window.__game.state.at), '— save is', save?.length, 'bytes');
  const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:5198/game-temple.html', { waitUntil: 'commit' });
  for (const at of [300, 700, 1200, 2000, 3000, 4000]) {
    while (Date.now() - t0 < at) await wait(40);
    await page.screenshot({ path: `${out}/saved-${at}.png` });
    const v = await page.evaluate(() => ({ ready: document.body.dataset.gameReady === 'true', veil: !!document.querySelector('#loading:not(.done)'), op: document.querySelector('#loading') ? getComputedStyle(document.querySelector('#loading')).opacity : 'gone' }));
    console.log(`${at} ms: playable ${v.ready}, white veil still there ${v.veil}, veil opacity ${v.op}`);
  }
  /* Do not report the time at this point: the loop above has already waited four seconds. The first "playable true" line is the answer. */
  console.log('the first line above that says playable true is when the game could be played, from a save, with the processor four times slower');
  await ctx.close(); await b.close();
});
