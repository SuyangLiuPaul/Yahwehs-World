import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { crowds, ELBOW_ROOM, setback } from '../../src/walk/room-to-see.ts';
const box = (x0: number, z0: number, x1: number, z1: number, y0 = 0, y1 = 3) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const wall = box(-5, -1.4, 5, -1);   // straight ahead when yaw is 0

test('with its nose on a wall the eye draws back until there is something to see', () => {
  assert.equal(setback(0, 1.65, 3, 0, [wall]), 0);
  const back = setback(0, 1.65, -.68, 0, [wall]);
  assert.ok(back > .9 && back <= .95, String(back));
  assert.equal(setback(0, 1.65, -.68, Math.PI, [wall]), 0, 'its back to the wall: nothing to draw back from');
  assert.equal(setback(0, 1.65, -.68, 0, [box(-5, -1.4, 5, -1, 0, 1)]), 0, 'a low table is looked over');
});
test('it never draws back through what stands behind', () => {
  const back = setback(0, 1.65, -.6, 0, [wall, box(-5, -.1, 5, .2)]);
  assert.ok(back > 0 && -.6 + back < -.1 - .2, String(back));
});
test('nobody walks into a face, and everybody can walk away from one', () => {
  const person = new THREE.Object3D(); person.position.set(0, 0, 0);
  assert.equal(crowds(0, ELBOW_ROOM + .05, 0, ELBOW_ROOM - .05, 0, [person]), true);
  assert.equal(crowds(0, .5, 0, .6, 0, [person]), false);
  assert.equal(crowds(0, ELBOW_ROOM + .05, 0, ELBOW_ROOM - .05, 5, [person]), false, 'another storey');
});

test('the ark family is not drawn from another deck or from outside, and is from its own deck', async () => {
  const { offDeck } = await import('../../src/walk/room-to-see.ts'); const feet = 10.5 * .445, half = 27 * .445;
  assert.equal(offDeck({ y: feet + 1.6, z: 3 }, feet, half), false);
  assert.equal(offDeck({ y: feet + 1.6 - 4.45, z: 3 }, feet, half), true);
  assert.equal(offDeck({ y: feet + 1.6 + 4.45, z: 0 }, feet, half), true);
  assert.equal(offDeck({ y: feet + 1.6, z: 40 }, feet, half), true);
});

test('someone in the way is walked round, never into', async () => {
  const { around } = await import('../../src/walk/room-to-see.ts');
  const people = [{ position: { x: 3, y: 0, z: 0.1 } }] as never;
  let x = 0, z = 0, near = Infinity;
  for (let i = 0; i < 200 && x < 6; i++) {
    const [dx, dz] = around(x, z, 0.08, 0, 0, () => true, people); x += dx; z += dz;
    assert.ok(Math.abs(Math.hypot(dx, dz) - 0.08) < 1e-9, 'the stride is kept');
    near = Math.min(near, Math.hypot(x - 3, z - 0.1));
  }
  assert.ok(x >= 6, `got past (${x.toFixed(2)}, ${z.toFixed(2)})`);
  assert.ok(near >= ELBOW_ROOM - 1e-9, `never nearer than elbow room (${near})`);
  assert.deepEqual(around(0, 0, 0.08, 0, 0, () => true, [] as never), [0.08, 0]);
});

test('once past someone the walker is back on the line they were walking', async () => {
  const { around } = await import('../../src/walk/room-to-see.ts');
  const people = [{ position: { x: 3, y: 0, z: 0.1 } }] as never;
  let x = 0, z = 0;
  for (let i = 0; i < 250; i++) { const [dx, dz] = around(x, z, 0.08, 0, 0, () => true, people); x += dx; z += dz; }
  assert.ok(x > 12 && Math.abs(z) < 1e-6, `(${x.toFixed(2)}, ${z.toFixed(2)})`);
});
