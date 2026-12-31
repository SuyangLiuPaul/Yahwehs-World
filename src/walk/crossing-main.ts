// The crossing of the sea, Exodus 14: the page. The order of work is the other walks' own (sinai-main.ts); what is different is said here.
import './style.css';
import './sinai.css';   // the note under the verse
import * as THREE from 'three';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { bindInputUi } from './hud-input.ts';
import { CROSSING_LOOK } from './crossing-look.ts';
import { buildShore } from './crossing-shore.ts';
import { buildWater } from './crossing-water.ts';
import { buildPillar } from './crossing-pillar.ts';
import { addCrossingPeople } from './crossing-people.ts';
import { CROSSING_TOUR } from './crossing-tour.ts';
import { clearFor, CROSSING_PHONE, CROSSING_SUBJECTS, CROSSING_WIDE } from './crossing-views.ts';
import { divided, HOURS, LIGHT, STATE_OF_STOP, stateAt, type WalkState } from './crossing-states.ts';
import { BOWLS, ground, HALF, hills, offshore, PILLAR, waterSolids } from './crossing-plan.ts';
import { CLOUD } from './sinai-rock.ts';
import { bringFraming } from './tour-framing.ts';
import { addLevels, freeCopies, freePictures, lighten } from './phone-lod.ts';
import { PHONE } from './quality.ts';
import { createStage } from './render/stage.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { addMotes } from './render/atmosphere.ts';
import { addBirds } from './render/life.ts';
import { materialsReady } from './materials.ts';
import { libraryReady } from './library/materials.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { installUpdateChecker } from '../updates.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/crossing.ts'));
bringFraming('crossing', CROSSING_SUBJECTS, CROSSING_PHONE, CROSSING_WIDE);

loadingSteps(5);
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'crossing', variant: null });
await yieldToUI(); // the set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
loadingStep();

// the ground each of the tour's cameras looks over, kept clear of tents, stones and people
const clear = clearFor(CROSSING_TOUR, PHONE), still = stage.shot || matchMedia('(prefers-reduced-motion: reduce)').matches;
const shore = buildShore(stage, { clear, still });
await yieldToUI(); loadingStep();
const water = buildWater(stage, still);
await yieldToUI(); loadingStep();
const pillar = buildPillar(stage, still), floorAt = shore.floor;
const people = addCrossingPeople(stage, { floor: floorAt, clear, tent: (x, z, room) => shore.tents.some((p) => Math.hypot(p.x - x, p.z - z) < room), still });
await yieldToUI(); loadingStep();

// ── the account, in its order (crossing-states.ts) ─────────────────────────────────────────────────────────────────────────────────────
let walkState: WalkState = 'camp';
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const fixed = [
  ...shore.tents.map((p) => { const r = Math.min(p.l, p.w) * 0.62; return box(p.x - r, p.x + r, -2, 6, p.z - r, p.z + r); }),
  ...shore.blocks.map((b) => box(b.x - b.r, b.x + b.r, b.y - 2, b.y + 2, b.z - b.r, b.z + b.r)),
  box(BOWLS.x - 0.9, BOWLS.x + 0.9, -2, 3.4, BOWLS.z - 0.8, BOWLS.z + 0.7),
];
const standing = waterSolids(true), whole = waterSolids(false), colliders: THREE.Box3[] = [];
/** Where a person can go: the camp's valley, the way through, the far shore. Elsewhere the ground is held to be too steep. */
const walkFloor = (x: number, z: number) => { const y = floorAt(x, z); return x < -262 || x > 198 || Math.abs(z) > 62 || hills(x, z) > ground(x, z) + 0.8 ? y + 60 : y; };
const stateBtn = document.getElementById('state-toggle')!;
function setWalkState(st: WalkState) {
  const changed = st !== walkState; walkState = st; const light = LIGHT[st], at = PILLAR[st], hour = HOURS[st], foot = new THREE.Vector3(at.x, floorAt(at.x, at.z), at.z);
  CLOUD.sun.value.set(+(st === 'camp'), +divided(st), +(st === 'morning'));
  shore.setState(st); people.setState(st); water.set(hour, divided(st), foot.clone().setY(foot.y + 34)); pillar.set(foot, hour);
  colliders.splice(0, colliders.length, ...fixed, ...(divided(st) ? standing : whole), ...people.solids());
  if (changed || stage.variant !== light) { stage.setVariant(light); stage.markShadowsDirty(); }
  // the button says what a press will show
  stateBtn.setAttribute('aria-pressed', String(divided(st)));
  stateBtn.textContent = st === 'camp' ? t('Night', '夜间', 'Ночь') : st === 'morning' ? t('Evening', '傍晚', 'Вечер') : t('Daybreak', '天亮', 'Рассвет');
}
/** the hour goes on, or back to the beginning; nobody is left standing where the sea will be */
function nextHour() {
  const next: WalkState = walkState === 'camp' ? 'night' : walkState === 'morning' ? 'camp' : 'morning', { x, z } = walker.position;
  setWalkState(next); if (next === 'camp') spawn(); else if (next === 'morning' && offshore(x, z) > -4) walker.moveTo(HALF + 20, 2, Math.PI / 2, 6);
  last = ''; updateHud();
}
function veil(then: () => void) {
  const fade = document.getElementById('view-transition')!; fade.style.transition = 'opacity 0.6s ease'; fade.style.opacity = '1';
  setTimeout(() => { then(); fade.style.opacity = '0'; setTimeout(() => { fade.style.transition = ''; }, 650); }, 600);
}

