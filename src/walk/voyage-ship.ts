// The ship of Acts 27: her skin of planks on frames, her decks and hold, the house, the mast and the yard, the steering oars, the gear that the
// chapter names - anchors, boat, ropes, tackle, foresail - and what the waves did to her stern (27:41). Everything is built from the lines in
// voyage-plan.ts. What is written of her is few things; the rest follows the great grain ships of that time, and the page says so.
import * as THREE from 'three';
import { Bag, beam, box, curve, hang, jar, put, round, sack, sheet, shipStuffs, turned, v, type V3 } from './voyage-kit.ts';
import { BOAT, BREAD, deck, ENDS, FORE, girth, half, HATCH, HOLD, HOUSE, inside, KEEL, MAST, N, rail, rnd, STAIR, stem, STEPS, sternpost } from './voyage-plan.ts';
import type { WalkState } from './voyage-states.ts';

const ss = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
const OAK = '#a5773f', PALE = '#b99563', DARK = '#6d4a2a', RED = '#8c3a24', ROPE = '#c9b48a', LEAD = '#6e7276', CLAY = '#b5714a', WHEAT = '#cf9f49', LOAF = '#b9803e';
const CUT = -7;   // aft of this the planking is made twice: whole, and as the waves left it

/** how high each strake's edge runs, 0 at the keel to 1 at the rail: planks of one breadth amidships, narrower toward the ends */
const STRAKES = 34, EDGE = (() => {
  const pts: [number, number][] = [[0, 0]]; let len = 0, z0 = girth(KEEL), y0 = KEEL; const top = rail(0);
  for (let i = 1; i <= 400; i++) { const y = KEEL + (top - KEEL) * i / 400, z = girth(y); len += Math.hypot(z - z0, y - y0); pts.push([len, i / 400]); z0 = z; y0 = y; }
  return Array.from({ length: STRAKES + 1 }, (_, j) => { const w = len * j / STRAKES; let k = 0; while (k < pts.length - 1 && pts[k]![0] < w) k++; return pts[k]![1]; });
})();
/** the last strake that is pitched: it runs a little above the water amidships and rises with the planks to both ends */
const PITCH = EDGE.findIndex((e) => KEEL + (rail(0) - KEEL) * e > 0.55);
const edgeY = (j: number, x: number) => KEEL + (rail(x) - KEEL) * EDGE[j]!;
/** the way the skin faces */
const faces = (x: number, y: number, s: number): V3 => { const e = 0.12, a = Math.max(-6, Math.min(6, (half(x + e, y) - half(x - e, y)) / (2 * e))), b = Math.max(-9, Math.min(9, (half(x, y + e) - half(x, y - e)) / (2 * e))), l = Math.hypot(a, b, 1); return [-a / l, -b / l, s / l]; };
const skin = (x: number, y: number, s: number, off = 0): THREE.Vector3 => { const n = faces(x, y, s); return new THREE.Vector3(x + n[0] * off, y + n[1] * off, s * Math.max(half(x, y), 0.05) + n[2] * off); };
/** a point of the skin by its place between the ends, so that a strake runs out on the curved stem and not short of it */
const place = (u: number, j: number, aft: boolean) => { let x = aft ? lerp(-20, CUT, u) : lerp(CUT, 20, u), y = edgeY(j, x); for (let k = 0; k < 3; k++) { x = aft ? lerp(sternpost(y), CUT, u) : lerp(CUT, stem(y), u); y = edgeY(j, x); } return [x, y] as const; };
/** where the waves have broken each strake off (27:41); the low ones hold on longest */
export const torn = (j: number, s: number) => { const low = 1 - j / STRAKES, run = Math.floor((j + (s > 0 ? 1 : 0)) / 3); return CUT - 0.5 - 5.2 * low ** 1.3 - 4.4 * rnd(run, s > 0 ? 3 : 4) * (0.35 + low) - 1.1 * rnd(j, s > 0 ? 5 : 6); };

function strakes(bag: Bag, phone: boolean, aft: boolean, broken: boolean, s: number) {
  const nx = aft ? (phone ? 16 : 26) : phone ? 26 : 46;
  const tone = (y: number, _x: number, j: number): V3 => {
    if (j <= PITCH) return [0, 0, 0];                 // pitched, plank by plank
    const c = new THREE.Color(j > STRAKES - 3 ? RED : OAK), wet = 0.72 + 0.28 * ss(y, 0.7, 2.4), k = wet * (0.90 + 0.20 * rnd(j, 8)); return [c.r * k, c.g * k, c.b * k];
  };
  const skinOf = (inner: boolean) => {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
    for (let j = 0; j < STRAKES; j++) {
      const base = pos.length / 3, from = broken ? torn(j, s) : 0;
      for (let i = 0; i <= nx; i++) for (const e of [0, 1]) {
        let [x, y] = place(aft && !broken ? (i / nx) ** 1.35 : aft ? i / nx : 1 - (1 - i / nx) ** 1.35, j + e, aft);
        if (broken) { x = lerp(from - 0.35 * e * rnd(j, 12), CUT, i / nx); y = edgeY(j + e, x); }
        const n = faces(x, y, s), off = inner ? -0.13 : 0, z = Math.max(half(x, y), 0.02); pos.push(x + n[0] * off * 0.6, y, s * Math.max(0.01, z + off)); nor.push(...(inner ? n.map((q) => -q) : n)); uv.push(x + 40, j + e + (s > 0 ? 100 : 0));
        if (inner) { const c = new THREE.Color(PALE), k = (0.50 + 0.5 * ss(y, deck(x) - 0.1, deck(x) + 0.8)) * (y < deck(x) - 0.2 ? 0.8 : 1); col.push(c.r * k, c.g * k, c.b * k); } else col.push(...tone(edgeY(j, x) + 0.01, x, j));
        if (i && e) { const k = base + i * 2 + 1, q = [k - 3, k - 1, k - 2, k - 2, k - 1, k]; idx.push(...((s > 0) !== inner ? q : [q[0]!, q[2]!, q[1]!, q[3]!, q[5]!, q[4]!])); }
      }
    }
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(idx); bag.add('plank', g, (_x, _y, _z, i) => [col[i * 3]!, col[i * 3 + 1]!, col[i * 3 + 2]!]);
  };
  skinOf(false); skinOf(true);
  // two wales, doubled timbers that belt her, the cap on the rail, and the ends of the beams that come through her sides
  const x0 = (h: number) => broken ? torn(STRAKES - 2, s) + h : aft ? -21.6 : CUT, x1 = aft ? CUT : 20.6, n = aft ? 12 : 22, xs = (h: number) => Array.from({ length: n + 1 }, (_, i) => lerp(x0(h), x1, i / n));
  const clampX = (x: number, y: number) => Math.max(sternpost(y) + 0.05, Math.min(stem(y) - 0.05, x));
  for (const [drop, h, t, r] of [[2.25, 0.34, 0.30, 0], [1.38, 0.26, 0.24, 0.8]] as const) bag.add('beam', beam(xs(r).map((x) => { const y = rail(x) - drop; return skin(clampX(x, y), y, s, 0.07); }), t, h), DARK);
  bag.add('beam', beam(xs(0.3).map((x) => { const y = rail(x), q = skin(clampX(x, y), y - 0.02, s, -0.06); q.y = y + 0.05; return q; }), 0.38, 0.15), RED);
  for (let x = aft ? -17.2 : -5.2; x < (aft ? CUT : 16.5); x += 2.4) { if (broken && x < torn(28, s) + 0.6) continue; const y = rail(x) - 1.82, a = skin(x, y, s, 0.30); bag.add('beam', box(a.x - 0.15, a.x + 0.15, y - 0.15, y + 0.15, a.z - 0.22, a.z + 0.22), PALE); }
}

