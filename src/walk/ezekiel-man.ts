// The man who measures (Ezekiel 40:3-5; 47:3): "a man whose appearance was like bronze", with a line of flax and a measuring reed in his hand. He is a living man:
// skin the colour of bronze with a soft shine, living eyes and hair, a linen robe. He gives no light and has no halo, and nothing names him. The robe is ours:
// the text does not say what he wore. One figure, in one place at a time; each stop that has him says where he stands.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CAPTURE } from './capture.ts';
import { REED } from './ezekiel-plan.ts';
import type { CastName, Dressed } from './render/cast.ts';
import { loadModel } from './render/life.ts';

export interface Measurer {
  group: THREE.Group; ready: Promise<void>;
  /** plan cubits x, y, z and the way he faces in the world; null: he is not here */
  stand(p: [number, number, number, number] | null): void;
  update(t: number, camera: THREE.Camera): void;
}

/** The packed hands are open. Close them round what is held: every finger's length past the knuckles is laid on an arc, in the bind pose, before the bones
 *  carry it. In a hand's own space the fingers run down -y, the thumb is at +z and the palm looks inward. Returns where the hollow of each fist is. */
const UP = new THREE.Vector3(0, 1, 0);
const HOLLOW = 0.024;
function closeHands(dressed: Dressed, hands: THREE.Object3D[]): THREE.Vector3[] {
  const skin = dressed.find((p) => p.mesh.name === 'skin')!, body = skin.mesh as THREE.SkinnedMesh, from = body.geometry;
  const P = from.getAttribute('position'), N = from.getAttribute('normal'), I = from.getAttribute('skinIndex'), W = from.getAttribute('skinWeight');
  const pos = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3), v = new THREE.Vector3(), n = new THREE.Vector3(), out: THREE.Vector3[] = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).toArray(pos, i * 3); n.fromBufferAttribute(N, i).toArray(nor, i * 3); }
  hands.forEach((hand, h) => {
    const k = body.skeleton.bones.indexOf(hand as THREE.Bone), into = new THREE.Matrix4().multiplyMatrices(body.skeleton.boneInverses[k]!, body.bindMatrix), back = into.clone().invert(), s = h ? -1 : 1;
    const bend = (kx: number, ky: number, dx: number, dy: number, r: number, most: number) => {   // (kx, ky) the knuckle, (dx, dy) the way the finger runs; the palm's side is (-dy, dx)
      const d = (v.x * s - kx) * dx + (v.y - ky) * dy; if (d <= 0) return;
      const t = (v.x * s - kx) * -dy + (v.y - ky) * dx, a = Math.min(most, d / r), left = d - a * r, R = r - t, sin = Math.sin(a), cos = Math.cos(a);
      const run = R * sin + left * cos, up = r - R * cos + left * sin, nd = n.x * s * dx + n.y * dy, nt = n.x * s * -dy + n.y * dx, md = nd * cos - nt * sin, mt = nd * sin + nt * cos;
      v.set(s * (kx + run * dx - up * dy), ky + run * dy + up * dx, v.z); n.set(s * (md * dx - mt * dy), md * dy + mt * dx, n.z);
    };
    for (let i = 0; i < P.count; i++) {
      let w = 0; for (let j = 0; j < 4; j++) if (I.getComponent(i, j) === k) w += W.getComponent(i, j); if (w < 0.5) continue;
      v.fromArray(pos, i * 3).applyMatrix4(into); n.fromArray(nor, i * 3).transformDirection(into);
      const thumb = v.y > -0.128 && (v.z > 0.056 || v.x * s > 0.056 + (v.y + 0.093) * -0.34);
      if (thumb) { if (v.z > 0.05) bend(0.045, -0.078, 0.55, -0.83, 0.03, 1.1); } else bend(0.026, -0.094, 0.32, -0.947, HOLLOW, 3.5);
      v.applyMatrix4(back).toArray(pos, i * 3); n.transformDirection(back).toArray(nor, i * 3);
    }
    out.push(new THREE.Vector3(s * (0.026 + 0.947 * HOLLOW), -0.094 + 0.32 * HOLLOW, 0.02));
  });
  for (const g of new Set([from, ...skin.forms])) { g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); }
  return out;
}

