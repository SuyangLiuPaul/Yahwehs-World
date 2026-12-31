// Whom you see beside whom. A crowd is dressed and posed by number (rig-crowd.ts), and numbers put two men in one cloth and one pose side by side now
// and then; here each takes, of what he might have worn, what is least like those already standing round him.

export interface Spot { x: number; z: number }
/** One choice for each of `people`, in their order. `clash(a, b, metres)` is how badly two choices go together at that distance (0: not at all);
 *  only those within `near` are asked about, and between equal choices the earlier one stands. */
export function unlike<P extends Spot, C>(people: readonly P[], near: number, choices: (p: P) => readonly C[], clash: (a: C, b: C, apart: number) => number): C[] {
  const grid = new Map<string, number[]>(), out: C[] = [], cell = (v: number) => Math.floor(v / near);
  people.forEach((p, i) => {
    const round: [C, number][] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const j of grid.get(`${cell(p.x) + dx}:${cell(p.z) + dz}`) ?? []) {
      const d = Math.hypot(people[j]!.x - p.x, people[j]!.z - p.z); if (d < near) round.push([out[j]!, d]);
    }
    let best: C | undefined, least = Infinity;
    for (const c of choices(p)) { let bad = 0; for (const [other, d] of round) bad += clash(c, other, d); if (bad < least - 1e-9) { least = bad; best = c; } if (bad === 0) break; }
    out.push(best!);
    const key = `${cell(p.x)}:${cell(p.z)}`, l = grid.get(key); if (l) l.push(i); else grid.set(key, [i]);
  });
  return out;
}

/** How far each of `people` steps aside so that from none of the `eyes` one of a small company near it stands behind another: `room` is the breadth of
 *  view a person needs, `apart` the least between two of them, `most` the farthest anyone goes. Where more than `crowd` stand before an eye they are a multitude, and stay as they are. */
export function outFromBehind(people: readonly Spot[], eyes: readonly Spot[], o: { reach: number; room: number; most: number; crowd: number; apart: number }): Spot[] {
  const by = people.map(() => ({ x: 0, z: 0 }));
  const near = eyes.map((e) => people.map((_, i) => i).filter((i) => Math.hypot(people[i]!.x - e.x, people[i]!.z - e.z) < o.reach)).map((l) => l.length > o.crowd ? [] : l);
  const within = (q: Spot) => { const out = Math.hypot(q.x, q.z); if (out > o.most) { q.x *= o.most / out; q.z *= o.most / out; } };
  for (let pass = 0; pass < 40; pass++) eyes.forEach((e, k) => {
    for (const i of near[k]!) for (const j of near[k]!) if (i < j) {
      const p = by[i]!, q = by[j]!, x = people[j]!.x + q.x - people[i]!.x - p.x, z = people[j]!.z + q.z - people[i]!.z - p.z, d = Math.hypot(x, z) || 1e-6, need = (o.apart - d) / 2;
      if (need > 0) { p.x -= x / d * need; p.z -= z / d * need; q.x += x / d * need; q.z += z / d * need; within(p); within(q); }
    }
    const l = near[k]!.map((i) => { const x = people[i]!.x + by[i]!.x - e.x, z = people[i]!.z + by[i]!.z - e.z; return { i, x, z, far: Math.hypot(x, z) }; }).sort((a, b) => a.far - b.far);
    l.forEach((b, j) => { for (const a of l.slice(0, j)) {
      // how far b is to the side of the line of sight that passes a, at b's own distance
      const side = (a.x * b.z - a.z * b.x) / a.far, need = o.room * (1 + b.far / a.far) / 2 - Math.abs(side);
      if (need <= 0 || a.x * b.x + a.z * b.z <= 0) continue;
      const s = (side < 0 ? -1 : 1) * Math.min(need, .12 * o.room + need / 2), q = by[b.i]!;
      q.x -= s * a.z / a.far; q.z += s * a.x / a.far;
      within(q);
    } });
  });
  return by;
}

type RGB = { r: number; g: number; b: number };
/** The number a wearer's head, hair and step are drawn from (figure-motion.ts `own`): it is read off his dye. */
export const ownNumber = (c: RGB) => { const v = c.r * 37.7 + c.g * 91.3 + c.b * 53.9; return v - Math.floor(v); };
/** 0 to 1: how much alike two dyes look, light and hue together. */
export const alikeDye = (a: RGB, b: RGB) => Math.max(0, 1 - Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b) / .42);
/** 0 to 1: how much alike the heads are that come with them. */
export const alikeHead = (a: RGB, b: RGB) => { const d = Math.abs(ownNumber(a) - ownNumber(b)); return Math.max(0, 1 - Math.min(d, 1 - d) / .12); };
