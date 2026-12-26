// B4R3 step 4: open each game once in WebKit and Chromium and print every console error, page error and failed request.
import { chromium, webkit } from 'playwright';
const base = process.env.GAMES_URL ?? 'http://127.0.0.1:8794';
let bad = 0;
for (const [bn, type] of [['webkit', webkit], ['chromium', chromium]]) {
  const b = bn === 'chromium' ? await type.launch({ channel: 'chrome' }) : await type.launch();
  for (const g of ['ark', 'tabernacle', 'temple']) for (const q of ['?t=1', '?game=capture&quest=finish']) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }), seen = [];
    p.on('pageerror', e => seen.push('pageerror ' + e.message.slice(0, 200)));
    p.on('console', m => ['error', 'warning'].includes(m.type()) && seen.push(m.type() + ' ' + m.text().slice(0, 200)));
    p.on('response', r => r.status() >= 400 && seen.push(`HTTP ${r.status()} ${r.url()}`));
    await p.goto(`${base}/game-${g}.html${q}`); await p.waitForFunction(() => document.body.dataset.gameReady === 'true', null, { timeout: 120000 }); await p.waitForTimeout(2500);
    console.log(bn, g, q, seen.length ? seen : 'clean'); bad += seen.length; await p.close();
  }
  await b.close();
}
console.log('console findings:', bad);
