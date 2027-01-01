import { walkSession, saveStop } from '../gallery/walk-session.ts';
import type * as THREE from 'three';
import { fetchPart, optionalPart } from './late.ts';
import { OPENING, settledCamera, installTourFraming, type WalkName } from './tour-framing.ts';
import type { Stop, Tour } from './tour.ts';
import type { Stage } from './render/stage.ts';

type Guide = typeof import('./guide.ts');
interface Options {
  stage: Stage; walk: WalkName; stops: readonly Stop[];
  cubit: () => number; colliders: () => readonly THREE.Box3[];
}

const loadGuide = (n: number) => fetchPart('guide', () => import('./guide.ts'), n);
export function prepareGuide({ stage, walk, stops, cubit, colliders }: Options, load = loadGuide) {
  const { camera, renderer } = stage;
  const canvas = renderer.domElement;
  OPENING.frame = aspect => settledCamera(walk, 0, stops[0]!, aspect, cubit(), colliders());

  let connect: (guide: Guide, tour: Tour) => void;
  let live = false, painted = false;
  let pending: (() => void)[] = [];
  const request = optionalPart(load, part => {
    const tour = new part.TourPlayer(cubit(), stops);
    installTourFraming(tour, camera, walk, stops, cubit, colliders);
    tour.handheld = stage.tier !== 'phone' && !stage.shot;
    answer = part.installAsk();
    pick = part.pick;
    things = part.things;
    const id = document.documentElement?.dataset?.walk;
    if (id && !stage.shot) {
      tour.onArrival = (index, total) => saveStop(id, index, total);
      walkSession.ask = answer;
      walkSession.visible = () => {
        const { width, height } = canvas.getBoundingClientRect();
        return pick(things(stops, cubit()), camera, width / 2, height / 2, width, height, colliders(), Math.min(width, height) / 2);
      };
    }
    live = true;
    connect(part, tour);
    document.body.dataset.guide = 'ready';
    for (const action of pending.splice(0)) action();
  });
  const started = stage.firstPicture.then(() => {
    painted = true;
    document.getElementById('walk-sound')?.addEventListener('click', request);
    return request();
  });
  // Camera and performance tools read the player at __stage.ready. Only
  // their inspection waits for the first attempt, never the visible scene.
  if (!stage.bakeExport && (stage.shot || import.meta.env?.DEV)) stage.waitFor(started);
  function run(action: () => void) {
    if (live) return action();
    pending.push(action);
    if (painted) request();
  }
  // Next normally belongs to the ending card. During a slow load it already
  // needs to accept taps, even though free walking can start immediately.
  const next = document.getElementById('tour-next')!;
  next.addEventListener('click', () => { if (!live) run(() => next.click()); });
  const cancel = () => { if (!live) { pending = []; press = null; } };
  for (const id of ['enter', 'walk-exit']) document.getElementById(id)?.addEventListener('click', cancel);

  let answer: ReturnType<Guide['installAsk']>, pick: Guide['pick'], things: Guide['things'];
  let press: { event: PointerEvent; resolve: () => ReturnType<Guide['pick']> } | null = null;
  const hud = document.getElementById('hud');
  canvas.addEventListener('pointerdown', e => {
    if (hud?.hidden) return;
    const { width, height, left, top } = canvas.getBoundingClientRect();
    const locked = document.pointerLockElement === canvas;
    const x = locked ? width / 2 : e.clientX - left, y = locked ? height / 2 : e.clientY - top;
    // A touch can move the camera before pointerup. Keep the world pose
    // (the live camera is parented to the walker), projection and scale.
    const unit = cubit(), solids = colliders();
    const hit = (eye: THREE.PerspectiveCamera) => pick(things(stops, unit), eye, x, y, width, height, solids, locked ? 96 : 64);
    if (live) {
      const thing = hit(camera);
      press = { event: e, resolve: () => thing };
    } else {
      camera.updateWorldMatrix(true, false);
      const eye = camera.clone();
      camera.matrixWorld.decompose(eye.position, eye.quaternion, eye.scale);
      press = { event: e, resolve: () => hit(eye) };
    }
  });
  canvas.addEventListener('pointercancel', () => { press = null; });
  canvas.addEventListener('pointerup', e => {
    const p = press;
    press = null;
    if (!p || p.event.pointerId !== e.pointerId || e.timeStamp - p.event.timeStamp >= 400 ||
        Math.hypot(e.clientX - p.event.clientX, e.clientY - p.event.clientY) >= 10) return;
    run(() => { if (!hud?.hidden) answer(p.resolve()); });
  });
  return {
    run, cancel,
    connect(install: typeof connect) { connect = install; },
  };
}
