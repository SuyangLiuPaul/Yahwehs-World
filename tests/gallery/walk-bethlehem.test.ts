import './fixtures/walk-builders.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const { BETHLEHEM_TOUR: stops } = await import('../../src/walk/bethlehem-tour.ts');
const { BETHLEHEM_PHONE, BETHLEHEM_SUBJECTS, BETHLEHEM_WIDE } = await import('../../src/walk/bethlehem-views.ts');
const { bringFraming, settledCamera } = await import('../../src/walk/tour-framing.ts');
const { buildVillage, buildFloor } = await import('../../src/walk/bethlehem-village.ts');
const { buildHouse } = await import('../../src/walk/bethlehem-house.ts');
const { buildLand, groveOf } = await import('../../src/walk/bethlehem-land.ts');
const { stoneStuffs } = await import('../../src/walk/bethlehem-stone.ts');
const { shipStuffs } = await import('../../src/walk/voyage-kit.ts');
const { ELDERS, FIRE, ground, HANDS, HOUSE, LIMIT, OTHERS, road, STATE_OF_STOP, walkFloor, WATCH } = await import('../../src/walk/bethlehem-plan.ts');
const { Walker } = await import('../../src/walk/controls.ts');
const { TourPlayer } = await import('../../src/walk/tour-player.ts');
const read = (file: string) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const stuffs = shipStuffs(true), stone = stoneStuffs(true);
const village = buildVillage(stuffs, stone, true), land = buildLand(stone, true), home = buildHouse(stuffs, stone, true), floor = buildFloor(stuffs, stone, true);
const colliders = [...village.solids, ...land.solids, ...home.solids, ...floor.solids];
bringFraming('bethlehem', BETHLEHEM_SUBJECTS, BETHLEHEM_PHONE, BETHLEHEM_WIDE);

test('ten elders, two times, and nobody of the birth drawn or named in the scene', () => {
  assert.equal(ELDERS.length, 10);
  assert.deepEqual(stops.map((_, i) => STATE_OF_STOP(i)), ['harvest', 'harvest', 'evening', 'harvest', 'harvest', 'harvest', 'night', 'night']);
  assert.match(read('bethlehem.html'), /fonts\/fonts\.css"[\s\S]+fonts\/fonts-first\.css"/);
  for (const file of ['people', 'hands', 'beasts', 'village', 'house', 'stone', 'plan', 'land', 'fields', 'hills', 'kit', 'look']) assert.doesNotMatch(read(`src/walk/bethlehem-${file}.ts`), /Jesus|Christ|Mary|Joseph|耶[稣穌]|Иисус/i, file);
  // the house is empty of people: nobody stands within its walls at any hour
  for (const [x, z] of [...HANDS.map((h) => [h.x, h.z]), ...ELDERS, ...OTHERS, ...WATCH] as [number, number][]) assert.ok(!(x > HOUSE.x0 && x < HOUSE.x1 && z > HOUSE.z0 && z < HOUSE.z1));
});

test('every quotation matches the site’s own edition word for word, in four languages', () => {
  const refs = [[33, 5, 2], [8, 2, 3], [8, 3, 2], [8, 4, 1], [10, 23, 15], [9, 16, 11], [42, 2, 8], [42, 2, 7]] as const;
  const { phrases, chars } = JSON.parse(read('public/data/zh-hant.json'));
  const hant = (s: string) => phrases[s] ?? s.replace(/[\u3000-\u303f\u4e00-\u9fff\uff01-\uff65]+/g, (run) => phrases[run] ?? [...run].map((c) => chars[c] ?? c).join(''));
  for (const [i, stop] of stops.entries()) for (const [edition, text] of [['bsb-yhwh', stop.note.en], ['rst-yhwh', stop.note.ru], ['cuvs-yhwh', stop.note.zh], ['cuvs-yhwh-tr', hant(stop.note.zh)]] as const) {
    const [book, c, v] = refs[i]!, verse = JSON.parse(read(`public/data/reader/text/${edition}/${book}.json`))[c - 1][v - 1] as string;
    const quotes = [...text.matchAll(/[“«]([^”»]+)[”»]/g)].map((m) => m[1]!).filter((q) => !/^(Inn|客店|Гостиница)$/.test(q)); assert.equal(quotes.length, 1, text);
    for (const part of quotes[0]!.split(' … ')) assert.ok(verse.includes(part), `${edition} "${part}" in ${verse}`);
  }
});

test('everyone stands on the ground and clear of walls, trees and benches', () => {
  for (const [x, z] of [...HANDS.map((h) => [h.x, h.z]), ...OTHERS, ...WATCH] as [number, number][]) {
    const y = ground(x, z), body = new THREE.Box3(new THREE.Vector3(x - .1, y + .1, z - .1), new THREE.Vector3(x + .1, y + 1.7, z + .1));
    assert.ok(!colliders.some((b) => b.intersectsBox(body)), `blocked at ${x}, ${z}`);
  }
  for (const [x, z] of WATCH) assert.ok(Math.hypot(x - FIRE.x, z - FIRE.z) > 1.1, 'too near the fire');
});

