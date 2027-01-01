// Straight walls for Babylon: boxes whose faces carry metres in their uv, a plan cut out of a solid block, stepped battlements, arches.
import * as THREE from 'three';
import { Faces } from './jericho-kit.ts';
import type { Rect } from './babylon-plan.ts';

export { Faces };
/** one upright face at x or z = `at`, from u0 to u1 along the other axis, turned the way `dir` says */
export function face(f: Faces, dir: 'n' | 's' | 'e' | 'w', at: number, u0: number, u1: number, y0: number, y1: number) {
  if (u1 - u0 < 1e-4 || y1 - y0 < 1e-4) return;
  const uv: [number, number][] = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], back: [number, number][] = [[u1, y0], [u0, y0], [u0, y1], [u1, y1]];
  if (dir === 's') f.quad([u0, y0, at], [u1, y0, at], [u1, y1, at], [u0, y1, at], uv);
  else if (dir === 'n') f.quad([u1, y0, at], [u0, y0, at], [u0, y1, at], [u1, y1, at], back);
  else if (dir === 'e') f.quad([at, y0, u1], [at, y0, u0], [at, y1, u0], [at, y1, u1], back);
  else f.quad([at, y0, u0], [at, y0, u1], [at, y1, u1], [at, y1, u0], uv);
}
export function lid(f: Faces, r: Rect, y: number, up = true) {
  const [x0, x1, z0, z1] = r; if (x1 - x0 < 1e-4 || z1 - z0 < 1e-4) return;
  if (up) f.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]);
  else f.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
}
export function box(f: Faces, r: Rect, y0: number, y1: number, sides = 'nsewt') {
  const [x0, x1, z0, z1] = r;
  if (sides.includes('n')) face(f, 'n', z0, x0, x1, y0, y1); if (sides.includes('s')) face(f, 's', z1, x0, x1, y0, y1);
  if (sides.includes('e')) face(f, 'e', x1, z0, z1, y0, y1); if (sides.includes('w')) face(f, 'w', x0, z0, z1, y0, y1);
  if (sides.includes('t')) lid(f, r, y1); if (sides.includes('b')) lid(f, r, y0, false);
}
export const solid = (r: Rect, y0: number, y1: number) => new THREE.Box3(new THREE.Vector3(r[0], y0, r[2]), new THREE.Vector3(r[1], y1, r[3]));

/** A block with rooms cut out of it. `from` is where the solid begins above a hole (a lintel, a roof); without it the hole is open to the sky. */
export function carve(f: Faces, bounds: Rect, high: number, holes: readonly { r: Rect; from?: number }[], solids: THREE.Box3[]) {
  const cuts = (a: number, b: number, k: 0 | 2) => [...new Set([a, b, ...holes.flatMap((h) => [h.r[k], h.r[k + 1]!])])].filter((v) => v >= a && v <= b).sort((p, q) => p - q);
  const X = cuts(bounds[0], bounds[1], 0), Z = cuts(bounds[2], bounds[3], 2);
  const low = X.slice(1).map((_, i) => Z.slice(1).map((__, j) => { const x = (X[i]! + X[i + 1]!) / 2, z = (Z[j]! + Z[j + 1]!) / 2, h = holes.find(({ r }) => x > r[0] && x < r[1] && z > r[2] && z < r[3]); return h ? h.from ?? Infinity : 0; }));
  const at = (i: number, j: number) => low[i]?.[j] ?? Infinity;
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
    const lo = at(i, j); if (lo === Infinity) continue; const r: Rect = [X[i]!, X[i + 1]!, Z[j]!, Z[j + 1]!];
    const y0 = lo === 0 ? -0.6 : lo, side = (d: 'n' | 's' | 'e' | 'w', n: number, p: number, u0: number, u1: number) => face(f, d, p, u0, u1, y0, Math.min(high, n));
    side('n', at(i, j - 1), r[2], r[0], r[1]); side('s', at(i, j + 1), r[3], r[0], r[1]); side('w', at(i - 1, j), r[0], r[2], r[3]); side('e', at(i + 1, j), r[1], r[2], r[3]);
    lid(f, r, high); if (lo > 0) lid(f, r, lo, false); else solids.push(solid(r, -1, high));
  }
}

