// After `vite build` with VITE_TARGET=shell (npm run app:dist): turn dist-shell/ into exactly what a native app carries.
//
//   1. removes what only a website needs: the 1,443 share stubs (/p/<id>), sitemap, robots, _redirects, and the PWA files
//      (service worker, offline page, manifests, install icons): a service worker must never be registered under tauri://localhost
//   2. writes data/packs.json: the offline-pack manifest (src/core/packs.ts reads it): the bundled thumbnails and Bible data
//      and full pictures and the Bible data (byte count and SHA-256 per file), all carried inside the app
//   3. prints the size table and fails when the bundle is over the budget (docs/gallery-shells.md: 380 MiB for shell + all pictures + Bible
//      data + the walks' material library, models, bakes and sound)
//
// Writes only dist-shell/. The full pictures are the ones scripts/build-pictures.mjs made; vite copies them in with the rest of public/.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, process.env.VITE_OUT_DIR || 'dist-shell');
const SITE_HOST = /export const SITE_HOST = '([^']+)'/.exec(readFileSync(join(ROOT, 'src/config/site.ts'), 'utf8'))?.[1];
if (!SITE_HOST) throw new Error('src/config/site.ts: SITE_HOST not found');
// raised to 145 MiB on 2026-11-25 for the ark's animals, the games and the walkers; lead's ruling
// raised to 160 MiB on 2026-12-28: the far-country data and the games' figures brought the bundle to 146.4 MiB
// raised to 380 MiB on 2026-12-28: the app now carries the full-size pictures (about 204 MiB) so opening one never touches the
// network (owner: size is not a concern). Keep an eye on Google Play's 500 MB compressed base-module limit before raising again.
export const BUDGET_BYTES = 380 * 1024 * 1024;

const MiB = (n) => `${(n / 1048576).toFixed(1)} MiB`;
const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

function walk(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...walk(p, base));
    else out.push({ rel: relative(base, p).split('\\').join('/'), abs: p, bytes: st.size });
  }
  return out;
}

if (!existsSync(join(OUT, 'index.html'))) throw new Error(`${OUT} has no index.html: run npm run app:dist`);

// 1. what only the website needs
const REMOVE = ['p', 'sitemap.xml', 'robots.txt', '_redirects', '_headers', 'sw.js', 'offline.html', 'pwa', 'version.json.map'];
for (const name of readdirSync(OUT)) {
  if (REMOVE.includes(name) || /^manifest.*\.webmanifest$/.test(name)) rmSync(join(OUT, name), { recursive: true, force: true });
}

// 2. the pack manifest
const pack = (id, bundled, path, files) => ({
  id, bundled, path,
  bytes: files.reduce((n, f) => n + f.bytes, 0),
  files: files.map((f) => [f.name, f.bytes, f.sha]),
});
const filesOf = (dir) => walk(dir).map((f) => ({ name: f.rel, bytes: f.bytes, sha: sha256(f.abs) }));

const thumbDir = join(OUT, 'pictures/thumb');
const fullDir = join(OUT, 'pictures/full');
const readerDir = join(OUT, 'data/reader');
for (const [what, dir] of [['thumbnails', thumbDir], ['full pictures', fullDir], ['Bible data', readerDir]]) {
  if (!existsSync(dir)) throw new Error(`missing ${what}: ${dir}`);
}
const thumbs = filesOf(thumbDir);
const full = filesOf(fullDir);
const reader = filesOf(readerDir);
const packs = [pack('thumbs', true, 'pictures/thumb', thumbs), pack('full', true, 'pictures/full', full), pack('editions', true, 'data/reader', reader)];
const version = createHash('sha256').update(JSON.stringify(packs.map((p) => [p.id, p.files]))).digest('hex').slice(0, 12);
mkdirSync(join(OUT, 'data'), { recursive: true });
writeFileSync(join(OUT, 'data/packs.json'), `${JSON.stringify({ v: 1, version, host: SITE_HOST, packs })}\n`);

// 3. sizes
const all = walk(OUT);
const total = all.reduce((n, f) => n + f.bytes, 0);
const under = (prefix) => all.filter((f) => f.rel.startsWith(prefix)).reduce((n, f) => n + f.bytes, 0);
const rows = [
  ['thumbnails (pictures/thumb)', under('pictures/thumb/'), `${thumbs.length} files`],
  ['Bible data (data/reader)', under('data/reader/'), `${reader.length} files`],
  ['full pictures (pictures/full)', under('pictures/full/'), `${full.length} files`],
  ['code, pages, other', total - under('pictures/') - under('data/reader/'), ''],
  ['bundle total (dist-shell)', total, `${all.length} files`],
];
console.log(`[shell-dist] pack version ${version}, host ${SITE_HOST}`);
for (const [k, n, note] of rows) console.log(`[shell-dist] ${k.padEnd(40)} ${MiB(n).padStart(11)}  ${note}`);
writeFileSync(join(OUT, 'shell-sizes.json'), `${JSON.stringify({ totalBytes: total, thumbBytes: under('pictures/thumb/'), readerBytes: under('data/reader/'), fullBytes: packs[1].bytes, budgetBytes: BUDGET_BYTES, version }, null, 2)}\n`);
if (total > BUDGET_BYTES) {
  console.error(`[shell-dist] OVER BUDGET: ${MiB(total)} > ${MiB(BUDGET_BYTES)}`);
  process.exit(1);
}
