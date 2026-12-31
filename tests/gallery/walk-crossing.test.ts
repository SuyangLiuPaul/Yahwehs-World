// The crossing of the sea (crossing.html, Exodus 14): the way is dry and open from shore to shore, the water shuts it when it goes back, and the
// tour's cameras stand on the ground with nobody walking through them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ground, HALF, halfWidth, hills, offshore, part, PILLAR, ROUTE, routeAt, waterSolids } from '../../src/walk/crossing-plan.ts';
import { divided, stateAt, STATE_OF_STOP } from '../../src/walk/crossing-states.ts';
import { CROSSING_TOUR } from '../../src/walk/crossing-tour.ts';
import { CROSSING_PHONE } from '../../src/walk/crossing-views.ts';

const inside = (x: number, y: number, z: number, apart: boolean) => waterSolids(apart).some((b) => x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y && z > b.min.z && z < b.max.z);
test('the way is open from the camp to the far shore while the sea is divided, and nowhere when it is whole', () => {
  let shut = 0;
  for (let x = -210.37; x <= 190; x += 1) for (const lane of [-1, 0, 1]) {
    const z = routeAt(x, lane) + 0.013, y = ground(x, z) + 1;
    assert.ok(!inside(x, y, z, true), `water on the way at ${x}, ${z.toFixed(1)}`); assert.ok(hills(x, z) < ground(x, z), `rock on the way at ${x}`);
    if (Math.abs(x) < HALF - 6) { assert.ok(Math.abs(z) < halfWidth(x) - 1, `the lane leaves the way at ${x}`); assert.ok(inside(x, y, z, false), `dry in the whole sea at ${x}`); shut++; }
  }
  assert.ok(shut > 600); assert.ok(ROUTE[0]![0] < -200);
  for (let x = -HALF + 4.03; x < HALF - 4; x += 1.7) for (const s of [-1, 1]) assert.ok(inside(x, ground(x, 0) + 1, s * (halfWidth(x) + 1.5), true), `a gap in the wall at ${x}`);
});
test('the hours go on in the order of the text and never back', () => {
  assert.deepEqual(CROSSING_TOUR.map((_, i) => STATE_OF_STOP(i)), ['camp', 'night', 'night', 'night', 'night', 'watch', 'morning']);
  assert.equal(stateAt(-206, 0, 'camp'), 'camp'); assert.equal(stateAt(-140, 0, 'camp'), 'night'); assert.equal(stateAt(80, 0, 'night'), 'watch'); assert.equal(stateAt(140, 0, 'watch'), 'morning');
  for (let x = -250; x < 195; x++) assert.equal(stateAt(x, 0, 'morning'), 'morning');
  for (let x = -HALF; x < HALF; x++) { let s = stateAt(x, 0, 'camp'); s = stateAt(x, 0, s); assert.ok(divided(s), `the sea is shut on the walker at ${x}`); }
  assert.deepEqual(PILLAR.night, PILLAR.watch); assert.ok(PILLAR.night.x < -270, 'behind the camp, 14:19');
});
test("the tour's cameras stand clear, and the people on the way part round them", () => {
  CROSSING_TOUR.forEach((s, i) => {
    const apart = divided(STATE_OF_STOP(i));
    for (const at of [s, CROSSING_PHONE[i]!]) {
      const y = at.y!, floor = Math.max(ground(at.x, at.z), hills(at.x, at.z)); assert.ok(y > floor + 1.4, `stop ${i + 1}: ${y} over ${floor.toFixed(1)}`); assert.ok(!inside(at.x, y, at.z, apart), `stop ${i + 1} is in the water`); assert.ok(offshore(at.x, at.z) < 0 || apart);
      if (apart && y < floor + 4) for (let k = -20; k <= 20; k++) assert.ok(Math.abs(part(at.x, routeAt(at.x, k / 20)) - at.z) > 1.7, `stop ${i + 1}: lane ${k / 20} goes through the camera`);
    }
  });
});