/** frames and deck beams, from `x0` to `x1` */
function ribs(bag: Bag, x0: number, x1: number, phone: boolean, ruin = false) {
  for (let x = x0, i = 0; x <= x1; x += phone ? 1.35 : 0.9, i++) for (const s of [-1, 1]) {
    const top = ruin ? lerp(KEEL + 1.4, rail(x) - 0.2, Math.min(1, (0.25 + 0.75 * ss(x, -17, -9)) * (0.55 + 0.6 * rnd(i, s + 21)))) : rail(x) - 0.03, way: THREE.Vector3[] = [], n = 9;
    for (let k = 0; k <= n; k++) { const y = lerp(KEEL + 0.12, top, (k / n) ** 1.3); way.push(new THREE.Vector3(x, y, s * Math.max(0.02, half(x, y) - 0.25))); }
    bag.add('beam', beam(way, 0.20, 0.17, new THREE.Vector3(1, 0, 0)), ruin ? OAK : PALE, ruin ? 0.8 : 0.62);
  }
}

function decks(bag: Bag, broken: boolean) {
  const x0 = broken ? CUT : ENDS.stern, w = 0.27, wide = (x: number) => inside(x, deck(x)) + 0.22, C = new THREE.Color(PALE), tone = (x: number, _y: number, z: number): V3 => { const edge = 0.62 + 0.38 * ss(wide(x) - Math.abs(z), 0, 0.7), k = edge * (0.92 + 0.10 * N(x / 2.6, z / 2.1, 4)); return [C.r * k, C.g * k, C.b * k]; };
  for (const under of [false, true]) {
    const lay = (a: number, b: number, from: (x: number) => number, to: (x: number) => number) => { const n = Math.max(1, Math.round((b - a) / 0.8)); bag.add('plank', sheet(n, 4, (u, q) => { const x = lerp(a, b, u); return [x, deck(x) - (under ? 0.12 : 0), lerp(from(x), to(x), q)]; }, (u, q) => { const x = lerp(a, b, u); return [x + 60, lerp(from(x), to(x), q) / w + 200]; }, under), under ? '#5b4429' : tone); };
    lay(x0, HATCH.x0, (x) => -wide(x), wide); lay(HATCH.x1, ENDS.bow, (x) => -wide(x), wide); lay(HATCH.x0, HATCH.x1, (x) => -wide(x), () => -HATCH.z); lay(HATCH.x0, HATCH.x1, () => HATCH.z, wide);
  }
  if (broken) for (let i = 0; i < 38; i++) { const z = (i - 19) * w, x = CUT; if (Math.abs(z) > wide(x)) continue; const l = 0.2 + 2.6 * rnd(Math.floor(i / 2), 31) ** 1.6 + 0.5 * rnd(i, 32); bag.add('beam', put(box(-l, 0, -0.1, 0, z + 0.02, z + w - 0.02), [x, deck(x), 0], [0, 0, 0.10 * rnd(i, 33)]), PALE, 0.75); }
  for (let x = broken ? -6.6 : -18.6; x < 18; x += 1.55) { const y = deck(x) - 0.27, r = half(x, y) - 0.1; if (x > HATCH.x0 && x < HATCH.x1) { bag.add('beam', box(x - 0.13, x + 0.13, y - 0.16, y + 0.15, -r, -HATCH.z), DARK); bag.add('beam', box(x - 0.13, x + 0.13, y - 0.16, y + 0.15, HATCH.z, r), DARK); } else bag.add('beam', box(x - 0.13, x + 0.13, y - 0.16, y + 0.15, -r, r), DARK); }
  // the coaming of the hatch, and the stair down through it
  const y = deck(-4), h = HATCH; bag.add('beam', box(h.x0 - 0.12, h.x0, y - 0.35, y + 0.42, -h.z - 0.13, h.z + 0.13), OAK); for (const s of [-1, 1]) bag.add('beam', box(h.x0, h.x1, y - 0.35, y + 0.42, s * (h.z + 0.065) - 0.065, s * (h.z + 0.065) + 0.065), OAK); bag.add('beam', box(h.x1, h.x1 + 0.12, y - 0.35, y + 0.42, STAIR.z1 + 0.03, h.z + 0.13), OAK);
  const top = deck(STAIR.x), step = (top - HOLD.floor) / STAIR.steps; for (let i = 1; i < STAIR.steps; i++) { const x = STAIR.x - (i + 0.5) * STAIR.tread, yy = top - step * i; bag.add('beam', box(x - 0.17, x + 0.17, yy - 0.05, yy, STAIR.z0 + 0.04, STAIR.z1 - 0.04), PALE); }
  for (const z of [STAIR.z0, STAIR.z1]) bag.add('beam', beam([v([STAIR.x, top - 0.16, z]), v([STAIR.x - STAIR.steps * STAIR.tread, HOLD.floor - 0.02, z])], 0.07, 0.30), OAK);
}

