// Mount Sinai, Exodus 19–24 and 32–34: the page. The order of work is the other walks' own (temple-main.ts); what is different is said here.
import './style.css';
import './sinai.css';
import * as THREE from 'three';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { bindInputUi } from './hud-input.ts';
import { buildMountain, mountainSolids } from './sinai-mountain.ts';
import { buildLand } from './sinai-land.ts';
import { boundsAt, buildThings, NEW_TABLETS } from './sinai-things.ts';
import { addCloud } from './sinai-cloud.ts';
import { CLOUD } from './sinai-rock.ts';
import { addSinaiPeople } from './sinai-people.ts';
import { SINAI_TOUR } from './sinai-tour.ts';
import { clearFor } from './sinai-views.ts';
import { quake, SKY, STATE_OF_STOP, type WalkState } from './sinai-states.ts';
import { ALTAR, ASHES, offPath, shelfEdge, TABLETS } from './sinai-plan.ts';
import { addLevels, freeCopies, freePictures, lighten } from './phone-lod.ts';
import { PHONE } from './quality.ts';
import { createStage } from './render/stage.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { addMotes, addSmoke } from './render/atmosphere.ts';
import { addAnimals, addBirds } from './render/life.ts';
import { materialsReady } from './materials.ts';
import { libraryReady } from './library/materials.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { installUpdateChecker } from '../updates.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/sinai.ts'));

loadingSteps(5);
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'sinai', variant: null });
await yieldToUI(); // the set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
loadingStep();

// the ground each of the tour's cameras looks over, kept clear of tents, stones and people
const clear = clearFor(SINAI_TOUR, PHONE);

const mountain = buildMountain({ phone: PHONE, clear });
scene.add(mountain.group); stage.addStatic(mountain.group, { wear: false });
await yieldToUI(); loadingStep();
const land = buildLand(stage, { clear });
await yieldToUI(); loadingStep();
/** the drawn ground, whichever of the two surfaces is on top */
const floorAt = (x: number, z: number) => Math.max(land.drawn(x, z), mountain.drawn(x, z));
const things = buildThings(stage, { floor: floorAt, stoneMat: mountain.stoneMat, clear });
mountain.stoneMat.shadowSide = THREE.BackSide;   // whole stones: their far side throws the shadow, so the lit side is not marked by it
const cloud = addCloud(stage, stage.shot || matchMedia('(prefers-reduced-motion: reduce)').matches);
const people = addSinaiPeople(stage, { floor: floorAt, clear, tent: (x, z) => land.tents.some((p) => Math.hypot(p.x - x, p.z - z) < 4.2) });
await yieldToUI(); loadingStep();

// ── the account, in its order (sinai-states.ts) ─────────────────────────────────────────────────────────────────────────────────────
let walkState: WalkState = 'camp';
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const fixed = [
  ...mountainSolids(mountain.blocks),
  ...land.tents.map((p) => { const r = Math.min(p.l, p.w) * 0.62; return box(p.x - r, p.x + r, -2, 3.5, p.z - r, p.z + r); }),
];
const colliders: THREE.Box3[] = [];
/** Where a person can go: the plain and the fallen rock at the foot, the path, and the shelf where it ends. Elsewhere the ground is held to be too steep. */
const walkFloor = (x: number, z: number) => {
  const y = floorAt(x, z); if (z > -44) return Math.hypot(x, z - 40) < 240 ? y : y + 60;
  return offPath(x, z).d < 3.2 || shelfEdge(x, z) < 0.98 ? y : y + 60;
};
const stateBtn = document.getElementById('state-toggle')!;
function setWalkState(st: WalkState) {
  const changed = st !== walkState; walkState = st; const sky = SKY[st];
  things.setState(st); people.setState(st); cloud.set(sky.cloud, sky.base, sky.fire); CLOUD.sun.value.set(+!sky.light, +(sky.light === 'cloud'), +(sky.light === 'late'));
  colliders.splice(0, colliders.length, ...fixed, ...things.solids(st), ...people.solids());
  if (changed || stage.variant !== sky.light) { stage.setVariant(sky.light); stage.markShadowsDirty(); }
  // the button says what a press will show
  stateBtn.setAttribute('aria-pressed', String(st === 'third'));
  stateBtn.textContent = st === 'third' ? t('Clear day', '云散时', 'Ясный день') : t('Third morning', '第三天早晨', 'Третье утро');
}
function veil(then: () => void) {
  const fade = document.getElementById('view-transition')!; fade.style.transition = 'opacity 0.6s ease'; fade.style.opacity = '1';
  setTimeout(() => { then(); fade.style.opacity = '0'; setTimeout(() => { fade.style.transition = ''; }, 650); }, 600);
}

