// The six gates (Ezekiel 40:6-43): three in the wall, three before the inner court, all of one measure, fifty cubits by twenty-five. The outer gates have
// the porch at their inner end and seven steps before them; the inner ones have the porch at the outer end and eight steps. Cubits, plan axes.
//
// Along the passage (40:6-15): threshold 6, room 6, pier 5, room 6, pier 5, room 6, threshold 6, porch 8, jambs 2 = 50. Across: 25 (40:13).
// The passage is drawn open to the sky and the rooms with roofs, since the chapter measures "from the roof of one gate chamber to the roof of the opposite one".
import * as THREE from 'three';
import { at, many, type Works } from './herod-kit.ts';
import { flight } from './herod-mount.ts';
import { HALF, LEVEL } from './ezekiel-plan.ts';
import type { EzekielMaterials } from './ezekiel-surfaces.ts';

export type Side = 'east' | 'north' | 'south';
/** Everything a gate puts on the plan is written along the passage (u, from its foot step inward) and across it (v). */
export interface Lay { put(u: number, v: number): [number, number]; yaw(du: number, dv: number): number }
export function lay(side: Side, from: number): Lay {
  const put = (u: number, v: number): [number, number] => (side === 'east' ? [from - u, v] : side === 'north' ? [v, from - u] : [v, u - from]);
  return { put, yaw: (du, dv) => { const [x0, z0] = put(0, 0), [x1, z1] = put(du, dv); return Math.atan2(x1 - x0, z1 - z0); } };
}
export interface Decor { palms: THREE.Matrix4[]; windows: THREE.Matrix4[] }
export const outerLay = (s: Side) => lay(s, HALF), innerLay = (s: Side) => lay(s, 100);

type Seg = { kind: 'threshold' | 'room' | 'pier' | 'porch' | 'jamb'; a: number; b: number };
const order: [Seg['kind'], number][] = [['threshold', 6], ['room', 6], ['pier', 5], ['room', 6], ['pier', 5], ['room', 6], ['threshold', 6], ['porch', 8], ['jamb', 2]];
export function segments(inner: boolean): Seg[] {
  let u = 0; return (inner ? [...order].reverse() : order).map(([kind, long]) => ({ kind, a: u, b: (u += long) }));
}

