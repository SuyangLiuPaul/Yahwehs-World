// Lamp-off A/B (round 6 A2b item 1; ROUND6-PHASEA2-REVIEW section 2, R2 "method change accepted"): the direct test of the church rule that
// nothing from the Holy Place lamps reaches a veil, the Most Holy Place or the oracle. Each stop is loaded once, shot with the lamp term on,
// then with `__stage.WALK_ENV.lampN = 0` on the SAME page and pose, and the two PNGs are compared by scripts/walk-lamp-off.py:
//   - veil stops (tabernacle 9, 10; temple 8, 9): per-block luma ratio on 3x3 blocks of the veil and max per-channel difference there;
//   - Most Holy Place stops (tabernacle 11, temple 10): max per-channel difference over the whole image.
// Pass is max 1/255 (the final pass's dither) in both. --mask-incense hides the incense wisps (they drift between two shots and are lit by the
// lamps, as smoke before the veil should be) in both shots, to show that a larger difference at temple 9 is the incense and nothing else.
// Exit code 1 when a veil or Most Holy Place stop fails; the plain run holds the incense phase fixed for both frames.
//   node scripts/walk-lamp-off.mjs <outDir> [--port 8793] [--engines cr-desk,wk-desk] [--stops tabernacle:9,10,11;temple:8,9,10] [--mask-incense]
// Files: <outDir>/<engine>-{on,off}-<walk>-<NN>.png (with --mask-incense: {onm,offm}); the numbers go to stdout and <outDir>/lamp-off.txt.
// Needs the dev server (`VITE_SURFACE=gallery npx vite --port 8793 --strictPort`): __stage is a dev / capture hook.
import { webkit, chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const argv = process.argv.slice(2);
const OUT = argv[0];
if (!OUT || OUT.startsWith('--')) { console.error('usage: node scripts/walk-lamp-off.mjs <outDir> [--port N] [--engines a,b] [--stops walk:n,n;walk:n] [--mask-incense]'); process.exit(2); }
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i < 0 ? d : argv[i + 1]; };
const PORT = opt('port', '8793');
const MASK = argv.includes('--mask-incense');
const engines = opt('engines', 'cr-desk,wk-desk').split(',');
const stops = opt('stops', 'tabernacle:9,10,11;temple:8,9,10').split(';').flatMap((s) => { const [w, l] = s.split(':'); return l.split(',').map((n) => [w, Number(n)]); });
const SETS = {
  'wk-phone': [webkit, { width: 375, height: 812 }, '&tier=phone', false],
  'cr-phone': [chromium, { width: 375, height: 812 }, '&tier=phone', true],
  'wk-desk': [webkit, { width: 1440, height: 900 }, '', false],
  'cr-desk': [chromium, { width: 1440, height: 900 }, '', true],
};
mkdirSync(OUT, { recursive: true });
let failed = 0;
for (const eng of engines) {
  const [launcher, vp, tier, chrome] = SETS[eng];
  const b = await launcher.launch(chrome ? { channel: 'chrome', headless: true } : {});
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2 });
  for (const [w, s] of stops) {
    let ok = false;
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      await p.goto(`http://localhost:${PORT}/${w}.html?capture=1&wisp=2&stop=${s}${tier}`);
      ok = await p.waitForSelector('body[data-capture=settled]', { state: 'attached', timeout: attempt ? 240000 : 90000 }).then(() => true, () => false);
    }
    if (!ok) { console.log(eng, w, s, 'not settled'); failed++; continue; }
    await p.waitForTimeout(2500);
    const n = await p.evaluate((mask) => {
      const st = globalThis.__stage;
      if (mask) st.stage.scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) if (/incense wisp/i.test(m.name ?? '')) o.visible = false; });
      return st.WALK_ENV.lampN;
    }, MASK);
    const nn = String(s).padStart(2, '0'), tag = MASK ? 'm' : '';
    if (MASK) await p.waitForTimeout(600);
    await p.screenshot({ path: `${OUT}/${eng}-on${tag}-${w}-${nn}.png` });
    await p.evaluate(() => { globalThis.__stage.WALK_ENV.lampN = 0; });
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${OUT}/${eng}-off${tag}-${w}-${nn}.png` });
    console.log(eng, w, s, `lampN ${n} -> 0`, n > 0 ? '' : 'FAIL: the lamp term was already off');
    if (!(n > 0)) failed++;
  }
  await b.close();
}
try {
  execFileSync('python3', ['-I', fileURLToPath(new URL('./walk-lamp-off.py', import.meta.url)), OUT, ...(MASK ? ['--mask'] : [])], { stdio: 'inherit' });
} catch { failed++; }
process.exit(failed ? 1 : 0);
