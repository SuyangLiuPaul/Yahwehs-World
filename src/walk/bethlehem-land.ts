// The ridge near to: terraces held by dry walls, the road down between them, the fields at their foot, the threshing floor on its bare rock, the folds.
import * as THREE from 'three';
import { Bag, sheet, type V3 } from './voyage-kit.ts';
import { N, rnd } from './voyage-plan.ts';
import { bend, EDGES, FIELD, FLOOR, FOLD, FIRE, GATE, ground, pasture, road, solid } from './bethlehem-plan.ts';
import { buildHills, land as country, NEAR } from './bethlehem-hills.ts';
import { type Copy, scatter, stoneForm } from './sinai-kit.ts';
import { NOISE, stoneBox, TILE, type stoneStuffs } from './bethlehem-stone.ts';
import { libraryMaterial } from './library/materials.ts';

const ss = THREE.MathUtils.smoothstep;
/** what grows on each terrace by stretches along it: 0 tilled, 1 stubble and grass, 2 olives, 3 vines, 4 barley not yet cut */
export const crop = (step: number, z: number) => { const i = Math.floor((z + 60 + step * 5) / 15); return Math.floor(rnd(step * 17 + i, 131) * 5) % 5; };
export const stepOf = (x: number, z: number) => { const u = x - bend(z); let n = 0; for (const e of EDGES) if (u > e) n++; return n; };
/** olives, figs and thorns: x, z, kind, size, seed. The list stands here because each trunk also stops a walker. */
export function groveOf(phone: boolean) {
  const out: [number, number, 'olive' | 'thorn' | 'fig' | 'pomegranate', number, number][] = [], room = (x: number, z: number, s: number) => out.every((q) => Math.hypot(q[0] - x, q[1] - z) > s);
  for (let i = 0; i < 900 && out.length < (phone ? 26 : 44); i++) { const u = 27 + 35 * rnd(i, 133), z = -36 + 92 * rnd(i, 134), x = u + bend(z), s = stepOf(x, z); if (crop(s, z) !== 2 || Math.abs(z - road(x)) < 4.4 || EDGES.some((e) => Math.abs(u - e) < 1.7) || !room(x, z, 5) || z > 8 && z < 46 && x > 50 && Math.abs(z - 27) < 9) continue; out.push([x, z, i % 6 === 0 ? 'fig' : 'olive', 0.55 + 0.28 * rnd(i, 135), i]); }
  for (let i = 0, n = 0; i < 900 && n < (phone ? 16 : 34); i++) { const a = 6.283 * rnd(i, 136), r = 46 + 75 * rnd(i, 137), x = 30 + r * Math.cos(a) * 1.2, z = r * Math.sin(a); if (x > 20 && x < 130 && z > -40 && z < 58 || Math.hypot(x - 42, z + 46) < 20 || Math.abs(x) < 30 && Math.abs(z) < 30 || !room(x, z, 6)) continue; n++; out.push([x, z, i % 4 === 0 ? 'thorn' : 'olive', 0.55 + 0.35 * rnd(i, 138), i + 1000]); }
  for (const [x, z, k, s] of [[31.2, 23.5, 'fig', 0.72], [27.0, -13.5, 'pomegranate', 0.75], [66.5, 24.5, 'olive', 0.8], [85.5, 47.5, 'olive', 0.72], [107, -3.5, 'thorn', 0.8], [70.0, -36.5, 'olive', 0.8], [99.5, 26.5, 'olive', 0.74], [-9.2, -11.2, 'fig', 0.6]] as const) out.push([x, z, k, s, Math.round(x * 3 + 500)]);
  return out;
}

