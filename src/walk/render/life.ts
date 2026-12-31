// Ambient life (walks spec §2.8; owner's addendum #6): a few small living things per walk, never busy, never in sync.
//
//  · addBirds: 3–10 instanced two-triangle birds (doves, ravens, swallows) on slow seeded loops; wings flap in the
//    vertex shader; a bird never comes within 20 m of the camera (its loop is pushed out). No model needed.
//  · addAnimals: CC0 / project models (sheep, donkey, ox …) with an idle state machine of 2–4 clips and seeded dwell
//    times of 4–15 s, crossfaded, ±5 % scale, per-copy tint, so no two loop together and a review shot is repeatable.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { Stage } from './stage.ts';

let loader: GLTFLoader | null = null;
export function gltfLoader() {
  if (!loader) { loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); }
  return loader;
}
const cache = new Map<string, Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>>();
export function loadModel(url: string) {
  if (!cache.has(url)) cache.set(url, gltfLoader().loadAsync(url).then(async (g) => {
    // simpler triangle lists over the same vertices, packed beside the first one (scripts/pack-cast.mjs)
    const jobs: Promise<unknown>[] = [];
    g.scene.traverse((o) => { const lods = o.userData.lods as number[] | undefined; if (lods?.length) jobs.push(Promise.all(lods.map((i) => g.parser.getDependency('accessor', i))).then((l) => { (o as THREE.Mesh).geometry.userData.lodIndex = l; })); });
    await Promise.all(jobs);
    return { scene: g.scene, animations: g.animations };
  }));
  return cache.get(url)!;
}

/** Clamp metalness on materials without a metalness map (handoff/13: Meshy/Quaternius exports arrive at metalness 1),
 *  pull albedo toward a palette swatch, and flatten baked-in light at 30 % (spec §2.0). */
export function conformModel(root: THREE.Object3D, tint?: THREE.ColorRepresentation, amount = 0.5) {
  const t = tint !== undefined ? new THREE.Color(tint) : null;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    m.material = mats.map((src) => {
      const original = src as THREE.MeshStandardMaterial;
      // Some CC0 flocks arrive with unlit materials: cloning preserves that
      // and made wool a flat white card. Preserve their maps on a lit surface.
      const mat = original.isMeshStandardMaterial ? original.clone() : new THREE.MeshStandardMaterial({
        color: original.color?.clone() ?? new THREE.Color('#cfc6b2'), map: original.map,
        side: original.side, transparent: original.transparent, opacity: original.opacity,
        alphaTest: original.alphaTest, roughness: 0.85,
      });
      if (!mat.metalnessMap) mat.metalness = Math.min(mat.metalness ?? 0, 0.05);
      mat.roughness = Math.max(mat.roughness ?? 0.8, 0.55);
      if (t) mat.color.lerp(t, amount);
      if (mat.emissive) mat.emissive.setRGB(0, 0, 0);
      return mat;
    }) as unknown as THREE.Material;
    if ((m.material as unknown as THREE.Material[]).length === 1) m.material = (m.material as unknown as THREE.Material[])[0]!;
  });
}

export interface AnimalSpot { x: number; y?: number; z: number; yaw?: number }
export interface AnimalOptions {
  url: string;
  spots: AnimalSpot[];
  /** clips to cycle through, by name; missing names are skipped */
  clips?: string[];
  /** metres the model's height is scaled to (by bounding box at rest) */
  height?: number;
  tint?: THREE.ColorRepresentation;
  tintAmount?: number;
  /** ground height function */
  ground?: (x: number, z: number) => number;
  name?: string;
}

export async function addAnimals(stage: Stage, o: AnimalOptions): Promise<THREE.Group> {
  const group = new THREE.Group(); group.name = o.name ?? `Animals (${o.url})`;
  stage.scene.add(group);
  let src: { scene: THREE.Group; animations: THREE.AnimationClip[] };
  try { src = await loadModel(o.url); } catch { return group; }
  const r = stage.rng(group.name);
  const box = new THREE.Box3().setFromObject(src.scene);
  const baseScale = o.height ? o.height / Math.max(box.max.y - box.min.y, 1e-3) : 1;
  const clips = (o.clips ?? src.animations.map((c) => c.name)).map((n) => src.animations.find((c) => c.name === n || c.name.endsWith('|' + n) || c.name.toLowerCase().includes(n.toLowerCase()))).filter(Boolean) as THREE.AnimationClip[];
  const herd: { mixer: THREE.AnimationMixer; actions: THREE.AnimationAction[]; current: number; next: number }[] = [];
  for (const s of o.spots) {
    const inst = cloneSkinned(src.scene) as THREE.Group;
    conformModel(inst, o.tint, o.tintAmount ?? 0.35);
    const k = baseScale * (0.95 + r() * 0.1);
    inst.scale.setScalar(k);
    inst.position.set(s.x, s.y ?? o.ground?.(s.x, s.z) ?? 0, s.z);
    inst.rotation.y = s.yaw ?? r() * Math.PI * 2;
    group.add(inst);
    if (clips.length) {
      const mixer = new THREE.AnimationMixer(inst);
      const actions = clips.map((c) => mixer.clipAction(c));
      const first = Math.floor(r() * actions.length);
      actions[first]!.play();
      actions[first]!.time = r() * clips[first]!.duration;
      mixer.timeScale = 0.9 + r() * 0.2;
      herd.push({ mixer, actions, current: first, next: 4 + r() * 11 });
    }
  }
  stage.addDynamic(group);
  group.userData.radius = 30;
  stage.onFrame((dt) => {
    for (const h of herd) {
      h.mixer.update(dt);
      h.next -= dt;
      if (h.next <= 0 && h.actions.length > 1) {
        const nxt = (h.current + 1 + Math.floor(r() * (h.actions.length - 1))) % h.actions.length;
        h.actions[nxt]!.reset().play();
        h.actions[h.current]!.crossFadeTo(h.actions[nxt]!, 0.5, false);
        h.current = nxt;
        h.next = 4 + r() * 11;
      }
    }
  });
  // a review shot: put each one at its seeded moment and hold
  stage.onShot((t) => { for (const h of herd) h.mixer.setTime(t + h.next); });
  return group;
}

