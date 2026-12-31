import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import './fixtures/walk-builders.ts';
const quiet = { addEventListener() {} };
Object.assign(globalThis, { window: (globalThis as any).window ?? quiet, ...quiet });
Object.assign((globalThis as any).window, quiet);

const { things, pick } = await import('../../src/walk/ui/ask.ts');
const { TOUR } = await import('../../src/walk/tour.ts');
const { shown } = await import('../../src/walk/shown.ts');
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

test('in every walk a tap on the very thing a stop shows is answered at that stop, on a phone and on a wide screen', async () => {
  const { settledCamera } = await import('../../src/walk/tour-framing.ts'), walks = await buildWalks(), bad: string[] = []; let asked = 0, saved = 0;
  const tours = { tabernacle: TOUR, temple: (await import('../../src/walk/temple-tour.ts')).TEMPLE_TOUR, ark: (await import('../../src/walk/ark-tour.ts')).ARK_TOUR,
    palace: (await import('../../src/walk/palace-tour.ts')).PALACE_TOUR, nehemiah: (await import('../../src/walk/nehemiah-tour.ts')).NEHEMIAH_TOUR } as const;
  for (const [name, stops] of Object.entries(tours) as [keyof typeof tours, typeof TOUR][]) for (const [w, h] of [[375, 667], [844, 390], [1280, 800]] as const) stops.forEach((s, i) => {
    const own = things([s], C)[0];
    if (!own) return;                                             // an overview names no one object
    const colliders = walks[name].colliders, camera = settledCamera(name, i, s, w / h, C, colliders); camera.updateMatrixWorld(true);
    const p = own.at.clone().project(camera), x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h;
    if (p.z > 1 || x < 0 || x > w || y < 0 || y > h) return;      // looked past, not at
    asked++;
    shown.at = () => null;
    if (!pick(things(stops, C), camera, x, y, w, h, colliders)) saved++;
    shown.at = () => ({ stop: s, cubit: C });
    if (!pick(things(stops, C), camera, x, y, w, h, colliders)) bad.push(`${name} ${i + 1} at ${w}: ${s.en.slice(0, 40)}`);
  });
  shown.at = () => null;
  assert.deepEqual(bad, []);
  assert.ok(asked > 120 && saved > 10, `${asked} asked, ${saved} of them were answered with nothing before`);
});

test('the shown subject answers only a tap on it, and the tour tells which stop it stands at', async () => {
  const { TourPlayer } = await import('../../src/walk/tour-player.ts');
  const list = things(TOUR, C), camera = new THREE.PerspectiveCamera(60, 393 / 852), altar = list.find((x) => /bronze altar/i.test(x.stop.en))!;
  camera.position.set(40 * C, 1.65, 0); camera.lookAt(altar.at); camera.updateMatrixWorld(true);
  const wall = new THREE.Box3(new THREE.Vector3(34 * C, 0, -9), new THREE.Vector3(35 * C, 3, 9));
  const player = new TourPlayer(C, TOUR), at = TOUR.indexOf(altar.stop);
  assert.equal(pick([altar], camera, 196, 426, 393, 852, [wall]), null, 'walking alone, a wall still hides it');
  player.goTo(at); player.pause();
  assert.equal(pick([altar], camera, 196, 426, 393, 852, [wall])?.stop, altar.stop);
  assert.equal(pick([altar], camera, 5, 5, 393, 852, [wall]), null, 'not a tap on the sky');
  player.stop();
  assert.equal(pick([altar], camera, 196, 426, 393, 852, [wall]), null, 'the tour is over');
});
