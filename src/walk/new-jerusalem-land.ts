// The great high mountain (21:10), the plain before the city, the river of the water of life (22:1) and the trees on either side of it (22:2). The shape of the
// ground is ours. The river is not shown to begin anywhere: up the street it passes out of sight, and 22:1 is only quoted. The tree of life is drawn as one kind
// of tree growing all along both banks, each with twelve kinds of fruit; what fruits they are is not told.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildTree, foliageMaterial, type Grown, type Tree, type TreeBuild } from './ezekiel-trees.ts';
import { ribbon } from './ezekiel-surfaces.ts';
import { buildHillDress } from './hill-dress.ts';
import { buildJerusalemTerrain, fbm, groundColour, jerusalemGroundMaterial, rand, smoothstep } from './jerusalem-terrain.ts';
import { addFarLayers, farLayout } from './render/farcards.ts';
import type { Stage } from './render/stage.ts';
import { libraryMaterial } from './library/materials.ts';
import { beside, BRIDGES, COURSE_LINE, CUBIT, GATES, inCity, landCubits, LOOKOUT, RIVER, toRiver } from './new-jerusalem-plan.ts';
import { CLOSING, inAir, MATT, softTufts } from './new-jerusalem-surfaces.ts';

const grown = (phone: boolean): Grown => ({ R: 4.5, fork: 3.3, thick: 0.42, many: phone ? 2.8 : 4, leaf: phone ? 1.3 : 1.08 });
/** where a tour stop stands under a tree and looks up into it: that one has every leaf */
export const NEAR_TREE = { x: -286, z: -13.6 };

/** Clear water: one sees the bed, and the light of the sky on it; it runs, but nothing in it foams. */
function clearWater(): { material: THREE.MeshStandardMaterial; time: { value: number } } {
  const time = { value: 0 }, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.045, metalness: 0, transparent: true, name: 'Water of life' });
  m.defines = { USE_UV: '' };
  inAir(m, 'water-1', { end: CLOSING,
    head: /* glsl */`uniform float uFlow;
float ww(vec2 p){ return njn(vec3(p.x * 0.55 - uFlow * 0.85, p.y * 1.25, uFlow * 0.10)) * 0.6 + njn(vec3(p.x * 1.6 - uFlow * 1.7, p.y * 2.9, uFlow * 0.22 + 4.0)) * 0.28 + njn(vec3(p.x * 4.2 - uFlow * 2.5, p.y * 6.0, 9.0)) * 0.12; }`,
    colour: /* glsl */`
float down = clamp(-eyeW.y, 0.0, 1.0), edge = 1.0 - abs(vUv.y); vec3 r = refract(eyeW, vec3(0.0, 1.0, 0.0), 0.75); vec3 bedAt = vNj + r / max(0.2, -r.y) * 1.2;
float pebble = njn(bedAt * 5.0) * 0.6 + njn(bedAt * 11.0) * 0.4, net = abs(njf(vec3(bedAt.xz * 1.5, uFlow * 0.35)) - 0.5);
vec3 bed = mix(vec3(0.46, 0.44, 0.34), vec3(0.66, 0.63, 0.51), pebble) * (0.86 + 0.30 * (1.0 - smoothstep(0.0, 0.07, net)));
diffuseColor.rgb = mix(bed, vec3(0.155, 0.335, 0.325), 0.52 + 0.30 * smoothstep(0.0, 0.5, edge)); diffuseColor.a = mix(0.56, 0.97, smoothstep(0.03, 0.50, down));`,
    normal: /* glsl */`{ float away = length(cameraPosition - vNj), e = 0.05 + away * 0.0012; vec2 p = vUv * vec2(${CUBIT.toFixed(3)}, ${(RIVER.half * CUBIT).toFixed(3)}); float a = ww(p), b = ww(p + vec2(e, 0.0)), c = ww(p + vec2(0.0, e)); vec3 bend = vec3(-(b - a) / e, 0.0, -(c - a) / e) * 0.075 / (1.0 + away * 0.010); normal = normalize(normal + (viewMatrix * vec4(bend, 0.0)).xyz); }`,
  });
  const before = m.onBeforeCompile.bind(m); m.onBeforeCompile = (s, r) => { before(s, r); s.uniforms.uFlow = time; };
  return { material: m, time };
}

