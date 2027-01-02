import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';
// 1 January 2027: the tabernacle, Solomon's temple, his palace and Nehemiah's Jerusalem had been drawn as in a mirror since they were made: the
// lampstand stood on the right of one who went in, and Exodus 26:35 puts it on the south. Every test here asks what the VISITOR sees: a point is
// thrown on the screen by a camera standing where he stands, turned as the finished picture is (src/walk/compass.ts), and must fall on the side the
// text, or the land, gives it. One test for each place, so that none can turn round again.
Object.assign(document, { addEventListener() {} }); Object.assign(globalThis, { addEventListener() {} }); Object.assign(window, { addEventListener() {} });
const src = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const { compass, acrossScreen, PLAN_Z_NORTH } = await import('../../src/walk/compass.ts');
type P = { x: number; z: number; y?: number };
/** Where `p` falls across the screen of a visitor at `from` who looks toward `to`: below 0 on his left, above 0 on his right. */
function seen(walk: string, from: P, to: P, p: P) {
  compass.set(walk);
  const c = new THREE.PerspectiveCamera(60, 1, .01, 1e5); c.position.set(from.x, 2, from.z); c.lookAt(to.x, 2, to.z); c.updateMatrixWorld(true);
  const v = new THREE.Vector3(p.x, 2, p.z).applyMatrix4(c.matrixWorldInverse); assert.ok(v.z < 0, 'it is before him');
  const x = acrossScreen(v.applyMatrix4(c.projectionMatrix).x); compass.side = 1; return x;
}
const left = (walk: string, from: P, to: P, p: P, why: string) => assert.ok(seen(walk, from, to, p) < 0, `${walk}: ${why} (on the left)`);
const right = (walk: string, from: P, to: P, p: P, why: string) => assert.ok(seen(walk, from, to, p) > 0, `${walk}: ${why} (on the right)`);

test('the picture is turned in the four walks whose plan has north at +z, in the one pass every tier draws through', () => {
  assert.deepEqual([...PLAN_Z_NORTH].sort(), ['nehemiah', 'palace', 'tabernacle', 'temple']);
  const post = src('src/walk/render/post.ts');
  assert.match(post, /side: \{ value: compass\.side \}/); assert.match(post, /vec2\( 0\.5 \+ \( vUv\.x - 0\.5 \) \* side, vUv\.y \)/);
  const stage = src('src/walk/render/stage.ts'); assert.ok(stage.indexOf('compass.set(opts.walk)') > 0 && stage.indexOf('compass.set(opts.walk)') < stage.indexOf('buildPost('));
  // and north is at the top of the two little maps whose dot follows the walker
  assert.equal(src('src/walk/main.ts').split('(COURT_W / 2 - z) / COURT_W').length, 3); assert.match(src('src/walk/temple-main.ts'), /\(COURT_W \/ 2 - z\) \/ COURT_W/);
});

test('hands and eyes go the way the picture goes: D, the stick and the right arrow are the right of what is seen', async () => {
  const { Walker } = await import('../../src/walk/controls.ts');
  for (const walk of ['tabernacle', 'temple', 'palace', 'nehemiah', 'herod', 'babylon']) for (const [key, toward] of [['KeyD', 1], ['KeyA', -1]] as const) {
    compass.set(walk);
    const w = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, []); w.moveTo(0, 0, Math.PI / 2);   // he looks west
    (w as any).keys.add(key); for (let i = 0; i < 30; i++) w.update(1 / 60);
    const z = w.position.z; assert.ok(Math.sign(seen(walk, { x: 0, z: 0 }, { x: -9, z: 0 }, { x: -5, z })) === toward, `${walk} ${key}`);
    compass.set(walk); const t = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, []); t.moveTo(0, 0, Math.PI / 2);
    (t as any).keys.add(key === 'KeyD' ? 'ArrowRight' : 'ArrowLeft'); for (let i = 0; i < 20; i++) t.update(1 / 60);
    const yaw = t.pose.yaw, to = { x: -Math.sin(yaw) * 5, z: -Math.cos(yaw) * 5 };
    assert.ok(Math.sign(seen(walk, { x: 0, z: 0 }, { x: -9, z: 0 }, to)) === toward, `${walk} turning with ${key}`);
  }
  compass.side = 1;
});