function posts(bag: Bag, phone: boolean, part: 'bow' | 'stern') {
  if (part === 'bow') {
    const ys = [-3.5, -2.6, -1.4, 0, 1.6, 3.4, 5.2, 6.8, 7.9, 8.6]; bag.add('beam', beam(ys.map((y) => new THREE.Vector3(stem(y) + 0.05, y, 0)), 0.34, (k) => 0.62 - 0.16 * k, new THREE.Vector3(1, 0, 0)), DARK);
    bag.add('beam', put(box(-0.3, 0.3, -0.24, 0.24, -0.27, 0.27), [stem(8.6) + 0.1, 8.74, 0], [0, 0, 0.5]), RED); bag.add('beam', box(CUT, 12.4, KEEL - 0.42, KEEL + 0.06, -0.19, 0.19), '#1c1512'); return;
  }
  const ys = [-3.5, -2.6, -1.2, 0.4, 2.2, 4.2, 6.2, 7.8]; bag.add('beam', beam(ys.map((y) => new THREE.Vector3(sternpost(y) - 0.05, y, 0)), 0.38, 0.66, new THREE.Vector3(1, 0, 0)), DARK);
  // the stern runs up into the neck of a goose that looks forward over the ship: such ships are drawn so
  const neck = curve([[-22.42, 7.1, 0], [-23.0, 8.7, 0], [-22.95, 10.1, 0], [-22.15, 10.95, 0], [-21.35, 10.75, 0], [-21.05, 10.25, 0]], phone ? 14 : 24); bag.add('beam', round(neck, (k) => 0.33 - 0.19 * ss(k, 0, 0.8), phone ? 8 : 12), '#d6b27a');
  bag.add('beam', put(new THREE.SphereGeometry(0.21, phone ? 8 : 12, phone ? 6 : 9), [-21.0, 10.12, 0], [0, 0, -0.95], [1.35, 0.95, 0.85]), '#d6b27a'); bag.add('beam', put(new THREE.ConeGeometry(0.10, 0.46, 7), [-20.72, 9.77, 0], [0, 0, -2.48]), '#7c4a26');
}

function house(bag: Bag) {
  const { x0, x1, half: r, top } = HOUSE, y0 = (x: number) => deck(x) - 0.05;
  const wall = (a: V3, b: V3, flip: boolean) => bag.add('plank', sheet(1, 1, (u, w) => { const x = lerp(a[0], b[0], u), z = lerp(a[2], b[2], u), lo = y0(x); return [x, lerp(lo, top - 0.12, w), z]; }, (u, w) => [w * 2.7 + a[0], u * Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.3 + 300], flip), '#9a7347');
  wall([x1, 0, -r], [x1, 0, r], true); wall([x0, 0, -r], [x0, 0, r], false); wall([x0, 0, r], [x1, 0, r], false); wall([x0, 0, -r], [x1, 0, -r], true);
  for (const x of [x0, x1]) for (const s of [-1, 1]) bag.add('beam', box(x - 0.1, x + 0.1, y0(x) - 0.1, top - 0.05, s * r - 0.1, s * r + 0.1), DARK);
  bag.add('beam', box(x0 - 0.35, x1 + 0.3, top - 0.17, top, -r - 0.28, r + 0.28), PALE); bag.add('plank', sheet(6, 1, (u, w) => [lerp(x0 - 0.35, x1 + 0.3, u), top + 0.004, lerp(-r - 0.28, r + 0.28, w)], (u, w) => [u * 6, w * 18 + 400]), PALE);
  // a door and two shuttered openings in front, one on each side
  const y = y0(x1); bag.add('beam', box(x1, x1 + 0.05, y, y + 1.75, -0.95, -0.15), '#3a2a1b'); for (const z of [-0.95, -0.15]) bag.add('beam', box(x1, x1 + 0.10, y, y + 1.85, z - 0.06, z + 0.06), DARK); bag.add('beam', box(x1, x1 + 0.10, y + 1.75, y + 1.87, -1.01, -0.09), DARK);
  for (const s of [-1, 1]) for (const x of [-16.2, -14.2]) { bag.add('beam', box(x - 0.36, x + 0.36, 5.15, 5.75, s * r - 0.05, s * r + 0.05), '#33251a'); bag.add('beam', box(x - 0.42, x + 0.42, 5.75, 5.83, s * r - 0.09, s * r + 0.09), DARK); }
  // the low rail round the roof
  const post = (x: number, z: number) => bag.add('beam', box(x - 0.045, x + 0.045, top, top + 0.86, z - 0.045, z + 0.045), OAK); for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 5) for (const s of [-1, 1]) post(x, s * (r - 0.05)); for (const z of [-1.2, 0]) { post(x0, z); post(x1, z); } post(x0, 1.2);
  for (const h of [0.45, 0.86]) { for (const s of [-1, 1]) bag.add('beam', box(x0, x1, top + h - 0.035, top + h + 0.035, s * (r - 0.05) - 0.035, s * (r - 0.05) + 0.035), OAK); bag.add('beam', box(x0 - 0.03, x0 + 0.03, top + h - 0.035, top + h + 0.035, -r, r), OAK); bag.add('beam', box(x1 - 0.03, x1 + 0.03, top + h - 0.035, top + h + 0.035, -r, STEPS.z0), OAK); }
  const yy = deck(STEPS.x), h = (top - yy) / STEPS.n; for (let i = 1; i < STEPS.n; i++) { const x = STEPS.x + (STEPS.n - i + 0.5) * STEPS.tread; bag.add('beam', box(x - 0.16, x + 0.16, yy + h * i - 0.05, yy + h * i, STEPS.z0 + 0.05, STEPS.z1 - 0.05), PALE); }
  for (const z of [STEPS.z0 + 0.02, STEPS.z1 - 0.02]) bag.add('beam', beam([v([STEPS.x + STEPS.n * STEPS.tread + 0.15, yy, z]), v([STEPS.x, top - 0.05, z])], 0.07, 0.24), OAK);
}

