// Browser checks over a built dist-shell (static server, Chrome). Needs ?walkers=debug, which exposes __walkers.
//   node scripts/verify-walkers-dist.mjs [--out handoff/walkers/shots] [--only ark]
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { cpus, loadavg } from 'node:os';
import { execSync } from 'node:child_process';
const arg = (n, d) => process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d;
const out = arg('--out', 'handoff/walkers/shots'), only = arg('--only', '');
mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join('dist-shell', p);
  if (!existsSync(f) || statSync(f).isDirectory()) f = join('dist-shell', p, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const gate = async () => {
  for (;;) {
    const load = loadavg()[0];
    const free = /free = ([\d.]+)M/.exec(execSync('sysctl vm.swapusage').toString())?.[1] ?? 0;
    if (load < 8 && Number(free) > 500) return;
    console.log('gate wait', load, free); await new Promise(r => setTimeout(r, 60000));
  }
};
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const walks = ['tabernacle', 'temple', 'ark', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage'].filter(w => !only || w === only);

const PLACE = `(c, x, y, z) => { c.parent?.updateMatrixWorld(true); const v = new c.position.constructor(x, y, z); c.parent?.worldToLocal(v); c.position.copy(v); c.updateMatrixWorld(true); }`;
const results = [];
async function open(walk, w, h, locale, query) {
  await gate();
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await context.addInitScript(l => localStorage.setItem('ydh.locale', l), locale);
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/${walk}.html?${query}`, { timeout: 240000 });
  return { context, page, errors };
}
const quick = process.argv.includes('--quick');
const capOnly = process.argv.includes('--captures-only');
for (const walk of capOnly ? [] : walks) for (const [w, h, locale] of quick ? [[1440, 900, 'en']] : [[390, 844, 'zh-Hans'], [1440, 900, 'en'], [390, 844, 'en'], [1440, 900, 'zh-Hans']]) {
  const tag = `${walk}-${w}x${h}-${locale}`;
  const { context, page, errors } = await open(walk, w, h, locale, 'walkers=debug');
  const row = { tag };
  try {
    await page.waitForFunction(() => window.__walkers, null, { timeout: 240000 });
    await page.evaluate(() => window.__walkers.ready);
    await page.waitForFunction(() => document.body.dataset.lightmap && document.body.dataset.lightmap !== '', null, { timeout: 240000 }).catch(() => {});
    row.lightmap = await page.evaluate(() => document.body.dataset.lightmap);
    await page.waitForTimeout(1500);
    // walking: velocity heading vs facing; measured speed vs clip pace; feet lead the body
    row.walk = await page.evaluate(async (PLACE_SRC) => {
      const W = window.__walkers, A = W.actors, s = W.stage;
      const place = eval(PLACE_SRC); { const q = A[0].root.position; place(s.camera, q.x, q.y + 80, q.z); }
      const samples = A.map(() => []);
      const t0 = s.t; let last = -1;
      while (s.t - t0 < 14) {
        await new Promise(r => setTimeout(r, 100));
        if (s.t === last) continue; last = s.t;
        A.forEach((a, k) => samples[k].push({ t: s.t, x: a.root.position.x, z: a.root.position.z, yaw: a.root.rotation.y, act: a.action }));
      }
      return A.map((a, k) => {
        const sm = samples[k]; let walking = 0, headingErr = 0, speeds = [];
        for (let i = 1; i < sm.length; i++) {
          const dx = sm[i].x - sm[i - 1].x, dz = sm[i].z - sm[i - 1].z, dt = sm[i].t - sm[i - 1].t, d = Math.hypot(dx, dz);
          if (dt > 0 && d / dt > 0.1) { walking++; speeds.push(d / dt); let e = Math.atan2(dx, dz) - sm[i].yaw; e = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))); headingErr = Math.max(headingErr, e); }
        }
        return { id: a.spec.id, kind: a.spec.kind, walkingSamples: walking, maxHeadingErrDeg: +(headingErr * 180 / Math.PI).toFixed(1), meanSpeed: speeds.length ? +(speeds.reduce((p, c) => p + c, 0) / speeds.length).toFixed(3) : null, clipPace: +a.speed.toFixed(3) };
      });
    }, PLACE);
    await page.screenshot({ path: join(out, `${tag}-street.png`) });
    // loops from above
    await page.evaluate((PLACE_SRC) => {
      const W = window.__walkers, c = W.stage.camera; const p = W.actors.reduce((v, a) => (v.x += a.root.position.x / W.actors.length, v.z += a.root.position.z / W.actors.length, v), { x: 0, z: 0 });
      const y = Math.max(...W.actors.map(a => a.root.position.y)) + 45;
      const place = eval(PLACE_SRC); place(c, p.x, y, p.z + 0.01); c.lookAt(p.x, y - 45, p.z);
    }, PLACE);
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(out, `${tag}-loops.png`) });
    row.patrolHits = await page.evaluate(() => window.__walkers.validate());
    // proximity
    const lines = await page.evaluate(() => fetch('/data/walker-lines.json').then(r => r.json()));
    const speak = await page.evaluate(async ([PLACE_SRC, lines, locale]) => {
      const W = window.__walkers, c = W.stage.camera, a = W.actors[0], place = eval(PLACE_SRC);
      const bubble = document.querySelector('.walker-bubble'), live = document.querySelector('.walker-announcement');
      const dirs = [[0, 2.5], [2.5, 0], [0, -2.5], [-2.5, 0], [0, 1.8], [1.8, 0], [0, -1.8], [-1.8, 0]];
      const trials = [];
      for (const [dx, dz] of dirs) {
        // freeze its patrol for the test by moving the camera, not the walker
        place(c, a.root.position.x + dx, a.root.position.y + 1.6, a.root.position.z + dz);
        c.lookAt(a.root.position.x, a.root.position.y + 1.5, a.root.position.z);
        const t0 = c.userData.t0 = W.stage.t; while (W.stage.t - t0 < 7 && bubble.hidden) await new Promise(r => setTimeout(r, 100));
        await new Promise(r => setTimeout(r, 500));
        if (!bubble.hidden) {
          const a = W.actors.find(x => lines[x.spec.verse]?.[locale]?.text === bubble.querySelector('p').textContent) ?? W.actors[0];
          const cw = c.getWorldPosition(new c.position.constructor()); const target = Math.atan2(cw.x - a.root.position.x, cw.z - a.root.position.z);
          let e = a.root.rotation.y - target; e = Math.abs(Math.atan2(Math.sin(e), Math.cos(e)));
          const t1 = W.stage.t; while (W.stage.t - t1 < 6) await new Promise(r => setTimeout(r, 100));
          const cw2 = c.getWorldPosition(new c.position.constructor()); const target2 = Math.atan2(cw2.x - a.root.position.x, cw2.z - a.root.position.z);
          let e2 = a.root.rotation.y - target2; e2 = Math.abs(Math.atan2(Math.sin(e2), Math.cos(e2)));
          const settledFacingErrDeg = +(e2 * 180 / Math.PI).toFixed(1), settledAction = a.action, settledHeadTurnDeg = +(a.headTurn * 180 / Math.PI).toFixed(1);
          const r = bubble.getBoundingClientRect();
          return { settledFacingErrDeg, settledAction, settledHeadTurnDeg, shown: true, id: a.spec.id, verse: a.spec.verse, action: a.action, facingErrDeg: +(e * 180 / Math.PI).toFixed(1), text: bubble.querySelector('p').textContent, ref: bubble.querySelector('cite').textContent, live: live.textContent, lang: bubble.lang, fits: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, rect: [r.left, r.top, r.width, r.height].map(Math.round), headTurnDeg: +(a.headTurn * 180 / Math.PI).toFixed(1) };
        }
        trials.push([dx, dz]);
      }
      return { shown: false, trials, state: a.visit };
    }, [PLACE, lines, locale]);
    const exp = lines[speak.verse]?.[locale];
    row.speak = { ...speak, matchesEdition: !!exp && speak.text === exp.text && speak.ref === exp.ref, liveOk: !!exp && speak.live === `${exp.text} ${exp.ref}` };
    await page.screenshot({ path: join(out, `${tag}-speak.png`) });
    // leave
    row.leave = await page.evaluate(async (PLACE_SRC) => {
      const W = window.__walkers, c = W.stage.camera, place = eval(PLACE_SRC); const w = c.getWorldPosition(new c.position.constructor()); place(c, w.x + 14, w.y, w.z);
      const t0 = W.stage.t; while (W.stage.t - t0 < 2) await new Promise(r => setTimeout(r, 100));
      return { bubbleHidden: document.querySelector('.walker-bubble').hidden };
    }, PLACE);
    row.info = await page.evaluate(() => { const s = window.__walkers.stage; s.render(0); return { render: { ...s.renderer.info.render }, memory: { ...s.renderer.info.memory }, stats: { ...window.__walkers.stats } }; });
  } catch (e) { row.error = String(e); }
  row.errors = errors.slice(0, 5);
  results.push(row); console.log(JSON.stringify(row));
  await context.close();
}
// capture determinism: two loads, same pixels
for (const walk of quick ? [] : walks) {
  const hashes = [];
  for (let i = 0; i < 2; i++) {
    const { context, page } = await open(walk, 1440, 900, 'en', 'capture=1&stop=0');
    try {
      await page.waitForFunction(() => document.body.dataset.capture === 'settled', null, { timeout: 240000 });
      await page.waitForTimeout(1500);
      const buf = await page.screenshot({ path: join(out, `${walk}-capture-${i}.png`) });
      hashes.push(createHash('sha256').update(buf).digest('hex').slice(0, 16));
    } catch (e) { hashes.push('ERR ' + e); }
    await context.close();
  }
  const row = { tag: `${walk}-capture`, hashes, deterministic: hashes[0] === hashes[1] && !String(hashes[0]).startsWith('ERR') };
  results.push(row); console.log(JSON.stringify(row));
}
writeFileSync(join(out, `results${only ? '-' + only : ''}${quick ? '-quick' : ''}${capOnly ? '-capture' : ''}.json`), JSON.stringify(results, null, 2));
await browser.close(); server.close();
