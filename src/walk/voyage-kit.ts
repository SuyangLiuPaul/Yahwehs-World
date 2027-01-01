// The shapes and the stuffs of the voyage: timber as sawn planks, rope, cloth, clay. All of it is worked out here; the cloth and rope pictures are
// the walks' own. A plank's picture coordinates are metres along the tree and planks across it, so seams, butts and pegs follow the ship's lines.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { libraryMaterial } from './library/materials.ts';
import { rnd } from './voyage-plan.ts';

export type V3 = readonly [number, number, number];
export type Stuff = 'plank' | 'beam' | 'rope' | 'sail' | 'sack' | 'plain';
export const v = (p: V3) => new THREE.Vector3(...p);

/** how wet the ship is, 0 to 1: rain and spray darken the wood and make it shine */
export const WET = { value: 0 };

/** long streaks in red, short dark pores in green, broad patches in blue */
function grainTile(size: number): THREE.DataTexture {
  const d = new Uint8Array(size * size * 4), W = size - 1;
  const value = (x: number, y: number, fx: number, fy: number, k: number) => { const u = x / size * fx, w = y / size * fy, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, q = a * a * (3 - 2 * a), r = b * b * (3 - 2 * b), h = (p: number, s: number) => rnd(((p % fx) + fx) % fx + 977 * (((s % fy) + fy) % fy), k); return (h(i, j) * (1 - q) + h(i + 1, j) * q) * (1 - r) + (h(i, j + 1) * (1 - q) + h(i + 1, j + 1) * q) * r; };
  for (let y = 0; y <= W; y++) for (let x = 0; x <= W; x++) {
    const n = (y * size + x) * 4, bend = Math.round(6 * value(x, y, 4, 4, 9)), yy = (y + bend) % size;
    const s = 0.40 * value(x, yy, 3, 32, 1) + 0.34 * value(x, yy, 6, 80, 2) + 0.26 * value(x, yy, 12, size / 2, 3);
    d[n] = 255 * s; d[n + 1] = 255 * value(x, yy, 26, size / 2, 4); d[n + 2] = 255 * (0.6 * value(x, y, 5, 5, 5) + 0.4 * value(x, y, 13, 13, 6)); d[n + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}

/** Timber. `width`: how broad a plank is, metres (0: one piece, no seams). The vertex colour is the wood's own tone and shade. */
function timber(name: string, grain: THREE.Texture, width: number): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ name, color: 0xffffff, roughness: 0.84, metalness: 0, vertexColors: true });
  mat.userData.noWear = true; mat.defines = { ...mat.defines, ...(width ? { SEAMS: '' } : {}), PLANK_W: Math.max(width, 0.2).toFixed(3) };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tGrain: { value: grain }, uWet: WET });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBoard; varying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBoard = uv; vHigh = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vBoard; varying float vHigh; uniform sampler2D tGrain; uniform float uWet; float wH = 0.0, wPitch = 0.0, wTone = 0.0;
        float wh(float a){ return fract(sin(a * 91.345) * 47453.545); }`)
      .replace('#include <map_fragment>', /* glsl */`{
        float id = 0.0, fv = 0.5, wide = PLANK_W; vec2 fw = fwidth(vBoard);
        #ifdef SEAMS
          id = floor(vBoard.y); fv = fract(vBoard.y);
        #endif
        float run = vBoard.x / 5.6 + wh(id + 3.1), piece = floor(run) + id * 7.31, r = wh(piece), across = vBoard.y * wide;
        vec2 g = vec2(vBoard.x * 0.21 + r * 7.0, across * 0.62 + r * 3.0);
        vec3 t = texture2D(tGrain, g).rgb; float big = texture2D(tGrain, vBoard.xx * vec2(0.031, 0.0) + vec2(0.0, across * 0.05)).b;
        float line = (t.r - 0.5) * 2.0, pore = smoothstep(0.70, 0.92, t.g) * smoothstep(0.012, 0.004, max(fw.x, fw.y * wide)); wTone = r;
        vec3 c = diffuseColor.rgb * vColor.rgb * (0.80 + 0.40 * r) * (1.0 + 0.34 * line) * (0.84 + 0.32 * big) * (1.0 - 0.30 * pore); c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.06, 1.0, 0.92), 0.30 * wh(piece + 11.0));
        wH = line * 0.0016;
        #ifdef SEAMS
          float px = max(fw.y * 1.3, 0.0001), s = min(fv, 1.0 - fv), seam = 1.0 - smoothstep(0.012 / wide, 0.012 / wide + px, s); seam *= clamp(0.03 / wide / px, 0.30, 1.0);
          float fb = min(fract(run), 1.0 - fract(run)) * 5.6, butt = (1.0 - smoothstep(0.008, 0.008 + fw.x * 1.3, fb)) * clamp(0.03 / max(fw.x, 1e-4), 0.0, 1.0);
          // pegs: two to every frame, a frame every 0.9 metres
          vec2 q = vec2((fract(vBoard.x / 0.9) - 0.5) * 0.9, (abs(fv - 0.5) - 0.24) * wide); float peg = (1.0 - smoothstep(0.012, 0.018 + fw.x, length(q))) * smoothstep(0.03, 0.008, fw.x);
          float dark = max(seam, butt); c *= 1.0 - 0.72 * dark; c *= 1.0 - 0.45 * peg; wH -= 0.010 * dark + 0.003 * peg;
        #endif
        // pitch under the water line and a little above it, with an edge that wanders; it is marked by the red channel of the shade being nought
        wPitch = step(vColor.r, 0.012); 
        c = mix(c * (1.0 - 0.38 * uWet), vec3(0.021, 0.018, 0.016) * (0.7 + 0.7 * t.r), wPitch);
        diffuseColor.rgb = c; }`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(0.80 + 0.20 * wTone - 40.0 * wH, 0.6, 1.0) - 0.42 * uWet, 0.55, wPitch);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); det *= float(gl_FrontFacing) * 2.0 - 1.0;
          vec3 gr = sign(det) * (dFdx(wH) * r1 + dFdy(wH) * r2); float far_ = smoothstep(0.03, 0.006, length(fwidth(vBoard)) * 0.3); normal = normalize(abs(det) * normal - gr * far_ * 0.8); }`);
  };
  mat.customProgramCacheKey = () => `voyage-timber-${width ? 1 : 0}`;
  return mat;
}

