// Bake a walk's static lighting with Blender Cycles (docs/design/walks-systems-api.md §5; owner's addendum #1).
//
//   VITE_SURFACE=gallery npx vite --port 5391 &
//   node scripts/bake-walk.mjs --walk tabernacle --url http://127.0.0.1:5391 [--samples 256] [--variant storm]
//
// 1. opens <walk>.html?bake=export and asks the page for its static scene (GLB with lightmap UVs), sky (.hdr) and sun;
// 2. runs Blender headless: tools/bake/bake_walk.py (AO, sky light + bounce, sun bounce);
// 3. writes public/walks/bake/<walk>[-variant]/{light,ao}{,-1k}.webp and manifest.json.
// bake/ is the work dir (gitignored). Commit only public/walks/bake/<walk>/.
import { chromium } from 'playwright';
import { decodeAtlas, encodeVisibility, opaqueWebp, visibilityName } from './lib/bake-atlas.mjs';
import { mkdirSync, writeFileSync, statSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const WALK = arg('--walk');
const URL0 = arg('--url', 'http://127.0.0.1:5391');
const SAMPLES = arg('--samples', '256');
const SAMPLES_INT = arg('--samples-int', ['tabernacle', 'temple', 'ark', 'palace'].includes(WALK) ? '1024' : SAMPLES);
const VARIANT = arg('--variant', '');
const BLENDER = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
if (!WALK) { console.error('--walk required'); process.exit(2); }
const name = VARIANT ? `${WALK}-${VARIANT}` : WALK;
const work = join(ROOT, 'bake', name);
const outDir = join(ROOT, 'public', 'walks', 'bake', name);
const ENCODE_ONLY = argv.includes('--encode-only');   // re-encode bake/<walk>/*.png as they are (no export, no Blender)
const EXPORT_ONLY = argv.includes('--export-only');   // write bake/<walk>/scene.glb etc. and stop: only this step needs the browser lock
const NO_EXPORT = argv.includes('--no-export');       // bake and encode the scene an --export-only run left
mkdirSync(work, { recursive: true });
mkdirSync(outDir, { recursive: true });               // files are overwritten in place, never cleared first

if (!ENCODE_ONLY && !NO_EXPORT) {
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.error('page:', e.message));
  page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(`${URL0}/${WALK}.html?bake=export${VARIANT ? `&variant=${VARIANT}` : ''}`, { timeout: 240000 });
  await page.waitForFunction(() => window.__stage?.exportBake, null, { timeout: 240000 });
  console.log('exporting scene…');
  const res = await page.evaluate(() => window.__stage.exportBake());
  writeFileSync(join(work, 'scene.glb'), Buffer.from(res.glb, 'base64'));
  writeFileSync(join(work, 'sky.hdr'), Buffer.from(res.hdr, 'base64'));
  writeFileSync(join(work, 'manifest.json'), JSON.stringify(res.manifest, null, 1));
  writeFileSync(join(work, 'bake.json'), JSON.stringify(res.bake));
  console.log(`scene.glb ${(statSync(join(work, 'scene.glb')).size / 1e6).toFixed(1)} MB, ${res.manifest.meshes.length} lightmapped meshes, ${res.bake.charts.length} charts, density ${res.manifest.density.toFixed(1)} texels/m`
    + (res.manifest.int ? `; interior set ${res.bake.chartsInt.length} charts at ${res.manifest.int.atlas}², ${res.manifest.int.density.toFixed(1)} texels/m; ${res.bake.openings.length} openings` : ''));
} finally {
  await browser.close();
}
}
if (EXPORT_ONLY) process.exit(0);

if (!ENCODE_ONLY) {
console.log('baking in Blender…');
const t0 = Date.now();
execFileSync(BLENDER, ['-b', '--factory-startup', '-P', join(ROOT, 'tools/bake/bake_walk.py'), '--', work, SAMPLES, SAMPLES_INT], { stdio: 'inherit' });
console.log(`baked in ${((Date.now() - t0) / 60000).toFixed(1)} min`);

}
import { existsSync } from 'node:fs';
// Cube-root RGB uses q95 / sharp_yuv. Sun visibility ships separately, lossless and opaque:
// WebKit premultiplies decoded images, destroying baked light beneath zero alpha.
const man = JSON.parse(readFileSync(join(work, 'manifest.json'), 'utf8'));
// the interior set's charts smoothed one by one (narrow charts keep their speckle through OIDN): tools/bake/smooth.py
execFileSync('python3', ['-I', join(ROOT, 'tools/bake/smooth.py'), work], { stdio: 'inherit' });
execFileSync('python3', ['-I', join(ROOT, 'tools/bake/half.py'), work], { stdio: 'inherit' });
for (const f of ['light', 'ao', 'ground', 'ground-ao', 'light-int', 'ao-int'].filter((f) => existsSync(join(work, `${f}.png`)))) {
  const light = f.startsWith('light') || f === 'ground';
  const q = light ? ['-q', '95', '-sharp_yuv', '-alpha_q', '100', '-exact', '-m', '6'] : ['-q', '82', '-m', '6'];   // AO at 82: smooth 8-bit occlusion, and the app bundle's budget (125 MiB) needed the megabyte
  for (const size of ['', '-half']) {
    const name = `${f}${size}.webp`, file = join(outDir, name);
    // -exact keeps hidden RGB through this intermediate; removing ALPH leaves its VP8 payload unchanged.
    execFileSync('cwebp', ['-quiet', ...q, join(work, `${f}${size}.png`), '-o', file]);
    if (light) {
      encodeVisibility(join(outDir, visibilityName(name)), decodeAtlas(file));
      writeFileSync(file, opaqueWebp(file));
    }
  }
}
man.vis = 'separate';
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(man, null, 1) + '\n');
const sizes = ['light', 'ao', 'ground', 'ground-ao', 'light-int', 'ao-int'].flatMap((f) => [`${f}.webp`, `${f}-half.webp`]).filter((f) => existsSync(join(outDir, f))).map((f) => `${f} ${(statSync(join(outDir, f)).size / 1024).toFixed(0)} KB`);
console.log(`wrote ${outDir}: ${sizes.join(', ')}`);
