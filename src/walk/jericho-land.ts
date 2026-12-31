// The land round Jericho: the plain with its palms and barley, the way to Gilgal, Israel's camp and the twelve stones, and the hills to
// the horizon. Written: palms (Deut 34:3); the camp at Gilgal on the east border of Jericho (Josh 4:19); twelve stones out of the Jordan
// set up there (4:20), each carried on one man's shoulder (4:5); harvest time (3:15). How far off, how many tents, how the stones stood:
// not written, and shown only as an illustration.
import * as THREE from 'three';
import { buildGround, FOOTING, Tracks } from './terrain/ground.ts';
import { addFarLayers, farLayout } from './render/farcards.ts';
import { addSmoke } from './render/atmosphere.ts';
import { addGrass } from './terrain/grass.ts';
import { buildHillDress } from './hill-dress.ts';
import { libraryMaterial } from './library/materials.ts';
import { tentGeometry } from './tabernacle-camp.ts';
import type { Stage } from './render/stage.ts';
import { earthMaterial } from './jericho-surfaces.ts';
import { rnd, scatter, stoneForm } from './jericho-kit.ts';
import { buildPalms, type PalmSpot } from './jericho-palms.ts';
import { farHeight, GATE_S, GILGAL, ground, jordan, MARCH_OFF, N, plain, ring, ringAt, ringOf, ROUND, STONES } from './jericho-plan.ts';

const ss = THREE.MathUtils.smoothstep;
const G = ring(GATE_S);
/** The way from the gate to the camp. */
export const ROAD: [number, number][] = [[G.x + 1, G.z], [G.x + 14, G.z - 1.5], [112, -6], [146, 6], [180, 14], [205, 20], [238, 28], [GILGAL.x + 40, GILGAL.z - 4]];
const segDist = (x: number, z: number, pts: readonly (readonly [number, number])[]) => { let d = Infinity; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1]!, [bx, bz] = pts[i]!, dx = bx - ax, dz = bz - az, t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
export const offRoad = (x: number, z: number) => segDist(x, z, ROAD);

/** Plots of barley: centre, half size, turn. Ripe in the first month, when Israel crossed (Josh 3:15; 4:19). */
const FIELDS = [[150, -52, 26, 17, 0.12], [148, -92, 24, 15, 0.05], [206, -64, 22, 24, 0.16], [204, -118, 25, 18, -0.05], [150, 74, 22, 20, -0.16], [150, 122, 25, 18, -0.1], [206, 128, 20, 24, 0.1], [104, -158, 28, 16, 0.4], [40, -176, 26, 15, 0.1], [112, 168, 24, 16, -0.4]] as const;
export function barley(x: number, z: number): number {
  let m = 0;
  for (const [cx, cz, hx, hz, a] of FIELDS) { const dx = x - cx, dz = z - cz, u = dx * Math.cos(a) + dz * Math.sin(a), v = -dx * Math.sin(a) + dz * Math.cos(a), e = Math.min(hx - Math.abs(u), hz - Math.abs(v)) + 1.4 * N(x * 0.2, z * 0.2, 91); if (e > 0) m = Math.max(m, ss(e, 0, 1.6)); }
  return m;
}

export interface LandOptions { /** places (metres) that nothing may stand on: cameras and their ways */ clear: (x: number, z: number, room: number) => boolean }