test('a tap names what is seen under the finger: the lampstand on the left, the table on the right', async () => {
  const { pick } = await import('../../src/walk/ui/ask.ts'), C = .445;
  const list = [{ at: new THREE.Vector3(-15 * C, 1.6, -3 * C), name: 'lampstand' }, { at: new THREE.Vector3(-15 * C, 1.6, 3 * C), name: 'table' }] as any[];
  const c = new THREE.PerspectiveCamera(60, 375 / 667, .1, 100); c.position.set(-4 * C, 1.65, 0); c.rotation.y = Math.PI / 2;   // from the door, looking west
  compass.set('tabernacle');
  for (const [x, name] of [[60, 'lampstand'], [315, 'table']] as const) assert.equal((pick(list, c, x, 333, 375, 667, []) as any)?.name, name);
  compass.side = 1;
});

test('a right hand stays a right hand: each of a crowd in a turned walk is turned back where he stands', () => {
  const crowd = src('src/walk/rig-crowd.ts'), people = src('src/walk/stop-people.ts');
  assert.match(crowd, /mesh\.scale\.x=compass\.side/); assert.match(crowd, /m\.scale\.x=compass\.side/); assert.equal(crowd.split('turnBack(matrix.compose').length, 3);
  assert.match(people, /own\.scale\.x = compass\.side/);
});

test('the tabernacle: lampstand south, table north, for one who goes in by the east door (Ex 26:35; 40:22-24)', async () => {
  const { buildTabernacle } = await import('../../src/walk/tabernacle.ts'), { TOUR } = await import('../../src/walk/tour.ts');
  const C = .445, { anchors } = buildTabernacle(C), door = { x: -6, z: 0 }, veil = { x: -25, z: 0 };
  assert.ok(TOUR[2]!.x > TOUR[6]!.x && TOUR[6]!.x > TOUR[11]!.x, 'in by the east, and west to the most holy place');
  left('tabernacle', { x: door.x * C, z: 0 }, { x: veil.x * C, z: 0 }, anchors.lampstand, 'the lampstand is on the south');
  const at = (ref: RegExp) => TOUR.find((s) => ref.test(s.en))!.at;
  left('tabernacle', door, veil, at(/the lampstand/), 'the stop "the south side"'); right('tabernacle', door, veil, at(/the table of the Presence/), 'the stop "the north side"');
});

test('the guide of the tabernacle goes round the altar and the table', async () => {
  const { buildTabernacle } = await import('../../src/walk/tabernacle.ts'), { TOUR } = await import('../../src/walk/tour.ts'), { framedStop } = await import('../../src/walk/tour-framing.ts');
  const C = .445, { colliders } = buildTabernacle(C);
  for (const aspect of [1.6, .56]) {
    const S = TOUR.map((s, i) => framedStop('tabernacle', i, s, aspect));
    for (const i of [5, 7, 8, 9, 10]) { const pts = [S[i - 1]!, ...(S[i]!.via ?? []), S[i]!]; let least = 9;
      for (let k = 1; k < pts.length; k++) for (let t = 0; t <= 1; t += .02) { const x = (pts[k - 1]!.x + (pts[k]!.x - pts[k - 1]!.x) * t) * C, z = (pts[k - 1]!.z + (pts[k]!.z - pts[k - 1]!.z) * t) * C;
        for (const b of colliders) if (b.min.y < 1.6 && b.max.y > .3) least = Math.min(least, Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z))); }
      assert.ok(least > .45, `stop ${i + 1} at ${aspect}: ${least.toFixed(2)} m from something solid`); }
  }
});

