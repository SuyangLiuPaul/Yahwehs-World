// The house (Ezekiel 40:48-41:26): ten steps, the porch with a column at each side pillar, the outer sanctuary with the table that is before Yahweh, the inner
// room, and the side rooms in three storeys round them on their raised base. Panelled with wood, carved with cherubim and palm trees by turns.
// Nothing stands in the inner room: the chapters name nothing in it. Cubits, plan axes.
import * as THREE from 'three';
import { at, columnGeometry, many, type Works } from './herod-kit.ts';
import { flight } from './herod-mount.ts';
import { HOUSE as X, LEVEL } from './ezekiel-plan.ts';
import type { Decor } from './ezekiel-gates.ts';
import type { EzekielMaterials } from './ezekiel-surfaces.ts';

const H = LEVEL.house, I = LEVEL.inner;
/** Height of the rooms: Solomon's thirty cubits (1 Kings 6:2) are taken for it, since these chapters give none. */
export const ROOM = 30;
export interface House { steps: number; sideRooms: number; carvings: { palms: THREE.Matrix4[]; cherubim: THREE.Matrix4[]; doorPalms: THREE.Matrix4[]; doorCherubim: THREE.Matrix4[] } }

export function buildHouse(w: Works, root: THREE.Group, M: EzekielMaterials, light: boolean, d: Decor): House {
  const p = w.part('The house'), top = H + ROOM;
  // the raised base, one reed high (41:8), with the open ground of five cubits round it (41:11)
  w.stand(X.end - 5, I, -30, X.front, H, 30);
  p.wall(M.house, X.end - 5, -4, -30, X.front, H - 0.7, 30); p.draw(M.fine, X.end - 5.3, H - 0.7, -30.3, X.front + 0.3, H, 30.3);
  p.draw(M.dressed, X.end - 5.25, I, -30.25, X.front + 0.25, I + 0.8, 30.25, 0.06);
  // ten steps (40:49)
  const steps = 10, foot = X.front + 10.5;
  flight(p, M.step, 'x', foot, X.front, I, H, -8.4, 8.4, steps, I);
  for (const s of [-1, 1]) {
    p.wall(M.house, X.front, I, s * 8.4, foot + 0.6, I + 1.6, s * 13.2); p.wall(M.house, X.front, I, s * 8.4, foot - 3.4, H, s * 13.2);
    p.draw(M.dressed, X.front, H - 0.05, s * 8.2, foot - 3.2, H + 0.35, s * 13.4); p.draw(M.dressed, X.front, I + 1.55, s * 8.2, foot + 0.8, I + 1.9, s * 13.4);
  }
  // a column by each side pillar
  const shaft = new THREE.InstancedMesh(columnGeometry(17.4, 1.45, light, 'plain'), M.dressed, 2); shaft.name = 'Columns by the side pillars';
  [-1, 1].forEach((s, i) => { shaft.setMatrixAt(i, new THREE.Matrix4().makeTranslation(X.front + 3.6, H + 0.35, s * 10.8)); w.solid(X.front + 1.9, I, s * 9, X.front + 5.3, H + 17, s * 12.6); }); shaft.computeBoundingSphere(); root.add(shaft);

  // ── the porch: side pillars of five, an entrance of fourteen with three beside it on each hand, twenty by twelve within ──
  const porchTop = top + 5;
  for (const s of [-1, 1]) {
    p.wall(M.house, X.porch, H, s * 7, X.front, porchTop, s * 15);
    p.wall(M.house, X.wall, H, s * 10, X.porch, porchTop, s * 15);
    p.draw(M.dressed, X.porch - 0.1, H, s * 6.86, X.front + 0.14, H + 1.1, s * 15.2); p.draw(M.dressed, X.front, porchTop, s * 7, X.front + 0.9, porchTop + 0.7, s * 15.9);
    for (const x of [-58.4, -63.6]) { d.windows.push(at(x, H + 13, s * 10, s > 0 ? Math.PI : 0, 1.15)); d.windows.push(at(x, H + 13, s * 15, s > 0 ? 0 : Math.PI, 1.15)); }
    d.palms.push(at(X.front, H + 2.2, s * 11, Math.PI / 2, 13)); d.palms.push(at(-61, H + 1.4, s * 10, s > 0 ? Math.PI : 0, 10));      // palm trees on the side walls (41:26)
  }
  p.draw(M.house, X.porch, H + 19, -7, X.front, porchTop, 7); p.solidOnly(X.porch, H + 19, -7, X.front, porchTop, 7);
  p.draw(M.dressed, X.front, H + 19, -8, X.front + 0.5, H + 20.4, 8);
  for (const s of [-1, 1]) p.draw(M.dressed, X.front, H + 1.1, s * 7, X.front + 0.5, H + 19, s * 8);
  p.draw(M.roof, X.wall, H + 27.5, -10, X.porch, H + 28.2, 10); for (let k = 0; k < 4; k++) p.draw(M.cedar, -57 - k * 2.9, H + 26.2, -10, -56.2 - k * 2.9, H + 27.5, 10);
  p.draw(M.dressed, X.wall - 0.6, porchTop, -15.8, X.front + 0.9, porchTop + 0.8, 15.8); p.draw(M.roof, X.wall, porchTop + 0.8, -14.6, X.front - 0.2, porchTop + 0.86, 14.6);
  for (const [a, b, c, e] of [[X.wall - 0.6, -15.8, X.front + 0.9, -14.6], [X.wall - 0.6, 14.6, X.front + 0.9, 15.8], [X.front - 0.3, -15.8, X.front + 0.9, 15.8]] as const) p.draw(M.house, a, porchTop + 0.8, b, c, porchTop + 2.4, e);
  // the canopy of wood on the front (41:25)
  p.draw(M.cedar, X.front, H + 21.2, -9.6, X.front + 6.2, H + 21.8, 9.6); for (let k = 0; k < 9; k++) p.draw(M.cedarDark, X.front, H + 20.5, -8.9 + k * 2.2, X.front + 6.4, H + 21.2, -8.5 + k * 2.2);
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.5, 0.5), M.cedarDark); b.rotation.z = 0.86; p.add(b, X.front + 2.2, H + 18.3 + 0.2, s * (8.7 - k * 0.1)); }

  // ── the walls of the two rooms, six cubits thick (41:5), and the wall between them of two (41:3) ──
  const core = top + 3;
  for (const s of [-1, 1]) {
    p.wall(M.house, X.rooms, H, s * 10, X.wall, core, s * 16);
    p.wall(M.house, X.nave, H, s * 5, X.wall, core, s * 10);                       // beside the entrance of ten cubits (41:2)
    p.wall(M.panel, X.inner, H, s * 3, X.screen, top, s * 10);                     // beside the entrance of six (41:3)
  }
  p.wall(M.house, X.rooms, H, -10, X.back, core, 10);
  p.draw(M.house, X.nave, H + 16, -5, X.wall, core, 5); p.draw(M.panel, X.inner, H + 14, -3, X.screen, top, 3);
  p.draw(M.roof, X.back, top, -10, X.nave, top + 1, 10);
  for (const [a, b, c, e] of [[X.rooms - 0.5, -16.5, X.wall, -15.2], [X.rooms - 0.5, 15.2, X.wall, 16.5], [X.rooms - 0.5, -16.5, X.rooms + 0.8, 16.5]] as const) { p.draw(M.dressed, a, core, b, c, core + 0.6, e); p.draw(M.house, a + 0.2, core + 0.6, b + 0.1, c, core + 2, e - 0.1); }
  p.draw(M.roof, X.rooms, core - 0.05, -15.4, X.wall, core, 15.4);

  // ── inside: panelled from the ground to the windows (41:16) ──
  const inside = w.part('Inside the house');
  inside.draw(M.floorWood, X.back, H, -10, X.nave, H + 0.05, 10); inside.draw(M.fine, X.nave, H, -5, X.front, H + 0.04, 5); inside.draw(M.fine, X.wall, H, -10, X.porch, H + 0.03, 10);
  const lined = (x0: number, x1: number) => {
    for (const s of [-1, 1]) {
      inside.draw(M.panel, x0, H, s * 9.84, x1, top - 0.8, s * 10);
      for (const [y, tall, deep] of [[0, 1.1, 0.34], [10.3, 0.55, 0.3], [20.2, 0.8, 0.42], [28.4, 0.8, 0.5]] as const) inside.draw(M.carved, x0, H + y, s * (9.84 - deep), x1, H + y + tall, s * 9.9);
    }
    inside.draw(M.cedar, x0, top - 0.8, -10, x1, top, 10); for (let x = x0 + 1.4; x < x1; x += 3.4) inside.draw(M.cedarDark, x - 0.35, top - 1.9, -9.8, x + 0.35, top - 0.8, 9.8);
  };
  lined(X.screen, X.nave); lined(X.back, X.inner);
  for (const [x, f] of [[X.back, 1], [X.inner, -1], [X.screen, 1], [X.nave, -1]] as const) {
    const half = x === X.back ? 0 : x === X.nave ? 5 : 3, over = x === X.nave ? 16 : 14;
    for (const s of [-1, 1]) inside.draw(M.panel, x, H, s * half, x + f * 0.16, top - 0.8, s * 10);
    if (half) inside.draw(M.panel, x, H + over, -half, x + f * 0.16, top - 0.8, half);
    for (const [y, tall, deep] of [[0, 1.1, 0.34], [10.3, 0.55, 0.3], [20.2, 0.8, 0.42], [28.4, 0.8, 0.5]] as const) if (y > over || !half) inside.draw(M.carved, x, H + y, -9.8, x + f * (0.16 + deep), H + y + tall, 9.8); else for (const s of [-1, 1]) inside.draw(M.carved, x, H + y, s * (half + 0.9), x + f * (0.16 + deep), H + y + tall, s * 9.8);
    // four-sided doorframes (41:21)
    if (half) { for (const s of [-1, 1]) inside.draw(M.carved, x - f * 0.05, H, s * (half - 0.02), x + f * 0.6, H + over, s * (half + 0.95)); inside.draw(M.carved, x - f * 0.05, H + over - 0.02, -half - 0.95, x + f * 0.6, H + over + 0.95, half + 0.95); }
  }
  // the reveals of the two doorways
  for (const [a, b, half, over] of [[X.nave, X.wall, 5, 16], [X.inner, X.screen, 3, 14]] as const) { for (const s of [-1, 1]) inside.draw(M.panel, a, H, s * (half - 0.05), b, H + over, s * half); inside.draw(M.panel, a, H + over - 0.05, -half, b, H + over, half); }

  // carvings: a palm tree and a cherub by turns, the whole way round, from the floor to above the door (41:17-20)
  const carvings = { palms: [] as THREE.Matrix4[], cherubim: [] as THREE.Matrix4[], doorPalms: [] as THREE.Matrix4[], doorCherubim: [] as THREE.Matrix4[] };
  const row = (n: number, place: (k: number) => [number, number, number]) => { for (let k = 0; k < n; k++) for (const [y, s] of [[1.35, 8.6], [11.1, 8.7]] as const) { const [x, z, yaw] = place(k); (k % 2 ? carvings.cherubim : carvings.palms).push(at(x, H + y, z, yaw, s)); } };
  for (const s of [-1, 1]) {
    const yaw = s > 0 ? Math.PI : 0;
    row(11, (k) => [X.nave - 1.9 - k * 3.62, s * 9.84, yaw]); row(5, (k) => [X.inner - 2 - k * 4, s * 9.84, yaw]);
  }
  row(5, (k) => [X.back + 0.16, -8 + k * 4, Math.PI / 2]);
  for (const s of [-1, 1]) for (const [x, yaw, z] of [[X.screen + 0.16, Math.PI / 2, 6.7], [X.inner - 0.16, -Math.PI / 2, 6.7], [X.nave - 0.16, -Math.PI / 2, 7.9]] as const) {
    carvings.palms.push(at(x, H + 1.35, s * z, yaw, 8.6)); carvings.cherubim.push(at(x, H + 11.1, s * z, yaw, 8.7));
  }
  // windows high on the walls; their light falls in from above the side rooms
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const x = -78 - k * 4.6; d.windows.push(at(x, H + 24.6, s * 9.8, s > 0 ? Math.PI : 0, 0.78)); d.windows.push(at(x, H + 25.4, s * 16, s > 0 ? 0 : Math.PI, 0.95)); }

  // double doors, two swinging panels to each (41:23-25), folded back
  const doors = (x: number, f: number, half: number, tall: number) => {
    for (const s of [-1, 1]) {
      const v = s * (half - 0.05), leafW = half / 2 - 0.12;
      for (const [a, b, off] of [[0.15, leafW, 0], [leafW + 0.12, leafW * 2 + 0.1, 0.02]] as const) {
        const x0 = x + f * a, x1 = x + f * b, z0 = v - s * (0.14 + off), z1 = v - s * (0.46 + off);
        inside.wall(M.cedar, x0, H + 0.1, z0, x1, H + tall, z1);
        for (const y of [0.4, tall / 2 - 0.2, tall - 0.8]) inside.draw(M.carved, x0, H + y, z1, x1, H + y + 0.45, z1 - s * 0.1);
        const mid = (x0 + x1) / 2; carvings.doorPalms.push(at(mid, H + 1.3, z1, s > 0 ? Math.PI : 0, tall / 2 - 2.2)); carvings.doorCherubim.push(at(mid, H + tall / 2 + 0.6, z1, s > 0 ? Math.PI : 0, tall / 2 - 2.2));
      }
    }
  };
  doors(X.wall, -1, 5, 15.6); doors(X.screen + 0.3, 1, 3, 13.6);

  // the altar of wood, three cubits high and two square: "the table that is before Yahweh" (41:22)
  const tx = X.screen + 5.5; w.solid(tx - 1.1, H, -1.1, tx + 1.1, H + 3, 1.1);
  inside.draw(M.carved, tx - 1, H + 0.05, -1, tx + 1, H + 0.4, 1, 0.05); inside.draw(M.panel, tx - 0.84, H + 0.4, -0.84, tx + 0.84, H + 2.7, 0.84); inside.draw(M.carved, tx - 1, H + 2.68, -1, tx + 1, H + 3, 1, 0.05);
  for (const a of [-1, 1]) for (const b of [-1, 1]) inside.draw(M.carved, tx + a * 0.98, H + 0.3, b * 0.98, tx + a * 0.7, H + 2.7, b * 0.7, 0.03);

  // ── the side rooms: three storeys of thirty (41:5-11), wider as they go up, in the ledges of the house wall ──
  const side = w.part('The side rooms'), storey = 6.2, roofY = H + storey * 3;
  let sideRooms = 0;
  for (const s of [-1, 1]) {
    side.wall(M.house, X.end, H, s * 16, X.wall, roofY, s * 25);
    side.draw(M.dressed, X.end - 0.4, roofY, s * 15.9, X.wall + 0.4, roofY + 0.6, s * 25.4); side.draw(M.house, X.end - 0.2, roofY + 0.6, s * 24, X.wall + 0.2, roofY + 1.9, s * 25.2); side.draw(M.roof, X.end, roofY + 0.6, s * 16, X.wall, roofY + 0.65, s * 24);
    side.draw(M.house, X.wall - 0.6, roofY + 0.6, s * 16, X.wall + 0.2, roofY + 1.9, s * 25.2);
    for (let f = 1; f < 3; f++) side.draw(M.dressed, X.end - 0.2, H + f * storey - 0.25, s * 25, X.wall + 0.2, H + f * storey + 0.25, s * 25.3);
    side.draw(M.dressed, X.end - 0.2, H, s * 25, X.wall + 0.2, H + 1, s * 25.3);
    for (let k = 0; k < 12; k++) for (let f = 0; f < 3; f++) { const x = X.wall - 3.6 - k * 6.55; if (!(f === 0 && k === 5)) d.windows.push(at(x, H + 3.5 + f * storey, s * 25, s > 0 ? 0 : Math.PI, 0.62)); }
    // one entrance on the north and another on the south (41:11)
    const dx = X.wall - 3.6 - 5 * 6.55; side.draw(M.cedarDark, dx - 1.3, H, s * 25, dx + 1.3, H + 5, s * 25.36); for (const q of [-1, 1]) side.draw(M.dressed, dx + q * 1.3, H, s * 25, dx + q * 2, H + 5, s * 25.6); side.draw(M.dressed, dx - 2, H + 5, s * 25, dx + 2, H + 5.7, s * 25.6); side.draw(M.cedar, dx - 1.2, H + 0.05, s * 25.36, dx + 1.2, H + 4.9, s * 25.44);
  }
  side.wall(M.house, X.end, H, -16, X.rooms, roofY, 16); side.draw(M.dressed, X.end - 0.4, roofY, -25.4, X.end + 1.2, roofY + 0.6, 25.4); side.draw(M.house, X.end - 0.2, roofY + 0.6, -25.2, X.end + 1, roofY + 1.9, 25.2); side.draw(M.roof, X.end, roofY + 0.6, -16, X.rooms, roofY + 0.65, 16);
  for (let f = 1; f < 3; f++) side.draw(M.dressed, X.end - 0.3, H + f * storey - 0.25, -25.2, X.end, H + f * storey + 0.25, 25.2); side.draw(M.dressed, X.end - 0.3, H, -25.2, X.end, H + 1, 25.2);
  for (let k = 0; k < 6; k++) for (let f = 0; f < 3; f++) d.windows.push(at(X.end, H + 3.5 + f * storey, -20 + k * 8, -Math.PI / 2, 0.62));
  sideRooms = 90;      // 41:6: three levels of thirty; only their windows are drawn
  many(root, 'Posts of the canopy', new THREE.BoxGeometry(0.6, 0.6, 0.6), M.cedarDark, [at(X.front + 6, H + 20.9, 9.2), at(X.front + 6, H + 20.9, -9.2)]);
  return { steps, sideRooms, carvings };
}
