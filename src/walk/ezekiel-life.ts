// Who is in the walk. The man who measures (Ezekiel 40:3-4) is in ezekiel-man.ts. And, as chapters 44 to 46 say who is to serve and to come: Levites at the gates and over the slaughter
// (44:11), sons of Zadok in linen at the altar and the holy chambers (44:15-17; 42:13-14), ministers at the hearths (46:24), the people going in by the north
// gate and out by the south (46:9). The prince is not drawn. Plan cubits.
import * as THREE from 'three';
import { buildLife, type Life } from './herod-life.ts';
import { rand } from './jerusalem-terrain.ts';
import type { FigureSpec } from './robed-figures.ts';
import { buildMeasurer, type Measurer } from './ezekiel-man.ts';
import { LEVEL } from './ezekiel-plan.ts';

type Who = NonNullable<FigureSpec['kind']>;
type Add = Omit<FigureSpec, 'seed' | 'y'> & { y?: number };

export function ezekielPeople(ground: (x: number, z: number) => number, phone: boolean): FigureSpec[] {
  const out: FigureSpec[] = []; let seed = 4000;
  const add = (f: Add) => { const y = f.y ?? ground(f.x, f.z); out.push({ ...f, y, to: f.to ? [f.to[0], f.to[1] || ground(f.to[0], f.to[2]), f.to[2]] : undefined, seed: seed++ } as FigureSpec); };
  /** yaw that looks from one point of the plan to another */
  const look = (x: number, z: number, tx: number, tz: number) => Math.atan2(x - tx, z - tz);
  const knot = (x: number, z: number, n: number, kinds: Who[], spread = 2.2) => {
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + rand(seed) * 0.5, r = spread * (0.8 + rand(seed + 7) * 0.5), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; add({ x: px, z: pz, yaw: look(px, pz, x, z), action: k ? 'listen' : 'stand', kind: kinds[k % kinds.length]! }); }
  };
  const party = (x: number, z: number, tx: number, tz: number, kinds: Who[], carry = -1) => {
    const L = Math.hypot(tx - x, tz - z) || 1, dx = (tx - x) / L, dz = (tz - z) / L;
    kinds.forEach((kind, k) => { const s = (k % 2 ? 1 : -1) * (0.9 + rand(seed) * 0.5), b = Math.floor(k / 2) * 2.1 + rand(seed + 3); add({ x: x - dx * b - dz * s, z: z - dz * b + dx * s, yaw: look(0, 0, dx, dz), action: k === carry ? 'carry-basket' : 'walk', props: k === carry ? ['basket'] : [], kind, to: [tx - dx * b - dz * s, 0, tz - dz * b + dx * s] }); });
  };
  // gatekeepers (44:11): at each outer gate and each inner one
  for (const s of [-1, 1]) {
    add({ x: 197.6, z: s * 7.4, yaw: Math.PI / 2, action: 'guard', kind: 'levite' }); add({ x: s * 7.4, z: 197.6, yaw: 0, action: 'guard', kind: 'levite' }); add({ x: s * 7.4, z: -197.6, yaw: Math.PI, action: 'guard', kind: 'levite' });
    add({ x: 109.6, z: s * 9.6, yaw: -Math.PI / 2, action: 'guard', kind: 'levite' }); add({ x: s * 9.8, z: -109.6, yaw: 0, action: 'guard', kind: 'levite' });
    add({ x: s * 9.6, z: 259, yaw: Math.PI, action: 'guard', kind: 'levite' });
  }
  // the people of the land, in by the north gate and out by the south (46:9)
  party(0, 238, 0, 212, ['man', 'woman', 'youth', 'elder']); party(-6, 190, 40, 128, ['man', 'man', 'elder']); party(70, 176, 116, 60, ['woman', 'man', 'child', 'youth'], 0); party(128, 40, 122, -60, ['man', 'elder', 'man']);
  party(104, -92, 30, -176, ['man', 'woman', 'youth', 'man']); party(2, -190, 0, -232, ['elder', 'man', 'woman']);
  knot(142, 64, 5, ['man', 'elder', 'youth', 'man', 'woman']); knot(150, -52, 5, ['elder', 'man', 'man', 'youth']); knot(66, 140, 4, ['man', 'woman', 'child', 'elder']); knot(-34, 150, 5, ['man', 'elder', 'man', 'youth']); knot(-60, -146, 5, ['man', 'man', 'elder', 'woman']); knot(68, -140, 4, ['woman', 'elder', 'man']);
  for (const [x, z] of [[214, 74], [217, 108], [214, -76], [217, -110]] as const) { knot(x, z, 3, ['man', 'elder', 'man'], 1.6); add({ x: x + 3, z: z + 9, yaw: Math.PI / 2, action: 'stand', kind: 'woman' }); }
  for (const s of [-1, 1]) for (const x of [70, 142]) knot(x, s * 216, 3, ['man', 'youth', 'elder'], 1.5);
  // Levites over the tables of the north gate (40:39-42; 44:11)
  const G = LEVEL.inner;
  for (const s of [-1, 1]) for (const z of [96, 92]) add({ x: s * 6.2, z, y: G, yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2, action: 'stand', kind: 'levite' });
  for (const s of [-1, 1]) { add({ x: s * 13, z: 103.4, yaw: s > 0 ? Math.PI / 2 : -Math.PI / 2, action: 'stand', kind: 'levite' }); add({ x: s * 13.2, z: 107.4, yaw: s > 0 ? Math.PI / 2 : -Math.PI / 2, action: 'listen', kind: 'levite' }); add({ x: s * 11.9, z: 113.8, yaw: s > 0 ? Math.PI / 2 : -Math.PI / 2, action: 'stand', kind: 'levite' }); }
  add({ x: 20.4, z: 109, yaw: 0.4, action: 'water-jar', props: ['jar'], kind: 'levite', to: [22, 0, 134] });
  // sons of Zadok, in linen, at the altar and before the two rooms (44:15-17; 40:45-46)
  add({ x: 13.6, z: 6.4, yaw: Math.PI / 2, action: 'stand', kind: 'priest' }); add({ x: 11.6, z: 9, yaw: 1.1, action: 'listen', kind: 'priest' }); add({ x: 9.2, z: -11.8, yaw: Math.PI, action: 'stand', kind: 'priest' });
  party(30, 24, 30, 2, ['priest', 'priest']); add({ x: 25.4, z: 37, yaw: Math.PI, action: 'stand', kind: 'priest' }); add({ x: 31.6, z: 37.2, yaw: Math.PI, action: 'listen', kind: 'priest' }); add({ x: 27.4, z: -37, yaw: 0, action: 'stand', kind: 'priest' }); knot(-22, 32, 3, ['priest', 'priest', 'levite'], 1.6);
  // the holy chambers: priests going in with the holy things, coming out in other clothes (42:13-14)
  party(-62, 75, -112, 75, ['priest', 'priest']); knot(-86, 75.4, 3, ['priest', 'priest', 'priest'], 1.5); add({ x: -124.8, z: 72, yaw: 0, action: 'stand', kind: 'priest' }); party(-54, -75, -118, -75, ['priest', 'priest', 'priest']);
  // ministers at the hearths of the corner courts (46:24)
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1]] as const) {
    for (const [a, b] of [[8, 6.8], [14.6, 6.9], [26.4, 6.8], [32, 7]] as const) add({ x: sx * (244 - a), z: sz * (244 - b), yaw: sz > 0 ? Math.PI : 0, action: 'stand', kind: 'levite' });
    add({ x: sx * (244 - 6.9), z: sz * (244 - 17), yaw: sx > 0 ? -Math.PI / 2 : Math.PI / 2, action: 'stand', kind: 'levite' }); add({ x: sx * (244 - 14), z: sz * (244 - 16), yaw: 0.4, action: 'carry-stone', props: [], kind: 'levite', to: [sx * (244 - 24), 0, sz * (244 - 18)] });
    knot(sx * (244 - 20), sz * 209, 4, ['man', 'woman', 'elder', 'youth'], 1.8);
  }
  return phone ? out.filter((_, i) => i % 5 !== 4) : out;
}

export interface EzekielLife { group: THREE.Group; ready: Promise<void>; update(t: number, camera: THREE.Camera): void; people: Life; man: Measurer; quiet(on: boolean): void }
export function buildEzekielLife(specs: FigureSpec[], o: { cubit: number; phone: boolean; keepClear: { x: number; z: number }[] }): EzekielLife {
  const group = new THREE.Group(); group.name = 'Life of the courts (illustrative)';
  const people = buildLife(specs, { unitsPerMetre: 1 / o.cubit, phone: o.phone, keepClear: o.keepClear }), man = buildMeasurer(o.cubit, o.phone);
  people.group.scale.setScalar(o.cubit); group.add(people.group, man.group);
  return { group, people, man, ready: Promise.all([people.ready, man.ready]).then(() => undefined), update: (t, camera) => { if (people.group.visible) people.update(t, camera); man.update(t, camera); },
    /** the courts empty, as at 43:1-5, where nobody is spoken of but the prophet and the man */
    quiet(on) { people.group.visible = !on; } };
}
