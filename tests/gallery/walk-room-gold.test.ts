import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';
import { ROOM_GOLD_GLSL, ROOM_GOLD_MAX, roomGoldLevel, type RoomGold } from '../../src/walk/render/room-gold.ts';
import { METAL } from '../../src/walk/render/interior-env.ts';
import { readFileSync } from 'node:fs';
import { CARVE_SHADE, sanctuaryGold } from '../../src/walk/render/illumination.ts';

// Owner's ruling 2026-12-22: the gold may read as metal, through its roughness and through reflections of the room itself. Still no emission, bloom, halo,
// beam or blown-out highlight, above all at the ark and in the Most Holy Place. This is the half that needs no picture; the pictures are held by
// scripts/measure-mhp-evenness.py.
const { installChunks } = await import('../../src/walk/render/chunks.ts');
installChunks();
const LFM = (THREE.ShaderChunk as Record<string, string>).lights_fragment_maps!;
const { buildTabernacle } = await import('../../src/walk/tabernacle.ts');
const { buildTemple } = await import('../../src/walk/temple.ts');
const C = .445;
const rooms = [
  { walk: 'tabernacle', build: () => buildTabernacle(C).group, box: new THREE.Box3(new THREE.Vector3(C * -35, 0, C * -5), new THREE.Vector3(C * -26, C * 10, C * 5)) },
  { walk: 'temple', build: () => buildTemple(C, { time: () => 0 }).group, box: new THREE.Box3(new THREE.Vector3(C * -30, 0, C * -10), new THREE.Vector3(C * -10, C * 20, C * 10)) },
];