const jobs: Promise<unknown>[] = [people.ready];
{
  addBirds(stage, { kind: 'swallow', count: 7, centre: new THREE.Vector3(-150, 0, 0), radius: 80, height: 34 });
  // the east wind carries grit over the way all night (14:21)
  const grit = addMotes(stage, { kind: 'dust', centre: new THREE.Vector3(0, -12, 0), size: new THREE.Vector3(200, 9, 18), count: PHONE ? 60 : 160 });
  stage.onFrame(() => { grit.visible = divided(walkState); });
}

const walker = new Walker(camera, canvas, colliders, { floorY: walkFloor });
scene.add(walker.yaw);
bindInputUi(walker);
const spawn = () => walker.moveTo(-206, 1.5, -1.35, 5);
spawn();
setWalkState('camp');

const ui = installTourUi({ stage, title: { en: 'The crossing of the sea', zh: '过海', ru: 'Переход через море' }, sound: { bed: '/walks/sound/tabernacle.m4a' } });

const gateEl = document.getElementById('gate')!, hudEl = document.getElementById('hud')!, whereEl = document.getElementById('where')!, verseEl = document.getElementById('verse')!, noteEl = document.getElementById('said')!;
const tourBarEl = document.getElementById('tour-bar')!, tourFillEl = tourBarEl.querySelector('i') as HTMLElement, tourToggleEl = document.getElementById('tour-toggle')!;
const stopSelectEl = document.getElementById('tour-stop') as HTMLSelectElement, veilFadeEl = document.getElementById('view-transition')!, youEl = document.getElementById('p-you');
const showToggle = (next: 'pause' | 'play') => {
  tourToggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  tourToggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (visible: boolean) => { gateEl.classList.toggle('hidden', !visible); };

interface Zone { zh: string; en: string; ru: string; ref: string; test: (x: number, z: number) => boolean }
const ZONES: Zone[] = [
  { en: 'The dough in its kneading bowls', zh: '抟面盆里的生面', ru: 'Тесто в квашнях', ref: '出 12:34 · Ex 12:34', test: (x, z) => Math.hypot(x - BOWLS.x, z - BOWLS.z) < 5 },
  { en: 'The camp by the sea', zh: '海边的营', ru: 'Стан у моря', ref: '出 14:2 · Ex 14:2', test: (x) => x < -146 },
  { en: 'The edge of the sea', zh: '海边', ru: 'Берег моря', ref: '出 14:21 · Ex 14:21', test: (x, z) => x < 0 && offshore(x, z) < 4 },
  { en: 'On dry ground in the midst of the sea', zh: '海中的干地', ru: 'По суше среди моря', ref: '出 14:22 · Ex 14:22', test: (x, z) => offshore(x, z) >= 0 },
  { en: 'The far shore', zh: '对岸', ru: 'Другой берег', ref: '出 14:29–30 · Ex 14:29–30', test: () => true },
];

const TALLY: [string, string, string, string, string][] = [
  ['2', 'walls of water, right and left', '道水墙，在左右', '出 14:22 · Ex 14:22', 'стены воды, справа и слева'],
  ['1', 'night of a strong east wind', '夜的大东风', '出 14:21 · Ex 14:21', 'ночь сильного восточного ветра'],
  ['7', 'stops, from evening to daybreak', '站，从傍晚到天亮', '出 14 · Ex 14', 'остановок, от вечера до рассвета'],
];
function renderTally() { document.getElementById('tally')!.innerHTML = TALLY.map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`).join(''); }

let tour: Tour | undefined, last = '';
const guide = prepareGuide({ stage, walk: 'crossing', stops: CROSSING_TOUR, cubit: () => 1, colliders: () => colliders });
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (tour!.running) showToggle('pause'); last = ''; ui.stop(stop, i); stage.setZone(stop.zone ?? null); updateHud(); };
  ui.connect(part, { id: 'crossing', tour, count: CROSSING_TOUR.length, inspectStop, endTour, startTour });
  part.installTakeover({ walker, tour, stops: CROSSING_TOUR, holding: () => !!(tour?.running || tour?.paused), canStand: () => { const { x, y, z } = walker.position; return Math.abs(walkFloor(x, z) + 1.65 - y) < 2.2; }, endTour });
  installCapture({ tour, stops: CROSSING_TOUR, camera, scene, walker, inspectStop, setZone: (z) => stage.setZone(z) });
});

function updateHud() {
  const { x, z } = walker.position;
  youEl?.setAttribute('cx', Math.max(-258, Math.min(214, x)).toFixed(1)); youEl?.setAttribute('cy', Math.max(-86, Math.min(86, z)).toFixed(1));
  const held = tour && (tour.running || tour.paused) ? CROSSING_TOUR[Math.max(0, tour.currentIndex)]! : null, at = held ?? ZONES.find((q) => q.test(x, z))!, key = `${held ? 's' : 'z'}${at.en}`;
  if (key === last) return; last = key;
  whereEl.textContent = t(at.en, at.zh, at.ru); verseEl.textContent = refFor(at.ref); noteEl.textContent = held ? t(held.note.en, held.note.zh, held.note.ru) : '';
  if (held) { stopSelectEl.value = String(tour!.currentIndex); tourFillEl.style.width = `${(tour!.currentIndex + 1) / CROSSING_TOUR.length * 100}%`; }
}
const openTour = () => { setGate(false); hudEl.hidden = false; tourBarEl.hidden = false; tourToggleEl.hidden = false; };
function startTour() {
  if (!tour) return guide.run(startTour);
  openTour(); showToggle('pause'); setWalkState('camp'); ui.start(); tour.start(walker.pose); updateHud();
}
function endTour() {
  ui.dismissEnd(); guide.cancel(); tour?.stop(); stage.setZone(null); last = '';
  tourToggleEl.hidden = true; tourBarEl.hidden = true; veilFadeEl.style.opacity = '0';
  // set down on the ground under the eye, or back on the plain where nobody could stand
  const { x, z } = walker.position, y = floorAt(x, z);
  if (walkFloor(x, z) > y + 1) spawn(); else walker.moveTo(x, z, walker.yaw.rotation.y, y + 2.4);
  updateHud();
}
function inspectStop(index: number) {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(CROSSING_TOUR.length - 1, index)); openTour(); tour.pause(); veilFadeEl.style.opacity = '0';
  setWalkState(STATE_OF_STOP(i)); walker.setPose(tour.goTo(i)); showToggle('play'); last = ''; updateHud();
}
function exitWalk() { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false); hudEl.hidden = false; spawn(); setWalkState('camp'); last = ''; updateHud();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } else if (tour?.paused) { tour.resume(); showToggle('pause'); } else startTour(); });
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));
stateBtn.addEventListener('click', () => { if (tour?.running || tour?.paused) endTour(); veil(nextHour); });
document.getElementById('model-info')!.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } (document.getElementById('assumptions') as HTMLDialogElement).showModal(); });
// the small plan: a press on a place sets the walker down there
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => { const [x, z, yaw] = (el.dataset.jump ?? '').split(',').map(Number); if (tour?.running || tour?.paused) endTour(); setWalkState((el.dataset.hour ?? 'camp') as WalkState); setGate(false); hudEl.hidden = false; walker.moveTo(x!, z!, yaw!, floorAt(x!, z!) + 2.4); last = ''; updateHud(); });
});
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.code === 'Escape') { if (!hudEl.hidden) exitWalk(); } else if (e.key.toLowerCase() === 't') { if (tour?.running) endTour(); else startTour(); }
});

installSiteMenu(); installUpdateChecker();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch')!);
const applyLocale = () => {
  applyStatic(); renderTally(); last = '';
  stopSelectEl.replaceChildren(...CROSSING_TOUR.map((s, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = `${i + 1} / ${CROSSING_TOUR.length} · ${t(s.en, s.zh, s.ru)}`; return o; }));
  stopSelectEl.value = String(Math.max(0, tour?.currentIndex ?? 0)); setWalkState(walkState); updateHud();
};
applyLocale(); onLocale(applyLocale); onRussianReady(applyLocale);

let sceneReady = false;
const readyPromise = (async () => {
  await Promise.all([materialsReady(), ...jobs]); await libraryReady(); sceneReady = true;
  colliders.push(...people.solids());
  // once only: a second addLevels would let the crowds' shadow copies, which wear no dye, into the picture (`lighten` calls it for the whole scene)
  if (!PHONE) for (const c of people.crowds) await addLevels(c);
  else {
    await lighten(scene, camera, stage.statics, { still: (m) => /^(Tents|Tent poles|Shore stones|Pebbles|Shells|Weed)/.test(m.name) }); freeCopies(scene);
  }
  stage.markShadowsDirty();
  await stage.precompile(); if (PHONE) freePictures(scene, renderer);
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });

// The other three lights are made ready after the first picture rather than before it, one at a time with frames between them.
async function warmOther() { for (const v of ['night', 'watch', 'morning']) { stage.prewarmVariant(v); await new Promise((r) => setTimeout(r, 250)); } }

let changing = false, turning = false;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  if (handover === 'waiting') return;                      // nothing is drawn behind the opaque loading screen
  if (handover === 'done' && document.hidden) return;
  if (tour?.running || tour?.settling) {
    // every stop is come to by a cut: the light, the weather and the people change in the dark of it
    const want = STATE_OF_STOP(tour.currentIndex);
    if (want !== walkState && (tour.settling || tour.fade > 0.94 || tour.currentIndex === 0)) setWalkState(want);
    const pose = tour.update(dt); if (pose) walker.setPose(pose);
    veilFadeEl.style.opacity = tour.fade.toFixed(3); changing = true;
  } else { if (changing) { changing = false; veilFadeEl.style.opacity = '0'; } if (!tour?.paused) {
    walker.update(dt);
    // the hour goes on with the one who walks: the sea opens before him, and closes when he is over
    if (!turning && !hudEl.hidden) { const { x, z } = walker.position, next = stateAt(x, z, walkState); if (next !== walkState) { turning = true; veil(() => { setWalkState(next); last = ''; turning = false; }); } }
  } }
  people.update(stage.time, camera);
  updateHud();
  stage.render(dt);
  if (handover === 'ready') {
    handover = 'done'; pageReady(); stage.pictureDrawn();
    const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (idle) idle(() => void warmOther(), { timeout: 4000 }); else setTimeout(() => void warmOther(), 1200);
  }
});

const handle = {
    scene, camera, renderer, stage, walker, people, shore, water, pillar, colliders, platforms: [], floorY: walkFloor, floorAt, look: CROSSING_LOOK, CUBIT: 1,
    get tour() { return tour; }, get materialsReady() { return sceneReady; }, ready: readyPromise, updateHud, startTour, endTour, TOUR: CROSSING_TOUR, inspectStop,
    get walkState() { return walkState; }, setWalkState, snapshot() { stage.render(0); return canvas.toDataURL('image/png'); },
};
Object.assign(globalThis, { __crossing: handle, __walk: handle });
