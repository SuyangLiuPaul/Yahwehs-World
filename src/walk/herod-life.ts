// People on the Mount in the days of the Gospels: pilgrims on the stair, families in the outer court, men and women in the women's court, singers on
// the round steps, priests at the altar. All unnamed; nobody here is meant for anyone in the accounts. Cubits.
//
// Near the eye they are the walks' scanned figures (rig-crowd.ts). Past that range the same people, on the same spots, are a robed shape of a few dozen
// triangles, so a court seen from the hill opposite is not empty.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand } from './jerusalem-terrain.ts';
import { clothTint, RigCrowd } from './rig-crowd.ts';
import type { FigureSpec } from './robed-figures.ts';

type Who = NonNullable<FigureSpec['kind']>;
type Add = Omit<FigureSpec, 'seed' | 'y'> & { y?: number };

export function herodPeople(ground: (x: number, z: number) => number, phone: boolean): FigureSpec[] {
  const out: FigureSpec[] = []; let seed = 900;
  const add = (f: Add) => { const y = f.y ?? ground(f.x, f.z); out.push({ ...f, y, to: f.to ? [f.to[0], f.to[1] || ground(f.to[0], f.to[2]), f.to[2]] : undefined, seed: seed++ } as FigureSpec); };
  /** A knot of people round one who speaks. */
  const knot = (x: number, z: number, n: number, kinds: Who[], spread = 2.3) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rand(seed) * 0.5, r = spread * (0.75 + rand(seed + 7) * 0.6), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      add({ x: px, z: pz, yaw: Math.atan2(px - x, pz - z), action: k === 0 ? 'stand' : 'listen', kind: kinds[k % kinds.length]! });
    }
  };
  /** A family or a few friends going one way, close together. */
  const party = (x: number, z: number, tx: number, tz: number, kinds: Who[], carry = -1) => {
    const L = Math.hypot(tx - x, tz - z) || 1, dx = (tx - x) / L, dz = (tz - z) / L, phase = rand(seed + 5);   // one phase: they set out, turn round and come back together
    kinds.forEach((kind, k) => { const s = (k % 2 ? 1 : -1) * (0.9 + rand(seed) * 0.5), b = Math.floor(k / 2) * 2.1 + rand(seed + 3); add({ x: x - dx * b - dz * s, z: z - dz * b + dx * s, yaw: Math.atan2(-dx, -dz), phase, action: k === carry ? 'carry-basket' : 'walk', props: k === carry ? ['basket'] : [], kind, to: [tx - dx * b - dz * s, 0, tz - dz * b + dx * s] }); });
  };
  const full = !phone;

  // the southern stair and the pavement before it: up by the right hand, down by the left (Middot 2:2)
  party(-34, -410, -40, -352, ['man', 'woman', 'youth', 'elder'], 1); party(24, -404, 38, -352, ['man', 'man', 'youth']); party(-60, -352, -72, -398, ['elder', 'man']);
  knot(14, -388, 5, ['elder', 'man', 'youth', 'man', 'woman']); knot(-66, -386, 4, ['woman', 'woman', 'man', 'child']); knot(58, -392, 4, ['man', 'man', 'elder']);
  for (const [x, z] of [[-20, -368], [-17.6, -368.4], [2, -362], [4.5, -361.5], [66, -366]] as const) add({ x, z, yaw: Math.PI * 0.95, action: 'stand', kind: rand(x) < 0.4 ? 'woman' : 'man' });
  // pilgrims under the great courses at the corner: the height of a stone is read against a person
  for (const [x, z, yaw, kind] of [[128, -353.5, 3.0, 'man'], [131, -355, 2.7, 'elder'], [133.4, -352.6, 3.3, 'youth'], [148, -351.6, 2.9, 'woman'], [150.4, -352.4, 3.2, 'child']] as const) add({ x, z, yaw, action: 'stand', kind });
  if (full) { party(-90, -426, -30, -400, ['man', 'woman', 'child']); party(58, -424, 50, -372, ['man', 'youth', 'man'], 0); }

  // the royal portico: the changers behind their tables, buyers before them, others talking between the columns
  for (const [i, x] of [-150, -131, -112, 92, 111, 130, 176].entries()) {
    add({ x: x - 0.6, z: -281.8, yaw: Math.PI, action: 'stand', kind: i % 2 ? 'elder' : 'man' });
    add({ x: x - 1.4, z: -275.6, yaw: 0.1, action: 'listen', kind: 'man' }); if (i % 2 === 0) add({ x: x + 1, z: -274.8, yaw: -0.1, action: 'listen', kind: i % 3 ? 'man' : 'woman' });
  }
  knot(-96, -313, 5, ['elder', 'man', 'man', 'youth']); knot(-40, -318, 4, ['man', 'elder', 'man']); knot(30, -309, 5, ['man', 'elder', 'man', 'youth', 'man']); knot(110, -316, 4, ['man', 'elder', 'man']);
  party(-150, -308, -60, -308, ['man', 'elder']); party(70, -319, -20, -319, ['man', 'man', 'youth'], 1);

  // the outer court
  party(-48, -250, -20, -120, ['man', 'woman', 'child', 'youth']); party(50, -248, 120, -150, ['man', 'man', 'elder'], 0); party(150, -210, 60, -190, ['woman', 'woman', 'youth'], 1);
  knot(-10, -196, 6, ['elder', 'man', 'youth', 'man', 'woman', 'man']); knot(96, -170, 5, ['man', 'elder', 'man', 'woman']); knot(-100, -180, 5, ['man', 'man', 'elder', 'youth']);
  knot(168, -228, 4, ['man', 'woman', 'man']); knot(-20, -128, 4, ['man', 'elder', 'man']);
  if (full) { knot(-150, -230, 5, ['man', 'elder', 'man', 'youth']); knot(40, -220, 4, ['woman', 'man', 'child', 'woman']); party(-140, -150, -176, -78, ['man', 'elder']); knot(-60, 132, 5, ['man', 'elder', 'man']); party(120, 140, 20, 128, ['man', 'woman', 'youth']); knot(170, 136, 4, ['man', 'man', 'elder']); knot(-186 + 60, 122, 4, ['man', 'youth', 'elder']); party(-210 + 6, -120, -204, 0, ['man', 'man']); }

  // Solomon's portico: people walking and people gathered round teachers under the roof
  knot(279, -74, 7, ['elder', 'man', 'youth', 'man', 'man', 'elder', 'man'], 2.7); knot(274, -46, 5, ['elder', 'man', 'man', 'youth']); knot(291, -84, 4, ['elder', 'man', 'youth', 'man']); knot(277, 74, 5, ['elder', 'man', 'man']);
  party(276, 30, 276, 0, ['man', 'elder']); party(262, -30, 256, 60, ['man', 'woman', 'youth', 'child']); knot(246, -44, 4, ['man', 'woman', 'elder', 'man']); knot(240, 44, 5, ['man', 'man', 'youth', 'elder']);
  party(258, -120, 230, -30, ['man', 'woman', 'man'], 1);

  // before the balustrade and its notices: foreigners looking in, a gatekeeper at the opening
  add({ x: 203.4, z: -13.6, yaw: Math.PI / 2, action: 'stand', kind: 'man' }); add({ x: 204.2, z: -15.8, yaw: 1.4, action: 'listen', kind: 'woman' }); add({ x: 206.4, z: -11.4, yaw: 1.8, action: 'listen', kind: 'elder' });
  add({ x: 196.4, z: 6.8, yaw: -Math.PI / 2, action: 'guard', kind: 'levite' }); add({ x: 196.4, z: -6.8, yaw: -Math.PI / 2, action: 'guard', kind: 'levite' });
  knot(222, 21, 5, ['man', 'man', 'woman', 'elder', 'youth']); knot(226, -26, 4, ['man', 'elder', 'man']);
  // up the terrace to the east gate; a few waiting at its side, one sitting-place left empty (Acts 3:2 is read, not acted)
  party(200, 2.5, 178, 1.5, ['man', 'woman', 'youth', 'elder']); party(178, -3, 199, -3.4, ['man', 'man']);
  add({ x: 175.8, z: 11.5, yaw: -1.2, action: 'stand', kind: 'levite' }); add({ x: 175.8, z: -11.5, yaw: -1.9, action: 'stand', kind: 'levite' }); knot(180.5, -19, 3, ['woman', 'elder', 'man'], 1.7);
  add({ x: 98, z: -90, yaw: 0, action: 'guard', kind: 'levite' }); add({ x: -15, z: -90, yaw: 0, action: 'guard', kind: 'levite' });

  // the women's court, and the chests under its southern porch
  knot(90, -30, 5, ['man', 'elder', 'woman', 'man', 'woman']); knot(98, 27, 6, ['woman', 'woman', 'elder', 'woman', 'youth', 'woman']); knot(140, 6, 4, ['man', 'woman', 'man', 'child']); knot(66, -20, 4, ['man', 'elder', 'man']); knot(68, 17, 4, ['man', 'man', 'youth']);
  // (they turn back before the place where the tour looks up at the gate: nearer than that they were heads along the foot of the picture)
  party(118, 2, 84, 1.4, ['man', 'woman', 'youth', 'man']); party(120, 40, 88, 38, ['woman', 'woman', 'child']);
  add({ x: 88.4, z: -48.4, yaw: -0.1, action: 'stand', kind: 'woman' });                                          // one who came by herself
  for (const [x, z, y, kind] of [[81.2, -48.4, -0.2, 'man'], [116.8, -48, 0, 'man'], [77.4, -47.6, 0.3, 'youth'], [79, -45.4, -2.4, 'priest'], [112.8, -47.8, 0, 'elder']] as const) add({ x, z, yaw: y, action: 'listen', kind });
  // singers on the fifteen steps: the Mishnah (Sukkah 5:4) sets the Levites there at the feast
  for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 1.9, r = 13.2 - (k % 2) * 3.4; add({ x: 30 + Math.cos(a) * r, z: Math.sin(a) * r * 1.05, yaw: -Math.PI / 2 - a * 0.6, action: k % 4 === 1 ? 'stand' : 'sing', kind: 'levite' }); }

  // Israel's court and the priests'
  knot(19, -24, 4, ['man', 'elder', 'man']); knot(19.5, 22, 4, ['man', 'man', 'elder']); for (const z of [-11, -8.6, 9.4, 12]) add({ x: 17.4, z, yaw: Math.PI / 2, action: 'pray', kind: 'man' });
  for (const [x, z, y, a] of [[-24, -6.5, -1.6, 'stand'], [-22.6, 5.6, -1.5, 'stand'], [-3.4, -9.4, 1.2, 'stand']] as const) add({ x, z, y: 16.55, yaw: y, action: a, kind: 'priest' });
  add({ x: -30.8, z: -21.6, yaw: 0.6, action: 'stand', kind: 'priest' }); add({ x: -29, z: -28, yaw: 1.5, action: 'stand', kind: 'priest' }); add({ x: -38.6, z: -23.6, yaw: -0.9, action: 'listen', kind: 'priest' });
  party(-13, -54, -26, -60 + 18, ['priest', 'priest']); knot(6.5, -34, 3, ['priest', 'priest', 'priest'], 1.8); knot(-20, 30, 4, ['priest', 'priest', 'levite']); knot(6, 34, 3, ['priest', 'levite', 'priest'], 1.7);
  add({ x: -33.4, z: 15, yaw: Math.PI, action: 'water-jar', props: ['jar'], kind: 'levite', to: [-33.4, 0, 40] }); add({ x: -48.6, z: 13.5, yaw: -Math.PI / 2, action: 'stand', kind: 'priest' }); add({ x: -48.6, z: -13.5, yaw: -Math.PI / 2, action: 'stand', kind: 'priest' });

  // the garrison by the stair of the fortress
  for (const [x, z] of [[-198.6, 111.4], [-171.4, 111.4], [-190, 147.6], [-180, 147.6]] as const) add({ x, z, yaw: 0, action: 'guard', props: ['spear', 'shield'], kind: 'man' });
  for (const [x, z] of [[-188, 122], [-182, 126], [-187.4, 131]] as const) add({ x, z, yaw: 0.1, action: 'guard', props: ['spear'], kind: 'man' }); knot(-177, 108.6, 6, ['man', 'elder', 'man', 'youth', 'man']); knot(-203, 104, 5, ['man', 'man', 'woman', 'elder']); knot(-150, 96 + 16, 4, ['man', 'man', 'elder']);
  return phone ? out.filter((_, i) => i % 5 !== 4) : out;
}

