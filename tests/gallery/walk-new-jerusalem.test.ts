// The New Jerusalem: what a visitor stands on, sees and reads. The page's own Walker and Tour are used on the page's own building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildNewJerusalemWalk } from './fixtures/walk-builders.ts';
import * as THREE from 'three';
Object.assign(document, { addEventListener() {} });
Object.assign(globalThis, { addEventListener() {} });
const { Walker } = await import('../../src/walk/controls.ts');
const { SUBJECTS, corners, subjectBox, installTourFraming, CAMERA_CLEARANCE } = await import('../../src/walk/tour-framing.ts');
const { Tour } = await import('../../src/walk/tour.ts');
const { NEW_JERUSALEM_TOUR: TOUR } = await import('../../src/walk/new-jerusalem-tour.ts');
const { APOSTLES, COURSE, CUBIT: C, GATES, HALF, landCubits, SIDE, STONES, TRIBES, WALL } = await import('../../src/walk/new-jerusalem-plan.ts');
const { cityPeople } = await import('../../src/walk/new-jerusalem-life.ts');
const built = await buildNewJerusalemWalk();
const EYE = 1.65, read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

function go(points: [number, number][]) {
  const w = new Walker(new THREE.PerspectiveCamera(), { addEventListener() {} } as any, built.colliders, { platforms: built.platforms, floorY: built.floorY });
  const [x, z] = points[0]!; w.moveTo(x * C, z * C, 0, built.standY(x * C, z * C) + 2 * C); (w as any).keys.add('KeyW');
  for (const [tx, tz] of points.slice(1)) for (let t = 0; t < 90; t += 1 / 60) {
    const dx = w.position.x - tx * C, dz = w.position.z - tz * C; if (Math.hypot(dx, dz) < 0.3) break;
    w.yaw.rotation.y = Math.atan2(dx, dz); w.update(1 / 60);
  }
  return { x: w.position.x / C, z: w.position.z / C, y: (w.position.y - EYE) / C };
}

test('every stop frames its subject, over the ground and clear of every wall, on phones and desktops', () => {
  assert.equal(SUBJECTS['new-jerusalem'].length, TOUR.length);
  const bad: string[] = [];
  for (const [w, h] of [[375, 667], [390, 844], [768, 1024], [1280, 800], [844, 390]] as const) TOUR.forEach((stop, i) => {
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.04, 10000), tour = new Tour(C, TOUR);
    installTourFraming(tour, camera, 'new-jerusalem', TOUR, () => C, () => built.colliders);
    const pose = tour.goTo(i); camera.position.set(pose.x, pose.y, pose.z); camera.quaternion.setFromEuler(new THREE.Euler(pose.pitch, pose.yaw, 0, 'YXZ')); camera.updateMatrixWorld(true);
    const ys = corners(subjectBox('new-jerusalem', i, stop, w / h)).map((c) => c.multiplyScalar(C).project(camera).y), tall = (Math.min(1, Math.max(...ys)) - Math.max(-1, Math.min(...ys))) / 2;
    if (tall < 0.35 - 1e-6) bad.push(`${i + 1} ${w}x${h}: subject fills ${tall.toFixed(2)}`);
    if (pose.y - built.standY(pose.x, pose.z) < 1.1) bad.push(`${i + 1} ${w}x${h}: ${(pose.y - built.standY(pose.x, pose.z)).toFixed(1)} m over the ground`);
    if (built.colliders.some((b) => b.clone().expandByScalar(CAMERA_CLEARANCE - 0.001).containsPoint(camera.position))) bad.push(`${i + 1} ${w}x${h}: camera in a wall`);
  });
  assert.deepEqual(bad, []);
});

test('from the mountain the whole city lies in sight: no hill stands before a corner or a gate of its near side', () => {
  const eye = TOUR[0]!, bad: string[] = [];
  assert.ok(eye.y! - landCubits(eye.x, eye.z) > 4 && eye.y! - landCubits(eye.x, eye.z) < 12, 'one stands on the mountain');
  for (const [x, y, z] of [[0, 144, 600], [0, 144, -600], [-1200, 144, 600], [-1200, 144, -600], ...GATES.map((g) => [20, 20, g])] as [number, number, number][])
    for (let t = 0.03; t < 0.97; t += 0.01) { const px = eye.x + (x - eye.x) * t, pz = eye.z + (z - eye.z) * t, py = eye.y! + (y - eye.y!) * t; if (px > 20 && landCubits(px, pz) > py) { bad.push(`${x}, ${z} behind the hill at ${px.toFixed(0)}, ${pz.toFixed(0)}`); break; } }
  assert.deepEqual(bad, []);
});

