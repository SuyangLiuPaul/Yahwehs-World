// Round 6 capture protocol (ROUND6-SPEC section 3, P2-18): four sets, both engines at both sizes, deviceScaleFactor 2.
//   node scripts/zz-audit.mjs <outDir> [--walks tabernacle,temple] [--engines wk-phone,cr-phone,wk-desk,cr-desk]
//        [--stops 10,11] [--port 8793] [--gate 0] [--idpass]
// --idpass (round 6 B5 K5): after each shot, switch the page to its debug ID pass (cherubim white, the rest black; capture.ts idPass) and save
// <engine>-<walk>-<NN>-id.png beside it, for scripts/walk-mask-iou.py. Only temple and tabernacle pages have the hook.
// --gate N: wait up to N times 30 s before a shot for the machine's load average to fall below 10. Default 0 (no wait): the report of phase A said
// 'off by default' while this file said 6; now they agree, and the value used is the first line of <outDir>/capture.log and of the console.
// Files: <outDir>/<engine>-<walk>-<NN>.png ; the log line per shot is engine, walk, stop, data-lightmap value.
// Any `mismatch` or page error fails the run (exit 1). Nehemiah's two states follow the stop (building 0-5, dedication 6+), so the
// plain run covers both; the ark storm variant has no URL hook (no capture of it yet).
import { webkit, chromium } from 'playwright';
import { execSync } from 'node:child_process';
import { mkdirSync, appendFileSync } from 'node:fs';
const argv = process.argv.slice(2);
const OUT = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i < 0 ? d : argv[i + 1]; };
const PORT = opt('port', '8793');
const ALL = { tabernacle: 12, temple: 13, ark: 15, palace: 13, nehemiah: 14 };
const want = opt('walks', Object.keys(ALL).join(',')).split(',');
const stopsOnly = opt('stops', '') ? opt('stops', '').split(',').map(Number) : null;
const engines = opt('engines', 'wk-phone,cr-phone,wk-desk,cr-desk').split(',');
const SETS = {
  'wk-phone': [webkit, { width: 375, height: 812 }, '&tier=phone', false],
  'cr-phone': [chromium, { width: 375, height: 812 }, '&tier=phone', true],
  'wk-desk': [webkit, { width: 1440, height: 900 }, '', false],
  'cr-desk': [chromium, { width: 1440, height: 900 }, '', true],
};
const IDPASS = argv.includes('--idpass');
const GATE = Number(opt('gate', '0'));   // load-average waits of 30 s before a shot (0 = none)
const gate = () => { for (let n = 0; n < GATE; n++) { const l = parseFloat(execSync('sysctl -n vm.loadavg').toString().split(' ')[1]); if (l < 10) return; execSync('sleep 30'); } };
mkdirSync(OUT, { recursive: true });
const log = (...a) => { const line = a.join(' '); console.log(line); appendFileSync(`${OUT}/capture.log`, line + '\n'); };
log(`gate: ${GATE} (load-average waits of 30 s before a shot; 0 = none) port ${PORT} engines ${engines.join(',')} walks ${want.join(',')}`);
let failed = 0;
for (const eng of engines) {
  const [launcher, vp, tier, chrome] = SETS[eng];
  const b = await launcher.launch(chrome ? { channel: 'chrome', headless: true } : {});
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2 });
  let pageErr = '';
  p.on('pageerror', (e) => { pageErr += String(e).slice(0, 200) + ' | '; });
  const jobs = [];
  for (const w of want) for (let s = 0; s < ALL[w]; s++) if (!stopsOnly || stopsOnly.includes(s)) jobs.push([w, s, '', `${OUT}/${eng}-${w}-${String(s).padStart(2, '0')}.png`]);
  for (const [w, s, q, path] of jobs) {
    gate(); pageErr = '';
    // state 'attached': <body> is not 'visible' to Playwright, and the default wait always ran to its timeout.
    // One reload when a page does not settle in 90 s.
    for (let attempt = 0; attempt < 2; attempt++) {
      await p.goto(`http://localhost:${PORT}/${w}.html?capture=1&stop=${s}${tier}${q}${IDPASS ? '&idpass=1' : ''}`);
      const ok = await p.waitForSelector('body[data-capture=settled]', { state: 'attached', timeout: attempt ? 240000 : 90000 }).then(() => true, () => false);
      if (ok) break;
      if (attempt) pageErr += 'not-settled | ';
    }
    await p.waitForTimeout(2500);
    const lm = await p.evaluate(() => document.body.dataset.lightmap ?? '');
    await p.screenshot({ path });
    if (IDPASS && (w === 'temple' || w === 'tabernacle')) {
      const n = await p.evaluate(() => (window.__idPass ? window.__idPass() : -1));
      if (n < 0) { pageErr += 'no-idpass-hook | '; } else { await p.waitForTimeout(1500); await p.screenshot({ path: path.replace(/\.png$/, '-id.png') }); }
    }
    const bad = lm === 'mismatch' || pageErr;
    if (bad) failed++;
    log(eng, w, s, q.replace('&variant=', 'v:'), lm, bad ? `FAIL ${pageErr}` : '');
  }
  await b.close();
}
process.exit(failed ? 1 : 0);
