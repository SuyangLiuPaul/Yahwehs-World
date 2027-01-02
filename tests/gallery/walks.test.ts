// The 3D walks of the gallery (2026-11-22): the page table (src/gallery/walks.ts) and the build's list
// (scripts/lib/vite-gallery-surface.mjs) name the same ones, and what they point at exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WALKS, OPEN_WALKS, isOpenWalk, walkForScene } from '../../src/gallery/walks.ts';
import { WALK_PAGES, PUBLISH_INCLUDE, LITE, isExcluded } from '../../scripts/lib/vite-gallery-surface.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('the gallery ships its sixteen open walks, and the build and the pages agree', () => {
  assert.deepEqual(WALKS.map((w) => w.id), ['tabernacle', 'temple', 'ark', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'new-jerusalem']);
  assert.deepEqual(WALK_PAGES.map((w: { id: string }) => w.id), WALKS.map((w) => w.id));
  for (const w of WALKS) {
    assert.equal(w.href, `/${w.id}.html`);
    assert.ok(existsSync(join(root, `${w.id}.html`)), `${w.id}.html exists`);
    assert.ok(existsSync(join(root, 'public', w.still)), `${w.still} exists`);
    assert.match(w.read, /^\/bible\.html#ref=/);
    for (const l of ['en', 'zh', 'ru'] as const) assert.ok(w.title[l] && w.ref[l], `${w.id} has a ${l} title and reference`);
  }
  assert.deepEqual([...OPEN_WALKS], WALKS.map((w) => w.id), 'every walk in the table is open');
});

test('every picture a walk names exists, and no picture points into two walks', () => {
  const ids = new Set((JSON.parse(readFileSync(join(root, 'public/data/gallery/index.json'), 'utf8')).ev as unknown[][]).map((r) => r[0] as string));
  const seen = new Set<string>();
  for (const w of WALKS) for (const s of w.scenes) {
    assert.ok(ids.has(s), `${w.id}: scene ${s} exists`);
    assert.ok(!seen.has(s), `${s} is named once`);
    seen.add(s);
    assert.equal(walkForScene(s)?.id, isOpenWalk(w.id) ? w.id : undefined, 'a picture points only into an open walk');
  }
  assert.equal(walkForScene('genesis-1-1'), null);
});

test('the open walks are named once each, from the list, and the build reads the same list', () => {
  assert.ok(OPEN_WALKS.length > 0 && new Set(OPEN_WALKS).size === OPEN_WALKS.length);
  for (const id of OPEN_WALKS) assert.ok(WALKS.some((w) => w.id === id), id);
  const build = readFileSync(join(root, 'scripts/lib/vite-gallery-surface.mjs'), 'utf8');
  assert.match(build, /WALK_PAGES\.filter\(\(w\) => !isOpenWalk\(w\.id\)\), \.\.\.GAME_PAGES\.filter\(\(g\) => !isOpenGame\(g\.id\)\)/, 'closed walks and games are redirected');
  assert.match(build, /WALK_PAGES\.filter\(\(w\) => isOpenWalk\(w\.id\)\)/, 'only open walks are in the sitemap');
});

test('the build publishes the files the walks load and still none of the rest', () => {
  for (const f of PUBLISH_INCLUDE) assert.ok(existsSync(join(root, 'public', f)), `public/${f} exists`);
  assert.equal(isExcluded('models'), false, 'models/ is walked into for the files it must publish');
  assert.equal(isExcluded('models/ox.glb'), false);
  assert.equal(isExcluded('models/ark-animals.glb'), false, "the ark's animals ship");
  assert.equal(isExcluded('models/laver.glb'), false);
  // Every model a shipped walk fetches by a literal path must be published (the cherubim were missing from the app after the 12-22 merge).
  const walkSrc = ['src/walk', 'src/structures'].flatMap((d) => readdirSync(join(root, d), { recursive: true }).map(String).filter((f) => f.endsWith('.ts') && !f.includes('crowd-test')).map((f) => readFileSync(join(root, d, f), 'utf8'))).join('\n');
  const fetched = [...new Set([...walkSrc.matchAll(/['"`]\/(models\/[A-Za-z0-9_\/.-]+\.glb)['"`]/g)].map((m) => m[1]!))];
  assert.ok(fetched.length >= 5, `found ${fetched.length} model paths`);
  for (const f of fetched) assert.equal(isExcluded(f), false, `${f} is fetched by a walk and must ship`);
  for (const f of ['models/cherubim/cherub-standing.glb', 'models/cherubim/cherub-kneeling.glb']) assert.equal(isExcluded(f), false, `${f} ships`);
  assert.equal(isExcluded('models/priest.glb'), false, 'the tabernacle\'s priests (walks spec 2026-11-22 §3.1)');
  assert.equal(isExcluded('models/sheep.glb'), true);
  assert.equal(isExcluded('models/ark/ark.glb'), true);
  assert.equal(isExcluded('materials/fine-linen-v1.webp'), false);
  assert.equal(isExcluded('film/tabernacle-court-v1.mp4'), false);
  assert.equal(isExcluded('figures'), true);
  assert.equal(isExcluded('data/places.json'), true);
  assert.equal(isExcluded(LITE), true, 'the smaller copies are never published as a folder of their own');
});

test('every smaller copy stands in for a file the walks load, and is smaller', () => {
  const copies = ['models/ox.glb', 'models/camel.glb', 'models/dove.glb', 'models/raven.glb', 'models/man.glb', 'models/woman.glb', 'models/priest.glb', 'models/lamb.glb', 'models/goat.glb', 'film/tabernacle-court-v1.mp4'];
  for (const f of copies) {
    const lite = join(root, 'public', LITE, f);
    assert.ok(existsSync(lite), `public/${LITE}/${f} exists`);
    assert.ok(PUBLISH_INCLUDE.includes(f), `${f} is a file the gallery publishes`);
    assert.ok(readFileSync(lite).length < readFileSync(join(root, 'public', f)).length, `${f}: the copy is smaller than the original`);
  }
  // a quantized figure says so, so a loader that cannot read it fails loudly instead of drawing garbage
  const glb = readFileSync(join(root, 'public', LITE, 'models/ox.glb'));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  assert.deepEqual(json.extensionsRequired, ['KHR_mesh_quantization']);
});
