// The inner courts and the house: the women's court with its four rooms, the lampstands and the chests; the fifteen round steps and the gate over
// them; the altar, the laver and the place of slaughter; the front of the sanctuary, its two rooms and the veil. Cubits; the measures are those of the
// Mishnah's tractate Middot unless a line names Josephus. The inner room is empty: there was no ark in this house, and none is drawn.
import * as THREE from 'three';
import { hanging } from './craft.ts';
import { rand } from './jerusalem-terrain.ts';
import { COURT_TOP, LEVEL } from './herod-plan.ts';
import { at, boxes, colonnade, gateway, many, type HerodMaterials, type Part, type Works } from './herod-kit.ts';
import { flight, merlons } from './herod-mount.ts';

const W = LEVEL.women, I = LEVEL.israel, P = LEVEL.priests, H = LEVEL.house, T = LEVEL.terrace;
export const HOUSE_TOP = H + 100;
/** East face of the porch. */
export const FRONT = -51;

export interface House {
  chests: number; lampstands: number; steps: number;
  veil: THREE.Group; veilX: number; flames: THREE.Vector3[]; altarFire: THREE.Vector3; incense: THREE.Vector3; hallWindows: number;
}

export function buildHouse(w: Works, root: THREE.Group, M: HerodMaterials, light: boolean, VEIL: THREE.Material): House {
  let chests = 0, lampstands = 0;
  // ── walls round the inner courts ──
  const walls = w.part('Walls of the inner courts'), top = COURT_TOP, thick = 5;
  const side = (s: number, x0: number, x1: number, t: number) => {
    walls.wall(M.court, x0, T, s * 67.5, x1, t, s * (67.5 + thick));
    walls.cornice(M.dressed, 'x', x0, x1, s * (67.5 + thick), s as 1 | -1, t - 1.7); walls.cornice(M.dressed, 'x', x0, x1, s * 67.5, -s as 1 | -1, t - 1.7);
  };
  for (const s of [-1, 1]) {
    side(s, -167, -101, top + 4); side(s, -87, -22, top + 4); side(s, -8, 91, top); side(s, 105, 165, top);
    for (const [x, y, h] of [[-94, T, 22], [-15, T, 22], [98, T, 20]] as const)
      gateway(walls, { axis: 'z', from: s > 0 ? 66.5 : -73.7, to: s > 0 ? 73.7 : -66.5, at: x, w: 10, h, y, half: 7.6, top: top + 11, leaf: M.gold, stone: M.white, trim: M.dressed, plate: M.gold });
    // steps in the thickness of the gates
    const up = (x: number, to: number, n: number) => flight(walls, M.step, 'z', s * 73.4, s * 66.6, T, to, x - 5, x + 5, n);
    up(98, W, 5); up(-94, P, 17); up(-15, P, 17);
  }
  walls.wall(M.court, -167, T, -72.5, -162, top + 4, 72.5); walls.cornice(M.dressed, 'z', -73, 73, -167, -1, top + 2.3); walls.cornice(M.dressed, 'z', -67.5, 67.5, -162, 1, top + 2.3);
  for (const s of [-1, 1]) {
    walls.wall(M.court, 165, T, s * 14, 171, top, s * 72.5);
    walls.cornice(M.dressed, 'z', s > 0 ? 14 : -73, s > 0 ? 73 : -14, 171, 1, top - 1.7); walls.cornice(M.dressed, 'z', s > 0 ? 14 : -67.5, s > 0 ? 67.5 : -14, 165, -1, top - 1.7);
    // flat piers on the outside, so the long walls are not bare
    for (let z = 20; z <= 70; z += 9.8) walls.draw(M.court, 171, T, s * z - 1.3, 172, top - 1.8, s * z + 1.3);
    for (let x = -160; x <= 164; x += 9.8) if ([-94, -15, 98].every((g) => Math.abs(x - g) > 9.4)) walls.draw(M.court, x - 1.3, T, s * 72.5, x + 1.3, (x < -8 ? top + 4 : top) - 1.8, s * 73.5);
    for (const [a, b, y] of [[-166, -102, top + 4], [-86, -23, top + 4], [-7, 90, top], [106, 164, top]] as const) merlons(walls, M.court, 'x', a, b, s * 71.6, y - 0.05);   // on the wall's own top, which is lower round the women's court
  }
  // The east gate of the women's court. The model takes it for the Beautiful Gate of Acts 3; Acts does not say which gate that was.
  gateway(walls, { axis: 'x', from: 163.6, to: 172.6, at: 0, w: 12, h: 24, y: T, half: 14, top: W + 41, leaf: M.bronze, stone: M.white, trim: M.dressed, plate: M.bronze });
  flight(walls, M.step, 'x', 171.8, 165, T, W, -6, 6, 5);

  // ── the women's court ──
  const women = w.part("The women's court");
  women.floor(M.pavingFine, 30, 0, -67.5, 165, W, 67.5);
  const inlay = new THREE.Mesh(boxes([[97.5, W + 0.012, -20, 70, 0.024, 1.2], [97.5, W + 0.012, 20, 70, 0.024, 1.2], [63, W + 0.016, 0, 1.2, 0.03, 41], [132, W + 0.016, 0, 1.2, 0.03, 41]]), M.paving);
  inlay.userData.noCast = true; women.group.add(inlay);
  const rooms = [
    { x0: 125, x1: 165, s: -1, door: 143, use: 'vow' }, { x0: 125, x1: 165, s: 1, door: 143, use: 'wood' },
    { x0: 30, x1: 70, s: 1, door: 57, use: 'washing' }, { x0: 30, x1: 70, s: -1, door: 57, use: 'oil' },
  ];
  for (const r of rooms) {
    const inner = r.s * 27.5, far = r.s * 67.5, wallX = r.x0 > 100 ? r.x0 : r.x1, sx = r.x0 > 100 ? -1 : 1, y1 = W + 13;
    women.wall(M.court, wallX - 1.1, W, inner, wallX + 1.1, y1, far);
    women.wall(M.court, r.x0, W, inner - 1.1, r.door - 5.5, y1, inner + 1.1); women.wall(M.court, r.door + 5.5, W, inner - 1.1, r.x1, y1, inner + 1.1);
    gateway(women, { axis: 'z', from: inner - 1.5, to: inner + 1.5, at: r.door, w: 6, h: 8.4, y: W, half: 5.5, top: y1 + 1.2, leaf: M.cedarDark, stone: M.court, trim: M.dressed, plate: M.dressed, open: true, faces: [-r.s as 1 | -1] });
    women.cornice(M.dressed, 'x', r.x0, r.x1, inner - r.s * 1.1, -r.s as 1 | -1, y1 - 1.1, 0.8); women.cornice(M.dressed, 'z', Math.min(inner, far), Math.max(inner, far), wallX + sx * 1.1, sx as 1 | -1, y1 - 1.1, 0.8);
    // Open to the sky in the middle (Middot 2:5), roofed round the edge
    women.draw(M.roof, r.x0 + 1, y1 - 2, far - r.s * 10, r.x1 - 1, y1 - 1, far);
    const mx = (r.x0 + r.x1) / 2, mz = r.s * 48;
    if (r.use === 'vow') {
      women.wall(M.rock, mx - 7, W, mz - 2, mx + 7, W + 1.4, mz + 2);
      for (const o of [-4, 0, 4]) women.turned(M.basin, [[0.5, 0], [1.1, 0.3], [1.35, 1], [1.2, 1.5], [1.3, 1.6], [1.1, 1.55], [0.9, 0.6], [0, 0.4]], mx + o, W + 1.5, mz);
    } else if (r.use === 'wood') {
      const logs: THREE.Matrix4[] = [], log = new THREE.CylinderGeometry(0.42, 0.46, 9, 8).rotateZ(Math.PI / 2);
      for (const o of [-8, 8]) for (let l = 0; l < 5; l++) for (let k = 0; k < 7 - l; k++) logs.push(at(mx + (rand(l * 9 + k) - 0.5) * 0.6, W + 0.45 + l * 0.76, mz + o + (k - (6 - l) / 2) * 0.9));
      many(root, 'Wood for the altar', log, M.wood, logs); for (const o of [-8, 8]) w.solid(mx - 5, W, mz + o - 3.4, mx + 5, W + 4, mz + o + 3.4);
    } else if (r.use === 'washing') {
      women.wall(M.dressed, mx - 5, W, mz - 5, mx + 5, W + 1.1, mz + 5); women.draw(M.dark, mx - 4, W + 1.11, mz - 4, mx + 4, W + 1.13, mz + 4);
    } else {
      for (let k = 0; k < 12; k++) women.turned(M.rock, [[0.25, 0], [0.75, 0.6], [0.95, 1.5], [0.7, 2.3], [0.34, 2.6], [0.46, 2.85], [0.3, 2.85], [0.2, 2.5]], mx - 9 + (k % 6) * 3.4, W, mz + (k < 6 ? 0 : 5) + rand(k) * 1.2, 12);
      w.solid(mx - 10, W, mz - 1, mx + 9, W + 3, mz + 7);
    }
  }
  // Porches along three sides with a gallery above, from which the women looked on (Middot 2:5)
  const galleries: [number, number, number][] = [];
  for (const s of [-1, 1]) for (let x = 73.5; x <= 122; x += 8) galleries.push([x, W, s * 46]);
  colonnade(w, root, "women's court", M.dressed, light, 13, 0.85, galleries);
  for (const s of [-1, 1]) {
    women.draw(M.dressed, 71, W + 13, s * 45, 124, W + 14.6, s * 47); women.wall(M.cedar, 71, W + 14.6, s * 45, 124, W + 15.4, s * 67.5);
    for (let x = 73.5; x <= 122; x += 4) women.draw(M.cedarDark, x - 0.35, W + 13.7, s * 46.8, x + 0.35, W + 14.6, s * 67.5);
    women.draw(M.dressed, 71, W + 15.4, s * 45, 124, W + 15.8, s * 45.7); women.draw(M.dressed, 71, W + 18, s * 45, 124, W + 18.4, s * 45.7);
    for (let x = 71.6; x < 124; x += 1.3) women.draw(M.dressed, x - 0.2, W + 15.8, s * 45.2, x + 0.2, W + 18, s * 45.5);
  }
  // Thirteen chests with mouths like rams' horns (Mishnah, Shekalim 6:5), under the southern porch
  const horn: [number, number][] = [[0.62, 0], [0.56, 0.12], [0.44, 0.5], [0.3, 1.0], [0.21, 1.45], [0.2, 1.62], [0.31, 1.78], [0.36, 1.84], [0.3, 1.82], [0.16, 1.6], [0.1, 1.2]];
  for (let i = 0; i < 13; i++) {
    const x = 74.8 + i * 3.9, z = -52;
    women.draw(M.dressed, x - 1.15, W, z - 1.05, x + 1.15, W + 0.35, z + 1.05);
    women.draw(M.cedar, x - 0.95, W + 0.35, z - 0.85, x + 0.95, W + 1.85, z + 0.85, 0.05);
    for (const y of [0.55, 1.55]) women.draw(M.bronze, x - 1, W + y, z - 0.9, x + 1, W + y + 0.16, z + 0.9, 0.03);
    women.draw(M.bronze, x - 0.2, W + 0.9, z + 0.85, x + 0.2, W + 1.35, z + 0.95, 0.03);
    women.turned(M.bronze, horn, x, W + 1.85, z, light ? 12 : 22);
    w.solid(x - 1.2, W, z - 1.1, x + 1.2, W + 3.6, z + 1.1); chests++;
  }
  // The four great lampstands of the feast of Tabernacles (Sukkah 5:2): gold, four bowls each, a ladder to each bowl. Their height is our choice.
  for (const [x, z] of [[84, -13], [84, 13], [111, -13], [111, 13]] as const) {
    women.wall(M.dressed, x - 2.2, W, z - 2.2, x + 2.2, W + 0.7, z + 2.2); women.wall(M.dressed, x - 1.6, W + 0.7, z - 1.6, x + 1.6, W + 1.5, z + 1.6);
    const stem: [number, number][] = [[1.3, 0], [1.35, 0.5], [0.8, 1.1], [0.55, 2.2], [0.5, 6.6], [0.8, 7], [0.8, 7.5], [0.46, 7.9], [0.42, 13.4], [0.7, 13.8], [0.7, 14.3], [0.38, 14.7], [0.34, 19.6], [0.62, 20], [0.62, 20.6], [0.3, 21], [0.2, 23.4], [0.34, 23.8], [0, 24.4]];
    women.turned(M.gold, stem, x, W + 1.5, z, light ? 10 : 20); w.solid(x - 1.2, W, z - 1.2, x + 1.2, W + 25, z + 1.2);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4, dx = Math.cos(a), dz = Math.sin(a);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 18], [1.4, 17.6], [2.7, 18.6], [2.9, 20.4]].map(([r, y]) => new THREE.Vector3(dx * r!, y!, dz * r!))), 10, 0.2, 6), M.gold);
      women.add(arm, x, W + 1.5, z);
      women.turned(M.gold, [[0.2, 0], [0.5, 0.15], [1.15, 0.8], [1.35, 1.3], [1.25, 1.3], [0.9, 0.7], [0, 0.4]], x + dx * 2.9, W + 21.8, z + dz * 2.9, light ? 10 : 18);
    }
    for (const s of [-0.35, 0.35]) women.draw(M.wood, x + 1.5, W + 0.7, z + s - 0.09, x + 1.7, W + 21, z + s + 0.09);
    for (let y = 2; y < 20.6; y += 0.95) women.draw(M.wood, x + 1.54, W + y, z - 0.35, x + 1.66, W + y + 0.12, z + 0.35);
    lampstands++;
  }

  // ── fifteen round steps and the gate over them (Middot 2:5) ──
  const nic = w.part('The upper gate'), steps = 15;
  for (let s = 0; s < steps; s++) {
    const r = 21 - s * 0.98, y = W + (s + 1) * 0.2;
    const g = new THREE.CylinderGeometry(r, r, y - W, light ? 32 : 60, 1, false, 0, Math.PI);
    nic.add(new THREE.Mesh(g, M.step), 30, W + (y - W) / 2, 0);
    const bands = 11;
    for (let b = 0; b < bands; b++) {
      const z0 = -r + (b / bands) * 2 * r, z1 = z0 + 2 * r / bands, zm = Math.min(r * 0.98, Math.max(Math.abs(z0), Math.abs(z1)) * 0.9);
      w.stand(29.5, W, z0, 30 + Math.sqrt(r * r - zm * zm), y, z1);
    }
  }
  w.stand(24, W, -7.5, 36.5, I, 7.5);
  for (const s of [-1, 1]) {
    nic.wall(M.court, 25, W, s * 14, 30, top + 6, s * 67.5);
    nic.cornice(M.dressed, 'z', s > 0 ? 14 : -67.5, s > 0 ? 67.5 : -14, 30, 1, top + 4.3); nic.cornice(M.dressed, 'z', s > 0 ? 14 : -67.5, s > 0 ? 67.5 : -14, 25, -1, top + 4.3);
    for (let z = 21; z <= 26; z += 6) nic.draw(M.court, 30, W, s * z - 1.3, 31, top + 4, s * z + 1.3);
    colonnade(w, root, 'upper gate', M.dressed, light, 25, 1.35, [[32.2, W + 0.2, s * 15.4]], { solid: true });
  }
  nic.draw(M.step, 24, W, -7.5, 30, I, 7.5);
  gateway(nic, { axis: 'x', from: 24, to: 31, at: 0, w: 14, h: 25, y: I, half: 14, top: W + 47, leaf: M.bronze, stone: M.white, trim: M.dressed, plate: M.bronze });

  // ── the court of Israel, the singers' steps, the court of the priests ──
  const inner = w.part('Court of the priests');
  inner.floor(M.pavingFine, 13.6, 0, -67.5, 25, I, 67.5);
  for (let s = 0; s < 3; s++) inner.floor(M.step, 11, 0, -67.5, 14 - s * 0.84, I + (s + 1) * 0.25, 67.5);
  inner.floor(M.paving, -162, 0, -67.5, 11.5, P, 67.5);
  // Rooms along the walls of the court, each with a porch of small columns
  for (const s of [-1, 1]) for (const [x0, x1] of [[-82, -30], [-1, 11]] as const) {
    inner.wall(M.court, x0, P, s * 56, x1, P + 13, s * 67.5); inner.cornice(M.dressed, 'x', x0, x1, s * 56, -s as 1 | -1, P + 11.6, 0.9);
    for (let x = x0 + 5; x < x1 - 2; x += 10) { inner.draw(M.cedarDark, x - 1.7, P, s * 55.95, x + 1.7, P + 7, s * 56.3); for (const [a, b, c, d] of [[-2.5, -1.7, 0, 7], [1.7, 2.5, 0, 7], [-2.8, 2.8, 7, 8]] as const) inner.draw(M.dressed, x + a, P + c, s * 55.6, x + b, P + d, s * 56.2); }
  }
  // The altar: unhewn stone, whitened, thirty-two cubits square at its foot, narrowing twice (Middot 3:1); Josephus makes it fifty (War 5.225)
  const A = LEVEL.altar;
  inner.wall(M.altar, -29, P, -15, 2, P + 1, 16, 0.12); inner.wall(M.altar, 1, P, -14, 3, P + 1, 16, 0.12); inner.wall(M.altar, -29, P, -16, 1, P + 1, -14, 0.12);
  inner.wall(M.altar, -28, P + 1, -15, 2, P + 6, 15, 0.16); inner.wall(M.altar, -27, P + 6, -14, 1, A, 14, 0.16);
  const red = new THREE.MeshStandardMaterial({ color: '#8f3326', roughness: 0.95, name: 'Red line' });
  inner.draw(red, -28.03, P + 4.7, -15.03, 2.03, P + 4.95, 15.03);
  for (const x of [-26.4, 0.4]) for (const z of [-13.4, 13.4]) inner.wall(M.altar, x - 0.6, A, z - 0.6, x + 0.6, A + 1.1, z + 0.6, 0.1);
  inner.draw(M.ash, -21, A, -8, -5, A + 0.35, 8, 0.15);
  const logs: THREE.Matrix4[] = [], log = new THREE.CylinderGeometry(0.34, 0.38, 6.4, 7).rotateZ(Math.PI / 2);
  for (let l = 0; l < 4; l++) for (let k = 0; k < 5; k++) logs.push(at(-13 + (l % 2 ? (k - 2) * 1.35 : 0), A + 0.7 + l * 0.68, l % 2 ? 0 : (k - 2) * 1.35, l % 2 ? Math.PI / 2 : 0));
  many(root, 'Wood on the altar', log, M.ash, logs); w.solid(-17, A, -4, -9, A + 4, 4);
  // the ramp on the south
  const slope = new THREE.BufferGeometry();
  const v = (x: number, y: number, z: number) => [x, y, z];
  const R = [v(-21, P, -48), v(-5, P, -48), v(-21, A - 0.1, -14), v(-5, A - 0.1, -14), v(-21, P, -14), v(-5, P, -14)];
  slope.setAttribute('position', new THREE.Float32BufferAttribute([[0, 2, 1], [1, 2, 3], [0, 4, 2], [1, 3, 5]].flat().flatMap((i) => R[i]!), 3));
  slope.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2)); slope.computeVertexNormals();
  inner.group.add(new THREE.Mesh(slope, M.altar));
  for (let i = 0; i < 38; i++) {
    const z = -48 + (i / 38) * 34, top = P + ((i + 1) / 38) * (A - 0.1 - P);
    w.stand(-21, P, z, -5, top, z + 0.3);
    // the ramp is solid: from beside it nobody walks in under its slope
    if (top - 0.3 > P) w.solid(-21, P, z, -5, top - 0.3, z + 34 / 38);
  }
  w.stand(-27, P, -14, 1, A, 14);
  // The laver, between the porch and the altar, toward the south (Middot 3:6); twelve spouts (Yoma 3:10)
  inner.wall(M.dressed, -37.2, P, -30.2, -30.8, P + 0.6, -23.8, 0.08); w.solid(-36.4, P, -29.4, -31.6, P + 6, -24.6);
  inner.turned(M.basin, [[1.9, 0], [1.95, 0.3], [1.3, 0.7], [1.05, 1.6], [1.2, 2.4], [1.7, 2.7], [2.5, 3.1], [2.95, 3.9], [3.05, 4.7], [3.25, 4.95], [3.1, 5.05], [2.8, 4.9], [2.7, 4.2], [0, 3.9]], -34, P + 0.6, -27, light ? 18 : 40);
  for (let i = 0; i < 12; i++) {
    const q = (i / 12) * Math.PI * 2, tap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[2.8, 0], [3.5, 0.1], [3.7, -0.35]].map(([r, y]) => new THREE.Vector3(Math.cos(q) * r!, y!, Math.sin(q) * r!))), 6, 0.11, 6), M.basin);
    inner.add(tap, -34, P + 4.1, -27);
  }
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.78, 32), new THREE.MeshStandardMaterial({ color: '#33443f', roughness: 0.12, metalness: 0, name: 'Laver water' }));
  water.rotation.x = -Math.PI / 2; water.userData.noCast = true; inner.add(water, -34, P + 5.15, -27);
  // North of the altar: rings in the floor, eight marble tables, eight low pillars with beams and hooks (Middot 3:5)
  const iron = new THREE.MeshStandardMaterial({ color: '#3d3833', metalness: 0.8, roughness: 0.55, name: 'Iron' });
  const rings: THREE.Matrix4[] = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) rings.push(at(-25 + c * 4.4, P + 0.06, 21.5 + r * 2.8));
  many(root, 'Floor rings', new THREE.TorusGeometry(0.42, 0.075, 6, 18).rotateX(Math.PI / 2), iron, rings, false);
  for (const z of [36, 41]) for (let c = 0; c < 4; c++) {
    const x = -23 + c * 6.5; inner.wall(M.white, x - 1.7, P + 1.35, z - 0.95, x + 1.7, P + 1.75, z + 0.95, 0.06);
    for (const s of [-1, 1]) inner.draw(M.white, x + s * 1.1 - 0.25, P, z - 0.7, x + s * 1.1 + 0.25, P + 1.4, z + 0.7);
  }
  for (const z of [46.5, 51.5]) for (let c = 0; c < 4; c++) {
    const x = -23 + c * 6.5; inner.wall(M.dressed, x - 0.55, P, z - 0.55, x + 0.55, P + 3.9, z + 0.55, 0.06); inner.draw(M.cedar, x - 0.8, P + 3.9, z - 0.8, x + 0.8, P + 4.6, z + 0.8);
    for (const y of [2.6, 3.2, 4.1]) inner.draw(iron, x - 0.07, P + y, z - 1.05, x + 0.07, P + y + 0.12, z - 0.5);
  }

  // ── the front of the house ──
  const front = w.part('Front of the house');
  flight(front, M.step, 'x', -37.2, FRONT, P, H, -20, 20, 12);
  for (const s of [-1, 1]) { front.wall(M.white, FRONT, P, s * 20, -37.6, H - 1.6, s * 22.4); front.draw(M.dressed, FRONT, H - 1.6, s * 19.8, -37.4, H - 1.1, s * 22.6); }
  front.floor(M.white, -67, P, -50, FRONT, H, 50);
  front.solidOnly(-67, P, -50, FRONT, H - 0.7, 50);   // the raised floors are stone all through: nobody walks in under them
  front.draw(M.dressed, FRONT, P, -50.6, FRONT + 0.6, P + 1.2, 50.6);
  const F = FRONT, back = -56;
  for (const s of [-1, 1]) {
    front.wall(M.white, back, H, s * 10, F, HOUSE_TOP, s * 50); front.wall(M.white, -67, H, s * 35, back, HOUSE_TOP, s * 50); front.wall(M.white, -67, H, s * 15, back, HOUSE_TOP, s * 35);
  }
  front.wall(M.white, back, H + 40, -10, F, HOUSE_TOP, 10); front.draw(M.white, -67, H + 44, -15, back, HOUSE_TOP, 15); front.draw(M.cedar, -67, H + 43, -15, back, H + 44, 15);
  for (let x = -65.5; x < back; x += 2.6) front.draw(M.cedarDark, x - 0.4, H + 42, -15, x + 0.4, H + 43, 15);
  // stepped frame of the great doorway, which had no doors (War 5.208), and five beams over it, each longer than the one below (Middot 3:7)
  for (const [a, b, reach] of [[0, 1.4, 1.3], [1.4, 2.7, 0.9], [2.7, 3.9, 0.5]] as const) for (const s of [-1, 1]) front.draw(M.gold, F, H, s * (10 + a), F + reach, H + 40, s * (10 + b));
  for (let i = 0; i < 5; i++) { const half = 11.4 + i, y = H + 40 + i * 2.3; front.draw(M.cedarDark, F, y, -half, F + 1.1 - i * 0.05, y + 1.35, half); front.draw(M.dressed, F, y + 1.35, -half - 0.5, F + 0.6, y + 2.3, half + 0.5); }
  // four half columns, as the coins of a century later show the front of the temple
  const colH = 64, colR = 2.7, tall = [-41, -18.6, 18.6, 41];
  colonnade(w, root, 'front of the house', M.dressed, light, colH, colR, tall.map((z) => [F + 0.5, H, z] as [number, number, number]), { solid: false }); for (const z of tall) w.solid(F, H, z - 3.6, F + 4, H + colH, z + 3.6);
  front.floor(M.white, FRONT - 0.2, P, 22.4, FRONT + 5, H, 50); front.floor(M.white, FRONT - 0.2, P, -50, FRONT + 5, H, -22.4);
  for (const [z0, z1] of [[22.4, 50], [-50, -22.4]] as const) front.solidOnly(FRONT - 0.2, P, z0, FRONT + 5, H - 0.7, z1);
  for (const [y0, y1, reach] of [[64, 65.6, 4.4], [65.6, 67.2, 4.7], [67.2, 68.4, 5.1]] as const) front.draw(M.dressed, F, H + y0, -46, F + reach, H + y1, 46);
  front.draw(M.gold, F, H + 68.4, -45.5, F + 4.6, H + 72, 45.5);
  const boss: THREE.Matrix4[] = []; for (let z = -43.5; z <= 43.6; z += 2.9) boss.push(at(F + 4.75, H + 70.2, z, Math.PI / 2));
  const rosette = new THREE.CylinderGeometry(0.95, 1.05, 0.34, light ? 8 : 16).rotateX(Math.PI / 2); many(root, 'Frieze bosses', rosette, M.gold, boss);
  for (const [y0, y1, reach] of [[72, 73.1, 5.6], [73.1, 74, 6.6], [74, 75, 7.4]] as const) front.draw(M.dressed, F, H + y0, -47, F + reach, H + y1, 47);
  for (let z = -45; z <= 45; z += 2) front.draw(M.dressed, F + 4.6, H + 72.1, z - 0.5, F + 6.1, H + 73.1, z + 0.5);
  // the storey above: flat piers over the columns, panels between
  for (const z of tall) { front.draw(M.dressed, F, H + 75, z - 2.4, F + 1.4, H + 93, z + 2.4); front.draw(M.dressed, F, H + 91, z - 2.9, F + 1.8, H + 93, z + 2.9); }
  for (const [a, b] of [[-37, -22.6], [-14.6, 14.6], [22.6, 37]] as const) { front.draw(M.dressed, F, H + 78, a, F + 0.7, H + 90, b); front.draw(M.gold, F, H + 79, a + 1, F + 0.95, H + 89, b - 1); }
  front.cornice(M.dressed, 'z', -51.5, 51.5, F, 1, HOUSE_TOP - 5, 2.2);
  for (const s of [-1, 1]) front.cornice(M.dressed, 'x', -67, F + 2, s * 50, s as 1 | -1, HOUSE_TOP - 5, 2.2);
  front.cornice(M.dressed, 'z', -51.5, 51.5, -67, -1, HOUSE_TOP - 5, 2.2);
  // Plates of gold on the front (War 5.222): beaten sheets, each lying a little its own way
  const plates: THREE.Matrix4[] = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  const sheet = (z: number, y: number, i: number) => { e.set(0, (rand(i * 3 + 1) - 0.5) * 0.02, (rand(i * 5 + 2) - 0.5) * 0.024); plates.push(new THREE.Matrix4().compose(new THREE.Vector3(F + 0.22, y, z), q.setFromEuler(e), new THREE.Vector3(1, 1, 1))); };
  let i = 0;
  for (const s of [-1, 1]) for (let c = 0; c < 4; c++) for (let r = 0; r < 14; r++) sheet(s * (23.9 + c * 3.95), H + 5 + r * 4.05, i++);
  many(root, 'Plates of gold', new THREE.BoxGeometry(0.36, 3.86, 3.76), M.gold, plates);
  for (const s of [-1, 1]) { const z0 = s > 0 ? 21.6 : -38, z1 = z0 + 16.4; for (const [a, b, c, d] of [[z0 - 0.4, z0 + 0.2, 2.4, 60.4], [z1 - 0.2, z1 + 0.4, 2.4, 60.4]] as const) front.draw(M.dressed, F, H + c, a, F + 0.8, H + d, b); front.draw(M.dressed, F, H + 1.6, z0 - 0.4, F + 0.8, H + 2.6, z1 + 0.4); front.draw(M.dressed, F, H + 60, z0 - 0.4, F + 0.8, H + 61, z1 + 0.4); }

  // ── the body of the house: narrower behind, with three storeys of side rooms (Middot 4:3-7) ──
  const body = w.part('Body of the house');
  body.floor(M.white, -151, P, -35, -67, H, 35);
  body.solidOnly(-151, P, -35, -67, H - 0.7, 35);
  body.draw(M.dressed, -151.6, P, -35.6, -67, P + 1.2, 35.6);
  const flank = H + 60;
  for (const s of [-1, 1]) {
    body.wall(M.white, -151, H, s * 16, -67, flank, s * 35);
    body.cornice(M.dressed, 'x', -151.5, -67, s * 35, s as 1 | -1, flank - 3, 1.7);
    for (let k = 0; k < 3; k++) {
      const y = H + 4 + k * 18; body.draw(M.dressed, -151, y + 13.4, s * 35, -67, y + 14.4, s * 35.7);
      for (let x = -145; x < -70; x += 8.2) { body.draw(M.dark, x - 1.1, y + 3, s * 34.6, x + 1.1, y + 9, s * 35.05); body.draw(M.dressed, x - 1.9, y + 9, s * 35, x + 1.9, y + 10.2, s * 35.6); body.draw(M.dressed, x - 1.9, y + 2, s * 35, x + 1.9, y + 3, s * 35.6); for (const t of [-1, 1]) body.draw(M.dressed, x + t * 1.1, y + 3, s * 35, x + t * 1.9, y + 9, s * 35.4); }
    }
    for (let x = -149; x < -68; x += 10) body.draw(M.white, x - 1.3, H, s * 35, x + 1.3, flank - 3, s * 35.5);
    // the hall rises above them
    body.wall(M.white, -151, H + 40, s * 10, -67, HOUSE_TOP - 4, s * 22); body.wall(M.white, -140, H, s * 10, -73, H + 40, s * 16);
    body.cornice(M.dressed, 'x', -151, -67, s * 22, s as 1 | -1, HOUSE_TOP - 9, 2);
    for (let x = -145; x < -70; x += 8.2) { body.draw(M.dressed, x - 1.6, flank, s * 22, x + 1.6, HOUSE_TOP - 9, s * 22.7); }
    for (let x = -140.9; x < -72; x += 8.2) { body.draw(M.dark, x - 0.9, H + 70, s * 21.6, x + 0.9, H + 80, s * 22.04); body.draw(M.dressed, x - 1.6, H + 80, s * 22, x + 1.6, H + 81.2, s * 22.6); }
  }
  body.wall(M.white, -151, H, -16, -140, flank, 16); body.draw(M.white, -151, flank, -10, -140, HOUSE_TOP - 4, 10); body.cornice(M.dressed, 'z', -35.5, 35.5, -151, -1, flank - 3, 1.7); body.cornice(M.dressed, 'z', -22.5, 22.5, -151, -1, HOUSE_TOP - 9, 2);
  body.draw(M.white, -140, H + 41.5, -10, -67, HOUSE_TOP - 4, 10); body.draw(M.roof, -151, HOUSE_TOP - 4, -23, -67, HOUSE_TOP - 2.6, 23); body.draw(M.roof, -151.4, flank, -36, -67, flank + 0.8, 36);
  // Sharp points of gold along the roof, to keep the birds off (War 5.224)
  const points: THREE.Matrix4[] = [];
  for (let z = -49; z <= 49; z += 3.5) points.push(at(F + 0.6, HOUSE_TOP + 0.3, z)); for (const s of [-1, 1]) for (let x = -149; x < -52; x += 3.5) points.push(at(x, x > -67 ? HOUSE_TOP + 0.3 : HOUSE_TOP - 4, s * (x > -67 ? 50 : 23)));
  many(root, 'Points of gold on the roof', new THREE.ConeGeometry(0.2, 2.6, 6).translate(0, 1.3, 0), M.gold, points);

  // ── the hall: door, vine, holy place ──
  const hall = w.part('The two rooms');
  gateway(hall, { axis: 'x', from: -73, to: -67, at: 0, w: 10, h: 20, y: H, half: 15, top: H + 40, leaf: M.goldIn, stone: M.white, trim: M.goldIn, plate: M.goldIn, faces: [1] });
  buildVine(hall, M, light);
  hall.floor(M.pavingFine, -140, H - 0.3, -10, -56, H + 0.02, 10);
  const lining = (x0: number, x1: number) => {
    for (const s of [-1, 1]) {
      hall.draw(M.cedar, x0, H, s * 9.7, x1, H + 39, s * 10);
      const n = Math.round((x1 - x0) / 4), step = (x1 - x0) / n;
      for (let c = 0; c < n; c++) for (let r = 0; r < 6; r++) hall.draw(M.goldIn, x0 + c * step + 0.18, H + 2.2 + r * 6, s * 9.56, x0 + (c + 1) * step - 0.18, H + 7.9 + r * 6, s * 9.72, 0.05);
      hall.draw(M.goldIn, x0, H, s * 9.4, x1, H + 1.9, s * 9.75, 0.06); hall.cornice(M.goldIn, 'x', x0, x1, s * 9.7, -s as 1 | -1, H + 38, 0.8);
    }
    hall.draw(M.cedar, x0, H + 40, -10, x1, H + 41.5, 10);
    for (let x = x0 + 1; x < x1; x += 3.8) hall.draw(M.goldIn, x - 0.35, H + 39.2, -10, x + 0.35, H + 40, 10); for (const z of [-6, -2, 2, 6]) hall.draw(M.goldIn, x0, H + 39.3, z - 0.3, x1, H + 40, z + 0.3);
  };
  lining(-113, -73);
  hall.draw(M.goldIn, -73.3, H + 23, -10, -73, H + 38, 10);
  // the lampstand on the south, the table on the north, the altar of incense between them before the veil (War 5.216-218)
  const flames = lampstand(hall, M, -94, -5.6, light);
  { const x = -94, z = 5.6;
    hall.draw(M.goldIn, x - 1.35, H + 1.5, z - 0.75, x + 1.35, H + 1.68, z + 0.75, 0.04); hall.draw(M.goldIn, x - 1.28, H + 1.2, z - 0.68, x + 1.28, H + 1.5, z + 0.68, 0.03);
    for (const [a, b] of [[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.55], [1.1, 0.55]] as const) hall.turned(M.goldIn, [[0.17, 0], [0.12, 0.12], [0.09, 0.5], [0.14, 0.7], [0.09, 0.85], [0.11, 1.2]], x + a, H + 0.02, z + b, 12);
    hall.draw(M.goldIn, x - 1.1, H + 0.42, z - 0.05, x + 1.1, H + 0.52, z + 0.05); w.solid(x - 1.5, H, z - 0.9, x + 1.5, H + 2.4, z + 0.9);
    const loaf = new THREE.MeshStandardMaterial({ color: '#b98a52', roughness: 0.9, name: 'Loaves' });
    for (const s of [-0.62, 0.62]) for (let k = 0; k < 6; k++) hall.draw(loaf, x + s - 0.45, H + 1.7 + k * 0.17, z - 0.55, x + s + 0.45, H + 1.84 + k * 0.17, z + 0.55, 0.06);
  }
  const incense = new THREE.Vector3(-106, H + 2.2, 0);
  hall.draw(M.goldIn, -106.6, H, -0.6, -105.4, H + 2, 0.6, 0.05); hall.draw(M.goldIn, -106.8, H, -0.8, -105.2, H + 0.25, 0.8, 0.05); hall.draw(M.goldIn, -106.78, H + 1.85, -0.78, -105.22, H + 2.1, 0.78, 0.05);
  for (const x of [-106.6, -105.4]) for (const z of [-0.6, 0.6]) hall.draw(M.goldIn, x - 0.14, H + 2.1, z - 0.14, x + 0.14, H + 2.42, z + 0.14, 0.04); w.solid(-106.9, H, -0.9, -105.1, H + 2.4, 0.9);
  // The veil. Middot 4:7 and Yoma 5:1 speak of two curtains a cubit apart; one cloth is drawn, whole and closed.
  const veil = hanging(19.2, 39, VEIL, 0); veil.rotation.y = Math.PI / 2; veil.position.set(-113.4, H, 0); veil.traverse((o) => { o.userData.dynamic = true; }); root.add(veil);
  w.solid(-113.9, H, -10, -112.9, H + 39, 10);
  // ── the most holy place: "in this there was nothing at all" (War 5.219). A low bare stone in the floor is the Mishnah's (Yoma 5:2) ──
  hall.wall(M.white, -140, H, -10, -134, H + 40, 10); hall.draw(M.pavingFine, -134, H, 9.6, -114.2, H + 40, 10); hall.draw(M.pavingFine, -134, H, -10, -114.2, H + 40, -9.6);
  hall.draw(M.pavingFine, -134, H, -10, -133.6, H + 40, 10); hall.draw(M.cedar, -134, H + 40, -10, -113, H + 41.5, 10);
  hall.draw(M.dressed, -133.7, H, -9.7, -133.3, H + 1.6, 9.7); for (const s of [-1, 1]) hall.draw(M.dressed, -134, H, s * 9.3, -114.2, H + 1.6, s * 9.7);
  const stone = new THREE.CylinderGeometry(2.7, 3.1, 0.2, 40, 1), sp = stone.attributes.position!;
  for (let k = 0; k < sp.count; k++) { const an = Math.atan2(sp.getZ(k), sp.getX(k)), j = 1 + 0.12 * Math.sin(an * 3 + 0.6) + 0.06 * Math.cos(an * 5) + 0.03 * Math.sin(an * 11); sp.setX(k, sp.getX(k) * j * 1.15); sp.setZ(k, sp.getZ(k) * j * 0.92); }
  stone.computeVertexNormals(); hall.add(new THREE.Mesh(stone, M.rock), -124, H + 0.1, 0);

  return { chests, lampstands, steps, veil, veilX: -113.4, flames, altarFire: new THREE.Vector3(-13, A + 3.1, 0), incense, hallWindows: 0 };
}