const jobs: Promise<unknown>[] = [people.ready];
{
  // flocks out among the tents; for the second tablets none may graze before the mountain (34:3)
  const flock = (x: number, z: number, n: number, k: number) => Array.from({ length: n }, (_, i) => ({ x: x + Math.sin(i * 2.2 + k) * 6, z: z + Math.cos(i * 1.7 + k) * 5, yaw: i * 1.9 + k })).filter((s) => !clear(s.x, s.z, 1.5) && !land.tents.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 4.4));
  const herds: THREE.Object3D[] = [], keep = (p: Promise<unknown>) => p.then((g) => { if (g instanceof THREE.Object3D) herds.push(g); });
  jobs.push(keep(addAnimals(stage, { url: '/walks/assets/oga-sheep.glb', height: 0.85, tint: '#cfc6b2', tintAmount: 0.7, ground: floorAt, name: 'Sheep of the camp', spots: [...flock(-34, 104, PHONE ? 6 : 11, 1), ...flock(46, 122, PHONE ? 5 : 10, 4)] })));
  jobs.push(keep(addAnimals(stage, { url: '/walks/assets/qt-donkey.glb', height: 1.3, tint: '#8a7a68', tintAmount: 0.2, ground: floorAt, name: 'Donkeys of the camp', clips: ['Idle', 'Eating'], spots: flock(-20, 84, 2, 3) })));
  addBirds(stage, { kind: 'swallow', count: 7, centre: new THREE.Vector3(-20, 0, -40), radius: 90, height: 60 });
  // grit shaken loose hangs at the foot while the mountain quakes (19:18)
  const dust = addMotes(stage, { kind: 'dust', centre: new THREE.Vector3(8, 6, -30), size: new THREE.Vector3(110, 13, 60), count: PHONE ? 70 : 180 });
  // and small slides smoke down the foot of the walls: with the slight trembling of the picture (tremble, below) that is how the quaking shows
  const slides = addSmoke(stage, { sources: [[-74, -92], [-48, -84], [58, -86], [84, -96], [-26, -100], [44, -118]].map(([x, z]) => new THREE.Vector3(x, floorAt(x!, z!) + 1, z)), height: 16, puffs: PHONE ? 5 : 9, width: 9, opacity: 0.20, shear: [0.25, 0.3], speed: 0.8, color: 0xa58f7c });
  stage.onFrame(() => { dust.visible = slides.visible = walkState === 'third'; for (const h of herds) h.visible = walkState !== 'second'; });
}

const walker = new Walker(camera, canvas, colliders, { floorY: walkFloor });
scene.add(walker.yaw);
bindInputUi(walker);
const spawn = () => walker.moveTo(6, 20, 0.06, 4);
spawn();
setWalkState('camp');

const ui = installTourUi({ stage, title: { en: 'Mount Sinai', zh: '西乃山', ru: 'Гора Синай' }, sound: { bed: '/walks/sound/tabernacle.m4a' } });

