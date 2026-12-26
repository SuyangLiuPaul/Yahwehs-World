// Review-protocol screenshots (walks spec §6) for the three part-B walks: temple, palace, Nehemiah.
//
//   node scripts/capture-walks-b-shots.mjs <before|after> [walk ...]
//
// Starts its own Vite dev server on a free port (never 8123), then for each walk and device framing jumps to
// every listed tour stop through the page's own inspectStop() and to the free viewpoints of §6, and writes
// <device>-<walk>-s<NN>-<clean|hud>.png (free views: -<id>-) into $SHOTS_DIR/<phase>/ (default
// /Volumes/androidbuild/cl-world-walks-shots). `clean` hides every DOM layer above the canvas; `hud` keeps it.
// Nehemiah's stops carry -building / -dedication from the stop's state.
// Determinism: the walks animate from performance.now(), so two runs are near-identical, not pixel-identical;
// this harness is for review, the spec's shot=1 flag belongs to the shared tour UI (part A).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';

const phase = process.argv[2] ?? 'before';
const only = process.argv.slice(3);
const root = process.env.SHOTS_DIR ?? '/Volumes/androidbuild/cl-world-walks-shots';
const dir = `${root}/${phase}`;
await mkdir(dir, { recursive: true });

const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const port = Number(process.env.PORT) || await freePort();
if (port === 8123) throw Error('port 8123 is Home Assistant');
const server = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(Error('vite did not start')), 60000);
  server.stdout.on('data', (d) => { if (String(d).includes('Local')) { clearTimeout(t); res(); } });
});

// Free viewpoints, cubits: [x, z, lookX, lookZ, eyeAboveFloor, lookY offset]
const WALKS = {
  temple: { page: 'temple.html', handle: '__temple', stops: [1, 2, 4, 6, 7, 8, 12, 13],
    free: { 'S-A': [3, -20.5, -10, -17.5, 3.7, 4.5], 'S-B': [68, -34, -20, 18, 3.7, 3] } },
  palace: { page: 'palace.html', handle: '__palace', stops: [1, 2, 3, 4, 6, 7, 10, 11, 13],
    free: { 'P-A': [-16, -125, -9, -122.5, 3.7, 0.5], 'P-B': [0, 29.5, 0, -40, 3.7, 0] } },
  nehemiah: { page: 'nehemiah.html', handle: '__nehemiah', stops: [1, 2, 3, 5, 7, 10, 12, 14],
    free: { 'N-A': [-44, 348, -24, 343.5, 3.7, 2], 'N-B': [34, -236, 115, 250, 3.7, 4], 'N-C': 'stop1-other' } },
};
const DEVICES = (process.env.DEVICES ?? 'mac,phone,ipad-p,ipad-l').split(',').map((d) => ({
  mac: { name: 'mac', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { name: 'phone', viewport: { width: 440, height: 956 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true },
  'ipad-p': { name: 'ipad-p', viewport: { width: 1024, height: 1366 }, deviceScaleFactor: 1, hasTouch: true },
  'ipad-l': { name: 'ipad-l', viewport: { width: 1366, height: 1024 }, deviceScaleFactor: 1, hasTouch: true },
}[d]));
const CHROME = (process.env.CHROME ?? 'clean,hud').split(',');

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal'] });
const log = [];
try {
  for (const [walk, W] of Object.entries(WALKS)) {
    if (only.length && !only.includes(walk)) continue;
    for (const dev of DEVICES) {
      const { name, ...opts } = dev;
      const context = await browser.newContext(opts);
      await context.addInitScript(() => localStorage.setItem('ydh.locale', 'en'));
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${port}/${W.page}`, { timeout: 120000 });
      await page.waitForFunction((h) => window[h], W.handle, { timeout: 120000 });
      await page.evaluate((h) => Promise.resolve(window[h].ready), W.handle);
      await page.waitForTimeout(1500);
      const stateOf = async () => page.evaluate((h) => window[h].walkState ?? null, W.handle);
      const shoot = async (tag) => {
        for (const c of CHROME) {
          await page.evaluate((clean) => {
            let s = document.getElementById('__shot_css');
            if (!s) { s = document.createElement('style'); s.id = '__shot_css'; document.head.appendChild(s); }
            s.textContent = clean ? 'body *{visibility:hidden!important} #stage{visibility:visible!important} #view-transition{opacity:0!important}' : '#view-transition{opacity:0!important}';
          }, c === 'clean');
          await page.waitForTimeout(120);
          const st = walk === 'nehemiah' ? await stateOf() : null;
          const file = `${dir}/${name}-${walk}-${tag}${st ? '-' + st : ''}-${c}.png`;
          await page.screenshot({ path: file });
          log.push(file);
        }
      };
      for (const n of W.stops) {
        await page.evaluate(({ h, i }) => { window[h].inspectStop(i); window[h].updateHud?.(); }, { h: W.handle, i: n - 1 });
        await page.waitForTimeout(2000);
        await shoot(`s${String(n).padStart(2, '0')}`);
      }
      for (const [id, v] of Object.entries(W.free)) {
        if (v === 'stop1-other') {
          const ok = await page.evaluate((h) => { const w = window[h]; w.inspectStop(0); if (!w.setWalkState) return false; w.setWalkState('dedication', true); return true; }, W.handle);
          await page.waitForTimeout(2000);
          await shoot(`${id}${ok ? '' : '-nostate'}`);
          continue;
        }
        const [x, z, lx, lz, eye, ly] = v;
        await page.evaluate(({ h, x, z, lx, lz, eye, ly }) => {
          const w = window[h];
          const c = typeof w.CUBIT === 'number' ? w.CUBIT : 0.445;
          w.inspectStop(0);
          const fy = w.floorY ? w.floorY(x * c, z * c) : 0;
          const dx = lx - x, dz = lz - z;
          const yaw = Math.atan2(-dx, -dz);
          const pitch = Math.atan2(ly, Math.hypot(dx, dz));
          w.walker.setPose({ x: x * c, z: z * c, y: fy + eye * c, yaw, pitch });
          w.updateHud?.();
        }, { h: W.handle, x, z, lx, lz, eye, ly });
        await page.waitForTimeout(2000);
        await shoot(id);
      }
      if (errors.length) log.push(`ERRORS ${walk} ${name}: ${errors.join(' | ')}`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.kill();
  await writeFile(`${dir}/capture-log-b.txt`, log.join('\n') + '\n');
}
console.log(`${log.length} shots → ${dir}`);