/** Twelve kinds of fruit (22:2), told apart by shape and colour; hung at the ends of the boughs. Metres. */
const FRUIT: readonly [string, number, number, number][] = [   // colour, radius, how long for its width, how many together
  ['#8d2a20', 0.062, 1.05, 1], ['#d8862c', 0.052, 1.0, 1], ['#4a2540', 0.052, 1.25, 1], ['#6f8a33', 0.028, 1.35, 3], ['#c9a24a', 0.034, 1.7, 5], ['#3f2346', 0.022, 1.05, 9],
  ['#b9483a', 0.05, 0.95, 1], ['#d9bf55', 0.058, 1.3, 1], ['#9c5a38', 0.034, 1.0, 2], ['#a8b45a', 0.066, 1.1, 1], ['#7c1f30', 0.026, 1.0, 3], ['#e0a88a', 0.056, 1.0, 1],
];
function fruits(tree: Tree, each: number, detail: number, seed: number, size = 1): THREE.BufferGeometry {
  const out: THREE.BufferGeometry[] = [], tint = new THREE.Color(), { tips, centre } = tree; let q = 0; const next = () => rand(seed * 31.7 + 2.31 * q++);
  FRUIT.forEach(([color, r, long, bunch], kind) => {
    tint.set(color);
    for (let n = 0; n < each; n++) {
      // each kind keeps to its own side of the tree, so a branch bears one kind
      const want = (kind + next() * 0.9) / 12 * Math.PI * 2; let best = tips[0]!, score = -1e9;
      for (let k = 0; k < 26; k++) { const t = tips[Math.floor(next() * tips.length)]!, a = Math.atan2(t.z - centre.z, t.x - centre.x), off = Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want))), s = Math.hypot(t.x - centre.x, t.z - centre.z) * 0.6 - off * 2.2 - Math.max(0, t.y - centre.y) * 0.55; if (s > score) { score = s; best = t; } }
      const a = Math.atan2(best.z - centre.z, best.x - centre.x), px = best.x + Math.cos(a) * 0.26 + (next() - 0.5) * 0.2, pz = best.z + Math.sin(a) * 0.26 + (next() - 0.5) * 0.2, py = best.y - 0.26 - next() * 0.22;
      for (let b = 0; b < bunch; b++) { const g = new THREE.IcosahedronGeometry(r * size, Math.max(0, bunch < 4 ? detail + 1 : detail)), o = bunch > 1 ? r * 1.15 * size : 0, t = b * 2.399, up = -b * r * size * (bunch > 6 ? 0.62 : 0.3); { const at = g.attributes.position!, nm = g.attributes.normal!; for (let i = 0; i < at.count; i++) { const l = Math.hypot(at.getX(i), at.getY(i), at.getZ(i)); nm.setXYZ(i, at.getX(i) / l, at.getY(i) / l, at.getZ(i) / l); } } g.scale(1, long, 1).translate(px + Math.cos(t) * o, py + up, pz + Math.sin(t) * o); const c = new Float32Array(g.attributes.position!.count * 3), v = 0.86 + next() * 0.28; for (let i = 0; i < c.length; i += 3) { c[i] = tint.r * v; c[i + 1] = tint.g * v; c[i + 2] = tint.b * v; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); out.push(g); }
    }
  });
  return mergeGeometries(out)!;
}

