// The wall, the two courts and what stands in them (Ezekiel 40-46): the lower pavement with its thirty chambers, the four corner kitchens, the tables at the
// north gate, the rooms of the priests, the altar. Cubits, plan axes: +x east, +z north.
import * as THREE from 'three';
import { at, boxes, many, type Part, type Works } from './herod-kit.ts';
import { flight, merlons } from './herod-mount.ts';
import { rand } from './jerusalem-terrain.ts';
import { HALF, LEVEL, STREAM_Z, WEST } from './ezekiel-plan.ts';
import { gatehouse, innerLay, type Decor, type Side } from './ezekiel-gates.ts';
import type { EzekielMaterials } from './ezekiel-surfaces.ts';

const I = LEVEL.inner, SIDES: Side[] = ['east', 'north', 'south'];
export interface Courts { chambers: number; kitchens: number; tables: number; stoneTables: number; pots: THREE.Vector3[]; altarFire: THREE.Vector3; altarSteps: number }

/** A gap for the water in anything that runs north and south across its line. */
const GAP: [number, number] = [STREAM_Z - 1.6, STREAM_Z + 1.6];

export function buildCourts(w: Works, root: THREE.Group, M: EzekielMaterials, light: boolean, d: Decor): Courts {
  for (const s of SIDES) { gatehouse(w, M, s, false, d, { leaves: s !== 'east' }); gatehouse(w, M, s, true, d); }

  // ── the wall round it all: one reed thick and one reed high, measured where the man stood, outside (40:5; 42:20) ──
  const wall = w.part('The wall, one reed by one reed'), out = LEVEL.outside, top = out + 6;
  const run = (axis: 'x' | 'z', a: number, b: number, face: number) => {
    const inner = face - Math.sign(face) * 6, lo = Math.min(face, inner), hi = Math.max(face, inner);
    if (axis === 'x') { wall.wall(M.wall, a, out - 6, lo, b, top, hi); wall.draw(M.dressed, a, top, lo - 0.25, b, top + 0.5, hi + 0.25); }
    else { wall.wall(M.wall, lo, out - 6, a, hi, top, b); wall.draw(M.dressed, lo - 0.25, top, a, hi + 0.25, top + 0.5, b); }
  };
  for (const s of [-1, 1]) { run('x', -HALF, -12.5, s * HALF); run('x', 12.5, HALF, s * HALF); }
  run('z', 12.5, HALF - 6, HALF); run('z', GAP[1], -12.5, HALF); run('z', -HALF + 6, GAP[0], HALF); run('z', -HALF + 6, HALF - 6, -HALF);
  wall.draw(M.wall, HALF - 6, 0.4, GAP[0], HALF, top, GAP[1]);          // over the water
  wall.solidOnly(HALF - 6, -1, GAP[0], HALF, top, GAP[1]);

  // ── the outer court ──
  const court = w.part('The outer court'), K = 50, B = LEVEL.outer - 0.02;
  w.stand(-HALF + 6, LEVEL.outside, -HALF + 6, HALF - 6, LEVEL.outer, HALF - 6);
  // the ground of the court, open where the inner court and the water are
  const ground = (x0: number, z0: number, x1: number, z1: number, m: THREE.Material = M.court, y = B) => court.draw(m, x0, y - 5, z0, x1, y, z1);
  ground(-HALF + 6, K, HALF - 6, HALF - 6); ground(-HALF + 6, -HALF + 6, HALF - 6, -K);
  ground(K, STREAM_Z + 1.3, HALF - 6, K); ground(K, -K, HALF - 6, STREAM_Z - 1.3); ground(K, STREAM_Z - 1.3, HALF, STREAM_Z + 1.3, M.pavement, B - 0.85);
  // the lower pavement along the gates' length, on three sides (40:17-18); its edge is a course of dressed stone
  const pave = 206, y = 0.05;
  const slab = (x0: number, z0: number, x1: number, z1: number) => { court.draw(M.pavement, x0, B, z0, x1, y, z1); };
  for (const s of [-1, 1]) slab(-HALF + 6, Math.min(s * pave, s * 244), HALF - 6, Math.max(s * pave, s * 244));
  slab(pave, STREAM_Z + 1.3, 244, pave); slab(pave, -pave, 244, STREAM_Z - 1.3);
  for (const s of [-1, 1]) for (const [a, b] of [[-244, -12.6], [12.6, pave]] as const) court.draw(M.dressed, a, B, s * pave - 0.7, b, 0.1, s * pave + 0.7);
  for (const [a, b] of [[12.6, pave], [STREAM_Z + 1.3, -12.6], [-pave, STREAM_Z - 0.9]] as const) court.draw(M.dressed, pave - 0.7, B, a, pave + 0.7, 0.1, b);
  // the water's bed: a kerb on each hand
  for (const s of [-1, 1]) court.draw(M.dressed, 58, B - 0.8, STREAM_Z + s * 1.3 - 0.28, HALF, 0.09, STREAM_Z + s * 1.3 + 0.28);

  // thirty chambers facing the pavement (40:17): how they were shared out is not said; here ten to a side, five on each hand of the gate
  let chambers = 0; const rooms = w.part('Chambers on the pavement');
  const chamber = (side: Side, c: number, wide: number) => {
    const put = (a: number, b: number): [number, number] => (side === 'east' ? [HALF - 6 - b, a] : side === 'north' ? [a, HALF - 6 - b] : [a, -HALF + 6 + b]);
    const box = (how: 'wall' | 'draw', mat: THREE.Material, a0: number, y0: number, b0: number, a1: number, y1: number, b1: number, bevel = 0) => { const [x0, z0] = put(a0, b0), [x1, z1] = put(a1, b1); rooms[how](mat, x0, y0, z0, x1, y1, z1, bevel); };
    const h = 9.4, deep = 13, l = c - wide / 2, r = c + wide / 2;
    // the room behind and a shaded front on four square piers
    box('wall', M.room, l, 0, 0, r, h, deep); box('draw', M.roof, l + 0.9, h - 0.9, 0.2, r - 0.9, h + 0.03, deep - 0.6);
    for (const [a0, b0, a1, b1] of [[l, 0, l + 0.9, deep + 5], [r - 0.9, 0, r, deep + 5], [l, deep + 4.1, r, deep + 5], [l, 0, r, 0.9]] as const) box('draw', M.room, a0, h, b0, a1, h + 1.5, b1);
    box('draw', M.dressed, l - 0.2, h + 1.5, deep + 3.9, r + 0.2, h + 1.9, deep + 5.2); box('draw', M.dressed, l - 0.2, h + 1.5, -0.1, r + 0.2, h + 1.9, 1.1);
    box('draw', M.roof, l, h - 0.5, deep, r, h, deep + 5); box('draw', M.cedar, l, h - 1.3, deep + 4, r, h - 0.5, deep + 4.8);
    for (let k = 0; k < 4; k++) { const a = l + 0.8 + k * (wide - 1.6) / 3; box('wall', M.dressed, a - 0.75, 0, deep + 3.6, a + 0.75, h - 1.3, deep + 5.1, 0.05); }
    for (let k = 0; k < (light ? 7 : 11); k++) { const a = l + 0.9 + k * (wide - 1.8) / (light ? 6 : 10); box('draw', M.cedar, a - 0.22, h - 1.05, deep, a + 0.22, h - 0.5, deep + 4.6); }
    box('draw', M.cedarDark, c - 1.5, 0.05, deep, c + 1.5, 6.4, deep + 0.05);
    for (const s of [-1, 1]) box('draw', M.dressed, c + s * 1.5, 0, deep, c + s * 2.2, 6.4, deep + 0.35); box('draw', M.dressed, c - 2.2, 6.4, deep, c + 2.2, 7.2, deep + 0.35);
    box('draw', M.cedar, c - 1.5, 0.05, deep + 0.05, c + 0.05, 6.3, deep + 0.22);
    for (const s of [-1, 1]) { const [x, z] = put(c + s * wide * 0.3, deep), [x1, z1] = put(c + s * wide * 0.3, deep + 1); d.windows.push(at(x, 5, z, Math.atan2(x1 - x, z1 - z), 0.72)); }
    chambers++;
  };
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    chamber('north', s * (31 + k * 36.5), 28); chamber('south', s * (31 + k * 36.5), 28); chamber('east', s * (37.5 + k * 34.6), 27);
  }

  // four corner courts, forty by thirty, a row of stone round each with hearths under it, where the ministers boil the people's sacrifices (46:21-24)
  let kitchens = 0; const pots: THREE.Vector3[] = [], cook = w.part('Corner courts'), kettles: THREE.Matrix4[] = [], fires: THREE.Matrix4[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const X = (a: number) => sx * (244 - a), Z = (b: number) => sz * (244 - b), h = 7;      // a runs forty from the corner, b runs thirty
    const wallTo = (a0: number, b0: number, a1: number, b1: number, y1 = h) => { cook.wall(M.room, X(a0), 0, Z(b0), X(a1), y1, Z(b1)); cook.draw(M.dressed, X(a0 - 0.15), y1, Z(b0 - 0.15), X(a1 + 0.15), y1 + 0.45, Z(b1 + 0.15)); };
    wallTo(0, 0, 40, 1.4); wallTo(0, 1.4, 1.4, 30); wallTo(38.6, 1.4, 40, 30); wallTo(1.4, 28.6, 15.5, 30); wallTo(24.5, 28.6, 38.6, 30);
    cook.draw(M.dressed, X(15.5), 6.2, Z(28.3), X(24.5), h + 0.45, Z(30.3));
    // the row of stonework, and its hearths
    const row: [number, number, number, number][] = [[1.4, 1.4, 38.6, 5], [1.4, 5, 5, 28.6], [35, 5, 38.6, 28.6]];
    for (const [a0, b0, a1, b1] of row) { cook.wall(M.room, X(a0), 0, Z(b0), X(a1), 1.9, Z(b1)); cook.draw(M.dressed, X(a0), 1.9, Z(b0), X(a1), 2.15, Z(b1 + (a1 - a0 > 9 ? 0.15 : 0))); }
    const hearths: [number, number, number][] = [8, 14, 20, 26, 32].map((a) => [a, 3.2, 0] as [number, number, number]); for (const b of [11, 17, 23]) hearths.push([3.2, b, 1], [36.8, b, 2]);
    for (const [a, b, face] of hearths) {
      kettles.push(at(X(a), 2.15, Z(b), rand(a * 3 + b) * 6, 1));
      const [fx, fz, turn] = face === 0 ? [X(a), Z(5.03), sz > 0 ? Math.PI : 0] : face === 1 ? [X(5.03), Z(b), sx > 0 ? -Math.PI / 2 : Math.PI / 2] : [X(34.97), Z(b), sx > 0 ? Math.PI / 2 : -Math.PI / 2];
      fires.push(at(fx, 0.75, fz, turn, 1));
    }
    pots.push(...hearths.slice(0, 5).map(([a, b]) => new THREE.Vector3(X(a), 3.7, Z(b)))); kitchens++;
    many(root, 'Split wood by the hearths', new THREE.CylinderGeometry(0.17, 0.2, 2.6, 6).rotateZ(Math.PI / 2), M.log, Array.from({ length: 16 }, (_, k) => at(X(9 + (k % 4) * 0.1), 0.2 + Math.floor(k / 6) * 0.36, Z(24 + (k % 6) * 0.42), 0.04 * (k % 3), 1)));
  }
  const pot = new THREE.LatheGeometry(([[0, 0], [0.62, 0.05], [1.02, 0.42], [1.16, 0.95], [1.02, 1.42], [0.92, 1.56], [1.08, 1.68], [1.02, 1.72], [0.84, 1.54], [0, 1.44]] as const).map(([r, h]) => new THREE.Vector2(r, h)), light ? 12 : 22);
  many(root, 'Pots', pot, M.bronze, kettles); many(root, 'Mouths of the hearths', new THREE.PlaneGeometry(1.7, 1.2), M.dark, fires, false);

  // ── the inner court, a hundred cubits square, and the ground round the house ──
  const inner = w.part('The inner court'), face = K;
  w.stand(-170, 0, -K, K, I, K);
  const floor = (x0: number, z0: number, x1: number, z1: number, m: THREE.Material = M.fine, yy: number = I) => inner.draw(m, x0, yy - 1.4, z0, x1, yy, z1);
  floor(-50, STREAM_Z + 1.25, K, K); floor(-50, -K, K, STREAM_Z - 1.25); floor(-51, STREAM_Z - 1.25, K, STREAM_Z + 1.25, M.pavement, I - 0.6); floor(-170, -K, -50, K, M.court);
  for (const s of [-1, 1]) inner.draw(M.dressed, -50, I - 0.6, STREAM_Z + s * 1.25 - 0.25, K, I + 0.05, STREAM_Z + s * 1.25 + 0.25);
  // the opening under the side of the house where the water comes out (47:1)
  inner.draw(M.dark, -50.35, I - 0.6, STREAM_Z - 1.3, -49.94, I + 1.5, STREAM_Z + 1.3); for (const s of [-1, 1]) inner.draw(M.dressed, -50, I - 0.6, STREAM_Z + s * 1.3, -49.3, I + 1.5, STREAM_Z + s * 2); inner.draw(M.dressed, -50, I + 1.5, STREAM_Z - 2, -49.3, I + 2.2, STREAM_Z + 2);
  // its wall: low, so that the court can be looked into; the chapters give it no height
  const parapet = I + 3.2;
  const low = (axis: 'x' | 'z', a: number, b: number, c: number) => {
    const t = 2, s = Math.sign(c);
    if (axis === 'x') { inner.wall(M.wall, a, -5, c, b, parapet, c + s * t); inner.draw(M.dressed, a, parapet, c - s * 0.2, b, parapet + 0.45, c + s * (t + 0.2)); }
    else { inner.wall(M.wall, c, -5, a, c + s * t, parapet, b); inner.draw(M.dressed, c - s * 0.2, parapet, a, c + s * (t + 0.2), parapet + 0.45, b); }
  };
  low('z', 12.5, face + 2, K); low('z', GAP[1], -12.5, K); low('z', -face - 2, GAP[0], K);
  inner.draw(M.wall, K, I - 0.2 + 0.7, GAP[0], K + 2, parapet, GAP[1]); inner.solidOnly(K, I - 1, GAP[0], K + 2, parapet, GAP[1]); inner.draw(M.dressed, K - 0.2, parapet, GAP[0], K + 2.2, parapet + 0.45, GAP[1]);
  inner.draw(M.wall, K, -5, GAP[0], K + 2, I - 0.65, GAP[1]);
  for (const s of [-1, 1]) { low('x', -50, -12.5, s * K); low('x', 12.5, K, s * K); }
  for (const s of [-1, 1]) inner.wall(M.wall, -170, -5, s * K, -150, parapet, s * (K + 2));

  // the two rooms beside the gates, one facing south and one facing north (40:44-46)
  for (const s of [-1, 1]) {
    const z = (b: number) => s * (K - b), h = I + 10;
    inner.wall(M.room, 17, I, z(0), 41, h, z(11)); inner.draw(M.roof, 17.8, h - 0.4, z(0.8), 40.2, h + 0.03, z(10.2)); for (const [a, b, c, e] of [[17, 0, 41, 0.8], [17, 10.2, 41, 11], [17, 0, 17.8, 11], [40.2, 0, 41, 11]] as const) inner.draw(M.room, a, h, z(b), c, h + 1.4, z(e));
    inner.draw(M.dressed, 16.8, h + 1.4, z(10), 41.2, h + 1.8, z(11.2));
    inner.draw(M.cedarDark, 27.4, I, z(11), 30.6, I + 6.6, z(11.05)); for (const q of [-1, 1]) inner.draw(M.dressed, 29 + q * 1.6, I, z(11), 29 + q * 2.4, I + 6.6, z(11.4)); inner.draw(M.dressed, 26.6, I + 6.6, z(11), 31.4, I + 7.5, z(11.4));
    for (const x of [21.6, 36.4]) d.windows.push(at(x, I + 5.4, z(11), s > 0 ? Math.PI : 0, 0.8));
  }
  // the room by the porch of each inner gate, where the burnt offering is washed (40:38)
  const wash = w.part('Rooms of washing');
  for (const s of SIDES) {
    const L = innerLay(s), box = (how: 'wall' | 'draw', m: THREE.Material, u0: number, y0: number, v0: number, u1: number, y1: number, v1: number) => { const [x0, z0] = L.put(u0, v0), [x1, z1] = L.put(u1, v1); wash[how](m, x0, y0, z0, x1, y1, z1); };
    box('wall', M.room, 1, 0, 12.5, 12, I + 9, 23); box('draw', M.roof, 1.8, I + 8.6, 12.7, 11.2, I + 9.03, 22.2); for (const [a, b, c, e] of [[1, 12.5, 1.8, 23], [11.2, 12.5, 12, 23], [1, 22.2, 12, 23]] as const) box('draw', M.room, a, I + 9, b, c, I + 10.3, e);
    box('draw', M.cedarDark, 0.95, 0, 16, 1, 6.4, 19); box('draw', M.dressed, 0.6, 0, 15.2, 1, 6.4, 16); box('draw', M.dressed, 0.6, 0, 19, 1, 6.4, 19.8); box('draw', M.dressed, 0.6, 6.4, 15.2, 1, 7.2, 19.8);
  }

  // ── eight tables at the north gate, four of dressed stone, and the hooks (40:39-43) ──
  const kill = w.part('Tables at the north gate'), N = innerLay('north'); let tables = 0, stoneTables = 0;
  const table = (u: number, v: number, y0: number, long: number) => {
    const [x, z] = N.put(u, v), a = 1.05;
    kill.draw(M.cedar, x - a, y0 + 1.75, z - long / 2, x + a, y0 + 2.05, z + long / 2, 0.05); w.solid(x - a, y0, z - long / 2, x + a, y0 + 2, z + long / 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kill.draw(M.cedarDark, x + sx * (a - 0.2) - 0.14, y0, z + sz * (long / 2 - 0.25) - 0.14, x + sx * (a - 0.2) + 0.14, y0 + 1.75, z + sz * (long / 2 - 0.25) + 0.14); tables++;
  };
  for (const s of [-1, 1]) for (const u of [4, 8]) table(u, s * 8.2, I, 3);
  for (const s of [-1, 1]) for (const u of [-3, -7]) table(u, s * 11, 0, 3);
  for (const s of [-1, 1]) for (const u of [-11.5, -15.5]) { const [x, z] = N.put(u, s * 9.6); kill.wall(M.dressed, x - 0.75, 0, z - 0.75, x + 0.75, 1, z + 0.75, 0.04); stoneTables++;
    kill.draw(M.bronze, x - 0.36, 1, z - 0.06, x + 0.4, 1.05, z + 0.06); kill.turned(M.bronze, [[0.16, 0], [0.24, 0.12], [0.22, 0.24], [0.14, 0.14], [0, 0.1]], x + 0.3, 1, z + 0.4, 12); }
  const hook = boxes([[0, 0, 0.05, 0.1, 0.5, 0.06], [-0.07, -0.2, 0.16, 0.05, 0.05, 0.22], [0.07, -0.2, 0.16, 0.05, 0.05, 0.22], [-0.07, -0.13, 0.27, 0.05, 0.18, 0.05], [0.07, -0.13, 0.27, 0.05, 0.18, 0.05]]), hooks: THREE.Matrix4[] = [];
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const u = 2.6 + k * 0.85, [x, z] = N.put(u, s * 10.98), [x1, z1] = N.put(u, s * 9); hooks.push(at(x, I + 4.6, z, Math.atan2(x1 - x, z1 - z), 1)); }
  for (const s of [-1, 1]) { const [x0, z0] = N.put(2.2, s * 11), [x1, z1] = N.put(9.8, s * 10.86); kill.draw(M.cedarDark, x0, I + 4.4, z0, x1, I + 5, z1); }
  many(root, 'Double hooks', hook, M.bronze, hooks);

  // ── the priests' holy chambers, north and south of the open ground (42:1-14) ──
  const holy = w.part('The holy chambers');
  for (const s of [-1, 1]) {
    // the row toward the house: a hundred cubits, three floors, the upper set back (42:5-6)
    const z = (b: number) => s * (K + b), base = -4;
    for (const [f, back] of [[0, 0], [1, 2.6], [2, 5.2]] as const) {
      const y0 = f === 0 ? base : f * 6.4, y1 = (f + 1) * 6.4;
      holy.wall(M.room, -150, y0, z(back), -50, y1, z(20 - back)); holy.draw(M.dressed, -150.2, y1, z(back - 0.2), -49.8, y1 + 0.5, z(20 - back + 0.2));
      holy.draw(M.roof, -149.4, y1 + 0.5, z(back + 0.6), -50.6, y1 + 0.52, z(20 - back - 0.6));
      for (let k = 0; k < 10; k++) {
        const x = -145 + k * 10;
        if (f === 0) {      // their doors were on the north; the southern row is like them (42:4, 11)
          holy.draw(M.cedarDark, x - 1.3, 0, z(20), x + 1.3, 5, z(20.05)); for (const q of [-1, 1]) holy.draw(M.dressed, x + q * 1.3, 0, z(20), x + q * 1.9, 5, z(20.35)); holy.draw(M.dressed, x - 1.9, 5, z(20), x + 1.9, 5.7, z(20.35));
        } else d.windows.push(at(x, y0 + 3.2, z(20 - back), s > 0 ? 0 : Math.PI, 0.62));
        if (f > 0) d.windows.push(at(x, y0 + 3.2, z(back), s > 0 ? Math.PI : 0, 0.62));
      }
    }
    // the row toward the outer court: fifty cubits, and a wall of fifty in line with it (42:7-8); between the rows a walk ten cubits wide
    for (const [f, back] of [[0, 0], [1, 2.4]] as const) { const y0 = f === 0 ? base : 6.4, y1 = (f + 1) * 6.4; holy.wall(M.room, -150, y0, z(30 + back), -100, y1, z(50 - back)); holy.draw(M.dressed, -150.2, y1, z(30 + back - 0.2), -99.8, y1 + 0.5, z(50 - back + 0.2)); holy.draw(M.roof, -149.4, y1 + 0.5, z(30.6 + back), -100.6, y1 + 0.52, z(49.4 - back)); }
    for (let k = 0; k < 5; k++) { d.windows.push(at(-145 + k * 10, 3.6, z(50), s > 0 ? 0 : Math.PI, 0.62)); d.windows.push(at(-145 + k * 10, 9.6, z(47.6), s > 0 ? 0 : Math.PI, 0.62)); d.windows.push(at(-145 + k * 10, 3.6, z(30), s > 0 ? Math.PI : 0, 0.62)); }
    holy.wall(M.wall, -100, base, z(48), -50, 6, z(50)); holy.draw(M.dressed, -100, 6, z(47.8), -49.8, 6.45, z(50.2));
    holy.wall(M.wall, -150, base, z(20), -148, 6, z(30));
    // the way in, on the east side as one comes from the outer court (42:9)
    holy.wall(M.wall, -52, base, z(20), -50, 7.4, z(22)); holy.wall(M.wall, -52, base, z(28.5), -50, 7.4, z(48)); holy.draw(M.dressed, -52.3, 7.4, z(20), -49.7, 8.2, z(29.4));
    holy.wall(M.wall, -52, base, z(29.4), -50, 6, z(48));
    holy.draw(M.fine, -150, -0.5, z(20), -50, 0.04, z(30));
  }

  // ── the building at the back (41:12, 15): what it was for is not said ──
  const west = w.part('The western building'), h = I + 20, zz = WEST.z;
  for (const [x0, z0, x1, z1] of [[-250, -zz, -245, zz], [-175, -zz, -170, zz], [-245, -zz, -175, -zz + 5], [-245, zz - 5, -175, zz]] as const) west.wall(M.gate, x0, -8, z0, x1, h, z1);
  west.draw(M.roof, -245, h - 1.4, -zz + 5, -175, h - 0.6, zz - 5);
  west.draw(M.dressed, -250.4, h, -zz - 0.4, -169.6, h + 0.6, -zz + 1.4); west.draw(M.dressed, -250.4, h, zz - 1.4, -169.6, h + 0.6, zz + 0.4); west.draw(M.dressed, -250.4, h, -zz, -248.6, h + 0.6, zz); west.draw(M.dressed, -171.4, h, -zz, -169.6, h + 0.6, zz);
  merlons(west, M.gate, 'z', -49, 49, -170.8, h + 0.6); merlons(west, M.gate, 'x', -249, -171, 49.2, h + 0.6); merlons(west, M.gate, 'x', -249, -171, -49.2, h + 0.6);
  // galleries on either hand of it, three high (41:15-16): a ledge and square piers
  for (const s of [-1, 1]) for (const f of [0, 1, 2]) { const y0 = I + 0.4 + f * 6.4; west.draw(M.dressed, -249, y0 + 5.6, s * 50, -171, y0 + 6.4, s * 52.6); for (let x = -246; x <= -172; x += 9.2) west.draw(M.dressed, x - 0.7, f ? y0 : -1, s * 51, x + 0.7, y0 + 5.6, s * 52.4); }
  for (let k = 0; k < 7; k++) for (const f of [0, 1, 2]) for (const s of [-1, 1]) d.windows.push(at(-240 + k * 10.3, I + 3.6 + f * 6.4, s * 50, s > 0 ? 0 : Math.PI, 0.7));
  west.draw(M.cedarDark, -170, I, -3, -169.95, I + 9, 3); for (const s of [-1, 1]) west.draw(M.dressed, -170, I, s * 3, -169.4, I + 9, s * 4.2); west.draw(M.dressed, -170, I + 9, -4.2, -169.4, I + 10.4, 4.2);
  for (const s of [-1, 1]) for (const zed of [14, 26, 38]) for (const f of [0, 1]) d.windows.push(at(-170, I + 6 + f * 7.4, s * zed, Math.PI / 2, 0.9));

  return { chambers, kitchens, tables, stoneTables, pots, ...altar(w, M, light) };
}

