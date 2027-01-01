// Babylon in the days of the exiles, 2 Kings 24–25, Psalm 137, Jeremiah 29 and Daniel 1–6: the page. The order of work is the other walks' own (temple-main.ts); what is different is said here.
import './style.css';
import './babylon.css';
import * as THREE from 'three';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { bindInputUi } from './hud-input.ts';
import { buildCity } from './babylon-city.ts';
import { buildLand, WILLOWS } from './babylon-land.ts';
import { buildThings } from './babylon-things.ts';
import { addBabylonPeople } from './babylon-people.ts';
import { BABYLON_TOUR } from './babylon-tour.ts';
import { BABYLON_PHONE, BABYLON_SUBJECTS, BABYLON_WIDE, clearFor } from './babylon-views.ts';
import { BABYLON_LOOK } from './babylon-look.ts';
import { bringFraming } from './tour-framing.ts';
import { LIGHT_OF, STATE_OF_STOP, type WalkState } from './babylon-states.ts';
import { BRIDGE, HALL, HOUSE, offCanal, offRiver, plot } from './babylon-plan.ts';
import { addLevels, freeCopies, freePictures, lighten } from './phone-lod.ts';
import { PHONE } from './quality.ts';
import { createStage } from './render/stage.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { addMotes } from './render/atmosphere.ts';
import { addAnimals, addBirds } from './render/life.ts';
import { materialsReady } from './materials.ts';
import { libraryReady } from './library/materials.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { installUpdateChecker } from '../updates.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/babylon.ts'));

loadingSteps(5);
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'babylon', variant: null });
await yieldToUI(); // the set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
loadingStep();

bringFraming('babylon', BABYLON_SUBJECTS, BABYLON_PHONE, BABYLON_WIDE);
// the ground each of the tour's cameras looks over, kept clear of palms, beasts and people
const clear = clearFor(BABYLON_TOUR, PHONE);
const city = buildCity({ phone: PHONE });
scene.add(city.group); stage.addStatic(city.group, { wear: false });
await yieldToUI(); loadingStep();
const land = buildLand(stage, { clear });
await yieldToUI(); loadingStep();
/** the ground as it is drawn: the paving of the way and of the courts lies a hand above the earth */
const floorAt = (x: number, z: number) => (Math.abs(x) < 10 && z > -180 && z < 262) || (z > 34 && x > -200 && x < -14) ? 0.05 : Math.abs(x) < BRIDGE.half && z > BRIDGE.z0 && z < BRIDGE.z1 ? BRIDGE.y : land.drawn(x, z);
const things = buildThings(stage, { floor: floorAt, home: city.home, mats: city.mats });
const people = addBabylonPeople(stage, { floor: floorAt, clear });
await yieldToUI(); loadingStep();
// the hall is lit by its lamps and its doors, the upper room by its windows
stage.setZones([
  { name: 'hall', ev: 0.9, sunless: true, fog: false, env: 0.24, test: (p) => p.x > HALL[0] && p.x < HALL[1] && p.z > HALL[2] - 1 && p.z < HALL[3] + 2 && p.y < 10 },
  { name: 'room', ev: 0.75, fog: false, env: 0.8, test: (p) => p.x > HOUSE.room[0] && p.x < HOUSE.room[1] && p.z > HOUSE.room[2] && p.z < HOUSE.room[3] && p.y > HOUSE.floor },
  { name: 'open', ev: 0 },
]);

// ── the account, in its order (babylon-states.ts) ─────────────────────────────────────────────────────────────────────────────────────
let walkState: WalkState = 'led';
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const fixed = [
  ...city.solids, ...things.solids(),
  ...WILLOWS.map(([x, z, s]) => box(x - 0.42 * s, x + 0.42 * s, -3, 6, z - 0.42 * s, z + 0.42 * s)),
  ...land.palms.map((p) => box(p.x - 0.35, p.x + 0.35, -2, 6, p.z - 0.35, p.z + 0.35)),
  ...[-1, 1].map((s) => box(s * BRIDGE.half - 0.12, s * BRIDGE.half + 0.12, -1, 1.5, BRIDGE.z0 + 0.5, BRIDGE.z1 - 0.5)),
];
const colliders: THREE.Box3[] = [];
/** Where a person can go: not into the water, and not off the edge of the drawn country. Elsewhere the ground is held to be too steep. */
const walkFloor = (x: number, z: number) => {
  const y = floorAt(x, z), bridge = Math.abs(x) < BRIDGE.half && z > BRIDGE.z0 && z < BRIDGE.z1;
  if (x < -300 || x > 400 || z < -420 || z > 256 || offRiver(x, z) < 68 || (offCanal(x, z) < 12.4 && !bridge)) return y + 60; return y;
};
const stateBtn = document.getElementById('state-toggle')!;
function setWalkState(st: WalkState) {
  const changed = st !== walkState, light = LIGHT_OF[st]; walkState = st; things.setState(st); people.setState(st);
  colliders.splice(0, colliders.length, ...fixed, ...people.solids());
  if (changed || stage.variant !== light) { stage.setVariant(light); stage.markShadowsDirty(); }
  // the button says what a press will show
  stateBtn.setAttribute('aria-pressed', String(light === 'late'));
  stateBtn.textContent = light === 'late' ? t('Morning', '上午', 'Утро') : t('Evening', '傍晚', 'Вечер');
}
function veil(then: () => void) {
  const fade = document.getElementById('view-transition')!; fade.style.transition = 'opacity 0.6s ease'; fade.style.opacity = '1';
  setTimeout(() => { then(); fade.style.opacity = '0'; setTimeout(() => { fade.style.transition = ''; }, 650); }, 600);
}

