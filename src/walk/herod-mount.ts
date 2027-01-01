// The Temple Mount round the house: the great retaining walls, the southern stair and its gates, the porticoes on four sides, the balustrade with
// its warning stones, the terrace, and the Antonia. Cubits; see herod-plan.ts for whose measures these are.
import * as THREE from 'three';
import { rand } from './jerusalem-terrain.ts';
import { LEVEL, MOUNT } from './herod-plan.ts';
import { at, boxes, colonnade, gateway, many, type HerodMaterials, type Part, type Works } from './herod-kit.ts';

const PORCH_TOP = 25;          // Josephus, Jewish War 5.190: porch columns of five and twenty cubits
export const STOA = { rows: [-338.4, -323.5, -303.5, -289], bays: 40, first: -222, pitch: 13.2 } as const;

/** A covered walk: beam over the columns, cedar ceiling with cross beams, flat roof with a cornice. `open` is the side the columns stand on. */
function covered(p: Part, M: HerodMaterials, axis: 'x' | 'z', a: number, b: number, wall: number, open: number, beams: number[], y: number): void {
  const out = open > wall ? 1 : -1;
  const d = (m: THREE.Material, a0: number, y0: number, v0: number, a1: number, y1: number, v1: number) => axis === 'x' ? p.draw(m, a0, y0, v0, a1, y1, v1) : p.draw(m, v0, y0, a0, v1, y1, a1);
  for (const v of beams) { d(M.dressed, a, y, v - 1.15, b, y + 1.1, v + 1.15); d(M.dressed, a, y + 1.1, v - 1.35, b, y + 1.9, v + 1.35); }
  d(M.cedar, a, y + 1.9, wall, b, y + 2.4, open);
  const n = Math.floor((b - a) / 4.4);
  for (let i = 0; i <= n; i++) { const c = a + (i / n) * (b - a); d(M.cedarDark, c - 0.45, y + 1.0, wall, c + 0.45, y + 1.95, open - out * 1.2); }
  d(M.roof, a, y + 2.4, wall, b, y + 3.6, open + out * 0.2);
  p.cornice(M.dressed, axis, a, b, open + out * 1.35, out as 1 | -1, y + 1.9, 1.1);
  if (axis === 'x') p.solidOnly(a, y, Math.min(wall, open), b, y + 3.6, Math.max(wall, open)); else p.solidOnly(Math.min(wall, open), y, a, Math.max(wall, open), y + 3.6, b);
}

/** A flight across `axis`, rising from (u0, y0) to (u1, y1); every step is drawn to the ground of the flight and can be stood on. */
export function flight(p: Part, mat: THREE.Material, axis: 'x' | 'z', u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, n: number, foot = y0): void {
  for (let i = 0; i < n; i++) {
    const a = u0 + (u1 - u0) * (i / n), top = y0 + (y1 - y0) * ((i + 1) / n);
    // each step runs on under the next, so no ray of light finds a way through
    const b = u0 + (u1 - u0) * Math.min(1, (i + 1.35) / n);
    if (axis === 'x') p.floor(mat, a, foot, v0, b, top, v1); else p.floor(mat, v0, foot, a, v1, top, b);
    // the flight is stone to the ground: from beside it nobody walks in among its steps (a little lower than the tread, so that it is still a step)
    if (top - 0.3 > foot) { const lo = Math.min(a, b), hi = Math.max(a, b); if (axis === 'x') p.solidOnly(lo, foot, v0, hi, top - 0.3, v1); else p.solidOnly(v0, foot, lo, v1, top - 0.3, hi); }
  }
}

