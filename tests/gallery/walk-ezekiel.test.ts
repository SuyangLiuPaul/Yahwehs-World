// Ezekiel's temple: what a visitor stands on, sees and reads. The page's own Walker and Tour are used on the page's own building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildEzekielWalk } from './fixtures/walk-builders.ts';
import * as THREE from 'three';
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const { SUBJECTS, corners, subjectBox, installTourFraming, CAMERA_CLEARANCE } = await import('../../src/walk/tour-framing.ts');
const { Tour } = await import('../../src/walk/tour.ts');
const { EZEKIEL_TOUR } = await import('../../src/walk/ezekiel-tour.ts');
const { LEVEL } = await import('../../src/walk/ezekiel-plan.ts');
const { figureToWorld } = await import('../../src/walk/herod-compass.ts');
const { ezekielPeople } = await import('../../src/walk/ezekiel-life.ts');
const { CUBIT: C } = await import('../../src/walk/ezekiel.ts');
const built = await buildEzekielWalk(); built.ready.catch(() => {});
const EYE = 1.65;
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/** Set the walker down (cubits, z south), walk through the points, and say where the feet end, in cubits. */
function go(points: [number, number][], ceiling: number) {
  const w = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, built.colliders, { platforms: built.platforms, floorY: built.floorY });
  const [x, z] = points[0]!; w.moveTo(x * C, z * C, 0, (ceiling + 2) * C); (w as any).keys.add('KeyW');
  for (const [tx, tz] of points.slice(1)) for (let t = 0; t < 90; t += 1 / 60) {
    const dx = w.position.x - tx * C, dz = w.position.z - tz * C; if (Math.hypot(dx, dz) < 0.3) break;
    w.yaw.rotation.y = Math.atan2(dx, dz); w.update(1 / 60);
  }
  return { x: w.position.x / C, z: w.position.z / C, y: (w.position.y - EYE) / C };
}

test('every stop frames its subject, clear of every wall, on phones and desktops', () => {
  assert.equal(SUBJECTS.ezekiel.length, EZEKIEL_TOUR.length);
  const bad: string[] = [];
  for (const [w, h] of [[375, 667], [390, 844], [768, 1024], [1280, 800], [844, 390]] as const) EZEKIEL_TOUR.forEach((stop, i) => {
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.04, 10000), tour = new Tour(C, EZEKIEL_TOUR);
    installTourFraming(tour, camera, 'ezekiel', EZEKIEL_TOUR, () => C, () => built.colliders);
    const pose = tour.goTo(i); camera.position.set(pose.x, pose.y, pose.z); camera.quaternion.setFromEuler(new THREE.Euler(pose.pitch, pose.yaw, 0, 'YXZ')); camera.updateMatrixWorld(true);
    const ys = corners(subjectBox('ezekiel', i, stop, w / h)).map((c) => c.multiplyScalar(C).project(camera).y), tall = (Math.min(1, Math.max(...ys)) - Math.max(-1, Math.min(...ys))) / 2;
    if (tall < 0.35 - 1e-6) bad.push(`${i + 1} ${w}x${h}: subject fills ${tall.toFixed(2)}`);
    if (built.colliders.some((b) => b.clone().expandByScalar(CAMERA_CLEARANCE - 0.001).containsPoint(camera.position))) bad.push(`${i + 1} ${w}x${h}: camera in a wall`);
  });
  assert.deepEqual(bad, []);
});

