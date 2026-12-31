import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

// The tour's camera path crosses solids: over the bronze altar, past the lampstand and the table. A visitor who takes over there was left inside the box, where
// every direction is blocked, and could not move again. They walk out of it now, and it is a wall again once they are clear.
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const { buildTabernacle } = await import('../../src/walk/tabernacle.ts');
const C = .445, { colliders } = buildTabernacle(C);

test('a visitor who takes over from the tour inside a solid can walk out of it, and not back in', () => {
  const walker = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, colliders);
  const walk = (yaw: number, seconds: number) => { walker.yaw.rotation.y = yaw; (walker as any).keys.add('KeyW'); for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60); };
  for (const [x, z] of [[27.8, -.6], [-14.7, 2.1]] as const) {        // over the altar on the way to stop 6; beside the table on the way to stop 10
    walker.setPose({ x: x * C, y: 1.65, z: z * C, yaw: 0, pitch: 0 });
    walk(Math.PI / 2, 2);                                              // west
    assert.ok(walker.position.x < (x - 4) * C, `taken over at x ${x} cubits, the walker is still at ${(walker.position.x / C).toFixed(1)}`);
  }
  walker.setPose({ x: 27.8 * C, y: 1.65, z: 0, yaw: 0, pitch: 0 });
  walk(Math.PI / 2, 1); assert.ok(walker.position.x < 24.8 * C, 'out of the altar on its west side');
  walk(-Math.PI / 2, 2); assert.ok(walker.position.x < 25.5 * C, `the altar is solid again: x ${(walker.position.x / C).toFixed(1)}`);
});

test('a visitor who takes over from the tour aboard the ark stands on a deck, never on the ground under the hull', async () => {
  const { buildArk } = await import('../../src/walk/ark.ts'), { ARK_TOUR } = await import('../../src/walk/ark-tour.ts');
  const { Tour } = await import('../../src/walk/tour.ts'), { installTourFraming } = await import('../../src/walk/tour-framing.ts');
  const ark = buildArk(C); let taken = 0; const under: string[] = [];
  for (const aspect of [390 / 844, 1440 / 900]) {
    const tour = new Tour(C, ARK_TOUR);
    installTourFraming(tour, new THREE.PerspectiveCamera(50, aspect), 'ark', ARK_TOUR, () => C, () => ark.colliders);
    tour.start({ x: 0, z: -62 * C, yaw: 0, pitch: 0 });
    for (let pose = tour.update(.1); pose; pose = tour.update(.1)) {
      if (Math.abs(pose.x) > 149 * C || Math.abs(pose.z) > 24 * C || pose.y > 26 * C) continue;
      const walker = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, ark.colliders, { platforms: ark.platforms, floorY: ark.floorY });
      walker.setPose(pose); for (let i = 0; i < 90; i++) walker.update(1 / 60);
      taken++; if (walker.position.y - 1.65 < 0) under.push(`${(pose.x / C).toFixed(0)},${(pose.z / C).toFixed(0)}`);
    }
  }
  assert.ok(taken > 300); assert.equal(under.length, 0, `${under.length} of ${taken} places drop the visitor under the hull: ${under.slice(0, 6).join(' ')}`);
});
