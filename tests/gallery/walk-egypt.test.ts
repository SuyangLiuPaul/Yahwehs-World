import './fixtures/walk-builders.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const { EGYPT_TOUR: stops } = await import('../../src/walk/egypt-tour.ts');
const { EGYPT_PHONE, EGYPT_SUBJECTS, EGYPT_WIDE } = await import('../../src/walk/egypt-views.ts');
const { bringFraming, settledCamera } = await import('../../src/walk/tour-framing.ts');
const { buildHouses, buildStores } = await import('../../src/walk/egypt-stores.ts');
const { buildGoshen } = await import('../../src/walk/egypt-goshen.ts');
const { muds } = await import('../../src/walk/egypt-kit.ts');
const { PALMS, TREES } = await import('../../src/walk/egypt-groves.ts');
const { shipStuffs } = await import('../../src/walk/voyage-kit.ts');
const { CAMP, COURT, GATE, ground, HANDS, LEVEL, LIMIT, OTHERS, riverE, roadZ, ROUND, SILOS, solid, STAIR, STATE_OF_STOP, TERRACE, walkFloor, WATCH } = await import('../../src/walk/egypt-plan.ts');
const { Walker } = await import('../../src/walk/controls.ts');
const { TourPlayer } = await import('../../src/walk/tour-player.ts');
const read = (file: string) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const stuffs = shipStuffs(true), skins = muds(), stores = buildStores(stuffs, skins, true), goshen = buildGoshen(stuffs, true), homes = buildHouses(stuffs, skins, ground, true);
const trunks = [...PALMS(true), ...TREES].map(([x, z]) => solid(x, ground(x, z) - .3, z, .55, 3, .55)), colliders = [...stores.solids, ...goshen.solids, ...trunks];
bringFraming('egypt', EGYPT_SUBJECTS, EGYPT_PHONE, EGYPT_WIDE);

test('three times in the order of Genesis, and nobody in the scene is given a name', () => {
  assert.deepEqual(stops.map((_, i) => STATE_OF_STOP(i)), ['plenty', 'plenty', 'plenty', 'plenty', 'famine', 'famine', 'after']);
  assert.match(read('egypt.html'), /fonts\/fonts\.css"[\s\S]+fonts\/fonts-first\.css"/);
  for (const file of ['people', 'hands', 'beasts', 'stores', 'goshen', 'plan', 'land', 'plants', 'groves', 'kit', 'look']) assert.doesNotMatch(read(`src/walk/egypt-${file}.ts`).replace(/^\s*(\/\/|\/\*\*).*$/gm, '').replace(/ \/\/ .*$/gm, ''), /Joseph|Jacob|Pharaoh|约瑟|雅各|法老|Иосиф|Иаков|фараон/i, file);
});

test('every quotation matches the site’s own edition word for word, in four languages', () => {
  const refs = [[1, 41, 48], [1, 41, 2], [1, 41, 47], [1, 41, 49], [1, 41, 56], [1, 47, 4], [1, 47, 27]] as const;
  const { phrases, chars } = JSON.parse(read('public/data/zh-hant.json'));
  const hant = (s: string) => phrases[s] ?? s.replace(/[\u3000-\u303f\u4e00-\u9fff\uff01-\uff65]+/g, (run) => phrases[run] ?? [...run].map((c) => chars[c] ?? c).join(''));
  for (const [i, stop] of stops.entries()) for (const [edition, text] of [['bsb-yhwh', stop.note.en], ['rst-yhwh', stop.note.ru], ['cuvs-yhwh', stop.note.zh], ['cuvs-yhwh-tr', hant(stop.note.zh)]] as const) {
    const [book, c, v] = refs[i]!, verse = JSON.parse(read(`public/data/reader/text/${edition}/${book}.json`))[c - 1][v - 1] as string;
    const quotes = [...text.matchAll(/[“«]([^”»]+)[”»]/g)].map((m) => m[1]!); assert.equal(quotes.length, 1, text);
    for (const part of quotes[0]!.split(' … ')) assert.ok(verse.includes(part), `${edition} "${part}" in ${verse}`);
  }
});

test('the plan has its sides: the river on the west, Goshen on the east, the silos filled from the north', () => {
  assert.ok(riverE(0) < COURT.x0 && CAMP.x > COURT.x1); for (const x of SILOS) assert.ok(x > TERRACE.x0 && x < TERRACE.x1); assert.ok(LEVEL.famine < LEVEL.plenty); assert.equal(STAIR.x0, TERRACE.x1); assert.ok(GATE.z0 < GATE.z1);
  // those who carry go up on one side and come down on the other, and never through the parapet
  for (const [x, , z] of ROUND) assert.ok(z > COURT.z0 + .5 && x < COURT.x1 - 1);
});

test('everyone stands on the ground and clear of walls, trees, tents and sacks', () => {
  const people: [number, number | null, number, string][] = [...HANDS.filter((h) => h.job !== 'haul').map((h) => [h.x, h.y ?? null, h.z, h.when[0]!] as [number, number | null, number, string]), ...OTHERS.map((p) => [p[0], p[1], p[2], p[6]] as [number, number | null, number, string]), ...WATCH.map((p) => [p[0], null, p[1], 'after'] as [number, number | null, number, string])];
  for (const [x, top, z, when] of people) { const y = top ?? ground(x, z), body = new THREE.Box3(new THREE.Vector3(x - .1, y + .1, z - .1), new THREE.Vector3(x + .1, y + 1.7, z + .1)); assert.ok(![...colliders, ...(when === 'after' ? homes.solids : [])].some((b) => b.intersectsBox(body)), `blocked at ${x}, ${z}`); if (top === null) assert.ok(x - riverE(z) > 1 && walkFloor(x, z) < 50, `in the water at ${x}, ${z}`); }
});

