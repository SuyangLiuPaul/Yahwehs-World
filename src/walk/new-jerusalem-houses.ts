// The houses of the city as they are seen from the mountain and over the arcades: blocks round courts, streets between them, terraces, low roofs, trees. The text
// says only that the city was pure gold, like pure glass (21:18); every house here is ours, plain, without figure or sign. They are lowest along the river and
// rise away from it on both sides, so that no one house, and nothing at the river's end, stands over the rest. Cubits.
import * as THREE from 'three';
import { BLOCK_END, HALF, LANE, SIDE, STREET, WALL, WEST } from './new-jerusalem-plan.ts';
import { heights, houseGold, inAir, MAPPED } from './new-jerusalem-surfaces.ts';
import { rand } from './jerusalem-terrain.ts';

/** Streets that cross the city from north to south beyond the part a visitor walks in; they open on the main street. */
export const CROSS = [-520, -700, -880] as const;
const OPEN = 11;
export interface Box { x: number; z: number; w: number; d: number; y0: number; y1: number; tone: number; kind: 0 | 1 | 2; seed: number }   // kind: 0 a house, 1 a hipped roof, 2 a terrace with a garden
interface Leafy { x: number; y: number; z: number; r: number }

/** The three rows along the streets, behind the arcades: foot, head, how far set back. */
export const ROWS = [[0, 34, 8.2], [34, 62, 20.2], [62, 86, 33.2]] as const;
const DEEP = 78;

