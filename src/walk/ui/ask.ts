// "What is that?": tap (or, with the mouse held by the walk, click on) a thing and its name, its words and its verse come up.
// The things are the tour's own subjects (Stop.at) and the words are the tour's own captions, so nothing is said here that
// the walk does not already say with a reference.
import * as THREE from 'three';
import { onLocale, t } from '../../locale.ts';
import type { Stop } from '../tour.ts';
import { installWalkPassage } from './passage.ts';
import { placeLine, refFor } from './tour-ui.ts';
import { onRussianReady } from '../ru-static/load.ts';
import { shown } from '../shown.ts';
import { acrossScreen } from '../compass.ts';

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
/** The thing under (x, y) on a view w × h: nearest on screen within `radius` px, in reach, with no wall between. While the tour stands at a
 *  stop and nothing is in plain view there, a solid before the stop's own subject (a horn of the altar, the next lampstand, a row of pillars)
 *  does not hide it: a tap within `radius` of that subject names it. */
export function pick(list: readonly Thing[], camera: THREE.PerspectiveCamera, x: number, y: number, w: number, h: number,
  colliders: readonly THREE.Box3[], radius = 64): Thing | null {
  camera.updateMatrixWorld();
  const eye = camera.getWorldPosition(new THREE.Vector3()), ray = new THREE.Ray(eye), hit = new THREE.Vector3(), p = new THREE.Vector3();
  let best: Thing | null = null, nearest = radius;
  for (const thing of list) {
    const far = eye.distanceTo(thing.at);
    p.copy(thing.at).project(camera);
    if (far > REACH || p.z > 1 || p.z < -1) continue;
    const off = Math.hypot((acrossScreen(p.x) + 1) / 2 * w - x, (1 - p.y) / 2 * h - y);
    if (off >= nearest) continue;
    ray.direction.copy(thing.at).sub(eye).normalize();
    if (colliders.some((c) => !c.containsPoint(thing.at) && !c.containsPoint(eye) && ray.intersectBox(c, hit) && hit.distanceTo(eye) < far - SKIN)) continue;
    best = thing; nearest = off;
  }
  if (best) return best;
  const now = shown.at(), subject = now && things([now.stop], now.cubit)[0];
  if (!subject) return null;
  p.copy(subject.at).project(camera);
  return p.z <= 1 && p.z >= -1 && Math.hypot((acrossScreen(p.x) + 1) / 2 * w - x, (1 - p.y) / 2 * h - y) < radius ? subject : null;
}

export function installAsk() {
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
    ref!.textContent = verse;
  };
  render();
  onLocale(render);
  onRussianReady(render);
  const show = (thing: Thing | null) => { shown = thing; card.hidden = !thing; if (thing) hint.hidden = true; render(); };
  close!.addEventListener('click', () => show(null));
  document.addEventListener('walk-leave', () => show(null));   // another stop, or the tour goes on

  // taught once a visit, the first time the walker has the building to themselves
  const hud = document.getElementById('hud'), bar = document.getElementById('tour-bar');
  let taught = false;
  const teach = () => {
    if (taught || !hud || hud.hidden || (bar && !bar.hidden)) return;
    taught = true; hint.hidden = false;
    setTimeout(() => { hint.hidden = true; }, 6000);
  };
  for (const el of [hud, bar]) if (el) new MutationObserver(() => { teach(); if (hud?.hidden) show(null); }).observe(el, { attributes: true, attributeFilter: ['hidden'] });

  teach(); // free walking may already have begun while the guide loaded
  return show;
}
