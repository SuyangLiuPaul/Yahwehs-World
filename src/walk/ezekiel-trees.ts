// "Very many trees" on both banks, "all kinds of trees for food" (Ezekiel 47:7, 12). Three builds of one tree: `leaf`, real leaves on real twigs, for the few a
// visitor stands beside; `spray`, cards that each draw a sprig of leaves, for the rest of the near ones; `far`, fewer and larger cards. The kinds are not named
// in the text; these are fruit trees of the land (olive, pomegranate, apricot, fig). Metres, foot at 0. All made in code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand } from './jerusalem-terrain.ts';

export type TreeKind = 0 | 1 | 2 | 3;
export type TreeBuild = 'leaf' | 'spray' | 'far';
export interface Tree { crown: THREE.BufferGeometry; trunk: THREE.BufferGeometry; fruit: THREE.BufferGeometry; tips: THREE.Vector3[]; centre: THREE.Vector3 }
/** A larger tree of the same build: crown radius, fork height, trunk, how many leaves and how large. */
export interface Grown { R: number; fork: number; thick: number; many: number; leaf: number }
/** leaf long and wide, crown radius, fork height, stems, colour, fruit size */
const KIND = [
  { long: 0.13, wide: 0.026, R: 2.0, fork: 1.9, stems: 1, leaf: '#87916a', back: '#a9ae90', fruit: 0.022 },
  { long: 0.14, wide: 0.044, R: 1.75, fork: 1.6, stems: 3, leaf: '#5d7c36', back: '#7d9550', fruit: 0.064 },
  { long: 0.15, wide: 0.075, R: 1.95, fork: 2.2, stems: 1, leaf: '#6a8a3c', back: '#8ba55a', fruit: 0.058 },
  { long: 0.21, wide: 0.13, R: 2.15, fork: 1.8, stems: 2, leaf: '#577a38', back: '#86a062', fruit: 0.058 },
] as const;

