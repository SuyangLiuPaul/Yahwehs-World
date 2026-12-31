import { houseShellParts } from './jerusalem-surfaces';
import * as THREE from 'three';
import { insideCity, ringPoint, ringS, RING_SEGS, wallThick, type NehemiahPlan } from './nehemiah';
import { FOOTING, type Tracks } from './terrain/ground.ts';
import { cityFooting, fbm, rand, vnoise } from './jerusalem-terrain';
import { plasterMaterial, roughStoneMaterial, timberMaterial } from './jerusalem-surfaces';
import { type FigureSpec, type Prop } from './robed-figures';
import { RigCrowd } from './rig-crowd.ts';
import { type TreeSpot } from './jerusalem-flora';

// Nehemiah's Jerusalem, the things the wall plan does not carry (walks spec §4.1 C, D, F):
//
//   BUILDING (stops 1–6; Neh 3–4; 6:1) — pole-and-lashing scaffolds at fourteen stations, every one manned; stacks
//   of squared blocks, timber baulks, lime pits, jars and baskets; earth ramps for hauling; rubble in long heaps at the
//   inner foot of the wall and choking the east slope ("there is too much rubble", 4:10); burned beams near the
//   gates; door leaves NOT hung ("I had not yet set up the doors in the gates", 6:1) — on trestles with carpenters at
//   the Sheep, Fish and Old Gates, a timber barricade elsewhere. About 240 people (phone 120) in gangs, one hand to
//   the work and a weapon in the other (4:17), swords at their sides (4:18), armed families behind the low places
//   (4:13), priests in white at the Sheep Gate (3:1), Shallum's daughters at their stretch (3:12), and a trumpeter
//   beside a cloaked figure on the wall near the Valley Gate (4:18) — unlabelled.
//
//   DEDICATION (stops 7–14; Neh 8; 12:27–43) — scaffolds and heaps gone, a little swept rubble left; two choirs on the
//   wall in the order of 12:31–40 (singers with cymbals, harps and lyres, then leaders, then priests with trumpets);
//   Ezra on the wooden platform with six men on his right hand and seven on his left (8:4), the scroll ruled tone
//   only, and the assembly standing before it; leafy booths on roofs, in the square and the temple court (8:16).
//
//   BOTH — the city inside: "wide and large, but the people within it were few and no houses had been built" (7:4),
//   yet many repaired "opposite his own house" (3:10, 23, 28–30): about 140 houses from five modules, mud-plastered,
//   flat-roofed with parapets, ~40 % ruins, denser on the City of David ridge and Ophel and near the temple, thinner
//   and more ruined to the west. Olive, fig and pomegranate; date palms and green only in the King's Garden.
//
// Everything here is interpretive and labelled so in Evidence; nothing touches the plan (wallTop, gates, towers and
// the tour's collision are unchanged). Units: cubits, in Nehemiah's frame; the caller adds the groups to its
// cubit-scaled root.

export type WalkState = 'building' | 'dedication';

export interface WorksInput {
  plan: NehemiahPlan;
  cubit: () => number;
  phone: boolean;
  /** Tour legs as polylines (cubits) that nothing may be placed on. */
  avoid: { x: number; z: number }[][];
  /** the hills as their triangles are drawn (cubits) */
  drawn?: (x: number, z: number) => number;
  /** the wall-walk as its rows are drawn (nehemiah.ts drawnWallTop) */
  wallWalk?: (s: number) => number;
}

export interface Works {
  trees: TreeSpot[];
  building: THREE.Group;
  dedication: THREE.Group;
  always: THREE.Group;
  /** House colliders, cubits. */
  collidersC: THREE.Box3[];
  /** Ring positions (s ± half length) of the scaffolded bays: no merlons there while building. */
  bays: [number, number][];
  crowds: { building: RigCrowd; dedication: RigCrowd; always: RigCrowd };
  update(t: number, camera: THREE.Camera, state: WalkState): void;
  /** Keeps the procedural surfaces' cubit in step with the Measures slider. */
  setCubit(c: number): void;
  counts: { houses: number; ruins: number; stations: number; buildingPeople: number; dedicationPeople: number; alwaysPeople: number };
  /** cubits: each station's lime pit (smoke, dust) and the middle of its scaffold (dust kicked up at the wall foot) */
  limePits: THREE.Vector3[];
  stationCentres: THREE.Vector3[];
}

const UPM_CUBIT = (c: number) => 1 / c; // scene units (cubits) per metre

/** An instanced bucket of unit primitives that are placed by (from, to, radius) or by box. */
class Bucket {
  readonly mats: THREE.Matrix4[] = [];
  readonly cols: THREE.Color[] = [];
  constructor(readonly geo: THREE.BufferGeometry, readonly mat: THREE.Material, readonly cast = true) {}
  box(cx: number, y0: number, cz: number, w: number, h: number, d: number, rotY = 0, col?: THREE.Color, tilt?: THREE.Euler): void {
    const q = new THREE.Quaternion().setFromEuler(tilt ?? new THREE.Euler(0, rotY, 0));
    this.mats.push(new THREE.Matrix4().compose(new THREE.Vector3(cx, y0 + h / 2, cz), q, new THREE.Vector3(w, h, d)));
    this.cols.push(col ?? new THREE.Color(1, 1, 1));
  }
  pole(a: THREE.Vector3, b: THREE.Vector3, r: number, col?: THREE.Color): void {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    this.mats.push(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(r, len, r)));
    this.cols.push(col ?? new THREE.Color(1, 1, 1));
  }
  at(m: THREE.Matrix4, col?: THREE.Color): void { this.mats.push(m); this.cols.push(col ?? new THREE.Color(1, 1, 1)); }
  build(name: string): THREE.InstancedMesh | null {
    if (!this.mats.length) return null;
    const mesh = new THREE.InstancedMesh(this.geo, this.mat, this.mats.length);
    this.mats.forEach((m, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, this.cols[i]!); });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = this.cast;
    mesh.receiveShadow = true;
    mesh.userData.dynamic = true;
    if (name.includes('rubble') || name.startsWith('Rubble bank')) mesh.userData.bakeIgnore = true;
    mesh.name = name;
    mesh.computeBoundingSphere();
    return mesh;
  }
}

function distToPolyline(x: number, z: number, pl: { x: number; z: number }[]): number {
  let best = Infinity;
  for (let i = 0; i < pl.length - 1; i++) {
    const a = pl[i]!, b = pl[i + 1]!;
    const dx = b.x - a.x, dz = b.z - a.z;
    const L2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2));
    best = Math.min(best, (a.x + dx * t - x)**2 + (a.z + dz * t - z)**2);
  }
  if (pl.length === 1) return Math.hypot(pl[0]!.x - x, pl[0]!.z - z);
  return Math.sqrt(best);
}

/** Distance (cubits) from a point to the wall's centre line. */
function distToRing(x: number, z: number): number {
  const p = ringPoint(ringS(x, z));
  return Math.hypot(p.x - x, p.z - z);
}

