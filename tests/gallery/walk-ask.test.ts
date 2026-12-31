import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import './fixtures/walk-builders.ts';
const quiet = { addEventListener() {} };
Object.assign(globalThis, { window: (globalThis as any).window ?? quiet, ...quiet });
Object.assign((globalThis as any).window, quiet);

const { things, pick } = await import('../../src/walk/ui/ask.ts');
const { TOUR } = await import('../../src/walk/tour.ts');
const { buildWalks } = await import('./fixtures/walk-builders.ts');
const C = .445;

test('each thing of the tabernacle tour is one tappable thing with a verse; a wall hides it', () => {
  const list = things(TOUR, C);
  assert.ok(list.length >= 5 && list.every((x) => x.stop.ref && x.stop.en && x.stop.zh));
  const target = list[0]!, camera = new THREE.PerspectiveCamera(60, 393 / 852);
  camera.position.copy(target.at).add(new THREE.Vector3(5, .5, 0));
  camera.lookAt(target.at);
  assert.equal(pick(list, camera, 196, 426, 393, 852, []), target, 'the thing in the middle of the view');
  assert.equal(pick(list, camera, 5, 5, 393, 852, []), null, 'nothing in an empty corner');
  const mid = target.at.clone().add(new THREE.Vector3(3.5, 0, 0));
  const wall = new THREE.Box3().setFromCenterAndSize(mid, new THREE.Vector3(.2, 8, 8));
  assert.notEqual(pick(list, camera, 196, 426, 393, 852, [wall]), target);
});

test('from outside the tent nothing inside it can be asked about; the altar in the court still can', async () => {
  const { colliders } = (await buildWalks()).tabernacle, list = things(TOUR, C);
  const camera = new THREE.PerspectiveCamera(60, 393 / 852);
  const seen = (re: RegExp, from: [number, number, number]) => {
    const thing = list.find((x) => re.test(x.stop.en))!;
    assert.ok(thing, String(re));
    camera.position.set(...from);
    camera.lookAt(thing.at);
    return pick([thing], camera, 196, 426, 393, 852, colliders);
  };
  for (const re of [/lampstand/i, /table of/i, /altar of incense/i]) for (const side of [-1, 1]) assert.equal(seen(re, [-15 * C, 3, side * 16 * C]), null, `${re} through the wall`);
  assert.ok(seen(/bronze altar/i, [40 * C, 1.65, 0]), 'the altar in plain view');
});

test('each thing can be asked about from the place the tour shows it', async () => {
  const { colliders } = (await buildWalks()).tabernacle, camera = new THREE.PerspectiveCamera(60, 393 / 852);
  const hidden = things(TOUR, C).filter((thing) => {
    const s = thing.stop;
    camera.position.set(s.x * C, s.y === undefined ? 1.65 : s.y * C, s.z * C);
    camera.lookAt(thing.at);
    return !pick([thing], camera, 196, 426, 393, 852, colliders);
  }).map((thing) => thing.stop.en.slice(0, 40));
  assert.deepEqual(hidden, []);
});