test('on every screen the people a stop speaks of are in the picture and not behind a wall', () => {
  const hand = (...k: number[]) => k.map((i) => [HANDS[i]!.x, HANDS[i]!.z, 1.45] as const), seat = ELDERS.map(([x, z]) => [x, z, 1.2] as const);
  const subjects = [[], hand(0, 1, 2), hand(5, 6), seat, hand(8), hand(9), [...hand(10), ...WATCH.map(([x, z]) => [x, z, .8] as const)], []];
  const scenery = [village.buildings, land.land, home.house, floor.floor]; for (const o of scenery) o.updateMatrixWorld(true);
  for (const [w, h] of [[375, 667], [375, 812], [768, 1024], [1280, 800], [1440, 900]] as const) for (const [i, stop] of stops.entries()) {
    const camera = settledCamera('bethlehem', i, stop, w / h, 1, colliders); camera.updateMatrixWorld();
    for (const [x, z, up] of subjects[i]!) {
      const head = new THREE.Vector3(x, ground(x, z) + up, z), ray = new THREE.Raycaster(camera.position, head.clone().sub(camera.position).normalize(), 0, camera.position.distanceTo(head) - .35);
      assert.equal(ray.intersectObjects(scenery, true).length, 0, `stop ${i + 1}, ${w}: hidden at ${x}, ${z}`);
      head.project(camera); assert.ok(head.z < 1 && Math.abs(head.x) < 1 && head.y < 1 && (1 - head.y) / 2 < .72, `stop ${i + 1}, ${w}x${h}: off the picture at ${x}, ${z} (${head.x.toFixed(2)}, ${head.y.toFixed(2)})`);
    }
  }
});

test('one thumb goes round the whole place: gate, street, house and its upper room, road, field, fold, floor and pasture', () => {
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
  walker.moveTo(25.5, 1.2, 0, 1); go(8, 0); go(-12.3, 1.5); assert.ok(go(-12.3, 6.4) < .1);
  assert.ok(Math.abs(go(-12.3, 10.4) - HOUSE.up) < .02, 'the upper room'); go(-11.3, 11.3); go(-12.3, 10.4); go(-12.3, 1.5);
  go(8, 0); go(18, .4); go(28, road(28)); for (let x = 32; x <= 72; x += 4) go(x, road(x)); assert.ok(walker.position.y < -6, 'down the terraces');
  go(73, -6.4); go(88, -7.2); go(80, 2); go(104, 21); go(110, 20.2); go(110, 15); assert.ok(Math.hypot(walker.position.x - 110, walker.position.z - 12) < 4, 'inside the fold'); go(110, 20.2); go(104, 21); go(74, 28); go(74, 37);
  assert.equal(walker.inputMode, 'touch');
  // into nothing that stands: the curtain wall, the house from its side, the mangers, a terrace from below
  walker.moveTo(20, 8, 0, 1); go(5, 8, true); assert.ok(walker.position.x > 13, `through the town wall to ${walker.position.x}`);
  walker.moveTo(-10, 1.5, 0, 1); go(-10, 9, true); assert.ok(walker.position.z < HOUSE.z0, `through the house wall to ${walker.position.z}`);
  walker.moveTo(-9.3, 6.6, 0, 1); go(-9.3, 12, true); assert.ok(walker.position.z < 8.4 && walker.position.y < 1.8, 'over the manger');
  walker.moveTo(70, 10, 0, 1); go(40, 10, true); assert.ok(walker.position.x > 62, `up through the terrace wall to ${walker.position.x}`);
});

test('every trunk stops a walker, and the floor ends where the land is only for the eye', () => {
  for (const phone of [true, false]) { const own = phone ? land.solids : buildLand(stone, false).solids; let met = 0;
    for (const [x, z] of groveOf(phone)) { if (walkFloor(x, z) > 50) continue; met++; const y = ground(x, z); assert.ok(own.some((b) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y > y + 1.5), `open trunk at ${x.toFixed(1)}, ${z.toFixed(1)}`); } assert.ok(met > 12); }
  assert.ok(walkFloor(LIMIT.x1 + 1, 0) > 50 && walkFloor(0, -LIMIT.z - 1) > 50);
});

test('the running guide visits all eight stops and ends in light', () => {
  const player = new TourPlayer(1, stops), seen: number[] = []; let ended = 0; player.onStop = (_, i) => seen.push(i); player.onEnd = () => ended++;
  player.start(player.poseOf(stops[0]!)); for (let f = 0; f < 170 * 60 && player.running; f++) player.update(1 / 60);
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7]); assert.equal(ended, 1); assert.equal(player.fade, 0);
});
