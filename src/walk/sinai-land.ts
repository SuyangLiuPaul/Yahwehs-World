// The plain before the mountain: gravel and sand, the tents of Israel, the hills to the horizon, and the brook that came down from the
// mountain (Deut 9:21). Written: they camped before the mountain (Ex 19:2). How the tents stood and how far they reached is not written.
import * as THREE from 'three';
import { buildGround, FOOTING, Tracks } from './terrain/ground.ts';
import { addFarLayers, farLayout } from './render/farcards.ts';
import { addSmoke } from './render/atmosphere.ts';
import { conformModel, loadModel } from './render/life.ts';
import { addGrass } from './terrain/grass.ts';
import { buildHillDress } from './hill-dress.ts';
import { libraryMaterial } from './library/materials.ts';
import { CLOTH, roofAt, tentForm, TENTS } from './sinai-tents.ts';
import type { Stage } from './render/stage.ts';
import { ALTAR, ASHES, BOUNDS_Z, BROOK, farHeight, mountain, N, offBrook, offPath, plain, POOL, rnd, TABLETS } from './sinai-plan.ts';

const ss = THREE.MathUtils.smoothstep;
export interface LandOptions { /** places nothing may stand on: cameras and what they look at */ clear: (x: number, z: number, room: number) => boolean }
type Tent = { x: number; z: number; yaw: number; l: number; w: number; h: number; form: number };

