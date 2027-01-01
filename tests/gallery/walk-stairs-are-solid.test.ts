import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWalks, buildHerodWalk } from './fixtures/walk-builders.ts';
import * as THREE from 'three';

// Nobody slips beside a flight and in under the floor it leads to, and every flight that was closed that way is still climbed from its foot.
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const C = .445, EYE = 1.65;
type Ground = { colliders: THREE.Box3[]; platforms: THREE.Box3[]; floorY: (x: number, z: number) => number };

/** Set the walker down at (x, z) metres, walk straight toward (tx, tz), and say where they end. */
function walk(w: Ground, x: number, z: number, tx: number, tz: number, seconds: number, ceiling: number) {
  const walker = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, w.colliders, { platforms: w.platforms, floorY: w.floorY });
  walker.moveTo(x, z, Math.atan2(x - tx, z - tz), ceiling);
  (walker as any).keys.add('KeyW');
  for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60);
  return { x: walker.position.x, z: walker.position.z, feet: walker.position.y - EYE };
}

/** A flight climbed: plan points in cubits, the height asked for at the end. `south` is the sign of world z against plan z. */
function climbs(w: Ground, name: string, from: [number, number], to: [number, number], start: number, head: number, south = 1, C = .445) {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]) * C;
  const end = walk(w, from[0] * C, from[1] * C * south, to[0] * C, to[1] * C * south, d / 1.4 + .3, start * C + .3);
  assert.ok(end.feet > head * C - .15, `${name}: the walker gets to ${(end.feet / C).toFixed(2)} of ${head} cubits, at ${(end.x / C).toFixed(1)}, ${(end.z / C * south).toFixed(1)}`);
}

const walks = await buildWalks();
const built = await buildHerodWalk(true); built.ready.catch(() => {});
const herod = built as unknown as Ground;

test('the palace: its flights are climbed, and the porch and hall are closed from beside', () => {
  const w = walks.palace as unknown as Ground;
  climbs(w, 'south gate', [0, -129], [0, -117], -1.2, 0);
  climbs(w, 'forest house, south', [0, -103], [0, -93], 0, 1.2);
  climbs(w, 'forest house, north', [0, -36], [0, -47], 0, 1.2);
  climbs(w, 'porch', [0, -37], [0, -25], 0, 1.8);
  climbs(w, 'throne hall', [0, 5], [0, 14], 1.8, 2.4);
  climbs(w, 'north terrace', [0, 87], [0, 108], 0, 3.6);
  climbs(w, 'cedar stair to the gallery', [-39, -90.5], [4, -90.5], 1.2, 16.2);
  // from the court, straight at the side of the porch's floor: nobody gets in under it
  const end = walk(w, -30 * C, -9 * C, 0, -9 * C, 5, .3);
  assert.ok(end.x < -24 * C || end.feet > 1.7 * C, `at the porch's side the walker ends at ${(end.x / C).toFixed(1)}, feet ${(end.feet / C).toFixed(2)}`);
});

test('the temple: the winding stair is closed from the floor beside its first turn', () => {
  const w = walks.temple as unknown as Ground;
  const treads = w.platforms.filter((p) => Math.abs(p.max.x - p.min.x - 1.4 * C) < 1e-6);
  assert.equal(treads.length, 36);
  for (const t of treads.filter((p) => p.max.y > .95 && p.max.y < 2.3))
    assert.ok(w.colliders.some((c) => c.min.x <= t.min.x + 1e-6 && c.max.x >= t.max.x - 1e-6 && c.min.z <= t.min.z + 1e-6 && c.max.z >= t.max.z - 1e-6 && c.min.y === 0 && c.max.y < t.max.y), `open under the tread at ${t.max.y.toFixed(2)} m`);
});

test("Herod's temple: its flights are climbed, and the Antonia is closed from beside", async () => {
  const w = herod;
  const { CUBIT: C } = await import('../../src/walk/herod.ts');
  climbs(w, 'southern stair', [0, -380], [0, -343], -10, -5.2, -1, C);
  climbs(w, 'stair of the double gate', [-48 + 5, -288], [-48 + 5, -254], -5.2, 0, -1, C);
  climbs(w, 'east gate of the women\'s court', [176, 0], [160, 0], 2.8, 3.8, -1, C);
  climbs(w, 'the Antonia stair', [-185, 108], [-185, 152], 0, 8, -1, C);
  climbs(w, 'front of the house', [-30, 0], [-55, 0], 7.55, 13.55, -1, C);
  // the great altar's ramp, from the west and the east, and the floor beside the front steps: nobody gets in under them
  for (const [from, to] of [[-30, 2], [4, -28]] as const) {
    const in_ = walk(w, from * C, 34 * C, to * C, 34 * C, 5, 7.55 * C + .3);
    assert.ok((from < to ? in_.x < -20.5 * C : in_.x > -5.5 * C) || in_.feet > 10 * C, `beside the altar's ramp the walker ends at ${(in_.x / C).toFixed(1)}, feet ${(in_.feet / C).toFixed(2)}`);
  }
  climbs(w, "the altar's ramp", [-13, 52], [-13, 10], 7.55, 16.55, 1, C);
  for (const z of [-34, 34]) {
    const in_ = walk(w, -38 * C, z * C, -52 * C, z * C, 5, 7.55 * C + .3);
    assert.ok(in_.x > -46.5 * C || in_.feet > 13 * C, `beside the front steps the walker ends at ${(in_.x / C).toFixed(1)}, feet ${(in_.feet / C).toFixed(2)}`);
  }
  const end = walk(w, -130 * C, -180 * C, -170 * C, -180 * C, 6, .3);
  assert.ok(end.x > -153 * C || end.feet > 7.5 * C, `at the Antonia's side the walker ends at ${(end.x / C).toFixed(1)}, feet ${(end.feet / C).toFixed(2)}`);
});

test('Capernaum: the outside stair is climbed to a roof that holds, and is closed from beside', async () => {
  const { buildVillage } = await import('../../src/walk/capernaum-village.ts'), { shipStuffs } = await import('../../src/walk/voyage-kit.ts'), { walkFloor, ROOF } = await import('../../src/walk/capernaum-plan.ts');
  const w = { colliders: buildVillage(shipStuffs(true), true).solids, platforms: [], floorY: walkFloor };
  const up = walk(w, 2.9, 3, 2.9, -5.5, 12, .3); assert.ok(Math.abs(up.feet - ROOF) < .01, `after the stair at ${JSON.stringify(up)}`);
  for (let z = 1.5; z > -3.4; z -= .7) for (const x of [.9, 5]) { const end = walk(w, x, z, 2.9, z, 3, .3); assert.ok(end.feet < .5 || end.feet > ROOF - .01, `beside the stair at z ${z.toFixed(1)} the walker stands at ${end.feet.toFixed(2)} m`); assert.ok(x < 2 ? end.x < 2.1 : end.x > 3.7, `through the stair from x ${x} at z ${z.toFixed(1)} to ${end.x.toFixed(2)}`); }
});
