// The stone of the place and the mud of its roofs. The fieldstone is worked out once, when the page opens, as one tile of colour and one of relief:
// rough courses of lake basalt with thin joints, chinked with splinters. Excavated houses at Capernaum are of such undressed basalt without mortar.
import * as THREE from 'three';
import { libraryMaterial } from './library/materials.ts';
import { N, rnd } from './voyage-plan.ts';

/** metres that one tile of the fieldstone covers */
export const WALL = 2.4;
const ss = THREE.MathUtils.smoothstep;

/** height (metres) to a normal picture, wrapped at the edges */
function relief(H: Float32Array, size: number, metres: number): THREE.DataTexture {
  const d = new Uint8Array(size * size * 4), k = size / metres / 2, v = new THREE.Vector3();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (i: number, j: number) => H[((j + size) % size) * size + (i + size) % size]!;
    v.set((at(x - 1, y) - at(x + 1, y)) * k, (at(x, y - 1) - at(x, y + 1)) * k, 1).normalize(); d.set([127.5 + 127.5 * v.x, 127.5 + 127.5 * v.y, 127.5 + 127.5 * v.z, 255], (y * size + x) * 4);
  }
  return finish(new THREE.DataTexture(d, size, size));
}
function finish(t: THREE.DataTexture, srgb = false) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
/** smooth noise that closes on itself */
function wrapped(size: number, fx: number, fy: number, seed: number) {
  const g = (i: number, j: number) => rnd(((i % fx) + fx) % fx + 613 * (((j % fy) + fy) % fy), seed);
  return (x: number, y: number) => { const u = x / size * fx, w = y / size * fy, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return (g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q; };
}

let wall: { map: THREE.DataTexture; normalMap: THREE.DataTexture } | undefined;
function fieldstone(size: number) {
  if (wall) return wall;
  interface S { x: number; y: number; t: number; w: number }
  const ROWS = 9, rows: S[][] = Array.from({ length: ROWS }, (_, r) => { const n = 5 + Math.floor(3.4 * rnd(r, 3)), off = rnd(r, 4); return Array.from({ length: n }, (_, j) => ({ x: (j + 0.5 + off + 0.46 * (rnd(r * 17 + j, 5) - 0.5)) / n % 1, y: (r + 0.5 + 0.34 * (rnd(r * 17 + j, 6) - 0.5)) / ROWS, t: rnd(r * 17 + j, 7), w: 0.0004 * (rnd(r * 17 + j, 8) - 0.5) })); });
  const chips = Array.from({ length: 26 * 26 }, (_, i) => [((i % 26) + 0.15 + 0.7 * rnd(i, 11)) / 26, (Math.floor(i / 26) + 0.15 + 0.7 * rnd(i, 12)) / 26, rnd(i, 13)] as const);
  const a = wrapped(size, 7, 9, 21), b = wrapped(size, 23, 25, 22), c = wrapped(size, 71, 73, 23), e = wrapped(size, size / 3, size / 3, 24), H = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  const wrap = (q: number) => q - Math.round(q);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = y * size + x, A = a(x, y), B = b(x, y), C = c(x, y), D = e(x, y), u = x / size + 0.010 * (B - 0.5) + 0.006 * (C - 0.5), w = y / size + 0.010 * (b(y, x) - 0.5) + 0.005 * (c(y, x) - 0.5);
    let f = 9, g = 9, one: S | undefined, two: S | undefined; const r0 = Math.floor(w * ROWS);
    for (let r = r0 - 1; r <= r0 + 1; r++) for (const s of rows[(r + ROWS) % ROWS]!) { const dx = wrap(u - s.x) * 0.74, dy = wrap(w - s.y), q = dx * dx + dy * dy + s.w; if (q < f) { g = f; two = one; f = q; one = s; } else if (q < g) { g = q; two = s; } }
    const gap = (g - f) / (2 * Math.hypot(wrap(one!.x - two!.x) * 0.74, wrap(one!.y - two!.y))) * WALL;             // metres to the joint
    const joint = 0.006 + 0.014 * A, body = ss(gap, joint * 0.4, joint + 0.028), crown = ss(gap, 0, 0.11);
    // splinters pushed into the wider joints
    let p = 9, q = 9, tone = 0; const ci = Math.floor(u * 26), cj = Math.floor(w * 26); for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const k = chips[((j + 26) % 26) * 26 + (i + 26) % 26]!, m = Math.hypot(wrap(u - k[0]), wrap(w - k[1]) * 1.5); if (m < p) { q = p; p = m; tone = k[2]; } else if (m < q) q = m; }
    const chip = ss((q - p) * WALL, 0.006, 0.02) * (1 - body) * ss(tone, 0.25, 0.4), pit = ss(D, 0.80, 0.97) * (0.4 + 0.6 * C);
    H[n] = 0.030 * body + 0.012 * crown + 0.010 * body * (one!.t - 0.5) + 0.016 * chip + body * (0.010 * (B - 0.5) + 0.0050 * (C - 0.5)) - 0.0022 * pit;
    // dark grey stone with a brown skin here and there; the joint is earth that the wind has laid there, in shadow
    const t = 0.80 + 0.40 * one!.t, rust = ss(0.7 * A + 0.3 * rnd(Math.round(one!.t * 9999), 14), 0.60, 0.95), skin = [80 + 13 * rust, 76 + 4 * rust, 74 - 6 * rust], low = [92, 75, 57];
    const m = Math.max(body, 0.9 * chip), dark = 0.50 + 0.50 * Math.max(body * (0.66 + 0.34 * crown), 0.72 * chip), shade = (chip > body ? 0.75 + 0.5 * tone : t) * (0.86 + 0.20 * B + 0.14 * C) * (1 - 0.30 * pit);
    for (let i = 0; i < 3; i++) d[n * 4 + i] = Math.min(255, (skin[i]! * m * shade + low[i]! * (1 - m) * 0.86) * dark * 1.45); d[n * 4 + 3] = 255 * body;
  }
  return wall = { map: finish(new THREE.DataTexture(d, size, size), true), normalMap: relief(H, size, WALL) };
}
/** Worked basalt: fine bubbles and the marks of the point. One tile is 0.8 m. */
let cut: { map: THREE.DataTexture; normalMap: THREE.DataTexture } | undefined;
function worked(size: number) {
  if (cut) return cut; const a = wrapped(size, 5, 5, 31), b = wrapped(size, 19, 21, 32), c = wrapped(size, 43, 41, 33), e = wrapped(size, size / 3, size / 3, 34), H = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const n = y * size + x, A = a(x, y), B = b(x, y), C = c(x, y), pit = ss(e(x, y), 0.76, 0.95); H[n] = 0.0045 * B + 0.0035 * C - 0.0020 * pit; const t = (0.80 + 0.24 * A + 0.20 * C + 0.10 * B) * (1 - 0.42 * pit) * 222; d.set([Math.min(255, t * 1.02), Math.min(255, t), Math.min(255, t * 0.97), 255], n * 4); }
  return cut = { map: finish(new THREE.DataTexture(d, size, size), true), normalMap: relief(H, size, 0.8) };
}
/** what weather and feet leave on any stone: dust at the foot, sun-bleached skin above, pale growth on what faces up */
function weather(m: THREE.MeshStandardMaterial, key: string, rough: boolean) {
  m.vertexColors = true; m.userData.noWear = true;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock, vRockN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = position; vRockN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock, vRockN; float rh(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); } float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1,0)), f.x), mix(rh(i + vec2(0,1)), rh(i + 1.0), f.x), f.y); }')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { vec2 q = vec2(vRock.x + vRock.z, vRock.y); float big = rn(q * 0.55 + 3.0), mid = rn(q * 2.3 + 11.0), up = smoothstep(0.5, 0.9, vRockN.y);
        diffuseColor.rgb *= 0.80 + 0.42 * big; float dust = smoothstep(0.75, 0.0, vRock.y + 0.5 * (mid - 0.5)) * 0.42 + 0.34 * up * (0.5 + 0.5 * mid);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.225, 0.15) * (0.7 + 0.5 * mid), dust);
        float spots = smoothstep(0.64, 0.78, rn(q * 9.0 + 5.0) * 0.55 + 0.5 * mid) * smoothstep(0.35, 0.7, big)${rough ? ' * texture2D(map, vMapUv).a' : ''}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.285, 0.215), 0.30 * spots * smoothstep(0.3, 1.2, vRock.y)); }`);
  }; m.customProgramCacheKey = () => `capernaum-${key}`; return m;
}
export function stoneStuffs(phone: boolean) {
  const f = fieldstone(phone ? 384 : 512), w = worked(phone ? 192 : 256);
  const rubble = weather(new THREE.MeshStandardMaterial({ name: 'Basalt fieldstone', ...f, roughness: 0.93, normalScale: new THREE.Vector2(1.15, 1.15) }), 'rubble', true);
  const dressed = weather(new THREE.MeshStandardMaterial({ name: 'Worked basalt', ...w, roughness: 0.84 }), 'dressed', false);
  const mud = libraryMaterial('mudbrick-straw', { tile: 1.15, albedo: '#a5835c', roughness: [0.9, 1], normalScale: 0.9, name: 'Mud and straw' }); mud.vertexColors = true; mud.userData.noWear = true;
  return { rubble, dressed, mud };
}
/** A box whose picture runs in metres: each wall by its length and height, so that courses lie level and go on from stone to stone. `k`: tile, `shift`: another part of it */
export function stoneBox(x: number, y: number, z: number, w: number, h: number, d: number, k = WALL, shift = 0, tilt = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d); if (tilt) g.rotateY(tilt).rotateZ(tilt * 0.6); g.translate(x, y + h / 2, z); const p = g.attributes.position!, n = g.attributes.normal!, uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, (ny > 0.7 || nx < 0.7 ? p.getX(i) : p.getZ(i)) / k + shift, (ny > 0.7 ? p.getZ(i) : p.getY(i)) / k + shift * 0.618); }
  return g;
}
/** turned stone: the picture follows the curve in metres */
export function drum(profile: readonly (readonly [number, number])[], seg: number, k = 0.8): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg), uv = g.attributes.uv!; let run = 0; const at = profile.map(([r, y], i) => run += i ? Math.hypot(r - profile[i - 1]![0], y - profile[i - 1]![1]) : 0), big = Math.max(...profile.map(([r]) => r));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(6.283 * big / k), at[i % profile.length]! / k); return g;
}
/** A roof or floor of trodden mud: level to the eye and the foot, but not a board */
export function mudSheet(x0: number, x1: number, z0: number, z1: number, y: number, cell = 0.5, rough = 0.018): THREE.BufferGeometry {
  const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), edge = Math.min(x - x0, x1 - x, z - z0, z1 - z); p.setY(i, y + (edge < 0.01 ? 0 : rough * (0.4 + N(x * 1.3, z * 1.3, 41)))); } g.computeVertexNormals(); return g;
}
/** the tone of mud by place: paler where it is trodden, darker where water stood */
export const mudTone = (k = 1) => (x: number, _y: number, z: number) => { const a = 0.5 + 0.5 * N(x * 0.55, z * 0.55, 43), b = 0.5 + 0.5 * N(x * 2.1, z * 2.1, 44), q = k * (0.74 + 0.34 * a + 0.16 * b); return [q, q * (0.97 + 0.03 * a), q * (0.92 + 0.06 * a)] as const; };