test('on every screen the people a stop speaks of are in the picture and not behind a wall', () => {
  const hand = (...jobs: string[]) => (when: string) => HANDS.filter((h) => jobs.includes(h.job) && h.when.includes(when as never) && (h.x < 130) === (when !== 'after')).map((h) => [h.x, (h.y ?? ground(h.x, h.z)) + 1.45, h.z] as const);
  const subjects = [[], hand('tend')('plenty'), hand('reap', 'gather')('plenty'), hand('pour', 'write')('plenty'), hand('scoop', 'hold', 'write')('famine'), HANDS.filter((h) => h.x > 130 && h.when.includes('famine' as never)).map((h) => [h.x, ground(h.x, h.z) + 1.45, h.z] as const), WATCH.map(([x, z]) => [x, ground(x, z) + .8, z] as const)];
  const scenery = [stores.buildings, goshen.camp]; for (const o of scenery) o.updateMatrixWorld(true);
  for (const [w, h] of [[375, 667], [375, 812], [768, 1024], [1280, 800], [1440, 900]] as const) for (const [i, stop] of stops.entries()) {
    const camera = settledCamera('egypt', i, stop, w / h, 1, colliders); camera.updateMatrixWorld();
    for (const p of subjects[i]!) {
      const head = new THREE.Vector3(...p), ray = new THREE.Raycaster(camera.position, head.clone().sub(camera.position).normalize(), 0, camera.position.distanceTo(head) - .35);
      assert.equal(ray.intersectObjects(scenery, true).length, 0, `stop ${i + 1}, ${w}: hidden at ${p}`);
      head.project(camera); assert.ok(head.z < 1 && Math.abs(head.x) < 1 && head.y < 1 && (1 - head.y) / 2 < .72, `stop ${i + 1}, ${w}x${h}: off the picture at ${p} (${head.x.toFixed(2)}, ${head.y.toFixed(2)})`);
    }
  }
});

test('one thumb goes round the whole place: field, gate, court, stair and terrace, and the road to Goshen', () => {
  Object.assign(globalThis, { addEventListener() {}, innerWidth: 375 }); Object.assign(document, { addEventListener() {} });
  const dom = new EventTarget(), walker = new Walker(new THREE.PerspectiveCamera(), dom as HTMLElement, colliders, { floorY: walkFloor });
  const thumb = (type: string, dx = 0, dz = 0) => dom.dispatchEvent(Object.assign(new Event(type), { changedTouches: [{ identifier: 1, clientX: 88 + dx * 60, clientY: 300 + dz * 60 }] }));
  const go = (x: number, z: number, blocked = false) => {
    thumb('touchstart'); let d = 99;
    for (let i = 0; i < 9000; i++) { const a = x - walker.position.x, b = z - walker.position.z; d = Math.hypot(a, b); if (d < .3) break; thumb('touchmove', a / d, b / d); walker.update(1 / 60); if (blocked && i > 420) break; }
    thumb('touchend'); for (let i = 0; i < 55; i++) walker.update(1 / 60);
    if (!blocked) assert.ok(d < .3, `stopped short of ${x}, ${z} at ${walker.position.x.toFixed(1)}, ${walker.position.z.toFixed(1)}`);
    return walker.position.y - 1.65;
  };
  walker.moveTo(-46, 36, 0, 1); go(-44.5, 1); go(4, .4); go(8, 4); go(16, 4); go(36, 4); go(58, -6); go(61.4, -13); go(61.4, -16.4); go(50.5, -16.4); assert.ok(Math.abs(go(44, -15.5) - TERRACE.y) < .05, 'on the terrace'); go(20, -14.8); go(44, -15.5); go(50.5, -16.4); go(61.4, -16.4); go(61.4, -12); go(58, -6); go(16, 4); go(8, 4);
  go(8, 20.5); go(68.5, 20.5); go(70, roadZ(70)); for (let x = 74; x <= 178; x += 4) go(x, roadZ(x)); go(184, 26); go(203, 20); go(216, 22); assert.equal(walker.inputMode, 'touch');
  // not into the water, a silo, the wall of the court, or off the parapet
  walker.moveTo(-50, 20, 0, 1); go(-70, 20, true); assert.ok(walker.position.x > riverE(20), 'into the river'); walker.moveTo(31.4, 0, 0, 1); go(31.4, -9.5, true); assert.ok(walker.position.z > -8, 'into a silo');
  walker.moveTo(30, 21, 0, 1); go(30, 10, true); assert.ok(walker.position.z > COURT.z1, 'through the wall'); walker.moveTo(30, -15.5, 0, TERRACE.y + 1); go(30, -24, true); assert.ok(walker.position.z > -18 && walker.position.y > 5, 'over the parapet');
});

test('the floor ends where the land is only for the eye', () => { assert.ok(walkFloor(LIMIT.x1 + 1, 0) > 50 && walkFloor(0, LIMIT.z0 - 1) > 50); });

test('the running guide visits all seven stops and ends in light', () => {
  const player = new TourPlayer(1, stops), seen: number[] = []; let ended = 0; player.onStop = (_, i) => seen.push(i); player.onEnd = () => ended++;
  player.start(player.poseOf(stops[0]!)); for (let f = 0; f < 170 * 60 && player.running; f++) player.update(1 / 60);
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6]); assert.equal(ended, 1); assert.equal(player.fade, 0);
});