/** A tuft of grass, one metre high. */
function tuft(blades: number): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [];
  for (let k = 0; k < blades; k++) { const a = k * 2.399, d = 0.16 * (k / blades), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.5 + rand(k * 3.3) * 0.5, lean = 0.14 + rand(k * 5.1) * 0.34, w = 0.02, sx = -Math.sin(a) * w, sz = Math.cos(a) * w, mx = x + Math.cos(a) * lean * 0.35, mz = z + Math.sin(a) * lean * 0.35;
    p.push(x - sx, 0, z - sz, x + sx, 0, z + sz, mx + sx, h * 0.6, mz + sz, x - sx, 0, z - sz, mx + sx, h * 0.6, mz + sz, mx - sx, h * 0.6, mz - sz, mx - sx, h * 0.6, mz - sz, mx + sx, h * 0.6, mz + sz, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean); for (let i = 0; i < 9; i++) n.push(Math.cos(a) * 0.3, 0.94, Math.sin(a) * 0.3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}

/** Fields, fallow and copses as they lie on the land seen from a height: broad tones, no speckle far away. */
const FIELDS = /* glsl */`
float fh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + vec2(1, 1)), f.x), f.y); }
vec3 fieldsAt(vec2 p, float away){ float calm = 1.0 - smoothstep(500.0, 2000.0, away), a = fn(p * vec2(0.0022, 0.0035) + 1.0) * 0.6 + fn(p * vec2(0.0061, 0.0085) + 9.0) * 0.4, b = mix(0.5, fn(p * 0.0105 + 4.0), 0.3 + 0.7 * calm), t = mix(0.5, fn(p * 0.031 + 8.0) * 0.6 + fn(p * 0.10) * 0.4, calm);
  vec3 col = mix(vec3(0.058, 0.096, 0.024), vec3(0.128, 0.158, 0.048), b); col = mix(col, vec3(0.205, 0.180, 0.072), 0.55 * smoothstep(0.46, 0.72, a)); return mix(col, vec3(0.026, 0.054, 0.016), 0.7 * smoothstep(0.52, 0.70, b * 0.35 + t * 0.65)); }`;

/** The plain before the city is a meadow: turf laid over the shared open ground wherever it is low and level; roads and slopes keep their own colour. */
function meadow(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const before = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { before(s, r); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FIELDS}`).replace('#include <roughnessmap_fragment>', `{
    vec3 g = vJWorld / uJCubit; float d2 = length(cameraPosition - vJWorld), fine = 1.0 - smoothstep(18.0, 90.0, d2), green = smoothstep(0.0, 0.045, vColor.g - vColor.r) , low = 1.0 - smoothstep(110.0, 230.0, g.y);
    float a = jn(g.xz * 0.23) * 0.6 + jn(g.xz * 0.71 + 9.0) * 0.4, b = jn(g.xz * vec2(9.0, 5.0)) * 0.55 + jn(g.xz * vec2(17.0, 23.0)) * 0.45, c = jn(g.xz * 0.035 + 2.0);
    vec3 turf = mix(vec3(0.050, 0.092, 0.020), vec3(0.125, 0.165, 0.044), a * 0.5 + c * 0.5); turf = mix(turf, fieldsAt(g.xz, d2), smoothstep(60.0, 260.0, d2)); turf *= mix(1.0, 0.62 + 0.72 * b, fine);
    diffuseColor.rgb = mix(diffuseColor.rgb, turf, max(0.88 * low * green, low * smoothstep(200.0, 400.0, d2)));
    // the mountain: bedded stone, darker where it is steep and in the clefts, thin turf and scrub on what lies flat
    vec3 nW = normalize(vJNormalW); float steep = 1.0 - smoothstep(0.55, 0.90, nW.y), on = smoothstep(60.0, 210.0, g.y + 90.0 * steep);
    float wave = jn(g.xz * 0.012) * 9.0, bed = jn(vec2((g.y + wave) * 0.34, g.x * 0.02 + 3.0)) * 0.6 + jn(vec2((g.y + wave) * 1.05, g.z * 0.05)) * 0.4, grain = jn(g.xz * 0.9 + g.y * 0.7) * 0.5 + jn(g.xz * 3.7 + g.y * 2.0) * 0.5;
    vec3 stone = mix(vec3(0.060, 0.050, 0.036), vec3(0.285, 0.240, 0.168), smoothstep(0.22, 0.78, bed * 0.62 + grain * 0.38)); stone *= mix(1.05, 0.62, steep) * (1.0 + 0.24 * dot(nW.xz, vec2(0.76, 0.64)));
    float moss = smoothstep(0.38, 0.72, jn(g.xz * 0.05 + 7.0) * 0.5 + jn(g.xz * 0.33) * 0.3 + grain * 0.2) * (1.0 - steep); stone = mix(stone, vec3(0.062, 0.092, 0.024) * (0.7 + 0.6 * grain), moss * 0.85);
    diffuseColor.rgb = mix(diffuseColor.rgb, stone, 0.96 * on); }
#include <roughnessmap_fragment>`).replace('#include <lights_physical_fragment>', MATT); };
  m.customProgramCacheKey = () => `${key}-meadow`; return m;
}

/** The far plain: fields and copses, seen from the mountain only. */
function meadowland(): THREE.MeshStandardMaterial {
  return inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, name: 'Plain' }), 'plain-2', { matt: true, head: FIELDS, colour: `diffuseColor.rgb *= fieldsAt(vNj.xz / ${CUBIT}, length(vNj - cameraPosition));` });
}