/** the two great steering oars at the quarters, and the bars by which one man turns them (27:40) */
function oars(bag: Bag, lifted: boolean) {
  for (const s of [-1, 1]) {
    const y = 4.5, x = -17.4, z = half(x, y) + 0.42, head = new THREE.Vector3(-15.9, 7.75, s * (z - 0.05)), foot = lifted ? new THREE.Vector3(-22.6, 2.1, s * (z + 0.2)) : new THREE.Vector3(-20.1, -2.3, s * (z + 0.1)), way = [0, 0.3, 0.6, 1].map((k) => head.clone().lerp(foot, k)); bag.add('beam', round(way, (k) => 0.12 + 0.05 * Math.sin(k * 3), 7, true), OAK);
    const d = foot.clone().sub(head).normalize(), side = new THREE.Vector3(-d.y, d.x, 0).normalize(), blade = [0.60, 0.68, 0.86, 1.02].map((k) => head.clone().lerp(foot, k)); bag.add('beam', beam(blade, 0.10, (k) => 0.5 + 0.85 * Math.sin(Math.min(1, k * 1.25) * 1.7), side), DARK);
    bag.add('beam', box(x - 0.7, x + 0.6, 5.0, 5.45, s * (z - 0.5) - 0.32, s * (z - 0.5) + 0.32), OAK); bag.add('beam', beam([head.clone().setY(7.62), new THREE.Vector3(-15.4, 7.72, s * 0.95)], 0.08, 0.08), PALE);
    bag.add('rope', round(hang([-17.3, 5.5, s * (z - 0.1)], [-17.9, 3.6, s * (z + 0.1)], 0.1, 4), 0.03, 5), ROPE);
  }
}

function mast(bag: Bag, phone: boolean) {
  const n = phone ? 8 : 12, m = MAST; bag.add('beam', round([v([m.x, KEEL + 0.2, 0]), v([m.x, 8, 0]), v([m.x, 17, 0]), v([m.x - 0.05, m.y, 0])], (k) => 0.37 - 0.17 * k, n, true), OAK);
  for (const y of [5, 7.4, 9.8, 12.2, 14.6, 17]) bag.add('rope', put(new THREE.CylinderGeometry(0.36 - (y - 4) * 0.008, 0.365 - (y - 4) * 0.008, 0.30, n, 1, true), [m.x, y, 0]), ROPE, 0.85);
  bag.add('beam', box(m.x - 0.55, m.x + 0.55, deck(m.x) - 0.02, deck(m.x) + 0.16, -0.55, 0.55), DARK); bag.add('beam', box(m.x - 0.30, m.x + 0.36, 21.6, 22.3, -0.22, 0.22), DARK);
  const f = FORE; bag.add('beam', round([v([f.x, deck(f.x) - 0.5, 0]), v([f.tx, f.ty, 0])], (k) => 0.21 - 0.08 * k, n, true), OAK);
  // stays and shrouds: they hold the mast whatever the sail is doing
  const rope = (a: V3, b: V3, drop: number, r = 0.034) => bag.add('rope', round(hang(a, b, drop, phone ? 4 : 7), r, phone ? 4 : 5), ROPE);
  rope([m.x + 0.1, 21.8, 0], [21.6, 7.6, 0], 0.35, 0.05); rope([f.tx, f.ty - 0.2, 0], [22.0, 7.9, 0], 0.1);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = m.x - 3.4 + i * 1.15, y = rail(x) + 0.55, z = s * (half(x, rail(x)) + 0.02); rope([m.x, 21.6 - 0.12 * i, s * 0.18], [x, y, z], 0.12); bag.add('beam', put(new THREE.CylinderGeometry(0.10, 0.10, 0.09, 8), [x, y, z], [1.3, 0, 0]), DARK); rope([x, y, z], [x, rail(x) - 0.75, z + s * 0.12], 0, 0.05); }
}
const backstays = (bag: Bag, phone: boolean) => { for (const s of [-1, 1]) for (const x of [-11, -14.5]) bag.add('rope', round(hang([MAST.x - 0.1, 21.5, s * 0.12], [x, rail(x) + 0.1, s * half(x, rail(x))], 0.35, phone ? 4 : 7), 0.036, phone ? 4 : 5), ROPE); };

