// Builders shared by the village and by the house of stop 8: walls and corner stones, doors, jars, roofs of poles, brushwood and mud.
import * as THREE from 'three';
import { Bag, box, curve, jar, put, round, sheet, v, type shipStuffs } from './voyage-kit.ts';
import { N, rnd } from './voyage-plan.ts';
import { mudSheet, mudTone, stoneBox, type stoneStuffs } from './bethlehem-stone.ts';
import { solid } from './bethlehem-plan.ts';

export function masonry(phone: boolean) {
  const solids: THREE.Box3[] = [], bag = new Bag(), walls = new Bag(), cut = new Bag(), earth = new Bag(); let serial = 0;
  const hard = (x: number, y: number, z: number, w: number, h: number, d: number) => { solids.push(solid(x, y, z, w, h, d)); };
  const block = (x: number, y: number, z: number, w: number, h: number, d: number, c: THREE.ColorRepresentation = '#ffffff', shift = 0) => { walls.add('plain', stoneBox(x, y, z, w, h, d, undefined, shift), c); hard(x, y, z, w, h, d); };
  const hewn = (x: number, y: number, z: number, w: number, h: number, d: number, c: THREE.ColorRepresentation = '#efe6d2', tilt = 0) => cut.add('plain', stoneBox(x, y, z, w, h, d, 0.8, rnd(++serial, 61), tilt), c, 0.80 + 0.30 * rnd(serial, 62));
  const wood = (x: number, y: number, z: number, w: number, h: number, d: number, color = '#845f3a') => bag.add('beam', box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2), color);
  const clay = ['#b0683f', '#c08253', '#a5603a', '#b88a62'];
  function pot(x: number, y: number, z: number, size: number, i: number) {
    const fat = 1 + 0.3 * rnd(i, 23), tone = clay[i % 4]!, c = new THREE.Color();
    bag.add('plain', put(jar(phone), [x, y, z], [0, 0, 0], [size * fat, size, size * fat]), (_a, h) => { c.set(tone).multiplyScalar(0.80 + 0.16 * Math.sin((h - y) * 46 + i) + 0.22 * Math.min(1, (h - y) / size * 1.4)); return [c.r, c.g, c.b]; });
    for (const s of [-1, 1]) bag.add('plain', put(round(curve([[0.05, 0.82, 0], [0.15, 0.80, 0], [0.175, 0.70, 0], [0.14, 0.62, 0]], 6), 0.014, 5), [x, y, z], [0, i * 1.3 + (s > 0 ? 0 : Math.PI), 0], [size * fat, size, size * fat]), tone);
    bag.add('plain', new THREE.CylinderGeometry(0.044 * size, 0.044 * size, 0.01, 8).translate(x, y + 0.87 * size, z), '#2a1b13'); hard(x, y, z, 0.38 * size, 0.9 * size, 0.38 * size);
  }
  /** corner stones, long and short by turns; sx and sz point out of the corner */
  const corner = (x: number, z: number, sx: number, sz: number, h: number, base = 0) => { for (let y = base, i = 0; y < h - 0.06; i++) { const t = Math.min(h - y, 0.26 + 0.12 * rnd(++serial, 70)), long = i % 2, a = long ? 0.56 : 0.30, b = long ? 0.30 : 0.56; hewn(x - sx * (a / 2 - 0.022), y + 0.006, z - sz * (b / 2 - 0.022), a, t - 0.012, b, '#efe6d2', 0.012 * (rnd(serial, 71) - 0.5)); y += t; } };
  function coping(x0: number, x1: number, z0: number, z1: number, y: number) {
    const along = x1 - x0 > z1 - z0, L = along ? x1 - x0 : z1 - z0, half = (along ? z1 - z0 : x1 - x0) / 2 + 0.035, mid = along ? (z0 + z1) / 2 : (x0 + x1) / 2, n = Math.max(2, Math.round(L / (phone ? 0.9 : 0.4)));
    earth.add('plain', sheet(n, 4, (u, t) => { const q = [-1, -1, 0, 1, 1][Math.round(t * 4)]!, up = [-0.07, 0.012, 0.055, 0.012, -0.07][Math.round(t * 4)]!, a = (along ? x0 : z0) + u * L, k = N(a * 1.7, mid * 3.1, 45), c = mid + q * (half + 0.018 * k), h = y + up + 0.03 * k; return along ? [a, h, c] : [c, h, a]; }, undefined, along), mudTone(0.94));
  }
  /** poles and brushwood that stand out under a roof; f is the way out, along z */
  function eaves(x0: number, x1: number, z: number, y: number, out: number) {
    const w = x1 - x0; for (let i = 0, n = Math.round(w / 0.62); i <= n; i++) { serial++; const u = x0 + 0.2 + (w - 0.4) * i / n + 0.06 * (rnd(serial, 63) - 0.5), l = 0.20 + 0.16 * rnd(serial, 64); bag.add('beam', round([v([u, y - 0.10, z - out * 0.1]), v([u + 0.02, y - 0.105, z + out * l])], 0.055 + 0.022 * rnd(serial, 65), 7, true), '#6e4e2f'); }
    for (let i = 0, n = Math.round(w * (phone ? 5 : 13)); i < n; i++) { const u = x0 + (i + rnd(i, 66)) * w / n; bag.add('plain', round([v([u, y - 0.022 + 0.02 * rnd(i, 67), z - out * 0.05]), v([u + 0.02 * (rnd(i, 68) - 0.5), y - 0.03 + 0.02 * rnd(i, 67), z + out * (0.05 + 0.10 * rnd(i, 69))])], 0.0105, 3), i % 3 ? '#8c7c4e' : '#6d6238'); }
  }
  /** a small high window in a wall that faces along z (out = ±1) or along x */
  function slot(x: number, y: number, z: number, out: number, axis: 'x' | 'z' = 'z', w = 0.42, h = 0.44) {
    const s = (a: number, b: number, c: number, e: number, t: number, d: number) => axis === 'z' ? hewn(x + a, b, z + out * c, e, t, d) : hewn(x + out * c, b, z + a, d, t, e);
    s(0, y - 0.13, 0.03, w + 0.34, 0.13, 0.13); s(0, y + h, 0.035, w + 0.42, 0.17, 0.15); for (const q of [-1, 1]) s(q * (w / 2 + 0.075), y, 0.028, 0.15, h, 0.12);
    const g = axis === 'z' ? box(x - w / 2, x + w / 2, y, y + h, z + out * 0.001 - 0.004, z + out * 0.001 + 0.004) : box(x + out * 0.001 - 0.004, x + out * 0.001 + 0.004, y, y + h, z - w / 2, z + w / 2); bag.add('plain', g, '#1b140d');
    for (const q of [-0.33, 0, 0.33]) bag.add('beam', round([v(axis === 'z' ? [x + q * w, y - 0.01, z + out * 0.045] : [x + out * 0.045, y - 0.01, z + q * w]), v(axis === 'z' ? [x + q * w, y + h, z + out * 0.045] : [x + out * 0.045, y + h, z + q * w])], 0.016, 5), '#6d4e2e');
  }
  /** a plank door shut in its frame of worked stone */
  function door(x: number, z: number, f: number, h = 1.95) {
    wood(x, 0, z - f * 0.03, 1.06, h, 0.08, '#20160e'); for (let i = 0; i < 6; i++) wood(x - 0.44 + i * 0.176, 0.03, z + f * 0.026, 0.166, h - 0.08, 0.04, ['#73552f', '#806038', '#6a4d2b'][i % 3]); for (const y of [0.36, 1.55]) wood(x, y, z + f * 0.055, 1, 0.10, 0.035, '#5f4427');
    for (const s of [-1, 1]) for (let y = 0, i = 0; y < h; i++) { const t = Math.min(h - y, 0.36 + 0.2 * rnd(++serial, 80)); hewn(x + s * (0.68 + 0.03 * (i % 2)), y + 0.005, z + f * 0.02, 0.28 + 0.06 * (i % 2), t - 0.01, 0.16); y += t; }
    hewn(x, h, z + f * 0.01, 1.96, 0.30, 0.20); hewn(x, -0.05, z + f * 0.14, 1.3, 0.13, 0.40);
  }
  /** a house one sees from outside: fieldstone walls, a flat roof of poles, brushwood and mud with a low rim, and the things of every day on it */
  function home(x: number, z: number, w: number, d: number, h: number, f: 1 | -1, o: { upper?: boolean; base?: number; rich?: boolean } = {}) {
    const base = o.base ?? 0, front = z + f * d / 2, back = z - f * d / 2, l = x - w / 2, r = x + w / 2, top = h - 0.27, me = Math.abs(Math.round(x * 3 + z * 7)), shift = rnd(me, 72), dx = x + (me % 2 ? -1.2 : 1.1);
    const color = new THREE.Color('#ffffff').multiplyScalar(0.86 + 0.24 * rnd(me, 73)).multiply(new THREE.Color().setRGB(1, 0.975 + 0.02 * rnd(me, 74), 0.92 + 0.08 * rnd(me, 75)));
    block(x, base - 0.5, z, w, top - base + 0.5, d, color, shift); hard(x, top, z, w + 0.2, 0.27, d + 0.2);
    const z0 = z - d / 2, z1 = z + d / 2; for (const [a, b, c, e] of [[l - 0.1, r + 0.1, z0 - 0.1, z0], [l - 0.1, r + 0.1, z1, z1 + 0.1], [l - 0.1, l, z0, z1], [r, r + 0.1, z0, z1]] as const) earth.add('plain', stoneBox((a + b) / 2, top, (c + e) / 2, b - a, 0.27, e - c), mudTone(0.92));
    earth.add('plain', mudSheet(l + 0.14, r - 0.14, z0 + 0.14, z1 - 0.14, h, phone ? 1.2 : 0.7), mudTone()); eaves(l, r, z1 + 0.1, top, 1); eaves(l, r, z0 - 0.1, top, -1);
    for (const [cx, cz, sx, sz] of [[l, z0, -1, -1], [r, z0, 1, -1], [l, z1, -1, 1], [r, z1, 1, 1]] as const) corner(cx, cz, sx, sz, top - 0.16, base);
    if (base === 0) door(dx, front, f); if (w > 5.5) slot(x + (me % 2 ? 1 : -1) * w * 0.27, base + 1.5, front, f); for (const u of [x - w * 0.22, x + w * 0.24]) slot(u, base + 1.55, back, -f); slot(r, base + 1.6, z + d * 0.1, 1, 'x'); slot(l, base + 1.6, z - d * 0.12, -1, 'x');
    const rim = (a: number, c: number, e: number, q: number) => { walls.add('plain', stoneBox(a, h, c, e, 0.38, q, undefined, shift), color); hard(a, h, c, e, 0.45, q); coping(a - e / 2, a + e / 2, c - q / 2, c + q / 2, h + 0.38); };
    for (const u of [l + 0.09, r - 0.09]) rim(u, z, 0.18, d); for (const q of [z0 + 0.09, z1 - 0.09]) rim(x, q, w - 0.36, 0.18);
    if (o.upper) { // a small room on the roof
      const uw = w * 0.46, ud = d * 0.52, ux = l + uw / 2 + 0.25, uz = back + f * (ud / 2 + 0.25), uh = h + 2.2; block(ux, h, uz, uw, 2.0, ud, color, shift + 0.4); earth.add('plain', stoneBox(ux, uh - 0.2, uz, uw + 0.2, 0.22, ud + 0.2), mudTone(0.92)); earth.add('plain', mudSheet(ux - uw / 2, ux + uw / 2, uz - ud / 2, uz + ud / 2, uh + 0.03, 0.9), mudTone()); eaves(ux - uw / 2, ux + uw / 2, uz + ud / 2 + 0.1, uh - 0.2, 1); slot(ux, h + 0.9, uz + f * ud / 2, f); slot(ux + uw / 2, h + 0.9, uz, 1, 'x'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) corner(ux + sx * uw / 2, uz + sz * ud / 2, sx, sz, uh - 0.25, h); }
    const kind = me % 4, mx = x + w * 0.16, mz = z + f * 0.5;
    if (kind !== 2) { bag.add('sail', sheet(4, 3, (u, t) => [mx + (u - 0.5) * 2.3, h + 0.035 + 0.012 * Math.sin(u * 9 + t * 5), mz + (t - 0.5) * 1.5], undefined, true), '#b2935f'); const fruit = kind === 0 ? '#6a3b22' : kind === 1 ? '#8f7d4a' : '#c0a260'; for (let i = 0; i < (phone ? 22 : 64); i++) bag.add('plain', put(new THREE.IcosahedronGeometry(0.034, 0), [mx + 2 * (rnd(i + me, 81) - 0.5), h + 0.07, mz + 1.2 * (rnd(i + me, 82) - 0.5)], [i, i, 0], [1, 0.6, 1.2]), fruit, 0.7 + 0.6 * rnd(i, 83)); }
    else { const bx = mx, bz = mz; for (const a of [-1, 1]) for (const b of [-1, 1]) bag.add('beam', round([v([bx + a * 1.1, h, bz + b * 0.8]), v([bx + a * 1.06, h + 1.9, bz + b * 0.77])], 0.04, 6, true), '#7d5c38'); for (let i = 0; i < (phone ? 34 : 90); i++) { const q = rnd(i + me, 84) * 2.7 - 1.35, e = rnd(i + me, 85) * 0.6; bag.add('plain', round([v([bx + q, h + 1.9 + 0.05 * rnd(i, 86), bz - 1 - e * 0.3]), v([bx + q + 0.2 * (rnd(i, 87) - 0.5), h + 1.96 + 0.07 * rnd(i, 88), bz + 0.9 + e * 0.4])], 0.016, 3), i % 4 ? '#8c8450' : '#6f6a3c'); } }
    for (let j = 0; j < 2 + me % 2; j++) pot(r - 0.55 - 0.05 * (j % 2), h, front - f * (0.6 + j * 0.5), 0.42 + rnd(j + me, 89) * 0.3, j + me);
  }
  return { solids, bag, walls, cut, earth, hard, block, hewn, wood, pot, corner, coping, eaves, slot, door, home, next: () => ++serial };
}
export type Masonry = ReturnType<typeof masonry>;
/** everything of one place joined into few meshes */
export function joined(m: Masonry, name: string, stuffs: ReturnType<typeof shipStuffs>, stone: ReturnType<typeof stoneStuffs>): THREE.Group {
  const g = new THREE.Group(); g.name = name; const only = (x: THREE.Material) => ({ plank: x, beam: x, rope: x, sail: x, sack: x, plain: x });
  g.add(m.bag.join(`${name}: timber and clay`, stuffs), m.walls.join(`${name}: fieldstone`, only(stone.rubble)), m.cut.join(`${name}: worked stone`, only(stone.dressed)), m.earth.join(`${name}: mud`, only(stone.mud)));
  g.traverse((o) => { o.userData = { ...o.userData, noLightmap: true }; }); return g;
}