test('between stops the tour goes round walls and through doors, and never sinks into a stair', () => {
  const bad: string[] = [];
  EZEKIEL_TOUR.forEach((s, i) => {
    if (!i || s.cut) return;
    const a = EZEKIEL_TOUR[i - 1]!, line = [a, ...(s.via ?? []), s], lengths = line.slice(1).map((p, k) => Math.hypot(p.x - line[k]!.x, p.z - line[k]!.z)), all = lengths.reduce((n, l) => n + l, 0);
    let done = 0;
    for (let k = 1; k < line.length; k++) {
      for (let t = 0; t <= 1; t += 0.02) {
        // the tour raises the eye with the distance gone, as Tour does
        const p = new THREE.Vector3(THREE.MathUtils.lerp(line[k - 1]!.x, line[k]!.x, t) * C, 0, THREE.MathUtils.lerp(line[k - 1]!.z, line[k]!.z, t) * C);
        p.y = THREE.MathUtils.lerp(a.y!, s.y!, (done + lengths[k - 1]! * t) / all) * C;
        const over = p.y - built.standY(p.x, p.z), at = `to stop ${i + 1}, leg ${k} at ${(p.x / C).toFixed(1)}, ${(p.z / C).toFixed(1)}`;
        if (built.colliders.some((b) => b.containsPoint(p))) { bad.push(`${at}: in stone`); break; }
        if (over < 0.9) { bad.push(`${at}: ${over.toFixed(2)} m over the floor`); break; }
      }
      done += lengths[k - 1]!;
    }
  });
  assert.deepEqual(bad, []);
});

test('a visitor goes in by the east gate, across the court, up to the altar and into the house', () => {
  const outer = go([[284, 0], [262, 0], [225, 0], [180, 0]], LEVEL.outside);
  assert.ok(Math.abs(outer.y - LEVEL.outer) < 0.3 && outer.x < 182, JSON.stringify(outer));
  const inner = go([[130, 0], [104, 0], [75, 0], [40, 0]], LEVEL.outer);
  assert.ok(Math.abs(inner.y - LEVEL.inner) < 0.3 && inner.x < 42, JSON.stringify(inner));
  const altar = go([[34, 0], [20, 0], [8, 0]], LEVEL.inner);
  assert.ok(altar.y > LEVEL.inner + 9, `up the altar's steps from the east (43:17): ${JSON.stringify(altar)}`);
  const house = go([[-24, 0], [-45, 0], [-70, 0], [-100, 0]], LEVEL.inner);
  assert.ok(Math.abs(house.y - LEVEL.house) < 0.3 && house.x < -98, `ten steps and through the porch: ${JSON.stringify(house)}`);
});

test('in by the north gate and out by the south, as 46:9 has the people go', () => {
  const north = go([[0, -286], [0, -262], [0, -225], [0, -180]], LEVEL.outside);
  assert.ok(Math.abs(north.y - LEVEL.outer) < 0.3 && north.z > -182, JSON.stringify(north));
  const court = go([[0, -130], [0, -104], [0, -75], [0, -40]], LEVEL.outer);
  assert.ok(Math.abs(court.y - LEVEL.inner) < 0.3 && court.z > -42, JSON.stringify(court));
  const south = go([[0, 180], [0, 225], [0, 270]], LEVEL.outer);
  assert.ok(south.y < LEVEL.outside + 1 && south.z > 268, JSON.stringify(south));
});

test('walls hold, and the shut east gate stops a visitor while the open one does not', () => {
  assert.ok(go([[290, 60], [230, 60]], LEVEL.outside).x > 249, 'the outer wall');
  const side = go([[-90, 60], [-90, 0]], LEVEL.inner); assert.ok(side.z > 24, `the side rooms: ${JSON.stringify(side)}`);
  assert.ok(go([[290, 17], [230, 17]], LEVEL.outside).x > 249, 'where the water comes out');
  built.setShut(true); assert.ok(go([[284, 0], [262, 0], [225, 0]], LEVEL.outside).x > 244, 'the gate is shut (44:2)');
  built.setShut(false); assert.ok(go([[284, 0], [262, 0], [225, 0]], LEVEL.outside).x < 227, 'the gate is open before that');
});

test('beside its steps a gate is stone: nobody walks in under its floor, from outside or from the court', () => {
  const bad: string[] = [];
  for (const [from, to] of [[266, 236], [116, 86]] as const) for (const v of [-10.4, 10.4]) for (const side of ['east', 'north', 'south'] as const) {
    const at = (u: number): [number, number] => (side === 'east' ? [u, v] : side === 'north' ? [v, -u] : [v, u]);
    const end = go([at(from), at(to)], from > 200 ? LEVEL.outside : LEVEL.outer), floor = built.standY(end.x * C, end.z * C) / C;
    if (end.y < floor - 0.6) bad.push(`${side} gate at ${from}, ${v}: feet at ${end.y.toFixed(1)} under a floor at ${floor.toFixed(1)}`);
  }
  assert.deepEqual(bad, []);
});

