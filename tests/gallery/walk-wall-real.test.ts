import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWalks } from './fixtures/walk-builders.ts';

// The wall standoff with the walks' own colliders (walk-wall-standoff.test.ts has the plain cases).
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const walks = await buildWalks(), C = .445;

function walk(id: 'tabernacle' | 'ark', x: number, z: number, yaw: number) {
  const w = walks[id], walker = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, w.colliders, { platforms: w.platforms, floorY: w.floorY });
  walker.moveTo(x, z, yaw, 2);
  (walker as any).keys.add('KeyW');
  for (let t = 0; t < 20; t += 1 / 60) walker.update(1 / 60);
  return walker.position;
}

test('the tabernacle: from the starting place the gate is walked through, up to the altar', () => {
  assert.ok(walk('tabernacle', 62 * C, 0, Math.PI / 2).x < 32 * C);
});

test('a court hanging and the ark\'s hull are stopped a pace short of', () => {
  for (const [z, yaw] of [[5 * C, 0], [-5 * C, Math.PI]] as const) {
    const gap = 25 * C - Math.abs(walk('tabernacle', 20 * C, z, yaw).z);
    assert.ok(gap > .6 && gap < 1, `${gap.toFixed(2)} m from the hanging`);
  }
  for (const x of [-20, 0, 10]) {
    const z = walk('ark', x, 40, 0).z;
    assert.ok(z > 11.7 && z < 12, `stopped at z ${z.toFixed(2)} outside the hull`);
  }
});