export function shipStuffs(phone: boolean): Record<Stuff, THREE.MeshStandardMaterial> {
  const grain = grainTile(phone ? 128 : 256), wet = (m: THREE.MeshStandardMaterial) => { m.vertexColors = true; m.userData.noWear = true; return m; };
  return {
    plank: timber('Planks', grain, 0.30), beam: timber('Timbers', grain, 0),
    rope: wet(libraryMaterial('rope-hemp', { tile: 0.17, albedo: '#a08558', roughness: [0.85, 0.98], name: 'Rope' })),
    sail: wet(libraryMaterial('linen-cloth', { tile: 1.3, albedo: '#cdbf9f', roughness: [0.88, 0.98], normalScale: 0.6, side: THREE.DoubleSide, name: 'Sailcloth' })),
    sack: wet(libraryMaterial('linen-cloth', { tile: 0.5, albedo: '#a3875c', roughness: [0.9, 1], name: 'Sacking' })),
    plain: wet(new THREE.MeshStandardMaterial({ name: 'Clay, lead, grain and bread', color: 0xffffff, roughness: 0.82 })),
  };
}

const TONE = new THREE.Color();
/** Things of one moment, gathered by stuff and joined into one mesh for each. */
export class Bag {
  private parts = new Map<Stuff, THREE.BufferGeometry[]>();
  /** `tone`: a colour, or one worked out from the place of each corner */
  add(stuff: Stuff, g: THREE.BufferGeometry, tone: THREE.ColorRepresentation | ((x: number, y: number, z: number, i: number) => readonly [number, number, number]) = 0xffffff, shade = 1) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position!.count, col = new Float32Array(n * 3), p = g.attributes.position!;
    if (typeof tone === 'function') for (let i = 0; i < n; i++) col.set(tone(p.getX(i), p.getY(i), p.getZ(i), i), i * 3); else { TONE.set(tone).multiplyScalar(shade); for (let i = 0; i < n; i++) col.set([TONE.r, TONE.g, TONE.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    const l = this.parts.get(stuff) ?? []; l.push(g); this.parts.set(stuff, l);
  }
  join(name: string, stuffs: Record<Stuff, THREE.Material>): THREE.Group {
    const out = new THREE.Group(); out.name = name;
    for (const [stuff, list] of this.parts) { const m = new THREE.Mesh(mergeGeometries(list)!, stuffs[stuff]); m.name = `${name}: ${stuff}`; m.castShadow = m.receiveShadow = true; m.userData = { dynamic: true, bakeIgnore: true, noLightmap: true }; out.add(m); }
    return out;
  }
}

/** A surface of nu × nv cells; `at` gives a corner, `uv` its place on the boards. `flip` turns it over. */
export function sheet(nu: number, nv: number, at: (u: number, w: number) => V3, uv?: (u: number, w: number) => readonly [number, number], flip = false, normal?: (u: number, w: number) => V3): THREE.BufferGeometry {
  const row = nv + 1, pos = new Float32Array((nu + 1) * row * 3), tex = new Float32Array((nu + 1) * row * 2), nor = normal ? new Float32Array(pos.length) : null, idx: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const k = i * row + j, u = i / nu, w = j / nv; pos.set(at(u, w), k * 3); if (uv) tex.set(uv(u, w), k * 2); if (nor) nor.set(normal!(u, w), k * 3); if (i && j) { const a = k - row - 1, b = k - row, c = k - 1; if (flip) idx.push(a, b, c, b, k, c); else idx.push(a, c, b, b, c, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(tex, 2)); g.setIndex(idx); if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g;
}
/** a squared timber along a way; `up` tells which side of it is its height */
export function beam(way: readonly THREE.Vector3[], wide: number | ((k: number) => number), high: number | ((k: number) => number), up = new THREE.Vector3(0, 1, 0)): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), n = way.length; let run = 0;
  const val = (f: number | ((k: number) => number), k: number) => typeof f === 'number' ? f : f(k), ring: THREE.Vector3[][] = [];
  way.forEach((p, i) => { T.subVectors(way[Math.min(n - 1, i + 1)]!, way[Math.max(0, i - 1)]!).normalize(); S.crossVectors(T, up).normalize(); U.crossVectors(S, T); const w = val(wide, i / (n - 1)) / 2, h = val(high, i / (n - 1)) / 2; ring.push([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => p.clone().addScaledVector(S, a! * w).addScaledVector(U, b! * h))); });
  for (let f = 0; f < 4; f++) { run = 0; const base = pos.length / 3, off = f * 0.9; for (let i = 0; i < n; i++) { if (i) run += way[i]!.distanceTo(way[i - 1]!); const a = ring[i]![f]!, b = ring[i]![(f + 1) % 4]!; pos.push(...a.toArray(), ...b.toArray()); uv.push(run, off, run, off + a.distanceTo(b) / 0.2); if (i) { const k = base + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } } }
  for (const [r, turn] of [[ring[0]!, 1], [ring[n - 1]!, 0]] as const) { const k = pos.length / 3; r.forEach((p, i) => { pos.push(...p.toArray()); uv.push(i % 3 ? 0.1 : 0, i > 1 ? 1 : 0); }); if (turn) idx.push(k, k + 1, k + 2, k, k + 2, k + 3); else idx.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { const long = x1 - x0 >= z1 - z0 && x1 - x0 >= y1 - y0, z = !long && z1 - z0 >= y1 - y0, m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] as const; return long ? beam([v([x0, m[1], m[2]]), v([x1, m[1], m[2]])], z1 - z0, y1 - y0) : z ? beam([v([m[0], m[1], z0]), v([m[0], m[1], z1])], x1 - x0, y1 - y0) : beam([v([m[0], y0, m[2]]), v([m[0], y1, m[2]])], z1 - z0, x1 - x0, new THREE.Vector3(1, 0, 0)); };
/** a round timber or a rope along a way */
export function round(way: readonly THREE.Vector3[], r: number | ((k: number) => number), sides = 6, ends = false): THREE.BufferGeometry {
  const n = way.length, pos: number[] = [], uv: number[] = [], idx: number[] = [], T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(); let run = 0; const ref = Math.abs(way[n - 1]!.y - way[0]!.y) > 0.85 * way[n - 1]!.distanceTo(way[0]!) ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { if (i) run += way[i]!.distanceTo(way[i - 1]!); T.subVectors(way[Math.min(n - 1, i + 1)]!, way[Math.max(0, i - 1)]!).normalize(); A.crossVectors(T, ref).normalize(); B.crossVectors(A, T); const q = typeof r === 'number' ? r : r(i / (n - 1)); for (let j = 0; j <= sides; j++) { const a = j / sides * 2 * Math.PI, c = Math.cos(a) * q, s = Math.sin(a) * q, p = way[i]!; pos.push(p.x + A.x * c + B.x * s, p.y + A.y * c + B.y * s, p.z + A.z * c + B.z * s); uv.push(run, j / sides * 2 * Math.PI * q / 0.2); if (i && j) { const k = i * (sides + 1) + j; idx.push(k - sides - 2, k - 1, k - sides - 1, k - sides - 1, k - 1, k); } } }
  if (ends) for (const [i, turn] of [[0, 1], [n - 1, 0]] as const) { const c = pos.length / 3, p = way[i]!, b = i * (sides + 1); pos.push(p.x, p.y, p.z); uv.push(0, 0); for (let j = 0; j < sides; j++) idx.push(c, turn ? b + j + 1 : b + j, turn ? b + j : b + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** a rope that hangs between two places */
export const hang = (a: V3, b: V3, drop: number, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, p = v(a).lerp(v(b), k); p.y -= drop * 4 * k * (1 - k); return p; });
export const curve = (pts: readonly V3[], n: number) => new THREE.CatmullRomCurve3(pts.map(v), false, 'centripetal').getPoints(n);
/** a turned thing: jars, blocks, loaves */
export const turned = (profile: readonly (readonly [number, number])[], seg: number) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const put = (g: THREE.BufferGeometry, at: V3, turn: V3 = [0, 0, 0], size: number | V3 = 1) => g.applyMatrix4(new THREE.Matrix4().compose(v(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')), typeof size === 'number' ? new THREE.Vector3(size, size, size) : v(size)));
/** a sack of grain, slumped and tied at the neck */
export function sack(long: number, seed: number, phone: boolean): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.5, phone ? 8 : 12, phone ? 6 : 9), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2; const e = 0.62, f = (q: number) => Math.sign(q) * Math.abs(q) ** e; x = f(x); z = f(z); y = Math.sign(y) * Math.abs(y) ** 0.72; const lump = 1 + 0.10 * Math.sin(x * 4 + seed) * Math.cos(z * 5 + seed * 2), neck = x > 0.8 ? 0.55 : 1; p.setXYZ(i, x * long / 2, Math.max(-0.62, y * lump * neck) * 0.19, z * lump * neck * 0.27); }
  g.computeVertexNormals(); return g;
}
export const jar = (phone: boolean) => turned([[0, 0], [0.05, 0.02], [0.09, 0.10], [0.15, 0.24], [0.19, 0.42], [0.185, 0.58], [0.12, 0.70], [0.055, 0.76], [0.05, 0.86], [0.075, 0.90], [0.06, 0.91], [0.045, 0.88]], phone ? 9 : 14);