test('what gold reflects is capped at the wall\'s own level, from anywhere in the room, in any direction, at any roughness', () => {
  assert.ok(ROOM_GOLD_MAX <= 1.1, 'never more than a tenth over the wall');
  const gold: RoomGold[] = [{ floor: .3, ceiling: .42, west: .45, east: 1, joint: .67 }, { floor: 1, ceiling: 1, west: 1, east: 1, joint: 0 }, { floor: 9, ceiling: 9, west: 9, east: 9, joint: 0 }];
  let lo = 9, hi = 0;
  for (const { box } of rooms) for (const g of gold) for (let i = 0; i < 4000; i++) {
    const h = (k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    const p = new THREE.Vector3(h(1), h(2), h(3)).multiply(box.getSize(new THREE.Vector3())).add(box.min);
    const r = new THREE.Vector3(h(4) - .5, h(5) - .5, h(6) - .5).normalize(), lv = roomGoldLevel(p, r, h(7), box, g);
    assert.ok(Number.isFinite(lv) && lv >= 0 && lv <= ROOM_GOLD_MAX, `${lv}`);
    if (g === gold[0]) { lo = Math.min(lo, lv); hi = Math.max(hi, lv); }
  }
  assert.ok(hi - lo > .5, `and it is a reflection, not one flat tone (${lo.toFixed(2)} to ${hi.toFixed(2)})`);
});

test('the reflection holds no light: no lamp, sun, time, glow or place of the ark in it, and it replaces the environment rather than adding to it', () => {
  // Only exempt calls to GLSL's clamp. A word boundary on lamp would miss walkEnv.lampN.
  const forbidden = /lamp|sun|uTime|time|emissive|ark|foot|bloom|exp\s*\(|\+=/i;
  const withoutClamp = (glsl: string) => glsl.replace(/\bclamp(?=\s*\()/g, '');
  assert.doesNotMatch(withoutClamp(ROOM_GOLD_GLSL), forbidden);
  assert.match(withoutClamp('clamp( walkEnv.lampN, 0.0, 1.0 )'), forbidden);
  assert.match(ROOM_GOLD_GLSL, new RegExp(`return min\\( lv, ${ROOM_GOLD_MAX.toFixed(2)} \\);`), 'the shader carries the cap the mirror is tested to');
  const at = LFM.indexOf('#ifdef WALK_ROOM_GOLD'), block = LFM.slice(at, LFM.indexOf('#endif', at));
  assert.ok(at > 0);
  assert.match(block, /walkIblR = getIBLRadiance\( walkRgHz, walkRgHz, material\.roughness \) \* max\( walkRoomGold\(/, 'a share of the level the room is seen at along the horizon');
  assert.doesNotMatch(block, /\+=|emissive|lamp|sunDir/);
  // the inner rooms (12-31): the same reflection with more range, still a product of it and bounded, so no place can outshine the brightest wall
  assert.match(ROOM_GOLD_GLSL, /return \d\.\d\d \* pow\( lv, \d\.\d\d \) \* deep \* mix\( vec3/);
  assert.ok(METAL.innerLevel <= 1.7 && METAL.innerContrast >= 1 && METAL.innerContrast <= 2, `${METAL.innerLevel} ${METAL.innerContrast}`);
});

for (const { walk, build, box } of rooms) test(`${walk}: nothing in the Most Holy Place emits, glows or adds light`, () => {
  const root = build(); root.updateMatrixWorld(true);
  const bad: string[] = [], at = new THREE.Vector3(); let seen = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh; const b = new THREE.Box3();
    if ((o as THREE.Light).isLight) { o.getWorldPosition(at); if (box.containsPoint(at)) bad.push(`${o.type} light`); return; }
    const sprite = (o as THREE.Sprite).isSprite, points = (o as THREE.Points).isPoints;
    if (!m.isMesh && !sprite && !points) return;
    if (m.geometry) { m.geometry.computeBoundingBox(); b.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld); } else b.setFromCenterAndSize(o.getWorldPosition(at), new THREE.Vector3(.1, .1, .1));
    if (!b.intersectsBox(box.clone().expandByScalar(-.1))) return;
    seen++;
    if (sprite || points) bad.push(`${o.type} ${o.name}`);
    for (const mat of ([] as THREE.Material[]).concat(m.material)) {
      const s = mat as THREE.MeshStandardMaterial;
      if (mat.blending !== THREE.NormalBlending) bad.push(`${mat.name}: blending ${mat.blending}`);
      if ((mat as THREE.MeshBasicMaterial).isMeshBasicMaterial && mat.visible && mat.colorWrite) bad.push(`${mat.name}: an unlit surface`);
      if (s.emissive && s.emissiveIntensity > 0 && s.emissive.r + s.emissive.g + s.emissive.b > 0) bad.push(`${mat.name}: emissive`);
    }
  });
  assert.ok(seen >= 4, `the room was found (${seen} meshes)`);
  assert.deepEqual(bad, []);
});

test('the cherubim\'s own gold and the crown of the lid are not given the room reflection; walls, floor and furnishings are', async () => {
  const { sanctuaryGold } = await import('../../src/walk/render/illumination.ts');
  for (const f of ['statue', 'ark'] as const) assert.ok(!('WALK_ROOM_GOLD' in sanctuaryGold('t', null, .28, THREE.FrontSide, f).defines!), f);
  for (const f of ['leaf', 'carved', 'floor', 'furniture'] as const) assert.equal(sanctuaryGold('t', null, .28, THREE.FrontSide, f).defines!.WALK_ROOM_GOLD, '0.0', f);
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../../src/walk/render/lightmap.ts', import.meta.url), 'utf8'), /WALK_\([A-Z_|]*ROOM_GOLD/, 'and the batched clones keep it');
});

// The carving's own shade (2026-12-27): a flank of the relief catches less of the room. It must be able to darken only.
test('the carved gold\'s relief shade only takes away, and only the carved finish carries it', () => {
  const src = readFileSync(new URL('../../src/walk/render/chunks.ts', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => l.includes('walkIblR *= 1.0 - WALK_CARVE_SHADE'));
  assert.ok(line, 'the relief shade is applied to the room-gold reflection');
  assert.ok(/1\.0 - WALK_CARVE_SHADE \* smoothstep\( 0\.02, 0\.45, 1\.0 - max\( dot\( geometryNormal, nonPerturbedNormal \), 0\.0 \) \)/.test(line!),
    'it is one minus a share of the flank, so the factor lies between 1 - CARVE_SHADE and 1');
  assert.ok(CARVE_SHADE > 0 && CARVE_SHADE < 1, 'the share is a fraction');
  for (const finish of ['leaf', 'furniture', 'floor', 'statue', 'ark'] as const) {
    assert.equal(sanctuaryGold('t', null, .3, THREE.FrontSide, finish).defines!.WALK_CARVE_SHADE, undefined, `${finish} carries no relief shade`);
  }
  assert.equal(sanctuaryGold('t', null, .5, THREE.DoubleSide, 'carved').defines!.WALK_CARVE_SHADE, CARVE_SHADE.toFixed(3));
});
