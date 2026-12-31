import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

// Gen 6:16: one door in the ark's side, and one way up to it. From beside the gangway the walker went in under its treads and on under the hull (2.6 cubits off the
// ground), head and shoulders up through the lower deck. The page's own Walker tries every 20 cm of both sides.
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const { buildArk } = await import('../../src/walk/ark.ts');
const C = .445, ark = buildArk(C), GROUND = -2.6 * C, DECK = .5 * C;

function walk(x: number, z: number, tx: number, tz: number, seconds: number) {
  const walker = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, ark.colliders, { platforms: ark.platforms, floorY: ark.floorY });
  walker.moveTo(x, z, Math.atan2(x - tx, z - tz), 1);
  (walker as any).keys.add('KeyW');
  for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60);
  return { x: walker.position.x, z: walker.position.z, feet: walker.position.y - 1.65 };
}

test('nobody walks in under the gangway from beside it, from its foot to the hull', () => {
  const under: string[] = [];
  for (let z = -39.5 * C; z < -25.3 * C; z += .2) for (const side of [-1, 1]) {
    const end = walk(side * 2.6, z, 0, z, 1.5);
    if (Math.abs(end.x) < 3.2 * C || end.x * side < 0) under.push(`${side < 0 ? 'west' : 'east'} at z ${(z / C).toFixed(1)}`);
  }
  assert.equal(under.length, 0, `into or under the gangway: ${under.join(', ')}`);
});

test('the gangway still leads from the yard through the door to the far wall of the lower deck', () => {
  for (const x of [-1, 0, 1]) {
    const end = walk(x, -62 * C, x, 0, 7);
    assert.ok(end.z > 0 && Math.abs(end.feet - DECK) < .02, `from x ${x}: z ${(end.z / C).toFixed(1)}, feet ${end.feet.toFixed(2)}`);
  }
  assert.ok(Math.abs(walk(6, -62 * C, 6, -30 * C, 2.5).feet - GROUND) < .3, 'the yard beside it is still open');
});

test('no spot of the ground under the hull can be stood on from the door', () => {
  const p = ark.colliders.filter((b) => b.min.y <= GROUND + .01 && b.max.y <= .01 && b.max.y > -.3 && b.min.x < -3.5 * C && b.max.x > 3.5 * C);
  assert.ok(p.some((b) => b.min.z < -24.5 * C && b.max.z > -24.5 * C), 'the ground under the sill is closed over the whole width of the door');
});
