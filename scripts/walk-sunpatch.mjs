// Does every sun patch land where the sun says it should? (tech roadmap 2026-11-23 §1.5; owner, 11-23: "light must land
// on the surfaces".)
//
//   node scripts/walk-sunpatch.mjs --url http://127.0.0.1:PORT [--walks tabernacle,temple,ark,palace] [--tiers desktop,phone]
//                                  [--out docs/evidence/walks/sunpatch.json]
//
// For each opening a walk registers (stage.registerOpening: the tabernacle's door, the temple's door and windows, the
// palace's clerestories and throne-hall windows, the ark's door and light opening):
//   PREDICT  a 7 × 7 grid on the opening and a ring of 24 points 0.3 m outside it are cast along the sunlight
//            (−sunVector) against the walk's static geometry. Grid hits are "expected lit"; ring hits "expected dark".
//            A grid point whose path back to the sun is blocked (a lattice bar, the reveal, the building) is dropped, and
//            so is one within 5 cm of a blocked path at either end (the shadow's PCF blur). A ring point counts only
//            where something really stands between its hit and the sun. Each reading is taken 0.25 m off the surface,
//            or half way to anything nearer above it (stacked tent coverings).
//   MEASURE  at every predicted point the shader's own sun visibility is read: WALK_ENV.debug = 1 makes each lit
//            material write csmShadow × step(0, N·L) raw; a 2° camera 0.25 m off the surface renders it into a 4 × 4
//            target. The cascades are centred on the opening, with the split set of its zone, as at a tour stop.
//   PASS     ≥ 95 % of grid points read > 0.8, ≥ 95 % of ring points read < 0.2, and the centroid of the measured-lit
//            grid points within 0.10 m (desktop) / 0.25 m (phone) of the predicted centroid. An opening the sun does
//            not enter is reported, not failed. Also: no mesh named "Light shaft" exists in any walk (1.0 rule).
// Exits non-zero on any fail.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:5391');
const WALKS = arg('--walks', 'tabernacle,temple,ark,palace').split(',');
const TIERS = arg('--tiers', 'desktop,phone').split(',');
const OUT = arg('--out', 'docs/evidence/walks/sunpatch.json');
const HANDLE = { tabernacle: '__walk', ark: '__ark', temple: '__temple', palace: '__palace', nehemiah: '__nehemiah' };

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const report = [];
let fails = 0;
try {
  for (const tier of TIERS) {
    for (const walk of WALKS) {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${URL0}/${walk}.html?shot=1&tier=${tier}`, { timeout: 240000 });
      await page.waitForFunction((h) => window[h] && window.__stage, HANDLE[walk], { timeout: 240000 });
      await page.evaluate((h) => Promise.all([window[h].ready, window[h].materialsReady, window.__stage.ready]), HANDLE[walk]);
      if (argv.includes('--recentre')) await page.evaluate(() => { window.__sunpatchRecentre = true; });
      if (arg('--detail', '')) await page.evaluate((d) => { window.__sunpatchDetail = d; }, arg('--detail', ''));
      const res = await page.evaluate((tierName) => {
        const S = window.__stage.stage, T = window.__stage.THREE, E = window.__stage.WALK_ENV;
        const r = S.renderer;
        r.setAnimationLoop(null);
        let shafts = 0;
        S.scene.traverse((o) => { if (o.name === 'Light shaft') shafts++; });
        const roots = S.statics;
        // light is blocked by anything solid whichever way its faces point: test double-sided, restore afterwards
        const sides = [];
        for (const r0 of roots) r0.traverse((o) => { const m = o.material; if (o.isMesh && m && !Array.isArray(m)) { sides.push([m, m.side]); m.side = T.DoubleSide; } });
        const ray = new T.Raycaster();
        const sun = E.sunDir.clone().normalize();          // toward the sun
        const down = sun.clone().negate();                  // the way the light travels
        const rt = new T.WebGLRenderTarget(4, 4);
        const buf = new Uint8Array(16 * 4);
        const cam = new T.PerspectiveCamera(2, 1, 0.01, 2);
        const interior = S.tier === 'phone' ? [8, 30] : [8, 30, 120];
        const outdoor = S.cascades.splits.slice();
        const hitAfter = (origin, dir, skip) => {
          ray.set(origin, dir); ray.near = skip; ray.far = 200;
          const h = ray.intersectObjects(roots, true).find((x) => x.object.visible && x.face && !(x.object.material && x.object.material.transparent));
          return h ?? null;
        };
        const measure = (h) => {
          const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
          if (n.dot(sun) < 0 && n.dot(down) > 0) n.negate();
          // 0.25 m off the surface, or half way to whatever lies closer above it (stacked tent coverings, a reveal)
          const above = hitAfter(h.point, n, 0.002);
          const dist = Math.max(0.02, Math.min(0.25, above ? above.distance * 0.5 : 0.25));
          cam.position.copy(h.point).addScaledVector(n, dist);
          cam.near = Math.min(0.01, dist * 0.25);
          cam.updateProjectionMatrix();
          cam.lookAt(h.point);
          cam.updateMatrixWorld();
          if (window.__sunpatchRecentre) { S.cascades.invalidate(); S.cascades.update(cam, 99); }
          r.setRenderTarget(rt);
          r.render(S.scene, cam);
          r.readRenderTargetPixels(rt, 0, 0, 4, 4, buf);
          r.setRenderTarget(null);
          let v = 0; for (const k of [5, 6, 9, 10]) v += buf[k * 4];
          return v / 4 / 255;
        };
        const out = [];
        E.debug = 1;
        for (const op of S.openings) {
          const [a, b, c, d] = op.corners;
          const centre = a.clone().add(b).add(c).add(d).multiplyScalar(0.25);
          // cascades centred on the opening, with its zone's split set
          const zoneInterior = (() => { try { return S.pickZone(centre.clone().addScaledVector(down, 1)).fog === false; } catch { return false; } })();
          S.cascades.setSplits(zoneInterior ? interior : outdoor);
          // (a parentless stand-in: the stage camera sits in the walker's rig, so its .position is not where it is)
          const eye = new T.Object3D(); eye.position.copy(centre); eye.updateMatrixWorld();
          S.cascades.invalidate(); S.cascades.update(eye, 99);
          const u = b.clone().sub(a), v = d.clone().sub(a);
          const nrm = u.clone().cross(v).normalize();
          const facing = nrm.dot(sun);
          const grid = [], ring = [];
          for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
            const p = a.clone().addScaledVector(u, (i + 0.5) / 7).addScaledVector(v, (j + 0.5) / 7);
            // the sun must reach this point of the opening at all: a lattice bar, the reveal, or the building itself
            // (a window on the far side from the sun) stops it, and then nothing is predicted
            // (from 10 cm inside: a valance or overhang hanging in the opening's own plane must count)
            if (hitAfter(p.clone().addScaledVector(down, 0.1), sun, 0)) continue;
            // …and not within the shadow's soft edge of anything that blocks it: the cascade's PCF blurs a bar's shadow
            // over a few centimetres, so points whose ±5 cm neighbours on the opening are blocked are not predicted
            // either way (the roadmap's lattice rule, eroded by the blur width)
            const un0 = u.clone().normalize().multiplyScalar(0.05), vn0 = v.clone().normalize().multiplyScalar(0.05);
            if ([un0, un0.clone().negate(), vn0, vn0.clone().negate()].some((o) => hitAfter(p.clone().add(o).addScaledVector(down, 0.1), sun, 0))) continue;
            const h = hitAfter(p, down, 0.05);
            if (!h) continue;
            // the same blur at the receiving end: a point within 5 cm (along the surface) of a spot the sun does not
            // reach — the parted edge of the door screen's folds, a step's lip — is a soft edge, not a prediction
            const hn = h.face.normal.clone().transformDirection(h.object.matrixWorld);
            const t1 = new T.Vector3().crossVectors(hn, Math.abs(hn.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize().multiplyScalar(0.05);
            const t2 = new T.Vector3().crossVectors(hn, t1).normalize().multiplyScalar(0.05);
            const lift = hn.clone().multiplyScalar(hn.dot(sun) >= 0 ? 0.01 : -0.01);
            if ([t1, t1.clone().negate(), t2, t2.clone().negate()].some((o) => hitAfter(h.point.clone().add(o).add(lift), sun, 0.005))) continue;
            grid.push(h);
          }
          const ul = u.length(), vl = v.length(), un = u.clone().normalize(), vn = v.clone().normalize();
          for (let k = 0; k < 24; k++) {
            const t = k / 24, per = 2 * (ul + vl), s0 = t * per;
            let p;
            if (s0 < ul) p = a.clone().addScaledVector(un, s0).addScaledVector(vn, -0.3);
            else if (s0 < ul + vl) p = b.clone().addScaledVector(vn, s0 - ul).addScaledVector(un, 0.3);
            else if (s0 < 2 * ul + vl) p = c.clone().addScaledVector(un, -(s0 - ul - vl)).addScaledVector(vn, 0.3);
            else p = d.clone().addScaledVector(vn, -(s0 - 2 * ul - vl)).addScaledVector(un, -0.3);
            if (p.y < Math.min(a.y, b.y, c.y, d.y) - 0.01) continue;   // below the sill: inside the floor
            const h = hitAfter(p, down, 1.0);                          // past the wall's own thickness
            // expected dark only where something really stands between the point and the sun (the wall round the
            // opening); a ray that lands on a surface the sun reaches some other way (the covering's own top over the
            // tabernacle door) is not a prediction about this opening
            if (h && hitAfter(h.point, sun, 0.03)) ring.push(h);
          }
          const gv = grid.map(measure), rv = ring.map(measure);
          const lit = gv.filter((x) => x > 0.8).length, dark = rv.filter((x) => x < 0.2).length;
          const cP = grid.reduce((acc, h) => acc.add(h.point), new T.Vector3()).multiplyScalar(1 / Math.max(1, grid.length));
          const litPts = grid.filter((_, i) => gv[i] > 0.8);
          const cM = litPts.reduce((acc, h) => acc.add(h.point), new T.Vector3()).multiplyScalar(1 / Math.max(1, litPts.length));
          const sunEnters = Math.abs(facing) > 0.02 && grid.length >= 5 && facing * nrm.dot(down) !== 0;
          const detail = (window.__sunpatchDetail === op.name) ? grid.map((h, i) => ({ v: +gv[i].toFixed(2), nl: +Math.abs(h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(sun)).toFixed(3), p: h.point.toArray().map((x) => +x.toFixed(2)), o: (h.object.name || h.object.type).slice(0, 30), m: (h.object.material && h.object.material.name || h.object.material && h.object.material.type || '').slice(0, 24) })).filter((d) => d.v <= 0.8).concat(ring.map((h, i) => ({ ring: true, v: +rv[i].toFixed(2), p: h.point.toArray().map((x) => +x.toFixed(2)), o: (h.object.name || h.object.type).slice(0, 30) })).filter((d) => d.v >= 0.2)) : undefined;
          out.push({
            name: op.name, gridRays: grid.length, ringRays: ring.length, detail,
            litShare: grid.length ? +(lit / grid.length).toFixed(3) : null,
            darkShare: ring.length ? +(dark / ring.length).toFixed(3) : null,
            centroidErr: litPts.length ? +cP.distanceTo(cM).toFixed(3) : null,
            sunEnters,
          });
        }
        E.debug = 0;
        S.cascades.setSplits(outdoor);
        for (const [m, sd] of sides) m.side = sd;
        return { shafts, openings: out, tier: tierName };
      }, tier);
      const limit = tier === 'phone' ? 0.25 : 0.10;
      for (const o of res.openings) {
        o.verdict = !o.sunEnters ? 'no sun' : (o.litShare >= 0.95 && (o.darkShare === null || o.darkShare >= 0.95) && (o.centroidErr ?? 0) <= limit) ? 'pass' : 'FAIL';
        if (o.verdict === 'FAIL') fails++;
      }
      if (res.shafts) { fails++; console.log(`FAIL ${walk}: ${res.shafts} "Light shaft" meshes exist`); }
      if (errors.length) console.log(`${walk} ${tier}: page errors: ${errors.join(' | ')}`);
      report.push({ walk, tier, shafts: res.shafts, openings: res.openings });
      for (const o of res.openings) {
        console.log(`${o.verdict.padEnd(7)} ${walk.padEnd(10)} ${tier.padEnd(7)} ${o.name.padEnd(24)} lit ${o.litShare ?? '-'} (${o.gridRays} rays)  dark ${o.darkShare ?? '-'} (${o.ringRays})  centroid ${o.centroidErr ?? '-'} m`);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString().slice(0, 10), criteria: 'grid lit ≥ 95 %, ring dark ≥ 95 %, centroid ≤ 0.10 m desktop / 0.25 m phone', report }, null, 1));
console.log(fails ? `\n${fails} sun-patch check(s) failed — ${OUT}` : `\nevery opening's patch lands where the sun says — ${OUT}`);
process.exit(fails ? 1 : 0);
