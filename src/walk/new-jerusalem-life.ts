// "The nations will walk by its light, and the kings of the earth will bring their glory into it" (21:24, 26). People of all ages come in at the open gates and
// walk in the street; some carry baskets and jars. All are unnamed. No angel is drawn (21:12, 15), nobody kneels or turns to one place, and nothing up the
// street is there to look at. Cubits.
import { rand } from './jerusalem-terrain.ts';
import type { FigureSpec } from './robed-figures.ts';

type Who = NonNullable<FigureSpec['kind']>;
export function cityPeople(ground: (x: number, z: number) => number, phone: boolean): FigureSpec[] {
  const out: FigureSpec[] = []; let seed = 7000;
  const add = (f: Omit<FigureSpec, 'seed' | 'y'>) => { out.push({ ...f, y: ground(f.x, f.z), to: f.to ? [f.to[0], ground(f.to[0], f.to[2]), f.to[2]] : undefined, seed: seed++ } as FigureSpec); };
  const look = (x: number, z: number, tx: number, tz: number) => Math.atan2(x - tx, z - tz);
  const knot = (x: number, z: number, kinds: Who[], spread = 2.2) => kinds.forEach((kind, k) => { const a = k / kinds.length * 6.283 + rand(seed) * 0.5, r = spread * (0.8 + rand(seed + 7) * 0.5), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; add({ x: px, z: pz, yaw: look(px, pz, x, z), action: k ? 'listen' : 'stand', kind }); });
  const party = (x: number, z: number, tx: number, tz: number, kinds: Who[], carry: number[] = []) => {
    const L = Math.hypot(tx - x, tz - z) || 1, dx = (tx - x) / L, dz = (tz - z) / L, phase = rand(seed + 5);
    kinds.forEach((kind, k) => { const s = (k % 2 ? 1 : -1) * (1.0 + rand(seed) * 0.6), b = Math.floor(k / 2) * 2.4 + rand(seed + 3), has = carry.includes(k), jar = has && k % 2 === 1; add({ x: x - dx * b - dz * s, z: z - dz * b + dx * s, yaw: look(0, 0, dx, dz), phase, action: has ? (jar ? 'water-jar' : 'carry-basket') : 'walk', props: has ? [jar ? 'jar' : 'basket'] : [], kind, to: [tx - dx * b - dz * s, 0, tz - dz * b + dx * s] }); });
  };
  // the nations on the road to the middle gate, and through it
  party(56, -5, -20, -5, ['elder', 'man', 'woman', 'youth', 'man', 'child'], [1, 2]); party(58, 5, -6, 5, ['man', 'woman', 'elder', 'man'], [0, 3]); party(226, 4, 142, 4, ['man', 'man', 'woman', 'youth', 'elder', 'woman'], [0, 2, 3]);
  party(262, -4, 176, -4, ['woman', 'elder', 'man', 'youth'], [0]); party(40, -4.5, -34, -7, ['man', 'youth', 'woman', 'man'], [0, 3]); party(-30, 6, -62, 30, ['woman', 'man', 'child'], []);
  knot(50, 28, ['elder', 'man', 'woman', 'youth', 'man']); knot(58, -30, ['man', 'woman', 'child', 'elder']); knot(150, 27, ['man', 'elder', 'man']); knot(150, -26, ['woman', 'man', 'youth', 'man']);
  party(206, -5, 136, -5, ['man', 'woman', 'elder', 'man', 'youth', 'man'], [0, 1, 4]); party(46, 5.5, -30, 5.5, ['woman', 'man', 'youth', 'elder', 'man'], [1, 2]); party(36, -4, -32, -4, ['man', 'elder', 'woman', 'child'], [0]); party(58, 66, 40, 14, ['man', 'woman', 'man'], [0]); party(66, -66, 44, -14, ['elder', 'man', 'youth', 'woman'], [1]);
  // before the foundations, for their height
  for (const [x, z, kind] of [[21, 70, 'man'], [23, 73, 'woman'], [20.4, 73.6, 'child'], [21, 131, 'elder'], [20.4, 134, 'youth']] as const) add({ x, z, yaw: look(x, z, 10, z + 3), action: 'stand', kind });
  party(60, 176, 52, 88, ['man', 'woman', 'youth'], [1]); party(118, 290, 34, 300, ['man', 'woman', 'elder', 'man'], [0]); party(140, -300, 40, -300, ['woman', 'man', 'youth', 'man'], [1]);
  // the open place inside the gate and the street
  knot(-60, -40, ['man', 'elder', 'woman', 'youth']); knot(-104, -58, ['woman', 'man', 'child']); knot(-50, 60, ['man', 'man', 'elder']); party(-60, 92, -52, 24, ['woman', 'youth', 'man'], []);
  party(-140, -33, -250, -33, ['man', 'woman', 'child', 'elder'], []); party(-330, -27, -190, -27, ['elder', 'man', 'youth'], [1]); knot(-222, -38, ['man', 'woman', 'elder', 'youth']); knot(-318, -36, ['woman', 'man', 'child']); party(-390, -34, -300, -34, ['man', 'man', 'woman'], []);
  party(-150, 30, -280, 30, ['woman', 'elder', 'man'], []); knot(-196, 34, ['man', 'youth', 'woman', 'elder']); knot(-262, 36, ['elder', 'man', 'woman']); party(-380, 27, -290, 27, ['youth', 'man'], []); knot(-346, 35, ['man', 'woman', 'man']);
  return phone ? out.filter((_, i) => i % 6 !== 5) : out;
}
