// What grows by the river: wheat, papyrus and reeds, grass, date palms, sycamore figs and thorns. In the lean years the wheat is gone, the grass is straw and the
// reeds are brown. Written: reeds by the river and ears of grain (Gen 41:2, 5). Which plants, and where, is ours. Loaded after the page.
import * as THREE from 'three';
import { N, rnd } from './voyage-plan.ts';
import { CAMP, canalZ, CANAL, CUT, dyke, FIELDS, ground, HOUSES_AFTER, inFields, PEN, RIVER, riverE, roadZ, standing, STRIP, STRIPS, TENTS_AT } from './egypt-plan.ts';
import { DRY } from './egypt-land.ts';
import { buildPalms, type PalmSpot } from './jericho-palms.ts';
import { buildTrees } from './jerusalem-flora.ts';
import { type Copy, scatter } from './sinai-kit.ts';
import { PALMS, TREES } from './egypt-groves.ts';

export const WIND = { value: 0 };
const UP = new THREE.Vector3(0, 1, 0), tint = new THREE.Color(), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Blades {
  pos: number[] = []; col: number[] = []; nor: number[] = []; idx: number[] = [];
  /** a ribbon along points; its light comes from above, so that a field is lit as a field */
  strip(pts: readonly THREE.Vector3[], wide: (k: number) => number, turn: number, c: string, low: number, up = 1.4, high = 0.75) {
    const n = pts.length, sx = Math.cos(turn), sz = Math.sin(turn); pts.forEach((p, i) => { const k = i / (n - 1), w = wide(k) / 2; for (const s of [-1, 1]) { this.pos.push(p.x + sx * w * s, p.y, p.z + sz * w * s); tint.set(c).multiplyScalar(low + (1 - low) * Math.min(1, p.y / high)); this.col.push(tint.r, tint.g, tint.b); const q = V(-sz + sx * s * 0.5, up, sx + sz * s * 0.5).normalize(); this.nor.push(q.x, q.y, q.z); } if (i) { const b = this.pos.length / 3 - 4; this.idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
  }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setIndex(this.idx); return g; }
}
/** a handful of wheat: thin stalks, thick ears that hang a little, short beards */
function wheat(seed: number, stalks: number, beard: number, far = false) {
  const b = new Blades();
  for (let i = 0; i < stalks; i++) {
    const k = seed * 50 + i, a = rnd(k, 161) * 6.283, r = 0.20 * Math.sqrt(rnd(k, 162)), x = r * Math.cos(a), z = r * Math.sin(a), h = 0.84 + 0.20 * rnd(k, 163), t = rnd(k, 164) * 6.283, lean = 0.04 + 0.08 * rnd(k, 165), dx = Math.cos(t) * lean, dz = Math.sin(t) * lean, face = rnd(k, 166) * 3.14, tone = ['#cfa551', '#dbb766', '#bf9544'][i % 3]!;
    b.strip([V(x, 0, z), V(x + dx * 0.4, h * 0.6, z + dz * 0.4), V(x + dx, h, z + dz)], () => 0.0088, face, tone, 0.28);
    const at = (q: number) => V(x + dx * (1 + 1.3 * q), h + 0.085 * q - 0.05 * q * q, z + dz * (1 + 1.3 * q)); for (const f of far ? [face] : [face, face + 1.57]) b.strip((far ? [0, 0.5, 1.05] : [0, 0.3, 0.7, 1.05]).map(at), (q) => 0.006 + 0.026 * Math.sin(Math.PI * (0.14 + 0.72 * q)), f, i % 2 ? '#dcb257' : '#c79742', 0.5);
    for (let j = 0; j < beard; j++) { const w = face + 1.2 + j * 2.1, p = at(0.5 + 0.2 * j); b.strip([p, V(p.x + dx * 0.7 + 0.022 * Math.cos(w), p.y + 0.085, p.z + dz * 0.7 + 0.022 * Math.sin(w))], (q) => 0.010 * (1 - q) + 0.0015, w, '#ecd595', 0.6); }
    if (i % 3 === 0) b.strip([V(x + dx * 0.3, h * 0.42, z + dz * 0.3), V(x + dx * 0.3 + 0.10 * Math.cos(t + 2), h * 0.52, z + dz * 0.3 + 0.10 * Math.sin(t + 2)), V(x + 0.18 * Math.cos(t + 2), h * 0.36, z + 0.18 * Math.sin(t + 2))], (q) => 0.014 * (1 - q * 0.8), t + 3.57, '#b89a52', 0.35);
  } return b.done();
}
function stubble(seed: number) { const b = new Blades(); for (let i = 0; i < 13; i++) { const k = seed * 50 + i, x = 0.48 * (rnd(k, 167) - 0.5), z = 0.075 * (rnd(k, 168) - 0.5), h = 0.10 + 0.10 * rnd(k, 169); b.strip([V(x, -0.02, z), V(x + 0.02 * (rnd(k, 171) - 0.5), h, z + 0.02)], () => 0.0105, rnd(k, 170) * 3.14, i % 2 ? '#e0c582' : '#c8a75c', 0.6, 2); } return b.done(); }
function tuft(seed: number, n: number, tall: number) { const b = new Blades(); for (let i = 0; i < n; i++) { const k = seed * 50 + i, a = rnd(k, 176) * 6.283, r = 0.10 * rnd(k, 177), h = tall * (0.5 + 0.6 * rnd(k, 178)), o = tall * (0.3 + 0.6 * rnd(k, 179)), x = r * Math.cos(a), z = r * Math.sin(a); b.strip([V(x, -0.03, z), V(x + o * 0.35 * Math.cos(a), h * 0.72, z + o * 0.35 * Math.sin(a)), V(x + o * Math.cos(a), h, z + o * Math.sin(a))], (q) => 0.011 * (1 - q) + 0.001, a + 1.57, '#ffffff', 0.5, 2, tall); } return b.done(); }
/** papyrus: a smooth green stem, and on it a round mop of threads */
function papyrus(seed: number, phone: boolean) {
  const b = new Blades(), stems = phone ? 8 : 15; for (let i = 0; i < stems; i++) {
    const k = seed * 60 + i, a = rnd(k, 521) * 6.283, r = 0.55 * Math.sqrt(rnd(k, 522)), h = 1.7 + 1.5 * rnd(k, 523), lean = 0.16 + 0.34 * rnd(k, 524), at = (t: number) => V((r + lean * t * t * h * 0.5) * Math.cos(a), h * t, (r + lean * t * t * h * 0.5) * Math.sin(a)), top = at(1), face = rnd(k, 525) * 3.14;
    for (const f of phone ? [face] : [face, face + 1.57]) b.strip([at(0), at(0.5), at(1)], (q) => (phone ? 1.5 : 1) * (0.030 - 0.012 * q), f, i % 3 ? '#66803a' : '#7c8f45', 0.42, 1.2, 1.6);
    const many = phone ? 13 : 20; for (let j = 0; j < many; j++) { const q = k * 40 + j, t = rnd(q, 526) * 6.283, up = 1.25 - 1.5 * Math.sqrt(rnd(q, 527)), l = 0.24 + 0.14 * rnd(q, 528), d = V(Math.cos(t) * Math.cos(up), Math.sin(up), Math.sin(t) * Math.cos(up)); b.strip([top, V(top.x + d.x * l * 0.6, top.y + d.y * l * 0.6 + 0.03, top.z + d.z * l * 0.6), V(top.x + d.x * l * 1.1, top.y + d.y * l - 0.05, top.z + d.z * l * 1.1)], (w) => (phone ? 0.030 : 0.013) * (1 - 0.75 * w), t + 1.57, j % 4 ? '#8a9a46' : '#a8a657', 0.7, 1.6, 2); }
  } return b.done();
}
/** common reed: long hanging leaves and a brown plume */
function reed(seed: number, phone: boolean) {
  const b = new Blades(), stems = phone ? 9 : 18; for (let i = 0; i < stems; i++) {
    const k = seed * 60 + i, a = rnd(k, 531) * 6.283, r = 0.5 * Math.sqrt(rnd(k, 532)), h = 1.3 + 1.2 * rnd(k, 533), lean = 0.10 + 0.22 * rnd(k, 534), at = (t: number) => V((r + lean * t * t * h * 0.5) * Math.cos(a), h * t, (r + lean * t * t * h * 0.5) * Math.sin(a)), turn = rnd(k, 535) * 3.14; b.strip([at(0), at(0.5), at(1)], (q) => (phone ? 1.6 : 1) * (0.020 - 0.008 * q), turn, '#98984e', 0.4, 1.2, 1.2);
    for (let l = 0; l < (phone ? 3 : 5); l++) { const p = at(0.22 + 0.15 * l), w = turn + l * 2.5, long = 0.42 + 0.36 * rnd(k * 7 + l, 536), c = Math.cos(w), s = Math.sin(w); b.strip([0, 0.4, 0.75, 1].map((t) => V(p.x + c * long * t, p.y + long * (0.75 * t - 0.72 * t * t), p.z + s * long * t)), (t) => (phone ? 1.5 : 1) * 0.036 * (1 - t ** 2) + 0.003, w + 1.57, l % 2 ? '#72853a' : '#8f9a48', 0.5, 1.4, 1.2); }
    if (rnd(k, 537) > 0.5) { const p = at(1), threads = phone ? 4 : 9; for (let l = 0; l < threads; l++) { const w = a + 2.6 * (rnd(k * 9 + l, 538) - 0.5), long = 0.16 + 0.14 * rnd(k + l * 3, 539), c = Math.cos(w), s = Math.sin(w); b.strip([0, 0.5, 1].map((t) => V(p.x + c * 0.09 * t * (1 + t), p.y - 0.1 + long * (t - 0.34 * t * t), p.z + s * 0.09 * t * (1 + t))), (t) => (phone ? 0.024 : 0.014) * Math.sin(Math.PI * (0.16 + 0.8 * t)), w + 1.57, l % 3 ? '#8f7450' : '#a98c62', 0.9); } }
  } return b.done();
}
/** a sheaf: a bundle of stalks tied at the waist, its ears spread */
function sheaf(phone: boolean) { const b = new Blades(), n = phone ? 46 : 110; for (let i = 0; i < n; i++) { const a = rnd(i, 185) * 6.283, q = Math.sqrt(rnd(i, 186)), c = Math.cos(a), s = Math.sin(a), at = (y: number, r: number) => V(c * r * q, y, s * r * q); b.strip([at(0, 0.17), at(0.42, 0.085), at(0.80 + 0.1 * rnd(i, 187), 0.20), at(1.0 + 0.1 * rnd(i, 187), 0.30)], (k) => k < 0.7 ? 0.014 : 0.030, a + 1.57, i % 3 ? '#d5b05c' : '#bb9244', 0.55, 0.5); } return b.done(); }

/** foliage that the wind moves, and that goes the colour of straw in the lean years by as much as `fades` says */
function leaf(name: string, fades: number, stir: number) {
  const m = new THREE.MeshStandardMaterial({ name, color: 0xffffff, vertexColors: true, roughness: 0.86, side: THREE.DoubleSide }); m.userData.noWear = true; m.defines = { USE_TRANSLUCENCY: '', TRANSLUCENCY: '0.25' };
  m.onBeforeCompile = (s) => { s.uniforms.uWind = WIND; s.uniforms.uDry = DRY; s.uniforms.uFades = { value: fades }; s.uniforms.uStir = { value: stir };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind, uStir;').replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      { vec2 at = instanceMatrix[3].xz; float k = transformed.y * transformed.y * uStir, w = sin(uWind * 1.15 - at.x * 0.42 + at.y * 0.16) + 0.45 * sin(uWind * 2.7 + at.x * 1.3 + at.y * 0.9); transformed.x += k * (0.35 + w); transformed.z += k * 0.35 * w; }
    #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDry, uFades;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.45, 1.06, 0.60) * l, uDry * uFades); }')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= float(gl_FrontFacing) * 2.0 - 1.0; if (normal.y < 0.0) normal.y = -normal.y * 0.5;'); };
  m.customProgramCacheKey = () => 'egypt-leaf'; return m;
}

export function plants(phone: boolean) {
  const all = new THREE.Group(), corn = new THREE.Group(), cut = new THREE.Group(), pasture = new THREE.Group(); all.name = 'What grows by the river'; corn.name = 'Wheat that stands'; cut.name = 'Stubble and sheaves'; pasture.name = 'Grass of the good years';
  const P = V(0, 0, 0), S = V(1, 1, 1), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), one = (x: number, y: number, z: number, s: number, h: number, turn: number, c: THREE.Color, cell: number): Copy => ({ m: M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), S.set(s, h, s)).clone(), c, cell }), grey = (k: number) => new THREE.Color().setScalar(k);
  const put = (o: THREE.Object3D, into: THREE.Group = all) => { o.traverse((q) => { q.userData.dynamic = true; q.userData.noCast = q.userData.noCast ?? true; }); into.add(o); };
  const crop = leaf('Wheat', 0, 0.10), green = leaf('Grass', 0.95, 0.10), wet = leaf('Reeds and papyrus', 0.8, 0.030);

  // ── wheat: close to the eye in clumps, farther off in coarser ones, and under all of it a low bed, so that no bare ground shows between ──
  const rows: Copy[] = [], coarse: Copy[] = [], close = phone ? 0.44 : 0.30, near = (x: number, z: number) => x < -18.5 && z > 15 && z < 34;
  const sow = (x0: number, x1: number, z0: number, z1: number, gap: number, grow: number, into: Copy[], pick: (x: number, z: number) => boolean) => { const nx = Math.round((x1 - x0) / gap), nz = Math.round((z1 - z0) / gap); for (let i = 0; i < nx * nz; i++) { const k = i + Math.round(z0 * 977 + x0 * 31), x = x0 + (i % nx + 0.5 + 0.8 * (rnd(k, 188) - 0.5)) * gap, z = z0 + (Math.floor(i / nx) + 0.5 + 0.7 * (rnd(k, 189) - 0.5)) * gap; if (!pick(x, z)) continue; into.push(one(x, ground(x, z) - 0.02, z, grow * (0.92 + 0.2 * rnd(k, 191)), 0.92 + 0.13 * rnd(k, 192) + 0.10 * N(x * 0.3, z * 0.3, 78), rnd(k, 193) * 6.283, grey(0.84 + 0.28 * rnd(k, 194)), Math.floor((x - FIELDS.x0) / 12.25) + 9 * Math.floor((z - FIELDS.z0) / 16.5))); } };
  sow(CUT.x0, -19.5, 16.5, 33, close, phone ? 1.5 : 1.12, rows, standing);
  // elsewhere only the edges of a plot are seen as stalks; its middle is carried by the bed
  sow(FIELDS.x0, FIELDS.x1, FIELDS.z0, FIELDS.z1, phone ? 0.95 : 0.60, phone ? 2.5 : 1.9, coarse, (x, z) => !near(x, z) && standing(x, z) && (dyke(x, z) < (phone ? 2.1 : 2.6) || rnd(Math.round(x * 31 + z * 977), 541) < (phone ? 0.10 : 0.26)));
  put(scatter('Wheat that stands', [1, 2, 3].map((s) => wheat(s, phone ? 7 : 11, phone ? 1 : 2)), crop, rows, { cast: false }), corn); put(scatter('Wheat farther off', [6, 7].map((s) => wheat(s, phone ? 6 : 7, 0, true)), crop, coarse, { cast: false }), corn);
  { const pos: number[] = [], col: number[] = [], idx: number[] = [], nor: number[] = [], bed = (x0: number, x1: number, z0: number, z1: number, step: number) => { const nx = Math.max(2, Math.round((x1 - x0) / step)), nz = Math.max(2, Math.round((z1 - z0) / step)), base = pos.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, n = N(x * 1.9, z * 1.9, 79), edge = i === 0 || i === nx || j === 0 || j === nz; pos.push(x + (edge ? 0 : 0.1 * n), ground(x, z) + (edge ? 0 : 0.66 + 0.12 * n), z); nor.push(0.25 * n, 1, 0.25 * N(x * 1.7, z * 1.7, 82)); tint.set('#c6984a').multiplyScalar(edge ? 0.45 : 0.84 + 0.40 * n + 0.12 * N(x * 0.2, z * 0.2, 83)); col.push(tint.r, tint.g, tint.b); if (i && j) { const r = nz + 1, a = base + (i - 1) * r + j - 1; idx.push(a, a + 1, a + r, a + 1, a + r + 1, a + r); } } };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const x0 = FIELDS.x0 + i * FIELDS.w, z0 = FIELDS.z0 + j * FIELDS.d; if (!standing(x0 + FIELDS.w / 2, z0 + FIELDS.d / 2) && j !== 5 || j === 5 && i < 2) continue; if (!standing(x0 + FIELDS.w / 2, z0 + FIELDS.d / 2)) continue; bed(x0 + 1, x0 + FIELDS.w - 1, z0 + 1, z0 + FIELDS.d - 1, phone ? 0.9 : 0.6); }
    const last = STRIPS.at(-1)![0] - STRIP; for (const [a, b] of [[FIELDS.x0 + 1, FIELDS.x0 + FIELDS.w - 1], [FIELDS.x0 + FIELDS.w + 1, FIELDS.x0 + 2 * FIELDS.w - 1]] as const) bed(a, b, 17.5, last, phone ? 0.9 : 0.6); for (const [top, at] of STRIPS) { const a = Math.max(at, FIELDS.x0 + FIELDS.w + 1); bed(a, FIELDS.x0 + 2 * FIELDS.w - 1, top - STRIP, top, 0.6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'The bed of the field', vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.material.userData.noWear = true; m.name = 'The bed of the field'; m.receiveShadow = true; m.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; corn.add(m); }

  // ── where it is cut: stubble in lines, and the sheaves that wait ──
  const low: Copy[] = [], g2 = phone ? 0.5 : 0.34; for (let i = 0, nx = Math.round(23 / g2), nz = Math.round(15.4 / 0.30); i < nx * nz; i++) { const x = CUT.x0 + (i % nx + rnd(i, 195)) * g2, z = 17.2 + Math.floor(i / nx) * 0.30; if (!inFields(x, z) || dyke(x, z) < 0.9 || standing(x, z) || rnd(i, 197) < 0.10) continue; low.push(one(x, ground(x, z), z, 1, 0.8 + 0.5 * rnd(i, 198), 0.06 * (rnd(i, 199) - 0.5), grey(0.85 + 0.3 * rnd(i, 196)), Math.floor(x / 11))); } put(scatter('Stubble', [stubble(1), stubble(2), stubble(3)], crop, low, { cast: false }), cut);
  const SHEAVES = [[-36.4, 28.6], [-38.6, 31.0], [-35.2, 31.3], [-40.6, 27.4], [-38.0, 25.6], [-41.4, 30.2], [-34.6, 26.6], [-30.2, 31.0], [-28.3, 31.5]] as const; put(scatter('Sheaves', [sheaf(phone)], crop, SHEAVES.map(([x, z], i) => { const flat = i % 3 !== 0; return { m: new THREE.Matrix4().compose(V(x, ground(x, z) + (flat ? 0.15 : 0), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(flat ? 1.5 : 0.05, flat ? 2.57 + 1.1 * (rnd(i, 215) - 0.5) : rnd(i, 215) * 6.283, 0, 'YXZ')), V(1.05, 1, 1.05)), c: grey(0.95 + 0.15 * rnd(i, 216)), cell: 0 }; })), cut);

  // ── papyrus and reeds along the river and the canal; the cattle and those who look at them have a clear shore ──
  const tall: Copy[] = [], rush: Copy[] = [], shore = (x: number, z: number, i: number, big: number) => { const y = ground(x, z); if (y < -2.3 || y > -0.55) return; const c = grey(0.8 + 0.35 * rnd(i, 543)), s = 0.75 + 0.5 * rnd(i, 544), cell = Math.floor(x / 40) * 31 + Math.floor(z / 30); (N(x * 0.09, z * 0.09, 84) > -0.02 ? tall : rush).push(one(x, y - 0.06, z, s, s * big * (0.85 + 0.3 * rnd(i, 545)), rnd(i, 546) * 6.283, c, cell)); };
  for (let i = 0; i < (phone ? 900 : 1300); i++) { const z = i % 3 ? 52 * (rnd(i, 547) - 0.5) + 6 : 150 * (rnd(i, 547) - 0.5), x = riverE(z) + 2.4 - 6.4 * rnd(i, 548), herd = z > -1.5 && z < 19; if (herd && (x > riverE(z) - 2.2 || z > 15.5 || rnd(i, 550) < 0.35) || N(z * 0.11, 7, 85) < (Math.abs(z - 4) < 22 ? -0.3 : -0.16)) continue; shore(x, z, i, 1); }
  for (let i = 0; i < (phone ? 150 : 320); i++) { const z = 200 * (rnd(i, 551) - 0.5); const x = riverE(z) - RIVER.wide - 1.5 + 5 * rnd(i, 552); shore(x, z, i + 3000, 1.1); }
  for (let i = 0; i < (phone ? 560 : 1250); i++) { const x = -40 + 300 * rnd(i, 553), side = rnd(i, 554) < 0.5 ? -1 : 1, z = canalZ(x) + side * (3.0 + 2.2 * rnd(i, 555)); if (N(x * 0.10, side * 5, 86) < -0.05 || x > CANAL.x1 - 4 || side < 0 && x > 190 && x < 216) continue; shore(x, z, i + 6000, 0.8); }
  put(scatter('Papyrus', [papyrus(1, phone), papyrus(2, phone), papyrus(3, phone)], wet, tall, { cast: false })); put(scatter('Reeds', [reed(1, phone), reed(2, phone), reed(3, phone)], wet, rush, { cast: false }));

  // ── grass: thick along the water and on the banks, grazed low in Goshen ──
  const herb: Copy[] = [], rich: Copy[] = [], busy = (x: number, z: number) => x > 7 && x < 78 && z > -62 && z < 34 || x > 62 && Math.abs(z - roadZ(x)) < 1.7 || TENTS_AT.some((t) => Math.hypot(t[0] - x, t[1] - z) < 4.6) || Math.hypot(x - CAMP.x - 3, z - CAMP.z + 5) < 4.4 || Math.hypot(x - PEN.x, z - PEN.z) < PEN.r + 0.6 || HOUSES_AFTER.some((h) => Math.abs(h[0] - x) < h[2] / 2 + 0.8 && Math.abs(h[1] - z) < h[3] / 2 + 1.4);
  const grow = (x: number, z: number, i: number, into: Copy[], s: number) => { const y = ground(x, z); if (y < -1.15 || busy(x, z) || inFields(x, z) && dyke(x, z) > 0.75 || z > canalZ(x) - 4 && z < canalZ(x) + 4) return; const t = rnd(i, 561); into.push(one(x, y, z, s, s * (0.7 + 0.5 * rnd(i, 562)), t * 6.283, new THREE.Color(t < 0.45 ? '#6f8236' : t < 0.85 ? '#8b8f47' : '#a89a58').multiplyScalar(0.75 + 0.45 * rnd(i, 563)), Math.floor((x + 200) / 30) * 41 + Math.floor((z + 130) / 30))); };
  const n1 = phone ? 2600 : 9000; for (let i = 0; i < n1; i++) { const x = 168 + 72 * rnd(i, 564), z = -44 + 92 * rnd(i, 565); if (N(x * 0.11, z * 0.11, 87) < -0.34) continue; grow(x, z, i, i % 5 < 2 ? herb : rich, 0.62 + 0.5 * rnd(i, 566)); }
  for (let i = 0; i < (phone ? 1100 : 3600); i++) { const z = 148 * (rnd(i, 567) - 0.5), x = riverE(z) + 5.5 + 7.5 * rnd(i, 568) ** 1.4; grow(x, z, i + 20000, herb, 0.7 + 0.8 * rnd(i, 569)); }
  // where the visitor stands and looks: the bank of the river, and the pasture before the tents
  for (let i = 0; i < (phone ? 1500 : 4200); i++) { const z = -4 + 30 * rnd(i, 621), x = riverE(z) + 3.6 + 9 * rnd(i, 622); grow(x, z, i + 80000, herb, 0.5 + 0.5 * rnd(i, 623)); }
  for (let i = 0; i < (phone ? 1500 : 4200); i++) { const x = 184 + 34 * rnd(i, 624), z = 8 + 17 * rnd(i, 625); grow(x, z, i + 90000, i % 3 ? rich : herb, 0.45 + 0.4 * rnd(i, 626)); }
  for (let i = 0; i < (phone ? 1500 : 4200); i++) { const along = rnd(i, 571) < 0.6, x = along ? -44 + 49 * rnd(i, 572) : FIELDS.x0 + FIELDS.w * Math.floor(5 * rnd(i, 573)) + 0.9 * (rnd(i, 574) - 0.5), z = along ? FIELDS.z0 + FIELDS.d * Math.floor(9 * rnd(i, 575)) + 0.9 * (rnd(i, 576) - 0.5) : FIELDS.z0 + 132 * rnd(i, 577); if (Math.abs(z) < 0.7) continue; grow(x, z, i + 40000, herb, 0.55 + 0.6 * rnd(i, 578)); }
  for (let i = 0; i < (phone ? 1300 : 4200); i++) { const x = 64 + 200 * rnd(i, 581), z = -74 + 148 * rnd(i, 582); if (x > 168 && x < 240 && z > -44 || N(x * 0.06, z * 0.06, 88) < -0.1) continue; grow(x, z, i + 60000, herb, 0.7 + 0.8 * rnd(i, 583)); }
  put(scatter('Grass', [tuft(1, phone ? 11 : 19, 0.34), tuft(2, phone ? 11 : 19, 0.30), tuft(3, phone ? 11 : 19, 0.26)], green, herb, { cast: false })); put(scatter('Grass of the good years', [tuft(4, phone ? 11 : 19, 0.30), tuft(5, phone ? 11 : 19, 0.26), tuft(6, phone ? 11 : 19, 0.22)], green, rich, { cast: false }), pasture);

  // ── trees ──
  const spots: PalmSpot[] = PALMS(phone).map(([x, z, scale], i) => ({ x, y: ground(x, z), z, scale, seed: i * 7 + 1 })), palms = new THREE.Group(), away = (s: PalmSpot) => s.x < -130 || s.z < -62 || s.x > 262; palms.name = 'Date palms (illustrative)';
  // those far from every path are drawn in the lighter form, and throw no shadow of their own
  { const far = buildPalms(spots.filter(away), true); far.traverse((o) => { o.castShadow = false; o.userData.noCast = true; }); palms.add(buildPalms(spots.filter((s) => !away(s)), phone), far); } palms.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.name === 'Palm frond') { m.color.set('#dcdc9c'); m.roughness = 1; m.envMapIntensity = 0.55; } }); all.add(palms);
  all.add(buildTrees(TREES.map(([x, z, species, scale], i) => ({ x, y: ground(x, z), z, species, scale, seed: i * 5 + 2 })), { phone }), corn, cut, pasture);
  return { all, corn, cut, pasture };
}
