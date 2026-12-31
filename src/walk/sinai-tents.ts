// The tents of the camp before the mountain (Ex 19:2). That Israel camped there is written; how a tent looked is not. These are the long low
// goats'-hair tents of the desert (the cloth the text names for the tabernacle's own tent, Ex 26:7): strips sewn together, hung over poles,
// sagging between them and held out by ropes. Four shapes, none with a straight eave. Each is worked out in a box one metre each way
// (+x its length, the open front on +z) and costs no more triangles than the one plain tent it took the place of.
import * as THREE from 'three';

export interface TentForm {
  /** the poles along the ridge: where (0 to 1 of the length) and how high */
  ridge: readonly (readonly [number, number])[];
  /** how deep the cloth hangs between two poles */
  sag: number;
  /** the height of the front edge at a pole, and of the back edge before it drops to the ground */
  front: number; back: number;
  /** where the ridge lies from back (0) to front (1) */
  mid: number;
  /** the part of the front that is curtained off, from and to */
  curtain: readonly [number, number];
}
export const TENTS: readonly TentForm[] = [
  { ridge: [[0.04, 0.84], [0.36, 1], [0.68, 0.97], [0.97, 0.8]], sag: 0.10, front: 0.66, back: 0.40, mid: 0.52, curtain: [0.0, 0.38] },
  { ridge: [[0.0, 0.62], [0.30, 1.08], [0.74, 1.02], [1, 0.58]], sag: 0.15, front: 0.56, back: 0.30, mid: 0.50, curtain: [0.62, 1.0] },
  { ridge: [[0.03, 0.90], [0.5, 0.98], [0.97, 0.92]], sag: 0.13, front: 0.86, back: 0.22, mid: 0.70, curtain: [0.0, 0.30] },          // a lean-to, high in front
  { ridge: [[0.0, 0.46], [0.50, 1.18], [1, 0.50]], sag: 0.12, front: 0.50, back: 0.26, mid: 0.48, curtain: [0.60, 1.0] },            // one tall pole in the middle
];

/** Height of the ridge at u, and how far u is from a pole (0 at one, 1 half way between two). */
function ridgeAt(f: TentForm, u: number): [number, number] {
  const R = f.ridge; let i = 0; while (i < R.length - 2 && u > R[i + 1]![0]) i++;
  const [a, ha] = R[i]!, [b, hb] = R[i + 1]!, t = THREE.MathUtils.clamp((u - a) / (b - a), 0, 1), between = 4 * t * (1 - t);
  return [ha + (hb - ha) * t - f.sag * between, between];
}
/** A point of the roof: u along the tent, v from the back edge (0) to the front edge (1). */
export function roofAt(f: TentForm, u: number, v: number): THREE.Vector3 {
  const [top, between] = ridgeAt(f, u), front = v > f.mid, t = front ? (v - f.mid) / (1 - f.mid) : (f.mid - v) / f.mid, edge = front ? f.front : f.back;
  // it hangs in a curve from the ridge to the edge, and the edge itself hangs between the ropes: lower there, and drawn in
  const y = top + (edge * (0.90 + 0.10 * top) - top) * t - 0.16 * (top - edge) * Math.sin(Math.PI * t) * (0.6 + 0.4 * between) - 0.09 * between * t * t;
  const end = (u - 0.5) * 2, out = 1 + 0.10 * t * t * Math.abs(end) - 0.07 * between * t * t;       // the corners are pulled out by their ropes
  return new THREE.Vector3((u - 0.5) * (1 + 0.07 * t * t - 0.05 * (1 - t) * Math.abs(end)), Math.max(0.06, y), (front ? t : -t) * 0.5 * out + (f.mid - 0.5) * 0.30 * (1 - t));
}

