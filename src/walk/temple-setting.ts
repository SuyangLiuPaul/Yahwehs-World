import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildJerusalemOuterRing, buildJerusalemTerrain, jerusalemGroundMaterial, localNatural, PALACE_FRAME, smoothstep, TEMPLE_FRAME, naturalCubits } from './jerusalem-terrain';
import { masonryMaterial } from './jerusalem-masonry';
import { libraryMaterial } from './library/materials.ts';
import { massingParts, plasterMaterial } from './jerusalem-surfaces';
import { buildTrees, type TreeSpot } from './jerusalem-flora';
import { type FigureSpec } from './robed-figures';
import { RigCrowd } from './rig-crowd.ts';
import { rand } from './jerusalem-terrain';
import { buildHillDress } from './hill-dress.ts';

// Solomon's temple on the Jerusalem hills (walks spec §3.2 MUST 1; SHOULD figures) — the setting, in metres:
//   • the ground is the shared hill (jerusalem-terrain.ts) in the temple's frame — Moriah a rounded summit, levelled
//     for the court and dropping away from its paving on every side, the road coming up the south ridge;
//   • the palace precinct's massing south of the court at the palace walk's own coordinates (so the two agree), and
//     the City of David's roofs beyond;
//   • olive terraces (the foreground of stop 1);
//   • people: priests in white at the altar and lavers, Levites on the porch steps, worshippers in the court — all ≥ 8 m
//     from a tour camera, nobody inside the house;
//   • the sea's twelve oxen in the authored cast-bronze form (public/models/walks-b/ox.glb), placed where the coded
//     ones stood (four threes facing the quarters, 1 Kgs 7:25).

export interface TempleGround { heightAt: (x: number, z: number) => number; group: THREE.Group }