export function buildMeasurer(cubit: number, phone: boolean): Measurer {
  const group = new THREE.Group(); group.name = 'The man with the measuring reed'; group.visible = false; group.userData.dynamic = true;
  let live: ((t: number, camera: THREE.Camera) => void) | null = null;
  const ready = (async () => {
    const [cast, source] = await Promise.all([import('./render/cast.ts'), loadModel(`/models/walkers/cast-elder${phone ? '-s' : ''}.glb`)]);
    const me = 'bronze' as CastName, linen = '#fff6e2';
    cast.LOOKS[me] ??= { ...cast.LOOKS.mason, skin: '#d9b48a', hair: [0.95, 0.66, 0.5], beard: [0.12, 0.08, 0.055], grey: 0, iris: '#3a200d', dye: [linen, '#efe2c4', '#e2cfa4', linen, linen, '#e2cfa4'], bands: false, tone: 0.6, age: 0.15 };
    const model = clone(source.scene), dressed: Dressed = cast.dressCast(model, me);
    for (const { mesh } of dressed) {
      const m = mesh.material as THREE.MeshStandardMaterial, was = m.onBeforeCompile, key = m.customProgramCacheKey;
      if (mesh.name === 'skin') {
        m.metalness = 0.24;
        m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb,tone);', 'diffuseColor.rgb,tone); { float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.9,.9,.32),.82); }').replace(',.46,.85);', '-.08,.42,.72);').replace('material.specularColor*=.7; material.specularColorBlended*=.7;', ''); };
        m.customProgramCacheKey = () => `${key.call(m)}-bronze`;
      }
      if (mesh.name === 'cloth') {   // undyed flax: the weave stays, the colour of the packed wool goes
        m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=vec3(.27+.55*dot(diffuseColor.rgb,vec3(.3,.6,.1)));'); };
        m.customProgramCacheKey = () => `${key.call(m)}-flax`;
      }
    }
    cast.standUp(model, 1.8);
    group.add(model);
    const bone = (n: string) => model.getObjectByName(`mixamorig:${n}`) ?? model.getObjectByName(`mixamorig${n}`), right = bone('RightHand')!, left = bone('LeftHand')!;

    const [gripR, gripL] = closeHands(dressed, [right, left]) as [THREE.Vector3, THREE.Vector3];

    // the reed: six long cubits, a mark at each (40:5)
    const long = REED * cubit, reed: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.0125, 0.017, long, 10).translate(0, long / 2, 0)];
    for (let k = 0; k <= REED; k++) reed.push(new THREE.CylinderGeometry(0.0195, 0.0195, 0.022, 10).translate(0, Math.min(long - 0.011, 0.011 + k * cubit), 0));
    const rod = new THREE.Mesh(mergeGeometries(reed)!, new THREE.MeshStandardMaterial({ color: '#c8a868', roughness: 0.7, name: 'Measuring reed' })); rod.castShadow = true;
    // the line of flax: a hank held in the other hand, and its free end hanging
    const turns: THREE.Vector3[] = []; for (let k = 0; k <= 150; k++) { const a = k / 25 * Math.PI * 2, n = k / 150; turns.push(new THREE.Vector3(Math.cos(a) * (0.05 + 0.006 * Math.sin(k * 1.7)), -0.115 + Math.sin(a) * (0.12 + 0.008 * Math.sin(k * 0.9)), (n - 0.5) * 0.05 + 0.006 * Math.sin(k * 2.3))); }
    const free = new THREE.CatmullRomCurve3([[0.045, -0.05, 0.02], [0.06, -0.2, 0.035], [0.045, -0.36, 0.03], [0.055, -0.5, 0.04]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    const cord = new THREE.Mesh(mergeGeometries([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turns), phone ? 180 : 300, 0.0042, 5), new THREE.TubeGeometry(free, 20, 0.0042, 5), new THREE.TorusGeometry(0.016, 0.006, 6, 12).rotateX(Math.PI / 2).scale(1.6, 1, 2.2).translate(0, -0.012, 0)])!, new THREE.MeshStandardMaterial({ color: '#d9cba2', roughness: 0.95, name: 'Line of flax' })); cord.castShadow = true;
    group.add(rod, cord);

    const mixer = new THREE.AnimationMixer(model), action = (n: string) => mixer.clipAction(source.animations.find((c) => c.name === n) ?? source.animations[0]!);
    const idle = action('idle'), look = action('look'); idle.play(); look.play(); look.setEffectiveWeight(0);
    const arm = bone('RightArm'), fore = bone('RightForeArm'), lfore = bone('LeftForeArm'), head = bone('Head'), still = CAPTURE || matchMedia('(prefers-reduced-motion: reduce)').matches;
    group.traverse((o) => { o.userData.dynamic = o.userData.bakeIgnore = true; });
    const at = new THREE.Vector3(), eye = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), axis = new THREE.Vector3(); let last = 0, level = 0, first = true;
    /** turn a bone about an axis of the man's own body (x across, y up, z ahead) */
    const turn = (b: THREE.Object3D | undefined, x: number, y: number, z: number, angle: number) => {
      if (!b?.parent) return; b.parent.getWorldQuaternion(pq); axis.set(x, y, z).applyQuaternion(group.getWorldQuaternion(q)).applyQuaternion(pq.invert()); b.quaternion.premultiply(q.setFromAxisAngle(axis, angle)); b.updateWorldMatrix(false, true);
    };
    /** the fist turned so that what it holds stands straight */
    const upright = (hand: THREE.Object3D) => {
      hand.getWorldQuaternion(q); axis.set(0, 0, 1).applyQuaternion(q); const lean = new THREE.Quaternion().setFromUnitVectors(axis, UP);
      hand.parent!.getWorldQuaternion(pq); hand.quaternion.copy(pq.invert().multiply(lean.multiply(q))); hand.updateWorldMatrix(false, true);
    };
    live = (t, camera) => {
      const dt = first ? 0 : Math.min(0.1, Math.max(0, t - last)); last = t;
      camera.getWorldPosition(eye); group.getWorldPosition(at).y += 1.4; const d = at.distanceTo(eye);
      const next = cast.castLevel(d * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)) / 0.47, phone, level); if (next !== level || first) cast.showLevel(dressed, level = next);
      if (first) mixer.setTime(1.4); else if (still || d > 60) return;
      first = false;
      const w = 0.5 * THREE.MathUtils.smoothstep(Math.sin(t * 0.31), 0.35, 0.8); look.setEffectiveWeight(w); idle.setEffectiveWeight(1 - w); mixer.update(dt);
      group.updateWorldMatrix(true, true);
      turn(arm, 1, 0, 0, -0.12 + 0.012 * Math.sin(t * 0.7)); turn(fore, 1, 0, 0, -0.3 + 0.02 * Math.sin(t * 0.7 + 0.6)); turn(lfore, 1, 0, 0, -0.12 + 0.02 * Math.sin(t * 0.9)); turn(head, 0, 1, 0, 0.13 * Math.sin(t * 0.23));
      dressed.lid.value = cast.blink(t, 5); cast.flowOn(dressed.flow, t, 5, dt, 0, 0, 0, false);
      upright(right); upright(left);
      group.worldToLocal(right.localToWorld(at.copy(gripR))); rod.position.set(at.x, 0, at.z);
      group.worldToLocal(left.localToWorld(at.copy(gripL))); cord.position.copy(at); cord.rotation.z = 0.04 * Math.sin(t * 1.1);
    };
  })().catch((e: unknown) => { console.warn('measuring man:', e); });
  return {
    group, ready,
    stand(p) { group.visible = !!p; if (p) { group.position.set(p[0] * cubit, p[1] * cubit, -p[2] * cubit); group.rotation.y = p[3]; group.updateMatrixWorld(true); } },
    update(t, camera) { if (group.visible) live?.(t, camera); },
  };
}