/** the yard with its sail drawn up to it in folds, as in harbour; or lowered, its sail bundled and lashed (27:17) */
function yard(bag: Bag, phone: boolean, y: number, turn: number, tilt: number, bundled: boolean) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(MAST.x + 0.48, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), L = 13.2, seg = phone ? 48 : 88;
  bag.add('beam', round([-1, -0.5, 0, 0.5, 1].map((k) => v([0, 0, k * L])), (k) => 0.11 + 0.13 * Math.sin(k * Math.PI), phone ? 7 : 10, true).applyMatrix4(m), OAK);
  for (const k of [-0.3, 0.3]) bag.add('rope', put(new THREE.CylinderGeometry(0.25, 0.25, 0.34, 9, 1, true), [0, 0, k * L * 0.3], [Math.PI / 2, 0, 0]).applyMatrix4(m), ROPE);
  const gore = 1.55, folds = phone ? 5 : 9;
  // each fold hangs between two of the lines that drew the sail up
  bag.add('sail', sheet(seg, folds, (u, w) => {
    const z = lerp(-L + 0.7, L - 0.7, u), c = (z / gore) % 1, k = Math.abs(((c + 1) % 1) - 0.5) * 2, swag = (1 - k * k), end = 1 - 0.55 * Math.abs(z / L) ** 3;
    if (bundled) { const a = w * 6.283, r = (0.34 + 0.13 * swag) * end * (1 + 0.12 * N(z * 2.1, a * 1.1, 3)); return [0.06 + r * Math.cos(a) * 1.05, -0.24 - 0.10 * swag + r * Math.sin(a) * 0.95, z]; }
    const drop = (0.55 + 1.55 * swag) * end, puff = Math.sin(w * Math.PI) * (0.30 + 0.34 * swag); return [0.10 + puff + 0.09 * Math.sin(w * 15 + z * 5) * w, -0.18 - drop * w + 0.10 * N(z * 3, w * 4, 5), z + (k - 0.5) * 0.10 * Math.sin(w * 9)];
  }).applyMatrix4(m), (_x, _y, _z, i) => { const w = (i % (folds + 1)) / folds, q = 0.74 + 0.22 * Math.sin(w * 11) * (bundled ? 0.5 : 0.7) + (bundled ? 0 : 0.06 * w); return [0.92 * q, 0.90 * q, 0.86 * q]; });
  bag.add('sail', put(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 6), [0, 0, 0]).applyMatrix4(m), '#ffffff');
  for (let z = -L + 1.2; z < L - 1; z += gore) bag.add('rope', put(new THREE.TorusGeometry(bundled ? 0.47 : 0.24, 0.022, 4, 10), [0.05, bundled ? -0.22 : -0.02, z], [0, 0, 0]).applyMatrix4(m), ROPE);
  // the lines: lifts from the masthead, braces from the yard's ends to the stern, the halyard down to the deck
  const at = (z: number) => { const p = new THREE.Vector3(0, 0.1, z).applyMatrix4(m); return [p.x, p.y, p.z] as V3; }, n = phone ? 4 : 8, r = phone ? 4 : 5;
  for (const s of [-1, 1]) { for (const k of [0.36, 0.72, 0.98]) if (y > 15 || k > 0.9) bag.add('rope', round(hang(at(s * L * k), [MAST.x + 0.1, 22, s * 0.1], 0.25, n), 0.026, r), ROPE); bag.add('rope', round(hang(at(s * L * 0.97), [-12.6, rail(-12.6) + 0.1, s * half(-12.6, 5)], y > 15 ? 0.7 : 0.3, n), 0.028, r), ROPE); }
  bag.add('rope', round(hang([MAST.x + 0.42, 21.9, 0], [MAST.x + 0.5, y + 0.2, 0], 0, 2), 0.05, r), ROPE); for (const z of [-0.2, 0.2]) bag.add('rope', round(hang([MAST.x - 0.35, 21.7, z], [MAST.x - 0.5, deck(0) + 0.5, z * 3], 0, 2), 0.035, r), ROPE);
}
/** the small sail over the bow: furled, or drawn up to the wind (27:40) */
function foresail(bag: Bag, phone: boolean, set: boolean) {
  const top = v([FORE.x + (FORE.tx - FORE.x) * 0.92 + 0.35, FORE.ty * 0.93, 0]), L = 4.1, n = phone ? 10 : 18; bag.add('beam', round([-1, 0, 1].map((k) => v([top.x, top.y, k * L])), (k) => 0.06 + 0.05 * Math.sin(k * Math.PI), 7, true), OAK);
  const tone = (_x: number, _y: number, z: number): V3 => { const q = 0.88 + 0.07 * Math.cos(z / 1.02 * 6.283); return [q, q * 0.985, q * 0.95]; };
  if (set) {
    const at = (u: number, w: number): V3 => { const z = lerp(-L + 0.1, L - 0.1, u), belly = 1.65 * Math.sin(Math.min(1, w * 1.06) * Math.PI) ** 0.8 * (1 - (z / L) ** 2 * 0.45) + 0.55 * w; return [top.x + 0.1 + belly, top.y - 0.08 - 5.1 * w - 0.12 * Math.sin(u * Math.PI) * w, z * (1 + 0.03 * w)]; };
    bag.add('sail', sheet(n * 2, n, at), tone); for (let i = 0; i <= 6; i++) bag.add('rope', round(Array.from({ length: 9 }, (_, k) => { const p = v(at(i / 6, k / 8)); p.x += 0.03; return p; }), 0.018, 4), ROPE); for (const w of [0.33, 0.66, 1]) bag.add('rope', round(Array.from({ length: 13 }, (_, k) => { const p = v(at(k / 12, w)); p.x += 0.02; return p; }), w === 1 ? 0.034 : 0.016, 4), ROPE);
    for (const s of [0, 1]) { const p = at(s, 1); bag.add('rope', round(hang(p, [12.5, rail(12.5), (s ? 1 : -1) * half(12.5, 5)], 0.15, 5), 0.03, 4), ROPE); }
  } else bag.add('sail', sheet(n * 2, 7, (u, w) => { const z = lerp(-L + 0.3, L - 0.3, u), a = w * 6.283, r = 0.19 + 0.06 * Math.sin(z * 4.1); return [top.x + r * Math.cos(a), top.y - 0.2 + r * Math.sin(a), z]; }), tone);
  for (const s of [-1, 1]) { bag.add('rope', round(hang([top.x, top.y, s * L * 0.95], [FORE.tx, FORE.ty, 0], 0.05, 3), 0.02, 4), ROPE); bag.add('rope', round(hang([top.x, top.y, s * L * 0.95], [6.5, rail(6.5), s * half(6.5, 4.2)], 0.4, 6), 0.022, 4), ROPE); }
}