/** The ground and its dressing; summitHalf* in metres. */
export function buildTempleGround(cubit: number, summitHalfX: number, summitHalfZ: number, phone: boolean): TempleGround {
  const c = cubit;
  const SUMMIT = -0.06;
  const nat = (x: number, z: number) => localNatural(TEMPLE_FRAME, x / c, z / c) * c;
  // The road up: from the summit's south-east shoulder down the south ridge (as before), now onto the real hill.
  const AX = summitHalfX - 6, AZ = -summitHalfZ;
  const BX = summitHalfX + 12, BZ = -summitHalfZ - 96;
  const RX = BX - AX, RZ = BZ - AZ, RLEN2 = RX * RX + RZ * RZ;
  const ROAD_HALF = 5.5, ROAD_EDGE = 11;
  const endY = nat(BX, BZ);
  const heightAt = (x: number, z: number): number => {
    const dx = Math.max(0, Math.abs(x) - summitHalfX), dz = Math.max(0, Math.abs(z) - summitHalfZ);
    if (dx === 0 && dz === 0) return SUMMIT;
    const d = Math.hypot(dx, dz);
    const n = nat(x, z);
    // a retaining edge: at least 1.6 m down within 6 m of the paving, then the hill
    const edge = SUMMIT - 1.6 * smoothstep(0, 6, d) - d * 0.1;
    let h = THREE.MathUtils.lerp(Math.min(n, edge), n, smoothstep(30, 70, d));
    const t = THREE.MathUtils.clamp(((x - AX) * RX + (z - AZ) * RZ) / RLEN2, 0, 1);
    const off = Math.hypot(x - (AX + RX * t), z - (AZ + RZ * t));
    if (off < ROAD_EDGE) {
      const surface = SUMMIT + (endY - SUMMIT) * t;
      const blend = 1 - smoothstep(ROAD_HALF, ROAD_EDGE, off);
      h = THREE.MathUtils.lerp(h, surface, blend * (t < 0.98 ? 1 : 0.5));
    }
    return h;
  };
  const group = new THREE.Group();
  group.name = 'Mount Moriah on the Jerusalem hills (illustrative ground)';
  const mat = jerusalemGroundMaterial(() => c, true);
  const toNeh = (x: number, z: number): [number, number] => [x / c + TEMPLE_FRAME.ox, z / c + TEMPLE_FRAME.oz];
  const near = buildJerusalemTerrain({ size: 420, seg: phone ? 170 : 300, cx: 0, cz: -40, heightAt, toNeh, unitsPerCubit: c }, mat);
  // the planar ground bake covers the summit and its first fall (bake-walk.mjs; render/lightmap.ts planarTarget)
  near.mesh.userData.lightmapPlanar = { x0: -100, z0: -110, size: 200 };
  group.add(near.mesh);
  // The ring only bridges the near grid to the far cards (addJerusalemFar, from 520 m out); beyond that the hills are cards.
  group.add(buildJerusalemOuterRing({ size: 1150, inner: 420, cx: 0, cz: -40, seg: 64, heightAt: (x, z) => (Math.abs(x) < 210 && Math.abs(z + 40) < 210 ? heightAt(x, z) : nat(x, z)), toNeh, unitsPerCubit: c }, mat));

  // The palace precinct south of the court, at the palace walk's coordinates (its court centre is 222 cubits south
  // of the house): massing only — court wall, the House of the Forest, the Porch of Pillars, the hall of the throne.
  {
    const stone = masonryMaterial({ kind: 'sawn', color: '#d8cdb6', course: 1.35, len: [2.2, 3.8] }, () => c);   // a step down from the house's white (review 2.6)
    const roof = plasterMaterial('#d8cdb6', () => c);
    const oz = (PALACE_FRAME.oz - TEMPLE_FRAME.oz) * c;          // −222 c
    const py = (naturalCubits(PALACE_FRAME.ox, PALACE_FRAME.oz) - TEMPLE_FRAME.level) * c;
    const box = (x: number, z: number, w: number, d: number, h: number, m: THREE.Material, y0 = py) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w * c, h * c, d * c), m);
      b.position.set(x * c, y0 + (h * c) / 2, oz + z * c);
      b.castShadow = true; b.receiveShadow = true;
      group.add(b);
    };
    box(0, 0, 184, 244, 1.0, roof, py - 2.0 * c);        // the court's paved level
    for (const [x, z, w, d] of [[-91, 0, 2.6, 244], [91, 0, 2.6, 244], [0, -121, 184, 2.6], [0, 121, 184, 2.6]] as const) box(x, z, w, d, 5.2, stone);
    // Masonry with a plinth, cornice, parapet and window reveals (massingParts), not bare boxes
    const timber = new THREE.MeshStandardMaterial({ color: '#7a5636', roughness: .85, metalness: 0, name: 'Palace precinct shutters' });
    const block = (x: number, z: number, w: number, d: number, h: number) => {
      for (const p of massingParts(w, h, d)) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(p.w * c, p.h * c, p.d * c), p.finish === 'timber' ? timber : p.finish === 'roof' ? roof : stone);
        m.name = `Palace precinct · ${p.name}`;
        m.position.set((x + p.x) * c, py + p.y * c + (p.h * c) / 2, oz + (z + p.z) * c);
        m.castShadow = true; m.receiveShadow = true;
        group.add(m);
      }
    };
    block(0, -70, 100, 50, 31.2); block(0, -21, 50, 30, 20); block(0, 26, 41, 36.4, 26.4);
  }

  // Olive terraces on the south and east slopes (stop 1 looks up through them).
  const trees: TreeSpot[] = [];
  let sd = 3;
  for (let k = 0; k < 220; k++) {
    const x = 40 + rand(k * 3) * 160, z = -40 - rand(k * 3 + 1) * 200;
    if (Math.abs(x) < summitHalfX + 8 && Math.abs(z) < summitHalfZ + 8) continue;
    const t = THREE.MathUtils.clamp(((x - AX) * RX + (z - AZ) * RZ) / RLEN2, 0, 1);
    if (Math.hypot(x - (AX + RX * t), z - (AZ + RZ * t)) < 13) continue;
    if (Math.hypot(x - 161 * c, z + 247 * c) < 11) continue;   // not on top of stop 1's camera (its foreground olives are placed below)
    trees.push({ x, y: heightAt(x, z), z, species: rand(k * 7) < 0.85 ? 'olive' : 'fig', seed: sd++ });
  }
  {
    // Stop 1's foreground: olives to either side of the line of sight. (The terrace-wall pieces across the view read as
    // loose floating ashlar stacks — art review 2.5 — and are gone.)
    const cx = 161 * c, cz = -247 * c;
    const fwd = new THREE.Vector2(-cx, -cz).normalize(), side = new THREE.Vector2(fwd.y, -fwd.x);
    const yaw = Math.atan2(-side.y, side.x);
    void yaw;
    for (const [f, sd2, sc] of [[15, 12, 1.1], [17, -13, 1.0], [26, 18, 1.0], [30, -20, 1.1]] as const) {
      const x = cx + fwd.x * f + side.x * sd2, z = cz + fwd.y * f + side.y * sd2;
      trees.push({ x, y: heightAt(x, z), z, species: 'olive', scale: sc, seed: sd++ });
    }
  }
  // thorn scrub on the slopes
  for (let k = 0; k < (phone ? 90 : 200); k++) {
    const x = -220 + rand(k * 11) * 440, z = -260 + rand(k * 11 + 1) * 400;
    if (Math.abs(x) < summitHalfX + 10 && Math.abs(z) < summitHalfZ + 10) continue;
    trees.push({ x, y: heightAt(x, z), z, species: 'thorn', scale: 0.8 + rand(k) * 0.7, seed: sd++ });
  }
  group.add(buildTrees(trees, { phone }));
  // terraces, stones and scrub, clear of the court, the road, the palace precinct and stop 1's eye
  const pz = (PALACE_FRAME.oz - TEMPLE_FRAME.oz) * c;
  group.add(buildHillDress({ heightAt: near.drawnHeight, cx: 0, cz: -40, hx: 205, hz: 205, u: 1, phone, clear: (x, z) => {
    if (Math.abs(x) < summitHalfX + 7 && Math.abs(z) < summitHalfZ + 7) return false;
    if (Math.abs(x) < 97 * c && Math.abs(z - pz) < 127 * c) return false;
    const t = THREE.MathUtils.clamp(((x - AX) * RX + (z - AZ) * RZ) / RLEN2, 0, 1);
    return Math.hypot(x - (AX + RX * t), z - (AZ + RZ * t)) > 7.5 && Math.hypot(x - 161 * c, z + 247 * c) > 5;
  } }));
  return { heightAt: near.drawnHeight, group };
}

