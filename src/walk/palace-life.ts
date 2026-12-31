import * as THREE from 'three';
import { type FigureSpec } from './robed-figures';
import { RigCrowd } from './rig-crowd.ts';
import { type TreeSpot } from './jerusalem-flora';
import { localNatural, PALACE_FRAME, rand } from './jerusalem-terrain';
import { plasterMaterial } from './jerusalem-surfaces';

// People, trees and the city below Solomon's royal precinct (walks spec §3.4 MUST 7, §4.2 E):
// 30–60 figures in the Great Court and the porches — officials walking between the halls, guards with spear and
// shield at the gates, servants carrying jars and baskets, petitioners waiting before the Porch of Judgment — none in
// the throne hall nearer than 10 m to the throne and none on its steps (the throne is empty); olive terraces east and
// west; the City of David's roofs below to the south (Nehemiah's house kit, un-ruined); tethered mules are left out
// (no asset holds up at that distance yet). Everything illustrative; units are the palace's cubits.

export interface PalaceLifeInput {
  ground: (x: number, z: number) => number;
  cubit: () => number;
  phone: boolean;
  /** Tour-stop and review camera positions (cubits): no procedural figure within 10 m of one (review 11-23 §3.1). */
  cameras: { x: number; z: number }[];
}

export function buildPalaceLife(inp: PalaceLifeInput): { group: THREE.Group; crowd: RigCrowd; trees: TreeSpot[]; update(t: number, cam: THREE.Camera): void } {
  const group = new THREE.Group();
  group.name = 'Palace · people, trees, city (illustrative)';
  const specs: FigureSpec[] = [];
  let seed = 500;
  const minC = 10 / inp.cubit();   // 10 m in cubits
  // A camera inside a room only guards that room: a wall between is as good as distance. Room boxes in cubits.
  const HALL = { x0: -50, x1: 50, z0: -95, z1: -45 }, THRONE = { x0: -25, x1: 25, z0: -34, z1: 44 };
  const roomOf = (c: { x: number; z: number }) => [HALL, THRONE].find((r) => c.x >= r.x0 && c.x <= r.x1 && c.z >= r.z0 && c.z <= r.z1) ?? null;
  const cams = inp.cameras.map((c) => ({ ...c, room: roomOf(c) }));
  const inRoom = (r: { x0: number; x1: number; z0: number; z1: number } | null, x: number, z: number) => !r || (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
  const clear = (x: number, z: number) => cams.every((c) => !inRoom(c.room, x, z) || Math.hypot(c.x - x, c.z - z) > minC);
  // every placement jittered ± 0.35 m and ± 20° so no two stand in a grid (review §3.4)
  const jit = (k: number) => (rand(k * 7.3 + 0.5) - 0.5) * 0.7 / inp.cubit();
  const add = (f: Omit<FigureSpec, 'seed'>) => {
    const s = seed++;
    const off = f.fixed ? 0 : 1, g = { ...f, x: f.x + off * jit(s), z: f.z + off * jit(s + 100), yaw: f.yaw + (rand(s * 3.1) - 0.5) * 0.7, seed: s };
    if (clear(g.x, g.z) && (!g.to || clear(g.to[0], g.to[2]))) specs.push(g);
    else console.warn('palace figure dropped (within 10 m of a camera):', f.action, f.x, f.z);
  };
  const keep = (k: number) => !inp.phone || k % 2 === 0;
  const C = 0; // court level

  // guards inside the south gate (stop 2's camera is 10 m off; the review's free view P-A stands at the jamb) and at
  // the Porch of Pillars' wing walls
  for (const [x, z, yaw] of [[-9, -103, Math.PI], [9, -103, Math.PI], [-21, -20, Math.PI * 0.5], [21, -20, -Math.PI * 0.5]] as const) {
    add({ x, y: C, z, yaw, action: 'guard', props: ['spear', 'shield', 'sword'] });
  }
  // officials and servants crossing the court east and west of the hall's south steps, gate to hall to porch
  for (let k = 0; k < 14; k++) {
    if (!keep(k)) continue;
    const side = k % 2 ? 1 : -1;
    const x0 = side * (14 + rand(k * 3) * 22), z0 = side < 0 ? -92 + rand(k * 3 + 1) * 8 : -108 + rand(k * 3 + 1) * 12;
    const x1 = side * (14 + rand(k * 5) * 22), z1 = -58 + rand(k * 5 + 1) * 10;
    const carrying = k % 3 === 0;
    add({ x: x0, y: C, z: z0, yaw: 0, action: carrying ? 'water-jar' : 'walk', kind: k % 5 === 0 ? 'elder' : 'man', props: carrying ? ['jar'] : [], to: [x1, C, z1] });
  }
  // groups of three to seven doing one thing: petitioners waiting before the Porch of Pillars, officials talking
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; add({ x: -36 + Math.cos(a) * 2.2, y: C, z: -24 + Math.sin(a) * 1.8, yaw: Math.atan2(Math.cos(a), Math.sin(a)), action: k === 0 ? 'stand' : 'listen', kind: k === 3 ? 'woman' : k === 0 ? 'elder' : 'man' }); }
  for (let k = 0; k < 5; k++) add({ x: 34 + k * 1.3, y: C, z: -30 - (k % 2) * 1.5, yaw: Math.PI * 0.9, action: k === 2 ? 'stand' : 'listen', kind: k === 4 ? 'youth' : 'man' });
  for (let k = 0; k < 5; k++) add({ x: 42 + (k % 3) * 1.6, y: C, z: -38 - Math.floor(k / 3) * 1.5, yaw: -Math.PI * 0.6, action: k === 1 ? 'stand' : 'listen', kind: k === 0 ? 'elder' : 'man' });
  // servants with baskets by the Forest house's east door; a scribe group at the colonnade's north-west end
  for (let k = 0; k < 4; k++) add({ x: 55 + k * 1.6, y: C, z: -66 + (k % 2) * 2, yaw: -Math.PI / 2, action: 'carry-basket', props: ['basket'], to: [55 + k * 1.6, C, -100] });
  for (let k = 0; k < 6; k++) if (keep(k)) add({ x: -45 + (k % 3) * 1.5, y: 1.2, z: -50 - Math.floor(k / 3) * 1.6, yaw: Math.PI / 2, action: k === 1 ? 'read' : 'listen', props: k === 1 ? ['scroll'] : [] });
  // the north terrace: a few at its ends looking up to the temple; three on the stair below
  for (let k = 0; k < 5; k++) add({ x: (k < 3 ? -32 : 30) + (k % 3) * 2.6, y: 3.6, z: 113 + (k % 2) * 1.5, yaw: Math.PI, action: k === 2 ? 'pray' : 'stand', kind: k % 2 ? 'woman' : 'man' });
  for (let k = 0; k < 3; k++) add({ x: -20 + k * 2, y: 0.3 * (2 + k), z: 91.8 + k * 1.2, fixed: true, yaw: Math.PI, action: 'walk', kind: k === 1 ? 'woman' : 'man', props: k === 2 ? ['jar'] : [] });
  // outside the south gate, the approach: people coming up on the east side (the review's P-A stands at the west jamb)
  for (let k = 0; k < 6; k++) if (keep(k)) add({ x: 22 + k * 3.6, y: -1.2, z: -152 + (k % 3) * 2, yaw: 0, action: 'walk', kind: k % 3 === 1 ? 'woman' : 'man', props: k === 4 ? ['basket'] : [], to: [12 + k * 2.5, -1.2, -131] });
  // the north court: servants crossing toward the inner court; a group by the inner court's west wall
  for (let k = 0; k < 4; k++) if (keep(k)) add({ x: 22 + k * 3, y: C, z: 58 + k * 2, yaw: Math.PI / 2, action: k % 2 ? 'water-jar' : 'walk', kind: k === 1 ? 'woman' : 'man', props: k % 2 ? ['jar'] : [], to: [-8 + k * 2, C, 62 + k] });
  for (let k = 0; k < 5; k++) add({ x: -62 + (k % 3) * 1.5, y: C, z: 28 + Math.floor(k / 3) * 1.6, yaw: Math.PI * 0.4, action: k === 0 ? 'stand' : 'listen', kind: k === 2 ? 'woman' : k === 0 ? 'elder' : 'man' });

  // outside the south gate, for stop 2 (camera 14 m out on the axis): a guard at the east jamb and three men waiting by
  // the steps on the same side. The west jamb is left empty: the review's free view P-A stands there, within 10 m.
  add({ x: 9.6, y: -1.2, z: -126.5, yaw: 0.25, action: 'guard', props: ['spear', 'shield', 'sword'] });
  add({ x: 14.5, y: -1.2, z: -128.5, yaw: 2.2, action: 'stand', kind: 'elder' });
  add({ x: 16.6, y: -1.2, z: -127.6, yaw: -2.0, action: 'listen' });
  add({ x: 15.8, y: -1.2, z: -130.4, yaw: -0.4, action: 'listen', kind: 'youth' });

  // no robed figure within 10 m of any tour camera or the free views P-A, P-B (art review 3.1)
  const keepClear = [...inp.cameras, { x: -16, z: -125 }, { x: 0, z: 29.5 }];
  const crowd = new RigCrowd(specs, { unitsPerMetre: 1 / inp.cubit(), phone: inp.phone, animateRadius: inp.phone ? 50 : 90, keepClear, minClear: 10 });
  group.add(crowd); group.userData.walking = crowd.walking;

  // olive terraces east and west, a few pomegranates in the court's corners; thorn on the slopes
  const trees: TreeSpot[] = [];
  let sd = 1;
  const tree = (x: number, z: number, species: TreeSpot['species'], scale = 1) => trees.push({ x, y: inp.ground(x, z), z, species, scale, seed: sd++ });
  for (let k = 0; k < (inp.phone ? 70 : 150); k++) {
    const side = k % 2 ? 1 : -1;
    const x = side * (110 + rand(k * 3) * 230), z = -260 + rand(k * 3 + 1) * 480;
    if (z > 150 && Math.abs(x) < 140) continue;
    tree(x, z, rand(k * 7) < 0.8 ? 'olive' : 'thorn', 1 + rand(k) * 0.2);
  }
  for (const [x, z] of [[-84, -114], [84, -114], [-84, 40], [84, 40]] as const) tree(x, z, 'pomegranate', 0.95);

  // The City of David's roofs below to the south: mud-plastered houses, flat roofs with parapets, un-ruined.
  {
    const mud = plasterMaterial('#b39a78', inp.cubit, true);
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mud, 260);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let k = 0; k < 900 && n < 260; k++) {
      const x = -150 + rand(k * 3) * 300, z = -190 - rand(k * 3 + 1) * 330;
      // along the ridge line running south-south-west from the precinct
      const ridgeX = -10 - (z + 190) * 0.2;
      if (Math.abs(x - ridgeX) > 70 + rand(k) * 30) continue;
      const w = 7 + rand(k * 5) * 5, d = 6 + rand(k * 7) * 4, h = 5.5 + rand(k * 11) * 1.8 + (rand(k * 13) < 0.15 ? 4.5 : 0);
      const gy = inp.ground(x, z) - 1;
      m.compose(new THREE.Vector3(x, gy + h / 2, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.floor(rand(k * 17) * 2) * Math.PI) / 2 + (rand(k) - 0.5) * 0.1), new THREE.Vector3(w, h, d));
      body.setMatrixAt(n, m);
      body.setColorAt(n, new THREE.Color().setScalar(0.88 + rand(k * 19) * 0.18));
      n++;
    }
    body.count = n;
    body.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    body.castShadow = true; body.receiveShadow = true; body.userData.dynamic = true;
    body.computeBoundingSphere();
    group.add(body);
  }
  void localNatural; void PALACE_FRAME;
  return { group, crowd, trees, update: (t, cam) => crowd.update(t, cam) };
}
