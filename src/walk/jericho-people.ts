// Who is at Jericho. Written: the armed men, then seven priests with seven rams' horns, then the ark carried by priests, then the rear
// guard (Josh 6:6–9, 13); the people silent (6:10); the two young men bringing out Rahab and all her household (6:22–23). How many
// marched is a great many: this column stands for them. No one is on the wall, no one is hurt, no figure is named but Rahab.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { libraryMaterial } from './library/materials.ts';
import { Cast, POLE, type Place } from './jericho-cast.ts';
import { rnd } from './jericho-kit.ts';
import { floorAt, GILGAL, ground, marchOf, marchPoint, MARCH_ROUND, plain, RAHAB_S, ringAt, STONES, type WallState } from './jericho-plan.ts';

/** Ex 25:10 at 0.445 m to the cubit: two and a half by one and a half by one and a half. */
const C = 0.445, ARK = { l: 2.5 * C, w: 1.5 * C, h: 1.5 * C };
export const PACE = 0.85;                                                  // metres a second: a walk with a load
/** Where each part of the column goes, metres behind the ark (+ ahead). */
const HEADWAY = { guard: 17, priests: 6.2, rear: -8.5 };
export type Scene = 'march' | 'after';

/** The ark, covered (Num 4:5–6): the veil, then fine leather, and over all a cloth of solid blue; its poles through the rings at its feet (Ex 25:12–15).
 *  Nothing of it shows but the shape under the cloth and the poles. */