/** The golden vine over the inner door, with clusters as tall as a man (War 5.210; Middot 3:8). */
function buildVine(p: Part, M: HerodMaterials, light: boolean): void {
  const x = -66.4, stems: THREE.Vector3[][] = [];
  for (const s of [-1, 1]) {
    stems.push([[7.4, 0], [7.9, 6], [7.1, 12], [7.8, 18], [6.4, 23.5], [3.2, 26], [0.2, 27]].map(([z, y], i) => new THREE.Vector3((i % 2) * 0.4, y!, s * z!)));
    stems.push([[6.4, 23.5], [8.6, 26.4], [11.4, 27.2], [13, 30]].map(([z, y]) => new THREE.Vector3(0.2, y!, s * z!)));
    stems.push([[3.2, 26], [4.6, 29.6], [8.2, 31.4], [10.4, 34]].map(([z, y]) => new THREE.Vector3(0.1, y!, s * z!)));
  }
  const berries: THREE.Matrix4[] = [], leaves: THREE.Matrix4[] = [];
  stems.forEach((pts, k) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    p.add(new THREE.Mesh(new THREE.TubeGeometry(curve, light ? 20 : 48, k % 3 ? 0.17 : 0.3, 7), M.goldIn), x, H, 0);
    const n = k % 3 ? 5 : 9;
    for (let i = 1; i <= n; i++) {
      const c = curve.getPoint(i / n), y = k % 3 === 0 && i < 5 ? 0.6 : 1;
      if (i % 2 === 0 && c.y > 17) for (let b = 0; b < 26; b++) { const h = b / 26, r = 0.62 * (1 - h * 0.85); berries.push(new THREE.Matrix4().makeTranslation(x + 0.35 + Math.cos(b * 2.4) * r * 0.55, H + c.y - 0.5 - h * 2.8, c.z + Math.sin(b * 2.4) * r)); }
      for (const t of [-1, 1]) leaves.push(new THREE.Matrix4().compose(new THREE.Vector3(x + 0.4, H + c.y + 0.2, c.z + t * 0.75), new THREE.Quaternion().setFromEuler(new THREE.Euler(t * 0.7 + rand(k * 11 + i), Math.PI / 2 + (rand(k + i * 7) - 0.5) * 0.7, 0)), new THREE.Vector3(y, y, y)));
    }
  });
  many(p.group, 'Grapes of gold', new THREE.IcosahedronGeometry(0.21, light ? 0 : 1), M.goldIn, berries, false);
  const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = 0.72 * (1 + 0.24 * Math.cos(a * 5)) * (1 - 0.18 * Math.cos(a)); if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(0, r); }
  many(p.group, 'Leaves of gold', new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 4 }), M.goldIn, leaves, false);
}

