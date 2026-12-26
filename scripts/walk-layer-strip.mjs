// Layer strip (round 6 phase B1, owner's 2026-12-06 reference: a scene built as stacked layers). Debug only; changes no product code.
// The same frame, same page, same pose, rendered with progressively more of the walk's layers switched on, by changing materials and
// WALK_ENV through the `__stage` capture hook (the same hook scripts/walk-lamp-off.mjs uses). Left to right:
//   1 model + albedo   no baked light, no baked AO, no normal / roughness / metalness / bump maps, lamp term 0, haze 0, grade neutral, bloom off
//   2 + baked light    the lightmap (sun, sky, bounce) back on
//   3 + baked AO       aoMap back on
//   4a + relief        restore normals, bumps and procedural hammering
//   4b + wear          restore roughness, metalness and procedural surface wear
//   5 + lamp           WALK_ENV.lampN back (the Holy Place lamp term)
//   6 + haze           WALK_ENV.dust back (the dust haze)
//   7 + grade + bloom  the final pass's grade, tint, vignette and bloom (= the normal capture)
// Layers with no toggle: the room probe / IBL (always on, it is the only light in panel 1), the tone mapper (AgX; the grade panel only
// neutralises slope, saturation, tint and vignette), runtime GTAO (switched off by the stage whenever a lightmap is present, so AO is the baked one).
//   node scripts/walk-layer-strip.mjs <outDir> [--port 8793] [--stops tabernacle:9,11;temple:7,10] [--engine wk-desk|cr-desk|wk-phone|cr-phone]
// Files: <outDir>/<engine>-<walk>-<NN>-p<k>.png per panel, and <outDir>/strip-<engine>-<walk>-<NN>.png (labelled, one row).
import { webkit, chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const argv = process.argv.slice(2);
const OUT = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i < 0 ? d : argv[i + 1]; };
const PORT = opt('port', '8793');
const eng = opt('engine', 'wk-desk');
const stops = opt('stops', 'tabernacle:7,9,11;temple:4,7,10').split(';').flatMap((s) => { const [w, l] = s.split(':'); return l.split(',').map((n) => [w, Number(n)]); });
mkdirSync(OUT, { recursive: true });
const chrome = eng.startsWith('cr');
const phone = eng.endsWith('-phone');
if (!/^(cr|wk)-(phone|desk)$/.test(eng)) throw Error('Unknown engine ' + eng);
const b = await (chrome ? chromium : webkit).launch(chrome ? { channel: 'chrome', headless: true } : {});
const p = await b.newPage({ viewport: phone ? {width:375,height:812} : {width:1440,height:900}, deviceScaleFactor: phone ? 2 : 1 });
const LABELS = ['1 model + albedo', '2 + baked light', '3 + baked AO', '4a + normals and bump', '4b + roughness and wear', '5 + lamp term', '6 + haze', '7 + grade + bloom (full)'];
for (const [w, s] of stops) {
  let ok = false;
  for (let a = 0; a < 2 && !ok; a++) {
    await p.goto(`http://localhost:${PORT}/${w}.html?capture=1&stop=${s}${phone ? '&tier=phone' : ''}`);
    ok = await p.waitForSelector('body[data-capture=settled]', { state: 'attached', timeout: a ? 240000 : 90000 }).then(() => true, () => false);
  }
  if (!ok) { console.log(eng, w, s, 'not settled'); continue; }
  await p.waitForTimeout(2500);
  // remember every material's maps and the env / grade values once
  await p.evaluate(() => {
    const g = globalThis.__stage, E = g.WALK_ENV, mats = new Set();
    g.stage.scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) mats.add(m); });
    const keep = ['lightMap', 'aoMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap'];
    const saved = [...mats].map((m) => [m, Object.fromEntries(keep.map((k) => [k, m[k] ?? null]))]);
    const u = g.stage.post.final.material.uniforms;
    const gradeKeys = ['slope', 'saturation', 'saturationHi', 'greenHi', 'tintAmount', 'shadowTintAmount', 'vignette'];
    const gradeSaved = Object.fromEntries(gradeKeys.map((k) => [k, u[k].value]));
    globalThis.__layers = {
      lampN: E.lampN, dust: E.dust, bloom: g.stage.post.bloom.enabled, saved, gradeSaved, gradeKeys, u,
      setMaps(names, on) { for (const [m, v] of saved) { for (const k of names) m[k] = on ? v[k] : null; m.needsUpdate = true; } },
      grade(on) { for (const k of gradeKeys) u[k].value = on ? gradeSaved[k] : (k === 'slope' || k === 'saturation' || k === 'saturationHi' ? 1 : 0); g.stage.post.bloom.enabled = on ? globalThis.__layers.bloom : false; },
    };
    const L = globalThis.__layers;
    L.setMaps(keep, false); E.lampN = 0; E.hazeScale = 0; E.detailWear = 0; E.detailNormals = 0; L.grade(false);
  });
  const nn = String(s).padStart(2, '0');
  const steps = [
    () => {},
    () => globalThis.__layers.setMaps(['lightMap'], true),
    () => globalThis.__layers.setMaps(['aoMap'], true),
    () => { globalThis.__layers.setMaps(['normalMap','bumpMap'],true); globalThis.__stage.WALK_ENV.detailNormals=1; },
    () => { globalThis.__layers.setMaps(['roughnessMap','metalnessMap'],true); globalThis.__stage.WALK_ENV.detailWear=1; },
    () => { globalThis.__stage.WALK_ENV.lampN = globalThis.__layers.lampN; },
    () => { globalThis.__stage.WALK_ENV.hazeScale = 1; },
    () => globalThis.__layers.grade(true),
  ];
  const info = await p.evaluate(() => ({ lampN: globalThis.__layers.lampN, dust: globalThis.__layers.dust, mats: globalThis.__layers.saved.length,
    lm: globalThis.__layers.saved.filter(([, v]) => v.lightMap).length, ao: globalThis.__layers.saved.filter(([, v]) => v.aoMap).length,
    nm: globalThis.__layers.saved.filter(([, v]) => v.normalMap).length, rm: globalThis.__layers.saved.filter(([, v]) => v.roughnessMap).length }));
  console.log(eng, w, s, JSON.stringify(info));
  for (let k = 0; k < steps.length; k++) {
    if (k) await p.evaluate(steps[k]);
    await p.waitForTimeout(k === 0 || k <= 3 ? 2500 : 1200);   // recompiles after a material change
    await p.screenshot({ path: `${OUT}/${eng}-${w}-${nn}-p${LABELS[k].split(' ')[0]}.png` });
  }
  execFileSync('python3', ['-I', new URL('./walk-layer-strip.py', import.meta.url).pathname, OUT, eng, w, nn, ...LABELS], { stdio: 'inherit' });
}
await b.close();