export function gatehouse(w: Works, M: EzekielMaterials, side: Side, inner: boolean, d: Decor, opts: { leaves?: boolean } = {}): { steps: number; rooms: number } {
  const p = w.part(`${inner ? 'Inner' : 'Outer'} gate, ${side}`), L = inner ? innerLay(side) : outerLay(side), Y = inner ? LEVEL.inner : LEVEL.outer, foot = inner ? LEVEL.outer : LEVEL.outside;
  const box = (how: 'wall' | 'draw' | 'floor', mat: THREE.Material, u0: number, y0: number, v0: number, u1: number, y1: number, v1: number, bevel = 0) => {
    const [x0, z0] = L.put(u0, v0), [x1, z1] = L.put(u1, v1), a = [Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1)] as const;
    if (how === 'floor') p.floor(mat, ...a); else p[how](mat, ...a, bevel);
  };
  const stand = (list: THREE.Matrix4[], u: number, y: number, v: number, du: number, dv: number, s: number) => { const [x, z] = L.put(u, v); list.push(at(x, y, z, L.yaw(du, dv), s)); };
  const under = Math.min(foot - 4, -8), low = 12, high = 17;
  box('floor', M.fine, 0, under, -12.5, 50, Y, 12.5);
  // what the gate stands on is stone: beside the steps nobody walks in under its floor (it ends a little lower, so that the top step is still a step)
  { const [x0, z0] = L.put(0, -12.5), [x1, z1] = L.put(50, 12.5); p.solidOnly(Math.min(x0, x1), under, Math.min(z0, z1), Math.max(x0, x1), Y - 0.7, Math.max(z0, z1)); }
  const segs = segments(inner), first = segs[0]!, last = segs[segs.length - 1]!;
  for (const g of segs) for (const s of [-1, 1]) {
    const m = (g.a + g.b) / 2;
    if (g.kind === 'threshold' || g.kind === 'pier' || g.kind === 'jamb') {
      const top = Y + (g.kind === 'pier' ? low + 1.6 : g.kind === 'jamb' ? high + 1.4 : high);
      box('wall', M.gate, g.a, Y, s * 5, g.b, top, s * 12.5);
      box('draw', M.dressed, g.a - 0.25, top, s * 4.7, g.b + 0.25, top + 0.8, s * 12.9, 0.08);
      box('draw', M.dressed, g.a - 0.12, Y, s * 4.86, g.b + 0.12, Y + 0.9, s * 5.2, 0.05);
      if (g.kind === 'pier') stand(d.palms, m, Y + 1.5, s * 5, 0, -s, 8.6);
      if (g.kind === 'jamb') for (const f of [-1, 1]) stand(d.palms, f < 0 ? g.a : g.b, Y + 1.5, s * 8.6, f, 0, 9.6);
    } else {
      const room = g.kind === 'room', top = Y + (room ? low : high);
      box('wall', M.gate, g.a, Y, s * 11, g.b, top, s * 12.5);
      if (room) {
        // the wall one cubit high before each room (40:12), and the room's own roof
        box('wall', M.dressed, g.a, Y, s * 4, g.b, Y + 1, s * 5, 0.06);
        box('draw', M.cedar, g.a, top - 1.3, s * 5, g.b, top - 0.6, s * 5.8);
        box('draw', M.roof, g.a, top - 0.6, s * 5, g.b, top, s * 12.5);
        box('draw', M.gate, g.a, top, s * 11.7, g.b, top + 1.6, s * 12.5); box('draw', M.dressed, g.a, top + 1.6, s * 11.5, g.b, top + 2, s * 12.7);
        box('draw', M.dressed, g.a, top, s * 4.9, g.b, top + 0.7, s * 5.7);
        for (const f of [-1, 1]) stand(d.windows, m, Y + 6, s * (f < 0 ? 11 : 12.5), 0, s * f, 1);
      } else {
        // the porch is roofed from wall to wall
        if (s > 0) {
          box('draw', M.roof, g.a, high + Y - 0.7, -12.5, g.b, high + Y, 12.5);
          for (let k = 0; k < 5; k++) { const u = g.a + 0.9 + k * (g.b - g.a - 1.8) / 4; box('draw', M.cedar, u - 0.32, high + Y - 1.6, -11, u + 0.32, high + Y - 0.7, 11); }
        }
        box('draw', M.dressed, g.a, high + Y, s * 11.6, g.b, high + Y + 0.8, s * 12.9, 0.08);
        for (const u of [g.a + 2.2, g.b - 2.2]) for (const f of [-1, 1]) stand(d.windows, u, Y + 8.4, s * (f < 0 ? 11 : 12.5), 0, s * f, 1);
      }
    }
  }
  // over each doorway, a lintel and a stepped frame
  for (const g of segs) if (g.kind === 'threshold' || g.kind === 'jamb') {
    const top = Y + (g.kind === 'jamb' ? high + 1.4 : high), open = g.kind === 'jamb' ? 13.4 : 12.4;
    box('draw', M.gate, g.a, Y + open, -5, g.b, top, 5); box('draw', M.dressed, g.a - 0.25, top, -5, g.b + 0.25, top + 0.8, 5);
    for (const [f, face] of [[-1, g.a], [1, g.b]] as const) {
      if (g !== first && g !== last && !(g.kind === 'jamb') && f > 0) continue;
      [[0, 0.8, 0.5], [0.8, 1.5, 0.28]].forEach(([a, b, reach]) => {
        for (const s of [-1, 1]) box('draw', M.dressed, face - f * 0.1, Y, s * (5 + a!), face + f * reach!, Y + open + b!, s * (5 + b!));
        box('draw', M.dressed, face - f * 0.1, Y + open + a!, -5 - a!, face + f * reach!, Y + open + b!, 5 + a!);
      });
    }
  }
  // merlons along the two gate faces, so the house of the gate reads against the sky
  for (const g of [first, last]) { const top = Y + (g.kind === 'jamb' ? high + 1.4 : high) + 0.8; for (let v = -11.2; v <= 11.3; v += 3.2) box('draw', M.gate, g.a + 0.3, top, v - 0.85, g.a + 1.5, top + 1.7, v + 0.85); }
  // the steps before it, between two low cheeks
  const steps = inner ? 8 : 7, run = steps * 1.05;
  { const [x0, z0] = L.put(-run, -7), [x1, z1] = L.put(0, 7);
    if (side === 'east') flight(p, M.step, 'x', x0, x1, foot, Y, Math.min(z0, z1), Math.max(z0, z1), steps, foot - 2);
    else flight(p, M.step, 'z', z0, z1, foot, Y, Math.min(x0, x1), Math.max(x0, x1), steps, foot - 2); }
  for (const s of [-1, 1]) box('wall', M.dressed, -run, foot - 2, s * 7, 0, Y + 0.9, s * 8.3, 0.08);
  if (opts.leaves !== false) for (const s of [-1, 1]) {
    // the leaves of the door stand open against the sides of the way in
    const g = segs.find((q) => q.kind === 'threshold')!;
    box('draw', M.cedar, g.a + 0.5, Y + 0.1, s * 4.62, g.b - 0.7, Y + 12.2, s * 5, 0.04);
    for (const y of [1.4, 6, 10.6]) box('draw', M.bronze, g.a + 0.45, Y + y, s * 4.52, g.b - 0.65, Y + y + 0.5, s * 4.66);
  }
  return { steps, rooms: segs.filter((q) => q.kind === 'room').length * 2 };
}