const jobs: Promise<unknown>[] = [people.ready];
{
  const herds: THREE.Object3D[] = [], keep = (p: Promise<unknown>) => p.then((g) => { if (g instanceof THREE.Object3D) herds.push(g); });
  const flock = (x: number, z: number, n: number, k: number) => Array.from({ length: n }, (_, i) => ({ x: x + Math.sin(i * 2.2 + k) * 6, z: z + Math.cos(i * 1.7 + k) * 4, yaw: i * 1.9 + k })).filter((s) => !clear(s.x, s.z, 1.5) && plot(s.x, s.z).e < -1.2);
  jobs.push(keep(addAnimals(stage, { url: '/walks/assets/oga-sheep.glb', height: 0.85, tint: '#cfc6b2', tintAmount: 0.7, ground: floorAt, name: 'Sheep by the canal', spots: flock(88, -256, PHONE ? 5 : 9, 1) })));
  jobs.push(keep(addAnimals(stage, { url: '/walks/assets/qt-donkey.glb', height: 1.3, tint: '#8a7a68', tintAmount: 0.2, ground: floorAt, name: 'Donkeys', clips: ['Idle', 'Eating'], spots: [{ x: 29, z: -281.5, yaw: 1.2 }, { x: 62, z: -287.8, yaw: 0.2 }] })));
  addBirds(stage, { kind: 'swallow', count: 9, centre: new THREE.Vector3(0, 0, -40), radius: 60, height: 26 });
  addBirds(stage, { kind: 'dove', count: PHONE ? 4 : 8, centre: new THREE.Vector3(50, 0, 150), radius: 26, height: 11 });
  addMotes(stage, { kind: 'dust', centre: new THREE.Vector3(0, 3, -60), size: new THREE.Vector3(18, 6, 90), count: PHONE ? 40 : 110 });
  stage.onFrame(() => { for (const h of herds) h.visible = walkState !== 'feast'; });
}

const walker = new Walker(camera, canvas, colliders, { platforms: city.platforms, floorY: walkFloor });
scene.add(walker.yaw);
bindInputUi(walker);
const spawn = () => walker.moveTo(5, -78, Math.PI, 4);
spawn();
setWalkState('led');

const ui = installTourUi({ stage, title: { en: 'Babylon of the exiles', zh: '被掳之地巴比伦', ru: 'Вавилон времён плена' }, sound: { bed: '/walks/sound/tabernacle.m4a' } });