test('on a phone the first stop holds the city from corner to corner', () => {
  for (const [w, h] of [[375, 667], [390, 844]] as const) {
    const at = (i: number, x: number, y: number, z: number) => {
      const camera = new THREE.PerspectiveCamera(50, w / h, 0.04, 10000), tour = new Tour(C, TOUR); installTourFraming(tour, camera, 'new-jerusalem', TOUR, () => C, () => built.colliders);
      const pose = tour.goTo(i); camera.position.set(pose.x, pose.y, pose.z); camera.quaternion.setFromEuler(new THREE.Euler(pose.pitch, pose.yaw, 0, 'YXZ')); camera.updateMatrixWorld(true);
      return new THREE.Vector3(x, y, z).multiplyScalar(C).project(camera);
    };
    for (const x of [0, -1200]) for (const z of [600, -600]) { const q = at(0, x, 144, z); assert.ok(Math.abs(q.x) < 1 && Math.abs(q.y) < 1, `${w}: the corner ${x}, ${z} at ${q.x.toFixed(2)}, ${q.y.toFixed(2)}`); }
  }
});

test('nobody walks close before the camera at the gate, where his feet would be cut off', () => {
  const s = TOUR[3]!; assert.deepEqual(cityPeople(built.ground, true).filter((f) => f.x > 66 && f.x < s.x + 20 && Math.abs(-f.z - s.z) < 14).map((f) => `${f.x.toFixed(0)}, ${(-f.z).toFixed(0)}`), []);
});

test('between stops the tour goes through the gate and round the walls', () => {
  const bad: string[] = [];
  TOUR.forEach((s, i) => {
    if (!i || s.cut) return;
    const line = [TOUR[i - 1]!, ...(s.via ?? []), s];
    for (let k = 1; k < line.length; k++) for (let t = 0; t <= 1; t += 0.02) {
      const p = new THREE.Vector3(THREE.MathUtils.lerp(line[k - 1]!.x, line[k]!.x, t) * C, 2, THREE.MathUtils.lerp(line[k - 1]!.z, line[k]!.z, t) * C);
      if (built.colliders.some((b) => b.containsPoint(p))) { bad.push(`to stop ${i + 1}, leg ${k} at ${(p.x / C).toFixed(1)}, ${(p.z / C).toFixed(1)}`); break; }
    }
  });
  assert.deepEqual(bad, []);
});

test('a visitor goes in by every gate in front of him, up the street and over the bridge; the wall and the river hold', () => {
  for (const g of GATES) { const p = go([[60, g], [-60, g]]); assert.ok(p.x < -57, `the gate at ${g}: ${JSON.stringify(p)}`); };
  assert.ok(go([[60, 90], [-60, 90]]).x > 10, 'the wall');
  assert.ok(go([[60, 0], [-50, 0], [-60, -32], [-300, -34]]).x < -297, 'up the street');
  const over = go([[-158, -34], [-158, 34]]); assert.ok(over.z > 31, `over the bridge: ${JSON.stringify(over)}`);
  assert.ok(go([[-300, -34], [-300, 34]]).z < -7, 'the river');
});

test('people stand on what is drawn under them, and none in a wall', () => {
  const bad: string[] = [], people = cityPeople(built.ground, false);
  assert.ok(people.length > 60, `${people.length} people`);
  for (const f of people) { const x = f.x, z = -f.z, q = new THREE.Vector3(x * C, 0, z * C), floor = built.ground(x, z); if (f.y !== undefined && Math.abs(f.y - floor) > 0.6) bad.push(`${f.kind} ${x.toFixed(0)}, ${z.toFixed(0)}: ${f.y} over ${floor}`); q.y = floor * C + 1; if (built.colliders.some((b) => b.containsPoint(q))) bad.push(`${f.kind} ${x.toFixed(0)}, ${z.toFixed(0)}: in a wall`); }
  assert.deepEqual(bad, []);
});