const UP = new THREE.Vector3(0, 1, 0);
export function buildTree(kind: TreeKind, build: TreeBuild, seed: number, phone: boolean, big?: Grown): Tree {
  const K = big ? { ...KIND[kind], R: big.R, fork: big.fork } : KIND[kind], r = (n: number) => rand(seed * 17.3 + n * 3.77), wood: THREE.BufferGeometry[] = [], tips: { p: THREE.Vector3; d: THREE.Vector3 }[] = [], sides = build === 'leaf' ? 8 : build === 'spray' ? 6 : 4;
  let q = 0; const next = () => r(q++);
  const limb = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, n: number) => { const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(rb, ra, L * 1.02, n, 1, true).translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); wood.push(g.translate(a.x, a.y, a.z)); };
  /** a branch in short steps, wandering, then its children */
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, long: number, thick: number, level: number) => {
    const steps = level === 0 ? 4 : build === 'far' ? 1 : level === 1 ? 3 : 2, p = from.clone(), d = dir.clone(); let t0 = thick;
    for (let k = 0; k < steps; k++) {
      d.add(new THREE.Vector3(next() - 0.5, (next() - 0.35) * 0.6, next() - 0.5).multiplyScalar(level ? 0.42 : 0.2)).normalize(); const e = p.clone().addScaledVector(d, long / steps), t1 = thick * (1 - 0.42 * (k + 1) / steps);
      if (level < (build === 'leaf' ? 4 : build === 'spray' ? 3 : 2)) limb(p, e, t0, t1, Math.max(3, sides - level * 2)); t0 = t1; p.copy(e); if (level >= 2) tips.push({ p: p.clone(), d: d.clone() });
    }
    if (level >= 3) return;
    const n = level === 0 ? 5 : level === 1 ? 4 : 3, spin = next() * 6.28;
    for (let k = 0; k < n; k++) {
      const a = spin + k / n * Math.PI * 2 + next() * 0.7, out = level === 0 ? 0.62 + next() * 0.55 : 0.7 + next() * 0.4, side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), c = d.clone().multiplyScalar(Math.cos(out)).addScaledVector(side, Math.sin(out)); c.y += level === 0 ? 0.1 : -0.02;
      grow(level === 0 || k < n - 1 ? p.clone().addScaledVector(d, -long * 0.22 * next()) : p, c.normalize(), long * 0 + (level === 0 ? K.R * 0.72 : level === 1 ? K.R * 0.42 : K.R * 0.26) * (0.8 + next() * 0.4), t0 * (level === 0 ? 0.62 : 0.55), level + 1);
    }
  };
  for (let s = 0; s < K.stems; s++) { const a = s / K.stems * 6.283 + r(900); grow(new THREE.Vector3(Math.cos(a) * 0.1 * (K.stems - 1), -0.3, Math.sin(a) * 0.1 * (K.stems - 1)), new THREE.Vector3(Math.cos(a) * 0.32 * (K.stems > 1 ? 1 : 0.2), 1, Math.sin(a) * 0.32 * (K.stems > 1 ? 1 : 0.2)).normalize(), K.fork + 0.3, (big?.thick ?? 0.2) / Math.sqrt(K.stems), 0); }

  // ── leaves ──
  const centre = new THREE.Vector3(); let top = 0, low = 99, reach = 0; for (const t of tips) { centre.add(t.p); top = Math.max(top, t.p.y); low = Math.min(low, t.p.y); } centre.multiplyScalar(1 / tips.length); for (const t of tips) reach = Math.max(reach, Math.hypot(t.p.x - centre.x, t.p.z - centre.z));
  const pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [], P = new THREE.Vector3(), D = new THREE.Vector3(), A = new THREE.Vector3(), N = new THREE.Vector3(), O = new THREE.Vector3(), C = new THREE.Color(), green = new THREE.Color(K.leaf), pale = new THREE.Color(K.back);
  const count = Math.round((build === 'leaf' ? (phone ? 3000 : 6200) : build === 'spray' ? (phone ? 640 : 1150) : phone ? 240 : 420) * (big?.many ?? 1)), leafy = big?.leaf ?? 1, grown = build === 'leaf' ? (phone ? 1.42 : 1.08) * (kind === 0 ? 1.25 : 1) * leafy : 1;
  for (let k = 0; k < count; k++) {
    const t = tips[Math.floor(next() * tips.length)]!, spread = build === 'leaf' ? 0.17 : 0.24;
    P.copy(t.p).addScaledVector(t.d, (next() - 0.75) * 0.3).add(A.set(next() - 0.5, next() - 0.5, next() - 0.5).multiplyScalar(spread * 2));
    O.set((P.x - centre.x) / reach, (P.y - centre.y) / Math.max(0.6, top - centre.y), (P.z - centre.z) / reach); const deep = Math.min(1, O.length()), out = O.clone().normalize();
    D.copy(t.d).multiplyScalar(0.7).addScaledVector(out, 0.5).add(A.set(next() - 0.5, next() - 0.75, next() - 0.5).multiplyScalar(1.5)).normalize();   // leaves hang a little
    A.set(next() - 0.5, next() - 0.5, next() - 0.5).cross(D).normalize(); N.crossVectors(A, D); if (N.dot(out) < 0) { N.negate(); A.negate(); }
    const lit = (0.34 + 0.5 * deep * deep) * (0.72 + 0.42 * THREE.MathUtils.clamp((P.y - low) / (top - low), 0, 1)) * (0.82 + next() * 0.36) * 1.25; C.copy(green).lerp(pale, next() < 0.22 ? 0.75 : next() * 0.25).multiplyScalar(lit);
    const soft = N.clone().multiplyScalar(0.55).addScaledVector(out, 0.75).addScaledVector(UP, 0.15).normalize();
    const put = (x: number, y: number, lift: number, u: number, v: number) => { pos.push(P.x + A.x * x + D.x * y + N.x * lift, P.y + A.y * x + D.y * y + N.y * lift, P.z + A.z * x + D.z * y + N.z * lift); nor.push(soft.x, soft.y, soft.z); col.push(C.r, C.g, C.b); uv.push(u, v); };
    if (build === 'leaf') {
      const L = K.long * grown * (0.75 + next() * 0.5), w = K.wide * grown * (0.8 + next() * 0.4), y = L * 0.45, f = w * 0.4;
      put(0, 0, 0, 0, 0); put(w, y, f, 1, 0.5); put(0, L, -L * 0.12, 0, 1); put(0, 0, 0, 0, 0); put(0, L, -L * 0.12, 0, 1); put(-w, y, f, -1, 0.5);
    } else {
      const L = (build === 'spray' ? 0.42 : 0.62) * leafy * (0.75 + next() * 0.5), w = L * 0.46;
      put(-w, 0, 0, -1, 0); put(w, 0, 0, 1, 0); put(w, L, -L * 0.18, 1, 1); put(-w, 0, 0, -1, 0); put(w, L, -L * 0.18, 1, 1); put(-w, L, -L * 0.18, -1, 1);
    }
  }
  const crown = new THREE.BufferGeometry(); crown.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); crown.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); crown.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); crown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const balls: THREE.BufferGeometry[] = [], hang = build === 'leaf' ? (kind === 0 ? 90 : 60) : build === 'spray' ? (kind === 0 ? 0 : 46) : kind === 0 ? 0 : 16;
  for (let k = 0; k < hang; k++) { let t = tips[Math.floor(next() * tips.length)]!; for (let n = 0; n < 3; n++) { const o = tips[Math.floor(next() * tips.length)]!; if (Math.hypot(o.p.x - centre.x, o.p.z - centre.z) > Math.hypot(t.p.x - centre.x, t.p.z - centre.z)) t = o; } const out = P.set(t.p.x - centre.x, 0, t.p.z - centre.z).normalize(), size = K.fruit * (build === 'leaf' ? 1 : build === 'spray' ? 1.25 : 2); balls.push(new THREE.IcosahedronGeometry(size, build === 'leaf' ? 2 : build === 'spray' ? 1 : 0).scale(1, kind === 0 ? 1.4 : 1.06, 1).translate(t.p.x + out.x * 0.24, t.p.y - 0.13 - next() * 0.1, t.p.z + out.z * 0.24)); }
  const bare = (g: THREE.BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.getAttribute('position').count * 2), 2)); return o; };
  return { crown, trunk: mergeGeometries(wood.map(bare))!, fruit: balls.length ? mergeGeometries(balls.map(bare))! : new THREE.BufferGeometry(), tips: tips.map((t) => t.p), centre };
}