/** A lampstand of seven lamps, on three feet. Returns where its flames stand. */
function lampstand(p: Part, M: HerodMaterials, x: number, z: number, light: boolean): THREE.Vector3[] {
  const seg = light ? 10 : 18, flames: THREE.Vector3[] = [], high = 3.5;
  p.turned(M.goldIn, [[0.75, 0], [0.78, 0.1], [0.6, 0.18], [0.4, 0.3], [0.16, 0.5], [0.13, 1], [0.24, 1.1], [0.24, 1.2], [0.12, 1.3], [0.11, 1.75], [0.22, 1.85], [0.11, 1.95], [0.1, 2.35], [0.2, 2.45], [0.1, 2.55], [0.09, high]], x, H + 0.02, z, seg);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; p.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), M.goldIn), x + Math.cos(a) * 0.72, H + 0.12, z + Math.sin(a) * 0.72); }
  const cups = [0]; for (const [r, y] of [[1.68, 1.25], [1.12, 1.9], [0.56, 2.5]] as const) {
    const pts = Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i / 16) * Math.PI; return new THREE.Vector3(Math.cos(a) * r, high - 0.15 + Math.sin(a) * (high - 0.15 - y), 0); });
    p.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), light ? 20 : 40, 0.085, 8), M.goldIn), x, H, z);
    for (const i of [2, 5, 11, 14]) p.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), M.goldIn), x + pts[i]!.x, H + pts[i]!.y, z);
    cups.push(-r, r);
  }
  for (const c of cups) { p.turned(M.goldIn, [[0.08, -0.18], [0.12, 0], [0.24, 0.12], [0.27, 0.22], [0.2, 0.2], [0, 0.12]], x + c, H + high, z, seg); flames.push(new THREE.Vector3(x + c, H + high + 0.2, z)); }
  p.draw(M.dressed, x - 0.8, H, z + 1.6, x + 0.8, H + 0.35, z + 2.9, 0.04); p.draw(M.dressed, x - 0.8, H + 0.35, z + 1.6, x + 0.8, H + 0.7, z + 2.45, 0.04);
  // solid
  p.solidOnly(x - 1.9, H, z - 0.8, x + 1.9, H + 4, z + 0.8);
  return flames;
}
