// People who sit on a bench. The shared walkers have no such pose, and their arms cannot be aimed without tearing the robe; so a standing moment of
// the same tailored people is bent along a line through the body, at knee and hip, and the cloth is carried round with it. Nobody here is named.
import * as THREE from 'three';
import { clothTint, crowdFinish, poseNormals, snapshotRig } from './rig-crowd.ts';
import { loadModel } from './render/life.ts';

export interface Seat { x: number; y: number; z: number; /** looks along +z at 0 */ yaw: number; model: 'young' | 'elder' | 'woman'; seed: number }
const HIP = 0.525, M = 240, D = Math.PI / 180;
/** turns (degrees) at heights given as parts of the body's height: shins upright, thighs level, the back a little forward */
const TURNS = [[0, 0], [0.045, 0], [0.09, 3], [0.235, 3], [0.325, -87], [0.455, -87], [0.565, 7], [0.78, 11], [0.86, 20], [1, 22]] as const;
function bend(g: THREE.BufferGeometry, H: number) {
  const turn = (h: number) => { let i = 1; while (i < TURNS.length - 1 && h > TURNS[i]![0]) i++; const [a, x] = TURNS[i - 1]!, [b, y] = TURNS[i]!; return (x + (y - x) * THREE.MathUtils.smoothstep(h, a, b)) * D; };
  const cy = new Float64Array(M + 1), cz = new Float64Array(M + 1), an = Float64Array.from({ length: M + 1 }, (_, i) => turn(i / M)), h0 = Math.round(HIP * M), s = H / M;
  for (let i = h0 + 1; i <= M; i++) { const a = (an[i]! + an[i - 1]!) / 2; cy[i] = cy[i - 1]! + Math.cos(a) * s; cz[i] = cz[i - 1]! + Math.sin(a) * s; }
  for (let i = h0 - 1; i >= 0; i--) { const a = (an[i]! + an[i + 1]!) / 2; cy[i] = cy[i + 1]! - Math.cos(a) * s; cz[i] = cz[i + 1]! - Math.sin(a) * s; }
  const p = g.attributes.position!, out = new Float32Array(p.count * 3), ys: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const q = THREE.MathUtils.clamp(p.getY(i) / H, 0, 1) * M, a = Math.min(M - 1, Math.floor(q)), t = q - a, th = an[a]! + (an[a + 1]! - an[a]!) * t, k = Math.abs(an[a + 1]! - an[a]!) * M / H, z = p.getZ(i), zz = Math.sign(an[a + 1]! - an[a]!) * z > 0 ? z / (1 + 0.8 * k * Math.abs(z)) : z;
    out[i * 3] = p.getX(i) * (q < HIP * M ? 1.12 : 1); out[i * 3 + 1] = cy[a]! + (cy[a + 1]! - cy[a]!) * t - Math.sin(th) * zz; out[i * 3 + 2] = cz[a]! + (cz[a + 1]! - cz[a]!) * t + Math.cos(th) * zz; if (i % 3 === 0) ys.push(out[i * 3 + 1]!);
  }
  ys.sort((a, b) => a - b); const rest = ys[Math.floor(ys.length * 0.01)]!; for (let i = 0; i < p.count; i++) out[i * 3 + 1]! -= rest;
  g.setAttribute('stood', p.clone()); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.morphAttributes = {};
}
/** the crowd's own finish, told how high each point was when its wearer stood */
function finish(bearded: boolean) {
  const base = crowdFinish(0, false, bearded), m = base.clone(), was = base.onBeforeCompile, key = base.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { was.call(base, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 stood;').replace(/vBody=position;[^\n]*/, (l) => l.replace(/\bposition\b/g, 'stood')); };
  m.customProgramCacheKey = () => key + ':bench'; m.name = 'People on the benches'; return m;
}
export async function addSeated(seats: readonly Seat[], level: number): Promise<THREE.Group> {
  const g = new THREE.Group(); g.name = 'People on the benches (illustrative)'; const Y = new THREE.Vector3(0, 1, 0), mats = [finish(false), finish(true)];
  const by = new Map<string, Seat[]>(); for (const s of seats) { const k = `${s.model}:${s.seed % 2}`; by.set(k, [...(by.get(k) ?? []), s]); }
  for (const [k, l] of by) {
    const [model, phase] = k.split(':') as [Seat['model'], string], src = await loadModel(`/models/walkers/crowd-${model}.glb`), H = model === 'woman' ? 1.63 : 1.72, form = snapshotRig(src, 'idle', 0.15 + 0.5 * Number(phase), H)[0]!.geometry, lods = (form.userData.lodIndex as THREE.BufferAttribute[] | undefined) ?? [];
    let source: THREE.BufferGeometry | undefined; src.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) source ??= m.geometry; });
    bend(form, H); poseNormals(form, source!); form.setIndex([form.index!, ...lods][Math.min(level, lods.length)]!); form.computeBoundingBox(); form.computeBoundingSphere();
    const m = new THREE.InstancedMesh(form, mats[Number(model === 'elder')]!, l.length); m.name = g.name;
    l.forEach((s, i) => { const q = 0.95 + 0.08 * ((s.seed * 0.618) % 1); m.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.y, s.z), new THREE.Quaternion().setFromAxisAngle(Y, s.yaw), new THREE.Vector3(q, q, q))); m.setColorAt(i, clothTint({ seed: s.seed, kind: model === 'woman' ? 'woman' : 'man' })); });
    m.castShadow = m.receiveShadow = true; m.userData = { dynamic: true, bakeIgnore: true, noLightmap: true, noWear: true }; m.computeBoundingSphere(); g.add(m);
  }
  return g;
}