/** One tent. `along` is the number of steps from end to end, `rows` from back to front. The colours are the strips of the cloth. */
export function tentForm(f: TentForm, along: number, rows: number): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], strip = [0.9, 0.58, 1.12, 0.66, 1.45, 0.62, 1.05, 0.6];
  const put = (p: THREE.Vector3 | [number, number, number], c: number) => { const [x, y, z] = Array.isArray(p) ? p : [p.x, p.y, p.z]; pos.push(x, y, z); col.push(c, c, c); return pos.length / 3 - 1; };
  // the steps fall on the poles, so that every peak is there however few they are
  const more = Math.max(0, along + 1 - f.ridge.length), us = [...new Set([...f.ridge.map(([u]) => u), ...Array.from({ length: more }, (_, i) => (i + 0.5) / more)])].sort((a, b) => a - b);
  us[0] = Math.min(us[0]!, 0); us[us.length - 1] = Math.max(us[us.length - 1]!, 1);
  const vs = Array.from({ length: rows + 1 }, (_, j) => j / rows); { let k = 1; for (let j = 1; j < rows; j++) if (Math.abs(vs[j]! - f.mid) < Math.abs(vs[k]! - f.mid)) k = j; vs[k] = f.mid; }
  const roof = us.map((u) => vs.map((v, j) => put(roofAt(f, u, v), strip[j % strip.length]!)));
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j < rows; j++) { const a = roof[i]![j]!, b = roof[i + 1]![j]!, c = roof[i]![j + 1]!, d = roof[i + 1]![j + 1]!; idx.push(a, c, b, b, c, d); }
  // the back cloth, from the back edge to the ground
  let lb = -1, lg = -1;
  us.forEach((u, i) => { if (along > 4 && i % 2 && i !== us.length - 1) return; const e = roofAt(f, u, 0), b = put(e, 0.72), g = put([e.x * 1.03, 0, e.z - 0.05], 0.62); if (lb >= 0) idx.push(lb, b, lg, b, g, lg); lb = b; lg = g; });
  // the two ends: a cloth from the end of the roof to the ground
  for (const s of [0, 1]) {
    const edge = vs.map((v) => roofAt(f, s, v)), foot = put([edge[Math.floor(rows / 2)]!.x * 1.10, 0, 0.02], 0.66), ring = [put([edge[0]!.x * 1.02, 0, edge[0]!.z - 0.05], 0.62), ...edge.map((p, j) => put(p, 0.86 - 0.04 * (j % 2))), put([edge[rows]!.x * 1.03, 0, edge[rows]!.z * 0.86], 0.62)];
    for (let j = 0; j + 1 < ring.length; j++) { if (s) idx.push(foot, ring[j]!, ring[j + 1]!); else idx.push(foot, ring[j + 1]!, ring[j]!); }
  }
  // a curtain across part of the front, a little behind its edge, and the dark inside
  const [c0, c1] = f.curtain, cu = [c0, (c0 + c1) / 2, c1].map((u, i) => { const e = roofAt(f, u, 1); return [put([e.x * 0.99, e.y, e.z - 0.02], 0.92), put([e.x * 0.99, 0, e.z - 0.02 - (i === 1 ? 0.07 : 0)], 0.70)] as const; });
  for (let i = 0; i < 2; i++) { const [a, b] = cu[i]!, [c, d] = cu[i + 1]!; idx.push(a, b, c, c, b, d); }
  const dark = [[-0.49, 0.01, 0.24], [0.49, 0.01, 0.24], [0.47, f.front * 0.9, 0.02], [-0.47, f.front * 0.9, 0.02]].map((p, i) => put(p as [number, number, number], i < 2 ? 0.42 : 0.14)); idx.push(dark[0]!, dark[1]!, dark[3]!, dark[1]!, dark[2]!, dark[3]!);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Undyed goats' hair as it is: black-brown, dark brown, grey, and an older tent bleached by the sun. Multiplied into the cloth's own colour, which is very dark and red. */
export const CLOTH: readonly (readonly [number, number, number])[] = [[0.6, 0.72, 0.86], [1.4, 1.42, 1.42], [2.3, 3.0, 3.7], [1.9, 1.75, 1.55], [4.8, 5.9, 6.4], [3.3, 3.5, 3.2]];
