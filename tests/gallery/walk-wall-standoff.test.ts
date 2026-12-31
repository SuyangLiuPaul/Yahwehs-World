import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import './fixtures/walk-builders.ts';

// Walking into a curtain or a hull used to leave the eye a hand's breadth off it: one flat texture and no way to tell where you are (playtest 31 Dec, P1).
const listen = { addEventListener() {} };
Object.assign(globalThis, { document: Object.assign((globalThis as any).document ?? {}, listen), ...listen });
const { Walker } = await import('../../src/walk/controls.ts');

const box = (x0: number, x1: number, z0: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, 3, z1));
function walk(colliders: THREE.Box3[], x: number, z: number, yaw: number, key = 'KeyW', seconds = 3) {
  const walker = new Walker(new THREE.PerspectiveCamera(), listen as any, colliders);
  walker.moveTo(x, z, yaw);
  (walker as any).keys.add(key);
  for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60);
  return walker.position;
}
const wall = [box(-6, 6, -5.4, -5)];   // face at z -5, the walker looks down -z

test('walking at a wall stops a pace short of it, head on and on a slant', () => {
  const head = walk(wall, 0, 0, 0);
  assert.ok(head.z + 5 > .7 && head.z + 5 < .9, `stopped ${(head.z + 5).toFixed(2)} m from the face`);
  assert.ok(walk(wall, 0, 0, .3).z + 5 > .5, 'a slanting walk keeps off it too');
});

test('a doorway is still walked through, and backing off or side-stepping at a wall is never held', () => {
  const door = [box(-6, -.6, -5.4, -5), box(.6, 6, -5.4, -5)];
  for (const x of [-.2, 0, .2]) assert.ok(walk(door, x, 0, 0).z < -7, `through the doorway from x ${x}`);
  assert.ok(walk(wall, 0, -4.5, 0, 'KeyS', 1).z > -3.5, 'backs away from a wall it stands close to');
  assert.ok(walk(wall, 0, -4.5, 0, 'KeyD', 1).x > 1, 'steps sideways along it');
});
