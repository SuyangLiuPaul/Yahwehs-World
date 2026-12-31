// The very high mountain (Ezekiel 40:2), the hills far below it, and the river that goes out eastward with trees on both its banks (47:1-12). The shape of the
// mountain and the course of the river are ours; what is written is that the water rises as it goes, and that the trees are very many, of all kinds, bearing
// every month. Cubits, inside the scaled group.
import * as THREE from 'three';
import { planToWorld } from './herod-compass.ts';
import { buildHillDress } from './hill-dress.ts';
import { buildPalms, type PalmSpot } from './jericho-palms.ts';
import { buildJerusalemOuterRing, buildJerusalemTerrain, groundColour, jerusalemGroundMaterial, rand, smoothstep } from './jerusalem-terrain.ts';
import { addFarLayers, farLayout } from './render/farcards.ts';
import type { Stage } from './render/stage.ts';
import { judeanRelief } from './terrain/jerusalem.ts';
import { depthAt, HALF, LEVEL, mountainCubits, riverHalf, riverZ, STREAM_Z, waterY } from './ezekiel-plan.ts';
import { buildTree, foliageMaterial, type TreeKind } from './ezekiel-trees.ts';
import { ribbon, waterMaterial, type EzekielMaterials } from './ezekiel-surfaces.ts';

/** How green the ground is: thick along the water, thinning up the valley's sides. */
const green = (x: number, z: number) => {
  if (x < 252) return 0;
  const d = Math.abs(z - riverZ(x)) - riverHalf(x), wide = 20 + smoothstep(280, 700, x) * 74;
  return (1 - smoothstep(wide * 0.45, wide * 1.7, d)) * smoothstep(254, 300, x);
};
/** Under the wall and the courts the ground is held down, so it never comes up through the pavement. */
const heightAt = (x: number, z: number) => { const e = Math.max(Math.abs(x), Math.abs(z)); return e < HALF - 1.5 ? -14 : mountainCubits(x, z) - (e < HALF + 0.5 ? 0.6 : 0); };