export function layOut(phone: boolean): { boxes: Box[]; strips: Box[]; trees: Leafy[] } {
  const boxes: Box[] = [], strips: Box[] = [], trees: Leafy[] = []; let n = 0; const next = () => rand(1.7 + 3.13 * n++);
  const rise = (x: number, zz: number) => 38 + 40 * THREE.MathUtils.smoothstep(zz, 120, 330) + 44 * THREE.MathUtils.smoothstep(-x, 260, 980);
  const house = (x: number, z: number, w: number, d: number, h: number, plain = false) => {
    const tone = next(), seed = next(), low = h * (0.62 + next() * 0.2), pick = next();
    boxes.push({ x, z, w, d, y0: 0, y1: plain ? h : low, tone, kind: 0, seed });
    if (plain) return;
    // an upper storey set back to one side, and on it a roof; the rest of the lower roof is a terrace
    const uw = w * (0.55 + next() * 0.25), ud = d * (0.55 + next() * 0.25), ux = x + (next() < 0.5 ? -1 : 1) * (w - uw) * 0.42, uz = z + (next() < 0.5 ? -1 : 1) * (d - ud) * 0.42;
    boxes.push({ x: ux, z: uz, w: uw, d: ud, y0: low - 0.5, y1: h, tone, kind: 0, seed: seed + 0.3 });
    if (pick < 0.62) boxes.push({ x: ux, z: uz, w: uw + 2.6, d: ud + 2.6, y0: h, y1: h + 5 + next() * 4, tone, kind: 1, seed });
    else if (pick < 0.82) { const t = Math.min(uw, ud) * 0.5; boxes.push({ x: ux + uw * 0.2, z: uz - ud * 0.2, w: t, d: t, y0: h - 0.5, y1: h + 9 + next() * 8, tone, kind: 0, seed: seed + 0.6 }); }
    if (pick > 0.45) for (let k = 0; k < 2; k++) trees.push({ x: x * 2 - ux + (next() - 0.5) * 7, y: low + 2.2, z: z * 2 - uz + (next() - 0.5) * 7, r: 2.2 + next() * 1.4 });
  };
  for (const s of [-1, 1]) {
    // along the main street, along the way inside the wall, and along the far side
    const runs: [number, number][] = []; let a = -LANE; for (const c of CROSS) { runs.push([c + OPEN, a]); a = c - OPEN; } runs.push([WEST, a]);
    for (const [x0, x1] of runs) {
      for (const [y0, y1, set] of ROWS) { const near = x1 === -LANE, z0 = STREET + set, z1 = STREET + DEEP; strips.push({ x: (x0 + x1 - (near ? set : 0)) / 2, z: s * (z0 + z1) / 2, w: x1 - x0 - (near ? set : 0), d: z1 - z0, y0: y0 ? y0 - 1 : -6, y1: y1 - 0.1, tone: 0.5, kind: 0, seed: 0.5 }); }
      const w = x1 - x0; strips.push({ x: (x0 + x1) / 2, z: s * (BLOCK_END - 9 - 16), w: w - 18, d: 32, y0: -6, y1: 33.9, tone: 0.5, kind: 0, seed: 0.4 });
      // what stands on the long roofs, so that they do not end in one line
      for (let x = x1 - 52; x > x0 + 20; x -= 34 + next() * 26) { const h = 8 + next() * 20, q = 16 + next() * 14; house(x, s * (STREET + 60), q, 24, 85 + h * 0.4, true); const b = boxes[boxes.length - 1]!; b.y0 = 85; b.y1 = 85 + h; if (next() < 0.7) boxes.push({ ...b, w: b.w + 2, d: b.d + 2, y0: b.y1, y1: b.y1 + 5 + next() * 3, kind: 1 }); else trees.push({ x: x - q * 0.9, y: 88.5, z: s * (STREET + 60), r: 3 }); }
      for (let x = x1 - 30; x > x0 + 20; x -= 30 + next() * 34) { const q = 14 + next() * 10; house(x, s * (BLOCK_END - 25), q, 20, 50, true); const b = boxes[boxes.length - 1]!; b.y0 = 33; b.y1 = 44 + next() * 14; boxes.push({ ...b, w: b.w + 2, d: b.d + 2, y0: b.y1, y1: b.y1 + 5, kind: 1 }); }
    }
    for (const [y0, y1, set] of ROWS) { const z0 = STREET + DEEP - 1, z1 = BLOCK_END - 9; strips.push({ x: -LANE - (set + DEEP) / 2, z: s * (z0 + z1) / 2, w: DEEP - set, d: z1 - z0, y0: y0 ? y0 - 1 : -6, y1: y1 - 0.1, tone: 0.5, kind: 0, seed: 0.5 }); }
    for (let zz = STREET + 100; zz < BLOCK_END - 40; zz += 36 + next() * 22) { const q = 18 + next() * 12, h = 8 + next() * 22; boxes.push({ x: -LANE - 60, z: s * zz, w: 24, d: q, y0: 85, y1: 85 + h, tone: next(), kind: 0, seed: next() }); boxes.push({ x: -LANE - 60, z: s * zz, w: 26, d: q + 2, y0: 85 + h, y1: 91 + h + next() * 3, tone: next(), kind: next() < 0.75 ? 1 : 0, seed: next() }); }
    // the blocks within: houses round a court
    const xs = [-224, -304, -400, -509, -531, -606, -689, -711, -786, -869, -891, -975, WEST + 4], cols: [number, number][] = [];
    for (let i = 0; i + 1 < xs.length; i++) if (Math.abs(xs[i]! - xs[i + 1]!) > 30) cols.push([xs[i]! - (i === 1 || i === 2 || i === 5 || i === 8 || i === 11 ? 14 : 0), xs[i + 1]!]);
    const lanes: [number, number][] = [[STREET + DEEP + 18, 222], [240, 322], [340, BLOCK_END - 58]];
    for (const [j, [z0, z1]] of lanes.entries()) for (const [i, [x1, x0]] of cols.entries()) {
      const w = x1 - x0, d = z1 - z0; if (w < 40) continue;
      if ((i * 3 + j * 5 + (s > 0 ? 1 : 0)) % 11 === 4) {   // an open square, planted
        for (let k = 0; k < (phone ? 14 : 26); k++) trees.push({ x: x0 + 8 + next() * (w - 16), y: 4.4, z: s * (z0 + 8 + next() * (d - 16)), r: 4 + next() * 2.4 }); continue; }
      const nx = Math.max(3, Math.round(w / 29)), nz = Math.max(3, Math.round(d / 29)), bw = w / nx, bd = d / nz;
      for (let p = 0; p < nx; p++) for (let q = 0; q < nz; q++) {
        const x = x0 + (p + 0.5) * bw, zz = z0 + (q + 0.5) * bd, inner = p > 0 && p < nx - 1 && q > 0 && q < nz - 1;
        if (inner) { trees.push({ x: x + (next() - 0.5) * 6, y: 4.2, z: s * (zz + (next() - 0.5) * 6), r: 4 + next() * 2 }); continue; }
        const tower = next() < 0.03, h = rise(x, zz) * (0.72 + next() * 0.5) * (tower ? 1.45 : 1);
        house(x, s * zz, bw * (tower ? 0.72 : 0.97), bd * (tower ? 0.72 : 0.97), h);
      }
    }
    // along the streets within
    for (const c of [...CROSS, -213, -311, -407, -613, -793, -982]) for (let zz = STREET + DEEP + 6; zz < BLOCK_END - 45; zz += phone ? 26 : 15) trees.push({ x: c + (next() - 0.5) * 5, y: 4.6, z: s * (zz + next() * 5), r: 3.6 + next() * 1.6 });
    for (const zl of [131, 231, 331, 425]) for (let x = -222; x > WEST + 10; x -= phone ? 30 : 17) trees.push({ x: x + next() * 6, y: 4.6, z: s * (zl + (next() - 0.5) * 4), r: 3.4 + next() * 1.6 });
  }
  // far up the river the trees stand so close that the water goes out of sight under them, and round the corner likewise where it leaves (22:1 is only quoted)
  for (let x = -800; x > -SIDE + 60; x -= 7) for (const o of [-1, 1]) { const shut = THREE.MathUtils.smoothstep(-x, 800, 930); trees.push({ x: x + next() * 4, y: 6.4, z: o * (13.6 - 7 * shut) + (next() - 0.5) * 6, r: 5 + next() * 1.8 }); if (shut > 0.3) trees.push({ x: x + next() * 4, y: 5.4, z: o * (24 + next() * 12), r: 4.4 + next() * 1.8 }); }
  { const mid = HALF - (WALL.thick + LANE) / 2; for (let x = -560; x > -SIDE + 60; x -= phone ? 13 : 8) for (const o of [-1, 1]) { const shut = THREE.MathUtils.smoothstep(-x, 700, 850); trees.push({ x: x + next() * 4, y: 6.2, z: mid + o * (13.6 - 7 * shut) + (next() - 0.5) * 5, r: 5 + next() * 1.6 }); } }
  return { boxes, strips, trees };
}

