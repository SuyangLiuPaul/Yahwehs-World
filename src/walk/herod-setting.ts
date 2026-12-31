// What lies round the Mount: the Kidron and the Mount of Olives, the city on its hills, the walls, the olives. The town plan is ours; that the city
// stood close round the temple, and the olives on the hill over against it, is Scripture's (Mark 13:3; Acts 1:12). Cubits, inside the scaled group.
import * as THREE from 'three';
import { buildHillDress } from './hill-dress.ts';
import { buildJerusalemOuterRing, buildJerusalemTerrain, groundColour, jerusalemGroundMaterial, rand, smoothstep } from './jerusalem-terrain.ts';
import { plasterMaterial } from './jerusalem-surfaces.ts';
import type { Stage } from './render/stage.ts';
import { addFarLayers, farLayout } from './render/farcards.ts';
import { judeanRelief } from './terrain/jerusalem.ts';
import { planToWorld } from './herod-compass.ts';
import { oliveGeometry, oliveMaterial } from './herod-surfaces.ts';
import { boxes, type HerodMaterials, Works } from './herod-kit.ts';
import { hillsCubits, MOUNT } from './herod-plan.ts';

/** Where the ground colour of the other Jerusalem walks is read from: clear of their own gardens and streets. */
const toNeh = (x: number, z: number): [number, number] => [x + 1400, z + 900];
const inMount = (x: number, z: number, by = 0) => x > MOUNT.x0 - by && x < MOUNT.x1 + by && z > MOUNT.z0 - by && z < MOUNT.z1 + by;
const plazaNear = (x: number, z: number, by: number) => Math.abs(x) < 108 + by && z > -496 - by && z < -330;

/** Ground on which houses stand: the ridge south of the Mount, the western hill, and the slope north of it. */
export function inCity(x: number, z: number): boolean {
  if (inMount(x, z, 22) || plazaNear(x, z, 16) || (x > -262 && x < -120 && z > 130 && z < 250)) return false;
  const south = Math.max(0, -346 - z), kidron = 446 - 0.24 * south;
  if (z < -346) return x > -820 && x < kidron - 190 && z > -1230 + Math.max(0, -x - 200) * 0.5;
  if (x < -262) return x > -900 && z < 420 - (-x - 262) * 0.3;
  return z > 226 && z < 560 && x < 210 && x > -262;
}