/** How far the fine rock reaches round each place one looks from. */
const PATCH = 72;
/** The rim of rock before one's feet, and the crag at the right hand, in cubits ahead of the lookout and to its side. */
function rimOfRock(x: number, z: number): number {
  const [lx, lz, top] = LOOKOUT, dx = x - lx, dz = z - lz, ahead = -0.98 * dx - 0.20 * dz, side = 0.20 * dx - 0.98 * dz, n = fbm(x * 0.09, z * 0.09, 3) - 0.5;
  const lip = top - 1.4 + n * 3 - 3.2 * Math.max(0, ahead - 13 - n * 9) - 0.5 * Math.max(0, -side - 14), q = Math.hypot((ahead - 25) / 1.35, side - 19) + n * 9;
  return Math.max(lip, top + 1.5 - 2.6 * Math.max(0, q - 3.2) - 0.25 * q);
}
/** Broken rock: blocks of one size, each a leaning plane of its own, the higher standing out before the lower. */
function blocks(x: number, z: number, size: number, seed: number): number {
  const u = x / size, v = z / size, i0 = Math.floor(u), j0 = Math.floor(v); let best = -1e9;
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const n = (i * 127 + j * 311 + seed * 7919) | 0, du = u - i - 0.15 - rand(n) * 0.7, dv = v - j - 0.15 - rand(n + 1) * 0.7; best = Math.max(best, rand(n + 2) * 0.55 + du * (rand(n + 3) - 0.5) * 0.9 + dv * (rand(n + 4) - 0.35) * 0.9 - Math.max(0, Math.max(Math.abs(du) * 0.9, Math.abs(dv)) - 0.36) * 2.1); }
  return best * size * 0.62;
}
/** The mountain's rock seen from close by. */
function crag(): THREE.MeshStandardMaterial {
  return inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.94, name: 'Mountain rock' }), 'crag-2', {
    // broken stone: ridges and pits in three sizes, the finest only close by
    head: /* glsl */`float ridge(vec3 q){ return 1.0 - abs(njn(q) * 2.0 - 1.0); } float craggy(vec3 q){ return ridge(q * 0.8 + njn(q * 0.5) * 2.0) * 0.5 + ridge(q * 2.3 + 7.0) * 0.3 + njn(q * 6.1) * 0.2; }`,
    normal: /* glsl */`{ vec3 q = vNj / ${CUBIT}; float foot = max(length(dFdx(q)), length(dFdy(q))), h = craggy(q) * 0.20 * (1.0 - smoothstep(0.03, 0.16, foot)) + njn(q * 15.0) * 0.022 * (1.0 - smoothstep(0.012, 0.06, foot)); vec3 b = walkBump(-vViewPosition, normal, vec2(dFdx(h), dFdy(h)), faceDirection); if (dot(b, b) > 0.5) normal = b; }`,
    matt: true,
    colour: /* glsl */`
vec3 q = vNj / ${CUBIT}; float d = length(vNj - cameraPosition), fine = 1.0 - smoothstep(9.0, 50.0, d), steep = 1.0 - smoothstep(0.55, 0.88, nW.y);
float bed = njn(vec3(q.x * 0.03, q.y * 1.5 + njn(q * 0.09) * 5.0, q.z * 0.03)), grain = craggy(q), pit = mix(0.5, njn(q * 7.0) * 0.6 + njn(q * 19.0) * 0.4, fine);
vec3 col = mix(vec3(0.070, 0.058, 0.042), vec3(0.315, 0.268, 0.190), smoothstep(0.2, 0.8, bed * 0.45 + grain * 0.55)); col *= (0.62 + 0.76 * pit) * mix(0.62, 1.12, smoothstep(0.25, 0.6, grain));

float lichen = smoothstep(0.58, 0.70, njf(q * 0.8 + 11.0)); col = mix(col, vec3(0.30, 0.29, 0.20), lichen * 0.4 * (1.0 - steep));
float moss = smoothstep(0.50, 0.66, njf(q * 0.23 + 5.0) * 0.7 + grain * 0.3) * (1.0 - steep); col = mix(col, vec3(0.062, 0.090, 0.022) * (0.5 + 1.0 * pit), moss * 0.8);
col *= mix(1.05, 0.66, steep) * (1.0 + 0.26 * dot(nW.xz, vec2(0.76, 0.64))); diffuseColor.rgb *= col;` });
}

