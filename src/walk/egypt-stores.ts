// The storehouses in their walled court and the town that stands round them. Written: storehouses, grain, cities (Gen 41:35, 48, 56). The form is only likely:
// round silos of mud brick filled from above, as they were dug at Edfu and are shown in tomb models, with measurers and scribes before them.
import * as THREE from 'three';
import { Bag, hang, jar, put, round, sack, type shipStuffs } from './voyage-kit.ts';
import { rnd } from './voyage-plan.ts';
import { basketOn, type Muds, Works } from './egypt-kit.ts';
import { COURT, GATE, HOUSES_AFTER, SILO, siloR, SILOS, STAIR, TERRACE } from './egypt-plan.ts';

type Stuffs = ReturnType<typeof shipStuffs>;
const GRAIN = [0.62, 0.41, 0.155] as const;
/** grain poured out: a cone with its own slope, its foot run out unevenly */
export function heap(bag: Bag, x: number, y: number, z: number, r: number, h: number, seed: number, phone: boolean) {
  const g = new THREE.RingGeometry(0.001, r * 1.12, phone ? 30 : 64, phone ? 10 : 24).rotateX(-Math.PI / 2), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i), th = Math.atan2(b, a), q = Math.hypot(a, b) / (r * (1 + 0.07 * Math.sin(th * 3 + seed) + 0.04 * Math.sin(th * 7 + seed * 2))), top = h * (Math.sqrt((1 - Math.min(1, q)) ** 2 + 0.006) - 0.077); p.setXYZ(i, x + a, y + (q < 1 ? top + 0.012 * Math.sin(a * 23 + seed) * Math.sin(b * 19) : -0.02), z + b); }
  g.computeVertexNormals(); g.deleteAttribute('uv'); bag.add('plain', g, (_a, _b, _c, i) => { const k = 0.74 + 0.42 * rnd(i, 411 + seed); return [GRAIN[0] * k, GRAIN[1] * k, GRAIN[2] * k]; });
}
const CLAY = ['#b0683f', '#c08253', '#a5603a', '#b88a62'];
function pot(w: Works, x: number, y: number, z: number, s: number, i: number) { w.bag.add('plain', put(jar(w.phone), [x, y, z], [0, i, 0], [s * 1.1, s, s * 1.1]), CLAY[i % 4]!, 0.85 + 0.2 * rnd(i, 412)); w.hard(x, y, z, 0.4 * s, 0.9 * s, 0.4 * s); }

