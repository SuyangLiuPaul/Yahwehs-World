// People who sit on the ground, kneel, or bow down to it. The shared walkers have no such pose and their arms cannot be aimed (the robes tear), so a standing
// moment of the same tailored people is bent along a line through the body: hips, knees and ankles below, back and neck above. The bend is spread over a
// hand's breadth at each joint, so the cloth is carried round and not cut. Illustrative; nobody here is named but Daniel (Dan 6:10).
import * as THREE from 'three';
import { crowdFinish, clothTint, poseNormals, snapshotRig } from './rig-crowd.ts';
import { loadModel } from './render/life.ts';
import type { Stage } from './render/stage.ts';

export type Low = 'sit' | 'side' | 'kneel' | 'bow';
export type Model = 'young' | 'elder' | 'woman' | 'priest';
export interface LowPerson { x: number; y: number; z: number; /** looks along +z at 0 */ yaw: number; pose: Low; model: Model; seed: number; scale?: number; tint?: THREE.Color }

const D = Math.PI / 180;
/** Turns (degrees, + brings the front down and forward) at heights as parts of the body's own height; between two they pass smoothly. */
export const TURN: Record<Low, Turns> = {
  //      sole          ankle          shin           knee           thigh         hip            back          neck          head
  sit:   [[0.00, 2], [0.045, 2], [0.09, -20], [0.235, -20], [0.325, -132], [0.455, -132], [0.565, 14], [0.78, 20], [0.86, 46], [1, 48]],
  side:  [[0.00, -30], [0.045, -30], [0.09, -34], [0.235, -34], [0.325, -118], [0.455, -118], [0.565, 8], [0.78, 13], [0.86, 34], [1, 36]],
  kneel: [[0.00, 165], [0.05, 165], [0.095, 90], [0.225, 90], [0.315, 8], [0.455, 4], [0.565, 4], [0.78, 8], [0.86, 30], [1, 32]],
  bow:   [[0.00, 165], [0.05, 165], [0.095, 90], [0.225, 90], [0.330, -30], [0.450, -30], [0.585, 74], [0.74, 100], [0.84, 118], [1, 122]],
};
const HIP = 0.525;
export type Turns = readonly (readonly [number, number])[];
/** A body H tall bent by `turns`: takes a point of the standing body to where it goes, from the hip. */
export function spine(H: number, turns: Turns): (x: number, y: number, z: number, out: THREE.Vector3) => THREE.Vector3 {
  const turn = (h: number) => { const l = turns; let i = 1; while (i < l.length - 1 && h > l[i]![0]) i++; const [a, x] = l[i - 1]!, [b, y] = l[i]!, t = THREE.MathUtils.clamp((h - a) / (b - a), 0, 1); return (x + (y - x) * t * t * (3 - 2 * t)) * D; };
  // the line through the body, walked from the hip both ways
  const M = 240, cy = new Float64Array(M + 1), cz = new Float64Array(M + 1), an = new Float64Array(M + 1), h0 = Math.round(HIP * M); for (let i = 0; i <= M; i++) an[i] = turn(i / M);
  for (let i = h0 + 1; i <= M; i++) { const a = (an[i]! + an[i - 1]!) / 2; cy[i] = cy[i - 1]! + Math.cos(a) * H / M; cz[i] = cz[i - 1]! + Math.sin(a) * H / M; } for (let i = h0 - 1; i >= 0; i--) { const a = (an[i]! + an[i + 1]!) / 2; cy[i] = cy[i + 1]! - Math.cos(a) * H / M; cz[i] = cz[i + 1]! - Math.sin(a) * H / M; }
  return (x, y, z, out) => {
    const q = THREE.MathUtils.clamp(y / H, 0, 1) * M, a = Math.min(M - 1, Math.floor(q)), t = q - a, th = an[a]! + (an[a + 1]! - an[a]!) * t, c = Math.cos(th), s = Math.sin(th);
    // cloth inside a sharp fold is gathered, not pushed through to the other side
    const k = Math.abs(an[a + 1]! - an[a]!) * M / H, toward = Math.sign(an[a + 1]! - an[a]!) * z, zz = toward > 0 ? z / (1 + 0.8 * k * Math.abs(z)) : z;
    return out.set(x, cy[a]! + (cy[a + 1]! - cy[a]!) * t - s * zz, cz[a]! + (cz[a + 1]! - cz[a]!) * t + c * zz);
  };
}
/** on the knees the cloth lies along the shins to its hem; only the feet turn over behind it */
const LAID: Turns = [[0.00, 91], [0.225, 90], [0.315, 8], [0.455, 4], [0.565, 4], [0.78, 8], [0.86, 30], [1, 32]];
/** Bends g where it is. Returns the same bend for a point of the standing body. */
export function bend(g: THREE.BufferGeometry, H: number, turns: Turns, o: { side?: boolean; knees?: boolean } = {}): (v: THREE.Vector3) => THREE.Vector3 {
  const p = g.attributes.position!, part = g.attributes.figure, out = new Float32Array(p.count * 3), to = spine(H, turns), laid = o.knees ? spine(H, [...LAID.slice(0, 2), ...turns.slice(4)]) : to, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = y / H, side = o.side && y < HIP * H ? 0.33 * (1 - y / (HIP * H)) : 0;
    if (o.knees && part && part.getW(i) * 255 > 0.5 && h < 0.3) {
      // the skirt over the shins: what stands out in folds when one is upright lies nearly flat, and lower toward the hem
      const q = THREE.MathUtils.smoothstep(0.29 - h, 0, 0.12), down = 0.10 * H * THREE.MathUtils.smoothstep(0.2 - h, 0, 0.2); laid(x, y, z, v); const back = laid(x, y, 0, new THREE.Vector3());
      const up = v.y - back.y; v.y = back.y + up * (1 - 0.62 * q) - (up > 0 ? Math.min(down, up * 0.3) : 0);
    } else { to(x, y, z, v); if (o.knees && h < 0.075) { const heel = to(0, 0.05 * H, 0, new THREE.Vector3()); v.y = heel.y - 0.045 + (v.y - heel.y) * 0.6; } }
    out[i * 3] = v.x + side; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  // set down so that the body rests: a few folds lie flat on the ground
  const ys: number[] = []; for (let i = 0; i < p.count; i += 3) ys.push(out[i * 3 + 1]!); ys.sort((a, b) => a - b); const rest = ys[Math.floor(ys.length * 0.03)]!;
  for (let i = 0; i < p.count; i++) out[i * 3 + 1] = Math.max(0.004 + 0.0006 * (i % 7), out[i * 3 + 1]! - rest);
  g.setAttribute('stood', new THREE.BufferAttribute(Float32Array.from({ length: p.count * 3 }, (_, i) => p.getComponent(Math.floor(i / 3), i % 3)), 3));
  g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.morphAttributes = {};
  return (q) => { to(q.x, q.y, q.z, v); return new THREE.Vector3(v.x, v.y - rest, v.z); };
}
/** The crowd's own finish, told how high each point was when its wearer stood: hair, beard and the folds of the cloth are found by that height. */
const bentFinish = new Map<THREE.Material, THREE.MeshStandardMaterial>();
export function lowFinish(bearded: boolean): THREE.MeshStandardMaterial {
  const base = crowdFinish(0, false, bearded), had = bentFinish.get(base); if (had) return had; const m = base.clone(), was = base.onBeforeCompile, key = base.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { was.call(base, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 stood;').replace(/vBody=position;[^\n]*/, (l) => l.replace(/\bposition\b/g, 'stood')); };
  m.customProgramCacheKey = () => key + ':bent'; m.name = 'People sitting, kneeling or at work'; bentFinish.set(base, m); return m;
}
const made = new Map<string, Promise<{ geometry: THREE.BufferGeometry; lists: THREE.BufferAttribute[] }>>();
export function lowForm(model: Model, pose: Low, phase: number) {
  const key = `${model}:${pose}:${phase}`; if (!made.has(key)) made.set(key, loadModel(`/models/walkers/crowd-${model}.glb`).then((src) => {
    const H = model === 'woman' ? 1.63 : 1.72, g = snapshotRig(src, 'idle', phase, H)[0]!.geometry, lods = (g.userData.lodIndex as THREE.BufferAttribute[] | undefined) ?? []; let source: THREE.BufferGeometry | undefined; src.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) source ??= m.geometry; });
    bend(g, H, TURN[pose], { side: pose === 'side', knees: pose === 'kneel' || pose === 'bow' }); poseNormals(g, source!); g.computeBoundingSphere(); g.computeBoundingBox(); return { geometry: g, lists: [g.index!, ...lods] };
  })); return made.get(key)!;
}
/** `level`: how much lighter the forms are than the whole model (0 for those next to a camera) */
export async function addLow(stage: Stage, people: readonly LowPerson[], o: { level: number; shade?: number; name: string; phases?: number }): Promise<THREE.Group> {
  const g = new THREE.Group(); g.name = o.name; g.userData.dynamic = g.userData.bakeIgnore = true; const by = new Map<string, LowPerson[]>(), F = o.phases ?? 3; for (const p of people) { const k = `${p.model}:${p.pose}:${(p.seed % F) / F}:${Math.floor(p.x / 45)}:${Math.floor(p.z / 45)}`, l = by.get(k); if (l) l.push(p); else by.set(k, [p]); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), P = new THREE.Vector3(), moving: { m: THREE.InstancedMesh; l: LowPerson[] }[] = [];
  const set = (m: THREE.InstancedMesh, l: LowPerson[], t: number) => l.forEach((p, i) => { const s = p.scale ?? 0.95 + 0.09 * ((p.seed * 0.618) % 1), b = 1 + 0.006 * Math.sin(t * 1.5 + p.seed * 1.7); m.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(Y, p.yaw), S.set(s, s * b, s))); });
  for (const [k, l] of by) {
    const [model, pose, phase] = k.split(':') as [Model, Low, string], form = await lowForm(model, pose, Number(phase)), geo = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(form.geometry.attributes)) geo.setAttribute(n, a); geo.setIndex(form.lists[Math.min(o.level, form.lists.length - 1)]!); geo.boundingSphere = form.geometry.boundingSphere;
    const m = new THREE.InstancedMesh(geo, lowFinish(model === 'elder' || model === 'priest'), l.length); m.name = o.name; set(m, l, 0); l.forEach((p, i) => m.setColorAt(i, p.tint ?? clothTint({ seed: p.seed, kind: model === 'woman' ? 'woman' : 'man' }))); m.castShadow = m.receiveShadow = true; m.userData.dynamic = m.userData.bakeIgnore = m.userData.noLightmap = m.userData.noWear = true; m.computeBoundingSphere(); g.add(m); if (o.level === 0) moving.push({ m, l });
  }
  if (moving.length && !stage.shot && !matchMedia('(prefers-reduced-motion: reduce)').matches) stage.onFrame((_dt, t) => { if (g.visible) for (const { m, l } of moving) { set(m, l, t); m.instanceMatrix.needsUpdate = true; } });
  stage.scene.add(g); stage.addDynamic(g); g.userData.moving = false; return g;
}