/** How high the city stands at each place, for the shade the houses give one another. Drawn once into a small picture. */
export function mapHeights(all: readonly Box[]): void {
  const N = MAPPED.size, S = MAPPED.span, d = new Uint8Array(N * N), put = (x0: number, x1: number, z0: number, z1: number, h: number) => {
    const v = Math.min(255, Math.round(h / MAPPED.high * 255)), i0 = Math.max(0, Math.ceil((x0 - MAPPED.x) / S * N - 0.5)), i1 = Math.min(N - 1, Math.floor((x1 - MAPPED.x) / S * N - 0.5)), j0 = Math.max(0, Math.ceil((z0 - MAPPED.z) / S * N - 0.5)), j1 = Math.min(N - 1, Math.floor((z1 - MAPPED.z) / S * N - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (d[j * N + i]! < v) d[j * N + i] = v; };
  for (const b of all) put(b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2, b.kind === 1 ? (b.y0 + b.y1) / 2 : b.y1);
  const T = WALL.thick, H = WALL.height; put(-T, 0, -HALF, HALF, H); put(-SIDE, -SIDE + T, -HALF, HALF, H); put(-SIDE, 0, -HALF, -HALF + T, H); put(-SIDE, 0, HALF - T, HALF, H);
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; heights.value = t;
}

/** A roof of four slopes over a unit square, foot at y = -0.5, ridge at 0.5. */
function hip(): THREE.BufferGeometry {
  const r = 0.2, A = [-0.5, -0.5, -0.5], B = [0.5, -0.5, -0.5], C = [0.5, -0.5, 0.5], D = [-0.5, -0.5, 0.5], E = [-r, 0.5, 0], F = [r, 0.5, 0], p: number[] = [];
  for (const f of [[D, C, F], [D, F, E], [B, A, E], [B, E, F], [C, B, F], [A, D, E], [A, B, C], [A, C, D]]) for (const v of f) p.push(...v);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

export function buildHouses(phone: boolean): { group: THREE.Group; under: THREE.Group } {
  const group = new THREE.Group(), under = new THREE.Group(), { boxes, strips, trees } = layOut(phone), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), none = new THREE.Quaternion();
  group.name = 'Houses of the city'; mapHeights([...boxes, ...strips]);
  const mat = houseGold(), cube = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), roof = hip(); cube.deleteAttribute('uv');
  const lay = (name: string, g0: THREE.BufferGeometry, list: readonly Box[], into: THREE.Object3D) => {
    const g = g0.clone(), kind = new Float32Array(list.length * 3), m = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((b, i) => { const long = b.kind === 1 && b.d > b.w; m.setMatrixAt(i, M.compose(P.set(b.x, (b.y0 + b.y1) / 2, b.z), Q.copy(long ? turn : none), S.set(long ? b.d : b.w, b.y1 - b.y0, long ? b.w : b.d))); kind.set([b.tone, b.kind, b.seed], i * 3); });
    g.setAttribute('aHouse', new THREE.InstancedBufferAttribute(kind, 3)); m.name = name; m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = true; m.computeBoundingSphere(); into.add(m);
  };
  for (const s of [-1, 1]) for (const [k, near] of [[0, true], [1, false]] as const) {   // four parts, so that what is behind one is not drawn
    void k; const here = (b: Box) => Math.sign(b.z) === s && (b.x > -470) === near;
    lay('Houses', cube, boxes.filter((b) => b.kind !== 1 && here(b)), group); lay('Roofs', roof, boxes.filter((b) => b.kind === 1 && here(b)), group);
  }
  lay('Houses along the streets', cube, strips, group); lay('Houses in the street', cube, strips.filter((b) => b.y0 < 60 && b.x > -640), under);
  // the ground between the houses
  const paved = new THREE.InstancedMesh(cube, mat, 2), kind = new Float32Array(6); for (const [i, s] of [-1, 1].entries()) { const z0 = STREET, z1 = BLOCK_END; paved.setMatrixAt(i, M.compose(P.set((WEST - LANE) / 2, -0.45, s * (z0 + z1) / 2), none, S.set(-LANE - WEST, 1, z1 - z0))); kind.set([0.5, 3, 0], i * 3); }
  { const g = cube.clone(); g.setAttribute('aHouse', new THREE.InstancedBufferAttribute(kind, 3)); paved.geometry = g; paved.name = 'Ground between the houses'; paved.userData.dynamic = paved.userData.bakeIgnore = paved.userData.noLightmap = true; group.add(paved); }
  // tree tops: from here only their round heads are seen
  const crown = new THREE.IcosahedronGeometry(1, phone ? 1 : 2), at = crown.attributes.position!; { const v = new THREE.Vector3(); for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i).normalize(); const b = 1 + 0.16 * Math.sin(v.x * 7 + 1) * Math.sin(v.y * 6.1) * Math.sin(v.z * 6.7 + 2) + 0.1 * Math.sin(v.x * 13 + v.z * 11); at.setXYZ(i, v.x * b, v.y * b * 0.72, v.z * b); } crown.computeVertexNormals(); }
  const leaf = inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, name: 'Tree tops' }), 'tops', { shade: 1, colour: /* glsl */`
{ float a = njf(vNj * 1.9), b = njn(vNj * 6.5); vec3 g = mix(vec3(0.052, 0.105, 0.028), vec3(0.20, 0.285, 0.085), a * 0.55 + b * 0.45); diffuseColor.rgb *= g * mix(0.42, 1.12, smoothstep(-0.5, 0.85, nW.y)); }` });
  for (const far of [false, true]) { const l = trees.filter((t) => (t.x < -470) === far), m = new THREE.InstancedMesh(crown, leaf, l.length), col = new THREE.Color(); l.forEach((t, i) => { m.setMatrixAt(i, M.compose(P.set(t.x, t.y, t.z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.4), S.set(t.r, t.r, t.r))); const v = 0.8 + rand(i * 1.9) * 0.45; m.setColorAt(i, col.setRGB(v, v, v * 0.9)); }); m.name = 'Trees among the houses'; m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = true; m.computeBoundingSphere(); group.add(m); }
  return { group, under };
}