test('people stand on what is drawn under them and none stands in a wall', () => {
  const ground = (x: number, z: number) => built.standY(x * C, -z * C) / C, people = ezekielPeople(ground, false).map(figureToWorld), bad: string[] = [];
  assert.ok(people.length > 120, `${people.length} people`);
  for (const p of people) {
    const q = new THREE.Vector3(p.x * C, 0, p.z * C); if (Math.abs(p.y! - built.standY(q.x, q.z) / C) > 0.6) bad.push(`${p.kind} ${p.x.toFixed(1)}, ${p.z.toFixed(1)}: at ${p.y!.toFixed(1)}, floor ${(built.standY(q.x, q.z) / C).toFixed(1)}`);
    q.y = p.y! * C + 1; if (built.colliders.some((b) => b.containsPoint(q))) bad.push(`${p.kind} ${p.x.toFixed(1)}, ${p.z.toFixed(1)}: in a wall`);
  }
  assert.deepEqual(bad, []);
});

test('the plan is not a mirror image: the water is south of the altar, the tables at the north gate', () => {
  const v = (t: string) => EZEKIEL_TOUR.find((s) => s.en.startsWith(t))!;
  assert.ok(v('Water from under the threshold').at.z > 0, 'south is +z (47:1)'); assert.ok(v('The inner north gate').z < 0);
  assert.ok(v('Trees on both banks').x > 250 && v('The most holy place').x < 0, 'the river is east, the house west');
});

test('the measures drawn are the chapters\' own', () => {
  const n = built.counts;
  assert.deepEqual([n.gates, n.chambers, n.tables, n.stoneTables, n.steps, n.kitchens], [6, 30, 8, 4, 10, 4]);   // 40:6-37; 40:17; 40:41; 40:42; 40:49; 46:21
  const steps = (stepsRise: number, from: number, to: number) => Math.round((to - from) / stepsRise);
  assert.equal(steps(0.5, LEVEL.outside, LEVEL.outer), 7); assert.equal(steps(0.5, LEVEL.outer, LEVEL.inner), 8);              // 40:22; 40:31
  assert.equal(LEVEL.house - LEVEL.inner, 6);                                                                                 // one rod, 41:8
});

test('the most holy place is empty; no figure is named; 43:4-5 is Scripture\'s own words and nothing else', () => {
  const room = new THREE.Box3(new THREE.Vector3(-133.4 * C, (LEVEL.house + 0.5) * C, -8 * C), new THREE.Vector3(-117 * C, (LEVEL.house + 12) * C, 8 * C)), found: string[] = [], v = new THREE.Vector3(), m = new THREE.Matrix4();
  built.group.updateMatrixWorld(true);
  built.group.traverse((o) => {
    const mesh = o as THREE.InstancedMesh; if (!mesh.isMesh) return; const at = mesh.geometry.getAttribute('position');
    for (let n = 0; n < (mesh.isInstancedMesh ? mesh.count : 1); n++) { if (mesh.isInstancedMesh) { mesh.getMatrixAt(n, m); m.premultiply(mesh.matrixWorld); } else m.copy(mesh.matrixWorld); for (let i = 0; i < at.count; i += 1) if (room.containsPoint(v.fromBufferAttribute(at, i).applyMatrix4(m))) { found.push(o.name || (mesh.material as THREE.Material).name); return; } }
  });
  assert.deepEqual([...new Set(found)], []);
  const page = read('ezekiel.html'), text = EZEKIEL_TOUR.map((s) => `${s.en}${s.zh}${s.ru}`).join('\n') + page.slice(page.indexOf('id="gate"'));
  assert.doesNotMatch(text, /Jesus|Christ|Trinity|耶稣|基督|三位|Иисус|Христ|Троиц|fulfilled in|millenn|Millenn/);
  const en = JSON.parse(read('public/data/bible/bsb-yhwh.json')).books[25][42], zh = JSON.parse(read('public/data/bible/cuvs-yhwh.json')).books[25][42], ru = JSON.parse(read('public/data/reader/text/rst-yhwh/26.json'))[42];
  for (const [index, verse] of [[11, 3], [12, 4]] as const) { const s = EZEKIEL_TOUR[index]!; assert.match(s.ref, new RegExp(`43:${verse + 1}$`)); assert.equal(s.en, en[verse]); assert.equal(s.zh, zh[verse]); assert.equal(s.ru, ru[verse]); }
  const main = read('src/walk/ezekiel-main.ts'); assert.match(main, /const alone = index === 11 \|\| index === 12/, 'nobody stands in the courts there');
  assert.match(page, /Readers of Scripture understand these chapters in different ways/); assert.match(page, /有不同的理解/); assert.match(page, /понимают эти главы по-разному/);
});