const gateEl = document.getElementById('gate')!, hudEl = document.getElementById('hud')!, whereEl = document.getElementById('where')!, verseEl = document.getElementById('verse')!, noteEl = document.getElementById('said')!;
const tourBarEl = document.getElementById('tour-bar')!, tourFillEl = tourBarEl.querySelector('i') as HTMLElement, tourToggleEl = document.getElementById('tour-toggle')!;
const stopSelectEl = document.getElementById('tour-stop') as HTMLSelectElement, veilFadeEl = document.getElementById('view-transition')!, youEl = document.getElementById('p-you');
const showToggle = (next: 'pause' | 'play') => {
  tourToggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  tourToggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (visible: boolean) => { gateEl.classList.toggle('hidden', !visible); };

interface Zone { zh: string; en: string; ru: string; ref: string; test: (x: number, z: number) => boolean }
const inside = (x0: number, x1: number, z0: number, z1: number) => (x: number, z: number) => x > x0 && x < x1 && z > z0 && z < z1;
const ZONES: Zone[] = [
  { en: 'The throne room', zh: '大殿', ru: 'Тронный зал', ref: '但 5:1 · Dan 5:1', test: inside(HALL[0], HALL[1], 100, 125) },
  { en: 'The king’s court', zh: '王宫的院子', ru: 'Двор царя', ref: '但 1:4 · Dan 1:4', test: inside(-200, -14, 34, 196) },
  { en: 'Daniel’s house', zh: '但以理的房子', ru: 'Дом Даниила', ref: '但 6:10 · Dan 6:10', test: inside(HOUSE.x0 - 3, HOUSE.x1 + 3, HOUSE.z0 - 3, HOUSE.z1 + 4) },
  { en: 'The great gate', zh: '大城门', ru: 'Большие ворота', ref: '但 4:30 · Dan 4:30', test: inside(-18, 18, -16, 47) },
  { en: 'The way to the gate', zh: '通往城门的大道', ru: 'Дорога к воротам', ref: '王下 24:15 · 2 Kgs 24:15', test: inside(-18, 18, -196, -15) },
  { en: 'The houses and gardens', zh: '房屋和田园', ru: 'Дома и сады', ref: '耶 29:5 · Jer 29:5', test: (x, z) => plot(x, z).e > -9 || (x > 20 && x < 140 && z < -258 && z > -362) },
  { en: 'The plain', zh: '平原', ru: 'Равнина', ref: '但 3:1 · Dan 3:1', test: (x, z) => x > 200 && z < -200 },
  { en: 'By the canal', zh: '水渠边', ru: 'У канала', ref: '诗 137:1 · Ps 137:1', test: (x, z) => offCanal(x, z) < 34 },
  { en: 'The city', zh: '城里', ru: 'Город', ref: '耶 29:7 · Jer 29:7', test: (_x, z) => z > 20 },
  { en: 'Outside the walls', zh: '城墙外', ru: 'За стенами', ref: '耶 29:4 · Jer 29:4', test: () => true },
];

const TALLY: [string, string, string, string, string][] = [
  ['10 000', 'captives', '被掳的人', '王下 24:14 · 2 Kgs 24:14', 'переселенных'],
  ['10', 'days of vegetables and water', '天，只吃素菜，喝白水', '但 1:12 · Dan 1:12', 'дней на овощах и воде'],
  ['70', 'years for Babylon', '年，为巴比伦所定的', '耶 29:10 · Jer 29:10', 'лет Вавилону'],
  ['3', 'times a day he prayed', '次，一日祷告', '但 6:10 · Dan 6:10', 'раза в день он молился'],
];
function renderTally() { document.getElementById('tally')!.innerHTML = TALLY.map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`).join(''); }

let tour: Tour | undefined, last = '';
const guide = prepareGuide({ stage, walk: 'babylon', stops: BABYLON_TOUR, cubit: () => 1, colliders: () => colliders });
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (tour!.running) showToggle('pause'); last = ''; ui.stop(stop, i); stage.setZone(stop.zone ?? null); updateHud(); };
  ui.connect(part, { id: 'babylon', tour, count: BABYLON_TOUR.length, inspectStop, endTour, startTour });
  part.installTakeover({ walker, tour, stops: BABYLON_TOUR, holding: () => !!(tour?.running || tour?.paused), canStand: () => { const { x, y, z } = walker.position; return Math.abs(walkFloor(x, z) + 1.65 - y) < 2.2; }, endTour });
  installCapture({ tour, stops: BABYLON_TOUR, camera, scene, walker, inspectStop, setZone: (z) => stage.setZone(z) });
});

function updateHud() {
  const { x, z } = walker.position;
  youEl?.setAttribute('cx', Math.max(-206, Math.min(206, x)).toFixed(1)); youEl?.setAttribute('cy', Math.max(-362, Math.min(254, z)).toFixed(1));
  const held = tour && (tour.running || tour.paused) ? BABYLON_TOUR[Math.max(0, tour.currentIndex)]! : null, at = held ?? ZONES.find((q) => q.test(x, z))!, key = `${held ? 's' : 'z'}${at.en}`;
  if (key === last) return; last = key;
  whereEl.textContent = t(at.en, at.zh, at.ru); verseEl.textContent = refFor(at.ref); noteEl.textContent = held ? t(held.note.en, held.note.zh, held.note.ru) : '';
  if (held) { stopSelectEl.value = String(tour!.currentIndex); tourFillEl.style.width = `${(tour!.currentIndex + 1) / BABYLON_TOUR.length * 100}%`; }
}
const openTour = () => { setGate(false); hudEl.hidden = false; tourBarEl.hidden = false; tourToggleEl.hidden = false; };
function startTour() {
  if (!tour) return guide.run(startTour);
  openTour(); showToggle('pause'); setWalkState('led'); ui.start(); tour.start(walker.pose); updateHud();
}
function endTour() {
  ui.dismissEnd(); guide.cancel(); tour?.stop(); stage.setZone(null); last = '';
  tourToggleEl.hidden = true; tourBarEl.hidden = true; veilFadeEl.style.opacity = '0';
  // set down on the ground under the eye, or back on the way where nobody could stand
  const { x, y: eye, z } = walker.position, y = Math.max(floorAt(x, z), eye - 3 > 0 && inside(HOUSE.x0, HOUSE.x1, HOUSE.z0, HOUSE.z1)(x, z) ? HOUSE.floor : -9);
  if (walkFloor(x, z) > y + 1 && y !== HOUSE.floor) spawn(); else walker.moveTo(x, z, walker.yaw.rotation.y, y + 2.4);
  updateHud();
}
function inspectStop(index: number) {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(BABYLON_TOUR.length - 1, index)); openTour(); tour.pause(); veilFadeEl.style.opacity = '0';
  setWalkState(STATE_OF_STOP(i)); walker.setPose(tour.goTo(i)); showToggle('play'); last = ''; updateHud();
}
function exitWalk() { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false); hudEl.hidden = false; spawn(); setWalkState('led'); last = ''; updateHud();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } else if (tour?.paused) { tour.resume(); showToggle('pause'); } else startTour(); });
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));
stateBtn.addEventListener('click', () => veil(() => setWalkState(walkState === 'late' ? 'led' : 'late')));
document.getElementById('model-info')!.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } (document.getElementById('assumptions') as HTMLDialogElement).showModal(); });
// the small plan: a press on a place sets the walker down there
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => { const [x, z, yaw] = (el.dataset.jump ?? '').split(',').map(Number); if (tour?.running || tour?.paused) endTour(); setWalkState(z! < -200 ? 'settled' : x! < -90 ? 'court' : 'led'); setGate(false); hudEl.hidden = false; walker.moveTo(x!, z!, yaw!, floorAt(x!, z!) + 2.4); last = ''; updateHud(); });
});
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.code === 'Escape') { if (!hudEl.hidden) exitWalk(); } else if (e.key.toLowerCase() === 't') { if (tour?.running) endTour(); else startTour(); }
});

installSiteMenu(); installUpdateChecker();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch')!);
const applyLocale = () => {
  applyStatic(); renderTally(); last = '';
  stopSelectEl.replaceChildren(...BABYLON_TOUR.map((s, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = `${i + 1} / ${BABYLON_TOUR.length} · ${t(s.en, s.zh, s.ru)}`; return o; }));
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
    await lighten(scene, camera, stage.statics, { still: (m) => /^(Date palms|Battlements|Glazed|Willow|Fruit|What grows|Bricks|Cushions|Cups|Garden)/.test(m.name) }); freeCopies(scene);
  }
  stage.markShadowsDirty();
  await stage.precompile(); if (PHONE) freePictures(scene, renderer);
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });

// The other two lights are made ready after the first picture rather than before it, one at a time with frames between them.
async function warmOther() { for (const v of ['late', 'night']) { stage.prewarmVariant(v); await new Promise((r) => setTimeout(r, 250)); } }

/** On foot by day the people belong to the place: those by the river and in the gardens once the visitor is out of the city, the crowd on the plain from afar. */
function onFoot() {
  if (LIGHT_OF[walkState]) return;
  const { x, z } = walker.position, out = walkState === 'settled' || walkState === 'dura' ? -182 : -188, want: WalkState = x > 160 && z < -200 ? 'dura' : z < out ? 'settled' : walkState === 'court' && x < -14 ? 'court' : 'led';
  if (want !== walkState) setWalkState(want);
}
let changing = false;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  if (handover === 'waiting') return;                      // nothing is drawn behind the opaque loading screen
  if (handover === 'done' && document.hidden) return;
  if (tour?.running || tour?.settling) {
    // every stop is come to by a cut: the light and the people change in the dark of it
    const want = STATE_OF_STOP(tour.currentIndex);
    if (want !== walkState && (tour.settling || tour.fade > 0.94 || tour.currentIndex === 0)) setWalkState(want);
    const pose = tour.update(dt); if (pose) walker.setPose(pose);
    veilFadeEl.style.opacity = tour.fade.toFixed(3); changing = true;
  } else { if (changing) { changing = false; veilFadeEl.style.opacity = '0'; } if (!tour?.paused) { walker.update(dt); onFoot(); } }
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
    scene, camera, renderer, stage, walker, people, land, city, things, colliders, platforms: city.platforms, floorY: walkFloor, floorAt, look: BABYLON_LOOK, CUBIT: 1,
    get tour() { return tour; }, get materialsReady() { return sceneReady; }, ready: readyPromise, updateHud, startTour, endTour, TOUR: BABYLON_TOUR, inspectStop,
    get walkState() { return walkState; }, setWalkState, snapshot() { stage.render(0); return canvas.toDataURL('image/png'); },
};
Object.assign(globalThis, { __babylon: handle, __walk: handle });