export function buildStores(stuffs: Stuffs, skins: Muds, phone: boolean) {
  const w = new Works(phone), C = COURT, T = TERRACE, S = STAIR;
  // ── the wall of the court, and its gate toward the fields ──
  w.wall('plaster', C.x0, GATE.z1 + 0.5, C.x0 + 0.001, C.z1, C.wall, C.high, { lean: 0.16 }); w.wall('plaster', C.x0, T.z1, C.x0 + 0.001, GATE.z0 - 0.5, C.wall, C.high, { lean: 0.16 });
  w.wall('plaster', C.x0, C.z1, C.x1, C.z1 + 0.001, C.wall, C.high, { lean: 0.16 }); w.wall('plaster', C.x1, C.z0, C.x1 + 0.001, C.z1, C.wall, C.high, { lean: 0.16 }); w.wall('plaster', T.x1, C.z0, C.x1, C.z0 + 0.001, C.wall, C.high, { lean: 0.16 });
  w.portal(C.x0, GATE.z0, GATE.z1, 3.0, C.wall);
  // its two leaves of wood, set open against the inside of the wall
  for (const [z, s] of [[GATE.z0, -1], [GATE.z1, 1]] as const) { const at = z + s * 1.9; for (let i = 0; i < 6; i++) w.timber(C.x0 + 0.66, C.x0 + 0.73, 0.06, 2.8, at - 0.93 + i * 0.31, at - 0.63 + i * 0.31, ['#7c5a34', '#8a663c', '#6f4f2d'][i % 3]); for (const y of [0.5, 2.2]) w.timber(C.x0 + 0.73, C.x0 + 0.79, y, y + 0.14, at - 0.9, at + 0.9, '#5d4224'); }

  // ── the terrace, its parapet on the north, and the stair ──
  w.block('brick', (T.x0 + T.x1) / 2 + 0.2, -0.3, (T.z0 + T.z1) / 2, T.x1 - T.x0 + 0.4, T.y + 0.3, T.z1 - T.z0, { r: 0.05, tone: 0.04, lean: 0, hard: false }); w.solids.push(new THREE.Box3(new THREE.Vector3(T.x0 - 0.3, -0.3, T.z0 - 0.3), new THREE.Vector3(T.x1, T.y, T.z1)));
  // the floor of the terrace is smeared smooth
  { const f = w.faces.smooth; f.tone = 0.05; f.quad([T.x0, T.y + 0.012, T.z1], [T.x1 + 0.3, T.y + 0.012, T.z1], [T.x1 + 0.3, T.y + 0.012, T.z0], [T.x0, T.y + 0.012, T.z0], [[T.x0, 40], [T.x1, 40], [T.x1, 46.1], [T.x0, 46.1]]); }
  w.wall('plaster', T.x0, T.z0 + 0.05, T.x1, T.z0 + 0.051, 0.5, 0.95, { base: T.y, lean: 0.06 }); w.wall('plaster', T.x0 + 0.1, T.z0 + 0.2, T.x0 + 0.101, T.z1 - 0.1, 0.5, 0.95, { base: T.y, lean: 0.06 });
  for (let i = 0; i < 6; i++) { const a = i ? SILOS[i - 1]! + 2.1 : T.x0 + 0.35, b = i < 5 ? SILOS[i]! - 2.1 : T.x1 - 0.1; if (b - a > 0.4) w.wall('plaster', a, T.z1 - 0.22, b, T.z1 - 0.219, 0.36, 0.36, { base: T.y, lean: 0.05 }); w.hard((a + b) / 2, T.y, T.z1 - 0.15, b - a, 1, 0.3); }
  for (let i = 0, run = (S.x1 - S.x0) / S.n; i < S.n; i++) { const x1 = S.x1 - i * run, top = T.y * (i + 1) / (S.n + 1); w.block('brick', x1 - run / 2, -0.3, (S.z0 + S.z1) / 2, run + 0.004, top + 0.3, S.z1 - S.z0, { r: 0.025, tone: (rnd(i, 413) - 0.5) * 0.16 }); }
  w.wall('plaster', S.x0, S.z0 + 0.05, S.x0 + 2.4, S.z0 + 0.051, 0.5, T.y + 0.5, { lean: 0.06 });
  for (const x of SILOS) w.silo(x, SILO.z, SILO.r, SILO.h, siloR, T.y + 0.62);

  // ── a shelter of poles and mats where the counting is done, and the gear of the place ──
  const sx = 51.5, sz = 8.2; for (const a of [-3.4, 0, 3.4]) for (const b of [-2, 2]) { w.pole([sx + a, -0.1, sz + b], [sx + a + 0.04, 2.5, sz + b], 0.075); w.hard(sx + a, 0, sz + b, 0.2, 2.4, 0.2); } for (const b of [-2, 2]) w.pole([sx - 3.8, 2.48, sz + b], [sx + 3.8, 2.52, sz + b], 0.065); for (let i = 0; i < 6; i++) w.pole([sx - 3.5 + i * 1.4, 2.6, sz - 2.5], [sx - 3.48 + i * 1.4, 2.6, sz + 2.5], 0.045); w.mat(sx - 1.9, 2.72, sz, 3.9, 5.2); w.mat(sx + 1.95, 2.74, sz, 4.0, 5.2);
  w.mat(sx, 0.09, sz, 5.4, 3); for (const [x, z, s, i] of [[48.8, 6.9, 0.9, 1], [49.5, 6.6, 0.7, 2], [54.3, 9.7, 0.95, 3], [13.4, -5.2, 0.9, 4], [13.9, -4.4, 0.75, 5], [63.7, 1.6, 0.95, 6], [64.0, 0.7, 0.8, 7], [63.2, 0.9, 0.65, 8]] as const) pot(w, x, 0, z, s, i);
  // the boards on which the day's count is written, leaning on a pole
  for (let i = 0; i < 2; i++) w.bag.add('plain', put(new THREE.BoxGeometry(0.34, 0.5, 0.02), [sx - 1 + i * 0.5, 0.33, sz - 1.72], [0, 0.1 * i, 0.0]), '#d8cdb2');
  // spare brick, stacked to dry
  for (let y = 0; y < 5; y++) for (let i = 0; i < 9 - y; i++) for (const q of [0, 1]) w.block('brick', 57.5 + i * 0.4 + y * 0.2, y * 0.13, 14.2 + q * 0.28, 0.35, 0.12, 0.2, { r: 0.012, tone: (rnd(i + y * 9, 414) - 0.5) * 0.5, hard: false }); w.hard(59.2, 0, 14.4, 3.8, 0.7, 0.7);

  // ── the town: to the north behind the storehouses, and a few houses on the south ──
  const TOWN: [number, number, number, number, number, 'n' | 's' | 'e' | 'w', boolean, boolean][] = [
    [15.5, -27.5, 9, 7, 3.3, 's', false, true], [26.5, -28.2, 8.4, 7.6, 3.7, 's', true, false], [37.2, -27.4, 9, 6.6, 3.2, 's', false, false], [48.2, -28.6, 8.6, 8, 3.8, 's', true, true], [59.5, -27.2, 9, 6.6, 3.2, 's', false, true], [70.5, -25, 7.6, 7.4, 3.4, 'w', false, false],
    [13.5, -40.5, 8.4, 8, 3.5, 's', true, false], [24.5, -41, 9, 7.4, 3.2, 's', false, true], [35.5, -41.5, 8.4, 8, 4.0, 's', true, false], [47, -41.6, 9, 7, 3.4, 's', false, false], [58.5, -40.8, 9.4, 8, 3.7, 's', true, true], [70.6, -39, 8, 8, 3.3, 'w', false, true],
    [18, -54.5, 9, 7, 3.4, 's', false, false], [30, -55, 9.6, 8, 3.8, 's', true, false], [43, -55.5, 9, 7.6, 3.3, 's', false, true], [55, -55, 9, 8, 3.9, 's', true, false], [67.5, -53.5, 9, 7.6, 3.4, 'w', false, false],
    [25.5, 27.5, 8.4, 6.6, 3.3, 'n', false, true], [37, 28.5, 8, 7.4, 3.6, 'n', true, false], [58.5, 28, 8.6, 6.8, 3.2, 'n', false, false],
  ];
  for (const [x, z, a, b, h, f, upper, awning] of TOWN) w.home(x, z, a, b, h, f, { upper, awning });
  for (const [x, z, s, i] of [[21.2, -23.2, 0.8, 11], [20.6, -23.4, 0.6, 12], [33.2, -23.5, 0.85, 13], [54.4, -23.3, 0.8, 14], [31.5, 24, 0.8, 15], [32.1, 23.6, 0.6, 16]] as const) pot(w, x, 0, z, s, i);
  // ovens of clay beside the doors
  for (const [x, z] of [[21.6, -25.2], [43, -24.6], [54, -37.4], [32.2, 26.2]] as const) { w.bag.add('plain', new THREE.CylinderGeometry(0.30, 0.48, 0.8, phone ? 9 : 16, 1, true).translate(x, 0.4, z), '#8c5f40'); w.bag.add('plain', new THREE.CircleGeometry(0.3, 12).rotateX(-Math.PI / 2).translate(x, 0.72, z), '#1a120b'); w.hard(x, 0, z, 0.9, 0.8, 0.9); }

  // ── the good years: grain that comes in. The lean years: grain that goes out ──
  const inn = new Bag(), out = new Bag(), solids: THREE.Box3[] = w.solids, top = T.y;
  heap(inn, 21.1, 0, -2.6, 1.9, 1.15, 3, phone); heap(inn, 42.2, 0, -2.4, 1.5, 0.9, 5, phone);
  for (const [x, y, z, r, f] of [[24.0, 0, -2.0, 0.34, 1], [24.5, 0, -2.9, 0.32, 1], [23.7, 0, -3.5, 0.33, 0], [39.6, 0, -2.2, 0.33, 1], [40.1, 0, -3.1, 0.32, 1], [58.4, 0, -11.5, 0.34, 1], [59.3, 0, -11.9, 0.33, 1], [58.9, 0, -10.8, 0.32, 1], [33.0, top, -12.75, 0.33, 1], [33.75, top, -12.95, 0.31, 1], [33.2, top, -13.55, 0.32, 0], [25.9, top, -12.8, 0.33, 1], [40.2, top, -12.8, 0.33, 1], [40.9, top, -13.1, 0.31, 1]] as const) basketOn(inn, x, y, z, r, phone, f ? '#c99f4f' : undefined);
  // grain that was spilt on the terrace where they pour
  for (let i = 0, n = phone ? 90 : 420; i < n; i++) { const c = i % 2 ? 31.4 : 24.2, a = rnd(i, 415) * 6.283, r = 0.95 * Math.sqrt(rnd(i, 416)); inn.add('plain', put(new THREE.OctahedronGeometry(0.009, 0), [c + r * Math.cos(a), top + 0.02, -12.5 + 0.5 * r * Math.sin(a)], [i, i, 0], [1, 0.7, 2]), '#cfa353', 0.7 + 0.5 * rnd(i, 417)); }
  heap(out, 24.9, 0, -4.5, 1.5, 0.92, 8, phone); heap(out, 31.4, 0, -5.2, 1.1, 0.6, 9, phone);
  // full sacks, tied, in a row and one on another
  for (const [x, y, z, t, i] of [[21.0, 0.17, -5.3, 0.2, 1], [21.05, 0.17, -4.65, 0.1, 2], [21.0, 0.50, -5.0, 0.3, 3], [20.1, 0.17, -5.2, 0.15, 4], [20.1, 0.17, -4.5, 0.0, 5], [20.5, 0.50, -4.75, 0.2, 6], [28.9, 0.17, -5.9, 1.3, 7], [28.6, 0.17, -5.2, 1.2, 8], [34.3, 0.17, -5.9, 0.4, 9], [34.5, 0.17, -5.2, 0.3, 10], [34.4, 0.5, -5.55, 0.35, 11]] as const) { out.add('sack', put(sack(0.86, i, phone), [x, y, z], [0, t, 0]), ['#a98d62', '#b89a6c', '#977b52'][i % 3]!); out.add('rope', round(hang([x + 0.34 * Math.cos(t), y + 0.10, z - 0.34 * Math.sin(t) - 0.08], [x + 0.34 * Math.cos(t), y + 0.10, z - 0.34 * Math.sin(t) + 0.08], -0.02, 4), 0.014, 5), '#8d744a'); }
  for (const [x, z, r, f] of [[26.9, -3.6, 0.30, 1], [30.0, -1.0, 0.33, 0], [33.1, -0.4, 0.32, 0], [23.6, -5.9, 0.33, 1]] as const) basketOn(out, x, 0, z, r, phone, f ? '#c99f4f' : undefined);
  // measures: tubs of staved wood with two hoops
  for (const [x, z] of [[27.35, -4.35], [23.15, -2.4]] as const) { out.add('beam', new THREE.CylinderGeometry(0.21, 0.19, 0.36, phone ? 12 : 20, 1, true).translate(x, 0.18, z), '#8d6a3f'); for (const y of [0.08, 0.28]) out.add('rope', new THREE.TorusGeometry(0.212, 0.012, 5, 20).rotateX(Math.PI / 2).translate(x, y, z), '#6c4f2c'); out.add('plain', new THREE.CircleGeometry(0.2, 16).rotateX(-Math.PI / 2).translate(x, 0.33, z), '#c08f41'); }
  solids.push(new THREE.Box3(new THREE.Vector3(19.7, 0, -5.9), new THREE.Vector3(22.2, 1, -1.5)));
  return { buildings: w.build('The storehouses and the town', skins, stuffs), comes: inn.join('Grain that comes in', stuffs), goes: out.join('Grain that is sold', stuffs), solids };
}
/** the houses that Israel has in Goshen in the years after (47:27, "acquired property"; the houses themselves are our guess) */
export function buildHouses(stuffs: Stuffs, skins: Muds, ground: (x: number, z: number) => number, phone: boolean) {
  const g = new THREE.Group(); g.name = 'Houses in Goshen'; const solids: THREE.Box3[] = [];
  for (const [x, z, a, b, h] of HOUSES_AFTER) { const y = ground(x, z), one = new Works(phone); for (let i = 0; i < Math.round(x); i++) one.next(); one.home(x, z, a, b, h, 's', { awning: x > 200 }); const m = one.build('A house in Goshen', skins, stuffs); m.position.y = y; g.add(m); for (const s of one.solids) solids.push(s.translate(new THREE.Vector3(0, y, 0))); }
  return { houses: g, solids };
}