export function buildMount(w: Works, root: THREE.Group, M: HerodMaterials, light: boolean, STELE: THREE.Material): { columns: number; stelae: number } {
  let stelae = 0;
  // ── the retaining walls ──
  const ramp = w.part('Retaining walls');
  const low = -74, high = 27;
  ramp.wall(M.rampart, 298, low, MOUNT.z0, MOUNT.x1, high, MOUNT.z1);
  ramp.wall(M.rampart, MOUNT.x0, low, MOUNT.z0, -230, high, MOUNT.z1);
  ramp.wall(M.rampart, -152, low, 188, 298, high, MOUNT.z1);
  ramp.wall(M.rampart, -230, low, 188, -152, 6, MOUNT.z1);
  // the southern wall, with the two gates let into it
  for (const [a, b] of [[-230, -59], [-37, 33], [67, 298]] as const) ramp.wall(M.rampart, a, low, MOUNT.z0, b, -0.6, -340);
  for (const [a, b] of [[-59, -37], [33, 67]] as const) ramp.draw(M.rampart, a, low, MOUNT.z0, b, LEVEL.passage - 0.3, -340);
  ramp.wall(M.rampart, -230, -0.6, MOUNT.z0, 298, high, -340);
  // Flat piers stand out of the wall above the level of the courts, as they still do at the tomb enclosure in Hebron, built in the same years.
  const pier = boxes([[0, 12.6, 0, 3.4, 25.2, 1.3], [0, 0.35, 0.05, 4.2, 0.7, 1.7], [0, 24.6, 0.05, 4.2, 1.2, 1.7]]);
  const row: THREE.Matrix4[] = [];
  for (let x = -224; x <= 292; x += 8.6) row.push(at(x, 0.4, MOUNT.z0 - 0.5, Math.PI));
  many(root, 'Wall piers · south', pier, M.rampart, row);
  const east: THREE.Matrix4[] = [], west: THREE.Matrix4[] = [], north: THREE.Matrix4[] = [];
  for (let z = -340; z <= 188; z += 8.6) { east.push(at(MOUNT.x1 + 0.5, 0.4, z, Math.PI / 2)); if (z < 140) west.push(at(MOUNT.x0 - 0.5, 0.4, z, -Math.PI / 2)); }
  for (let x = -146; x <= 296; x += 8.6) north.push(at(x, 0.4, MOUNT.z1 + 0.5));
  many(root, 'Wall piers · east', pier, M.rampart, east); many(root, 'Wall piers · west', pier, M.rampart, west); many(root, 'Wall piers · north', pier, M.rampart, north);
  ramp.cornice(M.dressed, 'x', MOUNT.x0 - 1.5, MOUNT.x1 + 1.5, MOUNT.z0 - 1, -1, high - 1, 1.2); ramp.cornice(M.dressed, 'x', -152, MOUNT.x1 + 1.5, MOUNT.z1 + 1, 1, high - 1, 1.2);
  ramp.cornice(M.dressed, 'z', MOUNT.z0 - 1.5, MOUNT.z1 + 1.5, MOUNT.x1 + 1, 1, high - 1, 1.2); ramp.cornice(M.dressed, 'z', MOUNT.z0 - 1.5, 145, MOUNT.x0 - 1, -1, high - 1, 1.2);
  // a sloping foot course the whole way round
  ramp.draw(M.dressed, MOUNT.x0 - 1.4, -0.5, MOUNT.z0 - 1.4, MOUNT.x1 + 1.4, 0.5, MOUNT.z0); ramp.draw(M.dressed, MOUNT.x1, -0.5, MOUNT.z0, MOUNT.x1 + 1.4, 0.5, MOUNT.z1); ramp.draw(M.dressed, MOUNT.x0 - 1.4, -0.5, MOUNT.z0, MOUNT.x0, 0.5, MOUNT.z1);

  // ── the southern pavement, the broad stair, the double and the triple gate ──
  const south = w.part('Southern stair');
  south.floor(M.paving, -108, low, -430, 108, LEVEL.plaza, -376);
  flight(south, M.step, 'z', -376, -345.6, LEVEL.plaza, LEVEL.passage, -86, 86, 20, low);
  for (const s of [-1, 1]) {
    south.wall(M.rampart, s * 86, low, -376, s * 92, LEVEL.passage + 2.6, MOUNT.z0);
    south.draw(M.dressed, s * 85.6, LEVEL.passage + 2.6, -376.4, s * 92.4, LEVEL.passage + 3.3, MOUNT.z0);
    // bath houses for washing before going up; stepped pools have been found on this side of the Mount
    south.wall(M.court, s * 78 - 11, LEVEL.plaza, -424, s * 78 + 11, LEVEL.plaza + 8, -404); south.draw(M.roof, s * 78 - 11.5, LEVEL.plaza + 8, -424.5, s * 78 + 11.5, LEVEL.plaza + 8.8, -403.5);
    south.draw(M.dark, s * 78 - 2, LEVEL.plaza, -404.1, s * 78 + 2, LEVEL.plaza + 5, -403.9); south.draw(M.dressed, s * 78 - 3, LEVEL.plaza + 5, -404.2, s * 78 + 3, LEVEL.plaza + 6, -403.6);
  }
  const passage = (x0: number, x1: number, piers: number[]) => {
    const edges = [x0, ...piers, x1], ends = edges.map((x, i) => (i === 0 || i === edges.length - 1 ? 0 : 1) * 1 + x * 0);
    // jambs, piers and arch rings of the gate, seen from the stair
    for (let i = 0; i < edges.length - 1; i++) {
      const a = edges[i]! + ends[i]!, b = edges[i + 1]! - ends[i + 1]!;
      gateway(south, { axis: 'z', from: MOUNT.z0 - 0.4, to: -340, at: (a + b) / 2, w: b - a - 0.6, h: 8.2, y: LEVEL.passage, half: (b - a) / 2, top: 3.8, leaf: M.cedarDark, stone: M.dressed, trim: M.dressed, plate: M.dressed, open: true, faces: [-1] });
    }
    for (const px of piers) south.wall(M.dressed, px - 1, LEVEL.passage, MOUNT.z0 - 0.6, px + 1, 3.4, -340);
    south.floor(M.pavingFine, x0, low, MOUNT.z0, x1, LEVEL.passage, -284);
    for (const [a, b] of [[x0 - 2, x0], [x1, x1 + 2]] as const) south.wall(M.court, a, LEVEL.passage, -340, b, 0, -258);
    for (const px of piers) for (const pz of [-329, -312, -295]) {
      south.wall(M.dressed, px - 1.1, LEVEL.passage, pz - 1.1, px + 1.1, -0.9, pz + 1.1); south.draw(M.dressed, px - 1.5, -1.5, pz - 1.5, px + 1.5, -0.6, pz + 1.5);
    }
    for (const pz of [-329, -312, -295]) south.draw(M.dressed, x0, -1.2, pz - 1, x1, -0.5, pz + 1);
    south.draw(M.dressed, x0 - 2, -0.6, -340, x1 + 2, -0.3, -284);
    flight(south, M.step, 'z', -284, -257.6, LEVEL.passage, 0, x0, x1, 20);
    // a low wall round the well of the stair
    for (const [a, b] of [[x0 - 1.4, x0], [x1, x1 + 1.4]] as const) { south.wall(M.dressed, a, 0, -285.4, b, 2.1, -258); south.draw(M.dressed, a - 0.2, 2.1, -285.6, b + 0.2, 2.5, -257.8); }
    south.wall(M.dressed, x0 - 1.4, 0, -285.4, x1 + 1.4, 2.1, -284); south.draw(M.dressed, x0 - 1.6, 2.1, -285.6, x1 + 1.6, 2.5, -283.8);
  };
  passage(-59, -37, [-48]); passage(33, 67, [44.3, 55.7]);

  // ── the pavement of the outer court ──
  const floor = w.part('Outer court pavement');
  const slab = (mat: THREE.Material, x0: number, z0: number, x1: number, z1: number) => floor.floor(mat, x0, -0.3, z0, x1, 0, z1);
  slab(M.paving, -230, -258, 298, 188);
  slab(M.pavingFine, -230, -340, 298, -284);
  for (const [a, b] of [[-230, -59], [-37, 33], [67, 298]] as const) slab(M.paving, a, -284, b, -258);
  // Josephus says the open court was laid with stones of all kinds (War 5.192): here two colours in a wide simple pattern, no carpet.
  const bands: [number, number, number, number, number, number][] = [];
  for (let x = -198; x < 262; x += 23) bands.push([x, 0.012, -160, 1.7, 0.024, 192 - 82]);
  for (let z = -250; z <= -108; z += 23.5) bands.push([32, 0.02, z, 462, 0.026, 1.7]);
  for (let z = -90; z <= 160; z += 23.5) bands.push([233, 0.02, z, 62, 0.026, 1.7]);
  const strip = new THREE.Mesh(boxes(bands), M.pavingFine); strip.userData.noCast = true; floor.group.add(strip);

  // ── the royal portico along the south ──
  const stoa = w.part('Royal portico');
  const X = Array.from({ length: STOA.bays }, (_, i) => STOA.first + i * STOA.pitch);
  let columns = 0;
  columns += colonnade(w, root, 'royal portico, side', M.dressed, light, 25, 1.25, X.flatMap((x) => [[x, 0, STOA.rows[0]], [x, 0, STOA.rows[3]]] as [number, number, number][]));
  columns += colonnade(w, root, 'royal portico, middle', M.dressed, light, 27, 1.35, X.flatMap((x) => [[x, 0, STOA.rows[1]], [x, 0, STOA.rows[2]]] as [number, number, number][]));
  columns += colonnade(w, root, 'royal portico, ends', M.dressed, light, 27, 1.35, [[-227.4, 0, -313.5], [295.4, 0, -313.5]]);
  covered(stoa, M, 'x', -230, 298, -340, STOA.rows[1] - 1.4, [STOA.rows[0] + 0.4], 25);
  covered(stoa, M, 'x', -230, 298, STOA.rows[2] + 1.4, STOA.rows[3], [STOA.rows[3]], 25);
  for (const [z, out] of [[STOA.rows[1], -1], [STOA.rows[2], 1]] as [number, 1 | -1][]) {
    stoa.draw(M.dressed, -230, 27, z - 1.35, 298, 28.4, z + 1.35);
    stoa.draw(M.court, -230, 28.4, z - 1, 298, 33, z + 1);
    // openings between short piers, and half columns before them, let the light into the middle walk
    for (let i = 0; i <= STOA.bays; i++) { const x = STOA.first - STOA.pitch / 2 + i * STOA.pitch; stoa.draw(M.court, x - 2, 33, z - 1, x + 2, 42, z + 1); stoa.draw(M.dressed, x - 0.7, 31, z + out, x + 0.7, 42, z + out * 1.5); stoa.draw(M.dressed, x - 0.7, 31, z - out, x + 0.7, 42, z - out * 1.5); }
    stoa.draw(M.court, -230, 42, z - 1, 298, 47, z + 1);
    stoa.cornice(M.dressed, 'x', -230, 298, z + out, out, 47, 1.3); stoa.cornice(M.dressed, 'x', -230, 298, z - out, -out as 1 | -1, 31.6, 0.7);
  }
  stoa.draw(M.cedar, -230, 46.4, STOA.rows[1], 298, 47, STOA.rows[2]);
  for (let i = 0; i <= STOA.bays; i++) { const x = STOA.first - STOA.pitch / 2 + i * STOA.pitch; stoa.draw(M.cedarDark, x - 0.7, 45, STOA.rows[1] + 1, x + 0.7, 46.5, STOA.rows[2] - 1); }
  for (const z of [-319.2, -313.5, -307.8]) stoa.draw(M.cedarDark, -230, 45.5, z - 0.45, 298, 46.45, z + 0.45);
  stoa.draw(M.roof, -230, 47, STOA.rows[1] - 1, 298, 49.4, STOA.rows[2] + 1);
  for (const x of [-230, 296]) { stoa.wall(M.court, x, 0, -340, x + 2, 27, -326); stoa.wall(M.court, x, 0, -301, x + 2, 27, -288); stoa.draw(M.court, x, 27, STOA.rows[1], x + 2, 47, STOA.rows[2]); }
  // tables and stools for changing money, folded shutters, cages (Matt 21:12; John 2:14): at the edge of the court, before the columns
  const wares = w.part('Tables of the money changers');
  for (const [i, x] of [-150, -131, -112, 92, 111, 130, 176].entries()) {
    const z = -279 + (rand(i + 3) - 0.5) * 4;
    wares.wall(M.cedar, x - 2.4, 1.45, z - 1, x + 2.4, 1.65, z + 1, 0.04);
    for (const [a, b] of [[-2, -0.7], [2, -0.7], [-2, 0.7], [2, 0.7]] as const) wares.draw(M.cedarDark, x + a - 0.12, 0, z + b - 0.12, x + a + 0.12, 1.45, z + b + 0.12);
    for (let k = 0; k < 7; k++) wares.turned(k % 3 ? M.bronze : M.gold, [[0, 0], [0.13, 0], [0.13, 0.05 + rand(i * 9 + k) * 0.2], [0, 0.06 + rand(i * 9 + k) * 0.2]], x - 1.8 + k * 0.55, 1.65, z + (rand(i * 7 + k) - 0.5) * 1.1, 8);
    wares.wall(M.wood, x + 3.4, 0, z - 0.7, x + 5, 0.15, z + 0.7);
    for (let k = 0; k < 6; k++) { wares.draw(M.wood, x + 3.45 + k * 0.3, 0.15, z - 0.68, x + 3.5 + k * 0.3, 1.15, z - 0.62); wares.draw(M.wood, x + 3.45 + k * 0.3, 0.15, z + 0.62, x + 3.5 + k * 0.3, 1.15, z + 0.68); }
    wares.draw(M.wood, x + 3.4, 1.15, z - 0.72, x + 5, 1.25, z + 0.72);
  }

  // ── Solomon's portico on the east, and the porticoes west and north ──
  const eastPorch = w.part("Solomon's portico"), others = w.part('West and north porticoes');
  const spots: [number, number, number][] = [];
  for (let z = -279; z <= 165; z += 12) { spots.push([269, 0, z], [284, 0, z]); }
  colonnade(w, root, "Solomon's portico", M.dressed, light, PORCH_TOP, 1.15, spots);
  covered(eastPorch, M, 'z', -287, 188, 298, 269, [269, 284], PORCH_TOP);
  const westSpots: [number, number, number][] = [], northSpots: [number, number, number][] = [];
  for (let z = -279; z <= 100; z += 12) westSpots.push([-208, 0, z]);
  for (let x = -140; x <= 262; x += 12) northSpots.push([x, 0, 166]);
  colonnade(w, root, 'west portico', M.dressed, light, PORCH_TOP, 1.15, westSpots); colonnade(w, root, 'north portico', M.dressed, light, PORCH_TOP, 1.15, northSpots);
  covered(others, M, 'z', -287, 108, -230, -208, [-208], PORCH_TOP); covered(others, M, 'x', -152, 268, 188, 166, [166], PORCH_TOP);

  // ── the balustrade no foreigner might pass, with its notices (Acts 21:28-30; Eph 2:14) ──
  const fence = w.part('Balustrade');
  const bay = boxes([[0, 0.18, 0, 6, 0.36, 0.7], [0, 2.75, 0, 6, 0.3, 0.6], [0, 2.95, 0, 6, 0.12, 0.8], [-3, 1.5, 0, 0.62, 3, 0.72], [-3, 3.16, 0, 0.8, 0.22, 0.9]]);
  const bars: THREE.BufferGeometry[] = [bay];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.17, 2.72, 0.24).toNonIndexed(); g.rotateZ(s * 0.5); g.translate(-2.45 + i * 0.62, 1.5, 0); bars.push(g);
  }
  const lattice = bars.length > 1 ? boxesOf(bars) : bay;
  const runs: THREE.Matrix4[] = [];
  const run = (axis: 'x' | 'z', a: number, b: number, v: number) => {
    const n = Math.max(1, Math.round((b - a) / 6)), step = (b - a) / n;
    for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * step; runs.push(axis === 'x' ? at(c, 0, v) : at(v, 0, c, Math.PI / 2)); }
    if (axis === 'x') w.solid(a - 0.4, 0, v - 0.4, b + 0.4, 3, v + 0.4); else w.solid(v - 0.4, 0, a - 0.4, v + 0.4, 3, b + 0.4);
  };
  const stele = (x: number, z: number, face: number) => {   // face: the way the writing looks, radians about y
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face;
    const put = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number, dz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, dz); g.add(m); };
    put(new THREE.BoxGeometry(2.6, 0.5, 1.2), M.dressed, 0.25); put(new THREE.BoxGeometry(2.2, 3.5, 0.6), M.dressed, 2.25); put(new THREE.BoxGeometry(2.5, 0.3, 0.8), M.dressed, 4.1);
    put(new THREE.PlaneGeometry(1.9, 2.7), STELE, 2.45, 0.312);
    fence.group.add(g); w.solid(x - 1.2, 0, z - 1.2, x + 1.2, 4.3, z + 1.2); stelae++;
  };
  for (const s of [-1, 1]) {
    run('z', s > 0 ? 9 : -100.5, s > 0 ? 100.5 : -9, 199); run('z', s > 0 ? 9 : -100.5, s > 0 ? 100.5 : -9, -195);
    stele(200, s * 10.6, Math.PI / 2); stele(-196, s * 10.6, -Math.PI / 2);
    for (const [a, b] of [[-195, -102], [-86, -23], [-7, 89], [107, 199]] as const) run('x', a, b, s * 100.5);
    for (const x of [-84.5, -5.5, 87.5, 108.5]) stele(x, s * 101.4, s > 0 ? 0 : Math.PI);
  }
  many(root, 'Balustrade lattice', lattice, M.dressed, runs);

  // ── fourteen steps up to the terrace that runs round the inner courts ──
  const terrace = w.part('Terrace');
  terrace.floor(M.paving, -181, 0, -86.5, 185, LEVEL.terrace, 86.5);
  for (let s = 0; s < 14; s++) {
    const top = (s + 1) * 0.2, out = (14 - s) * 0.85, inn = out - 1.2;
    terrace.floor(M.step, 185 + inn, 0, -86.5 - out, 185 + out, top, 86.5 + out); terrace.floor(M.step, -181 - out, 0, -86.5 - out, -181 - inn, top, 86.5 + out);
    for (const side of [-1, 1]) terrace.floor(M.step, -181 - out, 0, side > 0 ? 86.5 + inn : -86.5 - out, 185 + out, top, side > 0 ? 86.5 + out : -86.5 - inn);
  }

  // ── the Antonia at the north-west corner, with the stair to the court (Acts 21:35-40) ──
  const fort = w.part('The Antonia'), A = LEVEL.antonia;
  fort.draw(M.rock, -240, low, 145, -150, 2, 214); fort.floor(M.paving, -230, 0, 145, -152, A, 208); fort.solidOnly(-230, 0, 145, -152, A - 0.7, 208);
  flight(fort, M.step, 'z', 113, 145.4, 0, A, -195, -175, 32);
  for (const x of [-196.4, -173.6]) for (let i = 0; i < 8; i++) { const z = 113 + i * 4, y = (i + 1); fort.wall(M.court, x - 0.9, 0, z, x + 0.9, y + 1.9, z + 4); fort.draw(M.dressed, x - 1.15, y + 1.9, z - 0.1, x + 1.15, y + 2.4, z + 4.1); }
  fort.wall(M.court, -230, A, 144.6, -195.5, A + 2.2, 146.2); fort.wall(M.court, -174.5, A, 144.6, -166, A + 2.2, 146.2);
  fort.wall(M.court, -232, A, 160, -150, A + 34, 212); fort.cornice(M.dressed, 'x', -232, -150, 160, -1, A + 33, 1.3); fort.cornice(M.dressed, 'z', 160, 212, -150, 1, A + 33, 1.3);
  merlons(fort, M.court, 'x', -231, -151, 160.6, A + 35.6);
  gateway(fort, { axis: 'z', from: 158.6, to: 162, at: -185, w: 8, h: 11, y: A, half: 8, top: A + 18, leaf: M.cedarDark, stone: M.dressed, trim: M.dressed, plate: M.dressed, faces: [-1] });
  fort.draw(M.cedarDark, -189, A, 159.6, -181, A + 11, 160.4); w.solid(-189, A, 159.4, -181, A + 11, 161);
  for (const [x0, z0, x1, z1, tall] of [[-240, 196, -218, 218, 50], [-164, 196, -142, 218, 50], [-240, 145, -218, 167, 50], [-168, 146, -144, 170, 70]] as const) {
    fort.wall(M.court, x0, A - 30, z0, x1, A + tall, z1);
    fort.cornice(M.dressed, 'x', x0 - 1.2, x1 + 1.2, z0, -1, A + tall - 1.6, 1.3); fort.cornice(M.dressed, 'x', x0 - 1.2, x1 + 1.2, z1, 1, A + tall - 1.6, 1.3);
    fort.cornice(M.dressed, 'z', z0 - 1.2, z1 + 1.2, x0, -1, A + tall - 1.6, 1.3); fort.cornice(M.dressed, 'z', z0 - 1.2, z1 + 1.2, x1, 1, A + tall - 1.6, 1.3);
    for (const z of [z0 - 0.6, z1 + 0.6]) merlons(fort, M.court, 'x', x0 - 1, x1 + 1, z, A + tall + 0.6);
    for (const x of [x0 - 0.6, x1 + 0.6]) merlons(fort, M.court, 'z', z0 - 1, z1 + 1, x, A + tall + 0.6);
    for (let y = A + 14; y < A + tall - 8; y += 12) for (const k of [0.3, 0.7]) {
      const x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k;
      fort.draw(M.dark, x - 0.8, y, z0 - 0.06, x + 0.8, y + 3.6, z0 + 0.3); fort.draw(M.dressed, x - 1.4, y + 3.6, z0 - 0.35, x + 1.4, y + 4.4, z0 + 0.1);
      fort.draw(M.dark, x1 - 0.3, y, z - 0.8, x1 + 0.06, y + 3.6, z + 0.8); fort.draw(M.dressed, x1 - 0.1, y + 3.6, z - 1.4, x1 + 0.35, y + 4.4, z + 1.4);
    }
  }
  return { columns, stelae };
}

function boxesOf(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let n = 0; for (const g of list) n += g.attributes.position!.count;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const a = new Float32Array(n * size); let o = 0;
    for (const g of list) { a.set(g.attributes[name]!.array as Float32Array, o); o += g.attributes[name]!.count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  }
  return out;
}
/** Square battlements along a wall's top. */
export function merlons(p: Part, mat: THREE.Material, axis: 'x' | 'z', a: number, b: number, v: number, y: number): void {
  const n = Math.max(2, Math.round((b - a) / 4.4)), step = (b - a) / n;
  for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * step; if (axis === 'x') p.draw(mat, c - 1.3, y, v - 0.6, c + 1.3, y + 2.6, v + 0.6); else p.draw(mat, v - 0.6, y, c - 1.3, v + 0.6, y + 2.6, c + 1.3); }
}
