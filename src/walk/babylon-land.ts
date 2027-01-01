// The country round Babylon: the river on the west, the canal with its bridge and willows, the exiles' houses and gardens on its far bank, palm groves and
// fields on the plain, and the flat plain to the horizon. Written: the rivers and the willows (Ps 137:1–2), houses and gardens (Jer 29:5), a plain (Dan 3:1).
// Where each lay, and every form here, is ours.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildGround, Tracks } from './terrain/ground.ts';
import { addFarLayers, farLayout } from './render/farcards.ts';
import { addSmoke } from './render/atmosphere.ts';
import { addGrass } from './terrain/grass.ts';
import { canvasTexture } from './library/materials.ts';
import type { Stage } from './render/stage.ts';
import { buildPalms, type PalmSpot } from './jericho-palms.ts';
import { Faces } from './babylon-kit.ts';
import { brick, water } from './babylon-surfaces.ts';
import { BRIDGE, CANAL, canalZ, DURA, farHeight, ground, LANE, N, offCanal, offRiver, onWay, plot, PLOTS, rnd, riverX, segDist } from './babylon-plan.ts';

const ss = THREE.MathUtils.smoothstep;
/** Places where a willow leans over the water: x, z, height, turn, form. The first three stand about those who sit. */
export const WILLOWS = [[37.2, -236.6, 1.0, 5.75, 0], [49.0, -236.6, 0.95, 2.75, 1], [27.0, -238.4, 1.08, 4.0, 2], [60.5, -235.4, 1.0, 1.2, 0], [16.4, -239.6, 1.0, 5.1, 1], [-14, -241, 0.95, 0.8, 2], [-31, -241, 1.02, 3.0, 1], [-60, -240, 1.1, 2.6, 0], [76, -231, 0.96, 3.7, 2], [-34, -211, 1.0, 0.4, 1], [30, -207, 1.04, 1.9, 2], [-70, -213, 0.98, 2.9, 0], [70, -212, 1.0, 5.5, 1], [108, -221, 1.05, 1.0, 0], [150, -217, 1.0, 4.4, 2], [-120, -232, 1.05, 1.7, 1]] as const;