export function buildLand(stage: Stage, phone: boolean): { group: THREE.Group; flow: { value: number }; trunks: [number, number][]; ground: (x: number, z: number) => number; trees: number } {
  const GROWN = grown(phone), c = CUBIT, unit = new THREE.Group(); unit.scale.setScalar(c); unit.name = 'Mountain, river and trees (illustrative)';
  const toNeh = (x: number, z: number): [number, number] => [x + 1400, z + 900], road = (x: number, z: number) => Math.min(...GATES.map((g) => Math.abs(z - g - (g ? Math.sin(x * 0.012 + g) * Math.max(0, x - 70) * 0.05 : 0))));
  // ── the ground outside ──
  const rock = crag();
  const mat = meadow(jerusalemGroundMaterial(() => c, true)), high = (x: number, z: number) => smoothstep(24, 120, landCubits(x, z));
  const heightAt = (x: number, z: number) => { if (inCity(x - 3, z * 1.004)) return -260; let h = landCubits(x, z); { const [lx, lz] = LOOKOUT; h -= 9 * (1 - smoothstep(PATCH - 16, PATCH - 6, Math.hypot(x - lx, z - lz))); } return h; };
  const near = buildJerusalemTerrain({ size: 2900, seg: phone ? 300 : 520, cx: 60, cz: 280, heightAt, toNeh, unitsPerCubit: 1,
    colourOpts: (nx, nz) => { const x = nx - 1400, z = nz - 900; return x > 0 && road(x, z) < 11 && x < 620 ? { garden: 0, city: 1 } : { garden: 1.05 - 0.75 * high(x, z) + 0.12 * Math.sin(x * 0.03) * Math.sin(z * 0.04) }; }, ledgeMask: (x, z) => (high(x, z) > 0.1 ? 1 : 0) }, mat);
  unit.add(near.mesh);
  // the rock under one's feet, close to: ledges, joints and loose blocks, finer than the wide ground can hold
  { const [lx, lz] = LOOKOUT;
    const n = phone ? 96 : 210, g = new THREE.PlaneGeometry(PATCH * 2, PATCH * 2, n, n).rotateX(-Math.PI / 2).translate(lx, 0, lz), at = g.attributes.position!, H = new Float32Array(at.count), col = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i), q = Math.hypot(x - lx, z - lz), rim = 1 - smoothstep(PATCH - 10, PATCH, q), away = smoothstep(1.5, 9, q);
      H[i] = Math.max(landCubits(x, z), rim > 0 ? rimOfRock(x, z) : -1e3) + rim * (0.35 + away * (blocks(x, z, 13, 1) * 1.0 + blocks(x, z, 5.2, 2) * 0.55 - 2.2) + (fbm(x * 0.8, z * 0.8, 2) - 0.5) * 0.5) - (1 - rim) * 11; at.setY(i, H[i]!); }
    // sharp steps between two heights stand like the teeth of a saw on a square net: once over, softly
    { const o = H.slice(), w = n + 1; for (let i = w; i < at.count - w; i++) { const c = i % w; if (c === 0 || c === n) continue; H[i] = (o[i]! * 4 + (o[i - 1]! + o[i + 1]! + o[i - w]! + o[i + w]!) * 2 + o[i - w - 1]! + o[i - w + 1]! + o[i + w - 1]! + o[i + w + 1]!) / 16; at.setY(i, H[i]!); } }
    for (let i = 0; i < at.count; i++) { const c0 = i % (n + 1), r0 = (i / (n + 1)) | 0; let m = 0, c1 = 0; for (const [dc, dr] of [[4, 0], [-4, 0], [0, 4], [0, -4], [2, 2], [-2, 2], [2, -2], [-2, -2]] as const) { const cc = c0 + dc, rr = r0 + dr; if (cc < 0 || rr < 0 || cc > n || rr > n) continue; m += H[rr * (n + 1) + cc]!; c1++; } const v = THREE.MathUtils.clamp(1 - (m / c1 - H[i]!) * 0.20, 0.45, 1.18); col.fill(v, i * 3, i * 3 + 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const q = new THREE.Mesh(g, rock); q.name = 'Rock of the mountain'; q.userData.dynamic = q.userData.bakeIgnore = true; unit.add(q);
  }
  const FAR = new THREE.Color('#425226'), PALE = new THREE.Color('#5f6340');
  addFarLayers(stage, { ...farLayout(stage, 560), eye: 60, tuneApron: (m) => { const before = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { before(s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', MATT); }; m.customProgramCacheKey = () => `${key}-matt`; },
    height: (x, z) => { const r = Math.hypot(x, z), t = smoothstep(500, 900, r); return THREE.MathUtils.lerp(landCubits(x / c, z / c) * c, (Math.sin(x * 0.0016 + 1) * Math.cos(z * 0.0019) * 70 + Math.sin(x * 0.0041 - z * 0.0033) * 34 + 26) * smoothstep(700, 2600, r) - 4, t); },
    color: (x, z, h, slope, out) => { groundColour(x / c + 1400, z / c + 900, h / c, slope, out); return out.lerp(FAR, 0.86).lerp(PALE, 0.16 * smoothstep(1000, 3000, Math.hypot(x, z))); } });

  // a level plain under the far hills: they are cards drawn for an eye near the ground, and from the mountain the air showed between them
  const plain = new THREE.Mesh(new THREE.RingGeometry(1150, 16000, 64, 6).rotateX(-Math.PI / 2).translate(60, -14, 280), meadowland());
  plain.name = 'Plain under the far hills'; plain.userData.dynamic = plain.userData.bakeIgnore = true; unit.add(plain);

  // Looking up the street nothing may be seen at the end of the river (22:1 is only quoted): the land behind the city is shut off there by plain air. Off when one stands on the mountain.
  const air = new THREE.Mesh(new THREE.PlaneGeometry(1180, 700).rotateY(Math.PI / 2).translate(-1000, -255, 0), inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, name: 'Air at the end of the street' }), 'air', { end: 'if (uVeil < 0.5) discard;' }));
  air.name = 'Air at the end of the street'; air.userData.dynamic = air.userData.bakeIgnore = true; unit.add(air);

  // the sky as the street and the water give it back, under everything else that is seen in them
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1190, 1190).rotateX(-Math.PI / 2).translate(-600, -252, 0), inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, name: 'Sky in the street' }), 'sky-under', { veil: false, end: '{ vec3 d = normalize(vNj - cameraPosition); gl_FragColor.rgb = airAt(vec3(d.x, -d.y, d.z)); }' }));
  sky.name = 'Sky in the street'; sky.userData.dynamic = sky.userData.bakeIgnore = true; unit.add(sky);

  // the road from the middle gate, laid with pale stone
  { const p: [number, number, number, number, number][] = []; for (let x = 12; x < 470; x += x < 120 ? 6 : 12) p.push([x, landCubits(x, 0) + 0.32, 0, 11, 1]); const m = new THREE.Mesh(ribbon(p, 4), libraryMaterial('limestone-ashlar', { tile: 3.4, albedo: '#d8cdb4', roughness: [0.7, 0.9], normalScale: 0.5, name: 'Road' })); m.name = 'Road to the gate'; m.userData.dynamic = m.userData.bakeIgnore = true; unit.add(m); }

  // ── the river ──
  const water = clearWater(), level = RIVER.water;
  const add = (name: string, g: THREE.BufferGeometry, m: THREE.Material, order = 0) => { const q = new THREE.Mesh(g, m); q.name = name; q.renderOrder = order; q.userData.noCast = q.userData.dynamic = q.userData.bakeIgnore = true; unit.add(q); return q; };
  add('River of the water of life', ribbon(COURSE_LINE.map(([x, z]) => [x, level, z, RIVER.half, 1]), phone ? 4 : 8), water.material, 2);
  void RIVER.bed;   // no bed is modelled: the water's own shader draws it, and under the water the trees are drawn again, as under the street
  // the planted banks: turf, with darker earth under each tree
  const soil = inAir(libraryMaterial('desert-ground', { tile: 1.4, albedo: '#ffffff', roughness: [0.85, 1], normalScale: 0.5, name: 'Turf' }), 'turf', { colour: /* glsl */`
{ float a = njf(vNj * 1.1), b = njn(vNj * 9.0); vec3 turf = mix(vec3(0.115, 0.165, 0.055), vec3(0.25, 0.30, 0.115), a * 0.6 + b * 0.4); diffuseColor.rgb = turf * (0.75 + 0.5 * dot(diffuseColor.rgb, vec3(0.333))); }` });
  for (const s of [-1, 1]) { const mid = beside(s * (RIVER.half + RIVER.bank) / 2 + s * 0.3); add('Planted bank', ribbon(mid.map(([x, z]) => [x, 0.34, z, (RIVER.bank - RIVER.half) / 2 - 0.7, 1]), 2), soil); }

  // ── the tree of life, on either side ──
  const spots: { x: number; z: number; k: number; build: TreeBuild; seed: number }[] = [], blocked = (x: number, z: number) => BRIDGES.some(([bx, bz, a]) => (a ? Math.abs(z - bz) < 15 : Math.abs(x - bx) < 15) && toRiver(x, z) < 30);
  for (const s of [-1, 1]) { const line = beside(s * 13.6); let run = s > 0 ? 9 : 0; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, L = Math.hypot(bx - ax, bz - az); for (run -= L; run <= 0; run += 25) { const t = 1 + run / Math.max(L, 0.01), x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (x < -800 || blocked(x, z) || (x > -140 && z > 250 && phone)) continue; spots.push({ x: x + (rand(spots.length * 3.1) - 0.5) * 3, z: z + (rand(spots.length * 5.7) - 0.5) * 1.6, k: spots.length, build: 'far', seed: spots.length % 3 }); } } }
  { const near1 = spots.reduce((a, b) => (Math.hypot(a.x - NEAR_TREE.x, a.z - NEAR_TREE.z) < Math.hypot(b.x - NEAR_TREE.x, b.z - NEAR_TREE.z) ? a : b)); near1.x = NEAR_TREE.x; near1.z = NEAR_TREE.z; near1.build = 'leaf'; }
  for (const t of spots) if (t.build === 'far' && t.x < -115 && t.x > (phone ? -345 : -420)) t.build = 'spray';
  const matt = (m: THREE.MeshStandardMaterial) => { m.roughness = 1; return m; }, leaves = inAir(matt(foliageMaterial('Leaves', false)), 'leaf'), sprigs = inAir(matt(foliageMaterial('Leaves in sprays', true)), 'spray'), bark = inAir(libraryMaterial('weathered-timber', { tile: 0.9, albedo: '#8d7a62', roughness: [0.85, 1], normalScale: 1.1, name: 'Bark' }), 'bark'), fruit = inAir(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.42, name: 'Twelve kinds of fruit' }), 'fruit');
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const put = (name: string, g: THREE.BufferGeometry, m: THREE.Material, list: typeof spots, tint: boolean) => {
    const cells = new Map<string, typeof spots>(); for (const t of list) { const k = `${Math.floor(t.x / 130)}:${Math.floor(t.z / 130)}`; cells.set(k, [...(cells.get(k) ?? []), t]); }
    for (const l of cells.values()) { const q = new THREE.InstancedMesh(g, m, l.length), col = new THREE.Color(); l.forEach((t, i) => { const size = (0.92 + rand(t.k * 7.7) * 0.2) / c; q.setMatrixAt(i, M.compose(P.set(t.x, 0.3, t.z), Q.setFromAxisAngle(Y, t.k * 2.399), S.setScalar(size))); if (tint) { const v = 0.9 + rand(t.k * 3.3) * 0.2; q.setColorAt(i, col.setRGB(v, v, v * 0.96)); } }); q.name = name; q.userData.dynamic = q.userData.bakeIgnore = q.userData.noLightmap = q.userData.noCast = true; q.castShadow = false; q.computeBoundingSphere(); unit.add(q); }
  };
  for (const build of ['leaf', 'spray', 'far'] as const) for (const seed of [0, 1, 2]) {
    const list = spots.filter((t) => t.build === build && t.seed === seed); if (!list.length) continue;
    const g = buildTree(1 + seed as 1 | 2 | 3, build, 40 + seed * 7, phone, GROWN), name = `Tree of life, ${build}`;
    put(name, g.crown, build === 'leaf' ? leaves : sprigs, list, true); put(`${name}, wood`, g.trunk, bark, list, false); put(`${name}, fruit`, fruits(g, build === 'leaf' ? 9 : build === 'spray' ? (phone ? 2 : 5) : phone ? 1 : 2, build === 'leaf' ? (phone ? 1 : 2) : build === 'far' ? -1 : 0, 3 + seed, build === 'far' ? 1.7 : build === 'spray' ? 1.25 : 1), fruit, list, false);
  }
  // under the street and the water each tree is a few soft tufts: a sharp edge there read as a hole in the gold
  { const seen = spots.filter((t) => t.x > -560 && t.x < -100), each = 10, q = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), softTufts(), seen.length * each), tint = new THREE.Color(), leafy = new THREE.Color(0.125, 0.165, 0.058), wood = new THREE.Color(0.17, 0.125, 0.085); let n = 0;
    for (const t of seen) for (let k = 0; k < each; k++) { const a = t.k + k * 2.399, stem = k === 0, out = stem ? 0 : (0.35 + 0.65 * rand(n * 1.3)) * 8.6, y = stem ? 6 : 13 + rand(n * 2.7) * 8.5; q.setMatrixAt(n, M.compose(P.set(t.x + Math.cos(a) * out, -y, t.z + Math.sin(a) * out), Q.identity(), S.set(stem ? 1.6 : 6.2, stem ? 8.5 : 8.8, 1))); q.setColorAt(n++, stem ? wood : tint.copy(leafy).multiplyScalar(0.75 + rand(n * 3.9) * 0.6)); }
    q.name = 'Trees in the street'; q.renderOrder = 0; q.userData.dynamic = q.userData.bakeIgnore = q.userData.noLightmap = q.userData.noCast = true; q.computeBoundingSphere(); q.frustumCulled = false; unit.add(q); }
  // grass on the banks where one walks beside them, and on the plain by the gates
  const blade = tuft(phone ? 7 : 11), tufts: THREE.Matrix4[] = [], turf = inAir(new THREE.MeshStandardMaterial({ color: '#76893f', roughness: 0.9, side: THREE.DoubleSide, name: 'Bank grass' }), 'grass');
  const lines = [beside(RIVER.half + 4), beside(-RIVER.half - 4), beside(RIVER.bank - 3.4), beside(-RIVER.bank + 3.4)];
  for (let n = 0; n < (phone ? 2600 : 9000); n++) { const l = lines[n % 4]!, x0 = -116 - rand(n * 2.3) ** 1.3 * 330, i = Math.max(1, l.findIndex(([x]) => x > x0)), z = l[i]![1] + (rand(n * 4.1) - 0.5) * 6.4; if (BRIDGES.some(([bx, , a]) => !a && Math.abs(x0 - bx) < 7)) continue; tufts.push(new THREE.Matrix4().compose(P.set(x0, 0.28, z), Q.setFromAxisAngle(Y, n * 1.7), S.set(1 / c, (0.32 + rand(n * 6.7) * 0.42) / c, 1 / c))); }
  for (let n = 0; n < (phone ? 4200 : 15000); n++) { const x = 20 + rand(n * 1.9 + 7) ** 1.5 * 220, z = -70 + rand(n * 3.7 + 1) * 250; if (road(x, z) < 12 || (x < 34 && Math.abs(z) < 60)) continue; tufts.push(new THREE.Matrix4().compose(P.set(x, near.drawnHeight(x, z) - 0.05, z), Q.setFromAxisAngle(Y, n * 1.3), S.set(1.1 / c, (0.26 + rand(n * 6.1) * 0.4) / c, 1.1 / c))); }
  { const by = new Map<string, THREE.Matrix4[]>(); for (const t of tufts) { const k = `${Math.floor(t.elements[12]! / 80)}:${Math.floor(t.elements[14]! / 80)}`; by.set(k, [...(by.get(k) ?? []), t]); } for (const l of by.values()) { const q = new THREE.InstancedMesh(blade, turf, l.length), col = new THREE.Color(); l.forEach((t, i) => { q.setMatrixAt(i, t); const v = 0.8 + rand(i * 3.3) * 0.5; q.setColorAt(i, col.setRGB(v, v, v * 0.9)); }); q.name = 'Grass at the water'; q.userData.dynamic = q.userData.bakeIgnore = q.userData.noLightmap = q.userData.noCast = true; q.computeBoundingSphere(); unit.add(q); } }
  const clear = (x: number, z: number) => landCubits(x, z) > 14 && Math.hypot(x - LOOKOUT[0], z - LOOKOUT[1]) > 22;
  unit.add(buildHillDress({ heightAt: near.drawnHeight, cx: 800, cz: 440, hx: 560, hz: 260, u: 1 / c, phone, seed: 6, walls: 0, scrub: phone ? 0.7 : 1.4, boulders: phone ? 0.9 : 1.6, clear }));
  unit.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = false; m.userData.noCast = m.userData.noReceiveShadow = true; } });
  unit.updateMatrixWorld(true); 
  return { group: unit, flow: water.time, trunks: spots.filter((t) => t.x > -460).map((t) => [t.x, t.z]), ground: near.drawnHeight, trees: spots.length };
}
