// Herod's temple: what a visitor stands on, sees and reads. The page's own Walker and Tour are used on the page's own building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildHerodWalk } from './fixtures/walk-builders.ts';
import * as THREE from 'three';
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const { SUBJECTS, corners, subjectBox, installTourFraming, CAMERA_CLEARANCE } = await import('../../src/walk/tour-framing.ts');
const { Tour } = await import('../../src/walk/tour.ts');
const { HEROD_TOUR } = await import('../../src/walk/herod-tour.ts');
const { LEVEL } = await import('../../src/walk/herod-plan.ts');
const { figureToWorld } = await import('../../src/walk/herod-compass.ts');
const { herodPeople } = await import('../../src/walk/herod-life.ts');
const { CUBIT: C } = await import('../../src/walk/herod.ts');
const herod = await buildHerodWalk(); herod.ready.catch(() => {});
const EYE = 1.65;
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/** Set the walker down (cubits, z south), walk through the points, and say where the feet end, in cubits. */
function go(points: [number, number][], ceiling: number) {
  const w = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, herod.colliders, { platforms: herod.platforms, floorY: herod.floorY });
  const [x, z] = points[0]!; w.moveTo(x * C, z * C, 0, (ceiling + 2) * C); (w as any).keys.add('KeyW');
  for (const [tx, tz] of points.slice(1)) for (let t = 0; t < 90; t += 1 / 60) {
    const dx = w.position.x - tx * C, dz = w.position.z - tz * C; if (Math.hypot(dx, dz) < 0.3) break;
    w.yaw.rotation.y = Math.atan2(dx, dz); w.update(1 / 60);
  }
  return { x: w.position.x / C, z: w.position.z / C, y: (w.position.y - EYE) / C };
}

test('every stop frames its subject, clear of every wall, on phones and desktops', () => {
  assert.equal(SUBJECTS.herod.length, HEROD_TOUR.length);
  const bad: string[] = [];
  for (const [w, h] of [[375, 667], [390, 844], [768, 1024], [1280, 800], [844, 390]] as const) HEROD_TOUR.forEach((stop, i) => {
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.04, 10000), tour = new Tour(C, HEROD_TOUR);
    installTourFraming(tour, camera, 'herod', HEROD_TOUR, () => C, () => herod.colliders);
    const pose = tour.goTo(i); camera.position.set(pose.x, pose.y, pose.z); camera.quaternion.setFromEuler(new THREE.Euler(pose.pitch, pose.yaw, 0, 'YXZ')); camera.updateMatrixWorld(true);
    const ys = corners(subjectBox('herod', i, stop, w / h)).map((c) => c.multiplyScalar(C).project(camera).y), tall = (Math.min(1, Math.max(...ys)) - Math.max(-1, Math.min(...ys))) / 2;
    if (tall < 0.35 - 1e-6) bad.push(`${i + 1} ${w}x${h}: subject fills ${tall.toFixed(2)}`);
    if (herod.colliders.some((b) => b.clone().expandByScalar(CAMERA_CLEARANCE - 0.001).containsPoint(camera.position))) bad.push(`${i + 1} ${w}x${h}: camera in a wall`);
  });
  assert.deepEqual(bad, []);
});

test('between stops the tour goes round walls and through doors, and never sinks into a stair', () => {
  const bad: string[] = [];
  HEROD_TOUR.forEach((s, i) => {
    if (!i || s.cut) return;
    const a = HEROD_TOUR[i - 1]!, line = [a, ...(s.via ?? []), s], lengths = line.slice(1).map((p, k) => Math.hypot(p.x - line[k]!.x, p.z - line[k]!.z)), all = lengths.reduce((n, l) => n + l, 0);
    let done = 0;
    for (let k = 1; k < line.length; k++) {
      for (let t = 0; t <= 1; t += 0.02) {
        // the tour raises the eye with the distance gone, as Tour does
        const p = new THREE.Vector3(THREE.MathUtils.lerp(line[k - 1]!.x, line[k]!.x, t) * C, 0, THREE.MathUtils.lerp(line[k - 1]!.z, line[k]!.z, t) * C);
        p.y = THREE.MathUtils.lerp(a.y!, s.y!, (done + lengths[k - 1]! * t) / all) * C;
        const over = p.y - herod.standY(p.x, p.z), at = `to stop ${i + 1}, leg ${k} at ${(p.x / C).toFixed(1)}, ${(p.z / C).toFixed(1)}`;
        if (herod.colliders.some((b) => b.containsPoint(p))) { bad.push(`${at}: in stone`); break; }
        if (over < 0.9) { bad.push(`${at}: ${over.toFixed(2)} m over the floor`); break; }
      }
      done += lengths[k - 1]!;
    }
  });
  assert.deepEqual(bad, []);
});

test('a visitor climbs from the outer court through the eastern gate, the women\'s court and the round steps to the altar court', () => {
  const women = go([[236, 0], [190, 0], [150, 0]], 0);
  assert.ok(Math.abs(women.y - LEVEL.women) < 0.3 && women.x < 152, JSON.stringify(women));
  const israel = go([[150, 0], [97.5, 0], [60, 0], [20, 0]], LEVEL.women);
  assert.ok(Math.abs(israel.y - LEVEL.israel) < 0.3 && israel.x < 22, JSON.stringify(israel));
  const porch = go([[-34, 0], [-60, 0], [-90, 0]], LEVEL.priests);
  assert.ok(Math.abs(porch.y - LEVEL.house) < 0.3 && porch.x < -88, `up the steps of the porch into the holy place: ${JSON.stringify(porch)}`);
});