/** The altar (43:13-17), from the ground: a base with its rim, a ledge at three cubits, a ledge at seven, the hearth at eleven, twelve cubits square, four horns; steps on the east. */
function altar(w: Works, M: EzekielMaterials, light: boolean): { altarFire: THREE.Vector3; altarSteps: number } {
  const p: Part = w.part('The altar'), y = LEVEL.inner;
  const tier = (half: number, a: number, b: number) => p.wall(M.altar, -half, y + a, -half, half, y + b, half);
  tier(9, 0, 0.62); for (const s of [-1, 1]) { p.draw(M.altar, -9, y + 0.62, s * 8.5, 9, y + 1.4, s * 9); if (s < 0) p.draw(M.altar, -9, y + 0.62, -9, -8.5, y + 1.4, 9); else for (const q of [-1, 1]) p.draw(M.altar, 8.5, y + 0.62, q * 2.9, 9, y + 1.4, q * 9); }
  tier(8, 0.6, 3); tier(7, 3, 7); tier(6, 7, 11);
  for (const [half, at_, tall] of [[7.12, 7, 0.5], [6.1, 11, 0.32]] as const) for (const s of [-1, 1]) {      // the rim of half a cubit (43:17)
    p.draw(M.altar, -half, y + at_ - 0.35, s * (half - 0.35), half, y + at_ + tall, s * half);
    if (s < 0) p.draw(M.altar, -half, y + at_ - 0.35, -half, -half + 0.35, y + at_ + tall, half); else for (const q of [-1, 1]) p.draw(M.altar, half - 0.35, y + at_ - 0.35, q * 2.6, half, y + at_ + tall, q * half);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.78, 1.5, 4, 1).rotateY(Math.PI / 4), M.altar); p.add(horn, sx * 5.35, y + 11.75, sz * 5.35); p.draw(M.altar, sx * 5.9, y + 11, sz * 5.9, sx * 4.8, y + 11.1, sz * 4.8); }
  // the hearth: ash, wood laid crosswise
  p.draw(M.ash, -4.7, y + 11, -4.7, 4.7, y + 11.18, 4.7);
  for (let l = 0; l < 3; l++) for (let k = 0; k < 6; k++) { const g = new THREE.CylinderGeometry(0.24, 0.27, 4.4 - l * 0.6, light ? 6 : 9); g.rotateZ(Math.PI / 2); if (l % 2) g.rotateY(Math.PI / 2); const o = (k - 2.5) * (0.72 - l * 0.08); p.add(new THREE.Mesh(g, M.log), l % 2 ? o : (rand(k + l * 7) - 0.5) * 0.4, y + 11.42 + l * 0.46, l % 2 ? (rand(k + l * 9) - 0.5) * 0.4 : o); }
  // steps facing east; their number is not given
  const steps = 22; flight(p, M.step, 'x', 24.5, 6, y, y + 11, -2.5, 2.5, steps, y);
  for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const a = 24.5 - k * 18.5 / 11, b = 24.5 - (k + 1) * 18.5 / 11; p.wall(M.altar, b, y, s * 2.5, a, y + k + 1.7, s * 3.2); }
  return { altarFire: new THREE.Vector3(0, y + 12.8, 0), altarSteps: steps };
}