const POLE_OUT = 0.15;
function coveredArk(): THREE.Group {
  const g = new THREE.Group(); g.name = 'The ark, covered with a blue cloth (Num 4:5–6)';
  const U = 64, V = 14, p: number[] = [], uv: number[] = [], ix: number[] = [], L = ARK.l / 2 + 0.045, W = ARK.w / 2 + 0.045, H = ARK.h + 0.10;
  // round the ark (u) from the middle of the top over the edge and down to the hem (v)
  const plan = (a: number, k: number) => { const cx = Math.cos(a), sz = Math.sin(a), n = 7, r = 1 / (Math.abs(cx) ** n + Math.abs(sz) ** n) ** (1 / n); return [cx * r * L * k, sz * r * W * k] as const; };
  const top = (x: number, z: number) => H + 0.10 * Math.exp(-(((Math.abs(x) - 0.26) / 0.26) ** 2) - (z / 0.26) ** 2) + 0.07 * Math.exp(-((x / 0.3) ** 2) - (z / 0.28) ** 2) - 0.02 * Math.sin(x * 9 + z * 5);
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const a = i / U * Math.PI * 2, t = j / V, over = Math.min(1, t / 0.45), down = Math.max(0, (t - 0.45) / 0.55);
    const [x0, z0] = plan(a, over), fold = down > 0 ? 1 + down * (0.045 + 0.075 * (0.5 + 0.5 * Math.sin(a * 13 + 0.7 * Math.sin(a * 5))) + 0.06 * Math.max(0, Math.sin(a * 4 + Math.PI / 2) * -1)) : 1;
    const y = down > 0 ? H - 0.02 - down * (H + 0.02 + 0.03 * Math.sin(a * 13)) : top(x0, z0) - 0.03 * over ** 8;
    p.push(x0 * fold, y, z0 * fold); uv.push(a * 0.8, t * 1.4);
    if (i < U && j < V) { const b = j * (U + 1) + i; ix.push(b, b + 1, b + U + 1, b + 1, b + U + 2, b + U + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
  const blue = libraryMaterial('linen-cloth', { tile: 0.35, albedo: '#22386a', roughness: [0.86, 0.96], side: THREE.DoubleSide, name: 'Cloth of solid blue' });
  const cloth = new THREE.Mesh(geo, blue); cloth.name = 'Cloth of solid blue (Num 4:6)'; g.add(cloth);
  const wood = new THREE.MeshStandardMaterial({ name: 'Poles overlaid with gold', color: '#a8803a', roughness: 0.42, metalness: 0.8 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 4.3, 14), wood); m.rotation.z = Math.PI / 2; m.position.set(0, 0.055, s * (ARK.w / 2 + POLE_OUT)); m.name = 'Pole of the ark (Ex 25:13–15)'; g.add(m); }
  g.traverse((o) => { o.castShadow = o.receiveShadow = true; o.userData.dynamic = o.userData.noLightmap = o.userData.bakeIgnore = true; });
  return g;
}

export interface JerichoPeopleOptions { phone: boolean; state: () => WallState; /** seconds of the walk's clock */ keepClear: (x: number, z: number, room: number) => boolean }
export function addJerichoPeople(stage: Stage, o: JerichoPeopleOptions) {
  const { phone } = o, column = new Cast(phone), folk = new Cast(phone), ark = coveredArk();
  // where the ark is on the marching line; the column goes north to south past the gate, so its faces have the morning sun
  let from = marchOf(RAHAB_S) - 90, since = 0, clock = 0, halted = false;
  const arkAt = () => from + (halted ? 0 : (clock - since) * PACE);
  const marcher = (ahead: number, side: number, seed: number): ((t: number) => Place) => {
    const gait = 0.10 * Math.sin(seed * 5.1), sway = seed * 1.7;
    return () => { const m = arkAt() + ahead + gait, q = marchPoint(m, side + 0.08 * Math.sin(m * 0.21 + sway)); return { x: q.x, z: q.z, y: ground(q.x, q.z), yaw: Math.atan2(q.tx, q.tz), gone: m + 5000 }; };
  };
  const march = () => o.state() === 'standing';
  const size = (k: number) => 0.95 + 0.11 * rnd(k, 7);
  const ranks = (n: number, start: number, step: number, wide: number, base: number) => {
    for (let r = 0; r < n; r++) for (let c = 0; c < wide; c++) {
      const k = base + r * 10 + c; if (rnd(k, 1) < 0.07) continue;
      const side = (c - (wide - 1) / 2) * 1.08 + 0.34 * (rnd(k, 2) - 0.5), ahead = start + r * step + 0.55 * (rnd(k, 3) - 0.5), kit = rnd(k, 4);
      column.add2({ kind: 'man', clip: 'walk', seed: k, scale: size(k), place: marcher(ahead, side, k), hold: kit < 0.42 ? ['spear', 'shield'] : kit < 0.78 ? ['spear'] : kit < 0.9 ? ['shield'] : [], show: march });
    }
  };
  ranks(phone ? 7 : 11, HEADWAY.guard, 1.75, 4, 1000);                       // the armed men went before the priests (6:9)
  for (let i = 0; i < 7; i++) column.add2({ kind: 'priest', clip: 'walk', seed: 2000 + i, scale: size(2000 + i), reach: 'horn', arm: -1, hold: ['horn'], place: marcher(HEADWAY.priests + i * 1.32, i % 2 ? 0.62 : -0.62, 2000 + i), show: march });
  const shoulder = ARK.w / 2 + POLE_OUT + 0.205;
  for (const [a, s] of [[1.42, 1], [1.42, -1], [-1.42, 1], [-1.42, -1]] as const) { const m = marcher(a, s * shoulder, 0); column.add2({ kind: 'priest', clip: 'walk', seed: a > 0 ? 3000 : 3001, scale: 1.0, reach: 'pole', arm: s > 0 ? 1 : -1, place: m, show: march }); }
  ranks(phone ? 5 : 9, HEADWAY.rear - (phone ? 4 : 8) * 1.75, 1.75, 4, 4000); // and the rear guard after the ark

  // ── after the wall is down: the ark at rest on its bearers' shoulders, and Rahab's household brought out ──────────────
  const after = () => o.state() === 'fallen', restM = marchOf(RAHAB_S) - 27;
  const stand = (cast: Cast, kind: 'man' | 'woman' | 'priest', x: number, z: number, look: readonly [number, number], seed: number, show: (() => boolean) | undefined, more: Partial<Parameters<Cast['add2']>[0]> = {}) => {
    const yaw = Math.atan2(look[0] - x, look[1] - z) + 0.5 * (rnd(seed, 11) - 0.5);
    cast.add2({ kind, clip: rnd(seed, 12) < 0.5 ? 'idle' : 'look', seed, scale: size(seed), place: () => ({ x, z, y: show === after ? floorAt(x, z, 'fallen') : floorAt(x, z, 'standing'), yaw }), show, ...more });
  };
  for (const [a, s] of [[1.42, 1], [1.42, -1], [-1.42, 1], [-1.42, -1]] as const) { const q = marchPoint(restM + a, s * shoulder); column.add2({ kind: 'priest', clip: 'idle', seed: 3100 + a, scale: 1, reach: 'pole', arm: s > 0 ? 1 : -1, show: after, place: () => ({ x: q.x, z: q.z, y: ground(q.x, q.z), yaw: Math.atan2(q.tx, q.tz) }) }); }
  for (let i = 0; i < 7; i++) { const q = marchPoint(restM + 5 + i * 1.25, 1.2 + 0.8 * rnd(i, 13)), c = ringAt(RAHAB_S, 0); stand(column, 'priest', q.x, q.z, [c.x, c.z], 3200 + i, after); }
  const door = ringAt(RAHAB_S - 13, 6), out = ringAt(RAHAB_S - 6, 19), family: [('man' | 'woman'), number, number, number, number][] = [
    ['woman', -0.2, 0, 1, 1.0], ['man', 1.7, 0.8, 1, 1.0], ['woman', 2.25, -0.5, 1, 0.97], ['man', -1.4, 1.7, 1, 1.0], ['man', 0.5, 2.2, 1, 0.98], ['woman', -0.8, 3.2, 1, 1.0], ['man', 1.3, 3.7, 1, 0.66], ['woman', 3.2, 1.6, 1, 0.70], ['woman', -2.8, 2.8, 1, 0.62]];
  // side by side as they are seen from where the tour stops, each to be told from the next
  // they walk out from the foot of her house, slowly, the two young men with them; the way is short and they stop at its end
  const dx = out.x - door.x, dz = out.z - door.z, dl = Math.hypot(dx, dz), fx = dx / dl, fz = dz / dl; let came = 0;
  const path = (side: number, back: number, seed: number) => (): Place => {
    const go = Math.max(0, Math.min(dl + 3, came * 0.55 + 7.5)) - back, x = door.x + fx * go - fz * side, z = door.z + fz * go + fx * side; void seed;
    return { x, z, y: floorAt(x, z, 'fallen'), yaw: Math.atan2(fx, fz), gone: go };
  };
  const walkOut = (kind: 'man' | 'woman', side: number, back: number, seed: number, scale: number, more: Partial<Parameters<Cast['add2']>[0]> = {}) => {
    const moving = () => after() && came * 0.55 + 7.5 < dl + 3, p = path(side, back, seed);
    folk.add2({ kind, clip: 'walk', seed, scale, place: p, show: moving, ...more }); folk.add2({ kind, clip: seed % 2 ? 'look' : 'idle', seed, scale, place: p, show: () => after() && !moving(), ...more });
  };
  family.forEach(([kind, side, back, , k], i) => walkOut(kind, side, back + 1.4, 5000 + i, k));
  walkOut('man', -2.0, -0.4, 5101, 1.02, { hold: ['spear'] }); walkOut('man', 3.7, 0.2, 5103, 1.0, { hold: ['spear'] });

  // ── Gilgal: people about the stones and the tents, in knots of two to five ─────────────────────────────────────────────
  const S: [number, number] = [STONES.x, STONES.z], always = undefined;
  // a father and his children at the stones: "when your children ask" (4:6, 21)
  for (const [kind, x, z, k, lx, lz] of [['man', -2.6, -3.9, 1, 0.5, 0.5], ['man', -1.7, -4.3, 0.63, 0, 0], ['woman', -3.3, -3.0, 0.60, 0, 0], ['woman', -4.0, -4.4, 1, 0, 0]] as const)
    folk.add2({ kind, clip: kind === 'man' && k === 1 ? 'speak' : 'look', seed: Math.round(x * 100), scale: k, place: () => ({ x: S[0] + x, z: S[1] + z, y: plain(S[0] + x, S[1] + z), yaw: Math.atan2(lx - x, lz - z) }), show: always });
  let k = 6000; const knots: [number, number][] = [];
  for (let i = 0; i < 160 && knots.length < (phone ? 9 : 17); i++) { const x = GILGAL.x - 34 + 62 * rnd(i, 21), z = GILGAL.z - 46 + 78 * rnd(i, 22); if (Math.hypot(x - S[0], z - S[1]) < 9 || knots.some((q) => Math.hypot(q[0] - x, q[1] - z) < 6) || o.keepClear(x, z, 3.4)) continue; knots.push([x, z]); }
  for (const [x, z] of knots) { const n = 2 + Math.floor(rnd(k, 23) * 3.4); for (let j = 0; j < n; j++, k++) { const a = j / n * 6.283 + rnd(k, 24), r = 0.62 + 0.25 * n * 0.4 + 0.3 * rnd(k, 25); const child = rnd(k, 26) < 0.22; stand(folk, rnd(k, 27) < 0.48 ? 'woman' : 'man', x + Math.cos(a) * r, z + Math.sin(a) * r, [x, z], k, always, child ? { scale: 0.58 + 0.2 * rnd(k, 28) } : {}); } }

  for (const c of [column, folk]) { stage.scene.add(c); stage.addDynamic(c); } stage.scene.add(ark); stage.addDynamic(ark);
  const face = new THREE.Vector3();
  return {
    column, folk, ark, knots,
    ready: Promise.all([column.ready, folk.ready]),
    /** The ark `short` metres before a place on the wall, walking on from there. */
    cue(s: number, short: number) { from = marchOf(s) - short; since = clock; },
    outAgain() { came = 0; },
    arkAt: () => { const q = marchPoint(arkAt()); return face.set(q.x, 0, q.z); },
    round: MARCH_ROUND,
    update(dt: number, camera: THREE.Camera) {
      clock += dt; if (after()) came += dt;
      const m = after() ? restM : arkAt(), a = marchPoint(m + 1.42), b = marchPoint(m - 1.42), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      ark.position.set(x, ground(x, z) + POLE - 0.055 + (after() ? 0 : 0.010 * Math.sin(m * 9)), z); ark.rotation.y = Math.atan2(a.x - b.x, a.z - b.z) - Math.PI / 2;
      column.update(clock, camera); folk.update(clock, camera);
    },
  };
}