test("Solomon's temple: the Sea on the south-east, Jachin the south pillar and Boaz the north (1 Kgs 7:21, 39)", async () => {
  const { buildTemple } = await import('../../src/walk/temple.ts'), { TEMPLE_TOUR } = await import('../../src/walk/temple-tour.ts');
  const { group } = buildTemple(.445), pillar: Record<string, THREE.Vector3> = {}; group.updateMatrixWorld(true);
  group.traverse((o) => { if (o.userData.pillar) pillar[o.userData.pillar] = o.getWorldPosition(new THREE.Vector3()); });
  const east = { x: 60, z: 0 }, house = { x: 0, z: 0 };
  left('temple', east, house, pillar.Jachin!, 'the pillar to the south he named Jachin'); right('temple', east, house, pillar.Boaz!, 'the pillar to the north he named Boaz');
  const sea = TEMPLE_TOUR.find((s) => /Sea|sea/.test(s.en) && /7:23/.test(s.ref))!.at; assert.ok(sea.x > 30, 'east of the porch');
  left('temple', { x: 90, z: 0 }, house, sea, 'the Sea is on the right side of the house, the south-east');
});

test("Solomon's palace lies south of the temple, and Nehemiah's builders go counter-clockwise from the Sheep Gate in the north (Neh 3)", async () => {
  const { GATE_DEFS } = await import('../../src/walk/nehemiah.ts');
  // one who stands in the palace court and looks north to the temple (z = +224) has the east on his right
  right('palace', { x: 0, z: 0 }, { x: 0, z: 224 }, { x: 50, z: 100 }, 'the temple is to the north, so the Kidron side is on the right');
  assert.equal(GATE_DEFS[0]!.id, 'sheep'); assert.ok(GATE_DEFS[0]!.z === Math.max(...GATE_DEFS.map((g) => g.z)), 'in the north');
  let area = 0; GATE_DEFS.forEach((a, i) => { const b = GATE_DEFS[(i + 1) % GATE_DEFS.length]!; area += a.x * b.z - b.x * a.z; });
  assert.ok(area > 0, 'on a map with north up and east on the right the gates of chapter 3 go round counter-clockwise');
  const by = (id: string) => GATE_DEFS.find((g) => g.id === id)!;
  left('nehemiah', { x: 0, z: 900 }, { x: 0, z: 0 }, by('sheep'), 'from the north the Sheep Gate is on the left, the east'); right('nehemiah', { x: 0, z: 900 }, { x: 0, z: 0 }, by('fish'), 'and the Fish Gate west of it');
});

test("Ezekiel's temple: the water comes out south of the altar and south of the east gate (47:1-2)", async () => {
  const { STREAM_Z } = await import('../../src/walk/ezekiel-plan.ts');
  left('ezekiel', { x: 300, z: 0 }, { x: 0, z: 0 }, { x: 20, z: -STREAM_Z }, 'the stream, as herod-compass.ts stands it in the world');
  assert.match(src('src/walk/ezekiel-main.ts') + src('src/walk/ezekiel.ts') + src('src/walk/ezekiel-house.ts'), /planToWorld|boxToWorld/);
});

test("Herod's temple: the fortress at the north-west, the Mount of Olives to the east (Acts 1:12; 21:34-40)", async () => {
  const { HEROD_TOUR } = await import('../../src/walk/herod-tour.ts');
  const barracks = HEROD_TOUR.find((s) => /barracks/.test(s.en))!.at, olives = HEROD_TOUR.find((s) => /Mount of Olives/.test(s.en))!;
  right('herod', { x: 800, z: 0 }, { x: 0, z: 0 }, barracks, 'from the east the barracks are on the right, the north'); assert.ok(barracks.x < -100 && olives.x > 500);
  compass.set('herod'); assert.equal(compass.side, 1);
});

test('Babylon: the great gate is the north one, the river and the palace west of the way, the window toward Jerusalem west', async () => {
  const B = await import('../../src/walk/babylon-plan.ts'), north = { x: 0, z: B.WAY.north }, gate = { x: 0, z: 0 };
  assert.ok(B.WAY.north < B.PALACE.z0);
  right('babylon', north, gate, { x: B.PALACE.x0, z: 100 }, 'going in from the north the palace is on the right, the west'); right('babylon', north, gate, { x: B.RIVER.x, z: 60 }, 'and the river beyond it');
  right('babylon', { x: 57, z: 180 }, { x: 57, z: 240 }, { x: B.HOUSE.x0, z: 209 }, 'the open windows are in the west wall (Dan 6:10)'); assert.ok(B.TO_JERUSALEM > 255 && B.TO_JERUSALEM < 285);
});