export function buildLand(stage: Stage, o: LandOptions) {
  const phone = stage.tier === 'phone';
  const tracks = new Tracks([-110, -48, 220, 300], phone ? 2 : 4);
  // the ways from the tents to the mountain, and the ground trodden where the people stood
  for (let i = 0; i < 9; i++) { const x0 = -60 + i * 15 + 8 * rnd(i, 1), pts: [number, number][] = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([x0 * (1 - t) * 1.5 + (6 + (i - 4) * 5) * t + 5 * (rnd(i * 9 + k, 2) - 0.5), 190 - 212 * t]); } tracks.stroke('wear', 0.8 + 0.5 * rnd(i, 3), 0.55 + 0.25 * rnd(i, 4), pts); }
  tracks.stroke('wear', 1.2, 0.95, [[8, 12], [7, -10], [6, -28], [7, -46]]);
  for (let i = 0; i < 260; i++) tracks.dab('wear', (rnd(i, 5) - 0.5) * 120, -20 + 60 * rnd(i, 6), 0.8 + 1.6 * rnd(i, 7), 0.35 + 0.2 * rnd(i, 8));
  for (let i = 0; i < 70; i++) { const a = rnd(i, 9) * 6.283, r = 2 + 6 * rnd(i, 10); tracks.dab('wear', ALTAR.x + Math.cos(a) * r, ALTAR.z + Math.sin(a) * r, 0.9 + rnd(i, 11), 0.5); }
  tracks.stroke('wet', 0.75, 0.85, BROOK.slice(3) as [number, number][]); tracks.dab('wet', POOL.x, POOL.z, POOL.rx * 1.25, 0.95, POOL.rz * 1.3);
  tracks.dab('fines', ASHES.x, ASHES.z, 1.7, 0.95); tracks.dab('edge', TABLETS.x, TABLETS.z, 1.6, 0.5);
  const kit = buildGround({
    height: (x, z) => { const y = plain(x, z); if (z > -30) return y; const m = mountain(x, z); return m > y + 2.5 ? Math.min(y, m - 6) : y; },
    core: 130, extent: 430, centre: [0, 60], coreStep: phone ? 2.4 : 1.5, outerStep: phone ? 9 : 6, variation: 1.7, roughness: 0.95,
    layer1: { id: 'desert-ground', albedo: '#b3957a', tile: 2.2 }, layer2: { id: 'sand-dune', albedo: '#bfa384', tile: 2.6 },
    masks: {
      layer2: (x, z) => 0.55 * ss(N(x * 0.02, z * 0.03, 95), -0.05, 0.4) + 0.5 * (1 - ss(offBrook(x, z), 1, 4)),
      path: (x, z) => 0.6 * (1 - ss(Math.abs(z - 6), 8, 40)) * (1 - ss(Math.abs(x), 30, 95)),
      dirt: (x, z) => (Math.hypot(x - ALTAR.x, z - ALTAR.z) < 3 ? 0.4 : 0),
    },
  });
  tracks.bind(kit.material, 'camp');
  stage.scene.add(kit.mesh); stage.addStatic(kit.mesh, { wear: false }); stage.waitFor(kit.ready);

  // ── the camp (19:2) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const camp = new THREE.Group(); camp.name = 'The camp before the mountain (19:2; tents and spacing illustrative)';
  const nearTents: Tent[] = [], farTents: Tent[] = [];
  const tent = (x: number, z: number, i: number): Tent => ({ x, z, yaw: Math.PI + Math.atan2(x, z + 200) + (rnd(i, 23) - 0.5) * 1.1, l: 6 + 3.6 * rnd(i, 24), w: 4 + 1.3 * rnd(i, 25), h: 1.75 + 0.45 * rnd(i, 26), form: Math.floor(rnd(i, 27) * TENTS.length) });
  for (let i = 0; i < 6000 && nearTents.length < (phone ? 62 : 110); i++) { const x = -118 + 236 * rnd(i, 21), z = 66 + 118 * rnd(i, 22); if (Math.abs(x - 6) < 5 || o.clear(x, z, 6.5) || nearTents.some((t) => Math.hypot(t.x - x, t.z - z) < 11.5)) continue; nearTents.push(tent(x, z, i)); }
  for (let i = 0; farTents.length < (phone ? 700 : 1500) && i < 14000; i++) { const x = (rnd(i, 31) - 0.5) * 980, z = 40 + 470 * rnd(i, 32) ** 0.9; if (Math.hypot(x, z) > 560 || z < 190 && Math.abs(x) < 126 || z < 70 + Math.abs(x) * 0.12 || o.clear(x, z, 7)) continue; farTents.push(tent(x, z, i + 9000)); }
  const hair = libraryMaterial('goat-hair-cloth', { tile: 0.3, albedo: '#6a5c50', roughness: [0.9, 0.97], side: THREE.DoubleSide, name: 'Camp goat hair' });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const lie = (x: number, z: number) => (Math.hypot(x, z - 60) < 400 ? kit.drawnHeight(x, z) : farHeight(x, z));
  hair.vertexColors = true;
  // the near ones by shape; the far ones each stretch of the camp in one shape, so that the camp is drawn in as few pieces as before
  const pitch = (list: Tent[], steps: number, rows: number, name: string, near: boolean) => {
    const cells = new Map<string, Tent[]>(); for (const t of list) { const cx = Math.floor(t.x / 120), cz = Math.floor(t.z / 120), k = near ? `${t.form}:${+(t.x > 0)}` : `${Math.floor(rnd(cx * 31 + cz * 7 + 400, 28) * TENTS.length)}:${cx}:${cz}`, l = cells.get(k); if (l) l.push(t); else cells.set(k, [t]); }
    const forms = TENTS.map((f) => tentForm(f, steps, rows));
    for (const [k, part] of cells) {
      const m = new THREE.InstancedMesh(forms[Number(k.split(':')[0])]!, hair, part.length); m.name = name;
      part.forEach((t, i) => { Q.setFromAxisAngle(Y, t.yaw); m.setMatrixAt(i, M.compose(P.set(t.x, lie(t.x, t.z) - 0.06, t.z), Q, S.set(t.l, t.h, t.w))); const s = Math.round(t.x * 7 + t.z * 13), [cr, cg, cb] = CLOTH[Math.floor(rnd(s, 41) ** 1.25 * CLOTH.length)]!, v = 0.86 + 0.34 * rnd(s, 42); m.setColorAt(i, C.setRGB(cr * v, cg * v, cb * v)); });
      m.castShadow = near; m.receiveShadow = true; if (!near) m.userData.noCast = true; m.userData.noLightmap = true; m.computeBoundingSphere(); camp.add(m);
    }
  };
  pitch(nearTents, phone ? 6 : 9, phone ? 4 : 6, 'Tents', true); pitch(farTents, 3, 2, 'Tents (far)', false);
  {
    // ropes from the edge of the roof to pegs, and the poles that stand under the front edge
    const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true); g.translate(0, 0.5, 0); const near = nearTents.filter((t) => t.z < 150), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
    const ropes = new THREE.InstancedMesh(g, libraryMaterial('rope-hemp', { tile: 0.05, albedo: '#a08a6a' }), near.length * 6), poles = new THREE.InstancedMesh(g, libraryMaterial('acacia-wood', { tile: 0.5, albedo: '#8d6f4e', roughness: [0.8, 0.95] }), near.length * 3);
    ropes.name = 'Guy ropes'; poles.name = 'Tent poles';
    near.forEach((t, i) => {
      const f = TENTS[t.form]!, cs = Math.cos(t.yaw), sn = Math.sin(t.yaw), at = (x: number, y: number, z: number, out: THREE.Vector3) => { const lx = x * t.l, lz = z * t.w; out.set(t.x + lx * cs + lz * sn, 0, t.z - lx * sn + lz * cs); out.y = y < 0 ? lie(out.x, out.z) - 0.04 : lie(t.x, t.z) - 0.06 + y * t.h; return out; };
      const us = [f.ridge[0]![0], f.ridge[Math.floor(f.ridge.length / 2)]![0], f.ridge[f.ridge.length - 1]![0]];
      us.forEach((u, k) => {
        for (const v of [0, 1]) { const p = roofAt(f, u, v), away = 1.3 / t.w + 0.10 * rnd(i * 7 + k, 29); at(p.x, p.y, p.z, A); at(p.x * 1.16, -1, p.z + (v ? away : -away), B); D.copy(A).sub(B); Q.setFromUnitVectors(Y, D.clone().normalize()); ropes.setMatrixAt(i * 6 + k * 2 + v, M.compose(B, Q, S.set(0.016, D.length(), 0.016))); }
        const p = roofAt(f, u, 1); at(p.x * 0.985, -1, p.z * 0.97, B); at(p.x * 0.985, p.y + 0.05, p.z * 0.985, A); D.copy(A).sub(B); Q.setFromUnitVectors(Y, D.clone().normalize()); poles.setMatrixAt(i * 3 + k, M.compose(B, Q, S.set(0.042, D.length(), 0.042)));
      });
    });
    for (const m of [ropes, poles]) { m.castShadow = false; m.userData.noCast = m.userData.noLightmap = true; m.computeBoundingSphere(); camp.add(m); }
  }
  stage.scene.add(camp); stage.addStatic(camp, { wear: false });
  addSmoke(stage, { sources: Array.from({ length: phone ? 8 : 16 }, (_, i) => { const t = i < 6 ? nearTents[(i * 11) % nearTents.length]! : farTents[(i * 37) % farTents.length]!; return new THREE.Vector3(t.x + 4, lie(t.x + 4, t.z + 3) + 0.2, t.z + 3); }), height: 4, puffs: 8, width: 1.6, opacity: 0.14, shear: [0.3, 0.08], speed: 0.7, color: 0xcfc8bd });

  // ── stones, scrub and dry tussocks ────────────────────────────────────────────────────────────────────────────────────────────────
  const open = (x: number, z: number) => z > -52 && (mountain(x, z) < plain(x, z) + 0.5) && offPath(x, z).d > 2.4 && offBrook(x, z) > 1.3 && Math.hypot(x - ALTAR.x, z - ALTAR.z) > 11 && Math.hypot(x - TABLETS.x, z - TABLETS.z) > 4 && !(Math.abs(z - BOUNDS_Z) < 1.3) && !nearTents.some((t) => Math.hypot(t.x - x, t.z - z) < 5) && !o.clear(x, z, 1.4);
  stage.scene.add(buildHillDress({ heightAt: kit.drawnHeight, clear: open, cx: 0, cz: 70, hx: 190, hz: 150, u: 1, phone, seed: 17, walls: 0, scrub: 0, boulders: 0, tracks, gravel: FOOTING.gravel[stage.tier] }));
  // broom along the dry runnels and the brook (the same CC0 shrub as in the tabernacle's plain)
  stage.waitFor((async () => {
    const src = await loadModel('/walks/assets/ph-shrub_04.glb'), spots: THREE.Vector3[] = [];
    for (let i = 0; spots.length < (phone ? 13 : 62) && i < 5000; i++) { const x = -105 + 210 * rnd(i, 51), z = -38 + 150 * rnd(i, 52), run = Math.abs(N(x * 0.007 + 0.3 * N(x * 0.02, z * 0.02, 3), z * 0.012, 11)); if (run > 0.07 && offBrook(x, z) > 7 || !open(x, z) || spots.some((s) => Math.hypot(s.x - x, s.z - z) < 1.6)) continue; spots.push(new THREE.Vector3(x, kit.drawnHeight(x, z) - 0.04, z)); }
    src.scene.traverse((q) => {
      const from = q as THREE.Mesh; if (!from.isMesh) return; const m = new THREE.InstancedMesh(from.geometry, from.material as THREE.Material, spots.length); conformModel(m, '#867f5c', 0.55);
      spots.forEach((s, i) => { Q.setFromAxisAngle(Y, rnd(i, 53) * 6.28); m.setMatrixAt(i, M.compose(s, Q, S.setScalar(0.45 + 0.6 * rnd(i, 54)))); }); m.name = 'Broom on the plain'; m.castShadow = !phone; m.userData.noLightmap = true; m.computeBoundingSphere(); stage.scene.add(m);
    });
    stage.markShadowsDirty();
  })().catch(() => { /* dressing only */ }));
  addGrass(stage, { ground: kit.drawnHeight, height: 0.34, dry: true, density: (x, z) => (z > -46 && offBrook(x, z) < 4.5 && offBrook(x, z) > 0.9 && !o.clear(x, z, 0.6) ? 0.55 : 0) });

  // ── to the horizon ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const GRAVEL = new THREE.Color('#b59a80'), GRANITE = new THREE.Color('#8a614c'), VARNISH = new THREE.Color('#5c4133'), DYKE = new THREE.Color('#3f3029');
  const far = addFarLayers(stage, { height: farHeight, ...farLayout(stage, 345), sharp: true, crags: true, color: (x, z, h, slope, out) => {
    const r = ss(slope, 0.18, 0.55); out.copy(GRAVEL).lerp(GRANITE, Math.min(1, ss(h, 6, 45) * 0.85 + r * 0.4)).lerp(VARNISH, r * 0.6);
    out.multiplyScalar(0.8 + 0.4 * (0.5 + 0.5 * N(x * 0.02, z * 0.02, 105)) * (1 - r * 0.5));
    if (Math.sin(h * 0.085 + N(x * 0.003, z * 0.003, 107) * 6) > 0.94 && h > 60) out.lerp(DYKE, 0.6);
    return out.multiplyScalar(0.92 + 0.16 * (0.5 + 0.5 * N(x * 0.01, z * 0.01, 109)));
  } });
  return { ground: kit.mesh, drawn: kit.drawnHeight, far, tents: nearTents, tracks };
}