/** People in the court (metres, the temple's frame). `cameras` are tour-stop eyes: nobody within 4.2 m of one (spec ≥ 4 m). */
export function buildTempleLife(cubit: number, phone: boolean, cameras: { x: number; z: number }[], seaPos: THREE.Vector3, altarPos: THREE.Vector3): RigCrowd {
  const c = cubit;
  const specs: FigureSpec[] = [];
  let seed = 900;
  const clear = (x: number, z: number) => cameras.every((p) => Math.hypot(p.x - x, p.z - z) > 4.2);
  const add = (f: Omit<FigureSpec, 'seed'>) => { if (clear(f.x, f.z)) specs.push({ ...f, seed: seed++ }); };
  // priests at the altar (alive, calm; no slaughter) and at the lavers and the sea
  for (let k = 0; k < 6; k++) add({ x: altarPos.x + (k % 3 - 1) * 2.2, y: 0, z: altarPos.z + (k < 3 ? -8 : 8) * c, yaw: k < 3 ? Math.PI : 0, action: k % 2 ? 'stand' : 'pray', kind: 'priest' });
  for (let k = 0; k < 3; k++) add({ x: seaPos.x - 3 + k * 1.6, y: 0, z: seaPos.z + 6, yaw: Math.PI, action: k === 1 ? 'water-jar' : 'stand', kind: 'priest', props: k === 1 ? ['jar'] : [] });
  // Levites on the porch steps (east front x ≈ 41 c), singers among them
  for (let k = 0; k < 6; k++) add({ x: 43.5 * c + (k % 2) * 0.8, y: 0.25 + (k % 2) * 0.2, z: (k - 2.5) * 1.6, yaw: -Math.PI / 2, action: k % 3 === 0 ? 'lyre' : 'sing', kind: 'levite', props: k % 3 === 0 ? ['lyre'] : [] });
  // worshippers in the court: groups facing the house, a few walking
  const N = phone ? 40 : 80;
  for (let k = 0; k < N; k++) {
    const x = (40 + rand(k * 3) * 30) * c, z = (rand(k * 3 + 1) - 0.5) * 70 * c;
    if (Math.abs(z) < 12 * c && x < 50 * c) continue;     // keep the way to the porch open
    if (Math.abs(z - altarPos.z) < 10 * c && Math.abs(x - altarPos.x) < 12 * c) continue;
    const kind = rand(k * 5) < 0.45 ? 'woman' : rand(k * 7) < 0.15 ? 'elder' : 'man';
    add({ x, y: 0, z, yaw: -Math.PI / 2 + (rand(k) - 0.5) * 0.4, action: k % 6 === 0 ? 'pray' : 'listen', kind, ...(k % 5 === 0 ? { to: [x - 6 * c, 0, z + 4 * c] as [number, number, number], action: 'walk' as const } : {}) });
  }
  // no robed figure within 10 m of any tour camera or the review's free views S-A, S-B (art review 3.1)
  const keepClear = [...cameras, { x: 3 * cubit, z: -20.5 * cubit }, { x: 68 * cubit, z: -34 * cubit }];
  return new RigCrowd(specs, { unitsPerMetre: 1, phone, animateRadius: phone ? 60 : 200, keepClear, minClear: 10, cell: 60, poses: phone ? 2 : 3 });
}

