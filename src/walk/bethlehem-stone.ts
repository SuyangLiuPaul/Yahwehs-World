// The stone of the ridge: pale Judean limestone, honey where the sun has had it, grey where rain runs. The fieldstone is worked out once, when the page opens,
// as one tile of colour and one of relief: uneven courses laid dry, with chips pushed into the joints.
import * as THREE from 'three';
import { libraryMaterial } from './library/materials.ts';
import { N, rnd } from './voyage-plan.ts';

export const TILE = 2.6;
const ss = THREE.MathUtils.smoothstep;
const ready = (t: THREE.DataTexture, srgb = false) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
function relief(H: Float32Array, size: number, metres: number) {
  const d = new Uint8Array(size * size * 4), k = size / metres / 2, v = new THREE.Vector3(), at = (i: number, j: number) => H[((j + size) % size) * size + (i + size) % size]!;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { v.set((at(x - 1, y) - at(x + 1, y)) * k, (at(x, y - 1) - at(x, y + 1)) * k, 1).normalize(); d.set([127.5 + 127.5 * v.x, 127.5 + 127.5 * v.y, 127.5 + 127.5 * v.z, 255], (y * size + x) * 4); }
  return ready(new THREE.DataTexture(d, size, size));
}
/** smooth noise that closes on itself */
function wrapped(size: number, f: number, seed: number) {
  const g = (i: number, j: number) => rnd(((i % f) + f) % f + 613 * (((j % f) + f) % f), seed);
  return (x: number, y: number) => { const u = x / size * f, w = y / size * f, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return (g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q; };
}
function fieldstone(size: number) {
  // courses of uneven height; each stone is a worn block in its course, not a pebble in mortar
  const rows = [0.105, 0.085, 0.125, 0.075, 0.115, 0.09, 0.13, 0.08, 0.10, 0.095], R: { y0: number; y1: number; cuts: number[]; off: number }[] = []; let y0 = 0;
  rows.forEach((h, r) => { const n = 5 + Math.floor(3.2 * rnd(r, 3)), w = Array.from({ length: n }, (_, j) => 0.65 + 0.9 * rnd(r * 19 + j, 5)), sum = w.reduce((a, b) => a + b, 0); let x = 0; const cuts = w.map((q) => { const a = x; x += q / sum; return a; }); R.push({ y0, y1: y0 + h, cuts: [...cuts, 1], off: rnd(r, 4) }); y0 += h; });
  const a = wrapped(size, 6, 21), b = wrapped(size, 21, 22), c = wrapped(size, 67, 23), e = wrapped(size, Math.floor(size / 3), 24), H = new Float32Array(size * size), d = new Uint8Array(size * size * 4), one = (q: number) => q - Math.floor(q);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const A = a(x, y), B = b(x, y), C = c(x, y), D = e(x, y), w = one(y / size + 0.016 * (b(y, x) - 0.5) + 0.007 * (c(y, x) - 0.5)), r = Math.max(0, R.findIndex((q) => w < q.y1)), row = R[r]!, u = one(x / size + row.off + 0.014 * (B - 0.5) + 0.006 * (C - 0.5));
    let j = 0; while (j < row.cuts.length - 2 && u >= row.cuts[j + 1]!) j++; const id = r * 31 + j, x0 = row.cuts[j]!, x1 = row.cuts[j + 1]!, dx = Math.min(u - x0, x1 - u) * TILE, dy = Math.min(w - row.y0, row.y1 - w) * TILE, round = 0.045 + 0.03 * rnd(id, 7);
    // distance to the joint, with worn corners
    const gap = dx < round && dy < round ? round - Math.hypot(round - dx, round - dy) : Math.min(dx, dy), joint = 0.005 + 0.010 * A, body = ss(gap, joint * 0.4, joint + 0.016), crown = ss(gap, 0, 0.07), t = rnd(id, 8), pit = ss(D, 0.78, 0.96) * (0.3 + 0.7 * C), chip = (1 - body) * ss(c(x + 31, y + 17), 0.42, 0.62) * 0.75;
    const n = y * size + x; H[n] = 0.026 * body + 0.012 * crown + 0.014 * body * (t - 0.5) + 0.014 * chip + body * (0.010 * (B - 0.5) + 0.0045 * (C - 0.5)) - 0.0026 * pit;
    const honey = ss(0.55 * A + 0.45 * rnd(id, 9), 0.34, 0.80), skin = [204 + 12 * honey, 194 - 2 * honey, 174 - 24 * honey], low = [120, 101, 76], m = Math.max(body, chip), shade = (0.80 + 0.26 * t) * (0.88 + 0.16 * B + 0.12 * C) * (1 - 0.22 * pit), dark = 0.46 + 0.54 * Math.max(body * (0.72 + 0.28 * crown), 0.7 * chip);
    for (let i = 0; i < 3; i++) d[n * 4 + i] = Math.min(255, (skin[i]! * m * shade + low[i]! * (1 - m) * 0.9) * dark); d[n * 4 + 3] = 255 * body;
  }
  return { map: ready(new THREE.DataTexture(d, size, size), true), normalMap: relief(H, size, TILE) };
}
function worked(size: number) {
  const a = wrapped(size, 5, 31), b = wrapped(size, 19, 32), c = wrapped(size, 43, 33), e = wrapped(size, Math.floor(size / 3), 34), H = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const n = y * size + x, A = a(x, y), B = b(x, y), C = c(x, y), pit = ss(e(x, y), 0.76, 0.95); H[n] = 0.0042 * B + 0.0032 * C - 0.0018 * pit; const t = (0.80 + 0.14 * A + 0.14 * C + 0.06 * B) * (1 - 0.22 * pit) * 214; d.set([Math.min(255, t * 1.03), Math.min(255, t * 0.975), Math.min(255, t * 0.86), 255], n * 4); }
  return { map: ready(new THREE.DataTexture(d, size, size), true), normalMap: relief(H, size, 0.8) };
}
export const NOISE = /* glsl */`float rh(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); } float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1,0)), f.x), mix(rh(i + vec2(0,1)), rh(i + 1.0), f.x), f.y); }`;
/** what weather leaves on stone: grey runs down the face, lichen in spots, dust on what faces up */
function weather(m: THREE.MeshStandardMaterial, key: string) {
  m.vertexColors = true; m.userData.noWear = true;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock, vRockN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = position; vRockN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRock, vRockN; ${NOISE}`).replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { vec2 q = vec2(vRock.x + vRock.z, vRock.y); float big = rn(q * 0.5 + 3.0), mid = rn(q * 2.3 + 11.0), up = smoothstep(0.5, 0.9, vRockN.y), run = rn(vec2(q.x * 1.7, q.y * 0.22) + 5.0);
        diffuseColor.rgb *= 0.84 + 0.30 * big; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.68, 0.72), 0.55 * smoothstep(0.50, 0.86, run) * (1.0 - up));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.30, 0.19) * (0.75 + 0.5 * mid), 0.38 * up * (0.4 + 0.6 * mid));
        float spots = smoothstep(0.60, 0.76, rn(q * 9.0 + 5.0) * 0.55 + 0.5 * mid) * smoothstep(0.40, 0.75, big); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.19, 0.155), 0.34 * spots); }`);
  }; m.customProgramCacheKey = () => `bethlehem-${key}`; return m;
}
export function stoneStuffs(phone: boolean) {
  const rubble = weather(new THREE.MeshStandardMaterial({ name: 'Limestone fieldstone', ...fieldstone(phone ? 384 : 640), roughness: 0.94, normalScale: new THREE.Vector2(1.1, 1.1) }), 'rubble');
  const dressed = weather(new THREE.MeshStandardMaterial({ name: 'Worked limestone', ...worked(phone ? 192 : 256), roughness: 0.88 }), 'dressed');
  const mud = libraryMaterial('mudbrick-straw', { tile: 1.15, albedo: '#b3936a', roughness: [0.9, 1], normalScale: 0.9, name: 'Mud and straw' }); mud.vertexColors = true; mud.userData.noWear = true;
  return { rubble, dressed, mud };
}
/** A box whose picture runs in metres, so that courses lie level and go on from wall to wall */
export function stoneBox(x: number, y: number, z: number, w: number, h: number, d: number, k = TILE, shift = 0, tilt = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d); if (tilt) g.rotateY(tilt).rotateZ(tilt * 0.6); g.translate(x, y + h / 2, z); const p = g.attributes.position!, n = g.attributes.normal!, uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, (ny > 0.7 || nx < 0.7 ? p.getX(i) : p.getZ(i)) / k + shift, (ny > 0.7 ? p.getZ(i) : p.getY(i)) / k + shift * 0.618); }
  return g;
}
export function mudSheet(x0: number, x1: number, z0: number, z1: number, y: number, cell = 0.5, rough = 0.018): THREE.BufferGeometry {
  const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), edge = Math.min(x - x0, x1 - x, z - z0, z1 - z); p.setY(i, y + (edge < 0.01 ? 0 : rough * (0.4 + N(x * 1.3, z * 1.3, 41)))); } g.computeVertexNormals(); return g;
}
export const mudTone = (k = 1) => (x: number, _y: number, z: number) => { const a = 0.5 + 0.5 * N(x * 0.55, z * 0.55, 43), b = 0.5 + 0.5 * N(x * 2.1, z * 2.1, 44), q = k * (0.74 + 0.34 * a + 0.16 * b); return [q, q * (0.97 + 0.03 * a), q * (0.92 + 0.06 * a)] as const; };
