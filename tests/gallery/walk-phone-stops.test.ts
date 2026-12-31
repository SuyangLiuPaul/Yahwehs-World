// On an upright phone eight stops named a thing the picture did not show: a ramp, the window, the door's sill, a gate the
// camera stood on (W11, W12). Each now shows it, in the band a phone leaves clear: under the first line of the title, over
// the panel. The things are measured where the builders put them (src/walk/ark.ts, nehemiahPlan()), not in the framing table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWalks } from './fixtures/walk-builders.ts';
import * as THREE from 'three';
const { settledCamera, installTourFraming, SUBJECTS, subjectBox, framedStop, tourFov } = await import('../../src/walk/tour-framing.ts');
const { Tour } = await import('../../src/walk/tour.ts');
const { ARK_TOUR } = await import('../../src/walk/ark-tour.ts');
const { NEHEMIAH_TOUR } = await import('../../src/walk/nehemiah-tour.ts');
const { nehemiahPlan } = await import('../../src/walk/nehemiah.ts');
const walks = await buildWalks(), C = .445;
const tours = { ark: ARK_TOUR, nehemiah: NEHEMIAH_TOUR } as const;
type Walk = keyof typeof tours; type P = [number, number, number];
const PHONES = [[380, 714], [380, 667], [390, 844], [375, 812]] as const;

const plan = nehemiahPlan(), gate = (id: string) => plan.gates.find((g) => g.id === id)!;
/** The four corners and the middle of a gate's opening, on its outer face (nehemiah.ts: PASS_HALF 4, GATE_OUT 5.5). */
function opening(id: string): P[] {
  const g = gate(id), out = g.thick / 2 + 5.6, high = Math.min(g.floor + 7, g.top - 1.5);
  return [[-3.5, g.floor + .5], [3.5, g.floor + .5], [-3.5, high], [3.5, high], [0, (g.floor + high) / 2]]
    .map(([u, y]) => [g.x + g.seg.dx * u! + g.seg.nx * out, y!, g.z + g.seg.dz * u! + g.seg.nz * out]);
}
/** The upper half of an inner ramp, foot to head x0 -> x1, from deck y up 10 (ark.ts), a hair over its planks. */
const ramp = (x0: number, x1: number, y: number): P[] => [.5, .75, 1].flatMap((k) => [-2.8, 0, 2.8].map((z): P => [x0 + (x1 - x0) * k, y + .5 + 10 * k + .45, z]));
const SHOWN: [Walk, number, string, P[]][] = [
  ['ark', 2, 'the door and its gangway', [[-3, 1, -25.5], [3, 1, -25.5], [-3, 8.4, -25.5], [3, 8.4, -25.5], [-3, -2, -39.8], [3, -2, -39.8]]],
  ['ark', 7, 'the forward ramp', ramp(142.2, 117.2, 0)],
  ['ark', 8, 'the ramp up to the second deck', ramp(142.2, 117.2, 0)],
  ['ark', 10, 'the aft ramp', ramp(-142.2, -117.2, 10)],
  ['ark', 13, 'the window', [38.6, 40, 41.4].flatMap((x) => [-10.5, -8].map((z): P => [x, 29.6, z]))], // the hatch, x 38 to 42, z -11.5 to -7
  ['nehemiah', 6, 'the Valley Gate', opening('valley')],
  ['nehemiah', 8, 'the Dung Gate', opening('dung')],
  ['nehemiah', 12, 'the Horse Gate', opening('horse')],
];
const camera = (walk: Walk, i: number, w: number, h: number) => {
  const c = settledCamera(walk, i, tours[walk][i]!, w / h, C, walks[walk].colliders); c.updateMatrixWorld(true); return c;
};