/** the zebu the sea's oxen are cast from: its file, and its measures in the file's own units (it stands facing -z, its middle at the origin) */
export const SEA_OX = { url: '/models/ox.glb', height: 0.7041, length: 0.9807, hump: 0.9 } as const;
/** the zebu's place in a coded ox's own frame (that one faces +x, on y = 0, its back at 0.86): feet on the ground, turned to face +x, its horn tips `SEA_OX.hump` high (the hump a little under: about the coded back) */
export function seaOxLocal(minY: number): THREE.Matrix4 {
  const k = SEA_OX.hump / SEA_OX.height;
  return new THREE.Matrix4().compose(new THREE.Vector3(0, -minY * k, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), new THREE.Vector3(k, k, k));
}

/** Three abreast to each cardinal side. At this scale the zebu spans 1.11 cubits
 * across the shoulders. The side pair steps back to follow the circular rim. */
export function seaOxPose(i: number, cubit: number) {
  const lane = i%3-1, tangent = lane*1.38, radius = 4.38;
  const ahead = Math.sqrt(radius*radius-tangent*tangent);
  const yaw = Math.floor(i/3)*Math.PI/2;
  const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);
  const position = new THREE.Vector3(ahead,0,tangent).multiplyScalar(cubit).applyQuaternion(rotation);
  return new THREE.Matrix4().compose(position,rotation,new THREE.Vector3(2.29,2.29,2.29).multiplyScalar(cubit));
}

/** The first mesh of a file as form only: positions and normals in metres as floats, with every node's transform applied. The app and the site ship the
 *  smaller copy of the zebu (public/lite), whose vertices are quantized integers and whose size stands on its node: read raw, it failed the measure below
 *  and the crude fallback sculpt stood under the Sea in every shipped build until 2026-12-22 (tests/gallery/sea-oxen.test.ts reads both files). */