// All street alignments are illustrative. Keep the wear on the earth,
// leaving the stone steps, square, pool and upper temple paving alone.
function cityLanes(map: Tracks, plan: NehemiahPlan) {
  type Point = [number, number];
  const junctions: Point[] = [];
  for (const x of [plan.citySteps.x0,plan.citySteps.x1]) {
    map.stroke('edge',1.62,.81,[[x,plan.citySteps.z0],[x,plan.citySteps.z1]]);
  }
  function lane(...points: Point[]) {
    map.stroke('wear', 5.3, .95, points);
    const curve = new THREE.SplineCurve(points.map(([x,z]) => new THREE.Vector2(x,z)));
    for (const p of curve.getPoints(points.length*8)) junctions.push([p.x,p.y]);
  }
  const gate = (id: string): Point => {
    const g = plan.gates.find(g => g.id === id)!;
    return [g.x, g.z];
  };
  // From the pool up the eastern ridge, then across the saddle to the north.
  lane(gate('dung'),[-34,-298],[-17,-279],[0,-269],[34,-268],gate('fountain'));
  lane([34,-268],[34,-193],[41,-129],[43,-87],[41,-52],[48,-23],[57,7],[72,19],gate('water'));
  lane(gate('valley'),[-164,7],[-105,27],[-43,18],[11,12],[57,7]);
  lane([57,7],[47,72],[40,130],[45,196],[33,256],[14,305],gate('fish'));
  lane([40,130],[72,144],[126,143],[149,132],gate('horse'));
  lane(gate('old'),[-76,319],[-15,314],[47,303],[119,312],gate('sheep'));
  lane([119,312],[154,307],gate('miphkad'));
  lane([154,307],[174,285],[179,254],gate('east'));
  // The masons work on the outer north face, below Meah and Hananel.
  lane(gate('fish'),[-13,359],[14,364],[58,359],[116,361],[146,354],gate('sheep'));
  for (const g of plan.gates) {
    const {nx,nz} = g.seg;
    map.stroke('wear',4.8,.92,[[g.x-8*nx,g.z-8*nz],[g.x,g.z],[g.x+29*nx,g.z+29*nz]]);
  }
  for (const seg of RING_SEGS) for (let d = 0; d < seg.L; d += 1.4) {
    const s = seg.s0 + d;
    if (plan.gates.some(g => Math.abs(g.s-s) < 4.5)) continue;
    const x = seg.ax+seg.dx*d, z = seg.az+seg.dz*d, offset = wallThick(s)/2;
    for (const side of [-1,1]) map.dab('edge',x+side*seg.nx*offset,z+side*seg.nz*offset,2.4+rand(s)*.94,.83);
  }
  return (x: number, z: number, w: number, d: number, rot: number, ruin = false) => {
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const local = (a: number, b: number): Point => [x+a*cs+b*sn,z-a*sn+b*cs];
    const corners = [local(-w/2,-d/2),local(w/2,-d/2),local(w/2,d/2),local(-w/2,d/2)];
    for (let i = 0; i < 4; i++) map.stroke('edge',1.73,.71,[corners[i]!,corners[(i+1)%4]!]);
    if (ruin) return;
    const door = local(0,-d/2), step = local(0,-d/2-3);
    let best = Infinity, closest = step;
    for (const p of junctions) {
      const cost = (p[0]-step[0])**2+(p[1]-step[1])**2;
      if (cost >= best) continue;
      // Two front doors on the same side of the stepped street can face
      // away from one another. Don't take a shortcut through the other house.
      const blocked = plan.houses.some(h => {
        if (h.x === x && h.z === z) return false;
        const ax = p[0]-step[0], az = p[1]-step[1];
        const t = THREE.MathUtils.clamp(((h.x-step[0])*ax+(h.z-step[1])*az)/(cost || 1),0,1);
        return Math.abs(step[0]+t*ax-h.x) < h.w/2+1 && Math.abs(step[1]+t*az-h.z) < h.d/2+1;
      });
      if (!blocked) { closest = p; best = cost; }
    }
    // If the lane is behind the house, turn around its nearer corner.
    const route = [door, step];
    const dx = closest[0]-x, dz = closest[1]-z;
    if (dx*sn+dz*cs > -d/2) {
      const side = dx*cs-dz*sn < 0 ? -1 : 1;
      route.push(local(side*(w/2+3),-d/2-3));
      if (dx*sn+dz*cs > d/2) route.push(local(side*(w/2+3),d/2+3));
    }
    map.stroke('wear',2.08,.78,[...route,closest]);
    junctions.push(step);
  };
}

