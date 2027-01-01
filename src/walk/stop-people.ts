// A few people close to a tour camera for scale (art review 2026-11-23 §3.1): the robed procedural figures stay at
// least 10 m from every camera, and where a stop needs people nearer, these are the tailored people of the patrols
// (render/cast.ts), standing and breathing at 6.5–8.5 m, facing the activity at the stop. Illustrative, unnamed.
import { compass } from './compass.ts';   // where the picture is turned, each of them is turned back: his right hand stays his right
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { HEIGHT } from './figures.ts';
import { CAPTURE } from './capture.ts';
import type { CastName, Dressed } from './render/cast.ts';
import { loadModel } from './render/life.ts';
import { offDeck } from './room-to-see.ts';
import type { Stage } from './render/stage.ts';

/** who stands in, turn by turn, so no two neighbours are one man twice */
const WEAR: Record<'man' | 'woman' | 'priest', CastName[]> = { man: ['smith', 'father', 'young', 'mason'], woman: ['maid', 'mother', 'woman'], priest: ['priest', 'elder'] };

export interface StopPeople {
  /** camera and look-at point, metres */
  cam: [number, number];
  at: [number, number];
  /** [forward m, lateral m (+ right), kind] per person */
  people: [number, number, 'man' | 'woman' | 'priest'][];
}

/** One box round each figure of a group, for the walker alone (the tour's cameras and the patrols keep clear of them by their own numbers). At least 1.3 m high:
 *  a lamb is walked round, not stepped onto. */
export function figureBoxes(group: THREE.Object3D): THREE.Box3[] {
  group.updateWorldMatrix(true, true);
  return group.children.map((o) => { const b = new THREE.Box3().setFromObject(o); b.max.y = Math.max(b.max.y, b.min.y + 1.3); return b; });
}

/** One person who stands somewhere: feet at x, y, z (metres), turned by yaw. */
export interface Standing { x: number; y: number; z: number; yaw: number; name: CastName }

export function addStopPeople(stage: Stage, ground: (x: number, z: number) => number, stops: StopPeople[], parent?: THREE.Object3D): Promise<THREE.Group> {
  const count = { man: 0, woman: 0, priest: 0 }, people: Standing[] = [];
  for (const s of stops) {
    const dx = s.at[0] - s.cam[0], dz = s.at[1] - s.cam[1], L = Math.hypot(dx, dz) || 1;
    const fx = dx / L, fz = dz / L, rx = -fz, rz = fx;   // forward, and right (camera faces −z: right is +x when forward is −z)
    for (const [f, l, kind] of s.people) {
      const x = s.cam[0] + fx * f + rx * l, z = s.cam[1] + fz * f + rz * l;
      people.push({ x, y: ground(x, z), z, yaw: Math.atan2(s.at[0] - x, s.at[1] - z), name: WEAR[kind][count[kind]++ % WEAR[kind].length]! });
    }
  }
  return addStanding(stage, people, parent);
}

/** `hull`: half the ark's width where the people stand on one of its decks (room-to-see.ts offDeck). */
export async function addStanding(stage: Stage, people: Standing[], parent?: THREE.Object3D, hull?: number): Promise<THREE.Group> {
  const group = new THREE.Group(), crowd: { person: THREE.Group; mixer: THREE.AnimationMixer; dressed: Dressed; level: number; n: number }[] = [];
  group.name = 'People near the tour cameras (illustrative)';
  try {
    const end = stage.tier === 'phone' ? '-s' : '';
    const { blink, CAST_FILE, castLevel, castShadows, dressCast, flowOn, showLevel, standUp } = await import('./render/cast.ts');
    const models = new Map(await Promise.all([...new Set(people.map((p) => CAST_FILE[p.name]))].map(async (f) => [f, await loadModel(`/models/walkers/${f}${end}.glb`)] as const)));
    people.forEach(({ x, y, z, yaw, name }, n) => {
      const source = models.get(CAST_FILE[name])!, model = clone(source.scene), dressed = dressCast(model, name);
      castShadows(stage, dressed);
      standUp(model, (WEAR.woman.includes(name) ? 1.63 : 1.72) * HEIGHT[n % HEIGHT.length]!);
      const person = new THREE.Group(), own = new THREE.Group(); own.scale.x = compass.side; own.add(model); person.add(own); person.position.set(x, y, z); person.rotation.y = yaw;
      const mixer = new THREE.AnimationMixer(model); mixer.clipAction(source.animations.find((c) => c.name === 'idle')!).play(); mixer.setTime(1.1 + n * 2.3);
      person.traverse((o) => { o.userData.dynamic = true; });
      crowd.push({ person, mixer, dressed, level: 0, n });
      group.add(person);
    });
    (parent ?? stage.scene).add(group);
    stage.addDynamic(group);
    group.userData.moving = false;
    stage.markShadowsDirty();
    const eye = new THREE.Vector3(), at = new THREE.Vector3(), still = CAPTURE || stage.shot || stage.bakeExport || matchMedia('(prefers-reduced-motion: reduce)').matches;
    let clock = 0;
    stage.onFrame((dt) => {
      if (!group.visible) return;
      clock += dt; stage.camera.getWorldPosition(eye);
      for (const c of crowd) {
        if (hull && !(c.person.visible = !offDeck(eye, c.person.position.y, hull))) continue;
        const d = c.person.getWorldPosition(at).distanceTo(eye), level = castLevel(d * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)) / .47, stage.tier === 'phone', c.level);
        if (level !== c.level) showLevel(c.dressed, c.level = level);
        if (!still && d < 30) { c.mixer.update(Math.min(dt, .1)); c.dressed.lid.value = blink(clock, c.n + 7); flowOn(c.dressed.flow, clock + c.n * 3.1, c.n + 7, Math.min(dt, .1), 0, 0, 0, false); }
      }
    });
  } catch (e) { console.warn('stop people:', e); /* optional dressing: the stop reads without them */ }
  return group;
}