export function buildSetting(stage: Stage, M: HerodMaterials, cubit: number, phone: boolean): THREE.Group {
  const c = cubit, w = new Works(), unit = new THREE.Group(); unit.scale.setScalar(c); unit.name = 'Hills and city';
  // The made ground of the Mount hides its rock: the hills are held well below the pavement there, and below the southern plaza's paving.
  const heightAt = (x: number, z: number) => {
    if (inMount(x, z, -4)) return Math.min(-36, hillsCubits(x, z));
    if (Math.abs(x) < 106 && z > -428 && z < -340) return -13;
    return hillsCubits(x, z);
  };
  const mat = jerusalemGroundMaterial(() => c, true);
  // Two stops of this walk stand on the open hillside: there the scrub and the stones must read as grit and dry growth, not as painted patches.
  const base = mat.onBeforeCompile.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r);
    const f = sh.fragmentShader
      .replace('mix(smoothstep(0.56, 0.68, sc), 0.30, far)', 'mix(smoothstep(0.42, 0.86, sc + (jn(pc.xz * 6.3) - 0.5) * 0.34 + (jn(pc.xz * 19.0) - 0.5) * 0.22 * near), 0.30, far)')
      .replace('scrub * 0.62', 'scrub * 0.5')
      .replace('smoothstep(0.73, 0.79, jn(pc.xz * 1.9 + 71.0))', 'smoothstep(0.70, 0.80, jn(pc.xz * 5.7 + 71.0)) * near');
    if (f === sh.fragmentShader) throw new Error('herod ground: the shared ground shader has changed');
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'jerusalem-ground-herod-1';
  const colourOpts = (nx: number, nz: number) => ({ city: inCity(nx - 1400, nz - 900) ? 0.85 : 0, garden: 0.3 * (1 - smoothstep(20, 90, Math.abs(nx - 1400 - 446))) });
  const near = buildJerusalemTerrain({ size: 1700, seg: phone ? 200 : 380, cx: 60, cz: -60, heightAt, toNeh, unitsPerCubit: 1, colourOpts, ledgeMask: (x, z) => (inCity(x, z) || inMount(x, z, 30) || plazaNear(x, z, 30) ? 0 : 1) }, mat);
  unit.add(near.mesh);
  unit.add(buildJerusalemOuterRing({ size: 2500, inner: 1700, cx: 60, cz: -60, seg: phone ? 56 : 84, heightAt: (x, z) => { const t = smoothstep(980, 1240, Math.hypot(x, z)); return hillsCubits(x, z) * (1 - t) + (judeanRelief(x * c, z * c) / c) * t; }, toNeh, unitsPerCubit: 1 }, mat));
  const ss = (v: number, a: number, b: number) => smoothstep(a, b, v), SCRUB = new THREE.Color('#625c39'), CHALK = new THREE.Color('#c5a57b');
  addFarLayers(stage, {
    ...farLayout(stage, 440), eye: 40,   // two of the stops look out from high up: from there an eye at 8 m left the foot of each ridge a grey curtain
    // the far cards are drawn in world metres, z to the south
    height: (x, south) => { const z = -south, t = ss(Math.hypot(x, z), 490, 900); return THREE.MathUtils.lerp(hillsCubits(x / c, z / c) * c, judeanRelief(x, z), t); },
    color: (x, south, h, slope, out) => {
      const z = -south;
      groundColour(x / c + 1400, z / c + 900, h / c, slope, out);
      const dry = ss(x, 430, 1700); return out.lerp(SCRUB, 0.42 * (1 - dry) * (1 - ss(slope, 0.12, 0.42)) * ss(Math.sin(x * 0.004) + Math.cos(z * 0.005), -0.4, 1)).lerp(CHALK, 0.33 * dry);
    },
  });

  // ── houses: flat roofs with a parapet (Deut 22:8), a door and small windows, some with an upper room and its outside stair ──
  const shell = (upper: boolean): [THREE.BufferGeometry, THREE.BufferGeometry] => {
    const walls: [number, number, number, number, number, number][] = [[0, 0.1, 0, 1, 0.8, 1], [0, 0.54, 0.47, 1, 0.09, 0.06], [0, 0.54, -0.47, 1, 0.09, 0.06], [0.47, 0.54, 0, 0.06, 0.09, 1], [-0.47, 0.54, 0, 0.06, 0.09, 1]];
    const dark: [number, number, number, number, number, number][] = [[0.12, -0.08, 0.5, 0.13, 0.34, 0.012], [-0.24, 0.24, 0.5, 0.06, 0.12, 0.012], [0.32, 0.24, 0.5, 0.06, 0.12, 0.012], [-0.5, 0.2, 0.2, 0.012, 0.13, 0.07], [0.5, 0.2, -0.22, 0.012, 0.13, 0.07], [0.5, 0.2, 0.24, 0.012, 0.13, 0.07], [-0.2, 0.2, -0.5, 0.07, 0.13, 0.012]];
    if (upper) {
      walls.push([-0.22, 0.75, -0.2, 0.52, 0.5, 0.56], [-0.22, 1.02, 0.06, 0.52, 0.07, 0.04], [-0.22, 1.02, -0.46, 0.52, 0.07, 0.04], [0.02, 1.02, -0.2, 0.04, 0.07, 0.56], [-0.46, 1.02, -0.2, 0.04, 0.07, 0.56]);
      for (let i = 0; i < 5; i++) walls.push([0.56, -0.18 + i * 0.09, -0.4 + i * 0.13, 0.12, 0.2 + i * 0.18, 0.13]);
      dark.push([-0.1, 0.66, 0.085, 0.1, 0.28, 0.012], [0.045, 0.78, -0.24, 0.012, 0.12, 0.09]);
    }
    return [boxes(walls), boxes(dark)];
  };
  const mud = plasterMaterial('#c6b08a', () => c, true); mud.name = 'House walls';
  const kinds = [shell(false), shell(true)], spots: { m: THREE.Matrix4; tone: number; z: number; x: number }[][] = [[], []];
  const taken = new Set<string>(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const pitch = phone ? 22 : 17;
  let made = 0;
  const limit = phone ? 620 : 1900;
  for (let gx = -900; gx < 420 && made < limit; gx += pitch) for (let gz = -1230; gz < 560 && made < limit; gz += pitch) {
    const k = Math.round((gx + 2000) * 7.13 + (gz + 2000) * 3.71), r = (n: number) => rand(k * 1.37 + n * 17.1);
    if (r(1) < 0.13) continue;
    // lanes: every sixth row is left open, bent a little
    if (Math.abs(((gx + Math.sin(gz * 0.01) * 40) % 104)) < pitch * 0.55) continue;
    const x = gx + (r(2) - 0.5) * 5, z = gz + (r(3) - 0.5) * 5; if (!inCity(x, z)) continue;
    const y = near.drawnHeight(x, z), e = 6, slope = Math.hypot(near.drawnHeight(x + e, z) - near.drawnHeight(x - e, z), near.drawnHeight(x, z + e) - near.drawnHeight(x, z - e)) / (2 * e);
    if (slope > 0.62) continue;
    const key = `${gx}:${gz}`; if (taken.has(key)) continue; taken.add(key);
    const west = x < -430, wide = (west ? 14 : 11.5) + r(4) * 4.6, deep = (west ? 13 : 10.5) + r(5) * 4.2, tall = 8.6 + r(6) * 3 + (r(7) < 0.2 ? 4.5 : 0);
    const turn = Math.floor(r(8) * 4) * Math.PI / 2 + (r(9) - 0.5) * 0.22;
    P.set(x, y + tall * 0.18, z); Q.setFromAxisAngle(Y, turn); S.set(wide, tall, deep);
    spots[r(10) < 0.42 ? 1 : 0]!.push({ m: new THREE.Matrix4().compose(P, Q, S), tone: r(11), x, z }); made++;
  }
  const tone = new THREE.Color();
  kinds.forEach(([walls, dark], i) => {
    // three regions, so a camera looking east does not draw the western hill
    const areas = [(s: { x: number; z: number }) => s.z < -346, (s: { x: number; z: number }) => s.z >= -346 && s.x < -262, (s: { x: number; z: number }) => s.z >= -346 && s.x >= -262];
    for (const [j, inArea] of areas.entries()) {
      const list = spots[i]!.filter(inArea); if (!list.length) continue;
      const a = new THREE.InstancedMesh(walls, mud, list.length), b = new THREE.InstancedMesh(dark, M.dark, list.length);
      list.forEach((s, n) => { a.setMatrixAt(n, s.m); b.setMatrixAt(n, s.m); const v = 0.86 + s.tone * 0.24; a.setColorAt(n, tone.setRGB(v * (1 + (s.tone - 0.5) * 0.06), v, v * (1 - (s.tone - 0.5) * 0.1))); });
      a.name = `City houses ${i}${j}`; b.name = `City openings ${i}${j}`; a.castShadow = a.receiveShadow = true;
      for (const m of [a, b]) { m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = true; m.computeBoundingSphere(); unit.add(m); }
    }
  });

  // ── the city wall with its towers, and the three great towers by Herod's palace on the western hill (War 5.161-175) ──
  const wall = w.part('City wall');
  const line = (points: [number, number][], tall: number) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, az] = points[i]!, [bx, bz] = points[i + 1]!, len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 34)), turn = Math.atan2(bx - ax, bz - az);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = near.drawnHeight(x, z), g = new THREE.Mesh(new THREE.BoxGeometry(5, tall + 40, len / n + 1), M.court);
        g.position.set(x, y + tall / 2 - 20, z); g.rotation.y = turn; wall.group.add(g);
        const teeth = Math.max(2, Math.round(len / n / 5)); for (let q = 0; q < teeth; q++) { const o = ((q + 0.5) / teeth - 0.5) * len / n, m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 2.8), M.court); m.position.set(x + Math.sin(turn) * o + Math.cos(turn) * 1.8, y + tall + 1.2, z + Math.cos(turn) * o - Math.sin(turn) * 1.8); m.rotation.y = turn; wall.group.add(m); }
        if (k % 3 === 0) { const h = tall + 11, tw = new THREE.Mesh(new THREE.BoxGeometry(17, h + 40, 17), M.court); tw.position.set(ax + (bx - ax) * (k / n), near.drawnHeight(ax + (bx - ax) * (k / n), az + (bz - az) * (k / n)) + h / 2 - 20, az + (bz - az) * (k / n)); tw.rotation.y = turn; wall.group.add(tw); const lip = new THREE.Mesh(new THREE.BoxGeometry(18.6, 1.6, 18.6), M.dressed); lip.position.copy(tw.position).setY(tw.position.y + (h + 40) / 2 + 0.4); lip.rotation.y = turn; wall.group.add(lip); }
      }
    }
  };
  line([[258, -346], [252, -440], [236, -600], [206, -780], [150, -980], [40, -1130], [-120, -1190], [-420, -1080], [-760, -880], [-900, -560], [-912, -180], [-900, 200]], 24);
  line([[-900, 200], [-600, 214], [-430, 330], [-330, 520], [-120, 590], [160, 585], [246, 480], [262, 192]], 22);
  for (const [x, z, a, h] of [[-884, 150, 40, 90], [-856, 92, 25, 80], [-894, 40, 20, 55]] as const) { const y = near.drawnHeight(x, z); wall.draw(M.court, x - a / 2, y - 20, z - a / 2, x + a / 2, y + h, z + a / 2); wall.draw(M.dressed, x - a / 2 - 1.5, y + h, z - a / 2 - 1.5, x + a / 2 + 1.5, y + h + 2.4, z + a / 2 + 1.5); wall.draw(M.court, x - a / 4, y + h + 2, z - a / 4, x + a / 4, y + h + 16, z + a / 4); }

  // ── olives on the hill opposite, thinner lower down; a few trees in the valley and under the walls ──
  const olives: [THREE.Matrix4[], THREE.Matrix4[], THREE.Matrix4[], THREE.Matrix4[]] = [[], [], [], []], path = (x: number, z: number) => Math.abs(z + 40 - Math.sin(x * 0.018) * 26) < 9 && x > 440;
  let planted = 0;
  const plant = (x: number, z: number, size: number, k: number) => {
    const close = Math.hypot(x - 846, z + 44) < (phone ? 70 : 130), s = size / c;
    olives[(close ? 0 : 2) + (k % 2)]!.push(new THREE.Matrix4().compose(P.set(x, near.drawnHeight(x, z) - 0.2, z), Q.setFromAxisAngle(Y, k * 2.399), S.set(s * (0.9 + rand(k * 29) * 0.25), s * (0.86 + rand(k * 37) * 0.3), s))); planted++;
  };
  // groves with open ground between them, not an even scatter
  const grove = (x: number, z: number) => smoothstep(-0.25, 0.55, Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017) + Math.sin((x + z) * 0.011) * 0.6);
  for (let k = 0; planted < (phone ? 330 : 860) && k < 9000; k++) {
    const x = 330 + rand(k * 3 + 1) * 860, z = -760 + rand(k * 3 + 2) * 1320, thick = (smoothstep(440, 700, x) * 0.7 + 0.14) * (0.12 + 0.88 * grove(x, z));
    if (rand(k * 3 + 3) > thick || path(x, z) || Math.hypot(x - 846, z + 44) < 17) continue;
    // the last stop looks down over these crowns: none may stand higher than a line 11 degrees below its eye
    const size = 0.95 + rand(k * 5) * 0.55, away = Math.hypot(x - 846, z + 44);
    if (x < 846 && Math.abs(z + 44) < 15 + (846 - x) * 0.75 && near.drawnHeight(x, z) + 4.6 * size / c > 92 - away * 0.2) continue;
    plant(x, z, size, k);
  }
  for (let k = 0; k < (phone ? 40 : 90); k++) { const z = -1000 + rand(k * 11) * 1300, x = 446 - 0.24 * Math.max(0, -346 - z) + (rand(k * 13) - 0.5) * 110; plant(x, z, 0.8 + rand(k * 5) * 0.5, k + 5000); }
  // below the south-east corner, beyond the great stones: a few old trees on the open ground, off the line to the wall. Their trunks stop a visitor (herod-main.ts)
  const trunks: [number, number][] = [[176, -392], [197, -372], [214, -404], [226, -380], [205, -424], [172, -430], [150, -452], [232, -432], [188, -462]];
  trunks.forEach(([x, z], k) => plant(x, z, 1 + rand(k * 5) * 0.45, k + 7000));
  unit.userData.trunks = trunks.map(([x, z]) => [x, near.drawnHeight(x, z), z]);
  const leaves = oliveMaterial();
  olives.forEach((list, i) => {
    if (!list.length) return;
    const g = oliveGeometry(i < 2, 3 + (i % 2) * 4);
    for (const [geometry, material] of [[g.crown, leaves], [g.trunk, M.wood]] as const) {
      const m = new THREE.InstancedMesh(geometry, material, list.length); list.forEach((q, n) => m.setMatrixAt(n, q)); m.name = `Olives ${i}`; m.castShadow = m.receiveShadow = true;
      m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = true; m.computeBoundingSphere(); unit.add(m);
    }
  });
  unit.add(buildHillDress({ heightAt: near.drawnHeight, cx: 720, cz: -60, hx: 300, hz: 420, u: 1 / c, phone, seed: 4, walls: 1.5, scrub: 1.2, clear: (x, z) => !path(x, z) && Math.hypot(x - 846, z + 44) > 9 }));

  // the same ground: loose stones and low scrub, none under the people by the wall or before the camera
  unit.add(buildHillDress({ heightAt: near.drawnHeight, cx: 180, cz: -405, hx: 64, hz: 62, u: 1 / c, phone, seed: 9, walls: 0, scrub: phone ? 0.1 : 0.032, boulders: phone ? 0.12 : 0.05, clear: (x, z) => z < -364 && Math.hypot(x - 101, z + 370) > 26 }));

  // graves cut and built low on the slope over against the Mount: whitened (Matt 23:27)
  const graves: THREE.Matrix4[] = []; for (let k = 0; k < 90; k++) { const x = 505 + rand(k * 19) * 110, z = -420 + rand(k * 23) * 260; graves.push(new THREE.Matrix4().compose(P.set(x, near.drawnHeight(x, z) + 0.7, z), Q.setFromAxisAngle(Y, 1.5 + rand(k) * 0.3), S.set(5, 2.2, 2.6))); }
  const g = new THREE.InstancedMesh(boxes([[0, 0, 0, 1, 1, 1], [0, 0.55, 0, 1.1, 0.12, 1.12]]), M.plaster, graves.length); graves.forEach((m, i) => g.setMatrixAt(i, m)); g.name = 'Whitened graves'; g.castShadow = g.receiveShadow = true; g.userData.dynamic = g.userData.bakeIgnore = true; g.computeBoundingSphere(); unit.add(g);
  const built = wall.seal(); built.traverse((o) => { o.userData.dynamic = o.userData.bakeIgnore = true; o.castShadow = o.receiveShadow = true; }); unit.add(built);
  planToWorld(unit);
  return unit;
}