test('the crossing goes from the west shore to the east; Jericho lies west of Gilgal and the Jordan (Josh 4:19)', async () => {
  const c = await import('../../src/walk/crossing-plan.ts'), j = await import('../../src/walk/jericho-plan.ts');
  assert.ok(c.ROUTE[0]![0] < c.ROUTE.at(-1)![0] && c.PILLAR.camp.x < 0);
  right('crossing', { x: 0, z: 100 }, { x: 0, z: 0 }, { x: c.HALF, z: 0 }, 'from the south the far shore, the east, is on the right');
  right('jericho', { x: 100, z: 300 }, { x: 100, z: 0 }, j.GILGAL, 'from the south Gilgal is on the right of the city, the east'); assert.ok(j.GILGAL.x < 2950 && j.jordan(2950, 0) > j.jordan(0, 0));
});

test('Capernaum has the lake on its south; from Bethlehem Moab is east', async () => {
  const c = await import('../../src/walk/capernaum-plan.ts'), b = await import('../../src/walk/bethlehem-plan.ts'), { BETHLEHEM_TOUR } = await import('../../src/walk/bethlehem-tour.ts');
  assert.ok(c.ground(0, 30) < c.ground(0, -30)); right('capernaum', { x: 60, z: 0 }, { x: 0, z: 0 }, { x: 0, z: -20 }, 'looking west the hills are on the right, the north'); left('capernaum', { x: 60, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 30 }, 'and the lake on the left');
  assert.ok(BETHLEHEM_TOUR[0]!.at.x > BETHLEHEM_TOUR[0]!.x, 'the first look, to Moab, is to the east'); assert.ok(b.GATE.x0 > 0);
  right('bethlehem', { x: 0, z: 200 }, { x: 0, z: 0 }, b.GATE && { x: b.FIELD.x0, z: -20 }, 'the fields lie on the east');
});

test('the ship lies west-bound on the south of Crete: the island on her right hand (Acts 27:7-12)', async () => {
  const v = await import('../../src/walk/voyage-plan.ts');
  assert.ok(v.ENDS.bow > v.ENDS.stern); assert.ok(v.crete(0, 400) > v.crete(0, -400), 'the land rises on +z');
  right('voyage', { x: 0, z: 0 }, { x: 30, z: 0 }, { x: 20, z: 200 }, 'Crete is to starboard, the north of a ship that goes west');
});

test('Mount Sinai: the morning sun and the evening sun are on opposite sides, and the side of the camp is left open by the text', async () => {
  const { LOOKS, resolveLook, sunVector } = await import('../../src/walk/render/looks.ts'); void LOOKS;
  // he faces the mountain (-z); the early sun on his left is the east, so he looks south
  assert.ok(sunVector(resolveLook('sinai', null)).x < 0 && sunVector(resolveLook('sinai', 'late')).x > 0);
});

test('the new Jerusalem: the gates named from Ezekiel 48 stand on their sides, in his order (Rev 21:13)', async () => {
  const n = await import('../../src/walk/new-jerusalem-plan.ts');
  assert.ok(n.GATES[0] < n.GATES[2]); assert.ok(n.LOOKOUT[0] > 0, 'seen from the east');
  right('new-jerusalem', { x: 500, z: 0 }, { x: 0, z: 0 }, { x: 0, z: n.GATES[0] }, 'from outside the east wall Joseph, the north one, is on the right');
  assert.deepEqual(n.TRIBES.east, ['ΙΩΣΗΦ', 'ΒΕΝΙΑΜΙΝ', 'ΔΑΝ']); assert.deepEqual(n.TRIBES.south, ['ΣΥΜΕΩΝ', 'ΙΣΣΑΧΑΡ', 'ΖΑΒΟΥΛΩΝ']);
});

