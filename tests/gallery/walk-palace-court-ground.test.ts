import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

// 1 Kgs 7:9, 12: the great court is paved. No hill of the terrain meshes may come up through its paving (y 0, cubits): the coarse outer ring did,
// 6.3 cubits high at the north end, and the walker stood inside it.
const { buildPalace } = await import('../../src/walk/palace.ts');

/** The height of a grid mesh (PlaneGeometry turned flat) at (x, z), on the triangles that are drawn. */
function drawnHeight(mesh: THREE.Mesh) {
  const p = mesh.geometry.attributes.position!, n = Math.round(Math.sqrt(p.count)), x0 = p.getX(0), z0 = p.getZ(0), step = (p.getX(n - 1) - x0) / (n - 1);
  return (x: number, z: number) => {
    const fx = (x - x0) / step, fz = (z - z0) / step, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const y = (i: number, j: number) => p.getY((iz + j) * n + ix + i);
    return tx + tz <= 1 ? y(0, 0) + (y(1, 0) - y(0, 0)) * tx + (y(0, 1) - y(0, 0)) * tz : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - tx) + (y(1, 0) - y(1, 1)) * (1 - tz);
  };
}

for (const phone of [true, false]) test(`the far hills stay under the great court's paving (${phone ? 'phone' : 'desktop'})`, () => {
  let ring: THREE.Mesh | undefined, near: THREE.Mesh | undefined;
  buildPalace(.445, { phone }).group.traverse((o) => {
    if (o.name === 'Jerusalem hills, outer ring') ring = o as THREE.Mesh;
    if (o.name === 'Jerusalem hills (illustrative ground)') near = o as THREE.Mesh;
  });
  const ringY = drawnHeight(ring!), nearY = drawnHeight(near!);
  let above = 0, top = -Infinity, overNear = 0;
  for (let x = -89; x <= 89; x += 2) for (let z = -119; z <= 117; z += 2) {
    const h = ringY(x, z); top = Math.max(top, h); if (h > -0.5) above++;
  }
  // and round the court, out to the temple's own hill, the fine grid is the ground that is seen
  for (let x = -120; x <= 120; x += 3) for (let z = -150; z <= 150; z += 3) if (ringY(x, z) > nearY(x, z)) overNear++;
  assert.equal(above, 0, `${above} of 10680 spots of the court stand in the ring, up to ${top.toFixed(2)} cubits over the paving`);
  assert.equal(overNear, 0, `the ring is over the near ground at ${overNear} spots`);
});