const gateEl = document.getElementById('gate')!, hudEl = document.getElementById('hud')!, whereEl = document.getElementById('where')!, verseEl = document.getElementById('verse')!, noteEl = document.getElementById('said')!;
const tourBarEl = document.getElementById('tour-bar')!, tourFillEl = tourBarEl.querySelector('i') as HTMLElement, tourToggleEl = document.getElementById('tour-toggle')!;
const stopSelectEl = document.getElementById('tour-stop') as HTMLSelectElement, veilFadeEl = document.getElementById('view-transition')!, youEl = document.getElementById('p-you');
const showToggle = (next: 'pause' | 'play') => {
  tourToggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  tourToggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (visible: boolean) => { gateEl.classList.toggle('hidden', !visible); };

interface Zone { zh: string; en: string; ru: string; ref: string; test: (x: number, z: number) => boolean }
const near = (p: { x: number; z: number }, r: number) => (x: number, z: number) => Math.hypot(x - p.x, z - p.z) < r;
const ZONES: Zone[] = [
  { en: 'Where the elders waited', zh: '长老等候的地方', ru: 'Где ждали старейшины', ref: '出 24:14 · Ex 24:14', test: (x, z) => z < -148 && shelfEdge(x, z) < 1.3 },
  { en: 'The way up the mountain', zh: '上山的路', ru: 'Путь на гору', ref: '出 24:9 · Ex 24:9', test: (x, z) => z < -40 && offPath(x, z).d < 9 },
  { en: 'The broken tablets', zh: '摔碎的石版', ru: 'Разбитые скрижали', ref: '出 32:19 · Ex 32:19', test: (x, z) => walkState === 'broken' && near(TABLETS, 6)(x, z) },
  { en: 'The ashes and the water', zh: '灰和水', ru: 'Пепел и вода', ref: '出 32:20 · Ex 32:20', test: (x, z) => (walkState === 'broken' || walkState === 'second') && near(ASHES, 6)(x, z) },
  { en: 'The second tablets', zh: '第二次的石版', ru: 'Вторые скрижали', ref: '出 34:4 · Ex 34:4', test: (x, z) => walkState === 'second' && near(NEW_TABLETS, 6)(x, z) },
  { en: 'The altar and the twelve pillars', zh: '坛和十二根柱子', ru: 'Жертвенник и двенадцать камней', ref: '出 24:4 · Ex 24:4', test: (x, z) => walkState !== 'camp' && walkState !== 'third' && near(ALTAR, 13)(x, z) },
  { en: 'The bounds round the mountain', zh: '山四围的界限', ru: 'Черта вокруг горы', ref: '出 19:12 · Ex 19:12', test: (x, z) => Math.abs(z - boundsAt(x)) < 6 },
  { en: 'At the foot of the mountain', zh: '山下', ru: 'У подножия горы', ref: '出 19:17 · Ex 19:17', test: (_x, z) => z < 44 },
  { en: 'The camp before the mountain', zh: '山下的营', ru: 'Стан против горы', ref: '出 19:2 · Ex 19:2', test: () => true },
];

const TALLY: [string, string, string, string, string][] = [
  ['3', 'days to make ready', '预备的日子', '出 19:11 · Ex 19:11', 'дня на приготовление'],
  ['12', 'pillars for twelve tribes', '柱子，按十二支派', '出 24:4 · Ex 24:4', 'камней по числу колен'],
  ['70', 'elders who went up', '上去的长老', '出 24:9 · Ex 24:9', 'старейшин взошли'],
  ['40', 'days and nights, twice', '昼夜，两次', '出 24:18；34:28 · Ex 24:18; 34:28', 'дней и ночей, дважды'],
];
function renderTally() { document.getElementById('tally')!.innerHTML = TALLY.map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`).join(''); }

let tour: Tour | undefined, last = '';
const guide = prepareGuide({ stage, walk: 'sinai', stops: SINAI_TOUR, cubit: () => 1, colliders: () => colliders });
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (tour!.running) showToggle('pause'); last = ''; ui.stop(stop, i); stage.setZone(stop.zone ?? null); updateHud(); };
  ui.connect(part, { id: 'sinai', tour, count: SINAI_TOUR.length, inspectStop, endTour, startTour });
  part.installTakeover({ walker, tour, stops: SINAI_TOUR, holding: () => !!(tour?.running || tour?.paused), canStand: () => { const { x, y, z } = walker.position; return Math.abs(walkFloor(x, z) + 1.65 - y) < 2.2; }, endTour });
  installCapture({ tour, stops: SINAI_TOUR, camera, scene, walker, inspectStop, setZone: (z) => stage.setZone(z) });
});

function updateHud() {
  const { x, z } = walker.position;
  youEl?.setAttribute('cx', Math.max(-104, Math.min(104, x)).toFixed(1)); youEl?.setAttribute('cy', Math.max(-184, Math.min(150, z)).toFixed(1));
  const held = tour && (tour.running || tour.paused) ? SINAI_TOUR[Math.max(0, tour.currentIndex)]! : null, at = held ?? ZONES.find((q) => q.test(x, z))!, key = `${held ? 's' : 'z'}${at.en}`;
  if (key === last) return; last = key;
  whereEl.textContent = t(at.en, at.zh, at.ru); verseEl.textContent = refFor(at.ref); noteEl.textContent = held ? t(held.note.en, held.note.zh, held.note.ru) : '';
  if (held) { stopSelectEl.value = String(tour!.currentIndex); tourFillEl.style.width = `${(tour!.currentIndex + 1) / SINAI_TOUR.length * 100}%`; }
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
  const i = Math.max(0, Math.min(SINAI_TOUR.length - 1, index)); openTour(); tour.pause(); veilFadeEl.style.opacity = '0';
  setWalkState(STATE_OF_STOP(i)); walker.setPose(tour.goTo(i)); showToggle('play'); last = ''; updateHud();
}
function exitWalk() { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false); hudEl.hidden = false; spawn(); setWalkState('covenant'); last = ''; updateHud();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } else if (tour?.paused) { tour.resume(); showToggle('pause'); } else startTour(); });
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));
stateBtn.addEventListener('click', () => veil(() => setWalkState(walkState === 'third' ? 'covenant' : 'third')));
document.getElementById('model-info')!.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } (document.getElementById('assumptions') as HTMLDialogElement).showModal(); });
// the small plan: a press on a place sets the walker down there
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => { const [x, z, yaw] = (el.dataset.jump ?? '').split(',').map(Number); if (tour?.running || tour?.paused) endTour(); if (walkState !== 'third') setWalkState('covenant'); setGate(false); hudEl.hidden = false; walker.moveTo(x!, z!, yaw!, floorAt(x!, z!) + 2.4); last = ''; updateHud(); });
});
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.code === 'Escape') { if (!hudEl.hidden) exitWalk(); } else if (e.key.toLowerCase() === 't') { if (tour?.running) endTour(); else startTour(); }
});

installSiteMenu(); installUpdateChecker();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch')!);
const applyLocale = () => {
  applyStatic(); renderTally(); last = '';
  stopSelectEl.replaceChildren(...SINAI_TOUR.map((s, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = `${i + 1} / ${SINAI_TOUR.length} · ${t(s.en, s.zh, s.ru)}`; return o; }));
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
    await lighten(scene, camera, stage.statics, { still: (m) => /^(Tents|Tent poles|Small stones|Fallen blocks|Field stone|Terrace)/.test(m.name) }); freeCopies(scene);
  }
  stage.markShadowsDirty();
  await stage.precompile(); if (PHONE) freePictures(scene, renderer);
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });

// The other two lights are made ready after the first picture rather than before it, one at a time with frames between them.
async function warmOther() { for (const v of ['cloud', 'late']) { stage.prewarmVariant(v); await new Promise((r) => setTimeout(r, 250)); } }

// "The whole mountain quaked greatly" (19:18): the picture trembles a little, in swells some seconds apart. It is the picture that moves, by a pixel
// or two, not the eye: no shadow is drawn again for it. None of it for a reader who asks for less motion, nor while the tour is paused to read.
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)'); let trembling = false;
function tremble() {
  const on = walkState === 'third' && !lessMotion.matches && !stage.shot && !tour?.paused, k = on ? quake(stage.time) * stage.height : 0;
  if (k > 0.05) { const s = stage.time; camera.setViewOffset(stage.width, stage.height, k * (Math.sin(s * 53) + 0.6 * Math.sin(s * 37 + 1)), k * (Math.sin(s * 61 + 2) + 0.6 * Math.sin(s * 43)), stage.width, stage.height); trembling = true; }
  else if (trembling) { camera.clearViewOffset(); trembling = false; }
}

let changing = false;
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
  } else { if (changing) { changing = false; veilFadeEl.style.opacity = '0'; } if (!tour?.paused) walker.update(dt); }
  people.update(stage.time, camera);
  updateHud();
  tremble();
  stage.render(dt);
  if (handover === 'ready') {
    handover = 'done'; pageReady(); stage.pictureDrawn();
    const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (idle) idle(() => void warmOther(), { timeout: 4000 }); else setTimeout(() => void warmOther(), 1200);
  }
});

const handle = {
    scene, camera, renderer, stage, walker, people, land, mountain, things, colliders, platforms: [], floorY: walkFloor, floorAt, CUBIT: 1,
    get tour() { return tour; }, get materialsReady() { return sceneReady; }, ready: readyPromise, updateHud, startTour, endTour, TOUR: SINAI_TOUR, inspectStop,
    get walkState() { return walkState; }, setWalkState, snapshot() { stage.render(0); return canvas.toDataURL('image/png'); },
};
Object.assign(globalThis, { __sinai: handle, __walk: handle });