export function castForm(scene: THREE.Object3D): THREE.BufferGeometry | null {
  scene.updateMatrixWorld(true);
  let found: THREE.Mesh | null = null;
  scene.traverse((o) => { if (!found && (o as THREE.Mesh).isMesh) found = o as THREE.Mesh; });
  const mesh = found as THREE.Mesh | null;
  if (!mesh?.geometry.attributes.position) return null;
  const src = mesh.geometry, geo = new THREE.BufferGeometry(), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (const name of ['position', 'normal'] as const) {
    const at = src.attributes[name]; if (!at) continue;
    const out = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i); if (name === 'position') v.applyMatrix4(mesh.matrixWorld); else v.applyNormalMatrix(nm); v.toArray(out, i * 3); }
    geo.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  if (src.index) geo.setIndex(src.index);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}

/** Swap the sea's coded oxen for the authored cast-bronze form, same twelve transforms (four threes, 1 Kgs 7:25). */
export function swapSeaOxen(sea: THREE.Object3D, oxScale: number, bronze: THREE.Material): Promise<boolean> {
  const coded = sea.children.filter(ch => ch.type === 'Group' && Math.abs(ch.scale.x - oxScale) < 1e-6);
  if (coded.length !== 12) return Promise.resolve(false);
  const spots = coded.map((ch,i) => {
    const pose = seaOxPose(i, oxScale / 1.55);
    pose.decompose(ch.position,ch.quaternion,ch.scale);
    return pose;
  });
  const place = (geo: THREE.BufferGeometry, local: THREE.Matrix4, mat: THREE.Material, name: string) => {
    const mesh = new THREE.InstancedMesh(geo, mat, 12);
    spots.forEach((m, i) => mesh.setMatrixAt(i, m.clone().multiply(local)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.name = name;
    mesh.computeBoundingSphere();
    sea.add(mesh);
    for (const o of coded) o.visible = false;
    return true;
  };
  const first = (gltf: { scene: THREE.Object3D }) => castForm(gltf.scene);
  // Round 6 step 16 (P1-11; models-r4 plan section 1): the twelve are the project's own realistic zebu (public/models/ox.glb, the breed the ark shows:
  // humped, short upward horns, dewlap, standing square), read as form only (no texture) and cast in the Sea's own bronze, so bowl and oxen are one
  // casting (1 Kgs 7:23-25). The script-built sculpt (tube legs, cone snout) is the fallback, and the coded oxen behind it.
  return new GLTFLoader().loadAsync(SEA_OX.url).then((gltf) => {
    const src = first(gltf);
    if (!src || !src.attributes.position) throw Error('no mesh in ' + SEA_OX.url);
    const geo = src;
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    if (Math.abs((box.max.y - box.min.y) - SEA_OX.height) > 0.02 || Math.abs((box.max.z - box.min.z) - SEA_OX.length) > 0.03) throw Error(SEA_OX.url + ' is not the figure these measures were taken from');
    return place(geo, seaOxLocal(box.min.y), bronze, 'The sea’s twelve oxen (the project’s zebu in the sea’s own cast bronze; count and arrangement from 1 Kgs 7:25)');
  }).catch((e: unknown) => {
    console.warn('sea oxen: the zebu was not loaded, trying the sculpt', e);
    return new GLTFLoader().loadAsync('/models/walks-b/ox.glb').then((gltf) => {
    const geo = first(gltf);
    if (!geo) return false;
    // The coded ox faces +x with its back at 0.86 (unit); the sculpt faces +z, hump at 1.0 → turn +90° and scale.
    const local = new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), new THREE.Vector3(0.9, 0.9, 0.9));
    // Their own burnished bronze, F0 linear (0.72, 0.45, 0.22): the authored ox has no UVs
    const oxBronze = libraryMaterial('bronze', { tile: 0.45, albedo: '#b08b58', metalness: 1, roughness: [0.48, 0.65], normalScale: 0.35, name: 'Bronze oxen' });
    return place(geo, local, oxBronze, 'The sea’s twelve oxen (authored form; count and arrangement from 1 Kgs 7:25)');
    });
  }).catch((e: unknown) => { console.warn('sea oxen: sculpt not loaded, keeping the coded oxen', e); return false; });
}