export function buildNehemiahWorks(inp: WorksInput): Works {
  const { plan, phone } = inp;
  const cubit = inp.cubit;
  const site = cityFooting(cubit, phone);
  const doorstep = site && cityLanes(site.tracks, plan);
  for (const h of plan.houses) doorstep?.(h.x,h.z,h.w,h.d,0);
  const ground = (x: number, z: number) => plan.terrainVisualC(x, z), walkAt = inp.wallWalk ?? plan.wallTop;
  const building = new THREE.Group(); building.name = 'Nehemiah · building state (Neh 3–4; 6:1)';
  const dedication = new THREE.Group(); dedication.name = 'Nehemiah · dedication state (Neh 8; 12:27–43)';
  const always = new THREE.Group(); always.name = 'Nehemiah · the city inside (Neh 7:4)';
  const collidersC: THREE.Box3[] = [];

  // ── materials, in the walk's palette (§2.0: old stone #a79a84, new stone #cdbf9f, soot #3b3531, mud plaster #b39a78)
  const poleMat = timberMaterial('#8a7a68', cubit, true, true);
  const plankMat = timberMaterial('#9a8466', cubit, true);
  const freshTimber = timberMaterial('#a98a62', cubit, false);
  const doorMat = timberMaterial('#7d5f42', cubit, false);
  const rubbleMat = roughStoneMaterial('#a79a84', cubit);
  const blockMat = roughStoneMaterial('#cdbf9f', cubit);
  const mudMat = plasterMaterial('#b39a78', cubit, true);
  const ruinMat = plasterMaterial('#9f8c72', cubit, true);
  const dark = new THREE.MeshStandardMaterial({ color: '#2e2722', roughness: 0.95 });
  const limeMat = new THREE.MeshStandardMaterial({ color: '#e6e0d2', roughness: 0.9 });
  const sootMat = new THREE.MeshStandardMaterial({ color: '#3b3531', roughness: 0.95 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#9c8660', roughness: 0.95 });
  const earthMat = new THREE.MeshStandardMaterial({ color: '#9b7b5a', roughness: 0.97, flatShading: true });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#6f7752', roughness: 0.9, flatShading: true });
  const clayMat = new THREE.MeshStandardMaterial({ color: '#a9714f', roughness: 0.85 });
  const wickerMat = new THREE.MeshStandardMaterial({ color: '#a88e5e', roughness: 0.95 });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1);
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  {
    const p = rockGeo.attributes.position!;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.62);
    rockGeo.computeVertexNormals();
  }

  // One end is rebated to half thickness. Turn the other board over end for end
  // to make a flush lap over the middle putlog, without coplanar top faces.
  const lap = 0.05; // fraction of the board length
  const board = new THREE.Shape();
  board.moveTo(-0.5, -0.5);
  board.lineTo(0.5, -0.5);
  board.lineTo(0.5, 0);
  board.lineTo(0.5 - lap, 0);
  board.lineTo(0.5 - lap, 0.5);
  board.lineTo(-0.5, 0.5);
  const plankGeo = new THREE.ExtrudeGeometry(board, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);

  const binding = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);

  // Building-state buckets
  const B = {
    pole: new Bucket(unitCyl, poleMat), plank: new Bucket(plankGeo, plankMat), lash: new Bucket(binding, ropeMat, false),
    block: new Bucket(unitBox, blockMat), baulk: new Bucket(unitBox, freshTimber), rubble: new Bucket(rockGeo, rubbleMat),
    soot: new Bucket(unitBox, sootMat), lime: new Bucket(unitCyl, limeMat, false), earth: new Bucket(unitBox, earthMat),
    door: new Bucket(unitBox, doorMat), jar: new Bucket(new THREE.CylinderGeometry(0.75, 1, 1, 8).translate(0, 0.5, 0), clayMat),
    basket: new Bucket(new THREE.CylinderGeometry(1, 0.8, 1, 9, 1, true).translate(0, 0.5, 0), wickerMat),
    rope: new Bucket(unitCyl, ropeMat, false),
  };
  // Dedication buckets
  const D = { pole: new Bucket(unitCyl, poleMat), leaf: new Bucket(rockGeo, leafMat), rubble: new Bucket(rockGeo, rubbleMat) };
  // Always
  const A = {
    body: new Bucket(unitBox, mudMat), ruin: new Bucket(unitBox, ruinMat), parapet: new Bucket(unitBox, mudMat),
    wood: new Bucket(unitBox, freshTimber), opening: new Bucket(unitBox, dark, false), roller: new Bucket(unitCyl, blockMat), oven: new Bucket(new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), mudMat),
    soot: new Bucket(unitBox, sootMat, false), stair: new Bucket(unitBox, mudMat), line: new Bucket(unitCyl, ropeMat, false),
    cloth: new Bucket(unitBox, new THREE.MeshStandardMaterial({ color: '#d9cfbb', roughness: 0.95, side: THREE.DoubleSide }), false),
  };

  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const people: { building: FigureSpec[]; dedication: FigureSpec[]; always: FigureSpec[] } = { building: [], dedication: [], always: [] };
  let seed = 1;
  const person = (list: FigureSpec[], f: Omit<FigureSpec, 'seed'>) => { list.push({ ...f, seed: seed++ }); };
  const keep = (k: number) => !phone || k % 2 === 0;   // phone: half the people, never a whole station

  // ── stations (§4.1 C): ring position, which face (+1 outer / -1 inner) ─────────────────────────────────────────────
  const gate = (id: string) => plan.gates.find((g) => g.id === id)!;
  const tower = (id: string) => plan.towers.find((t) => t.id === id)!;
  const stations: { name: string; s: number; face: 1 | -1; L: number; ramp?: boolean; doors?: boolean; tag?: string }[] = [
    { name: 'sheep', s: gate('sheep').s + 21, face: 1, L: 13, tag: 'priests' },
    { name: 'meah', s: tower('meah').s - 15, face: 1, L: 12 },
    { name: 'hananel', s: tower('hananel').s + 14, face: 1, L: 12 },
    { name: 'fish', s: gate('fish').s + 21, face: -1, L: 12 },
    { name: 'old', s: gate('old').s - 21, face: 1, L: 12 },
    { name: 'broad-n', s: ringS(-210, 214), face: -1, L: 14, tag: 'gold' },
    { name: 'broad-s', s: ringS(-210, 150), face: 1, L: 14 },
    { name: 'furnaces', s: tower('furnaces').s - 13, face: 1, L: 12, tag: 'daughters' },
    { name: 'valley', s: gate('valley').s - 22, face: -1, L: 12, ramp: true, tag: 'armed' },
    { name: 'west', s: ringS(-150, -170), face: 1, L: 14, tag: 'armed' },
    { name: 'dung', s: gate('dung').s + 22, face: -1, L: 12 },
    { name: 'fountain', s: gate('fountain').s + 24, face: 1, L: 12 },
    { name: 'ophel', s: tower('ophel').s - 14, face: -1, L: 12, ramp: true },
    { name: 'horse', s: gate('horse').s + 20, face: 1, L: 12 },
  ];
  const PERIM = RING_SEGS.reduce((a, sg) => a + sg.L, 0);
  const bays: [number, number][] = stations.map((st) => [st.s - st.L / 2 - 1, st.s + st.L / 2 + 1]);

  const wallAt = (s: number) => {
    const p = ringPoint(s);
    const T = wallThick(s);
    return { ...p, T, top: plan.wallTop(s), nx: p.seg.nx, nz: p.seg.nz, dx: p.seg.dx, dz: p.seg.dz };
  };

  /** The rubble of the old wall heaped against Hananel's foot ("there is so much rubble", Neh 4:10; illustrative). A flat-topped ramp stood here and
   *  ran through the tower like a loose slab; the bake keeps its shadow on the stones, and the heap covers just that. */
  const rubbleBank = (a: { x: number; z: number }, b: { x: number; z: number }, top: number): THREE.Group => {
    const g = new THREE.Group(); g.name = 'Rubble at the foot of Hananel (illustrative)';
    const len = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
    const y0 = ground(a.x, a.z), y1 = Math.min(top - 3, ground(b.x, b.z) + (top - ground(b.x, b.z)) * 0.42);
    const wob = (x: number, z: number) => 0.55 * Math.sin(x * 0.9 + z * 0.4) * Math.cos(z * 0.8 - x * 0.3) + 0.3 * Math.sin(x * 2.3 - z * 1.7);
    const at = (u: number, v: number) => {
      const x = a.x + dx * u - dz * v, z = a.z + dz * u + dx * v, base = ground(x, z);
      const crest = y0 + (y1 - y0) * Math.max(-0.1, Math.min(1.08, u / len)) + 2.7;
      const y = crest - Math.max(0, Math.abs(v) - 3.9) * 1.15 - Math.max(0, -1.4 - u) * 0.8 - Math.max(0, u - len - 1.3) * 2.2 + wob(x, z) * 0.6;
      return V(x, Math.max(base - 0.5, y), z);
    };
    const U = 40, W = 30, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= U; i++) for (let k = 0; k <= W; k++) { const p = at(-14 + (len + 21) * i / U, -14 + 28 * k / W); pos.push(p.x, p.y, p.z); }
    for (let i = 0; i < U; i++) for (let k = 0; k < W; k++) { const n = i * (W + 1) + k; idx.push(n, n + 1, n + W + 1, n + 1, n + W + 2, n + W + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, roughStoneMaterial('#8f6f4c', cubit)); mesh.name = 'Rubble bank'; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.dynamic = true;
    const stones = new Bucket(rockGeo, rubbleMat); let h = 7;
    const rnd = () => { h = (h * 16807) % 2147483647; return h / 2147483647; };
    for (let i = 0; i < 260; i++) {
      const p = at(-10 + (len + 14) * rnd(), -11 + 22 * rnd());
      if (p.y < ground(p.x, p.z)) continue;
      const s = 0.3 + 0.75 * rnd() ** 2;
      stones.at(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 0.6, rnd() * 6.28, rnd() * 0.6)), V(s, s, s * (0.7 + 0.5 * rnd()))));
    }
    g.add(mesh, stones.build('Rubble bank · stones')!);
    return g;
  };

  let stationIx = 0;
  const limePits: THREE.Vector3[] = [];
  const stationCentres: THREE.Vector3[] = [];
  for (const st of stations) {
    const w = wallAt(st.s);
    const face = st.face;
    const along = (u: number, v: number) => ({ x: w.x + w.dx * u + w.nx * v * face, z: w.z + w.dz * u + w.nz * v * face });
    const v0 = w.T / 2 + 0.9, v1 = w.T / 2 + 3.7;
    const topY = w.top + 1.6;
    const yaw = Math.atan2(-(w.nx * face), -(w.nz * face)) + Math.PI; // facing the wall
    // Work in the wall's tangent (u) and outward distance (v), in cubits.
    const at = (u: number, y: number, v: number) => { const p = along(u, v); return V(p.x, y, p.z); };
    const rot = Math.atan2(-w.dz, w.dx);
    const mid = (v0 + v1) / 2, half = st.L / 2;
    const footAt = (u: number, v: number) => { const p = along(u, v); return ground(p.x, p.z); };
    const foot0 = Math.min(footAt(0, v0), footAt(0, v1));
    const liftH = (topY - foot0) / 3.4;
    // Keep the working height, lowering the earlier lifts where a man's head
    // would otherwise meet the timber above. Ophel abuts the Water Gate stair.
    const topDeck = st.name === 'ophel' ? w.top + 0.35 : foot0 + 3 * liftH + 0.3;
    const deckY = (k: number) => topDeck - (3 - k) * Math.max(liftH, 4.6);
    const thickness = 0.14, pitch = 0.78;
    const span = half - 0.48;
    const posts = [-span - 0.2, -0.2, span + 0.2] as const;
    for (const u of posts) for (const v of [v0, v1]) {
      B.pole.pole(at(u, footAt(u, v) - 0.3, v), at(u, topY + 2.4 + rand(u + v) * 0.8, v), 0.11);
    }
    // Raking braces on the wall side leave the outer face free for the ladders.
    for (const end of [posts[0], posts[2]]) {
      B.pole.pole(at(end, deckY(1) - 0.7, v0 - 0.18), at(posts[1], deckY(2) - 0.7, v0 - 0.18), 0.075);
    }
    for (let k = 1; k <= 3; k++) {
      const bed = deckY(k) - thickness;
      // Seat the six-sided timbers to their flats (apothem = 0.866 × radius).
      const putlog = bed - 0.086, ledger = putlog - 0.086 - 0.078;
      for (const v of [v0, v1]) {
        const side = v === v0 ? -1 : 1;
        const rail = v + side * 0.19;
        B.pole.pole(at(-half, ledger, rail), at(half, ledger, rail), 0.09);
        for (const u of posts) {
          // Two close turns around the upright and ledger together.
          const wrap = along(u, v + side * 0.09);
          for (const turn of [-0.1, 0]) {
            B.lash.box(wrap.x, ledger + turn, wrap.z, 0.14, 0.085, 0.22, rot);
          }
        }
      }
      for (let i = -2; i <= 2; i++) {
        const u = span * i / 2;
        B.pole.pole(at(u, putlog, w.T / 2 - 0.4), at(u, putlog, v1 + 0.5), 0.10);
      }
      for (let row = -1; row <= 1; row++) {
        const key = stationIx * 37 + k * 9 + row * 3;
        const length = (half - 0.04 - rand(key) * 0.12) / (1 - lap / 2);
        for (const side of [-1, 1]) {
          const p = along(side * length * (1 - lap) / 2, mid + row * pitch);
          const tint = new THREE.Color().setScalar(0.85 + rand(key + side) * 0.26);
          B.plank.box(p.x, bed, p.z, length, thickness, pitch - 0.012, 0, tint,
            new THREE.Euler(0, rot, side === 1 ? Math.PI : 0, 'YXZ'));
        }
      }

      // Stagger the flights along the outer edge. The first leans in from
      // the ground; the next two sit against both decks, clear of the posts.
      const u = k === 2 ? -1.5 : 1.5;
      const edge = mid + pitch * 1.5 + 0.045;
      const base = k === 1 ? edge + 1.2 : edge;
      const lo = k === 1 ? footAt(u, base) : deckY(k - 1), hi = deckY(k);
      for (const off of [-0.52, 0.52]) {
        const y = k === 1 ? footAt(u + off, base) - 0.1 : lo;
        B.pole.pole(at(u + off, y, base), at(u + off, hi, edge), 0.075);
      }
      const steps = Math.max(2, Math.round((hi - lo) / 0.66));
      for (let r = 1; r < steps; r++) {
        const f = r / steps, p = along(u, base + (edge - base) * f);
        B.baulk.box(p.x, lo + (hi - lo) * f - 0.05, p.z, 1.12, 0.10, 0.12, rot);
      }
    }
    // the work at the foot: a stack of squared blocks, timber baulks, a lime pit, jars and baskets
    {
      const sp = along(-st.L / 2 - 4, v1 + 3.2);
      const gy = ground(sp.x, sp.z);
      const rot = Math.atan2(w.dx, w.dz);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - (r === 2 ? 1 : 0); c++) {
        const ox = (c - 1) * 1.55 + r * 0.3, oy = r * 0.62;
        B.block.box(sp.x + w.dx * ox, gy + oy, sp.z + w.dz * ox, 1.45, 0.6, 1.0, rot, new THREE.Color().setScalar(0.92 + rand(stationIx * 11 + r * 5 + c) * 0.14), new THREE.Euler(0, rot + (rand(c + r) - 0.5) * 0.1, 0));
      }
      const bp = along(st.L / 2 + 4.5, v1 + 4);
      const by = ground(bp.x, bp.z);
      for (let k = 0; k < 3; k++) B.baulk.box(bp.x + w.nx * k * 0.75, by + (k === 2 ? 0.7 : 0), bp.z + w.nz * k * 0.75, 6.5, 0.65, 0.65, 0, undefined, new THREE.Euler(0, rot, 0));
      // lime pit with white spill
      const lp = along(2, v1 + 6.5);
      const ly = ground(lp.x, lp.z);
      if (site) {
        const { tracks, height } = site;
        tracks.stroke('wear', 3.36, .84, [[sp.x,sp.z],[lp.x,lp.z],[bp.x,bp.z]]);
        tracks.dab('fines',lp.x,lp.z,5,.89,4);
        const n = FOOTING.rubble[phone ? 'phone' : 'desktop'] / stations.length;
        for (let j = 0; j < n; j++) {
          const seed = 26000+stationIx*153+j*5;
          const u = (rand(seed)-.5)*(st.L+12), v = v0+rand(seed+1)**2*10, p = along(u,v);
          // none under the two at the lever, nor on the way of the one who brings them a stone
          if (Math.abs(u + 1) < 2.2 && Math.abs(v - v1 - 2.2) < 1.3 || u < 0 && Math.abs(v - v1 - 5.2) < 1.8) continue;
          if (tracks.at(p.x,p.z) > .57 || inp.avoid.some(pl => distToPolyline(p.x,p.z,pl) < 3.5)) continue;
          const size = .13 + .78*rand(seed+2)**3;
          const q = new THREE.Quaternion().setFromAxisAngle(V(0,1,0),rand(seed+3)*6.28);
          const at = V(p.x,height(p.x,p.z)+size*.06,p.z);
          B.rubble.at(new THREE.Matrix4().compose(at,q,V(size*1.34,size,size)),new THREE.Color().setScalar(.78+.54*rand(seed+4)));
          tracks.dab('edge',p.x,p.z,.85+size,.86);
          tracks.dab('fines',lp.x+(p.x-lp.x)*.56,lp.z+(p.z-lp.z)*.56,1.5,.52);
        }
      }
      limePits.push(new THREE.Vector3(lp.x, ly + 0.3, lp.z));
      { const cp = along(0, v1 + 1.5); stationCentres.push(new THREE.Vector3(cp.x, ground(cp.x, cp.z) + 1.6, cp.z)); }
      B.lime.box(lp.x, ly - 0.05, lp.z, 2.2, 0.32, 2.2);
      B.lime.box(lp.x + 1.2, ly - 0.08, lp.z + 0.6, 3.6, 0.1, 2.8);
      for (let j = 0; j < 3; j++) {
        const jp = along(4 + j * 0.9, v1 + 7.6 + (j % 2) * 0.6);
        B.jar.box(jp.x, ground(jp.x, jp.z), jp.z, 0.55, 1.2, 0.55);
        const kp = along(-1.5 - j * 1.1, v1 + 6.8);
        B.basket.box(kp.x, ground(kp.x, kp.z), kp.z, 0.6, 0.6, 0.6);
      }
      // plumb line on the wall face: a cord and a weight
      const pl = along(-st.L / 2 + 1.2, w.T / 2 + 0.25);
      B.rope.pole(V(pl.x, w.top + 1.5, pl.z), V(pl.x, foot0 + liftH * 1.2, pl.z), 0.02);
      B.block.box(pl.x, foot0 + liftH * 1.2 - 0.35, pl.z, 0.22, 0.35, 0.22);
    }
    // an earth-and-rubble ramp for hauling at two stations (not at Hananel: it ran through the tower), with a sledge and a rope gang
    if (st.name === 'hananel') always.add(rubbleBank(along(-st.L / 2 - 14, v1 + 8), along(-st.L / 2 - 1, v1 + 1.5), w.top));
    if (st.ramp) {
      const r0 = along(-st.L / 2 - 14, v1 + 8), r1 = along(-st.L / 2 - 1, v1 + 1.5);
      const y0 = ground(r0.x, r0.z), y1 = Math.min(w.top - 3, ground(r1.x, r1.z) + (w.top - ground(r1.x, r1.z)) * 0.42);
      const len = Math.hypot(r1.x - r0.x, r1.z - r0.z);
      const ang = Math.atan2(y1 - y0, len);
      const rot = Math.atan2(r1.x - r0.x, r1.z - r0.z);
      B.earth.box((r0.x + r1.x) / 2, (y0 + y1) / 2 - 4.2, (r0.z + r1.z) / 2, 7, 4.2, len + 2, 0, undefined, new THREE.Euler(-ang, rot, 0, 'YXZ'));
      const sx = r0.x + (r1.x - r0.x) * 0.55, sz = r0.z + (r1.z - r0.z) * 0.55, sy = y0 + (y1 - y0) * 0.55;
      B.baulk.box(sx, sy + 0.1, sz, 2.0, 0.3, 3.2, 0, undefined, new THREE.Euler(-ang, rot, 0, 'YXZ'));
      B.block.box(sx, sy + 0.45, sz, 1.5, 0.7, 1.1, 0, undefined, new THREE.Euler(-ang, rot, 0, 'YXZ'));
      // rope from the sledge up the ramp to the haulers
      const hx = r0.x + (r1.x - r0.x) * 0.92, hz = r0.z + (r1.z - r0.z) * 0.92, hy = y0 + (y1 - y0) * 0.92;
      B.rope.pole(V(sx, sy + 0.6, sz), V(hx, hy + 1.6, hz), 0.035);
      const yawUp = Math.atan2(-(r1.x - r0.x), -(r1.z - r0.z));
      for (let k = 0; k < 5; k++) {
        const f = 0.66 + k * 0.06;
        const px = r0.x + (r1.x - r0.x) * f + w.dx * (k % 2 ? 0.7 : -0.7), pz = r0.z + (r1.z - r0.z) * f + w.dz * (k % 2 ? 0.7 : -0.7);
        if (keep(k)) person(people.building, { x: px, y: y0 + (y1 - y0) * f, z: pz, yaw: yawUp, action: 'haul', props: k === 0 ? ['sword'] : undefined });
      }
    }
    // the gang: masons on the decks, a pair on a lever, carriers with baskets AND a weapon (4:17), a guard
    {
      const gangKind = st.tag === 'priests' ? 'priest' : undefined;
      for (let k = 0; k < 3; k++) {
        const p = along((k - 1) * (half - 2), mid);
        // The Water Gate stairs fill the lower lifts at Ophel.
        const lift = k === 1 && st.name !== 'ophel' ? 2 : 3;
        if (keep(k)) person(people.building, { x: p.x, y: deckY(lift), z: p.z, yaw, fixed: true, action: k === 1 ? 'set-stone' : 'hammer', kind: gangKind, props: k === 1 ? undefined : ['mallet', 'sword'] });
      }
      // two on a lever at the foot, setting a block
      for (let k = 0; k < 2; k++) {
        const p = along(st.name === 'hananel' ? k * 1.3 : -1.95 + k * 1.95, v1 + 2.2);   // one on each side of the lever
        if (keep(k + 1)) person(people.building, { x: p.x, y: ground(p.x, p.z), z: p.z, yaw, fixed: true, action: 'lever', kind: gangKind, props: k ? ['sword'] : undefined });
      }
      B.pole.pole(V(along(-1.4, v1 + 1.2).x, ground(along(-1.4, v1 + 1.2).x, along(-1.4, v1 + 1.2).z) + 0.4, along(-1.4, v1 + 1.2).z), V(along(-0.6, v1 + 3.0).x, ground(along(-0.6, v1 + 3).x, along(-0.6, v1 + 3).z) + 1.6, along(-0.6, v1 + 3.0).z), 0.09);
      // carriers with rubble: basket on the shoulder, sword in the other hand. They pass outside the lime pit, the jars and the baskets, not through them
      for (let k = 0; k < 2; k++) {
        const a = along(st.L / 2 + 6 + k * 2, v1 + 11.2 + k * 2), b = along(-st.L / 2 + 1 + k * 1.5, v1 + 11 + k * 2);
        if (keep(k)) person(people.building, { x: a.x, y: ground(a.x, a.z), z: a.z, yaw, action: 'carry-basket', kind: st.tag === 'daughters' && k === 1 ? 'woman' : gangKind, props: ['basket', 'sword'], to: [b.x, ground(b.x, b.z), b.z] });
      }
      // one who carries a stone in both hands, from the stack (or, where a bank lies over it, from the baulks) to the men at the lever
      { const bank = st.ramp || st.name === 'hananel', a = bank ? along(st.L / 2 + 0.6, v1 + 4) : along(-st.L / 2 - 4, v1 + 5.4), b = along(bank ? 1.8 : -1.8, bank ? v1 + 3.8 : v1 + 5);
        if (keep(2)) person(people.building, { x: a.x, y: ground(a.x, a.z), z: a.z, yaw, action: 'carry-stone', kind: gangKind, props: ['stone'], to: [b.x, ground(b.x, b.z), b.z] }); }
      if (st.tag === 'daughters') {
        // Shallum "repaired, he and his daughters" (3:12)
        for (let k = 0; k < 3; k++) { const p = along(-5 + k * 2.2, v1 + 8.4); person(people.building, { x: p.x, y: ground(p.x, p.z), z: p.z, yaw: yaw + (k - 1) * 0.6, action: k === 1 ? 'pass' : 'carry-basket', kind: 'woman', props: ['basket'] }); }
      }
      if (st.tag === 'gold') {
        // goldsmiths and perfumers (3:8) — distinguished only by finer mantles: lighter accent cloth via their seed.
        for (let k = 0; k < 2; k++) { const p = along(-5.2 + k * 3, v1 + 8.2); person(people.building, { x: p.x, y: ground(p.x, p.z), z: p.z, yaw, action: 'pass', props: ['basket'] }); }
      }
      // a guard with spear and shield, facing out (4:16, 21)
      { const p = along(st.L / 2 + 1, v1 + 15.6);
        if (keep(0)) person(people.building, { x: p.x, y: ground(p.x, p.z), z: p.z, yaw: yaw + Math.PI, action: 'guard', props: ['spear', 'shield', 'sword'] }); }
      if (st.tag === 'armed') {
        // "behind the wall at the lowest parts … with their swords, their spears and their bows" (4:13)
        for (let k = 0; k < 6; k++) {
          const p = along(-st.L / 2 + k * (st.L / 5), -(w.T / 2 + 5 + (k % 2) * 2.2) * face);
          const kind = k === 2 ? 'woman' : k === 4 ? 'youth' : 'man';
          const props: Prop[] = kind === 'man' ? (k % 2 ? ['bow', 'sword'] : ['spear', 'shield']) : kind === 'youth' ? ['spear'] : [];
          if (keep(k)) person(people.building, { x: p.x, y: ground(p.x, p.z), z: p.z, yaw: yaw + Math.PI, action: kind === 'woman' ? 'stand' : 'guard', kind, props });
        }
      }
    }
    stationIx++;
  }

  // ── the trumpeter beside a cloaked figure, on the wall near the Valley Gate (4:18–20) — unlabelled, at a distance
  {
    const w = wallAt(gate('valley').s - 40);
    const y = walkAt(gate('valley').s - 40);
    person(people.building, { x: w.x - w.nx * 1.5, y, z: w.z - w.nz * 1.5, yaw: Math.atan2(-w.nx, -w.nz), action: 'stand', kind: 'elder' });
    person(people.building, { x: w.x - w.nx * 1.5 + w.dx * 1.4, y, z: w.z - w.nz * 1.5 + w.dz * 1.4, yaw: Math.atan2(-w.nx, -w.nz), action: 'trumpet', props: ['trumpet'] });
  }

  // ── the Broad Wall's width, the subject of stop 5: three abreast across the walk, guards, masons at the parapet ──
  {
    const top = (z: number) => walkAt(ringS(-210, z));
    for (const [k, x] of [-215.5, -210, -204.5].entries()) person(people.building, { x, y: top(150), z: 150 + k * 0.7, yaw: 0, action: k === 1 ? 'carry-stone' : 'walk', props: k === 1 ? ['stone'] : ['sword'], to: [x, top(128), 128 + k * 0.7] });
    for (let k = 0; k < 2; k++) { const w = wallAt(ringS(-210, 122 - k * 3.4)); person(people.building, { x: w.x - w.nx * 1.2, y: top(w.z), z: w.z - w.nz * 1.2, fixed: true, yaw: Math.PI / 2, action: 'guard', props: ['spear', 'shield'] }); }
    for (let k = 0; k < 3; k++) person(people.building, { x: -216.2, y: top(146 - k * 5), z: 146 - k * 5, yaw: -Math.PI / 2, action: k === 1 ? 'set-stone' : 'hammer', props: k === 1 ? ['sword'] : ['mallet', 'sword'] });
    // squared blocks waiting on the walk for the parapet
    for (let k = 0; k < 4; k++) B.block.box(-213.5, top(136 + k * 1.6), 136 + k * 1.6, 1.4, 0.6, 1.0, 0, undefined, new THREE.Euler(0, (rand(k) - 0.5) * 0.2, 0));
  }

  // ── door leaves (6:1): on trestles with carpenters at Sheep, Fish and Old Gates; a barricade elsewhere ───────────
  for (const g of plan.gates) {
    const seg = g.seg;
    const inX = -seg.nx, inZ = -seg.nz;
    if (g.id === 'sheep' || g.id === 'fish' || g.id === 'old') {
      // the trestles on the side of the gate away from its nearest tower, well inside: at the Fish Gate the leaves ran
      // into the tower's corner (art review B6)
      const site = (side: number) => ({ x: g.x + inX * (g.thick / 2 + 12) + seg.dx * 9 * side, z: g.z + inZ * (g.thick / 2 + 12) + seg.dz * 9 * side });
      const clearOf = (p: { x: number; z: number }) => Math.min(...plan.towers.map((t) => Math.hypot(t.x - p.x, t.z - p.z) - t.half));
      const side = clearOf(site(1)) >= clearOf(site(-1)) ? 1 : -1;
      const { x: cx, z: cz } = site(side);
      const gy = ground(cx, cz);
      const rot = Math.atan2(seg.dx, seg.dz);
      // the ground slopes across the work: every trestle leg ends on its own bit of it
      const foot = (x: number, z: number) => V(x, ground(x, z) - 0.05, z);
      for (const off of [-1.6, 1.6]) {
        // trestles: two A-frames
        for (const e of [-2.6, 2.6]) {
          const tx = cx + seg.dx * e + inX * off, tz = cz + seg.dz * e + inZ * off;
          B.pole.pole(foot(tx - inX * 0.6, tz - inZ * 0.6), V(tx, gy + 1.9, tz), 0.07);
          B.pole.pole(foot(tx + inX * 0.6, tz + inZ * 0.6), V(tx, gy + 1.9, tz), 0.07);
        }
        // the leaf lying flat: vertical planks on ledges, 0.12 m thick
        B.door.box(cx + inX * off, gy + 1.95, cz + inZ * off, 3.4, 0.27, 7.4, 0, undefined, new THREE.Euler(0, rot, 0));
      }
      for (let k = 0; k < 3; k++) {
        const px = cx + inX * (k - 1) * 3.6 - seg.dx * 5.5, pz = cz + inZ * (k - 1) * 3.6 - seg.dz * 5.5;
        if (keep(k)) person(people.building, { x: px, y: ground(px, pz), z: pz, yaw: Math.atan2(-(cx - px), -(cz - pz)), action: k === 1 ? 'saw' : 'hammer', kind: g.id === 'sheep' ? 'priest' : undefined, props: k === 1 ? undefined : ['mallet'] });
      }
    } else {
      // a timber barricade across the outer mouth
      const vx = g.x + seg.nx * (g.thick / 2 + 4.5), vz = g.z + seg.nz * (g.thick / 2 + 4.5);
      const gy = g.floor;
      for (let k = -1; k <= 1; k += 2) {
        B.pole.pole(V(vx - seg.dx * 4.2, gy + 0.2, vz - seg.dz * 4.2), V(vx + seg.dx * 4.2, gy + 3.4 + k * 0.4, vz + seg.dz * 4.2), 0.16);
        B.pole.pole(V(vx - seg.dx * 4.2, gy + 3.4 + k * 0.4, vz - seg.dz * 4.2), V(vx + seg.dx * 4.2, gy + 0.2, vz + seg.dz * 4.2), 0.16);
      }
    }
    // burned beams in the rubble by every gate (1:3; 2:13)
    for (let k = 0; k < 3; k++) {
      const bx = g.x + inX * (g.thick / 2 + 14 + k * 1.2) + seg.dx * (14 + k * 2.5), bz = g.z + inZ * (g.thick / 2 + 14 + k * 1.2) + seg.dz * (14 + k * 2.5);
      B.soot.box(bx, ground(bx, bz), bz, 7 - k, 0.55, 0.6, 0, undefined, new THREE.Euler(0.04 * k, Math.atan2(seg.dx, seg.dz) + 0.4 * k, 0.05));
    }
  }

  // ── rubble: long heaps at the inner foot of the wall, and choking the east slope (2:14; 4:10) ─────────────────────
  {
    // Reallocate part of the old wall-wide scatter budget to the work bays.
    // no stone where somebody has his feet, nor on the way he goes
    const feet = people.building.map((p) => p.to ? [p, { x: p.to[0], z: p.to[2] }] : [p, p]);
    const N = (phone ? 900 : 1900) - B.rubble.mats.length;
    let placed = 0;
    for (let i = 0; placed < N && i < N * 12; i++) {
      const s = rand(i * 3 + 1) * PERIM;
      const heap = fbm(s * 0.04, 3.3, 2);
      if (heap < 0.52) continue;
      const w = wallAt(s);
      if (plan.gates.some((g) => Math.abs(g.s - s) < 18) || plan.stairs.some((st) => s > st.sOpen0 - 60 && s < st.sOpen1 + 4)) continue;
      const east = w.x > 55 && w.z < 120;
      const v = east && rand(i * 5) < 0.5 ? (w.T / 2 + 2 + rand(i * 7) * 22) : -(w.T / 2 + 1.5 + rand(i * 7) ** 1.6 * 7);
      const x = w.x + w.nx * v + w.dx * (rand(i * 11) - 0.5) * 3, z = w.z + w.nz * v + w.dz * (rand(i * 11) - 0.5) * 3;
      const size = 0.25 + rand(i * 13) ** 3 * 1.5;
      if (inp.avoid.some((pl) => distToPolyline(x, z, pl) < 3.5) || feet.some((pl) => distToPolyline(x, z, pl) < 1.4 + size * .6)) continue;
      site?.tracks.dab('edge',x,z,size*1.7,.67);
      const y = ground(x, z) + size * 0.15 + Math.max(0, (heap - 0.52) * 3.5) * (v < 0 ? 1 : 0.3) * rand(i * 17);
      B.rubble.at(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(i) * 3, rand(i * 2) * 6, rand(i * 4) * 3)), V(size * 1.3, size, size)), new THREE.Color().setScalar(0.82 + rand(i * 19) * 0.3));
      if (placed % 5 === 0) {
        // a little of it swept but left in Dedication
        if (rand(i * 23) < 0.3 && v < 0) D.rubble.at(new THREE.Matrix4().compose(V(x, ground(x, z) + size * 0.1, z), new THREE.Quaternion(), V(size, size * 0.6, size)), new THREE.Color().setScalar(0.85));
      }
      placed++;
    }
  }

  // ── houses (both states): ~140 from five modules, ~40 % ruins, west sparser and more ruined (7:4; 3:10, 23, 28–30)
  let houses = 0, ruins = 0;
  const homes: { x: number; z: number; w: number; d: number; h: number; base: number; roofY: number; rot: number; ruin: boolean }[] = [];
  {
    const sq = plan.square, pool = plan.pool;
    const blocked = (x: number, z: number, r: number): boolean => {
      if (!insideCity(x, z)) return true;
      if (distToRing(x, z) < wallThick(ringS(x, z)) / 2 + 9 + r) return true;
      if (x > 72 - r - 4 && x < 186 + r && z > 206 - r && z < 294 + r) return true;          // temple court
      if (x > sq.x0 - r - 5 && x < sq.x1 + r + 5 && z > sq.z0 - r - 5 && z < sq.z1 + r + 5) return true;
      if (Math.abs(x - pool.cx) < pool.hx + 14 + r && Math.abs(z - pool.cz) < pool.hz + 14 + r) return true;
      const cs = plan.citySteps;
      if (x > cs.x0 - 6 - r && x < cs.x1 + 6 + r && z > cs.z0 - 8 && z < cs.z1 + 12) return true;
      if (plan.gates.some((g) => Math.hypot(g.x - x, g.z - z) < 30 + r)) return true;
      if (plan.towers.some((t) => Math.hypot(t.x - x, t.z - z) < 20 + r)) return true;
      if (plan.houses.some((h) => Math.abs(h.x - x) < h.w / 2 + r + 3 && Math.abs(h.z - z) < h.d / 2 + r + 3)) return true;
      if (inp.avoid.some((pl) => distToPolyline(x, z, pl) < r + 6)) return true;
      return homes.some((o) => Math.hypot(o.x - x, o.z - z) < r + Math.max(o.w, o.d) * 0.6 + 2.5);
    };
    const STEP = 13;
    let k = 0;
    for (let gx = -205; gx <= 185; gx += STEP) {
      for (let gz = -315; gz <= 335; gz += STEP) {
        k++;
        const x = gx + (rand(k * 3) - 0.5) * STEP * 0.8, z = gz + (rand(k * 3 + 1) - 0.5) * STEP * 0.8;
        // density: the City of David ridge and Ophel, near the temple; thin by the west gates (7:4)
        const ridge = Math.exp(-(((x - (10 + (z + 330) * 0.21)) / 70) ** 2));
        const nearTemple = Math.exp(-(((x - 110) ** 2 + (z - 200) ** 2) / (110 * 110)));
        const dens = 0.12 + ridge * 0.75 + nearTemple * 0.5 - (x < -90 ? 0.08 : 0);
        if (rand(k * 3 + 2) > dens) continue;
        const mod = Math.floor(rand(k * 7) * 5);        // 0 single, 1 two-room, 2 courtyard, 3 two-storey, 4 workshop
        const w = [7, 11, 13, 8, 9][mod]! + rand(k * 11) * 2.5, d = [7, 8, 12, 8, 7][mod]! + rand(k * 13) * 2;
        const r = Math.max(w, d) * 0.55;
        if (blocked(x, z, r)) continue;
        const westness = THREE.MathUtils.clamp((-x + 20) / 160, 0, 1);
        const ruin = rand(k * 17) < 0.28 + westness * 0.42;
        let base = Infinity;
        for (const [ox, oz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]] as const) base = Math.min(base, ground(x + ox, z + oz));
        const h = ruin ? 0.8 + rand(k * 19) * 3.2 : mod === 3 ? 11.5 : 6.2 + rand(k * 23) * 1.2;
        const rot = (Math.floor(rand(k * 29) * 2) * Math.PI) / 2 + (rand(k * 31) - 0.5) * 0.08;
        homes.push({ x, z, w, d, h, base: base - 1.5, roofY: base + h, rot, ruin });
      }
    }
    const tone = (n: number) => new THREE.Color().setScalar(0.9 + rand(n) * 0.16);
    for (const [i, hm] of homes.entries()) {
      const { x, z, w, d, h, base, rot } = hm;
      const cosR = Math.cos(rot), sinR = Math.sin(rot);
      const loc = (lx: number, lz: number) => ({ x: x + lx * cosR + lz * sinR, z: z - lx * sinR + lz * cosR });
      doorstep?.(x,z,w,d,rot,hm.ruin);
      const H = hm.roofY - base;
      if (hm.ruin) {
        ruins++;
        // wall stumps of uneven height, a collapsed roof (no slab), weeds, fire-blackened jambs
        const stumps: [number, number, number, number][] = [[0, -d / 2 + 0.5, w, 1], [0, d / 2 - 0.5, w, 1], [-w / 2 + 0.5, 0, 1, d], [w / 2 - 0.5, 0, 1, d]];
        let jambH = 0;   // the height of the front stump, if it stands: the fire-blackened jamb is painted on it, never free
        stumps.forEach(([lx, lz, sw, sd], j) => {
          if (rand(i * 7 + j) < 0.18) return;              // one wall gone altogether
          const p = loc(lx, lz);
          const sh = (hm.roofY - base) * (0.35 + rand(i * 11 + j) * 0.65);
          if (j === 0) jambH = sh;
          A.ruin.box(p.x, base, p.z, sw, sh, sd, rot, tone(i * 13 + j));
        });
        // round 6 P1-6: the jamb stood at a fixed 1.5 to 4.5 m whatever the stump under it, so where the front stump was short or
        // gone it was a black slab alone on the sand (nehemiah 10 phone). Now it is a soot stain on the front stump, within its height.
        if (jambH > 0.6) {
          const jp = loc(0, -d / 2 - 0.05), jh = Math.min(3, jambH * 0.8);
          A.soot.box(jp.x, base + jh / 2, jp.z, 2.2, jh, 0.15, rot);
        }
        // a fallen roof beam and rubble inside
        const bp = loc(0.5, 0.4);
        B.rubble.at(new THREE.Matrix4().compose(V(bp.x, hm.roofY - h + 0.3, bp.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rot + 0.6), V(w * 0.35, 0.5, d * 0.3)));
        if (h > 2) collidersC.push(new THREE.Box3(V(x - Math.max(w, d) / 2, base, z - Math.max(w, d) / 2), V(x + Math.max(w, d) / 2, base + H, z + Math.max(w, d) / 2)));
        continue;
      }
      houses++;
      const col = tone(i * 3);
      const pH=1.5;
      for(const part of houseShellParts(w,H,d)) {
        const at=loc(part.x,part.z);
        const batch=part.finish==='timber'?A.wood:part.finish==='roof'?A.parapet:A.body;
        batch.box(at.x,base+part.y,at.z,part.w,part.h,part.d,rot,col);
      }
      const rp = loc(-w * 0.2, d * 0.15);
      A.roller.at(new THREE.Matrix4().compose(V(rp.x, hm.roofY + .72, rp.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, Math.PI / 2)), V(.32,1.4,.32)));
      if (rand(i * 47) < 0.45) { const op = loc(w / 2 + 1.6, -d / 2 + 1.5); A.oven.at(new THREE.Matrix4().compose(V(op.x, ground(op.x, op.z) - 0.1, op.z), new THREE.Quaternion(), V(1.1, 1.3, 1.1)), col); }
      if (h > 10) {
        // two storeys: an outside stair to the roof
        const sp = loc(w / 2 + 0.9, 0);
        A.stair.box(sp.x, base, sp.z, 1.6, H * 0.55, d * 0.8, rot, col, new THREE.Euler(0.0, rot, 0));
      }
      if (rand(i * 53) < 0.12) {
        // washing on a line between roof posts
        const a = loc(-w / 2 + 0.5, 0), b = loc(w / 2 - 0.5, 0);
        A.line.pole(V(a.x, hm.roofY + 2, a.z), V(b.x, hm.roofY + 2, b.z), 0.03);
        const c = loc(0, 0);
        A.cloth.box(c.x, hm.roofY + 0.9, c.z, 1.6, 1.1, 0.04, rot + Math.PI / 2 * 0);
      }
      collidersC.push(new THREE.Box3(V(x - Math.max(w, d) / 2, base, z - Math.max(w, d) / 2), V(x + Math.max(w, d) / 2, hm.roofY + pH, z + Math.max(w, d) / 2)));
    }
  }

  // ── booths (8:14–17): leafy shelters on roofs, in the square's margins and the temple court — Dedication only ──────
  {
    const booth = (x: number, y: number, z: number, rot: number, n: number) => {
      const w = 3.4 + rand(n) * 1.2, d = 3.0 + rand(n + 1);
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        const px = x + (ox * w / 2) * Math.cos(rot) + (oz * d / 2) * Math.sin(rot), pz = z - (ox * w / 2) * Math.sin(rot) + (oz * d / 2) * Math.cos(rot);
        D.pole.pole(V(px, y, pz), V(px, y + 4.2, pz), 0.08);
      }
      for (let k = 0; k < 7; k++) {
        const lx = (rand(n * 7 + k) - 0.5) * w, lz = (rand(n * 11 + k) - 0.5) * d;
        const px = x + lx * Math.cos(rot) + lz * Math.sin(rot), pz = z - lx * Math.sin(rot) + lz * Math.cos(rot);
        D.leaf.at(new THREE.Matrix4().compose(V(px, y + 4.3 + rand(n + k) * 0.3, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(k + n) * 6, 0)), V(1.5, 0.55, 1.2)), new THREE.Color().setScalar(0.8 + rand(n * 13 + k) * 0.35));
      }
    };
    let n = 0;
    for (const hm of homes) { if (!hm.ruin && n < 14 && rand(n * 97 + hm.x) < 0.25) { booth(hm.x, hm.roofY, hm.z, hm.rot, 100 + n); n++; } }
    const sq = plan.square;
    for (let k = 0; k < 6; k++) booth(sq.x0 + 22 + (k % 3) * 9, sq.level, k < 3 ? sq.z0 + 2.5 : sq.z1 - 2.5, 0, 200 + k);   // along the square's north and south edges
    const tm = plan.temple;
    for (let k = 0; k < 6; k++) booth(150 + (k % 3) * 9, tm.level, k < 3 ? 215 : 285, 0, 300 + k);
  }

  // ── Dedication people ─────────────────────────────────────────────────────────────────────────────────────────
  // Two choirs on the wall (12:31–40), each in the text's order; walking pace 0.9 m/s, two or three abreast.
  {
    const perChoir = phone ? 30 : 60;
    const sV = gate('valley').s;
    const routes: { dir: 1 | -1; to: number }[] = [
      // The circuit's s runs north wall → west wall southward → south → east, so from the Valley Gate +s is south.
      { dir: 1, to: gate('fountain').s },     // "to the right … toward the Dung Gate … the Fountain Gate" (12:31, 37)
      { dir: -1, to: tower('furnaces').s },   // "the other … beyond the Tower of the Furnaces to the Broad Wall" (12:38)
    ];
    for (const [ci, r] of routes.entries()) {
      // a path along the wall-walk from 8 cubits past the gate, 220 cubits long, in the direction of travel
      const path: [number, number, number][] = [];
      const start = sV + r.dir * 10;
      const L = 240;
      for (let d = 0; d <= L; d += 2) {
        const s = start + r.dir * d;
        const w = wallAt(s);
        path.push([w.x - w.nx * 0.6, w.top, w.z - w.nz * 0.6]);
      }
      // the procession is laid out BEHIND its head: index 0 at the front
      for (let i = 0; i < perChoir; i++) {
        const rank = Math.floor(i / 3), file = i % 3;
        const role = i < perChoir * 0.55 ? 'singer' : i < perChoir * 0.72 ? 'leader' : 'priest';
        const action = role === 'priest' ? 'trumpet' : role === 'leader' ? 'walk' : (['lyre', 'cymbals', 'sing'] as const)[i % 3]!;
        const props: Prop[] = role === 'priest' ? ['trumpet'] : action === 'lyre' ? ['lyre'] : action === 'cymbals' ? ['cymbals'] : [];
        const hh = (k: number) => { const q = Math.sin((ci * 97 + i) * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
        // forming just past the gate, head first; a procession is not a parade: each walker a little ahead or behind his rank and off his file
        const offAlong = 8 + (Math.ceil(perChoir / 3) - 1 - rank) * 2.1 + (hh(1) - 0.5) * 1.5;
        const lateral = (file - 1) * 1.7 + (hh(2) - 0.5) * 0.7;
        const shifted = path.map(([x, y, z]) => [x, y, z] as [number, number, number]);
        // lateral offset applied as a constant shift perpendicular to the first leg (the wall-walk is straight here)
        const w0 = wallAt(start);
        for (const p of shifted) { p[0] -= w0.nx * lateral; p[2] -= w0.nz * lateral; p[1] = walkAt(ringS(p[0], p[2])); }
        person(people.dedication, {
          x: shifted[0]![0], y: shifted[0]![1], z: shifted[0]![2], yaw: 0, action,
          kind: role === 'leader' ? (i % 4 === 0 ? 'elder' : 'man') : role === 'priest' ? 'priest' : 'levite',
          props, path: shifted, pathAt: Math.max(0, offAlong + ci * 0.0), speed: 0.35,
        });
      }
    }
  }
  // The eastern leg is visible at stop 12. The former two short routes both started at the Valley Gate,
  // leaving this entire side of the dedication wall empty at capture time.
  for (let i=0;i<18;i++) {
    const z=308+Math.floor(i/2)*2.6, x=189+(i%2?1:-1)*1.1;
    person(people.dedication,{x,y:walkAt(ringS(190,z)),z,yaw:Math.PI,action:i%3?'sing':'trumpet',
      kind:i%3?'levite':'priest',props:i%3?[]:['trumpet']});
  }
  // Ezra on the platform with six on his right and seven on his left (8:4), the scroll ruled tone only; the assembly.
  {
    const sq = plan.square, pd = sq.podium;
    const deck = sq.level + pd.h;
    const ex = pd.x0 + 2.2 + 1.6, ez = (pd.z0 + pd.z1) / 2;
    const facing = Math.PI / 2;   // facing west (−x), toward the assembly
    person(people.dedication, { x: ex, y: deck, z: ez, yaw: facing, action: 'read', kind: 'elder', props: ['scroll'] });
    // facing west, his right hand is north (+z)
    // three deep and two abreast each side of him, the seventh behind: all of them on its boards (12 by 10 cubits), so they keep the places given here
    for (let k = 0; k < 6; k++) person(people.dedication, { x: ex + 1.5 + Math.floor(k / 2) * 2 + (k % 2) * .3, y: deck, z: ez + 1.75 + (k % 2) * 1.95, fixed: true, yaw: facing, action: 'stand', kind: k === 0 ? 'elder' : 'man' });
    for (let k = 0; k < 7; k++) person(people.dedication, { x: k === 6 ? ex + 6.9 : ex + 1.7 + Math.floor(k / 2) * 2 - (k % 2) * .3, y: deck, z: k === 6 ? ez - .9 : ez - 1.75 - (k % 2) * 1.95, fixed: true, yaw: facing, action: 'stand', kind: k === 1 ? 'elder' : 'man' });
    // the assembly: men, women and older children, standing, facing the platform; Levites among them (8:2–3, 7)
    const N = phone ? 180 : 400;
    // where the tour stands before the square: the rows nearest to it (as far as `rows`) are each to be seen, none behind another's back
    const eyes = inp.avoid.map((leg) => leg[leg.length - 1]!).filter(Boolean), rows = 32;
    let placed = 0;
    for (let i = 0; placed < N && i < N * 12; i++) {
      const x = sq.x0 + 3 + rand(i * 3) * (sq.x1 - sq.x0 - 6);
      const z = sq.z0 + 2.5 + rand(i * 3 + 1) * (sq.z1 - sq.z0 - 5);
      if (x > pd.x0 - 3 && x < pd.x1 + 3 && z > pd.z0 - 3 && z < pd.z1 + 3) continue;   // the platform
      if (x > pd.x0 - 10 && x < pd.x0 && Math.abs(z - ez) < 4.5) continue;            // the steps up
      if (x > pd.x0 - 3 && Math.abs(z - ez) < 9) continue;                              // keep the front of it clear
      if (people.dedication.some((p) => p.action === 'listen' && Math.hypot(p.x - x, p.z - z) < 1.55)) continue;
      const eye = eyes.find((e) => Math.hypot(e.x - x, e.z - z) < rows);
      if (eye && people.dedication.some((p) => p.action === 'listen' && Math.hypot(p.x - eye.x, p.z - eye.z) < rows
        && Math.abs(Math.atan2((p.x - eye.x) * (z - eye.z) - (p.z - eye.z) * (x - eye.x), (p.x - eye.x) * (x - eye.x) + (p.z - eye.z) * (z - eye.z))) * Math.hypot(x - eye.x, z - eye.z) < 1.3)) continue;
      const r = rand(i * 7);
      const kind = r < 0.42 ? 'man' : r < 0.82 ? 'woman' : r < 0.92 ? 'youth' : 'levite';
      person(people.dedication, { x, y: sq.level, z, yaw: Math.atan2(-(ex - x), -(ez - z)) + (eye ? (rand(i * 7 + 1) - .5) * .9 : 0), action: 'listen', kind, ...(eye ? { fixed: true } : {}) });
      placed++;
    }
  }
  // Both choirs standing in the temple court at the end (12:40), either side of the altar; women and children on roofs (12:43)
  {
    const tm = plan.temple, a = tm.altar;
    for (const side of [-1, 1]) for (let i = 0; i < (phone ? 16 : 32); i++) {
      const x = 150 + (i % 8) * 2.4, z = a.z + side * (12 + Math.floor(i / 8) * 2.2);
      person(people.dedication, { x, y: tm.level, z, yaw: Math.atan2(-(a.x - 30 - x), -(a.z - z)) , action: i % 5 === 0 ? 'trumpet' : i % 3 === 0 ? 'lyre' : 'sing', kind: i % 5 === 0 ? 'priest' : 'levite', props: i % 5 === 0 ? ['trumpet'] : i % 3 === 0 ? ['lyre'] : [] });
    }
    let r = 0;
    for (const hm of homes) {
      if (hm.ruin || r > (phone ? 20 : 44) || rand(hm.x * 3 + hm.z) > 0.3) continue;
      for (let k = 0; k < 2; k++) {
        const x = hm.x + (k - .5) * 1.8, z = hm.z;
        const podium = plan.square.podium;
        const yaw = Math.atan2(-(podium.x0 - x), -((podium.z0 + podium.z1) / 2 - z));
        person(people.dedication, { x, y: hm.roofY + .4, z, yaw, action: 'stand', kind: k ? 'child' : 'woman' });
      }
      r++;
    }
  }
  // Life in both states (§4.1 F): women at the pool with jars, priests in the temple court, a man with a donkey.
  {
    const p = plan.pool;
    for (let k = 0; k < 5; k++) {
      const x = p.cx + p.hx + 3 + k * 1.8, z = p.cz - p.hz - 3 + (k % 2) * 2;
      person(people.always, { x, y: p.rim, z, yaw: Math.atan2(-(p.cx - x), -(p.cz - z)), action: k % 2 ? 'water-jar' : 'stand', kind: 'woman', props: k % 2 ? ['jar'] : [] });
    }
    const tm = plan.temple, a = tm.altar;
    for (let k = 0; k < 4; k++) person(people.always, { x: a.x - 9 + k * 1.2, y: tm.level, z: a.z + (k % 2 ? 8 : -8), yaw: Math.PI / 2 * (k % 2 ? 1 : -1), action: 'stand', kind: 'priest' });
    for (let k = 0; k < 14; k++) {
      // people going about the lanes on the City of David ridge
      const hm = homes[(k * 7) % Math.max(1, homes.length)];
      if (!hm) break;
      const x = hm.x + hm.w / 2 + 2.5, z = hm.z;
      if (inp.avoid.some((pl) => distToPolyline(x, z, pl) < 4)) continue;
      person(people.always, { x, y: ground(x, z), z, yaw: Math.PI, action: k % 3 ? 'stand' : 'water-jar', kind: k % 2 ? 'woman' : 'man', props: k % 3 ? [] : ['jar'], to: [x, ground(x, z + 9), z + 9] });
    }
  }

  // ── trees: olive, fig and pomegranate in courtyards and on terraces; palms and green in the King's Garden ─────────
  const trees: TreeSpot[] = [];
  {
    let sd = 1;
    const add = (x: number, z: number, species: TreeSpot['species'], scale = 1) => trees.push({ x, y: ground(x, z), z, species, scale: scale / 1, seed: sd++ });
    // King's Garden (3:15): irrigated terraces outside the Fountain Gate
    for (let k = 0; k < 26; k++) { const x = 72 + rand(k * 3) * 56, z = -305 + rand(k * 3 + 1) * 50; if (distToRing(x, z) > 14) add(x, z, k % 4 === 0 ? 'palm' : k % 4 === 1 ? 'pomegranate' : k % 4 === 2 ? 'fig' : 'olive'); }
    // Mount of Olives grove across the Kidron (8:15)
    for (let k = 0; k < (phone ? 60 : 130); k++) { const x = 300 + rand(k * 5) * 260, z = 60 + rand(k * 5 + 1) * 380; add(x, z, 'olive', 1.05); }
    // west-hill terraces: olives and scrub among the ruins
    for (let k = 0; k < (phone ? 40 : 80); k++) {
      const x = -260 + rand(k * 7) * 200, z = -250 + rand(k * 7 + 1) * 560;
      if (inp.avoid.some((pl) => distToPolyline(x, z, pl) < 6)) continue;
      if (distToRing(x, z) < 16) continue;
      if (homes.some((h) => Math.hypot(h.x - x, h.z - z) < Math.max(h.w, h.d))) continue;
      add(x, z, k % 3 === 0 ? 'thorn' : 'olive', insideCity(x, z) ? 0.9 : 1);
    }
    // courtyard trees on the ridge
    for (const [i, hm] of homes.entries()) {
      if (hm.ruin || i % 5) continue;
      const x = hm.x + hm.w / 2 + 8, z = hm.z + hm.d / 2 + 8;
      if (inp.avoid.some((pl) => distToPolyline(x, z, pl) < 5)) continue;
      if (distToRing(x, z) < 18 || homes.some(h => Math.abs(x-h.x)<h.w/2+7 && Math.abs(z-h.z)<h.d/2+7)) continue;
      add(x, z, i % 2 ? 'fig' : 'pomegranate', 0.85);
    }
    // dry thorn scrub on the outer slopes
    for (let k = 0; k < (phone ? 140 : 320); k++) {
      const x = -420 + rand(k * 9) * 840, z = -520 + rand(k * 9 + 1) * 1040;
      if (insideCity(x, z) || distToRing(x, z) < 18) continue;
      if (vnoise(x * 0.02, z * 0.02) < 0.45) continue;
      add(x, z, 'thorn', 0.8 + rand(k) * 0.8);
    }
  }

  for (const [k, b] of Object.entries(B)) { const m = b.build(`building · ${k}`); if (m) building.add(m); }
  for (const [k, b] of Object.entries(D)) { const m = b.build(`dedication · ${k}`); if (m) dedication.add(m); }
  for (const [k, b] of Object.entries(A)) { const m = b.build(`city · ${k}`); if (m) always.add(m); }

  const upm = UPM_CUBIT(cubit());
  // no robed figure within 10 m of any tour stop's camera (the end of each leg) or the free views N-A, N-B (art review 3.1)
  const keepClear = [...inp.avoid.map((leg) => leg[leg.length - 1]!).filter(Boolean), { x: -44, z: 348 }, { x: 34, z: -236 }];
  const co = { unitsPerMetre: upm, phone, animateRadius: phone ? 60 : 110, keepClear, minClear: 10, ground, drawn: inp.drawn };
  const crowds = {
    building: new RigCrowd(people.building, co),
    dedication: new RigCrowd(people.dedication, co),
    always: new RigCrowd(people.always, co),
  };
  building.add(crowds.building);
  dedication.add(crowds.dedication);
  always.add(crowds.always);

  return {
    building, dedication, always, collidersC, bays, crowds, limePits, stationCentres, trees,
    counts: { houses, ruins, stations: stations.length, buildingPeople: people.building.length, dedicationPeople: people.dedication.length, alwaysPeople: people.always.length },
    setCubit(c) {
      for (const m of [poleMat, plankMat, freshTimber, doorMat, rubbleMat, blockMat, mudMat, ruinMat]) (m.userData.setCubit as ((v: number) => void) | undefined)?.(c);
    },
    update(t, camera, state) {
      (state === 'building' ? crowds.building : crowds.dedication).update(t, camera);
      crowds.always.update(t, camera);
    },
  };
}