test('the sun is in the east in the morning and in the west in the evening, and never in the north by day', async () => {
  const { resolveLook, sunVector } = await import('../../src/walk/render/looks.ts');
  const L = Object.assign({}, ...(await Promise.all([['babylon', 'BABYLON_LOOK'], ['bethlehem', 'BETHLEHEM_LOOK'], ['egypt', 'EGYPT_LOOK'], ['capernaum', 'CAPERNAUM_LOOK'], ['crossing', 'CROSSING_LOOK'], ['voyage', 'VOYAGE_LOOK']].map(async ([w, k]) => ({ [w!]: (await import(`../../src/walk/${w}-look.ts`))[k!] })))));
  const at = (walk: string, v: string | null) => { const base = L[walk], look = base ? { ...base, ...(v ? base.variants[v] : {}) } : resolveLook(walk as never, v), s = sunVector(look), n = PLAN_Z_NORTH.has(walk) ? 1 : -1, t = walk === 'voyage' ? -1 : 1;
    return { east: s.x * t, north: s.z * n * t }; };   // the ship heads west: her +x is west and her +z north
  for (const w of ['tabernacle', 'temple', 'nehemiah', 'jericho', 'herod', 'ezekiel', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage']) { const s = at(w, null); assert.ok(s.east > 0, `${w}: the morning sun is in the east`); }
  for (const w of ['tabernacle', 'temple', 'nehemiah', 'jericho', 'herod', 'ezekiel', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'palace']) assert.ok(at(w, null).north < .2, `${w}: and not in the north`);
  for (const [w, v] of [['palace', null], ['nehemiah', 'dedication'], ['crossing', null], ['bethlehem', 'evening'], ['egypt', 'after'], ['capernaum', 'evening'], ['babylon', 'evening']] as const) if (w !== 'babylon' && w !== 'capernaum' || L[w].variants[v!]) assert.ok(at(w, v).east < 0, `${w}: the evening sun is in the west`);
});

test('the 3D models: lampstand south, table north, the camp as Numbers 2 and 3 lay it', () => {
  const m = src('src/structures/monuments.ts');
  const z = (name: string) => Number(new RegExp(`${name}\\.position\\.set\\(3 \\* C, [\\d.]+ \\* C, (-?[\\d.]+) \\* C\\)`).exec(m)![1]);
  assert.ok(z('menorahHint') > 0 && z('tableHint') < 0);   // +z is south in the models, which no pass turns
  const v = src('src/structures/visions-and-temples.ts');
  for (const line of ['placeLeviteDivision(levX, 0, true, 4)', 'placeLeviteDivision(0, levZ, false, 9)', 'placeLeviteDivision(-levX, 0, true, 8)', 'placeLeviteDivision(0, -levZ, false, 7)']) assert.ok(v.includes(line), line);
  assert.match(v, /menorahGroup\.position\.set\(6 \* C, podiumH \+ 0\.5 \* C, 5\.2 \* C\)/);
});

test('the camp game: east on the right where the door is, north above', () => {
  assert.match(src('src/camp/camp.css'), /grid-template-areas: "\. north \." "west tent east" "\. south \."/);
  const svg = /data-spot="tent"[\s\S]*?<\/svg>/.exec(src('camp.html'))![0]; assert.match(svg, /class="door" x1="99"/); assert.match(svg, /class="in" x="15"/);
});

test('the tabernacle and temple games: table north, lampstand south; the Sea south-east; Jachin in the south place, Boaz in the north', async () => {
  const w = src('src/games/games/tabernacle/world.ts'), t = src('src/games/games/temple/world.ts');
  assert.match(w, /kind: 'table', x: -10, z: -3/); assert.match(w, /lamp\.z \?\? 2\.5/); assert.match(t, /piece\('sea', S, 48, drop \+ LIFT, 24,/);
  const zones = JSON.parse(src('src/games/data/temple.json')).zones; assert.ok(zones['porch-south'].rect[1] > 0 && zones['porch-north'].rect[3] < 0);
  const holy = JSON.parse(src('src/games/data/tabernacle.json')).zones; assert.ok(holy['holy-south'].rect[1] >= 0 && holy['holy-north'].rect[3] <= 0);
  const { OrthographicCamera, Vector3 } = THREE, c = new OrthographicCamera(-9, 9, 9, -9, .1, 99); c.position.set(20, 20, 20); c.lookAt(0, 0, 0); c.updateMatrixWorld(true);
  assert.ok(new Vector3(0, 0, 5).project(c).x < 0 && new Vector3(5, 0, 0).project(c).x > 0, 'the games look from the south-east: south on the left hand, east on the right');
});