test('the man of 40:3 is a living man: no light, no halo, no name; and no card draws a throne of a vision (Isaiah 6, Ezekiel 1, Revelation 4)', () => {
  const src = (p: string) => read(`src/${p}`);
  const man = src('walk/ezekiel-man.ts').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(man, /emissive|PointLight|SpotLight|Sprite|castBronze|halo/i);
  for (const p of ['structures/specs.ts', 'structures/specs-lite.ts', 'structures/build.ts', 'structures/visions-and-temples.ts', 'structures/apocalyptic-and-acts.ts', 'structures/gospel-and-prophetic-scenes.ts']) assert.doesNotMatch(src(p), /ezekiel-?wheels|isaiah-?throne|rev4-?throne/i, p);
});

test('names, cards and notes keep to the verse they cite, in every language', () => {
  const page = read('ezekiel.html'), specs = read('src/structures/specs.ts'), stop = (i: number) => EZEKIEL_TOUR[i]!;
  assert.match(stop(3).zh, /铺石地上有三十间屋子/);                                                   // 40:17
  assert.match(stop(4).en, /inner north gate/); assert.match(stop(4).ru, /Внутренние северные/);      // 40:35-43
  assert.doesNotMatch(stop(6).ru, /столба ворот/); assert.match(stop(14).en, /under the threshold/);  // 40:48-49; 47:1
  assert.match(specs, /zh: '门口宽', +en: 'Entrance width'.*40:11/); assert.doesNotMatch(page, /四围的总长/);
  const out = page.indexOf('What we leave out'), man = page.indexOf('The man whose appearance'), cherub = page.indexOf('Each carved cherub');
  assert.ok(man > 0 && man < out && cherub > man && cherub < out, 'what is drawn is not listed under what is left out');
  for (const p of ['src/catalogue.ts', 'src/site-shell.ts']) assert.doesNotMatch(read(p), /以西结书 40–47[^\n]*(活水|三座大门)/, p);      // 40:6-37; 47:1
});

test('a Russian reader is given the Synodal number of a psalm', () => {
  const lines = JSON.parse(read('public/data/walker-lines.json'));
  assert.deepEqual(['courts', 'glad', 'prayer'].map((k) => lines[k].ru.ref), ['Псалтирь 83:1–2', 'Псалтирь 121:1', 'Псалтирь 99:4']);
});

test('on a phone the hint stands over the bar, the card\'s own lights compile, and no label is cut', () => {
  assert.match(read('src/walk/ui/tour-ui.ts'), /--walk-hud-h', `\$\{Math\.round\(innerHeight - hud\.getBoundingClientRect\(\)\.top\)\}px`/);      // the bar stands above the credit line and the tabs
  assert.match(read('src/walk/render/chunks.ts'), /#if defined\( RE_Direct \) && defined\( STANDARD \)/);
  assert.doesNotMatch(read('src/structures/panel.css').match(/\.mp-cmp-lbl \{[^}]*\}/)![0], /ellipsis|nowrap/);
});
