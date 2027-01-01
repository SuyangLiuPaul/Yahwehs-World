// Dynamic, illustrative people shared by the five walks. Never included in a lightmap bake.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { fullLocale, onLocale } from '../../locale.ts';
import { CAPTURE } from '../capture.ts';
import { PATROLS, type Patrol, type WalkerKind } from '../walkers-data.ts';
import { angleDelta, blocked, cornerLead, headYaw, newVisit, patrolHits, stepRound, turnToward, visitStep, type Gait } from '../walker-state.ts';
import type { Dressed } from './cast.ts';
import { conformModel, loadModel } from './life.ts';
import { optionalPart } from '../late.ts';
import { acrossScreen } from '../compass.ts';
import { abroad, offDeck } from '../room-to-see.ts';
import type { Stage } from './stage.ts';
import './walkers.css';

type Lines = Record<string, Record<string, { text: string; ref: string }>>;
interface WalkerOptions {
  cubit: () => number;
  ground: (x: number, z: number) => number;
  colliders: () => readonly THREE.Box3[];
  touring: () => boolean;
}
interface Actor {
  spec: Patrol; root: THREE.Group; model: THREE.Group; mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>; /** what he does while he stands, and how far each of those is faded in */ action: string; mood: Record<string, number>; gait: Gait; head: THREE.Bone;
  headRest: THREE.Quaternion; headForward: THREE.Vector3; headTurn: number;
  visit: ReturnType<typeof newVisit>; next: number; pause: number; pauseAction: 'idle' | 'look'; untilPause: number;
  speed: number; clock: number; height: number;
  /** a tailored person's parts and the form they are shown in */
  dressed?: Dressed; level: number;
}
const HEIGHT: Record<WalkerKind, number> = { man: 1.72, priest: 1.72, woman: 1.63 }, TALL = [1.025, .98, 1.043, .99];
// Visual yaw (face vs. the actor's +Z heading) and walk-clip direction per kind.
export const FACE_YAW: Record<WalkerKind, number> = { man: 0, priest: 0, woman: 0 };
export const WALK_REVERSE: Record<WalkerKind, boolean> = { man: false, priest: false, woman: false };
/** the tailored people's finish: a chunk of its own that comes with their models, after the first view */
let cast: typeof import('./cast.ts');
const modelOf = (s: Patrol, tier: Stage['tier']) => s.cast ? cast.CAST_FILE[s.cast] + (tier === 'phone' ? '-s' : '') : s.kind;
const markDynamic = (root: THREE.Object3D) => root.traverse(o => { o.userData.dynamic = true; });

/** Derive pace from the planted foot's excursion, not a guessed walking speed.
 * The synthetic clip has no root track. Two half-strides make a cycle. */
function clipPace(model: THREE.Group, mixer: THREE.AnimationMixer, clip: THREE.AnimationClip, height: number) {
  const foot = model.getObjectByName('mixamorigLeftFoot') ?? model.getObjectByName('mixamorig:LeftFoot');
  if (!foot) throw Error('Walker rig has no LeftFoot');
  const action = mixer.clipAction(clip); action.play();
  const p = new THREE.Vector3(); let low = Infinity, high = -Infinity;
  for (let i = 0; i <= 32; i++) {
    mixer.setTime(clip.duration * i / 32); model.updateMatrixWorld(true); foot.getWorldPosition(p);
    low = Math.min(low, p.z); high = Math.max(high, p.z);
  }
  mixer.stopAllAction(); mixer.setTime(0);
  const speed = 2 * (high - low) / clip.duration;
  if (!(speed > .05 && speed < height * 2)) throw Error(`Implausible walker pace: ${speed}`);
  return speed;
}
const MOODS = ['idle', 'look', 'speak'] as const;
/** The step weighs as much as he is really walking, so the feet cover the ground he covers; what he does standing has the rest. */
function pose(a: Actor, mood: string, dt: number) {
  if (a.action !== mood) { if (!a.mood[mood]) a.actions[mood]!.time = 0; a.action = mood; }
  let sum = 0; for (const m of MOODS) sum += a.mood[m] = Math.max(0, Math.min(1, (a.mood[m] ?? 0) + (m === mood ? dt : -dt) * 4));
  for (const m of MOODS) a.actions[m]!.setEffectiveWeight(a.mood[m]! / (sum || 1) * (1 - a.gait.stride));
  a.actions.walk!.setEffectiveWeight(a.gait.stride); a.actions.walk!.paused = a.gait.stride < .01;
}

