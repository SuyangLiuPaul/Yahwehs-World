import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Gen 6:14, 16; 7:2-3, 8-9: pillars, stalls, ramps and beasts are things, not pictures of things. The walker went through all of them ("I walk through the
// wood"). The page's own Walker walks at each kind here, and still up through all three decks.
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const { buildArk } = await import('../../src/walk/ark.ts');
const { aisleBoxes, buildArkAnimals, packFromGltf } = await import('../../src/walk/ark-animals.ts');
const C = .445, ark = buildArk(C), DECK = [.5, 10.5, 20.5].map((n) => n * C), FRONT = 8 * C;
const boxes = [...ark.colliders, ...(ark.furniture ?? [])];

/** Down at (x, z) with the feet at `feet`, straight toward (tx, tz) for `seconds`. */
function walk(x: number, z: number, feet: number, tx: number, tz: number, seconds: number, solids = boxes, run = false) {
  const walker = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, solids, { platforms: ark.platforms, floorY: ark.floorY });
  walker.moveTo(x, z, Math.atan2(x - tx, z - tz), feet + .1);
  (walker as any).keys.add('KeyW'); if (run) walker.toggleRun();
  for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60);
  return { x: walker.position.x, z: walker.position.z, feet: walker.position.y - 1.65 };
}

test('no stall is walked into, on any deck, through its rail, its gate or its open end', () => {
  const pens = ark.animalSpaces().pens, inside: string[] = [];
  for (const p of pens) for (const dx of [0, -2.5 * C]) for (const run of [false, true]) {   // at the gate and at the post between two stalls, walking and running
    const end = walk(p.cx + dx, p.side * 2, p.y, p.cx + dx, p.backZ, 1, boxes, run);
    if (Math.abs(end.z) > FRONT) inside.push(`${p.deck}:${p.side}:${p.k}`);
  }
  assert.equal(inside.length, 0, `${inside.length} ways into the ${pens.length} stalls: ${inside.slice(0, 8).join(' ')}`);
  // the ends of the rows: from the cross-aisle on the lower deck, and from beside the ramps, along the hull
  for (const [x, z, feet, tx] of [[0, 15, DECK[0], -60], [0, 15, DECK[0], 60], [130, 15, DECK[0], 60], [-130, 15, DECK[1], -60], [130, 15, DECK[1], 60], [-130, 15, DECK[2], -60]] as const) for (const s of [-1, 1]) {
    const end = walk(x * C, s * z * C, feet, tx * C, s * z * C, 3);
    assert.ok(!pens.some((p) => p.side === s && Math.abs(p.y - feet) < .1 && Math.abs(end.x - p.cx) < 2.4 * C), `from x ${x} the walker ends in a stall at x ${(end.x / C).toFixed(0)}`);
  }
});

test('a pillar stops a walker', () => {
  for (const feet of DECK) for (const s of [-1, 1]) assert.ok(walk(126 * C, s * 5 * C, feet, 126 * C, s * 20 * C, 1).z * s < 8.06 * C, 'the pillar at x 126, in the open floor beside the ramp');
});

test('the aisle runs the length of each deck, and the ramps lead from the lower to the second to the third', () => {
  for (const feet of DECK) assert.ok(walk(-105 * C, -5 * C, feet, 200 * C, -5 * C, 22).x > 105 * C, 'the aisle is open from end to end');
  assert.ok(Math.abs(walk(145 * C, 0, DECK[0]!, 100 * C, 0, 4).feet - DECK[1]!) < .05, 'up to the second deck');
  assert.ok(Math.abs(walk(-145 * C, 0, DECK[1]!, -100 * C, 0, 4).feet - DECK[2]!) < .05, 'up to the third deck');
  for (const s of [-1, 1]) assert.ok(walk(138 * C, s * 6 * C, DECK[0]!, 138 * C, 0, 1.5).z * s > 3.2 * C, 'the ramp is not entered from beside it');
});

test('every beast and fitting that stands out into the aisle, on the gangway or in the yard is solid, and the gangway\'s middle stays free', async () => {
  const b = readFileSync(new URL('../../public/models/ark-animals.glb', import.meta.url));
  const pack = await new Promise<ReturnType<typeof packFromGltf>>((resolve, reject) => {
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '', (g) => resolve(packFromGltf(g)), reject);
  });
  const spaces = ark.animalSpaces(), { group } = buildArkAnimals(pack, spaces), beasts = aisleBoxes(group, ark.animalSpaces()), all = [...boxes, ...beasts];
  // whatever is not boxed is behind a stall's front
  const m = new THREE.Matrix4(); let behind = 0;
  for (const mesh of group.children as THREE.InstancedMesh[]) for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m); const box = mesh.geometry.boundingBox!.clone().applyMatrix4(m), c = box.getCenter(new THREE.Vector3());
    if (beasts.some((q) => q.containsPoint(c) || Math.abs(c.x) < .5 && c.z < -11)) continue;
    assert.ok(Math.max(box.min.z, -box.max.z) > FRONT - .1, `${mesh.name} ${i} stands in the open at ${c.toArray().map((n) => n.toFixed(1))}`); behind++;
  }
  assert.ok(beasts.length > 60 && behind > 600, `${beasts.length} boxed, ${behind} behind the rails`);
  for (const q of beasts.filter((q) => q.min.z > -11 && q.max.y > q.min.y)) {
    const x = (q.min.x + q.max.x) / 2, s = Math.sign(q.min.z + q.max.z), feet = DECK.filter((d) => d < q.min.y + .1).pop()!;
    assert.ok(Math.abs(walk(x, s * 1.5, feet, x, s * 10, 1, all).z) < Math.min(Math.abs(q.min.z), Math.abs(q.max.z)) + .01, `through the beast at x ${x.toFixed(1)}`);
  }
  for (const x of [-.15, 0, .15]) assert.ok(walk(x, -62 * C, -2.6 * C, x, 0, 7, all).z > 0, `up the middle of the gangway between the pairs, at x ${x}`);
  // and the page gives them to its walker, again after a change of the cubit
  assert.match(readFileSync(new URL('../../src/walk/ark-main.ts', import.meta.url), 'utf8'), /walker\.setColliders\(\[\.\.\.ark\.colliders, \.\.\.ark\.furniture\], ark\.platforms\)/);
});