export function buildLand(stage: Stage, M: EzekielMaterials, cubit: number, phone: boolean): { group: THREE.Group; flow: { value: number }; trees: number; trunks: [number, number, number][] } {
  const c = cubit, unit = new THREE.Group(); unit.scale.setScalar(c); unit.name = 'Mountain and river';
  const toNeh = (x: number, z: number): [number, number] => [x + 1400, z + 900];
  const mat = jerusalemGroundMaterial(() => c, true);
  const colourOpts = (nx: number, nz: number) => ({ garden: green(nx - 1400, nz - 900) * 1.15 + 0.12 });
  const near = buildJerusalemTerrain({ size: 1700, seg: phone ? 220 : 400, cx: 120, cz: 0, heightAt, toNeh, unitsPerCubit: 1, colourOpts, ledgeMask: (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 300 || (x > 250 && Math.abs(z - riverZ(x)) < 90) ? 0 : 1) }, mat);
  unit.add(near.mesh);
  const dry = (x: number, z: number) => { const t = smoothstep(820, 1240, Math.hypot(x, z)); return mountainCubits(x, z) * (1 - t) + (judeanRelief(x * c, z * c) * 0.92 - 70) / c * t; };
  unit.add(buildJerusalemOuterRing({ size: 2600, inner: 1700, cx: 120, cz: 0, seg: phone ? 56 : 84, heightAt: dry, toNeh, unitsPerCubit: 1 }, mat));
  const ss = (v: number, a: number, b: number) => smoothstep(a, b, v), SCRUB = new THREE.Color('#625c39'), CHALK = new THREE.Color('#c5a57b');
  addFarLayers(stage, {
    ...farLayout(stage, 440), eye: 62,
    height: (x, south) => { const z = -south, t = ss(Math.hypot(x, z), 430, 760); return THREE.MathUtils.lerp(mountainCubits(x / c, z / c) * c, judeanRelief(x, z) * 0.92 - 70, t); },
    color: (x, south, h, slope, out) => { const z = -south; groundColour(x / c + 1400, z / c + 900, h / c + 180, slope, out); const far = ss(x, 430, 1900); return out.lerp(SCRUB, 0.42 * (1 - far) * (1 - ss(slope, 0.12, 0.42)) * ss(Math.sin(x * 0.004) + Math.cos(z * 0.005), -0.4, 1)).lerp(CHALK, 0.36 * far); },
  });

  // ── the water ──
  const water = waterMaterial(), strip = (name: string, points: [number, number, number, number, number][], across = 6) => {
    const m = new THREE.Mesh(ribbon(points, across), water.material); m.name = name; m.receiveShadow = true; m.userData.noCast = m.userData.dynamic = m.userData.bakeIgnore = m.userData.noAO = true; unit.add(m);
  };
  const I = LEVEL.inner, line = (x0: number, x1: number, y: number, half: number, d: number): [number, number, number, number, number][] => { const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 4)); return Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y, STREAM_Z, half, d]); };
  strip('Water from under the threshold', line(-50, 52, I - 0.12, 1.15, 0.12));
  strip('Water down from the inner court', [[52, I - 0.12, STREAM_Z, 1.15, 0.12], [53, I - 0.55, STREAM_Z, 1.1, 0.1], [54.2, I - 2, STREAM_Z, 0.84, 0.04], [55, -0.1, STREAM_Z, 1.1, 0.08], [56.4, -0.12, STREAM_Z, 1.2, 0.1]]);
  strip('Water across the outer court', [...line(56.4, HALF, -0.12, 1.2, 0.12), [HALF + 0.6, -0.5, STREAM_Z, 1.2, 0.08], [HALF + 1.6, LEVEL.outside + 0.6, STREAM_Z, 1.25, 0.06], [HALF + 2.4, waterY(HALF) + 0.05, STREAM_Z, 1.4, 0.08]]);
  const river: [number, number, number, number, number][] = []; for (let x = HALF + 2; x <= 990; x += x < 420 ? 3 : 6) river.push([x, waterY(x), riverZ(x), riverHalf(x) + 1.5, Math.min(1, depthAt(x) / 3.2)]);
  strip('The river', river, phone ? 8 : 14);

  // ── trees of all kinds on both banks (47:7, 12) ──
  const stand: { m: THREE.Matrix4; kind: TreeKind; build: 'leaf' | 'spray' | 'far'; x: number; z: number }[] = [], palms: PalmSpot[] = [], trunks: [number, number, number][] = [];
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let trees = 0;
  const shade = (x: number) => Math.abs(x - 470) < (phone ? 80 : 150) || Math.abs(x - 695) < 48;      // the stretch the tour stands in has the finer trees
  const plant = (x: number, z: number, k: number, bank: number) => {
    if (Math.abs(z) < 12 + (x - 250) * 0.06 && x < 520) return;      // the view out through the two east gates is kept open
    const y = near.drawnHeight(x, z) - 0.25, kind = Math.floor(rand(k * 7.3) * 5), size = (0.95 + rand(k * 3.1) * 0.55) / c, turn = k * 2.399;
    const m = new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromAxisAngle(Y, turn), S.set(size * (0.9 + rand(k * 5) * 0.25), size * (0.9 + rand(k * 9) * 0.4), size));
    if (kind === 1 && x > 330) palms.push({ x: x * c, y: y * c, z: z * c, scale: 0.72 + rand(k * 11) * 0.3, seed: k }); else stand.push({ m, kind: (kind === 0 ? 0 : 1 + k % 3) as TreeKind, build: shade(x) && bank < 34 ? 'spray' : 'far', x, z });
    trunks.push([x, y, z]); trees++;
  };
  let k = 0;
  // a close row along each bank, then more behind, thinner as they leave the water
  for (const s of [-1, 1]) for (let x = 352; x < 940; k++) { const off = riverHalf(x) + 5.5 + rand(k * 13) * 3.5; plant(x, riverZ(x) + s * off, k, off); x += (phone ? 15 : 11) + rand(k * 17) * 7; }
  for (let n = 0; n < (phone ? 420 : 1100); n++, k++) {
    const x = 350 + rand(n * 3 + 0.5) ** 0.9 * 582, s = n % 2 ? 1 : -1, wide = 18 + smoothstep(290, 700, x) * 92, off = riverHalf(x) + 15 + rand(n * 5 + 0.2) ** 1.4 * wide, z = riverZ(x) + s * off;
    if (trunks.some(([a, , b]) => Math.hypot(a - x, b - z) < 7.4)) continue;
    plant(x, z, k + 3000, off);
  }
  const put = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material, list: THREE.Matrix4[], tint = 0) => {
    // cut along the river, so what is behind the eye is not drawn
    const by = new Map<number, THREE.Matrix4[]>(); for (const q of list) { const cell = Math.floor(q.elements[12]! / 170); by.set(cell, [...(by.get(cell) ?? []), q]); }
    for (const l of by.values()) { const m = new THREE.InstancedMesh(geometry, material, l.length), t = new THREE.Color(); l.forEach((q, n) => { m.setMatrixAt(n, q); if (tint) { const v = 0.84 + rand(n * 3 + q.elements[12]!) * 0.32; m.setColorAt(n, t.setRGB(v * (0.94 + rand(n * 7) * 0.16), v, v * 0.94)); } }); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = true; m.computeBoundingSphere(); unit.add(m); }
  };
  // the nearest in view at the two stops by the river have every leaf (plan cubits: where the eye is, and what it looks at)
  for (const [ex, ez, tx, tz, n] of [[536, -26, 500, -40, 5], [742, -20, 500, -30, phone ? 4 : 6]] as const) {
    const L = Math.hypot(tx - ex, tz - ez), seen = stand.filter((t) => t.build !== 'leaf').map((t) => ({ t, d: Math.hypot(t.x - ex, t.z - ez), ahead: ((t.x - ex) * (tx - ex) + (t.z - ez) * (tz - ez)) / L })).filter((q) => q.ahead > q.d * (phone ? 0.86 : 0.7) && q.d > (ex > 700 ? 16 : 8)).sort((a, b) => a.d - b.d);
    for (const q of seen.slice(0, n)) q.t.build = 'leaf';
  }
  const sprigs = foliageMaterial('Leaves in sprays', true), leaves = foliageMaterial('Leaves', false), fruits = ['#4a4a2a', '#a8331f', '#d99a2b', '#5c2c46'].map((color, i) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, name: `Fruit ${i}` }));
  for (const build of ['leaf', 'spray', 'far'] as const) for (const kind of [0, 1, 2, 3] as const) {
    const list = stand.filter((t) => t.kind === kind && t.build === build).map((t) => t.m); if (!list.length) continue;
    const g = buildTree(kind, build, 11 + kind * 5, phone), name = `${['Olive', 'Pomegranate', 'Apricot', 'Fig'][kind]} trees, ${build}`; put(name, g.crown, build === 'leaf' ? leaves : sprigs, list, 1); put(`${name}, wood`, g.trunk, M.log, list); if (g.fruit.getAttribute('position')) put(`${name}, fruit`, g.fruit, fruits[kind]!, list);
  }
  const p = buildPalms(palms, phone); p.scale.setScalar(1 / c); p.traverse((o) => { o.userData.dynamic = o.userData.bakeIgnore = o.userData.noLightmap = true; }); unit.add(p);

  // reeds and grass at the water's edge
  const blade = tuft(), tufts: THREE.Matrix4[] = [];
  for (let n = 0; n < (phone ? 420 : 1500); n++) { const x = 312 + rand(n * 2.3) ** 1.1 * 420, s = n % 2 ? 1 : -1, z = riverZ(x) + s * (riverHalf(x) + 1.3 + rand(n * 4.1) ** 2 * 7); tufts.push(new THREE.Matrix4().compose(P.set(x, near.drawnHeight(x, z) - 0.1, z), Q.setFromAxisAngle(Y, n * 1.7), S.setScalar((0.55 + rand(n * 6.7) * 0.75) / c))); }
  put('Grass at the water', blade, new THREE.MeshStandardMaterial({ color: '#76823f', roughness: 0.9, side: THREE.DoubleSide, name: 'Bank grass' }), tufts, 1);
  // loose stones and low growth on the mountain's shoulders
  const clear = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) > 272 && !(x > 250 && Math.abs(z - riverZ(x)) < riverHalf(x) + 12) && !(x > 250 && x < 345 && Math.abs(z) < 70);
  unit.add(buildHillDress({ heightAt: near.drawnHeight, cx: 330, cz: 30, hx: 90, hz: 320, u: 1 / c, phone, seed: 6, walls: 0, scrub: 0.8, boulders: 0.7, clear }));
  unit.add(buildHillDress({ heightAt: near.drawnHeight, cx: 0, cz: -340, hx: 360, hz: 80, u: 1 / c, phone, seed: 8, walls: 0, scrub: 0.7, boulders: 0.6, clear }));

  planToWorld(unit);
  unit.updateMatrixWorld(true);
  return { group: unit, flow: water.time, trees, trunks: trunks.filter(([x]) => x < 960) };
}

/** A tuft of long grass, one metre high. */
function tuft(): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [];
  for (let k = 0; k < 9; k++) { const a = k * 2.399, x = Math.cos(a) * 0.13 * (k / 9), z = Math.sin(a) * 0.13 * (k / 9), h = 0.55 + rand(k * 3.3) * 0.5, lean = 0.12 + rand(k * 5.1) * 0.3, w = 0.022, sx = -Math.sin(a) * w, sz = Math.cos(a) * w, mx = x + Math.cos(a) * lean * 0.35, mz = z + Math.sin(a) * lean * 0.35, tx = x + Math.cos(a) * lean, tz = z + Math.sin(a) * lean;
    p.push(x - sx, 0, z - sz, x + sx, 0, z + sz, mx + sx, h * 0.6, mz + sz, x - sx, 0, z - sz, mx + sx, h * 0.6, mz + sz, mx - sx, h * 0.6, mz - sz, mx - sx, h * 0.6, mz - sz, mx + sx, h * 0.6, mz + sz, tx, h, tz); for (let i = 0; i < 9; i++) n.push(Math.cos(a) * 0.3, 0.94, Math.sin(a) * 0.3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}
