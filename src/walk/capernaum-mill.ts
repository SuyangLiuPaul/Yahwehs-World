// Oil and grain. Basalt grinding stones were found at Capernaum in numbers; an olive press of this form is known from many villages of the time.
// The great hourglass stone is the kind an ass turned: Matt 18:6 speaks of such a millstone. Metres; all shapes worked out here.
import * as THREE from 'three';
import { type Bag, box, curve, hang, put, round, turned, v, type V3 } from './voyage-kit.ts';
import { drum } from './capernaum-stone.ts';
import { rnd } from './voyage-plan.ts';

export const MILL = { x: -11.32, z: -0.04 }, BASIN = { x: -12.95, z: -0.25 }, PRESS = { x: -11.5, z: -2 };
/** `cut`: worked stone; `bag`: timber, rope and clay */
export function buildMill(cut: Bag, bag: Bag, phone: boolean, solids: THREE.Box3[]) {
  const seg = phone ? 20 : 32, block = (x: number, z: number, w: number, h: number, d: number) => solids.push(new THREE.Box3(new THREE.Vector3(x - w / 2, 0, z - d / 2), new THREE.Vector3(x + w / 2, h, z + d / 2)));
  // the mill: a bell-shaped lower stone on a mud and stone base, the hourglass upon it, a wooden frame to push or to yoke
  const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, turn: V3 = [0, 0, 0]) => put(g, [x, y, z], turn);
  cut.add('plain', at(drum([[0.74, 0], [0.76, 0.10], [0.72, 0.24], [0.66, 0.27], [0.46, 0.27]], seg), MILL.x, 0, MILL.z), '#5b5651');
  cut.add('plain', at(drum([[0.45, 0], [0.44, 0.16], [0.36, 0.34], [0.20, 0.52], [0.10, 0.58]], seg), MILL.x, 0.25, MILL.z), '#6b655e');
  cut.add('plain', at(drum([[0.455, 0.40], [0.50, 0.40], [0.505, 0.47], [0.46, 0.58], [0.345, 0.74], [0.325, 0.80], [0.345, 0.86], [0.455, 1.02], [0.495, 1.12], [0.49, 1.19], [0.44, 1.19], [0.30, 1.00], [0.14, 0.82]], seg), MILL.x, 0, MILL.z), '#57524d');
  for (const s of [-1, 1]) cut.add('plain', put(new THREE.BoxGeometry(0.20, 0.22, 0.22), [MILL.x + 0.38 * s * Math.cos(0.5), 0.80, MILL.z - 0.38 * s * Math.sin(0.5)], [0, 0.5, 0]), '#57524d');
  bag.add('beam', put(box(-1.02, 1.02, -0.045, 0.045, -0.045, 0.045), [MILL.x, 0.80, MILL.z], [0, 0.5, 0]), '#8a6238');
  for (const s of [-1, 1]) bag.add('rope', round(Array.from({ length: 25 }, (_, i) => { const a = i * 0.9, c = Math.cos(0.5), n = Math.sin(0.5), r = 0.066; return v([MILL.x + s * (0.52 + 0.006 * i) * c + r * Math.cos(a) * n, 0.80 + r * Math.sin(a), MILL.z - s * (0.52 + 0.006 * i) * n + r * Math.cos(a) * c]); }), 0.012, 4));
  // grain heaped in the upper cone, and meal that has run out round the foot
  bag.add('plain', put(new THREE.SphereGeometry(0.40, 18, 8, 0, 6.3, 0, 1.2), [MILL.x, 0.90, MILL.z], [0, 0, 0], [1, 0.72, 1]), (x, _y, z) => { const q = 0.72 + 0.4 * rnd(Math.round(x * 90) * 31 + Math.round(z * 90), 3); return [0.55 * q, 0.36 * q, 0.14 * q]; });
  bag.add('plain', at(turned([[0.67, 0], [0.63, 0.035], [0.50, 0.055], [0.45, 0.03]], seg), MILL.x, 0.265, MILL.z), '#d9c19a');
  block(MILL.x, MILL.z, 1.5, 1.25, 1.5);

  // the crushing basin, with its stone on edge
  cut.add('plain', at(drum([[0.50, 0], [0.54, 0.06], [0.56, 0.40], [0.55, 0.46], [0.49, 0.46], [0.45, 0.33], [0.10, 0.31], [0.0, 0.31]], seg), BASIN.x, 0, BASIN.z), '#625c55');
  cut.add('plain', put(drum([[0.05, -0.085], [0.30, -0.085], [0.325, -0.06], [0.33, 0.06], [0.30, 0.085], [0.05, 0.085]], seg), [BASIN.x + 0.24, 0.63, BASIN.z + 0.05], [0, 0.3, Math.PI / 2]), '#55504b');
  bag.add('beam', round([v([BASIN.x, 0.3, BASIN.z]), v([BASIN.x, 1.06, BASIN.z])], 0.045, 8, true), '#7a5733'); bag.add('beam', round([v([BASIN.x - 0.10, 0.635, BASIN.z - 0.03]), v([BASIN.x + 0.98, 0.625, BASIN.z + 0.30])], 0.032, 7, true), '#94703f');
  for (let i = 0; i < (phone ? 60 : 130); i++) { const a = rnd(i, 41) * 6.283, r = 0.13 + 0.30 * Math.sqrt(rnd(i, 42)); bag.add('plain', put(new THREE.IcosahedronGeometry(0.019, 0), [BASIN.x + r * Math.cos(a), 0.335 + 0.03 * rnd(i, 43), BASIN.z + r * Math.sin(a)], [i, i, 0], [1, 0.8, 1.3]), i % 4 ? '#3c3626' : '#5d5c2b'); }
  block(BASIN.x, BASIN.z, 1.1, 0.8, 1.1);

  // the lever press: a hewn trunk held between two posts bears on flat baskets of pulp; stones hang at its free end
  for (const z of [-2.4, -1.58]) { bag.add('beam', round([v([-13.02, 0, z]), v([-13, 1.3, z]), v([-12.98, 2.35, z])], (k) => 0.155 - 0.02 * k, 10, true), '#6f4d2c'); block(-13, z, 0.34, 2.35, 0.34); }
  bag.add('beam', box(-13.10, -12.90, 1.86, 2.02, -2.62, -1.36), '#7c5730');
  bag.add('beam', round(curve([[-13.22, 1.76, -2.0], [-12.2, 1.72, -2.03], [-10.8, 1.66, -1.97], [-9.05, 1.545, -2.02]], phone ? 8 : 16), (k) => 0.175 - 0.055 * k + 0.008 * Math.sin(k * 21), phone ? 8 : 12, true), '#8a6239');
  cut.add('plain', at(drum([[0.80, 0], [0.84, 0.05], [0.85, 0.30], [0.80, 0.36], [0.76, 0.36], [0.74, 0.31], [0.64, 0.31], [0.62, 0.36], [0, 0.36]], seg), PRESS.x, 0, PRESS.z), '#615b54');
  for (let j = 0; j < 9; j++) { // woven frails: each a coil of cord, pressed a little out of round
    const y = 0.385 + 0.118 * j, r0 = 0.50 - 0.004 * j + 0.018 * (rnd(j, 51) - 0.5), ox = 0.02 * (rnd(j, 52) - 0.5), oz = 0.02 * (rnd(j, 53) - 0.5), n = phone ? 26 : 44;
    for (const [dy, dr] of [[0.022, 0], [0.056, 0.012], [0.090, 0]] as const) bag.add('rope', round(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.283; return v([PRESS.x + ox + (r0 + dr) * Math.cos(a), y + dy + 0.006 * Math.sin(a * 3 + j), PRESS.z + oz + (r0 + dr) * Math.sin(a)]); }), 0.022, 6), j % 3 === 1 ? '#a98a58' : '#c9a96f');
    bag.add('plain', put(new THREE.CylinderGeometry(r0 - 0.01, r0 - 0.01, 0.105, n), [PRESS.x + ox, y + 0.055, PRESS.z + oz]), '#6b5836');
  }
  bag.add('plank', box(PRESS.x - 0.36, PRESS.x + 0.36, 1.445, 1.535, PRESS.z - 0.30, PRESS.z + 0.30), '#7a5430');
  // the spout, and the jar sunk in the ground for the oil
  cut.add('plain', put(new THREE.BoxGeometry(0.34, 0.10, 0.17), [PRESS.x + 0.52, 0.28, PRESS.z + 0.80], [0.12, -0.5, 0]), '#5d5750');
  bag.add('plain', at(turned([[0, 0.02], [0.17, 0.03], [0.22, 0.14], [0.20, 0.24], [0.215, 0.27], [0.19, 0.27], [0.18, 0.20], [0, 0.18]], 18), PRESS.x + 0.66, 0, PRESS.z + 1.05), '#a9633c'); bag.add('plain', at(new THREE.CircleGeometry(0.18, 16).rotateX(-Math.PI / 2), PRESS.x + 0.66, 0.212, PRESS.z + 1.05), '#7c7420');
  for (const [x, y] of [[-9.62, 0.34], [-9.26, 0.30]] as const) {
    cut.add('plain', at(drum([[0.03, 0], [0.19, 0.01], [0.225, 0.07], [0.215, 0.40], [0.15, 0.47], [0.05, 0.47]], phone ? 9 : 13), x, y, -2), '#605a53');
    for (const s of [-1, 1]) bag.add('rope', round(hang([x + 0.05 * s, y + 0.44, -2 + 0.03 * s], [x + 0.02 * s, 1.62, -2 + 0.13 * s], 0.01, 3), 0.014, 5)); bag.add('rope', round(Array.from({ length: 29 }, (_, i) => { const a = i * 0.9; return v([x + 0.0028 * (i - 14), 1.575 + 0.145 * Math.sin(a), -2.01 + 0.145 * Math.cos(a)]); }), 0.014, 4));
  }
  solids.push(new THREE.Box3(new THREE.Vector3(-13.25, 0, -2.3), new THREE.Vector3(-9.0, 1.9, -1.7)), new THREE.Box3(new THREE.Vector3(-12.36, 0, -2.86), new THREE.Vector3(-10.64, 1.5, -1.14)));
}