/** A wall face across x with a round-headed opening in the middle of it, seen from the north or the south; and the vault behind it. */
export function archFace(f: Faces, dir: 'n' | 's', z: number, half: number, y1: number, open: number, top: number, seg = 14) {
  const spring = top - open; face(f, dir, z, -half, -open, -0.6, y1); face(f, dir, z, open, half, -0.6, y1);
  for (let i = 0; i < seg; i++) {
    const a = Math.PI * (1 - i / seg), b = Math.PI * (1 - (i + 1) / seg), xa = Math.cos(a) * open, ya = spring + Math.sin(a) * open, xb = Math.cos(b) * open, yb = spring + Math.sin(b) * open;
    if (dir === 's') f.quad([xa, ya, z], [xb, yb, z], [xb, y1, z], [xa, y1, z], [[xa, ya], [xb, yb], [xb, y1], [xa, y1]]);
    else f.quad([xb, yb, z], [xa, ya, z], [xa, y1, z], [xb, y1, z], [[xb, yb], [xa, ya], [xa, y1], [xb, y1]]);
  }
}
export function vault(f: Faces, z0: number, z1: number, open: number, top: number, seg = 14) {
  const spring = top - open; face(f, 'e', -open, z0, z1, -0.6, spring); face(f, 'w', open, z0, z1, -0.6, spring); let run = 0;
  for (let i = 0; i < seg; i++) {
    const a = Math.PI * (1 - i / seg), b = Math.PI * (1 - (i + 1) / seg), xa = Math.cos(a) * open, ya = spring + Math.sin(a) * open, xb = Math.cos(b) * open, yb = spring + Math.sin(b) * open, l = Math.hypot(xb - xa, yb - ya);
    f.quad([xa, ya, z1], [xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [[z1, spring + run], [z0, spring + run], [z0, spring + run + l], [z1, spring + run + l]]); run += l;
  }
}

/** Battlements in three steps, along straight lines at the edge of a roof: [x0, z0, x1, z1, y]. */
export function battlements(name: string, lines: readonly (readonly [number, number, number, number, number])[], mat: THREE.Material, o: { w?: number; h?: number; d?: number; gap?: number } = {}): THREE.Group {
  const w = o.w ?? 1.5, h = o.h ?? 1.25, d = o.d ?? 0.5, gap = o.gap ?? 0.55, f = new Faces();
  for (let i = 0; i < 3; i++) box(f, [-w / 2 + i * w / 6, w / 2 - i * w / 6, -d / 2, d / 2], i * h / 3, (i + 1) * h / 3);
  const form = f.build(mat, name).geometry, by = new Map<string, THREE.Matrix4[]>(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  for (const [x0, z0, x1, z1, y] of lines) {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor((l + gap) / (w + gap))), step = l / n; Q.setFromAxisAngle(Y, Math.atan2(-(z1 - z0), x1 - x0));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) * step / l, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, k = `${Math.floor(x / 80)}:${Math.floor(z / 80)}`, q = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q, one), a = by.get(k); if (a) a.push(q); else by.set(k, [q]); }
  }
  const g = new THREE.Group(); g.name = name;
  for (const list of by.values()) { const m = new THREE.InstancedMesh(form, mat, list.length); m.name = name; list.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = true; m.userData.noLightmap = m.userData.noWear = true; m.computeBoundingSphere(); g.add(m); }
  return g;
}

/** Bands of ornament, a finger proud of the wall: a repeating picture as high as the band. */
export class Bands {
  private f = new Faces();
  run(dir: 'n' | 's' | 'e' | 'w', at: number, u0: number, u1: number, y0: number, h: number) {
    const s = dir === 's' || dir === 'e' ? 0.02 : -0.02, n = Math.max(1, Math.round((u1 - u0) / h)), y1 = y0 + h, p = at + s, uv: [number, number][] = [[0, 0], [n, 0], [n, 1], [0, 1]];
    if (dir === 's') this.f.quad([u0, y0, p], [u1, y0, p], [u1, y1, p], [u0, y1, p], uv); else if (dir === 'n') this.f.quad([u1, y0, p], [u0, y0, p], [u0, y1, p], [u1, y1, p], uv);
    else if (dir === 'e') this.f.quad([p, y0, u1], [p, y0, u0], [p, y1, u0], [p, y1, u1], uv); else this.f.quad([p, y0, u0], [p, y0, u1], [p, y1, u1], [p, y1, u0], uv);
  }
  build(mat: THREE.Material, name: string) { const m = this.f.build(mat, name); m.castShadow = false; m.userData.noCast = m.userData.noLightmap = true; return m; }
}