export function buildLand(stage: Stage, o: LandOptions) {
  const phone = stage.tier === 'phone';
  const near = (x: number, z: number) => (Math.abs(x) < 130 && Math.abs(z) < 170 ? ringOf(x, z) : { s: 0, off: 200 });
  const tracks = new Tracks([-125, -165, 465, 330], phone ? 1.5 : 3);
  // six days of marching have beaten a ring round the city (Josh 6:14)
  for (let k = 0; k < 5; k++) { const pts: [number, number][] = []; for (let i = 0; i <= 160; i++) { const p = ringAt(i / 160 * ROUND, MARCH_OFF + (k - 2) * 1.5 + 0.5 * N(i * 0.3, k * 5, 93)); pts.push([p.x, p.z]); } tracks.stroke('wear', 1.25, 0.62 + 0.2 * rnd(k, 95), pts); }
  tracks.stroke('wear', 2.1, 0.9, ROAD); for (const d of [-0.9, 0.9]) tracks.stroke('edge', 0.35, 0.5, ROAD.map(([x, z], i) => [x + 0.2 * (rnd(i, 97) - 0.5), z + d] as [number, number]));
  for (let i = 0; i < 90; i++) { const a = rnd(i, 101) * 6.283, r = 2 + 9 * rnd(i, 102); tracks.dab('wear', STONES.x + Math.cos(a) * r, STONES.z + Math.sin(a) * r, 1.4 + rnd(i, 103), 0.45); }
  const f = new Map<number, number>(); void f;
  const kit = buildGround({
    height: ground, core: 150, extent: 430, centre: [0, 0], coreStep: phone ? 3 : 2, outerStep: phone ? 8 : 5, variation: 1.25,
    layer1: { id: 'desert-ground', albedo: '#b0936a', tile: 2.4 }, layer2: { id: 'sand-dune', albedo: '#a8965a', tile: 1.9 },
    masks: {
      layer2: (x, z) => Math.max(barley(x, z) * 0.95, 0.42 * ss(N(x * 0.018, z * 0.018, 95), 0.05, 0.45) * ss(Math.hypot(x, z), 90, 140)),
      path: (x, z) => 0.8 * (1 - ss(offRoad(x, z), 1.4, 3.6)),
      dirt: (x, z) => { const { off } = near(x, z); return off < 12 && off > -4 ? 0.8 * (1 - ss(off, 0, 7)) : 0; },
    },
  });
  tracks.bind(kit.material, 'camp');
  stage.scene.add(kit.mesh); stage.addStatic(kit.mesh, { wear: false }); stage.waitFor(kit.ready);

  // ── palms ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const palms: PalmSpot[] = [];
  const groves = [[126, -72, 26, 60], [178, -84, 20, 46], [128, 96, 22, 42], [180, 96, 20, 30], [96, -140, 30, 24], [30, -160, 40, 16], [60, 158, 44, 18], [-60, 150, 46, 22], [-112, -40, 18, 60], [232, -110, 26, 30], [292, -70, 34, 30], [250, 150, 40, 26]] as const;
  const want = phone ? 120 : 210;
  for (let i = 0; palms.length < want && i < want * 14; i++) {
    const [cx, cz, hx, hz] = groves[Math.floor(rnd(i, 111) ** 1.25 * groves.length)]!, a = rnd(i, 112) * 6.283, r = Math.sqrt(rnd(i, 113));
    const x = cx + Math.cos(a) * r * hx, z = cz + Math.sin(a) * r * hz, { off } = near(x, z);
    if (off < 41 || offRoad(x, z) < 8 || Math.hypot(x - GILGAL.x, z - GILGAL.z) < 58 || o.clear(x, z, 5.5) || (barley(x, z) > 0.2 && rnd(i, 114) < 0.75)) continue;
    if (palms.some((p) => Math.hypot(p.x - x, p.z - z) < 3.4)) continue;
    palms.push({ x, z, y: kit.drawnHeight(x, z), scale: 0.72 + 0.5 * rnd(i, 115), seed: i });
  }
  const grove = buildPalms(palms, phone); stage.scene.add(grove); stage.addStatic(grove, { wear: false });
  for (const p of palms) tracks.dab('edge', p.x, p.z, 0.9, 0.7);

  // ── the camp at Gilgal ────────────────────────────────────────────────────────────────────────────────────────────────
  type Tent = { x: number; z: number; yaw: number; l: number; w: number; h: number };
  const camp = new THREE.Group(); camp.name = 'The camp at Gilgal (Josh 4:19; tents and spacing illustrative)';
  const nearTents: Tent[] = [], farTents: Tent[] = [];
  for (let i = 0; i < 4000 && nearTents.length < (phone ? 42 : 76); i++) {
    const x = GILGAL.x - 78 + 118 * rnd(i, 121), z = GILGAL.z - 62 + 124 * rnd(i, 122);
    if (offRoad(x, z) < 8 || Math.hypot(x - STONES.x, z - STONES.z) < 15.5 || o.clear(x, z, 7) || nearTents.some((t) => Math.hypot(t.x - x, t.z - z) < 10.4)) continue;
    nearTents.push({ x, z, yaw: Math.atan2(STONES.x - x, STONES.z - z) + (rnd(i, 123) - 0.5) * 0.9, l: 5.6 + 2 * rnd(i, 124), w: 3 + rnd(i, 125), h: 1.8 + 0.35 * rnd(i, 126) });
  }
  for (let i = 0; farTents.length < (phone ? 520 : 900) && i < 9000; i++) {
    const x = GILGAL.x + 50 + 330 * rnd(i, 131) ** 1.15, z = GILGAL.z - 210 + 420 * rnd(i, 132) + (rnd(i, 133) - 0.5) * 60; if (offRoad(x, z) < 7) continue;
    farTents.push({ x, z, yaw: rnd(i, 134) * 6.283, l: 5.6 + 2 * rnd(i, 135), w: 3 + rnd(i, 136), h: 1.8 + 0.3 * rnd(i, 137) });
  }
  const hair = libraryMaterial('goat-hair-cloth', { tile: 0.3, albedo: '#5b4b3f', roughness: [0.9, 0.97], side: THREE.DoubleSide, name: 'Camp goat hair' });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const pitch = (list: Tent[], detail: number, name: string, cast: boolean) => {
    const m = new THREE.InstancedMesh(tentGeometry(detail), hair, list.length); m.name = name;
    list.forEach((t, i) => { Q.setFromAxisAngle(Y, t.yaw); M.compose(P.set(t.x, farHeight(t.x, t.z) * 0 + plain(t.x, t.z) - 0.05, t.z), Q, S.set(t.l, t.h, t.w)); m.setMatrixAt(i, M); const v = 0.85 + 0.5 * rnd(i, 141); m.setColorAt(i, C.setRGB(v * (1 + 0.12 * rnd(i, 142)), v, v * 0.95)); });
    m.castShadow = cast; m.receiveShadow = true; if (!cast) m.userData.noCast = true; m.computeBoundingSphere(); m.userData.noLightmap = true; camp.add(m);
  };
  pitch(nearTents, phone ? 8 : 12, 'Tents at Gilgal', true); pitch(farTents, 3, 'Tents of the camp (far)', false);
  { // guy ropes
    const g = new THREE.CylinderGeometry(0.014, 0.014, 1, 4, 1, true); g.translate(0, 0.5, 0);
    const ropes = new THREE.InstancedMesh(g, libraryMaterial('rope-hemp', { tile: 0.05, albedo: '#8f7a5e' }), nearTents.length * 6); ropes.name = 'Guy ropes';
    nearTents.forEach((t, i) => { const cs = Math.cos(t.yaw), sn = Math.sin(t.yaw); ([[-0.45, -1], [0, -1], [0.45, -1], [-0.45, 1], [0, 1], [0.45, 1]] as const).forEach(([u, side], k) => {
      const lx = u * t.l, lz = side * t.w * 0.5, pz = side * (t.w * 0.5 + 1.5), a = new THREE.Vector3(t.x + lx * cs + lz * sn, 0, t.z - lx * sn + lz * cs), b = new THREE.Vector3(t.x + lx * 1.1 * cs + pz * sn, 0, t.z - lx * 1.1 * sn + pz * cs);
      a.y = plain(a.x, a.z) + t.h * 0.54; b.y = plain(b.x, b.z); const d = a.clone().sub(b); Q.setFromUnitVectors(Y, d.clone().normalize()); M.compose(b, Q, S.set(1, d.length(), 1)); ropes.setMatrixAt(i * 6 + k, M); }); });
    ropes.castShadow = false; ropes.userData.noCast = true; ropes.computeBoundingSphere(); camp.add(ropes);
  }
  stage.scene.add(camp); stage.addStatic(camp, { wear: false });
  addSmoke(stage, { sources: Array.from({ length: phone ? 8 : 14 }, (_, i) => { const t = i < 4 ? nearTents[(i * 7) % nearTents.length]! : farTents[(i * 37) % farTents.length]!; return new THREE.Vector3(t.x + 4, plain(t.x + 4, t.z + 3) + 0.2, t.z + 3); }), height: 4, puffs: 8, width: 1.6, opacity: 0.14, shear: [0.3, 0.08], speed: 0.7, color: 0xcfc8bd });

  // ── the twelve stones (Josh 4:20): river boulders, each what one man can carry on his shoulder, one for each tribe ────────
  const stones: { x: number; z: number; r: number }[] = [], pile = new THREE.Group(); pile.name = 'The twelve stones (Josh 4:20)';
  const rock = earthMaterial('stone', { color: '#a99c86', roughness: 0.82, name: 'River stone' });
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.13, r = 2.35 + 0.2 * (rnd(i, 151) - 0.5), x = STONES.x + Math.cos(a) * r, z = STONES.z + Math.sin(a) * r, h = 0.56 + 0.16 * rnd(i, 152), w = 0.33 + 0.09 * rnd(i, 153);
    const m = new THREE.Mesh(stoneForm(700 + i, 0.02, 4), rock); m.name = 'Stone from the Jordan'; m.scale.set(w * 1.25, h * 1.3, w); m.position.set(x, kit.drawnHeight(x, z) + h * 0.40, z); m.rotation.set((rnd(i, 154) - 0.5) * 0.16, -a + Math.PI / 2 + (rnd(i, 155) - 0.5) * 0.4, (rnd(i, 156) - 0.5) * 0.16);
    m.castShadow = m.receiveShadow = true; m.userData.noWear = true; m.userData.noLightmap = true; pile.add(m); stones.push({ x, z, r: 0.3 }); tracks.dab('edge', x, z, 0.75, 0.9);
  }
  stage.scene.add(pile); stage.addStatic(pile, { wear: false });

  // ── pebbles where people walk and look down ───────────────────────────────────────────────────────────────────────────
  {
    const spots: [number, number, number][] = [[98, -14, 20], [92, 44, 18], [104, 12, 18], [98, 70, 20], [210, 27, 15], [120, -4, 18]], list: { m: THREE.Matrix4; c: THREE.Color; cell: number }[] = [];
    spots.forEach(([cx, cz, r], cell) => { for (let i = 0; i < (phone ? 150 : 420); i++) { const k = cell * 1000 + i, a = rnd(k, 161) * 6.283, d = Math.sqrt(rnd(k, 162)) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (near(x, z).off < 1.5) continue; const s = 0.02 + 0.10 * rnd(k, 163) ** 4; Q.setFromAxisAngle(Y, rnd(k, 164) * 6.3); const v = 0.75 + 0.5 * rnd(k, 165); list.push({ m: new THREE.Matrix4().compose(P.set(x, kit.drawnHeight(x, z) + s * 0.12, z), Q, S.set(s * 1.4, s * 0.8, s)), c: C.setRGB(v, v * 0.93, v * 0.82).clone(), cell }); } });
    const g = scatter('Pebbles', [stoneForm(801, 0.2, 1), stoneForm(802, 0.3, 1)], earthMaterial('stone', { color: '#a8916e', name: 'Pebble' }), list, { cast: false }); stage.scene.add(g); stage.addStatic(g, { wear: false });
  }

  // ── scrub, stones and grass ───────────────────────────────────────────────────────────────────────────────────────────
  const open = (x: number, z: number) => near(x, z).off > 47 && offRoad(x, z) > 3.4 && barley(x, z) < 0.05 && Math.hypot(x - STONES.x, z - STONES.z) > 7 && !nearTents.some((t) => Math.hypot(t.x - x, t.z - z) < 5) && !o.clear(x, z, 1.6);
  stage.scene.add(buildHillDress({ heightAt: kit.drawnHeight, clear: open, cx: 70, cz: 0, hx: 240, hz: 230, u: 1, phone, seed: 7, walls: 0, scrub: 0.75, boulders: 0.35, tracks, gravel: FOOTING.gravel[stage.tier] }));
  addGrass(stage, { ground: kit.drawnHeight, height: 0.72, dry: true, density: (x, z) => { if (o.clear(x, z, 0.7) || offRoad(x, z) < 2.6) return 0; const b = barley(x, z); if (b > 0.3) return 3; const { off } = near(x, z); return off < 44 || Math.hypot(x - STONES.x, z - STONES.z) < 12 ? 0 : 0.2 * ss(N(x * 0.06, z * 0.06, 97), -0.1, 0.4); } });

  // ── to the horizon ────────────────────────────────────────────────────────────────────────────────────────────────────
  const MARL = new THREE.Color('#b0936a'), ROCK = new THREE.Color('#a07f5f'), VAR = new THREE.Color('#77593f'), GREEN = new THREE.Color('#5d6a42'), MOAB = new THREE.Color('#9a7c69');
  const far = addFarLayers(stage, { height: farHeight, ...farLayout(stage, 345), sharp: true, crags: true, color: (x, z, h, slope, out) => {
    const rock = ss(slope, 0.16, 0.5), up = ss(h, 6, 60);
    out.copy(MARL).lerp(x > 0 ? MOAB : ROCK, up * 0.85).lerp(VAR, rock * 0.55);
    out.multiplyScalar(0.86 + 0.3 * (0.5 + 0.5 * N(x * 0.012, z * 0.012, 99)));
    if (up < 0.5) { out.lerp(GREEN, 0.82 * jordan(x, z)); const d = Math.hypot(x, z); out.lerp(GREEN, 0.42 * ss(N(x * 0.006, z * 0.006, 101), 0.12, 0.42) * (1 - ss(d, 900, 1900)) * (1 - up)); }
    return out;
  } });
  return { ground: kit.mesh, drawn: kit.drawnHeight, far, palms, tents: nearTents, stones, tracks };
}