/** Leaves let some of the light behind them through, and are not dark from the back. `sprig`: the card draws leaves in pairs along a stem. */
export function foliageMaterial(name: string, sprig: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: sprig ? 0.86 : 0.62, metalness: 0, name, side: THREE.DoubleSide });
  m.defines = { USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <color_fragment>', `#include <color_fragment>\n${sprig ? /* glsl */`
{ float across = abs(vUv.x), fine = smoothstep(0.02, 0.10, fwidth(vUv.y)), row = vUv.y * 4.2 - across * (0.7 + 0.9 * fract(vColor.g * 97.0)), f = abs(fract(row) - 0.5), odd = fract(sin(floor(row) * 12.9 + step(0.0, vUv.x) * 4.7 + vColor.g * 311.0) * 437.5);
  float hull = (0.5 + 0.48 * odd) * sqrt(clamp(vUv.y * 3.2, 0.0, 1.0)) * sqrt(clamp((1.0 - vUv.y) * 2.4, 0.0, 1.0)), leaf = 0.46 * sqrt(clamp(1.0 - pow(across / max(hull, 0.01), 2.2), 0.0, 1.0)) * smoothstep(-0.08, 0.2, across);
  if (f > mix(leaf, leaf * 1.25, fine) && across > 0.03 || across > hull) discard;
  diffuseColor.rgb *= max(0.45, mix(0.72 + 0.62 * (1.0 - f / max(leaf, 0.05)) * 0.6 + 0.34 * (odd - 0.4), 1.0, fine)); }` : /* glsl */`
{ float rib = smoothstep(0.16, 0.0, abs(vUv.x)); diffuseColor.rgb *= gl_FrontFacing ? 1.0 : 1.12; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3, rib * 0.6); }`}`);
  };
  m.customProgramCacheKey = () => `ezekiel-foliage-${sprig ? 's' : 'l'}`;
  return m;
}
