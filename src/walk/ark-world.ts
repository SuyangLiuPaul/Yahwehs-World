// The world round Noah's ark (walks spec §3.3): the river-plain kit, the woodland in clumps, the river, the construction
// yard (all illustrative, all outside the measured hull), the oil lamps and the daylight that comes in through the door
// and the light opening, mist and midges, and the few living things the text gives. The hull itself is ark.ts.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import type { Ark } from './ark.ts';
import { PHONE } from './quality.ts';
import { riverHills } from './terrain/riverplain.ts';
import { riverPlain } from './terrain/riverplain.ts';
import { buildGround, Tracks, FOOTING } from './terrain/ground.ts';
import { addGrass } from './terrain/grass.ts';
import { addFarLayers, farLayout } from './render/farcards.ts';
import { buildWoodland, type TreeForm, type TreeSpot } from './library/trees.ts';
import { addFire, addLamp, addMotes, addSmoke } from './render/atmosphere.ts';
import { addAnimals, addBirds, conformModel, loadModel } from './render/life.ts';
import { libraryMaterial } from './library/materials.ts';

const ss = THREE.MathUtils.smoothstep;

export function buildArkWorld(stage: Stage, ark: Ark, cubit: number) {
  const { halfL, halfW, lift } = ark.anchors;
  const plain = riverPlain(-lift, halfL, halfW);
  const C = (n: number) => n * cubit;
  const jobs: Promise<unknown>[] = [];
  const r = stage.rng('ark-world');

  // ── ground: trampled earth in the yard → patchy grass → meadow by 60 m; reeds and wet ground at the river ──
  const tracks = new Tracks([-84,-68,168,64], 8 * FOOTING.scale[stage.tier]);
  const meadow = (x: number, z: number) => {
    // Outside the yard only the river can interrupt the meadow. Its
    // centreline spans z = -340 ± (55 + 24) m, plus 18 m of wet bank.
    if (Math.abs(z) >= halfW + 60 || Math.abs(x) >= halfL + 60)
      return Math.abs(z + 340) > 97 ? 1 : ss(plain.river(x,z), 6, 18);
    const yd = plain.yardDistance(x, z);
    if (yd >= 60) return 1;
    if (yd < 10) return 0;
    const patchy = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 3) * Math.cos(z * 0.23 + Math.sin(x * 0.11) * 2);
    // Tufts encroach on the banks of the yard, with a bare working centre.
    const fringe = ss(yd,10,22) * ss(patchy,.41,.87) * .46;
    return Math.min(1, ss(yd,40,60) + Math.max(fringe,ss(yd,18,40)*patchy*.6));
  };
  const ground = buildGround({
    height: plain.height, core: 120, extent: 520, coreStep: 1.25, outerStep: 4,
    layer1: { id: 'desert-ground', albedo: '#5a4a3a', tile: 2.2 },
    layer2: { id: 'sand-dune', albedo: '#6f7849', tile: 2.4 },
    masks: {
      layer2: meadow,
      // ruts and the worn way to the ramp
      path: (x, z) => Math.max(1 - ss(Math.abs(x), 3, 8) * 1, 0) * (z < -halfW ? 1 - ss(-z - halfW, 30, 60) : 0),
      dirt: (x, z) => Math.abs(z) >= halfW + 4 || Math.abs(x) >= halfL + 4 ? 0 : 1 - ss(plain.yardDistance(x, z), 0.5, 4),
    },
  });
  tracks.bind(ground.material, 'yard');
  ground.mesh.userData.lightmapPlanar = { x0: -halfL - 25, z0: -halfW - 45, size: Math.max(2 * halfL + 50, 2 * halfW + 90) };
  stage.scene.add(ground.mesh);
  stage.addStatic(ground.mesh, { wear: false });
  jobs.push(ground.ready);
  addGrass(stage, { ground: ground.drawnHeight, density: (x, z) =>
    meadow(x,z) * 2.6 * (1 - ss(Math.max(tracks.at(x,z), tracks.at(x,z,'edge')), .05, .42)) });

  // ── the river: still water catching the sky (spec §2.7 water: Fresnel, sky reflection, depth tint, no sparkle) ──
  {
    const pts: number[] = [], idx: number[] = [];
    const N = 240;
    for (let i = 0; i <= N; i++) {
      const x = -1600 + (3200 * i) / N;
      const cz = -340 + 55 * Math.sin(x * 0.0062 + 0.7) + 24 * Math.sin(x * 0.017 + 2.1);
      pts.push(x, plain.waterY, cz - 26, x, plain.waterY, cz + 26);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1d2a2a, roughness: 0.06, metalness: 0, name: 'River water' }));
    water.name = 'River'; water.receiveShadow = true; water.userData.noCast = true; water.userData.dynamic = true;
    stage.scene.add(water);
  }

  // ── far layers: wooded rises, then soft hills ──
  const grass = new THREE.Color('#6f7849'), grove = new THREE.Color('#3f4a2e'), bank = new THREE.Color('#5a4a3a');
  addFarLayers(stage, {
    ...farLayout(stage, 410),
    height: (x, z) => {
      const t = ss(Math.hypot(x, z), 520, 860);
      const h = riverHills(x, z, -lift);
      return t === 1 ? h : THREE.MathUtils.lerp(plain.height(x, z), h, t);
    },
    eye: 1.6 - lift,
    color: (x, z, h, slope, out) => {
      // wooded: dark olive canopy with lighter meadow openings
      const wood = ss(Math.sin(x * 0.013 + Math.sin(z * 0.011) * 2) * Math.cos(z * 0.012), -0.2, 0.3);
      out.copy(grass).lerp(grove, ss(Math.hypot(x, z), 500, 850) * (0.55 + 0.4 * wood)).multiplyScalar(0.85 + 0.2 * Math.sin(x * 0.05 + z * 0.04));
      if (slope > 0.5) out.lerp(bank, 0.3);
      return out;
    },
  });

  // ── woodland in clumps with understorey, kept off the yard and the river ──
  const spots: TreeSpot[] = [];
  const forms: TreeForm[] = ['round', 'tall', 'spreading'];
  for (let c = 0; c < 110; c++) {
    const a = r() * Math.PI * 2, d = 70 + r() ** 1.3 * 380;
    const cx = Math.cos(a) * d * 1.3, cz = Math.sin(a) * d;
    const n = 3 + Math.floor(r() * 9), form = forms[Math.floor(r() * 3)]!;
    for (let k = 0; k < n; k++) {
      const x = cx + (r() - 0.5) * 34, z = cz + (r() - 0.5) * 30;
      if (plain.yardDistance(x, z) < 62 || plain.river(x, z) < 34 || Math.hypot(x, z) > 500) continue;
      spots.push({ x, z, form: r() < 0.75 ? form : forms[Math.floor(r() * 3)]!, scale: 0.8 + r() * 0.5, yaw: r() * 6.28 });
    }
  }
  const woods = buildWoodland(stage, { spots, ground: plain.height, fullWithin: (x, z) => plain.yardDistance(x, z) < 150 });
  ark.counts.trees = woods.count;

  // understorey: CC0 shrubs round the clumps, and reeds (shrub rows, tinted) at the river
  jobs.push((async () => {
    try {
      const [sh3, sh4] = await Promise.all([loadModel('/walks/assets/ph-shrub_03.glb'), loadModel('/walks/assets/ph-shrub_04.glb')]);
      const grp = new THREE.Group(); grp.name = 'Understorey';
      [sh3, sh4].forEach((src, si) => {
        src.scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          // a phone draws the nearest sixty of each: 220 were 1.75 million triangles, most of them specks in the haze
          const all = spots.filter((_, i) => i % 2 === si);
          const list = PHONE ? all.sort((a, b) => plain.yardDistance(a.x, a.z) - plain.yardDistance(b.x, b.z)).slice(0, 60) : all.slice(0, 220);
          const inst = new THREE.InstancedMesh(m.geometry, m.material as THREE.Material, list.length);
          conformModel(inst, '#5f6a42', 0.35);
          const mm = new THREE.Matrix4(), q = new THREE.Quaternion();
          list.forEach((s, i) => {
            const x = s.x + (r() - 0.5) * 8, z = s.z + (r() - 0.5) * 8;
            q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
            mm.compose(new THREE.Vector3(x, plain.height(x, z) - 0.05, z), q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.9 + r() * 0.8));
            inst.setMatrixAt(i, mm);
          });
          inst.castShadow = false;
          grp.add(inst);
        });
      });
      stage.scene.add(grp);
    } catch { /* optional dressing */ }
  })());

  // ── the yard (illustrative): timber stacks, a sawpit, two pitch cauldrons on fire pits with smoke, chips, stumps ──
  const timber = libraryMaterial('weathered-timber', { tile: 1, albedo: '#7b6753', roughness: [0.75, 0.9], name: 'Yard timber' });
  const fresh = libraryMaterial('cedar-wood', { tile: 0.9, albedo: '#9a7a58', roughness: [0.6, 0.75], name: 'Fresh-sawn timber' });
  const yard = new THREE.Group(); yard.name = 'Construction yard (illustrative)';
  const logGeo = new THREE.CylinderGeometry(0.28, 0.3, 9, 10); logGeo.rotateZ(Math.PI / 2);
  const plankGeo = new THREE.BoxGeometry(7, 0.08, 0.34);
  const ends: { x: number; z: number; yaw: number; side: number; logs: boolean }[] = [];
  const cuttingArea = (x: number, z: number, yaw: number, logs: boolean, length: number) => {
    tracks.dab('edge', x,z,length*.72,.92,logs ? 2.12 : 1.38);
    for (const side of [-1,1]) {
      const ex = x + side*length*.5*Math.cos(yaw), ez = z - side*length*.5*Math.sin(yaw);
      ends.push({ x: ex, z: ez, yaw, side, logs });
      tracks.dab('fines',ex+side*.84,ez,1.68,.78,1.08);
      tracks.stroke('wear',1.12,.68,[[ex+side*.6,ez],[ex+side*2,ez+2],[ex+side*3,-halfW-5.6]]);
    }
  };
  const addStack = (x: number, z: number, yaw: number, logs: boolean) => {
    const g = new THREE.Group();
    if (logs) {
      for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) {
        const m = new THREE.Mesh(logGeo, timber);
        m.position.set((r() - 0.5) * 0.4, 0.3 + row * 0.5, (i - (4 - row) / 2) * 0.6);
        g.add(m);
      }
    } else {
      for (let row = 0; row < 8; row++) for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(plankGeo, fresh);
        m.position.set((r() - 0.5) * 0.2, 0.08 + row * 0.1, (i - 1.5) * 0.4 + (row % 2) * 0.05);
        g.add(m);
      }
      for (const sx of [-2.8, 0, 2.8]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.8), timber); b.position.set(sx, 0.02, 0); g.add(b); }
    }
    cuttingArea(x,z,yaw,logs,logs ? 9 : 7);
    g.position.set(x, plain.height(x, z), z); g.rotation.y = yaw;
    yard.add(g);
  };
  const S = -halfW;   // the door side
  addStack(C(-38), S - 13, 0.08, true); addStack(C(-52), S - 16, -0.1, true); addStack(C(30), S - 12, 0.05, false);
  addStack(C(44), S - 14, -0.06, false);
  addStack(C(91), -19.6, 0.12, false);   // the first 10 m of stop 2, for scale addStack(C(-70), halfW + 12, 0.1, true); addStack(C(80), halfW + 13, 0, false);
  // the sawpit: a pit with a log on trestles over it (no figures in it: nobody within 6 m of a stop camera)
  {
    const x = C(64), z = S - 22, y = plain.height(x, z);
    cuttingArea(x,z,0,true,7.2);
    const pit = new THREE.Mesh(new THREE.BoxGeometry(6, 0.05, 1.6), new THREE.MeshStandardMaterial({ color: 0x241c15, roughness: 1 }));
    pit.position.set(x, y + 0.01, z); yard.add(pit);
    const log = new THREE.Mesh(logGeo, timber); log.position.set(x, y + 0.9, z); log.scale.set(0.8, 1, 1); yard.add(log);
    for (const sx of [-2.4, 2.4]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.8, 1.9), timber); t.position.set(x + sx, y + 0.4, z); yard.add(t);
    }
  }
  // The gangway starts 15 cubits beyond the hull. Two wheel lines bend
  // slightly apart where the loads turn, with narrower beam scores beyond.
  const foot = S - C(15);
  const lane: [number, number][] = [[-69,S-6],[-43,S-5],[-17,S-5.78],[0,foot],[22,S-5.56],[42,S-5.12],[63,S-6.5]];
  tracks.stroke('wear',2.45,.94,lane);
  tracks.stroke('wear',2.28,1,[[0,foot],[.24,foot-7],[-.34,foot-16],[.3,-62]]);
  for (const side of [-1,1]) {
    tracks.stroke('edge',.25,.94,lane.map(([x,z]) => [x,z+side*(.72+.11*Math.cos(x*.2))]));
    tracks.stroke('wet',.56,.66,[[side*.65,foot],[side*.84,foot-5],[side*.53,foot-13]]);
    tracks.stroke('edge',.21,.85,[[C(64)+side*4,S-22],[C(62)+side*4,S-18],[C(54)+side*4,S-10]]);
  }
  tracks.dab('wet',1,foot-.65,3.6,.77,2.43);
  // Broken pools in the wheel hollows alongside the nearest boards.
  const mud = stage.rng('yard mud');
  for (let i = 0; i < 48; i++) {
    const x = C(91) + (mud()-.5)*19;
    tracks.dab('wet', x, S-5.18+(i%2 ? .8 : -.76)+(mud()-.5)*.54, .35+mud()*1.15, .24+mud()*.48, .18+mud()*.43);
  }
  tracks.stroke('edge',.76,.81,[[-halfL,S-.48],[halfL,S-.48]]);
  // Chips thin away from each cut. Larger shards and bark collect at the
  // apex. Keep the established random stream for all later yard props.
  {
    const n = FOOTING.chips[stage.tier];
    const shaving = new THREE.BoxGeometry(.092,.012,.047);
    const vertices = shaving.attributes.position!;
    for (let i = 0; i < vertices.count; i++) {
      if (vertices.getX(i) > 0) vertices.setZ(i,vertices.getZ(i)*.57+.007);
      if (vertices.getY(i) > 0) vertices.setX(i,vertices.getX(i)*.88);
    }
    shaving.computeVertexNormals();
    const inst = new THREE.InstancedMesh(shaving, fresh, n);
    const corner = new THREE.Vector3();
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), scale = new THREE.Vector3();
    const angle = new THREE.Euler(), tint = new THREE.Color();
    const chip = stage.rng('cut ends');
    for (let i = 0; i < n; i++) {
      const end = ends[i % ends.length]!;
      const d = .16 + chip()**2 * 2.75, spread = (chip()-.5)*(.98+d*.96);
      const x = end.x + end.side*d*Math.cos(end.yaw) + spread*Math.sin(end.yaw);
      const z = end.z - end.side*d*Math.sin(end.yaw) + spread*Math.cos(end.yaw);
      const pile = Math.max(0,1-d*.77-Math.abs(spread)*.72);
      const bark = end.logs && chip() < .47;
      q.setFromEuler(angle.set((chip()-.5)*.48,chip()*Math.PI,(chip()-.5)*(.3+pile*.96)));
      scale.set((.5+chip()*1.65)*(bark ? 1.62 : 1), .54+chip()*1.24+pile*1.6, .48+chip()*.9);
      // Lean the deeper chips into the heap. Seat the lowest corner on the
      // actual yard triangle, including when the chip straddles a rut.
      mm.compose(p.set(x,0,z),q,scale);
      let y = -Infinity;
      for (const u of [-.046,.046]) for (const v of [-.0235,.0235]) {
        corner.set(u,-.006,u > 0 ? v*.57+.007 : v).applyMatrix4(mm);
        y = Math.max(y,ground.drawnHeight(corner.x,corner.z)-corner.y);
      }
      inst.setMatrixAt(i,mm.setPosition(x,y-.001,z));
      tracks.dab('edge',x,z,.14,.54);
      inst.setColorAt(i,bark ? tint.setRGB(.32,.24,.18) : tint.setScalar(.78+chip()*.47));
    }
    for (let i = 0; i < 900*7; i++) r(); // original batch consumed seven samples per chip
    inst.name = 'Adze chips and bark';
    inst.castShadow = false; inst.userData.noCast = true;
    inst.userData.dynamic = true; inst.userData.bakeIgnore = true;
    yard.add(inst);
  }
  stage.scene.add(yard);
  yard.traverse((o) => { o.userData.noLightmap = true; });   // small props: IBL + contact AO, not atlas space
  stage.addStatic(yard);

  // the cauldrons: CC0 fire pits, a pitch pot on each, a real fire and its smoke
  const cauldrons = [new THREE.Vector3(C(-20), 0, S - 18), new THREE.Vector3(C(14), 0, S - 26)];
  for (const p of cauldrons) p.y = plain.height(p.x, p.z);
  jobs.push((async () => {
    try {
      const pitSrc = await loadModel('/walks/assets/ph-stone_fire_pit.glb');
      const pot = new THREE.LatheGeometry([[0, 0], [0.35, 0.02], [0.5, 0.2], [0.55, 0.5], [0.5, 0.7], [0.52, 0.74], [0.48, 0.74]].map(([a, b]) => new THREE.Vector2(a!, b!)), 20);
      const potMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.45, metalness: 0.6, name: 'Pitch pot' });
      for (const p of cauldrons) {
        const pit = pitSrc.scene.clone(true);
        conformModel(pit, '#7a6e62', 0.4);
        const box = new THREE.Box3().setFromObject(pit);
        pit.scale.setScalar(1.3 / Math.max(box.max.x - box.min.x, 1e-3));
        pit.position.copy(p);
        stage.scene.add(pit);
        const potMesh = new THREE.Mesh(pot, potMat); potMesh.position.copy(p).add(new THREE.Vector3(0, 0.32, 0)); potMesh.castShadow = true;
        stage.scene.add(potMesh);
      }
      stage.markShadowsDirty();
    } catch { /* optional dressing */ }
  })());
  for (const p of cauldrons) addFire(stage, { position: p.clone().add(new THREE.Vector3(0, 0.15, 0)), size: 0.55, intensity: 5, distance: 7, name: 'Pitch fire' });
  addSmoke(stage, { sources: cauldrons.map((p) => p.clone().add(new THREE.Vector3(0, 1.1, 0))), height: 13, puffs: 18, width: 1.1, opacity: 0.22, shear: [0.18, 0.05], color: 0x8f8a84 });
  // stumps, a felled trunk and brushwood where the timber came from
  jobs.push((async () => {
    try {
      const [stump, trunk, branches] = await Promise.all([loadModel('/walks/assets/ph-tree_stump_01.glb'), loadModel('/walks/assets/ph-dead_tree_trunk.glb'), loadModel('/walks/assets/ph-dry_branches_medium_01.glb')]);
      const put = (src: { scene: THREE.Group }, x: number, z: number, yaw: number, size: number) => {
        const o = src.scene.clone(true); conformModel(o, '#6e5c48', 0.35);
        const b = new THREE.Box3().setFromObject(o); o.scale.setScalar(size / Math.max(b.max.x - b.min.x, b.max.z - b.min.z, 1e-3));
        o.position.set(x, plain.height(x, z), z); o.rotation.y = yaw; stage.scene.add(o);
      };
      for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 70 + r() * 40; put(stump, Math.cos(a) * d * 1.4, Math.sin(a) * d, r() * 6.28, 0.9 + r() * 0.5); }
      put(trunk, C(-95), S - 30, 0.4, 7); put(trunk, C(110), halfW + 24, -0.2, 6);
      for (let i = 0; i < 6; i++) put(branches, C(-60 + i * 25), S - 30 - r() * 10, r() * 6.28, 2.2);
      stage.markShadowsDirty();
    } catch { /* optional dressing */ }
  })());

  // ── lamps: their light is in the bake (pools receding down the nave); a live light on the nearest few for flicker ──
  for (const p of ark.anchors.lamps) {
    stage.bakeLamps.push({ position: p.clone(), intensity: 14, color: new THREE.Color('#ffb46b') });
    addLamp(stage, { position: p.clone(), intensity: 2.5, distance: 10 });
  }
  // ── daylight through the real openings: the door, and the light opening at the east end, down the nave ──
  // Shaft volumes are off in every walk for 1.0 (owner's ruling 2026-11-23: no light-beam forms anywhere); the sun patches
  // on floors and walls through the real openings are the shadows' own work and stay.
  // The real openings, at their inner faces: the door, and Gen 6:16's light opening — the 1-cubit band under the eaves
  // along both long sides (the end walls are solid; the old shaft's "east opening" was drawn through a wall).
  {
    const inner = halfW - C(1) - C(0.14);
    const d = ark.anchors.doorOpening;
    stage.registerOpening('door', d.map((p) => new THREE.Vector3(p.x, p.y, -inner)));
    const yb = ark.anchors.lightOpeningEast[0]!.y, yt = ark.anchors.lightOpeningEast[2]!.y;
    for (const sz of [-1, 1]) for (let k = 0; k < 4; k++) {
      const x0 = -halfL + C(4) + k * (2 * halfL - C(8)) / 4, x1 = x0 + (2 * halfL - C(8)) / 4 - C(2);
      stage.registerOpening(`light band ${sz < 0 ? 'S' : 'N'}${k + 1}`, [new THREE.Vector3(x0, yb, sz * inner), new THREE.Vector3(x1, yb, sz * inner), new THREE.Vector3(x1, yt, sz * inner), new THREE.Vector3(x0, yt, sz * inner)]);
    }
  }
  // mist and midges over the meadow at dawn; straw dust in the lower deck
  addMotes(stage, { kind: 'midges', centre: new THREE.Vector3(C(-60), plain.height(C(-60), S - 40) + 1.4, S - 40), size: new THREE.Vector3(6, 2, 6), count: 40 });
  addMotes(stage, { kind: 'dust', centre: new THREE.Vector3(0, C(5), 0), size: new THREE.Vector3(2 * halfL, C(8), 2 * halfW - 4), count: 160 });

  // ── ambient life the text gives: doves and the raven, oxen chewing, a goat by the ramp ──
  addBirds(stage, { kind: 'dove', count: 3, centre: new THREE.Vector3(C(-40), 0, 0), radius: 90, height: 28 });
  addBirds(stage, { kind: 'raven', count: 1, centre: new THREE.Vector3(C(60), 0, C(20)), radius: 120, height: 45 });
  jobs.push(addAnimals(stage, {
    url: '/walks/assets/qt-ox.glb', height: 1.45, tint: '#7a6450', tintAmount: 0.25, clips: ['Eating', 'Idle'], name: 'Oxen in a stall',
    spots: [{ x: C(-112), y: C(0.5), z: C(-6), yaw: Math.PI / 2 }, { x: C(-112), y: C(0.5), z: C(-12), yaw: Math.PI / 2 + 0.2 }],
  }));
  jobs.push(addAnimals(stage, {
    url: '/walks/assets/qt-donkey.glb', height: 1.3, tint: '#7b6753', tintAmount: 1, clips: ['Idle', 'Eating'], ground: plain.height, name: 'Ass by the ramp',
    // full tint (a 0.6 lerp left the light texture near white at stop 3) and 15 m from stop 3's camera, not 7.8
    spots: [{ x: C(26), z: S - C(16), yaw: 0.4 }],
  }));

  // ── storm: puddles in the ruts that catch the sky ──
  const puddles = new THREE.Group(); puddles.name = 'Puddles (storm)'; puddles.visible = false;
  {
    const pm = new THREE.MeshStandardMaterial({ color: 0x101315, roughness: 0.16, metalness: 0, transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (let i = 0; i < 26; i++) {
      const x = (r() - 0.5) * 2 * halfL, z = S - 2 - r() * 26;
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.5 + r() * 1.4, 18), pm);
      m.rotation.x = -Math.PI / 2; m.scale.set(1 + r() * 2.5, 1, 1); m.rotation.z = r() * 0.4;
      m.position.set(x, plain.height(x, z) + 0.015, z);
      puddles.add(m);
    }
  }
  stage.scene.add(puddles);

  return {
    ready: Promise.all(jobs),
    plain,
    // storm puddles are off for 1.0 (art review: a flat white oval far off, a navy disc underfoot)
    setStorm(on: boolean) { void on; puddles.visible = false; },
  };
}