/** The figure drawn past the range of the scanned ones. */
function farFigure(): THREE.BufferGeometry {
  const robe = new THREE.LatheGeometry([[0.27, 0], [0.25, 0.5], [0.2, 1.0], [0.24, 1.32], [0.1, 1.48]].map(([r, y]) => new THREE.Vector2(r, y)), 7).scale(1, 1, 0.78);
  const head = new THREE.SphereGeometry(0.115, 7, 5).translate(0, 1.6, 0);
  const g = mergeGeometries([robe.toNonIndexed(), head.toNonIndexed()])!; g.deleteAttribute('uv'); return g;
}

export interface Life { group: THREE.Group; ready: Promise<void>; update(t: number, camera: THREE.Camera): void; specs: readonly FigureSpec[]; crowd: RigCrowd }
export function buildLife(specs: FigureSpec[], o: { unitsPerMetre: number; phone: boolean; keepClear: { x: number; z: number }[]; /** the floor under a point, as the people's own places are given */ ground?: (x: number, z: number) => number }): Life {
  const group = new THREE.Group(); group.name = 'People (illustrative)';
  const reach = o.phone ? 42 : 80;
  const crowd = new RigCrowd(specs, { unitsPerMetre: o.unitsPerMetre, phone: o.phone, animateRadius: reach, keepClear: o.keepClear, minClear: 5, ground: o.ground });
  group.add(crowd); group.userData.walking = crowd.walking;
  const cells = new Map<string, FigureSpec[]>(), size = 25 * o.unitsPerMetre;
  for (const s of crowd.specs) { const k = `${Math.floor(s.x / size)}:${Math.floor(s.z / size)}`; cells.set(k, [...(cells.get(k) ?? []), s]); }
  const geo = farFigure(), mat = new THREE.MeshStandardMaterial({ color: '#cbbda2', roughness: 0.95, name: 'Far robes' }), far: THREE.InstancedMesh[] = [], going: [THREE.InstancedMesh, number, FigureSpec][] = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), tall = (s: FigureSpec) => (s.kind === 'child' ? 0.68 : 1);
  for (const list of cells.values()) {
    const m = new THREE.InstancedMesh(geo, mat, list.length), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = o.unitsPerMetre;
    list.forEach((s, i) => { m.setMatrixAt(i, new THREE.Matrix4().compose(v.set(s.x, s.y, s.z), q.setFromEuler(e.set(0, s.yaw, 0)), new THREE.Vector3(k, k * (s.kind === 'child' ? 0.68 : 1), k))); m.setColorAt(i, clothTint(s)); if (s.to) going.push([m, i, s]); });
    m.name = 'Far people'; m.castShadow = true; m.receiveShadow = true; m.userData.dynamic = m.userData.bakeIgnore = true; m.computeBoundingSphere(); group.add(m); far.push(m);
  }
  const eye = new THREE.Vector3();
  return {
    group, ready: crowd.ready, specs: crowd.specs, crowd,
    update(t, camera) {
      crowd.update(t, camera);
      eye.setFromMatrixPosition(camera.matrixWorld); group.worldToLocal(eye);
      for (const m of far) m.visible = eye.distanceTo(m.boundingSphere!.center) - m.boundingSphere!.radius >= reach * o.unitsPerMetre;
      // who is on his way is on his way there too, so nobody jumps when he comes near
      for (const [m, i, s] of going) if (m.visible) { const at = crowd.stateAt(s, t), k = o.unitsPerMetre; m.setMatrixAt(i, M.compose(at.position, Q.setFromAxisAngle(UP, at.yaw), S.set(k, k * tall(s), k))); m.instanceMatrix.needsUpdate = true; }
    },
  };
}