test('the measures drawn are the chapters\' own', () => {
  assert.equal(WALL.height, 144); assert.equal(SIDE, 1200); assert.equal(HALF * 2, SIDE); assert.equal(COURSE.count, 12);   // 21:16-17, 19-20
  assert.equal(built.counts.gates, 12); assert.equal(GATES.length, 3); assert.equal(STONES.length, 12);                         // 21:12-13
  assert.equal(APOSTLES.length, 12); assert.equal(new Set(APOSTLES).size, 12); assert.equal(new Set([...TRIBES.east, ...TRIBES.south]).size, 6);
  let gates = 0; built.group.traverse((o) => { if (o.name === 'Gate, one pearl') gates++; }); assert.equal(gates, 12);
});

test('nothing stands for God: no throne, no lamp, no sun, no figure or shining thing at the head of the river', () => {
  const code = ['city', 'houses', 'land', 'life', 'surfaces', 'plan', 'main'].map((f) => read(`src/walk/new-jerusalem-${f}.ts`)).join('\n').replace(/\/\/.*$/gm, '').replace(/\/\*(?!\s*glsl)[\s\S]*?\*\//g, '');
  assert.doesNotMatch(code, /throne|lamb\b|rainbow|halo|angel|emissive|PointLight|SpotLight|DirectionalLight|'(sheep|dove)'/i);
  assert.match(read('src/walk/render/looks.ts'), /'new-jerusalem': \{[\s\S]{0,400}intensity: 0, on: false/);
  const sky = [...read('src/walk/new-jerusalem-surfaces.ts').matchAll(/AIR\.(low|high)\.value\.setRGB\(([^)]+)\)/g)].map((m) => { const [r, g, b] = m[2]!.split(',').map(Number); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; });
  assert.equal(sky.length, 2); assert.ok(sky[0]! / sky[1]! < 1.06, `the sky at the end of the river is no brighter than overhead: ${sky}`);
  assert.ok(cityPeople(built.ground, false).every((f) => f.x > -460), 'nobody is drawn far up the street');
  const page = read('new-jerusalem.html'), shown = page.slice(page.indexOf('id="gate"')), all = shown + TOUR.map((s) => `${s.en}${s.zh}${s.ru}`).join('\n');
  assert.doesNotMatch(all, /Jesus|Christ|Trinity|耶稣|基督|三位|祂|Иисус|Христ|Троиц/);
  assert.doesNotMatch(TOUR.map((s) => `${s.en}${s.zh}${s.ru}`).join(), /throne|宝座|престол|Lamb|羔羊|Агн/i);
  assert.match(shown, /does not decide between them/); assert.match(shown, /不替读者下结论/); assert.match(shown, /мы не решаем, кто прав/);
});

test('what the page puts in quotation marks is Scripture\'s own words', () => {
  const page = read('new-jerusalem.html').slice(read('new-jerusalem.html').indexOf('id="gate"'));
  const bare = (s: string) => s.replace(/<note:[^>]*>/g, '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/[“”«»„]/g, '').replace(/\s+/g, ' ');
  const chapters = (file: string) => bare((JSON.parse(read(`public/data/reader/text/${file}/66.json`)) as string[][]).slice(20, 22).flat().join(' ')).toLowerCase();
  const text = { en: chapters('bsb-yhwh'), zh: chapters('cuvs-yhwh'), ru: chapters('rst-yhwh') };
  const own = /^(sapphire|人的尺寸|蓝宝石|斯他丢|сапфиром)$/;   // single words spoken about
  const bad: string[] = []; let seen = 0;
  for (const [lang, open, close] of [['en', '“', '”'], ['zh', '“', '”'], ['ru', '«', '»']] as const) for (const m of page.matchAll(new RegExp(`data-${lang}="([^"]*)"`, 'g')))
    for (const q of m[1]!.matchAll(new RegExp(`${open}([^${close}]+)${close}`, 'g'))) { const words = bare(q[1]!).toLowerCase().replace(/[.,;，。；]$/, ''); if (own.test(words)) continue; seen++; if (!text[lang].includes(words)) bad.push(`${lang}: ${words}`); }
  assert.ok(seen > 20, `${seen} quotations`); assert.deepEqual(bad, []);
});