export type BirdKind = 'dove' | 'raven' | 'swallow';
export interface BirdOptions { kind: BirdKind; count: number; centre: THREE.Vector3; radius: number; height: number; avoid?: number }

export function addBirds(stage: Stage, o: BirdOptions): THREE.InstancedMesh {
  const span = o.kind === 'swallow' ? 0.32 : o.kind === 'raven' ? 1.0 : 0.62;
  const g = new THREE.BufferGeometry();
  // Narrow body and swept wings: the old two triangles made a bright diamond
  // against a wall/terrace. Keep the same flock, span and flight paths.
  const outline = [
    [0,-.35,0],[-.06,0,0],[0,.28,0], [0,-.35,0],[0,.28,0],[.06,0,0],
    [-.03,-.08,0],[-.5,-.12,1],[-.22,.1,.45], [-.03,-.08,0],[-.22,.1,.45],[-.04,.06,0],
    [.03,-.08,0],[.22,.1,.45],[.5,-.12,1], [.03,-.08,0],[.04,.06,0],[.22,.1,.45],
  ];
  g.setAttribute('position', new THREE.Float32BufferAttribute(outline.flatMap(([x,z]) => [x!*span,0,z!*span]),3));
  g.setAttribute('wing', new THREE.Float32BufferAttribute(outline.map((v) => v[2]!),1));
  g.computeVertexNormals();
  const color = o.kind === 'raven' ? 0x302921 : o.kind === 'swallow' ? 0x363a3d : 0x999389;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide });
  const flap = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.flapT = flap;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float wing; uniform float flapT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = flapT * ${o.kind === 'swallow' ? '13.0' : o.kind === 'raven' ? '5.0' : '8.0'} + float(gl_InstanceID) * 1.7;
        float gl = step( 0.5, fract( float(gl_InstanceID) * 0.37 + flapT * 0.07 ) );
        transformed.y += wing * abs( transformed.x ) * sin( ph ) * mix( 0.9, 0.15, gl );`);
  };
  const mesh = new THREE.InstancedMesh(g, mat, o.count);
  // Birds fly; at bake-export time their instances still sat at the origin, a 1 m occluder Blender baked as a black
  // spot in every walk's lightmap (before the tabernacle door, in the temple's hekhal, on the ark's lower deck).
  mesh.userData.bakeIgnore = true;
  mesh.name = `Birds (${o.kind})`;
  mesh.count = 0; // no origin-stacked birds in load-time reflection probes
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  const r = stage.rng(mesh.name + o.centre.x.toFixed(0));
  const paths = Array.from({ length: o.count }, () => ({
    rx: o.radius * (0.6 + r() * 0.5), rz: o.radius * (0.6 + r() * 0.5), h: o.height * (0.8 + r() * 0.5),
    w: (o.kind === 'swallow' ? 0.35 : 0.08) * (0.7 + r() * 0.6) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, bob: r() * 6.28,
  }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), p2 = new THREE.Vector3(), cam = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const avoid = o.avoid ?? 20;
  const place = (i: number, t: number, out: THREE.Vector3) => {
    const b = paths[i]!;
    const a = b.ph + t * b.w;
    out.set(o.centre.x + Math.cos(a) * b.rx + Math.sin(a * 2.1 + b.bob) * b.rx * 0.15, o.centre.y + b.h + Math.sin(t * 0.4 + b.bob) * 1.5, o.centre.z + Math.sin(a) * b.rz);
    const d = out.distanceTo(cam);
    if (d < avoid) out.add(out.clone().sub(cam).setY(0).normalize().multiplyScalar(avoid - d));
    return out;
  };
  stage.scene.add(mesh);
  stage.onFrame((_dt, t) => {
    flap.value = t;
    cam.setFromMatrixPosition(stage.camera.matrixWorld);
    for (let i = 0; i < o.count; i++) {
      place(i, t, p); place(i, t + 0.1, p2);
      const fwd = p2.sub(p).normalize();
      m4.lookAt(new THREE.Vector3(), fwd, up);
      q.setFromRotationMatrix(m4);
      const distance = p.distanceTo(cam);
      const pixels = span * stage.height / Math.max(2 * distance * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)), .001);
      const visibleScale = pixels < 1.5 ? 0 : 1;
      m4.compose(p, q, new THREE.Vector3(visibleScale, visibleScale, visibleScale));
      mesh.setMatrixAt(i, m4);
    }
    mesh.count = o.count;
    mesh.instanceMatrix.needsUpdate = true;
  });
  return mesh;
}
