// LS-9 frames (round 6 phase B3 capture, review section 8 item 12): the stop turned by capture.ts's `yaw` hook (degrees) and the path midpoint
// before it (`midpoint=1`), at tabernacle 7, 11 and temple 7, 10. Debug only.
//   node scripts/walk-ls9.mjs <outDir> [--port 8793] [--engines wk-desk,cr-desk,wk-phone,cr-phone] [--yaws -30,30]
// Files: <outDir>/<engine>-<walk>-<NN>-yaw<deg>.png and <engine>-<walk>-<NN>-mid.png
import { webkit, chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const argv = process.argv.slice(2);
const OUT = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i < 0 ? d : argv[i + 1]; };
const PORT = opt('port', '8793');
const engines = opt('engines', 'wk-desk,cr-desk').split(',');
const yaws = opt('yaws', '-30,30').split(',').map(Number);
mkdirSync(OUT, { recursive: true });
const JOBS = [['tabernacle', 7], ['tabernacle', 11], ['temple', 7], ['temple', 10]];
for (const eng of engines) {
  const chrome = eng.startsWith('cr'), phone = eng.endsWith('-phone');
  const b = await (chrome ? chromium : webkit).launch(chrome ? { channel: 'chrome', headless: true } : {});
  const p = await b.newPage({ viewport: phone ? { width: 375, height: 812 } : { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  for (const [w, s] of JOBS) {
    const nn = String(s).padStart(2, '0');
    const variants = [...yaws.map((y) => [`yaw${y}`, `&yaw=${y}`]), ['mid', '&midpoint=1']];
    for (const [tag, q] of variants) {
      await p.goto(`http://localhost:${PORT}/${w}.html?capture=1&stop=${s}${phone ? '&tier=phone' : ''}${q}`);
      let ok = false;
      for (let a = 0; a < 2 && !ok; a++) ok = await p.waitForSelector('body[data-capture=settled]', { state: 'attached', timeout: a ? 240000 : 90000 }).then(() => true, () => false);
      if (!ok) { console.log(eng, w, s, tag, 'not settled'); continue; }
      await p.waitForTimeout(2000);
      await p.screenshot({ path: `${OUT}/${eng}-${w}-${nn}-${tag}.png` });
      console.log(eng, w, s, tag, 'ok');
    }
  }
  await b.close();
}