export function addWalkers(stage: Stage, options: WalkerOptions) {
  const root = new THREE.Group(); root.name = 'Verse walkers (illustrative)';
  root.userData.dynamic = true;
  stage.scene.add(root);
  const actors: Actor[] = [];
  const stats = { mixers: 0, updatedMixers: 0, culledMixers: 0, collisionStops: 0, patrolHits: 0 };
  const params = new URLSearchParams(location.search);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const frozen = CAPTURE || stage.shot || stage.bakeExport;
  const overlay = document.createElement('div'); overlay.className = 'walker-bubbles';
  const bubble = document.createElement('blockquote'); bubble.className = 'walker-bubble'; bubble.hidden = true;
  const text = document.createElement('p'), ref = document.createElement('cite'); bubble.append(text, ref); overlay.append(bubble);
  const live = document.createElement('div'); live.className = 'walker-announcement'; live.setAttribute('aria-live', 'polite'); live.setAttribute('aria-atomic', 'true');
  document.body.append(overlay, live);
  let active: Actor | null = null, lines: Lines = {}, lastLine = '';
  const language = fullLocale;
  const showLine = () => {
    const line = active && lines[active.spec.verse]?.[language()];
    if (!line) return;
    const key = `${active!.spec.id}:${language()}`;
    bubble.lang = live.lang = language();
    text.textContent = line.text; ref.textContent = line.ref;
    if (lastLine !== key) { live.textContent = `${line.text} ${line.ref}`; lastLine = key; }
  };
  onLocale(showLine);
  const hide = () => { active = null; bubble.hidden = true; live.textContent = ''; lastLine = ''; };
  // Prevent reading a verse through a wall or across decks, using exactly the player boxes.
  const ray = new THREE.Ray(), rayHit = new THREE.Vector3();
  function unobstructed(a: Actor, player: THREE.Vector3) {
    const origin = a.root.position.clone().add(new THREE.Vector3(0, 1.3, 0));
    const distance = origin.distanceTo(player);
    ray.set(origin, player.clone().sub(origin).normalize());
    return !options.colliders().some(b => ray.intersectBox(b, rayHit) && origin.distanceTo(rayHit) < distance - .05);
  }
  // The models cast shadows in the opening picture. Their words are
  // needed only on meeting somebody, and never block the walk.
  let linesReady = false;
  const loadLines = optionalPart(async () => {
    const response = await fetch('/data/walker-lines.json');
    if (!response.ok) throw Error(`Walker verses: HTTP ${response.status}`);
    return await response.json() as Lines;
  }, data => { lines = data; linesReady = true; });
  void Promise.resolve(stage.firstPicture).then(loadLines);
  const ready = (async () => {
    cast = await import('./cast.ts');
    const specs = PATROLS[stage.walk]!;
    const models = await Promise.all([...new Set(specs.map(s => modelOf(s, stage.tier)))].map(async k => [k, await loadModel(`/models/walkers/${k}.glb`)] as const));
    const sources = new Map(models);
    for (const [i, spec] of specs.entries()) {
      const source = sources.get(modelOf(spec, stage.tier))!;
      const model = clone(source.scene) as THREE.Group;
      const dressed = spec.cast ? cast.dressCast(model, spec.cast) : undefined;
      if (dressed) cast.castShadows(stage, dressed); else conformModel(model);
      const height = HEIGHT[spec.kind] * TALL[(i + stage.walk.length) % 4]!;
      cast.standUp(model, height);
      // Keep centring below a pivot so the offset also rotates with the visual.
      const pivot = new THREE.Group(); pivot.rotation.y = FACE_YAW[spec.kind]; pivot.add(model);
      const actorRoot = new THREE.Group(); actorRoot.name = spec.id; actorRoot.add(pivot);
      const mixer = new THREE.AnimationMixer(model);
      const actions = Object.fromEntries(source.animations.map(c => [c.name, mixer.clipAction(c)]));
      for (const name of ['idle', 'walk', 'look', 'speak']) if (!actions[name]) throw Error(`${spec.kind}: missing ${name}`);
      // the tailored people's walk was made for a procession: half a metre a second. A quarter faster is a stroll.
      const haste = spec.cast ? 1.25 : 1, speed = clipPace(model, mixer, actions.walk!.getClip(), height) * haste;
      actions.walk!.timeScale = WALK_REVERSE[spec.kind] ? -1 : haste;
      let head: THREE.Bone | undefined;
      model.traverse(o => { if ((o as THREE.Bone).isBone && /(?:^|:)Head$|mixamorigHead$/.test(o.name)) head = o as THREE.Bone; });
      if (!head) throw Error(`${spec.kind}: missing Head`);
      const a: Actor = { spec, root: actorRoot, model, mixer, actions, head, headRest: head.quaternion.clone(),
        headForward: new THREE.Vector3(), headTurn: 0, action: 'idle', mood: { idle: 1 }, gait: { yaw: 0, spin: 0, stride: 0 }, visit: newVisit(), next: 1, pause: 0, pauseAction: 'idle',
        untilPause: 8 + i * 2.7, speed, clock: i * .67, height, dressed, level: 0 };
      const [x, z] = spec.loop[0]!, [nx, nz] = spec.loop[1]!;
      const c = options.cubit();
      actorRoot.position.set(x * c, spec.deck === undefined ? options.ground(x * c, z * c) : spec.deck * c, z * c);
      actorRoot.rotation.y = a.gait.yaw = Math.atan2(nx - x, nz - z);
      actorRoot.updateMatrixWorld(true);
      a.headForward.set(0,0,1).applyQuaternion(actorRoot.quaternion).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()).invert());
      for (const action of Object.values(actions)) action.play();
      pose(a, 'idle', 1); mixer.setTime(i * .67);
      markDynamic(actorRoot); root.add(actorRoot); actors.push(a); abroad.push(actorRoot);
      actorRoot.userData.moving = !frozen;
      // Register each position so cached cascades refresh near the person,
      // rather than testing the world-origin position of their container.
      stage.addDynamic(actorRoot);
    }
    stats.mixers = actors.length;
    stage.markShadowsDirty();
    stats.patrolHits = validate();
    if (stats.patrolHits) console.error(`[walkers] ${stage.walk}: ${stats.patrolHits} obstructed patrol samples`);
  })();
  stage.waitFor(ready);
  function ground(a: Actor, x: number, z: number) { return a.spec.deck === undefined ? options.ground(x, z) : a.spec.deck * options.cubit(); }
  function validate() {
    return actors.reduce((n, a) => n + patrolHits(a.spec.loop, options.cubit(), (x,z) => ground(a,x,z), options.colliders()), 0);
  }
  let previousCubit = options.cubit();
  const frustum = new THREE.Frustum(), vp = new THREE.Matrix4(), player = new THREE.Vector3(), point = new THREE.Vector3(), sphere = new THREE.Sphere();
  stage.onFrame((frameDt) => {
    const dt = Math.min(frameDt, .1);
    stage.camera.updateMatrixWorld(); stage.camera.getWorldPosition(player);
    vp.multiplyMatrices(stage.camera.projectionMatrix, stage.camera.matrixWorldInverse); frustum.setFromProjectionMatrix(vp);
    const c = options.cubit();
    if (c !== previousCubit) {
      for (const a of actors) { a.root.position.multiplyScalar(c / previousCubit); a.root.position.y = ground(a,a.root.position.x,a.root.position.z); }
      previousCubit = c; stats.patrolHits = validate();
    }
    stats.updatedMixers = 0; stats.culledMixers = 0;
    // Speak only while the visitor is walking (the walk HUD is up): never over the intro card or the gate.
    const walking = !(document.getElementById('hud')?.hidden ?? false);
    const allowed = walking && !options.touring() && !frozen && !!linesReady;
    if (active && (!allowed || Math.hypot(active.root.position.x-player.x,active.root.position.z-player.z) > 5 || !unobstructed(active, player))) hide();
    // Nearest first when a visit starts; stable ownership thereafter.
    const ordered = [...actors].sort((a,b) => a.root.position.distanceToSquared(player) - b.root.position.distanceToSquared(player));
    for (const a of ordered) {
      const horizontal = Math.hypot(player.x - a.root.position.x, player.z - a.root.position.z);
      if (a.spec.deck !== undefined) a.root.visible = !offDeck(player, a.root.position.y, 27 * options.cubit());
      if (a.dressed) {
        // a narrow lens brings a figure nearer: measure by the size it has on the screen
        const level = cast.castLevel(horizontal * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)) / .47, stage.tier === 'phone', a.level);
        if (level !== a.level) { a.level = level; cast.showLevel(a.dressed, level); }
      }
      const sameFloor = Math.abs(player.y - a.root.position.y - 1.6) < 2;
      const canMeet = allowed && sameFloor && horizontal <= 5 && unobstructed(a, player);
      const state = visitStep(a.visit, sameFloor ? horizontal : Infinity, frozen ? 0 : dt, canMeet, active === null);
      if (state.speak) { active = a; showLine(); }
      if (frozen) { stats.culledMixers++; continue; }
      const oldYaw = a.root.rotation.y;
      a.clock += dt;
      let mood = 'idle', want = a.gait.yaw, go = false;
      if (state.stopped) {
        want = Math.atan2(player.x - a.root.position.x, player.z - a.root.position.z);
        if (active === a) mood = 'speak';
      } else if (!motion.matches) {
        if (a.pause > 0) { a.pause -= dt; mood = a.pauseAction; }
        else {
          const loop = a.spec.loop, to = loop[a.next]!, after = loop[(a.next + 1) % loop.length]!;
          const dx = to[0] * c - a.root.position.x, dz = to[1] * c - a.root.position.z;
          want = Math.atan2(dx, dz); go = true;
          if (Math.hypot(dx, dz) < cornerLead(a.speed, angleDelta(want, Math.atan2(after[0] - to[0], after[1] - to[1])))) a.next = (a.next + 1) % loop.length;
          a.untilPause -= dt;
          if (a.untilPause <= 0) {
            a.pause = 2 + (Math.sin(a.clock * 2.7) + 1) * 1.5;
            a.pauseAction = Math.sin(a.clock * 1.7) > .5 ? 'look' : 'idle';
            a.untilPause = 9 + (Math.sin(a.clock) + 1) * 4;
          }
        }
      }
      if (motion.matches) a.gait.yaw = turnToward(a.gait.yaw, want, dt);
      else {
        const way = a.speed * stepRound(a.gait, want, go, dt) * dt;
        if (way > 0) {
          const x = a.root.position.x + Math.sin(a.gait.yaw) * way, z = a.root.position.z + Math.cos(a.gait.yaw) * way, y = ground(a,x,z);
          if (!blocked(x,y,z,options.colliders())) a.root.position.set(x,y,z); else stats.collisionStops++;
        }
      }
      a.root.rotation.y = a.gait.yaw;
      pose(a,mood,dt);
      sphere.center.copy(a.root.position).y += a.height / 2; sphere.radius = a.height / 2;
      if (horizontal <= 30 && frustum.intersectsSphere(sphere)) {
        // Restore before evaluating clips so a procedural offset never accumulates.
        a.head.quaternion.copy(a.headRest);
        a.mixer.update(dt); if (a.dressed) {
          const n = actors.indexOf(a), step = a.actions.walk!; a.dressed.lid.value = cast.blink(a.clock, n);
          if (!motion.matches) cast.flowOn(a.dressed.flow, a.clock, n, dt, angleDelta(a.root.rotation.y, oldYaw), a.gait.stride, step.time / step.getClip().duration, state.stopped);
        }
        a.headRest.copy(a.head.quaternion);
        if (state.stopped) {
          a.root.updateMatrixWorld(true);
          const world = a.head.getWorldQuaternion(new THREE.Quaternion());
          const facing = a.headForward.clone().applyQuaternion(world);
          const axis = new THREE.Vector3(0,1,0).applyQuaternion(world.clone().invert());
          a.headTurn = turnToward(a.headTurn, headYaw(a.root.rotation.y, Math.atan2(player.x-a.root.position.x,player.z-a.root.position.z)),dt);
          // Bone-local world up accounts for MakeHuman's tilted bind axes.
          const delta = angleDelta(Math.atan2(facing.x,facing.z),a.root.rotation.y+a.headTurn);
          a.head.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,delta));
        } else a.headTurn = 0;
        stats.updatedMixers++;
      } else stats.culledMixers++;
    }
    if (active) {
      active.head.getWorldPosition(point); point.y += .3; point.project(stage.camera);
      bubble.hidden = point.z < -1 || point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1;
      if (!bubble.hidden) {
        const bounds = overlay.getBoundingClientRect();
        const x = (acrossScreen(point.x) + 1) * innerWidth / 2 - bounds.left, y = (1-point.y) * innerHeight / 2 - bounds.top;
        bubble.style.left = `${Math.max(0, Math.min(bounds.width - bubble.offsetWidth, x - bubble.offsetWidth / 2))}px`;
        bubble.style.top = `${Math.max(0, Math.min(bounds.height - bubble.offsetHeight, y - bubble.offsetHeight))}px`;
      }
    }
    if (params.get('walkers') === 'debug') updateDebug();
  });
  const debug = new THREE.Group(); debug.name = 'Walker patrol debug'; markDynamic(debug);
  let debugCubit = 0;
  function updateDebug() {
    if (debugCubit === options.cubit()) return;
    debugCubit = options.cubit();
    for (const child of [...debug.children]) { (child as THREE.Line).geometry.dispose(); ((child as THREE.Line).material as THREE.Material).dispose(); debug.remove(child); }
    for (const a of actors) {
      const points = a.spec.loop.map(([x,z]) => new THREE.Vector3(x*debugCubit,ground(a,x*debugCubit,z*debugCubit)+.06,z*debugCubit));
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({ color: a.spec.kind === 'priest' ? 0xffdc88 : a.spec.kind === 'woman' ? 0xee92eb : 0x69e4e4, depthTest: false, transparent: true }));
      line.renderOrder = 999; markDynamic(line); debug.add(line);
    }
  }
  if (params.get('walkers') === 'debug') { debug.userData.moving = false; stage.scene.add(debug); stage.addDynamic(debug); void ready.then(() => { debugCubit = 0; updateDebug(); }); }
  const result = { root, actors, ready, stats, validate, stage };
  if (import.meta.env.DEV || params.get('walkers') === 'debug') (globalThis as unknown as Record<string,unknown>).__walkers = result;
  return result;
}