/** wood and lead: the stock is lead, the arms are wood tipped with metal */
function anchor(bag: Bag, at: V3, turn: V3) {
  const m = new THREE.Matrix4().compose(v(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')), new THREE.Vector3(1, 1, 1)), add = (g: THREE.BufferGeometry, s: 'beam' | 'plain', c: string) => bag.add(s, g.applyMatrix4(m), c);
  add(box(-0.10, 0.10, 0, 2.6, -0.09, 0.09), 'beam', OAK); for (const s of [-1, 1]) add(beam([v([0, 0.05, 0]), v([s * 0.45, 0.22, 0]), v([s * 0.82, 0.62, 0])], 0.13, 0.17, new THREE.Vector3(0, 0, 1)), 'beam', DARK); add(box(-0.1, 0.1, 2.12, 2.36, -0.85, 0.85), 'plain', LEAD); add(new THREE.TorusGeometry(0.13, 0.03, 5, 10).translate(0, 2.7, 0), 'plain', LEAD);
}
function boatShape(phone: boolean): Bag {
  const bag = new Bag(), n = phone ? 12 : 18, h = (x: number, w: number) => 0.92 * Math.max(0, 1 - Math.abs(x / 3) ** 2.6) ** 0.8 * Math.sin(Math.min(1, w * 1.15 + 0.08) * Math.PI / 2) ** 0.8, y = (x: number, w: number) => -0.45 + 0.42 * Math.abs(x / 3) ** 3 * (1 - w) + (0.95 + 0.42 * Math.abs(x / 3) ** 2.4) * w;
  for (const s of [-1, 1]) for (const inner of [false, true]) bag.add('plank', sheet(n, 6, (u, w) => { const x = lerp(-3, 3, u); return [x, y(x, w) + (inner ? 0.03 : 0), s * Math.max(0.02, h(x, w) - (inner ? 0.05 : 0))]; }, (u, w) => [u * 6, w * 6 + 500], (s < 0) !== inner), inner ? PALE : OAK, inner ? 0.7 : 0.9);
  for (const s of [-1, 1]) bag.add('beam', beam(Array.from({ length: n + 1 }, (_, i) => { const x = lerp(-3, 3, i / n); return v([x, y(x, 1), s * h(x, 1)]); }), 0.09, 0.08), DARK); for (const e of [-1, 1]) bag.add('beam', beam([v([e * 2.75, -0.42, 0]), v([e * 3.02, 0.2, 0]), v([e * 3.1, 1.08, 0])], 0.10, 0.16, new THREE.Vector3(1, 0, 0)), DARK);
  for (const x of [-1.5, 0, 1.5]) bag.add('beam', box(x - 0.14, x + 0.14, 0.26, 0.31, -h(x, 0.7), h(x, 0.7)), PALE); for (const s of [-1, 1]) bag.add('beam', put(box(-2.3, 2.3, -0.03, 0.03, -0.03, 0.03), [0.1, 0.38, s * 0.35], [0, 0.03 * s, 0]), PALE); return bag;
}

export function buildShip(phone: boolean, stuffs = shipStuffs(phone)) {
  const root = new THREE.Group(); root.name = 'The ship (27:6; her measure is only likely)';
  const parts: { o: THREE.Group; when: readonly WalkState[] }[] = [], ALL: WalkState[] = ['harbour', 'storm', 'cables', 'night', 'dawn', 'beach'], AFLOAT = ALL.slice(0, 5);
  const part = (name: string, when: readonly WalkState[], fill: (b: Bag) => void) => { const b = new Bag(); fill(b); const o = b.join(name, stuffs); parts.push({ o, when }); root.add(o); return o; };

  part('Hull, before', ALL, (b) => { for (const s of [-1, 1]) strakes(b, phone, false, false, s); posts(b, phone, 'bow'); });
  part('Frames', ALL, (b) => ribs(b, CUT, 17.4, phone));
  part('Hull, the stern', AFLOAT, (b) => { for (const s of [-1, 1]) strakes(b, phone, true, false, s); posts(b, phone, 'stern'); b.add('beam', box(-12.4, CUT, KEEL - 0.42, KEEL + 0.06, -0.19, 0.19), '#1c1512'); ribs(b, -18.6, CUT - 0.5, phone); });
  part('Decks', AFLOAT, (b) => decks(b, false));
  part('The house and the steering oars', AFLOAT, (b) => { house(b); oars(b, false); });
  part('Masts', ALL, (b) => mast(b, phone)); part('Backstays', AFLOAT, (b) => backstays(b, phone));
  part('The yard, its sail drawn up', ['harbour'], (b) => { yard(b, phone, 20.4, 0, 0, false); });
  part('The yard let down (27:17)', ['storm'], (b) => yard(b, phone, 8.4, 0.52, 0.05, true));
  part('The foresail, furled', AFLOAT, (b) => foresail(b, phone, false)); part('The foresail to the wind (27:40)', ['beach'], (b) => foresail(b, phone, true));

  // the hold (27:18, 38): loose wheat behind boards on both sides, sacks, and the jars a crew needs
  part('The hold', AFLOAT, (b) => {
    const h = HOLD, C = new THREE.Color(PALE); b.add('plank', sheet(12, 1, (u, w) => { const x = lerp(h.x0, h.x1, u), r = Math.min(h.half, half(x, h.floor) - 0.2); return [x, h.floor, lerp(-r, r, w)]; }, (u, w) => [u * 20, w * 29 + 600]), PALE, 0.7);
    for (const x of [h.x0, h.x1]) b.add('plank', sheet(2, 9, (u, w) => { const y = lerp(-3.1, deck(x) - 0.1, w), r = Math.max(0.05, half(x, y) - 0.2); return [x, y, lerp(-r, r, u)]; }, (u, w) => [u * 11, w * 20 + 650], x > 0), OAK, 0.6);
    for (const s of [-1, 1]) {
      const zz = s * 1.95; for (let x = h.x0 + 0.6; x < h.x1; x += 2.3) b.add('beam', box(x - 0.09, x + 0.09, h.floor, deck(x) - 0.3, zz - 0.09, zz + 0.09), DARK);
      b.add('plank', sheet(4, 1, (u, w) => [lerp(h.x0, h.x1, u), lerp(h.floor, h.floor + 1.5, w), zz], (u, w) => [u * 20, w * 5 + 700], s > 0), OAK, 0.8); b.add('beam', box(h.x0, h.x1, h.floor + 1.47, h.floor + 1.56, zz - 0.06, zz + 0.06), PALE);
      const g = sheet(phone ? 36 : 70, phone ? 8 : 14, (u, w) => { const x = lerp(h.x0, h.x1, u), z = lerp(1.93, Math.min(5.6, half(x, h.floor + 1.0) - 0.22), w), heap = 1.36 + 0.75 * ss(w, 0, 0.6) + 0.30 * N(x / 2.1, z / 1.7 + s * 5, 8) + 0.16 * Math.abs(Math.sin(x * 0.9 + s)); return [x, h.floor + heap, s * z]; }, undefined, s > 0); b.add('plain', g, (x, y, z) => { const c = new THREE.Color(WHEAT), k = 0.62 + 0.5 * rnd(Math.round(x * 9), Math.round(z * 9)) * 0.5 + 0.12 * N(x * 3, z * 3, 7) + 0.05 * y; return [c.r * k, c.g * k, c.b * k]; }); void C;
    }
    // sacks on the wheat and by the foot of the way
    const list: V3[] = [[5.2, 1.15, 3.0], [6.1, 1.2, 3.1], [5.6, 1.5, 3.05], [8.6, 1.1, -3.0], [9.4, 1.15, -3.1], [2.8, 1.1, -2.9], [9.9, 0.2, 1.1], [9.9, 0.2, -0.1], [10.0, 0.52, 0.5], [9.2, 0.2, -1.2], [-7.6, 0.2, -0.9], [-7.6, 0.2, 0.2]]; list.forEach(([x, y, z], i) => b.add('sack', put(sack(0.95, i, phone), [x, h.floor + y, z], [0, 1.45 + 0.35 * (rnd(i, 41) - 0.5) + (i % 3 ? 0 : 1.2), 0]), '#ffffff', 0.72 + 0.25 * rnd(i, 42)));
    for (let i = 0; i < 9; i++) b.add('plain', put(jar(phone), [-7.9 + 0.44 * (i % 3), h.floor, 1.0 + 0.4 * Math.floor(i / 3)], [0, i, 0.05 * (i % 2)], 1.15), CLAY, 0.6 + 0.3 * rnd(i, 43));
  });
  part('Decks, broken', ['beach'], (b) => { decks(b, true); });
  // what the chapter names on deck
  part('Anchors on the stern', ['harbour', 'storm', 'cables'], (b) => { for (const s of [-1, 1]) { anchor(b, [-10.9, deck(-10.9) + 0.12, s * 3.6], [0, 0, 1.45]); anchor(b, [-9.4, deck(-9.4) + 0.14, s * 4.0], [0.1 * s, 0, 1.46]); } });
  part('Anchors at the bow (27:30)', ALL, (b) => { for (const s of [-1, 1]) anchor(b, [16.3, rail(16.3) + 0.02, s * (half(16.3, 5.5) + 0.05)], [s * 1.35, 0, -0.25]); });
  part('Four cables from the stern (27:29)', ['night', 'dawn'], (b) => { for (const s of [-1, 1]) for (const k of [0, 1]) { const a: V3 = [-20.4 - 0.7 * k, rail(-20.4) + 0.15, s * (1.75 - 0.75 * k)]; b.add('rope', round(hang(a, [-37 - 5 * k, -3.2, s * (9.5 - 5.5 * k)], 1.9, 12), 0.045, 6), ROPE); b.add('rope', round(hang(a, [-18.2, deck(-18.2) + 0.12, s * 0.9], 0.1, 4), 0.06, 6), ROPE); } });
  part('Cables cut (27:40)', ['beach'], () => { /* they lie in the sea */ });
  part('Ropes round the hull (27:17)', ['cables', 'night', 'dawn', 'beach'], (b) => {
    for (const x0 of [-5.2, -0.6, 4.2, 9.2]) for (const k of [-1, 0, 1]) { const x = x0 + 0.165 * k, way: THREE.Vector3[] = [], n = phone ? 12 : 18; for (let i = -n; i <= n; i++) { const w = Math.abs(i / n), j = STRAKES * w ** 0.8, lo = Math.floor(j), y = Math.min(rail(x), KEEL + (rail(x) - KEEL) * lerp(EDGE[lo]!, EDGE[Math.min(STRAKES, lo + 1)]!, j - lo)), s = i < 0 ? -1 : 1, q = skin(x, y, s, y > rail(x) - 2.6 ? 0.24 : 0.07); if (Math.abs(i) === n) q.y += 0.16; way.push(q); } for (const s of [-1, 1]) { const w = s < 0 ? way : [...way].reverse(); w.unshift(new THREE.Vector3(x, rail(x) + 0.17, s * (half(x, rail(x)) - 0.35))); w.unshift(new THREE.Vector3(x, deck(x) + 0.55, s * (inside(x) - 0.15))); if (s > 0) way.splice(0, way.length, ...w); } b.add('rope', round(way, 0.072, phone ? 5 : 6), '#ffffff', 1.55); }
  });
  part('The boat on deck (27:17)', ['cables', 'night'], (b) => { for (const x of [-1.6, 1.6]) b.add('beam', box(BOAT.x + x - 0.1, BOAT.x + x + 0.1, deck(BOAT.x) - 0.02, deck(BOAT.x) + 0.28, BOAT.z - 0.75, BOAT.z + 0.75), DARK); for (const x of [-1.4, 1.5]) b.add('rope', round(hang([BOAT.x + x, deck(BOAT.x) + 0.1, BOAT.z - 1.15], [BOAT.x + x, deck(BOAT.x) + 0.1, BOAT.z + 1.15], -1.36, 8), 0.03, 5), ROPE); });
  const boat = boatShape(phone).join('The ship’s boat (27:16)', stuffs); root.add(boat);
  part('Bread before all (27:35)', ['dawn'], (b) => {
    const y = deck(BREAD.x); for (let i = 0; i < 3; i++) { const x = BREAD.x + [0.95, 1.25, 0.8][i]!, z = BREAD.z + [-1.0, 0.95, 1.7][i]!; b.add('sack', put(turned([[0, 0.02], [0.24, 0.02], [0.32, 0.20], [0.35, 0.24], [0.31, 0.24], [0.22, 0.08], [0, 0.08]], phone ? 10 : 16), [x, y, z]), '#b08a55'); for (let k = 0; k < 6; k++) b.add('plain', put(new THREE.SphereGeometry(0.115, phone ? 8 : 12, 6), [x + 0.15 * Math.cos(k * 1.26) * (k ? 1 : 0), y + 0.20 + (k ? 0 : 0.07), z + 0.15 * Math.sin(k * 1.26) * (k ? 1 : 0)], [0, k, 0.2], [1, 0.42, 1]), LOAF, 0.85 + 0.3 * rnd(k, i)); }
  });
  part('Cargo at the rail (27:18)', ['cables'], (b) => { const y = deck(1); for (let i = 0; i < 7; i++) b.add('sack', put(sack(0.95, i + 20, phone), [-2.6 + 0.62 * (i % 4), y + 0.18 + (i > 3 ? 0.33 : 0), 5.0 - 0.1 * (i % 2)], [0, 1.4 + 0.3 * rnd(i, 44), 0]), '#ffffff', 0.75 + 0.2 * rnd(i, 45)); for (let i = 0; i < 5; i++) b.add('plain', put(jar(phone), [3.1 + 0.42 * i, y, 4.35 - 0.1 * (i % 2)], [0, i, i === 3 ? 0.12 : 0], 1.15), CLAY, 0.8); b.add('beam', box(4.6, 5.5, y, y + 0.55, 3.2, 3.9), OAK); });

  // ── the stern as the waves left it ──
  part('The stern broken up (27:41)', ['beach'], (b) => {
    for (const s of [-1, 1]) strakes(b, phone, true, true, s); ribs(b, -16.2, CUT - 0.5, phone, true); b.add('beam', box(-14.8, CUT, KEEL - 0.42, KEEL + 0.06, -0.19, 0.19), '#1c1512');
    // deck beams that hang by one end
    for (let i = 0; i < 5; i++) { const x = CUT - 0.9 - i * 1.25, z = (rnd(i, 51) - 0.5) * 5; b.add('beam', put(box(-0.13, 0.13, -0.15, 0.15, -2.6 - rnd(i, 53), 2.2), [x, deck(x) - 0.5 - 0.55 * i * rnd(i, 52), z], [0.12 * i + 0.3 * rnd(i, 54), 0.35 * (rnd(i, 55) - 0.5), 0.2]), DARK); }
  });
  // the sternpost itself, torn off and leaning in the water with the last of its planks
  const wreck = part('The sternpost, torn away', ['beach'], (b) => { posts(b, phone, 'stern'); for (const s of [-1, 1]) for (let j = 6; j < STRAKES; j += 1) { const y = edgeY(j, -20), a = sternpost(y), l = 1 + 2.6 * rnd(Math.floor(j / 2), s + 61); if (rnd(Math.floor(j / 3), s + 62) < 0.22 || a + l > -15) continue; b.add('beam', beam([0, 0.5, 1].map((k) => skin(a + 0.1 + l * k, y, s)), 0.09, 0.27), y < 1 ? '#17120f' : OAK, 0.8); } });
  wreck.position.set(-1.6, -1.35, 1.8); wreck.rotation.set(0.38, 0.22, 0.13);

  let state: WalkState = 'harbour';
  return {
    root, stuffs, parts, boat, get state() { return state; },
    set(s: WalkState) { state = s; for (const p of parts) p.o.visible = p.when.includes(s); boat.visible = s !== 'dawn' && s !== 'beach'; if (s === 'cables' || s === 'night') { boat.position.set(BOAT.x, deck(BOAT.x) + 0.72, BOAT.z); boat.rotation.set(0, 0, 0.012); } },
  };
}
/** boards, jars, sacks and a spar that float: one set for the cargo thrown out (27:18-19), one for the pieces of the ship (27:44) */
export function flotsam(phone: boolean, stuffs: ReturnType<typeof shipStuffs>, wreck: boolean): { o: THREE.Group; x: number; z: number }[] {
  const out: { o: THREE.Group; x: number; z: number }[] = [], add = (x: number, z: number, turn: number, fill: (b: Bag) => void) => { const b = new Bag(); fill(b); const o = b.join('Afloat', stuffs); o.rotation.y = turn; out.push({ o, x, z }); };
  if (wreck) for (let i = 0; i < (phone ? 16 : 26); i++) { const near = i % 2, x = near ? -12 - 14 * rnd(i, 71) : 18 + 46 * rnd(i, 72), z = (rnd(i, 73) - 0.5) * (near ? 22 : 34); if (x > 8 && Math.abs(z) < 3.5) continue; const l = 1.4 + 3.2 * rnd(i, 74), n = 1 + Math.floor(3 * rnd(i, 75) ** 2); add(x, z, rnd(i, 76) * 6.283, (b) => { for (let k = 0; k < n; k++) b.add('beam', put(box(-l / 2, l / 2, -0.04, 0.05, -0.14, 0.14), [0.3 * rnd(k, i), 0.02, (k - n / 2) * 0.3]), i % 5 ? OAK : RED, 0.55 + 0.3 * rnd(i, 77)); }); }
  else {
    const list = [[1.5, 9.4], [4.6, 11.6], [-3.2, 10.8], [7.4, 9.9], [-6.4, 13.4], [2.6, 15.0], [9.8, 14.2], [-1.0, 13.0]] as const; list.forEach(([x, z], i) => add(x, z, i * 1.9, (b) => { if (i % 3 === 2) b.add('plain', put(jar(phone), [0, 0.08, -0.45], [Math.PI / 2 - 0.2, 0, 0], 1.15), CLAY, 0.7); else if (i % 3 === 1) b.add('beam', put(box(-0.55, 0.55, -0.22, 0.3, -0.36, 0.36), [0, 0, 0], [0.2, 0, 0.12]), OAK, 0.7); else b.add('sack', sack(0.95, i, phone), '#ffffff', 0.6); }));
    // the great yard and its sail, gone overboard: the word for the ship's gear (27:19) may mean this
    add(-6.5, 17.5, 0.16, (b) => { b.add('beam', round([-1, 0, 1].map((k) => v([k * 13.2, 0.05, 0])), (k) => 0.11 + 0.13 * Math.sin(k * Math.PI), 8, true), OAK, 0.7); b.add('sail', sheet(phone ? 24 : 44, 8, (u, w) => { const x = lerp(-11.5, 11.5, u); return [x + 0.4 * N(x, w * 3, 4), 0.10 + 0.16 * N(x * 0.8, w * 5, 6) - 0.55 * w * w, 0.1 + w * (3.4 + 1.6 * N(x / 3, 1, 5))]; }), '#ffffff', 0.72); });
  }
  return out;
}