export function buildLand(stone: ReturnType<typeof stoneStuffs>, phone: boolean) {
  const land = new THREE.Group(), solids: THREE.Box3[] = []; land.name = 'The ridge of Bethlehem and its fields';
  // ── the ground: rows that run with the terraces, one on each side of every step ──
  const us: number[] = [], zs: number[] = []; const fine = phone ? 1.15 : 0.72;
  for (let u = -66; u < 18; u += u < -36 || phone ? 1.8 : 1.2) us.push(u);
  let at = 18; for (const e of [...EDGES, 104, 128]) { const n = Math.max(1, Math.round((e - at) / (e > 104 ? fine * 2 : fine))); for (let i = 0; i < n; i++) us.push(at + (e - at) * i / n); us.push(e); at = e + 0.012; } for (let u = 131; u < 160; u += 3.5) us.push(u);
  for (let z = -NEAR.z - 6; z <= NEAR.z + 6; z += Math.abs(z) > 62 ? 3 : Math.abs(z) < 5.5 ? fine * 0.62 : fine) zs.push(z);
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), C = (q: string) => new THREE.Color(q), path = C('#d9c7a3'), yard = C('#b9a17c'), till = C('#8d6a4b'), stub = C('#cfae66'), grass = C('#a99a5c'), green = C('#8c9353'), rock = C('#d8ccb0'), dung = C('#8f7a5d');
  const tone = (x: number, z: number) => {
    const u = x - bend(z), n = N(x * 0.13, z * 0.13) * 0.8 + N(x * 1.3, z * 1.3) * 0.26, s = stepOf(x, z), town = ss(-Math.max(Math.abs(z) - 21, x - 27, -34 - x) + 5 * N(x * 0.2, z * 0.2, 72), -3, 3); c.copy(grass).lerp(green, ss(N(x * 0.05, z * 0.05, 73) + n * 0.25, -0.15, 0.45) * 0.7);
    if (u > 25 && u < EDGES[4] && pasture(z) < 0.5 && z < 60) { const k = crop(s, z); c.lerp(k === 0 || k === 3 ? till : k === 4 || k === 1 ? stub : grass, 0.85); }
    const inField = ss(-Math.max(FIELD.x0 - 1 - x, x - FIELD.x1 - 1, FIELD.z0 - 1 - z, z - FIELD.z1 - 4) + n, -0.6, 0.6); c.lerp(stub, inField);
    const plough = ss(-Math.max(70 - x, x - 104, -3 - z, z - 20) + 2 * n, -1, 1.2); c.lerp(till, plough * 0.72);
    c.lerp(yard, town * 0.92); const way = Math.max(1 - ss(Math.abs(z - road(x)), 1.0, 2.5 + n), x < 12 ? 0 : 1 - ss(Math.hypot(x - 20, z - 2), 7, 11), x > 64 && x < 82 ? 1 - ss(Math.abs(x - 70.5 - 0.15 * Math.abs(z)), 0.7, 1.8 + n) : 0); c.lerp(path, way * 0.85);
    c.lerp(rock, 1 - ss(Math.hypot(x - FLOOR.x, z - FLOOR.z) + 2 * n, FLOOR.r - 0.6, FLOOR.r + 2.6)); c.lerp(dung, 0.8 * (1 - ss(Math.hypot(x - FOLD.x, z - FOLD.z) + n, FOLD.r - 1, FOLD.r + 2.5))); c.lerp(path, 0.6 * (1 - ss(Math.hypot(x - FIRE.x, z - FIRE.z) + n, 1.4, 3.6)));
    return c.multiplyScalar(0.97 + n * 0.28);
  };
  us.forEach((u, i) => zs.forEach((z, j) => { const x = u + bend(z) * ss(u, 4, 22) * (1 - ss(u, 104, 140)), y = country(x, z); tone(x, z); pos.push(x, y, z); col.push(c.r, c.g, c.b); if (i && j) { const r = zs.length, a = (i - 1) * r + j - 1; idx.push(a, a + 1, a + r, a + 1, a + r + 1, a + r); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // beside a step the ground is level: its light must not turn with the wall
  { const nn = g.attributes.normal!, V = new THREE.Vector3(); for (let i = 0; i < nn.count; i++) { V.fromBufferAttribute(nn, i); if (V.y < 0.86) { V.y = 1.7; V.normalize(); nn.setXYZ(i, V.x, V.y, V.z); } } }
  const soil = libraryMaterial('desert-ground', { tile: 3.1, albedo: '#ab9a82', roughness: [0.9, 1], normalScale: 0.9, name: 'Earth and stubble' }); soil.vertexColors = true; soil.userData.noWear = true;
  soil.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 earthP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nearthP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 earthP; ${NOISE}`).replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { vec2 e = earthP.xz; float a = rn(e * 1.1 + 3.0), b = rn(e * 4.7 + 9.0), fp = length(fwidth(e)), near = smoothstep(0.12, 0.01, fp);
        diffuseColor.rgb *= 0.84 + 0.20 * a + 0.14 * b; float grit = rh(floor(e * 120.0)); diffuseColor.rgb *= 1.0 + 0.22 * (grit - 0.5) * smoothstep(0.012, 0.003, fp);
        // limestone chips trodden into the earth
        vec2 q = e * 11.0 + 0.5 * vec2(rn(e * 9.0), rn(e * 9.0 + 31.0)), i = floor(q), f = fract(q) - 0.5; vec2 o = vec2(rh(i), rh(i + 7.0)) - 0.5; float r = 0.10 + 0.20 * rh(i + 13.0), st = smoothstep(r, r * 0.7, length((f - o * 0.5) * vec2(1.0, 1.3))) * step(0.74, rh(i + 21.0) * 0.6 + 0.5 * a) * near; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.30, 0.22) * (0.7 + 0.6 * rh(i + 5.0)), 0.7 * st);
        // the long low marks of the plough, level along the slope
        float pl = step(70.0, e.x) * step(e.x, 104.0) * step(-2.6, e.y) * step(e.y, 19.0); diffuseColor.rgb *= 1.0 - 0.20 * pl * smoothstep(0.2, 0.9, 0.5 + 0.5 * sin(e.y * 11.0 + 1.6 * a)) * smoothstep(0.28, 0.06, fp); }`);
  }; soil.customProgramCacheKey = () => 'bethlehem-soil';
  const earth = new THREE.Mesh(g, soil); earth.name = 'The ground at Bethlehem'; earth.receiveShadow = true; earth.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; land.add(earth, buildHills(phone));

  // ── the terrace walls: fieldstone laid dry, their heads uneven, the earth held behind them ──
  const walls = new Bag(), heads: Copy[] = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), step = phone ? 1.0 : 0.6;
  const copy = (x: number, y: number, z: number, s: V3, i: number, tone: number, cell: number, turn = rnd(i, 42) * 6.283): Copy => ({ m: M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0.35 * (rnd(i, 41) - 0.5), turn, 0.35 * (rnd(i, 43) - 0.5))), S.set(s[0] * (0.85 + 0.35 * rnd(i, 44)), s[1] * (0.8 + 0.4 * rnd(i, 45)), s[2])).clone(), c: new THREE.Color().setRGB(tone * 1.05, tone * 0.985, tone * 0.86), cell });
  const drop = (e: number, z: number) => { const x = e + bend(z); return [x, ground(x - 0.3, z), ground(x + 0.3, z)] as const; };
  EDGES.forEach((e, n) => {
    const runs: number[][] = []; let run: number[] = []; for (let z = -42; z <= 66; z += step) { const [x, hi, lo] = drop(e, z); if (hi - lo > 0.42 && Math.abs(z - road(x)) > 2.25) run.push(z); else if (run.length) { runs.push(run); run = []; } } if (run.length) runs.push(run);
    for (const l of runs) { if (l.length < 3) continue; const z0 = l[0]!, z1 = l.at(-1)!, L = z1 - z0, top = (z: number) => drop(e, z)[1] + 0.34 + 0.10 * N(z * 0.5, n * 3.1, 74), shade = new THREE.Color().setScalar(0.92 + 0.14 * rnd(n, 139));
      // from the foot of the face, over the head, and down a little behind it; the face leans back
      const line = (z: number): V3[] => { const [x, hi, lo] = drop(e, z), y = top(z), w = 0.09 * N(z * 0.9, n, 75); return [[x + 0.34 + w, lo - 0.25, z], [x + 0.30 + w, lo + 0.04, z], [x + 0.13 + w * 0.6, y, z], [x + 0.13, y, z], [x - 0.36, y - 0.03, z], [x - 0.36, y - 0.03, z], [x - 0.42, hi - 0.15, z]]; };
      const nu = l.length * (phone ? 1 : 1), g = sheet(nu, 6, (u, t) => line(z0 + u * L)[Math.round(t * 6)]!, (u, t) => { const z = z0 + u * L, p = line(z)[Math.round(t * 6)]!; return [(z + n * 3.7) / TILE, (Math.round(t * 6) > 2 && Math.round(t * 6) < 5 ? p[1] + (p[0] - line(z)[2]![0]) * -1 : p[1]) / TILE]; }, true); walls.add('plain', g, shade);
      for (let z = z0; z < z1; z += 1.2) { const a = Math.min(1.2, z1 - z), m = z + a / 2, [x, hi, lo] = drop(e, m), slant = Math.abs(bend(z) - bend(z + a)); solids.push(solid(x - 0.02, lo - 0.3, m, 0.72 + slant, hi - lo + 1.25, a + 0.05)); }
      for (let i = 0, N_ = Math.round(L * (phone ? 1.5 : 2.9)); i < N_; i++) { const k = i + n * 400 + Math.round(z0 * 7), z = z0 + L * (i + rnd(k, 140)) / N_, x = e + bend(z) - 0.12 + 0.24 * (rnd(k, 141) - 0.5), s = 0.20 + 0.16 * rnd(k, 142); heads.push(copy(x, top(z) + 0.02, z, [s * 1.25, s * 0.62, s], k, 0.36 + 0.16 * rnd(k, 143), n * 10 + Math.floor((z + 60) / 24))); }
      // where the road goes through, the wall ends in a pier of larger stones
      for (const [zz, s] of [[z0, 1], [z1, -1]] as const) { const [x, hi, lo] = drop(e, zz); if (Math.abs(zz - road(x)) < 4) { const y = lo - 0.3, h = hi - y + 0.5; walls.add('plain', stoneBox(x - 0.02, y, zz + s * 0.1, 0.92, h, 0.66, undefined, n * 0.3), '#f2e9d6'); solids.push(solid(x - 0.02, y, zz + s * 0.1, 0.95, h + 0.3, 0.7)); } } }
  });
  // round the threshing floor, a low kerb of stones; it is open to the north-west, where the road comes
  for (let i = 0, n = phone ? 40 : 64; i < n; i++) { const a = 6.283 * i / n; if (Math.cos(a + 2.3) > 0.82) continue; const r = FLOOR.r + 0.35 + 0.25 * (rnd(i, 144) - 0.5), x = FLOOR.x + r * Math.cos(a), z = FLOOR.z + r * Math.sin(a), s = 0.34 + 0.24 * rnd(i, 145); heads.push(copy(x, ground(x, z) + s * 0.2, z, [s * 1.3, s * 0.85, s], i + 7000, 0.40 + 0.16 * rnd(i, 146), 90)); }
  // the folds: a ring of loose stones breast high, thorn boughs on its head, open to the south; a second, smaller, beyond it
  const fold = new Bag(), FOLDS = [[FOLD.x, FOLD.z, FOLD.r, Math.PI / 2], [FOLD.x + 14.5, FOLD.z + 7.5, 4.2, 2.4]] as const;
  FOLDS.forEach(([fx, fz, fr, gate], f) => {
    const n = phone ? 44 : 84, half = 1.0 / fr, span = 6.283 - 2 * half, top = (a: number) => 1.22 + 0.16 * N(a * 3, f, 76), at = (u: number, k: number): V3 => { const a = gate + half + u * span, q = [[0.42, -0.3], [0.38, 0.02], [0.24, top(a)], [-0.24, top(a)], [-0.38, 0.02], [-0.42, -0.3]][k]!, r = fr + q[0]! + 0.05 * N(a * 9, k, 77), x = fx + r * Math.cos(a), z = fz + r * Math.sin(a); return [x, ground(x, z) + q[1]!, z]; };
    fold.add('plain', sheet(n, 5, (u, t) => at(u, Math.round(t * 5)), (u, t) => { const k = Math.round(t * 5), y = [-0.3, 0, 1.25, 1.75, 3.0, 3.3][k]!; return [u * span * fr / TILE, y / TILE]; }, false), '#f0e6d0');
    for (const s of [0, 1]) { const a = gate + half + s * span, x = fx + fr * Math.cos(a), z = fz + fr * Math.sin(a); fold.add('plain', stoneBox(x, ground(x, z) - 0.3, z, 0.8, 1.7, 0.8, undefined, s), '#f2e9d6'); }
    for (let i = 0, m = Math.round(span * fr / 0.55); i < m; i++) { const a = gate + half + span * (i + 0.5) / m, x = fx + fr * Math.cos(a), z = fz + fr * Math.sin(a); solids.push(solid(x, ground(x, z) - 0.3, z, 0.86, 1.9, 0.86)); }
    for (let i = 0, m = Math.round(span * fr * (phone ? 1.6 : 3)); i < m; i++) { const a = gate + half + span * (i + rnd(i, 147)) / m, r = fr + 0.3 * (rnd(i, 148) - 0.5), x = fx + r * Math.cos(a), z = fz + r * Math.sin(a), s = 0.19 + 0.16 * rnd(i, 149); heads.push(copy(x, ground(x, z) + top(a) + 0.02, z, [s * 1.3, s * 0.7, s], i + 8000 + f * 500, 0.38 + 0.18 * rnd(i, 150), 91 + f)); }
  });
  const wallMesh = (b: Bag, name: string) => { const m = b.join(name, { plain: stone.rubble, plank: stone.rubble, beam: stone.rubble, rope: stone.rubble, sail: stone.rubble, sack: stone.rubble }); m.traverse((q) => { q.userData = { noLightmap: true }; }); land.add(m); };
  wallMesh(walls, 'Terrace walls'); wallMesh(fold, 'The folds of stone');

  // ── rock that comes through the ground, and loose stones ──
  const pale = new THREE.MeshStandardMaterial({ name: 'Limestone', color: 0xffffff, roughness: 0.92 }); pale.userData.noWear = true; const rocks: Copy[] = [], keep = (x: number, z: number) => x > 15 && x < 30 && Math.abs(z) < 18 || Math.abs(z - road(x)) < 2.6 && x > 10 && x < 90 || Math.hypot(x - FLOOR.x, z - FLOOR.z) < FLOOR.r + 1 || Math.hypot(x - FOLD.x, z - FOLD.z) < FOLD.r + 0.9 || Math.hypot(x - FIRE.x, z - FIRE.z) < 3.4 || x > FIELD.x0 - 3 && x < FIELD.x1 + 2 && z > FIELD.z0 - 2 && z < FIELD.z1 + 8 || x < GATE.x1 && x > -34 && Math.abs(z) < 23;
  for (let i = 0, n = 0; n < (phone ? 210 : 560) && i < 5000; i++) { const far = rnd(i, 151) < 0.5, x = far ? -60 + 200 * rnd(i, 152) : 22 + 110 * rnd(i, 152), z = far ? 170 * (rnd(i, 153) - 0.5) : 24 + (rnd(i, 153) - 0.5) * 90, s = 0.12 + 1.15 * rnd(i, 154) ** 4; if (keep(x, z) || s > 0.3 && x > 69 && x < 105 && z > -4 && z < 21 || EDGES.some((e) => Math.abs(x - bend(z) - e) < 0.9)) continue; n++; rocks.push(copy(x, country(x, z) + s * 0.06, z, [s * 1.2, s * 0.6, s], i + 1900, 0.30 + 0.15 * rnd(i, 155), 20 + Math.floor((x + 70) / 50) + 9 * Math.floor((z + 90) / 50))); if (s > 0.5) solids.push(solid(x, country(x, z) - 0.3, z, s, s * 0.35 + 0.35, s)); }
  // ledges on the sheep's slope: flat shelves of rock one above another
  for (let i = 0; i < (phone ? 34 : 70); i++) { const x = 24 + 46 * rnd(i, 156), z = -42 - 24 * rnd(i, 157), s = 0.7 + 1.5 * rnd(i, 158); if (Math.hypot(x - 41.4, z + 46.6) < 2.6 || Math.hypot(x - 45.5, z + 51.6) < 4.6) continue; rocks.push(copy(x, country(x, z) + 0.02, z, [s * 0.8, s * 0.30, s * 1.7], i + 5200, 0.33 + 0.13 * rnd(i, 159), 88, 0.25 * (rnd(i, 160) - 0.5))); }
  const flags = (o: THREE.Object3D) => { o.traverse((q) => { q.userData.dynamic = true; }); land.add(o); };
  flags(scatter('Stones on the walls', [stoneForm(21, 0.55, phone ? 1 : 2, 0.45), stoneForm(34, 0.5, phone ? 1 : 2, 0.45), stoneForm(55, 0.6, phone ? 1 : 2, 0.45)], pale, heads, { cast: !phone }));
  flags(scatter('Limestone that comes through', [stoneForm(21, 0.45, phone ? 2 : 3, 0.45), stoneForm(34, 0.4, phone ? 2 : 3, 0.45), stoneForm(55, 0.5, phone ? 2 : 3, 0.45)], pale, rocks));
  for (const [x, z, , k] of groveOf(phone)) if (x > -40 && x < 128 && Math.abs(z) < 64) solids.push(solid(x, country(x, z) - 0.4, z, 0.7 * k, 3.2, 0.7 * k));
  return { land, solids };
}
