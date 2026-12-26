// Automated visual QA of the walks, first version (tech roadmap 2026-11-23 §8, step 9 of the 1.0 plan).
//
//   node scripts/walk-qa.mjs --url http://127.0.0.1:PORT [--walks …] [--tiers desktop,phone] [--out docs/evidence/walks/qa.json]
//
// For every review viewpoint (scripts/lib/walk-views.mjs: 54 views), in shot mode:
//   black void      connected regions of pixels with max(r,g,b) < 6: fail when the largest is > 0.3 % of the frame at an
//                   exterior view, > 45 % at an interior one (the oracle and the Most Holy Place: 70 %)
//   blown           pixels with every channel ≥ 250: fail above 1.5 % of the frame
//   figures         at tour stops, inside the frame: a robed figure nearer than 10 m to the camera, a lite figure nearer than 6 m, an animal
//                   nearer than 12 m
//   camera inside   six rays from the camera against the static geometry: any hit nearer than 0.3 m
//   blank frame     the frame's luma standard deviation under 12 (sRGB): a wall or a slope against the lens
//   pitch           at eye-level tour stops (camera < 2.6 m above its floor): |pitch| > 8°
//   shafts          any mesh named "Light shaft" (none in 1.0)
// Waivers: scripts/lib/walk-qa-waivers.json, { "<walk>/<view>/<check>": "reason" }. Exits non-zero on an unwaived fail.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { VIEWS } from './lib/walk-views.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:5391');
const WALKS = arg('--walks', Object.keys(VIEWS).join(',')).split(',');
const TIERS = arg('--tiers', 'desktop,phone').split(',');
const OUT = arg('--out', 'docs/evidence/walks/qa.json');
const WAIVERS = existsSync('scripts/lib/walk-qa-waivers.json') ? JSON.parse(readFileSync('scripts/lib/walk-qa-waivers.json', 'utf8')) : {};
const DEV = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true },
};

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const rows = [];
let fails = 0;
try {
  for (const tier of TIERS) for (const walk of WALKS) {
    const W = VIEWS[walk];
    const ctx = await browser.newContext(DEV[tier]);
    await ctx.addInitScript(() => { try { localStorage.setItem('ydh.locale', 'en'); } catch { /* */ } });
    const page = await ctx.newPage();
    await page.goto(`${URL0}/${W.page}?shot=1&tier=${tier}`, { timeout: 240000 });
    await page.waitForFunction((h) => window[h] && window.__stage, W.handle, { timeout: 240000 });
    await page.evaluate((h) => Promise.all([window[h].ready, window[h].materialsReady, window.__stage.ready]), W.handle);
    const jobs = [];
    for (const s of W.stops) jobs.push({ view: `s${String(s).padStart(2, '0')}`, stop: s - 1 });
    for (const [k, v] of Object.entries(W.free)) jobs.push({ view: k, free: v });
    for (const s of W.storm ?? []) jobs.push({ view: `s${String(s).padStart(2, '0')}-storm`, stop: s - 1, storm: true });
    for (const job of jobs) {
      await page.evaluate(({ h, job }) => {
        const w = window[h];
        if (w.setAtmosphere) w.setAtmosphere(job.storm ? 'storm' : 'dawn');
        w.inspectStop(job.free?.stop ?? job.stop ?? 0);
        if (job.free?.state && w.setWalkState) w.setWalkState(job.free.state, true);
        else if (job.free && job.free.x !== undefined) {
          const c = w.CUBIT, f = job.free;
          const ground = w.floorY ? w.floorY(f.x * c, f.z * c) : 0;
          w.walker.setPose({ x: f.x * c, z: f.z * c, y: (Number.isFinite(ground) ? ground : 0) + f.y * c,
            yaw: Math.atan2(-(f.at.x - f.x), -(f.at.z - f.z)), pitch: f.pitch ?? (f.lookUp ? Math.atan2(f.lookUp, Math.hypot(f.at.x - f.x, f.at.z - f.z)) : 0) });
        }
      }, { h: W.handle, job });
      await page.evaluate(() => window.__stage.shotAt(2));
      await page.waitForTimeout(250);
      await page.evaluate(() => window.__stage.settle());
      await page.waitForTimeout(100);
      const r = await page.evaluate(({ h, isStop }) => {
        const S = window.__stage.stage, T = window.__stage.THREE, w = window[h];
        S.render(0);
        // pixels: the canvas (preserveDrawingBuffer in shot mode), downsampled to 160 px wide
        const src = S.renderer.domElement, W0 = 160, H0 = Math.round(160 * src.height / src.width);
        const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0;
        const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, W0, H0);
        const px = g.getImageData(0, 0, W0, H0).data;
        const dark = new Uint8Array(W0 * H0); let blown = 0;
        for (let i = 0; i < W0 * H0; i++) {
          const R = px[i * 4], G = px[i * 4 + 1], B = px[i * 4 + 2];
          if (Math.max(R, G, B) < 6) dark[i] = 1;
          if (R >= 250 && G >= 250 && B >= 250) blown++;
        }
        let biggest = 0; const seen = new Uint8Array(W0 * H0); const stack = [];
        for (let i = 0; i < W0 * H0; i++) {
          if (!dark[i] || seen[i]) continue;
          let n = 0; stack.push(i); seen[i] = 1;
          while (stack.length) { const k = stack.pop(); n++; const x = k % W0, y = (k / W0) | 0;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W0 || yy >= H0) continue; const kk = yy * W0 + xx; if (dark[kk] && !seen[kk]) { seen[kk] = 1; stack.push(kk); } } }
          biggest = Math.max(biggest, n);
        }
        const cam = S.camera; cam.updateMatrixWorld();
        const pos = new T.Vector3().setFromMatrixPosition(cam.matrixWorld);
        const fwd = new T.Vector3(0, 0, -1).transformDirection(cam.matrixWorld);
        // camera inside geometry: six rays
        // double-sided for the test: from inside a closed solid every face points away (Nehemiah s14 stood in a wall)
        const ray = new T.Raycaster(); let nearHit = Infinity;
        const sides = []; for (const r0 of S.statics) r0.traverse((o) => { const m = o.material; if (o.isMesh && m && !Array.isArray(m)) { sides.push([m, m.side]); m.side = T.DoubleSide; } });
        for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
          ray.set(pos, new T.Vector3(...d)); ray.far = 0.3;
          const hit = ray.intersectObjects(S.statics, true).find((x) => x.object.visible && !(x.object.material && x.object.material.transparent));
          if (hit) nearHit = Math.min(nearHit, hit.distance);
        }
        // and under the ground: the walk's own floor function above the eye (Nehemiah s02 looked out of a slope)
        if (w.floorY) { const f = w.floorY(pos.x, pos.z); if (Number.isFinite(f) && f > pos.y - 0.3) nearHit = Math.min(nearHit, 0); }
        for (const [m, sd] of sides) m.side = sd;
        // a blank frame: almost no contrast anywhere (a wall or a slope a few centimetres off the lens)
        let sum = 0, sum2 = 0;
        for (let i = 0; i < W0 * H0; i++) { const L = 0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]; sum += L; sum2 += L * L; }
        const mean = sum / (W0 * H0), lumaStd = Math.sqrt(Math.max(0, sum2 / (W0 * H0) - mean * mean));
        // figures
        let robed = Infinity, lite = Infinity, animal = Infinity;
        const v = new T.Vector3();
        // only what the frame shows: a figure behind the camera or off to the side is not "too close in the picture"
        cam.updateProjectionMatrix();
        const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        const inFrame = (p) => frustum.containsPoint(new T.Vector3(p.x, p.y + 0.9, p.z));
        S.scene.traverse((o) => {
          if (!o.visible) return;
          if (o.members && o.name && o.name.startsWith('Robed figures')) {
            o.updateMatrixWorld();
            for (const m of o.members) { v.copy(m.pos).applyMatrix4(o.matrixWorld); if (inFrame(v)) robed = Math.min(robed, Math.hypot(v.x - pos.x, v.z - pos.z)); }
          }
          if (o.name && (o.name.startsWith('People') || o.name === 'Priests' || o.name === 'Family')) for (const c of o.children) { c.getWorldPosition(v); if (inFrame(v)) lite = Math.min(lite, Math.hypot(v.x - pos.x, v.z - pos.z)); }
          if (o.name && /^(Flock|Donkey|Sheep|Mules|Ass|Oxen|Goat|Animals)/.test(o.name)) for (const c of o.children) { c.getWorldPosition(v); if (inFrame(v)) animal = Math.min(animal, Math.hypot(v.x - pos.x, v.z - pos.z)); }
        });
        let shafts = 0; S.scene.traverse((o) => { if (o.name === 'Light shaft') shafts++; });
        const floor = w.floorY ? w.floorY(pos.x, pos.z) : 0;
        return {
          zone: S.zone.name, interior: S.zone.fog === false,
          voidShare: biggest / (W0 * H0), blownShare: blown / (W0 * H0),
          robed, lite, animal, nearHit, shafts, lumaStd,
          pitch: Math.asin(Math.max(-1, Math.min(1, fwd.y))) * 180 / Math.PI,
          eyeLevel: isStop && pos.y - floor < 2.6,
        };
      }, { h: W.handle, isStop: !job.free });
      const sacred = ['oracle', 'most-holy'].includes(r.zone);
      const checks = {
        'black void': r.voidShare > (sacred ? 0.7 : r.interior ? 0.45 : 0.003),
        blown: r.blownShare > 0.015,
        figures: !job.free && (r.robed < 10 || r.lite < 6 || r.animal < 12),
        'camera inside': r.nearHit < 0.3,
        'blank frame': r.lumaStd < 12,
        pitch: r.eyeLevel && Math.abs(r.pitch) > 8,
        shafts: r.shafts > 0,
      };
      const failed = Object.entries(checks).filter(([, bad]) => bad).map(([k]) => k);
      const unwaived = failed.filter((k) => !WAIVERS[`${walk}/${job.view}/${k}`]);
      fails += unwaived.length;
      rows.push({ tier, walk, view: job.view, ...r, failed, waived: failed.filter((k) => WAIVERS[`${walk}/${job.view}/${k}`]) });
      const f = (x) => (Number.isFinite(x) ? x.toFixed(1) : '—');
      console.log(`${unwaived.length ? 'FAIL' : failed.length ? 'waiv' : 'ok  '} ${tier.padEnd(7)} ${walk.padEnd(10)} ${job.view.padEnd(14)} void ${(r.voidShare * 100).toFixed(1)}% blown ${(r.blownShare * 100).toFixed(2)}% robed ${f(r.robed)} lite ${f(r.lite)} animal ${f(r.animal)} pitch ${r.pitch.toFixed(1)}°${failed.length ? '  ← ' + failed.join(', ') : ''}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString().slice(0, 10), rows }, null, 1));
console.log(fails ? `\n${fails} unwaived QA fail(s) — ${OUT}` : `\nwalk QA: no unwaived fail — ${OUT}`);
process.exit(fails ? 1 : 0);