const leaves = (phone: boolean) => canvasTexture(phone ? 128 : 256, (c, s) => {
  c.clearRect(0, 0, s, s); c.strokeStyle = 'hsl(48,22%,30%)'; c.lineWidth = s * 0.018; c.beginPath(); c.moveTo(s * 0.5, 0); c.lineTo(s * 0.5, s); c.stroke();
  for (let i = 0; i < 18; i++) { const y = s * (i / 18), d = i % 2 ? 1 : -1, l = s * (0.30 + 0.14 * rnd(i, 3)), v = rnd(i, 4); c.fillStyle = `hsl(${74 + 14 * v},${26 + 8 * v}%,${31 + 13 * rnd(i, 5)}%)`; c.beginPath(); c.moveTo(s * 0.5, y); c.quadraticCurveTo(s * 0.5 + d * l * 0.75, y + s * 0.015, s * 0.5 + d * l, y + s * 0.135); c.quadraticCurveTo(s * 0.5 + d * l * 0.35, y + s * 0.10, s * 0.5, y); c.fill(); }
});
/** A tube through points with a radius at each. */
function limb(pts: THREE.Vector3[], r: number[], sides: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts), n = pts.length * 2, g = new THREE.TubeGeometry(curve, n, 1, sides, false), p = g.attributes.position!, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n, q = t * (r.length - 1), a = Math.floor(q), k = r[a]! + ((r[a + 1] ?? r[a]!) - r[a]!) * (q - a); curve.getPointAt(t, c); for (let j = 0; j <= sides; j++) { const m = i * (sides + 1) + j; v.fromBufferAttribute(p, m).sub(c).multiplyScalar(k * (1 + 0.12 * Math.sin(j * 2.3 + i))).add(c); p.setXYZ(m, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
/** One willow, some 7 m high; `bough` is a low limb toward +x from which a thing can be hung. */
function willow(seed: number, phone: boolean) {
  const wood: THREE.BufferGeometry[] = [], leaf: THREE.BufferGeometry[] = [], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), sides = phone ? 6 : 9, lean = 0.5 * (rnd(seed, 1) - 0.3), top = V(lean * 1.4, 2.7, 0.3 * rnd(seed, 2));
  wood.push(limb([V(0, -0.4, 0), V(0.02, 0.5, 0), V(lean * 0.6, 1.6, 0.05), top], [0.42, 0.30, 0.25, 0.24], sides));
  const strand = (at: THREE.Vector3, len: number, a: number, sway: number) => {
    const w = 0.10 + 0.05 * rnd(seed + leaf.length, 5), n = phone ? 2 : 4, p: number[] = [], uv: number[] = [], ix: number[] = [], nn: number[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n, y = at.y - len * t + 0.10 * Math.sin(t * 3), o = sway * t * t; for (const d of [-1, 1]) { p.push(at.x + Math.cos(a) * (d * w) + Math.sin(a) * o, y, at.z - Math.sin(a) * (d * w) + Math.cos(a) * o); uv.push((d + 1) / 2, 1 - t * len / 0.42); const x = at.x - lean, z = at.z, l = Math.hypot(x, z, 1.4); nn.push(x / l, 1.4 / l, z / l); } if (i < n) { const b = i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix); leaf.push(g);
  };
  const N0 = phone ? 8 : 11;
  for (let i = 0; i < N0; i++) {
    const a = i / N0 * 6.283 + 0.5 * rnd(seed + i, 7), out = 1.7 + 1.5 * rnd(seed + i, 8), up = 2.3 + 1.9 * rnd(seed + i, 9), dir = V(Math.cos(a), 0, Math.sin(a)), at = (t: number, h: number) => top.clone().addScaledVector(dir, out * t).add(V(0, h, 0));
    const pts = [top.clone(), at(0.32, up * 0.62), at(0.74, up * 0.98), at(1.12, up * 0.78)]; wood.push(limb(pts, [0.12, 0.085, 0.05, 0.018], phone ? 4 : 6)); const curve = new THREE.CatmullRomCurve3(pts), many = phone ? 24 : 46;
    for (let j = 0; j < many; j++) { const t = 0.34 + 0.66 * (j + rnd(seed + i * 40 + j, 10)) / many, q = curve.getPoint(Math.min(1, t)), k = seed + i * 40 + j; q.x += (rnd(k, 11) - 0.5) * 0.9; q.z += (rnd(k, 12) - 0.5) * 0.9; q.y += 0.15 - 0.3 * rnd(k, 15); strand(q, Math.min(q.y - 1.25, (1.3 + 2.2 * rnd(k, 13)) * (0.6 + 0.6 * t)), rnd(k, 14) * 3.14, 0.25); }
  }
  wood.push(limb([V(lean * 0.5, 1.95, 0), V(0.9 + lean * 0.4, 2.42, 0.05), V(1.9, 2.52, 0.02), V(2.9, 2.36, -0.05)], [0.13, 0.085, 0.06, 0.02], sides));
  return { wood: mergeGeometries(wood)!, leaf: mergeGeometries(leaf)! };
}

export interface LandOptions { clear: (x: number, z: number, room: number) => boolean }
export function buildLand(stage: Stage, o: LandOptions) {
  const phone = stage.tier === 'phone', group = new THREE.Group(); group.name = 'The country round Babylon (illustrative)';
  const tracks = new Tracks([-160, -400, 400, 420], phone ? 1.5 : 3);
  tracks.stroke('wear', 1.7, 0.85, LANE); for (const d of [-0.8, 0.8]) tracks.stroke('edge', 0.3, 0.45, LANE.map(([x, z]) => [x + d, z] as [number, number]));
  for (let i = 0; i < 40; i++) tracks.dab('wear', 5 + 10 * (rnd(i, 31) - 0.5), -240 + 4 * (rnd(i, 32) - 0.5), 1 + rnd(i, 33), 0.4);
  const lane = (x: number, z: number) => segDist(x, z, LANE), town = (x: number, z: number) => z > 8 && x < 210;
  /** strips of crops along the canal, watered from it */
  const crops = (x: number, z: number) => { if (z > -190 && Math.abs(x) < 40) return 0; if (z > -30 || plot(x, z).e > -3 || lane(x, z) < 3 || offRiver(x, z) < 78 || (x < 130 && x > -30 && z < -232) || (Math.abs(x - DURA.x) < 100 && Math.abs(z - DURA.z) < 84)) return 0; const d = offCanal(x, z); if (d < 20 || d > 150) return 0; const u = Math.floor((x + 400) / 23), v = Math.floor((z + 400) / 34), e = Math.min(((x + 400) % 23), 23 - ((x + 400) % 23), ((z + 400) % 34), 34 - ((z + 400) % 34)); return rnd(u * 57 + v, 41) < 0.66 ? ss(e, 0.6, 1.6) : 0; };
  const kit = buildGround({
    height: ground, core: 190, extent: 430, centre: [20, -120], coreStep: phone ? 3.2 : 2, outerStep: phone ? 9 : 5, variation: 1.1,
    layer1: { id: 'desert-ground', albedo: '#a68c69', tile: 2.4 }, layer2: { id: 'sand-dune', albedo: '#75793f', tile: 1.7 },
    masks: {
      layer2: (x, z) => { const c = offCanal(x, z), r = offRiver(x, z); return Math.max(crops(x, z) * 0.95, 1.1 * ss(c, 10.5, 13) * (1 - ss(c, 20, 38)) * (0.6 + 0.6 * N(x * 0.09, z * 0.09, 51)), 0.75 * ss(r, 62, 66) * (1 - ss(r, 70, 96)), town(x, z) ? 0 : 0.26 * ss(N(x * 0.02, z * 0.02, 52), 0.0, 0.4)); },
      path: (x, z) => 0.8 * (1 - ss(lane(x, z), 1.2, 3.2)),
      dirt: (x, z) => Math.max(plot(x, z).e > 0 ? 0.95 : 0, town(x, z) ? 0.55 : 0, onWay(x, z) ? 0.5 : 0),
    },
  });
  tracks.bind(kit.material, 'camp'); stage.scene.add(kit.mesh); stage.addStatic(kit.mesh, { wear: false }); stage.waitFor(kit.ready);

  // ── the water ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const wet = water(); stage.onFrame((_dt, t) => { wet.time.value = t; });
  const strip = (pts: [number, number, number][], name: string) => { const p: number[] = [], uv: number[] = [], ix: number[] = [], K = 4; let run = 0; pts.forEach(([x, z, half], i) => { const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) run += Math.hypot(x - pts[i - 1]![0], z - pts[i - 1]![1]); for (let k = 0; k <= K; k++) { const v = k / K * 2 - 1; p.push(x + nx * v * half, CANAL.waterY, z + nz * v * half); uv.push(run, v); if (i && k) { const q = i * (K + 1) + k; ix.push(q - K - 2, q - 1, q, q - K - 2, q, q - K - 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal!.getY(0) < 0) { g.setIndex(ix.map((_, i) => ix[i - i % 3 + [0, 2, 1][i % 3]!]!)); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, wet.material); m.name = name; m.receiveShadow = true; m.castShadow = false; m.userData.noCast = m.userData.noLightmap = m.userData.noWear = true; group.add(m); };
  strip(Array.from({ length: 61 }, (_, i) => { const x = -330 + i * 13; return [x, canalZ(x), CANAL.half + 3.4]; }), 'The canal'); strip(Array.from({ length: 40 }, (_, i) => { const z = -620 + i * 24; return [riverX(z), z, 74]; }), 'The river Euphrates');

  // ── the bridge: brick piers, palm logs, a floor of planks and earth ─────────────────────────────────────────────────────────────
  const f = new Faces(), deck = new Faces(), B = BRIDGE;
  for (const z of [B.z0 + 4, B.z0 + 11.5, B.z0 + 19, B.z0 + 26.5, B.z1 - 4]) f.block(0, -3.6, z, B.half * 2 + 1.4, 3.6 + B.y - 0.42, 1.9, 0, { r: 0.05, u: z, v: -3.6 });
  for (const x of [-1.6, -0.55, 0.55, 1.6]) deck.block(x, B.y - 0.42, (B.z0 + B.z1) / 2, 0.30, 0.30, B.z1 - B.z0, 0, { r: 0.10, u: x, bottom: true });
  for (let z = B.z0 + 0.2, i = 0; z < B.z1; z += 0.34, i++) { deck.tone = (rnd(i, 61) - 0.5) * 0.5; deck.block((rnd(i, 62) - 0.5) * 0.14, B.y - 0.12, z, B.half * 2 + 0.3, 0.12 + 0.015 * rnd(i, 63), 0.31, (rnd(i, 64) - 0.5) * 0.02, { r: 0.02, u: i * 1.7, bottom: true }); } deck.tone = 0;
  for (const s of [-1, 1]) { for (let z = B.z0 + 1; z < B.z1; z += 3.2) deck.block(s * (B.half - 0.02), B.y, z, 0.12, 0.95, 0.12, 0, { r: 0.03 }); deck.block(s * (B.half - 0.02), B.y + 0.88, (B.z0 + B.z1) / 2, 0.09, 0.09, B.z1 - B.z0 - 1, 0, { r: 0.03, bottom: true }); }
  const planks = new THREE.MeshStandardMaterial({ name: 'Bridge timber', color: '#7c6248', roughness: 0.93 }); planks.userData.noWear = true; group.add(f.build(brick('baked', { name: 'Bridge piers' }), 'Piers of the bridge'), deck.build(planks, 'The bridge (illustrative)'));

  // ── willows ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const bark = new THREE.MeshStandardMaterial({ name: 'Willow bark', color: '#64533f', roughness: 0.96 }), leaf = new THREE.MeshStandardMaterial({ name: 'Willow leaves', map: leaves(phone), alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.7 }); leaf.map!.wrapT = THREE.RepeatWrapping; bark.userData.noWear = leaf.userData.noWear = true; leaf.defines = { USE_TRANSLUCENCY: '', TRANSLUCENCY: '0.32' };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), forms = [71, 83, 97].map((s) => willow(s, phone));
    forms.forEach((form, k) => { for (const near of [true, false]) { const list = WILLOWS.filter((w, i) => w[4] === k && (i < 5) === near); if (list.length) for (const [g, m, n] of [[form.wood, bark, 'Willow wood'], [form.leaf, leaf, 'Willow leaves']] as const) { const q = new THREE.InstancedMesh(g, m, list.length); q.name = n; list.forEach(([x, z, h, a], i) => q.setMatrixAt(i, M.compose(P.set(x, kit.drawnHeight(x, z), z), Q.setFromAxisAngle(Y, a), S.setScalar(h)))); q.castShadow = q.receiveShadow = true; q.userData.noLightmap = q.userData.noWear = true; q.computeBoundingSphere(); group.add(q); } } });
    for (const [x, z] of WILLOWS) tracks.dab('edge', x, z, 1.4, 0.7); }

  // ── palms: along the banks, in groves, and thickly round the plain so that no part of it lies empty ───────────────────────────────
  const palms: PalmSpot[] = [], groves = [[-60, -262, 60, 16], [150, -258, 60, 14], [150, -200, 90, 9], [-150, -196, 90, 12], [62, -384, 90, 18], [-90, -330, 70, 30], [190, -385, 60, 22], [240, -262, 40, 14], [420, -290, 16, 70], [330, -430, 90, 16], [70, -205, 60, 8], [-290, -160, 10, 90], [-40, -120, 14, 60], [44, -100, 14, 70], [120, -60, 60, 26], [-110, -70, 60, 30]] as const, want = phone ? 150 : 270;
  for (let i = 0; palms.length < want && i < want * 16; i++) { const [cx, cz, hx, hz] = groves[Math.floor(rnd(i, 111) * groves.length)]!, a = rnd(i, 112) * 6.283, r = Math.sqrt(rnd(i, 113)), x = cx + Math.cos(a) * r * hx, z = cz + Math.sin(a) * r * hz;
    if (offCanal(x, z) < 15.5 || offRiver(x, z) < 82 || lane(x, z) < 5 || (z > 4 && x > -300) || Math.abs(x) < 24 && z > -200 || plot(x, z).e > -2.4 || o.clear(x, z, 5.5) || (Math.abs(x - DURA.x) < DURA.rx + 10 && Math.abs(z - DURA.z) < DURA.rz + 10) || (crops(x, z) > 0.2 && rnd(i, 114) < 0.7) || WILLOWS.some((w) => Math.hypot(w[0] - x, w[1] - z) < 6) || palms.some((p) => Math.hypot(p.x - x, p.z - z) < 3.6)) continue;
    palms.push({ x, z, y: kit.drawnHeight(x, z), scale: 0.75 + 0.5 * rnd(i, 115), seed: i }); }
  const grove = buildPalms(palms, phone); grove.name = 'Date palms (illustrative)'; group.add(grove);

  // ── what grows in the beds, and in the strips by the water ──────────────────────────────────────────────────────────────────────
  const tuft = (tall: number, wide: number, n: number, seed: number) => { const p: number[] = [], nn: number[] = [], ix: number[] = [], col: number[] = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(seed + i, 1), l = tall * (0.7 + 0.5 * rnd(seed + i, 2)), w = wide * (0.7 + 0.5 * rnd(seed + i, 3)), out = l * (0.35 + 0.5 * rnd(seed + i, 4)), b = p.length / 3, ca = Math.cos(a), sa = Math.sin(a); const add = (r: number, y: number, s: number) => { p.push(ca * r - sa * s, y, sa * r + ca * s); nn.push(ca * 0.3, 0.95, sa * 0.3); const v = 0.7 + 0.5 * y / tall; col.push(v, v, v); }; add(0, 0, 0); add(out * 0.55, l * 0.75, -w); add(out * 0.55, l * 0.75, w); add(out * 1.15, l * 0.72, 0); ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); return g; };
  { const green = new THREE.MeshStandardMaterial({ name: 'Garden leaves', side: THREE.DoubleSide, roughness: 1, vertexColors: true }); green.userData.noWear = true; green.defines = { USE_TRANSLUCENCY: '', TRANSLUCENCY: '0.1' };
    const forms = [tuft(0.24, 0.045, phone ? 10 : 20, 5), tuft(0.42, 0.012, phone ? 11 : 22, 25), tuft(0.17, 0.05, phone ? 9 : 18, 45), tuft(0.62, 0.028, phone ? 12 : 24, 65)], INK = ['#5c7424', '#87903a', '#6f8a2a', '#546f22'], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), lists = new Map<string, { m: THREE.Matrix4; c: THREE.Color }[]>();
    PLOTS.forEach(([cx, cz, hx, hz, a], i) => { const rows = Math.floor(hz * 2 / 1.21), step = phone ? 0.46 : 0.32; for (let r = 0; r < rows; r++) { const v = -hz + 0.75 + r * 1.21 - 0.3, kind = (i * 3 + (r >> 1)) % 4; if (i === 0 && r > 6) continue; for (let u = -hx + 0.6; u < hx - 0.5; u += step * (kind === 3 ? 1.7 : 1)) { if (i === 0 && u > -3.5) continue; /* the brickyard (babylon-workers.ts) */ const k = i * 9000 + r * 300 + Math.round(u * 10), uu = u + 0.12 * (rnd(k, 1) - 0.5), vv = v + 0.16 * (rnd(k, 2) - 0.5), x = cx + uu * Math.cos(a) - vv * Math.sin(a), z = cz + uu * Math.sin(a) + vv * Math.cos(a); if (rnd(k, 3) < 0.07) continue; const key = `${i}:${kind}`, l = lists.get(key) ?? []; lists.set(key, l); const s = 0.8 + 0.5 * rnd(k, 4), t = 0.8 + 0.4 * rnd(k, 5); l.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, kit.drawnHeight(x, z) + 0.02, z), Q.setFromAxisAngle(Y, rnd(k, 6) * 6.3), new THREE.Vector3(s, s, s)), c: C.set(INK[kind]!).multiplyScalar(t).clone() }); } } }); void M;
    for (const [key, l] of lists) { const m = new THREE.InstancedMesh(forms[Number(key.split(':')[1])]!, green, l.length); m.name = 'What grows in the gardens'; l.forEach((q, i) => { m.setMatrixAt(i, q.m); m.setColorAt(i, q.c); }); m.castShadow = !phone; m.receiveShadow = true; m.userData.noLightmap = m.userData.noWear = true; m.computeBoundingSphere(); group.add(m); } }

  const NONE = -1; // not 0: the tuft rolled at the world's middle has the number 0 and would stand on the paving of the gate
  addGrass(stage, { ground: kit.drawnHeight, height: 1.35, dry: false, density: (x, z) => { const c = offCanal(x, z); if (c < 9.2 || c > 24 || (x > 22 && x < 58 && z < -226 && c > 11.5) || Math.abs(x) < 4 || onWay(x, z) || town(x, z) || lane(x, z) < 2 || o.clear(x, z, 1.2)) return NONE; return c < 13.5 ? 2.6 * ss(N(x * 0.11, z * 0.11, 71), -0.25, 0.2) : 0.25; } });
  addGrass(stage, { ground: kit.drawnHeight, height: 0.5, dry: true, density: (x, z) => { if (o.clear(x, z, 0.7) || (x > 26 && x < 50 && z > -242 && z < -231) || lane(x, z) < 2.2 || town(x, z) || onWay(x, z) || plot(x, z).e > -0.8) return NONE; const k = crops(x, z); if (k > 0.4) return 2.4; const c = offCanal(x, z); return c < 13 ? 0 : 0.35 * ss(N(x * 0.06, z * 0.06, 97), -0.2, 0.4); } });
  addGrass(stage, { ground: kit.drawnHeight, height: 0.26, dry: false, density: (x, z) => { const c = offCanal(x, z); return c < 12.5 || c > 40 || Math.abs(x) < 4 || onWay(x, z) || town(x, z) || lane(x, z) < 2 || plot(x, z).e > -0.6 ? NONE : 2.6 * (1 - ss(c, 17, 40)) * ss(N(x * 0.13, z * 0.13, 73), -0.35, 0.1); } });

  // ── villages on the plain, small and far, with the smoke of their ovens ──────────────────────────────────────────────────────────
  { const v = new Faces(), smoke: THREE.Vector3[] = []; ([[-60, -400, 9], [180, -440, 10], [250, -205, 8], [-190, -290, 9], [430, -400, 10], [310, -160, 8]] as const).forEach(([cx, cz, n], q) => { smoke.push(new THREE.Vector3(cx + 3, ground(cx, cz) + 3, cz)); for (let i = 0; i < n; i++) { const x = cx + (rnd(q * 20 + i, 81) - 0.5) * 46, z = cz + (rnd(q * 20 + i, 82) - 0.5) * 24; v.tone = rnd(i + q * 9, 83) * 0.3 - 0.15; v.block(x, ground(x, z) - 0.4, z, 5 + 5 * rnd(i, 84), 3 + 1.8 * rnd(i + q, 85), 5 + 3 * rnd(i, 86), (rnd(i + q, 87) - 0.5) * 0.4, { r: 0.12, lean: 0.05 }); } }); const m = v.build(brick('white', { name: 'Village plaster', color: '#a98d69' }), 'Villages (illustrative)'); group.add(m);
    addSmoke(stage, { sources: smoke, height: 4, puffs: 7, width: 1.6, opacity: 0.15, shear: [0.35, 0.1], speed: 0.6, color: 0xcfc8bd }); }

  stage.scene.add(group); stage.addStatic(group, { wear: false });
  const SILT = new THREE.Color('#a68c69'), PALE = new THREE.Color('#bda581'), GREEN = new THREE.Color('#5f6b3a'), WATER = new THREE.Color('#5d7478');
  const far = addFarLayers(stage, { height: farHeight, ...farLayout(stage, 300), sharp: true, color: (x, z, _h, _s, out) => {
    out.copy(SILT).lerp(PALE, ss(N(x * 0.002, z * 0.002, 91), -0.1, 0.5)); const r = offRiver(x, z), d = Math.hypot(x, z);
    out.lerp(GREEN, Math.max(0.85 * (1 - ss(r, 80, 420)), 0.75 * ss(N(x * 0.0042, z * 0.0042, 92), -0.02, 0.22) * (1 - ss(d, 2600, 5200)))); if (r < 64) out.copy(WATER); return out.multiplyScalar(0.88 + 0.26 * (0.5 + 0.5 * N(x * 0.014, z * 0.014, 93)));
  } });
  return { ground: kit.mesh, drawn: kit.drawnHeight, far, palms, tracks, group };
}