/** The two leaves of the outer gate that faces east. It stands open until the glory has gone in by it, and is shut afterward (43:4; 44:1-2). */
export function eastLeaves(M: EzekielMaterials): { group: THREE.Group; shut(on: boolean): void; isShut(): boolean } {
  const group = new THREE.Group(); group.name = 'Leaves of the east gate'; let on = false;
  const hinges = [-1, 1].map((s) => {
    const h = new THREE.Group(); h.position.set(HALF - 5.2, 0, s * 4.95);
    const put = (m: THREE.Material, x0: number, y0: number, x1: number, y1: number, deep: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, deep), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, -s * (0.2 + (deep - 0.36) / 2)); h.add(b); };
    put(M.cedar, 0, 0.1, 4.9, 12.2, 0.36);
    for (const y of [1.4, 6, 10.6]) put(M.bronze, 0.02, y, 4.88, y + 0.5, 0.46);
    for (const [y0, y1] of [[2.3, 5.6], [6.9, 10.2]] as const) for (const x of [0.5, 2.65]) put(M.cedarDark, x, y0, x + 1.75, y1, 0.42);
    group.add(h); return { h, s };
  });
  return { group, isShut: () => on, shut(v) { on = v; for (const { h, s } of hinges) h.rotation.y = v ? s * Math.PI / 2 : 0; } };
}

/** A window that narrows inward ("beveled windows", 40:16): a raised frame, sloping cheeks, and a slit. One unit = one cubit. */
export function windows(root: THREE.Object3D, M: EzekielMaterials, list: THREE.Matrix4[]): void {
  const pos: number[] = [], quad = (...p: [number, number, number][]) => { for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...p[i]!); };
  const W = 0.95, H = 2.1, w = 0.24, h = 1.5, F = 0.42, B = 0.06, R = 1.25, T = 2.4;
  quad([-W, -H, F], [W, -H, F], [w, -h, B], [-w, -h, B]); quad([W, H, F], [-W, H, F], [-w, h, B], [w, h, B]); quad([-W, H, F], [-W, -H, F], [-w, -h, B], [-w, h, B]); quad([W, -H, F], [W, H, F], [w, h, B], [w, -h, B]);
  // the frame's face and its outer edge
  quad([-R, -T, F], [R, -T, F], [W, -H, F], [-W, -H, F]); quad([R, T, F], [-R, T, F], [-W, H, F], [W, H, F]); quad([-R, T, F], [-R, -T, F], [-W, -H, F], [-W, H, F]); quad([R, -T, F], [R, T, F], [W, H, F], [W, -H, F]);
  quad([-R, -T, 0], [R, -T, 0], [R, -T, F], [-R, -T, F]); quad([R, T, 0], [-R, T, 0], [-R, T, F], [R, T, F]); quad([-R, T, 0], [-R, -T, 0], [-R, -T, F], [-R, T, F]); quad([R, -T, 0], [R, T, 0], [R, T, F], [R, -T, F]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals();
  const slit = new THREE.PlaneGeometry(w * 2, h * 2).translate(0, 0, B + 0.01);
  many(root, 'Narrowing windows', g, M.dressed, list, false); many(root, 'Window slits', slit, M.dark, list, false);
}
