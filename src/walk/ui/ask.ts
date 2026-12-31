// "What is that?": tap (or, with the mouse held by the walk, click on) a thing and its name, its words and its verse come up.
// The things are the tour's own subjects (Stop.at) and the words are the tour's own captions, so nothing is said here that
// the walk does not already say with a reference.
import * as THREE from 'three';
import { onLocale, t } from '../../locale.ts';
import type { Stop } from '../tour.ts';
import { rememberRef, installWalkPassage } from './passage.ts';
import { placeLine, refFor } from './tour-ui.ts';
import { refIn } from '../ru.ts';

export interface Thing { stop: Stop; at: THREE.Vector3 }

/** One thing per subject: of two stops on the same object the closer view's words win; overviews (seen from far off) name no one object. */
export function things(stops: readonly Stop[], cubit: number): Thing[] {
  const near = (s: Stop) => Math.hypot(s.at.x - s.x, s.at.z - s.z);
  const out: Thing[] = [];
  for (const stop of [...stops].filter((s) => near(s) <= 60).sort((a, b) => near(a) - near(b))) {
    const a = stop.ask ?? { ...stop.at, y: stop.atY ?? 2 };
    const at = new THREE.Vector3(a.x * cubit, a.y * cubit, a.z * cubit);
    if (!out.some((o) => o.at.distanceTo(at) < 3 * cubit)) out.push({ stop, at });
  }
  return out;
}

const REACH = 30;    // metres
const SKIN = .35;    // metres: a solid this close in front of the point is taken for the thing itself (its own box is excused below)
/** The thing under (x, y) on a view w × h: nearest on screen within `radius` px, in reach, with no wall between. */
export function pick(list: readonly Thing[], camera: THREE.PerspectiveCamera, x: number, y: number, w: number, h: number,
  colliders: readonly THREE.Box3[], radius = 64): Thing | null {
  camera.updateMatrixWorld();
  const eye = camera.getWorldPosition(new THREE.Vector3()), ray = new THREE.Ray(eye), hit = new THREE.Vector3(), p = new THREE.Vector3();
  let best: Thing | null = null, nearest = radius;
  for (const thing of list) {
    const far = eye.distanceTo(thing.at);
    p.copy(thing.at).project(camera);
    if (far > REACH || p.z > 1 || p.z < -1) continue;
    const off = Math.hypot((p.x + 1) / 2 * w - x, (1 - p.y) / 2 * h - y);
    if (off >= nearest) continue;
    ray.direction.copy(thing.at).sub(eye).normalize();
    if (colliders.some((c) => !c.containsPoint(thing.at) && !c.containsPoint(eye) && ray.intersectBox(c, hit) && hit.distanceTo(eye) < far - SKIN)) continue;
    best = thing; nearest = off;
  }
  return best;
}

export function installAsk(o: { stops: readonly Stop[]; camera: THREE.PerspectiveCamera; canvas: HTMLElement; cubit: () => number; colliders: () => readonly THREE.Box3[] }) {
  const card = document.createElement('div');
  card.id = 'walk-ask';
  card.hidden = true;
  card.setAttribute('role', 'region');
  card.innerHTML = '<h3></h3><p></p><button type="button" class="wa-ref"></button><button type="button" class="wa-close">×</button>';
  const [title, words, ref, close] = Array.from(card.children) as HTMLElement[];
  installWalkPassage(ref!);
  const hint = document.createElement('p');
  hint.id = 'walk-ask-hint';
  hint.hidden = true;
  document.body.append(card, hint);

  let shown: Thing | null = null;
  const render = () => {
    hint.textContent = t('Tap a thing to ask what it is', '点一样东西，看看它是什么', 'Коснитесь предмета, чтобы узнать, что это');
    close!.setAttribute('aria-label', t('Close', '关闭', 'Закрыть'));
    if (!shown) return;
    const s = shown.stop, caption = t(s.en, s.zh, s.ru ?? s.en);
    title!.textContent = s.title ? t(s.title.en, s.title.zh, s.title.ru) : placeLine(caption);
    words!.textContent = caption;
    const verse = refFor(s.ref);
    rememberRef(verse, refIn(s.ref, 'en'));
    ref!.textContent = verse;
  };
  render();
  onLocale(render);
  const show = (thing: Thing | null) => { shown = thing; card.hidden = !thing; if (thing) hint.hidden = true; render(); };
  close!.addEventListener('click', () => show(null));

  // taught once a visit, the first time the walker has the building to themselves
  const hud = document.getElementById('hud'), bar = document.getElementById('tour-bar');
  let taught = false;
  const teach = () => {
    if (taught || !hud || hud.hidden || (bar && !bar.hidden)) return;
    taught = true; hint.hidden = false;
    setTimeout(() => { hint.hidden = true; }, 6000);
  };
  for (const el of [hud, bar]) if (el) new MutationObserver(() => { teach(); if (hud?.hidden) show(null); }).observe(el, { attributes: true, attributeFilter: ['hidden'] });

  // Picked at the press, before the walk answers the same touch (a touch ends a tour and may set the walker down elsewhere).
  let press: { x: number; y: number; time: number; id: number; thing: Thing | null } | null = null;
  o.canvas.addEventListener('pointerdown', (e) => {
    if (hud?.hidden) return;
    const box = o.canvas.getBoundingClientRect(), locked = document.pointerLockElement === o.canvas;
    const x = locked ? box.width / 2 : e.clientX - box.left, y = locked ? box.height / 2 : e.clientY - box.top;
    press = { x: e.clientX, y: e.clientY, time: e.timeStamp, id: e.pointerId, thing: pick(things(o.stops, o.cubit()), o.camera, x, y, box.width, box.height, o.colliders(), locked ? 96 : 64) };
  });
  o.canvas.addEventListener('pointerup', (e) => {
    const p = press;
    press = null;
    // a tap, not a look-round or a thumb on the stick
    if (p && p.id === e.pointerId && e.timeStamp - p.time < 400 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) show(p.thing);
  });
  return () => show(null);
}