for (const [walk, i, name, points] of SHOWN) test(`phone, ${walk} stop ${i + 1}: ${name} is in the clear part of the picture`, () => {
  for (const [w, h] of PHONES) {
    const cam = camera(walk, i, w, h);
    for (const p of points) {
      const v = new THREE.Vector3(...p).multiplyScalar(C).project(cam), x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      // the panel's old four rows cover the last 259 px; the one row that replaces them covers less
      assert.ok(v.z < 1 && x >= 0 && x <= w && y >= 90 && y <= h - 259 + 12, `${w}x${h}: ${p.map((n) => n.toFixed(1))} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
    }
  }
});

test('at least half of what the stop names is in sight of a phone\'s camera, nothing solid between them', () => {
  const ray = new THREE.Raycaster();
  for (const [walk, i, name, points] of SHOWN) {
    walks[walk].group.updateMatrixWorld(true);
    const from = camera(walk, i, 380, 714).position; let seen = 0;
    for (const p of points) {
      const to = new THREE.Vector3(...p).multiplyScalar(C), far = from.distanceTo(to);
      ray.set(from, to.sub(from).normalize()); ray.near = 0; ray.far = far - .12;
      if (!ray.intersectObject(walks[walk].group, true).some((hit) => hit.object.visible)) seen++;
    }
    assert.ok(seen >= points.length / 2, `${walk} ${i + 1}: ${seen} of ${points.length} points of ${name} in sight`);
  }
});

test('the window is big enough to see: from under it, not from 49 cubits off, where its roof lay edge-on', () => {
  const [w, h] = PHONES[0], cam = camera('ark', 13, w, h);
  const at = [[38, 29.6, -11.5], [42, 29.6, -11.5], [38, 29.6, -7], [42, 29.6, -7]].map((p) => new THREE.Vector3(...(p as P)).multiplyScalar(C).project(cam));
  const span = (k: 'x' | 'y', px: number) => (Math.max(...at.map((v) => v[k])) - Math.min(...at.map((v) => v[k]))) / 2 * px;
  assert.ok(span('x', w) > 120 && span('y', h) > 80, `${span('x', w).toFixed(0)} x ${span('y', h).toFixed(0)} px`);
});

test('the East Gate is in the same picture as the Horse Gate', () => {
  for (const [w, h] of PHONES) {
    const v = new THREE.Vector3(...opening('east')[4]!).multiplyScalar(C).project(camera('nehemiah', 12, w, h));
    assert.ok(Math.abs(v.x) < .97 && v.y > 0 && v.y < .6, `${w}x${h}: ${v.x.toFixed(2)}, ${v.y.toFixed(2)}`);
  }
});

test('the gates\' phone cameras stand outside, on the ground; tablets and desktops keep every camera they had', () => {
  for (const i of [6, 8]) { const p = camera('nehemiah', i, 380, 714).position.divideScalar(C), up = p.y - plan.groundC(p.x, p.z); assert.ok(up > 3 && up < 6.5, `stop ${i + 1}: eye ${up.toFixed(1)} cubits up`); }
  for (const [walk, i] of SHOWN) for (const aspect of [768 / 1024, 1024 / 768, 1440 / 900]) {
    const stop = tours[walk][i]!, [x, y, z] = SUBJECTS[walk][i]!;
    assert.deepEqual(subjectBox(walk, i, stop, aspect).getCenter(new THREE.Vector3()).toArray().map((n) => +n.toFixed(6)), [x, y, z]);
    assert.ok([50, 66].includes(tourFov(aspect, walk, i)));
    if (aspect > 1) assert.equal(framedStop(walk, i, stop, aspect), stop);
  }
});

test('the tour never flies a phone\'s camera through a wall on its way to or from these stops', () => {
  for (const [walk, first, last] of [['ark', 2, 13], ['nehemiah', 6, 9]] as const) {
    const cam = new THREE.PerspectiveCamera(50, 380 / 714, .04, 10000), stops = tours[walk], tour = new Tour(C, stops);
    installTourFraming(tour, cam, walk, stops, () => C, () => walks[walk].colliders); tour.drift = 0;
    tour.start({ ...tour.goTo(first) }); tour.goTo(first); tour.running = true;
    const eye = new THREE.Vector3(), inside = new Set<string>(); let through = 0;
    while (tour.running && tour.currentIndex <= last) {
      const p = tour.update(.05); if (!p) break; if (tour.fade > .5) { through++; continue; }
      if (walks[walk].colliders.some((b: THREE.Box3) => b.containsPoint(eye.set(p.x, p.y, p.z)))) inside.add(`to stop ${tour.currentIndex + 1}, fade ${tour.fade.toFixed(1)}`);
    }
    assert.deepEqual([...inside], [], walk); if (walk === 'nehemiah') assert.ok(through > 60, 'the two cuts are dark in the middle');
  }
});