test('the pilgrims\' stair and tunnel lead from the southern street up into the outer court', () => {
  const end = go([[-54, 400], [-54, 340], [-54, 300], [-54, 250]], LEVEL.plaza);
  assert.ok(Math.abs(end.y) < 0.3 && end.z < 252, JSON.stringify(end));
});

test('walls hold: the balustrade, the sanctuary\'s side and the outer wall cannot be walked through', () => {
  assert.ok(go([[60, 130], [60, 60]], 0).z > 99, 'balustrade');
  const side = go([[-90, 60], [-90, 0]], LEVEL.priests); assert.ok(side.z > 20, `the house: ${JSON.stringify(side)}`);
  assert.ok(go([[285, 40], [330, 40]], 0).x < 302, 'east wall');
});

test('people stand on what is drawn under them and none stands in a wall', () => {
  const ground = (x: number, z: number) => herod.standY(x * C, -z * C) / C, people = herodPeople(ground, false).map(figureToWorld), bad: string[] = [];
  assert.ok(people.length > 200, `${people.length} people`);
  for (const p of people) {
    const q = new THREE.Vector3(p.x * C, 0, p.z * C); if (Math.abs(p.y! - herod.standY(q.x, q.z) / C) > 0.6) bad.push(`${p.kind} ${p.x.toFixed(1)}, ${p.z.toFixed(1)}: at ${p.y!.toFixed(1)}, floor ${(herod.standY(q.x, q.z) / C).toFixed(1)}`);
    q.y = p.y! * C + 1; if (herod.colliders.some((b) => b.containsPoint(q))) bad.push(`${p.kind} ${p.x.toFixed(1)}, ${p.z.toFixed(1)}: in a wall`);
  }
  assert.deepEqual(bad, []);
});

test('west is before the visitor and south at his left: the plan is not a mirror image', () => {
  const v = (t: string) => HEROD_TOUR.find((s) => s.en.startsWith(t))!;
  assert.ok(v('The royal portico').z > 0 && v('The southern stair').z > 0, 'the south is +z');
  assert.ok(v('Stairs of the barracks').z < 0, 'the Antonia is north');
  assert.ok(v('The Mount of Olives').x > 300 && v('The most holy place').x < 0, 'the Mount of Olives is east, the house west');
});

test('the inner room is empty; no figure is named, no one is called Jesus, and writers outside Scripture are named', () => {
  const room = new THREE.Box3(new THREE.Vector3(-133.2 * C, (LEVEL.house + 0.5) * C, -9.2 * C), new THREE.Vector3(-114.5 * C, (LEVEL.house + 12) * C, 9.2 * C)), found: string[] = [], v = new THREE.Vector3(), m = new THREE.Matrix4();
  herod.group.updateMatrixWorld(true);
  herod.group.traverse((o) => {
    const mesh = o as THREE.InstancedMesh; if (!mesh.isMesh) return; const at = mesh.geometry.getAttribute('position');
    for (let n = 0; n < (mesh.isInstancedMesh ? mesh.count : 1); n++) { if (mesh.isInstancedMesh) { mesh.getMatrixAt(n, m); m.premultiply(mesh.matrixWorld); } else m.copy(mesh.matrixWorld); for (let i = 0; i < at.count; i += 1) if (room.containsPoint(v.fromBufferAttribute(at, i).applyMatrix4(m))) { found.push(`${v.toArray().map((k) => (k / C).toFixed(1))} ` + o.name || (mesh.material as THREE.Material).name); return; } }
  });
  assert.deepEqual([...new Set(found)], [], 'nothing stands above the low rock of the floor (Mishnah, Yoma 5:2)');
  const text = HEROD_TOUR.map((s) => `${s.en}${s.zh}${s.ru}`).join('\n');
  assert.doesNotMatch(text, /Jesus|Christ|耶稣|基督|Иисус|Христ/);
  const page = read('herod.html'); assert.match(page, /Josephus/); assert.match(page, /Middot/); assert.match(page, /约瑟夫/); assert.match(page, /Флави/);
});

test('the Measures card quotes John 2:20 from the repo\'s own Bibles, and is complete in Russian', async () => {
  const { RU_CARDS_HEROD } = await import('../../src/structures/specs-ru/herod.ts');
  const all = read('src/structures/specs.ts'), at = all.indexOf("id: 'herod-sanctuary'"), card = all.slice(at, all.indexOf('\n  {\n', at)), ru = RU_CARDS_HEROD['herod-sanctuary']!;   // read as text: specs.ts itself needs Vite
  const verse = (v: string): string => JSON.parse(read(`public/data/reader/text/${v}/43.json`))[1][19];
  assert.ok(card.includes(`textEn: '${verse('bsb-yhwh')}'`)); assert.equal(ru.text, verse('rst-yhwh'));
  assert.deepEqual(Object.keys(ru.dims!), [...card.matchAll(/key: '(\w+)',\s+zh:[^\n]*cubits/g)].map((m) => m[1]));
  const items = (name: string, mark: RegExp) => { const b = card.slice(card.indexOf(`    ${name}: [`)); return [...b.slice(0, b.indexOf('\n    ],')).matchAll(mark)].length; };
  assert.equal(ru.counts!.length, items('counts', /zh:/g)); assert.equal(ru.unstated!.length, items('unstated', /zh:/g)); assert.equal(ru.compare!.length, items('compare', /zh:/g));
});
