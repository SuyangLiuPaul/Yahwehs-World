import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { addWalkers } from './render/walkers.ts';
import { addStanding } from './stop-people.ts';
import * as THREE from 'three';
import { installCapture } from './capture.ts';
import './style.css';
import { buildArk, type ArkAtmosphere } from './ark.ts';
import { Walker } from './controls.ts';
import { createStage } from './render/stage.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { buildArkWorld } from './ark-world.ts';
import { leanArk } from './ark-lean.ts';
import { releasePictures } from './render/pictures.ts';
import { bindInputUi } from './hud-input.ts';
import { ARK_TOUR } from './ark-tour.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { installUpdateChecker } from '../updates.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { installWalkMeasures } from '../structures/walk-measures.ts';
import { materialsReady as loadMaterials } from './materials.ts';
import { libraryReady } from './library/materials.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/ark.ts'));

let cubit = 0.445; // the common cubit; interactive card handles comparison

const canvas = document.getElementById('stage') as HTMLCanvasElement;
// The shared stage (src/walk/render/stage.ts): the dawn rig of the walks spec §2.1 (sun 12° from 95°, humid, low cloud),
// mist in the low ground (§3.3 MUST 1), the storm as a variant (overcast, sun off, −0.5 stop, ρ 0.004, wet surfaces).
const stage = createStage({ canvas, walk: 'ark', baseY: -cubit * 2.6 });
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
stage.bakeAtlas = 2048;   // bake v2: the hull's outside and the yard
stage.bakeAtlasInt = 4096;   // the three decks and their rooms are far more surface than the tabernacle

let ark = buildArk(cubit);
const attachShadows = (root: THREE.Object3D) => stage.addStatic(root);
scene.add(ark.group);
attachShadows(ark.group);
// Decks are interiors: the eye adapts two stops down (spec §3.3 item 4); the door's threshold half that.
const aboard = (p: THREE.Vector3) => Math.abs(p.x) < cubit * 150 && Math.abs(p.z) < cubit * 24.4 && p.y > -cubit * 0.5 && p.y < cubit * 30;
// +2.6 left the lamp pools blown; +0.3 left the decks a black void with a few dots (review 11-23). Between them the
// planking, beams and stalls sit in the mid-tones and the lamps are still the brightest things in the frame.
stage.setZones([
  // env 0.3: the people and animals aboard are not in the bake and were black silhouettes at 0.12
  { name: 'decks', ev: 1.2, fog: false, env: 0.3, test: aboard },
  { name: 'yard', ev: 0.45 },
]);
// The world outside the hull: river-plain ground, woodland, the river, the yard's mess, the lamps, shafts, life.
const world = buildArkWorld(stage, ark, cubit);
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)

const materialsReady = loadMaterials();
const verseWalkers = addWalkers(stage, { cubit: () => cubit, ground: (x,z) => ark.floorY(x,z), colliders: () => ark.colliders, touring: () => !!tour?.running });
const familyReady = ark.ready.then(() => addStanding(stage, ark.family, undefined, 27 * cubit));
const sceneReady = Promise.all([materialsReady, ark.ready, world.ready, libraryReady(), verseWalkers.ready, familyReady]).then(async ([ok]) => {
  document.body.dataset.materials = ok ? 'ready' : 'fallback';
  stage.markShadowsDirty();
  await stage.useBake();
  if (stage.tier === 'phone') await leanArk(stage, cubit);
  await stage.precompile();
  if (stage.tier === 'phone') releasePictures(renderer, scene);
  document.body.dataset.reflections = 'ready';
  return ok;
});
stage.waitFor(sceneReady);

loadingSteps(3);
loadingStep();
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void sceneReady.then(() => {
  loadingStep();
  handover = 'ready';
  renderTally();
});
void ark.ready.then(() => stage.markShadowsDirty());

const floorY = (x: number, z: number) => ark.floorY(x, z);
const walker = new Walker(camera, canvas, ark.colliders, {
  platforms: ark.platforms,
  floorY,
});
scene.add(walker.yaw);
// The walker also meets what stands about on the decks (ark.furniture): the beasts among it are there once the ark is ready.
const solidArk = () => walker.setColliders([...ark.colliders, ...ark.furniture], ark.platforms);
void ark.ready.then(solidArk);

const ui = installTourUi({
  stage,
  title: { en: "Noah's ark", zh: '挪亚方舟', ru: 'Ноев ковчег' },
  sound: { bed: '/walks/sound/ark-dawn.m4a', layers: { rain: { url: '/walks/sound/ark-rain.m4a', gain: 1, duckBed: 0.45 } } },
});

const SPAWN = { x: 0, z: -62, facing: Math.PI };
const spawn = () => walker.moveTo(SPAWN.x * cubit, SPAWN.z * cubit, SPAWN.facing, 1);
spawn();

const ZONES: { test: (x: number, z: number, y: number) => boolean; zh: string; en: string; ru: string; ref: string }[] = [
  {
    zh: '上层', en: 'The third deck', ru: 'Третье жилье', ref: '创 6:16 · Gen 6:16',
    test: (x, z, y) => y > cubit * 17 && Math.abs(x) < cubit * 150 && Math.abs(z) < cubit * 25,
  },
  {
    zh: '中层', en: 'The second deck', ru: 'Второе жилье', ref: '创 6:16 · Gen 6:16',
    test: (x, z, y) => y > cubit * 7 && Math.abs(x) < cubit * 150 && Math.abs(z) < cubit * 25,
  },
  {
    zh: '下层', en: 'The lower deck', ru: 'Нижнее жилье', ref: '创 6:16 · Gen 6:16',
    test: (x, z, y) => y > -cubit && Math.abs(x) < cubit * 150 && Math.abs(z) < cubit * 25,
  },
  {
    zh: '门口', en: 'At the door', ru: 'У двери', ref: '创 6:16 · Gen 6:16',
    test: (x, z) => Math.abs(x) < cubit * 12 && z < -cubit * 24 && z > -cubit * 70,
  },
  {
    zh: '方舟之外', en: 'Outside the ark', ru: 'Вне ковчега', ref: '创 6:14–16 · Gen 6:14–16',
    test: () => true,
  },
];

const gateEl = document.getElementById('gate')!;
const film = document.querySelector<HTMLVideoElement>('#gate-film video');
function setGate(visible: boolean) {
  gateEl.classList.toggle('hidden', !visible);
  if (!film) return;
  if (visible) void film.play().catch(() => { /* no clip on gate */ });
  else film.pause();
}
const hud = document.getElementById('hud')!;
const whereEl = document.getElementById('where')!;
const verseEl = document.getElementById('verse')!;
const atmoBtn = document.getElementById('atmo-toggle');

const tally = (): [number, string, string, string, string][] => [
  [ark.counts.lengthCubits, 'cubits long', '肘长', '创 6:15 · Gen 6:15', 'локтей в длину'],
  [ark.counts.widthCubits, 'cubits broad', '肘宽', '创 6:15 · Gen 6:15', 'локтей в ширину'],
  [ark.counts.heightCubits, 'cubits high', '肘高', '创 6:15 · Gen 6:15', 'локтей в высоту'],
  [ark.counts.decks, 'decks: lower, second, third', '层：上、中、下', '创 6:16 · Gen 6:16', 'жилья: нижнее, второе и третье'],
  [ark.counts.doors, 'door, in the side', '门，开在旁边', '创 6:16 · Gen 6:16', 'дверь, сбоку'],
  [ark.counts.lightCubits, 'cubit at the top: roof or light', '肘：上边的屋顶或透光处', '创 6:16 · Gen 6:16', 'локоть наверху: кровля или свет'],
  [ark.counts.rooms, 'rooms built along the decks', '舱内的隔间', '创 6:14 · Gen 6:14', 'отделений вдоль жилий'],
  [ark.counts.clean, 'of a clean kind — seven males, seven females', '洁净的一类：七公七母', '创 7:2 · Gen 7:2', 'из чистого скота — по семь самцов и самок'],
  [ark.counts.unclean, 'of a kind not clean — one male, one female', '不洁净的一类：一公一母', '创 7:2 · Gen 7:2', 'из нечистого — по одному самцу и самке'],
  [ark.counts.birds, 'fowls of the air, seven and seven', '空中的飞鸟：七公七母', '创 7:3 · Gen 7:3', 'птиц небесных — по семь самцов и самок'],
  [ark.counts.kinds, 'kinds of beast aboard, in pairs — and the sevens of the clean', '种走兽飞鸟，成对进入；洁净的七对', '创 6:19–20；7:2–3 · Gen 6:19–20; 7:2–3', 'видов зверей и птиц — парами, а чистых — по семь пар'],
  [ark.counts.animals, 'animals aboard', '只动物在舱里', '创 7:8–9 · Gen 7:8–9', 'зверей и птиц на борту'],
  [ark.counts.people, 'people: Noah, his wife, three sons, three wives', '八个人：挪亚夫妇与三子三媳', '创 7:13 · Gen 7:13', 'человек: Ной, его жена, трое сыновей и три невестки'],
  [ark.counts.ribs, 'ribs of timber on the hull', '船身的肋木', '—', 'деревянных рёбер корпуса'],
  [ark.counts.trees, 'trees standing on the plain', '平原上的树', '—', 'деревьев на равнине'],
];

function renderTally() {
  const el = document.getElementById('tally');
  if (!el) return;
  el.innerHTML = tally()
    .map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`)
    .join('');
}

bindInputUi(walker);
const touchOnly = Walker.touchOnly;
function enterWalk() {
  if (touchOnly || walker.inputMode === 'touch') walker.enterTouch();
  else canvas.click();
}
document.getElementById('enter')!.addEventListener('click', enterWalk);
setGate(true);

walker.onLockChange = (locked) => {
  setGate(!locked);
  hud.hidden = !locked;
  if (locked && !tour?.running) ui.free();
};

// Plan viewBox (132 x 74): X spans [-165C, +165C] -> [1, 131]; Z spans [+38C, -66C] -> [1, 73]
const you = document.getElementById('p-you')!;
const PLAN = { x0: 1, y0: 1, w: 130, h: 72 };

let tour: Tour | undefined;
const guide = prepareGuide({ stage, walk: 'ark', stops: ARK_TOUR, cubit: () => cubit, colliders: () => ark.colliders });
const tourBar = document.getElementById('tour-bar')!;
const tourFill = tourBar.querySelector('i') as HTMLElement;
const tourToggle = document.getElementById('tour-toggle')!;
const stopSelect = document.getElementById('tour-stop') as HTMLSelectElement;
const veilFade = document.getElementById('view-transition')!;

let tourCaption: { zh: string; en: string; ru?: string; ref: string } | null = null;
let lastZone = '';

guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i, total) => {
    tourCaption = stop;
    whereEl.textContent = t(stop.en, stop.zh, stop.ru);
    verseEl.textContent = refFor(stop.ref);
    tourFill.style.width = `${(((i + 1) / total) * 100).toFixed(0)}%`;
    lastZone = '__tour';
    stopSelect.value = String(i);
    ui.stop(stop, i);
    stage.setZone(stop.zone ?? null);
  };
  ui.connect(part, { id: 'ark', tour, count: ARK_TOUR.length, inspectStop, endTour, startTour });

  part.installTakeover({ walker, tour, stops: ARK_TOUR, holding: () => !!tourCaption, canStand: () => !airborne(), endTour });
  installCapture({ tour, stops: ARK_TOUR, camera, walker, inspectStop });
});

function startTour() {
  if (!tour) return guide.run(startTour);
  setGate(false);
  hud.hidden = false;
  tourBar.hidden = false;
  tourToggle.hidden = false;
  tourToggle.textContent = '❚❚';
  tourToggle.setAttribute('aria-label', t('Pause tour', '暂停导览', 'Приостановить экскурсию'));
  const first = ARK_TOUR[0]!;
  walker.moveTo(
    first.x * cubit,
    first.z * cubit,
    Math.atan2(-(first.at.x - first.x), -(first.at.z - first.z)),
  );
  ui.start();
  tour.start(walker.pose);
}

/** Above the roof or out in the air beside the hull: nowhere a person stands. */
function airborne() {
  const { x, y, z } = walker.position;
  const aboard = Math.abs(x) < cubit * 150 && Math.abs(z) < cubit * 25 && y < cubit * 26;
  return !aboard && y >= 3;
}
function landIfAirborne() {
  if (airborne()) spawn();
}

function endTour() {
  ui.dismissEnd();
  guide.cancel();
  tour?.stop();
  stage.setZone(null);
  landIfAirborne();
  tourCaption = null;
  tourToggle.hidden = true;
  tourBar.hidden = true;
  lastZone = '';
}

document.getElementById('tour')!.addEventListener('click', startTour);
tourToggle.addEventListener('click', () => {
  if (tour?.running) {
    tour.pause();
    tourToggle.textContent = '▶';
    tourToggle.setAttribute('aria-label', t('Resume tour', '继续导览', 'Продолжить экскурсию'));
  } else if (tour?.paused) {
    tour.resume();
    tourToggle.textContent = '❚❚';
    tourToggle.setAttribute('aria-label', t('Pause tour', '暂停导览', 'Приостановить экскурсию'));
  } else {
    startTour();
  }
});

function inspectStop(index: number) {
  if (!tour) return guide.run(() => inspectStop(index));
  setGate(false);
  hud.hidden = false;
  tourBar.hidden = false;
  tour.pause();
  walker.setPose(tour.goTo(index));
  tourToggle.hidden = false;
  tourToggle.textContent = '▶';
  tourToggle.setAttribute('aria-label', t('Resume tour', '继续导览', 'Продолжить экскурсию'));
}

stopSelect.addEventListener('change', () => inspectStop(Number(stopSelect.value)));
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));

function exitWalk() {
  endTour();
  walker.exit();
  setGate(true);
  hud.hidden = true;
}
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);

addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || document.querySelector('dialog[open]')) return;
  exitWalk();
});

document.getElementById('model-info')!.addEventListener('click', () => {
  if (tour?.running) {
    tour.pause();
    tourToggle.textContent = '▶';
  }
  (document.getElementById('assumptions') as HTMLDialogElement).showModal();
});

function syncAtmoLabel() {
  if (!atmoBtn) return;
  const isStorm = ark.atmosphere === 'storm';
  atmoBtn.textContent = isStorm ? t('Dawn', '晨曦', 'Рассвет') : t('Storm', '风雨', 'Буря');
  atmoBtn.setAttribute('aria-pressed', String(isStorm));
}

// The storm's sky and its programs, made ready after the first picture rather than before it: making them first held the
// loading screen up by seconds, and nobody can ask for the storm until the walk is on the screen (2026-12-27).
let stormWarm: Promise<void> | null = null;
function warmStorm(): Promise<void> {
  if (!stormWarm) stormWarm = (async () => { if (!stage.bakeExport) { stage.prewarmVariant('storm'); await stage.precompile(); } })();
  return stormWarm;
}

function setAtmosphere(mode: ArkAtmosphere) {
  void warmStorm();
  ark.setAtmosphere(mode);
  const isStorm = mode === 'storm';
  stage.setVariant(isStorm ? 'storm' : null);
  world.setStorm(isStorm);
  ui.sound?.setLayer('rain', isStorm);
  syncAtmoLabel();
}

atmoBtn?.addEventListener('click', () => {
  setAtmosphere(ark.atmosphere === 'dawn' ? 'storm' : 'dawn');
});

function setCubit(nextCubit: number) {
  if (!Number.isFinite(nextCubit) || nextCubit <= 0.1 || Math.abs(nextCubit - cubit) < 1e-4) return;
  const cx = walker.position.x / cubit;
  const cz = walker.position.z / cubit;
  const facing = walker.pose.yaw;
  cubit = nextCubit;
  scene.remove(ark.group);
  ark = buildArk(cubit);
  attachShadows(ark.group);
  scene.add(ark.group);
  solidArk();
  walker.moveTo(cx * cubit, cz * cubit, facing);
  void ark.ready.then(() => {
    solidArk();
    stage.markShadowsDirty();
    renderTally();
  });
  Object.assign(arkExport, {
    counts: ark.counts,
    colliders: ark.colliders,
    platforms: ark.platforms,
    anchors: ark.anchors,
    CUBIT: cubit,
    ready: ark.ready,
  });
}

installWalkMeasures({
  walk: 'ark',
  dialog: document.getElementById('measures-panel') as HTMLDialogElement,
  openers: [document.getElementById('measures'), document.getElementById('gate-measures')],
  beforeOpen: () => {
    if (tour?.running) {
      tour.pause();
      tourToggle.textContent = '▶';
    }
  },
});

function updateHud() {
  const { x, z } = walker.position;
  const u = (x / cubit + 165) / 330;
  const v = (38 - z / cubit) / 104;
  you.setAttribute('cx', String(PLAN.x0 + PLAN.w * Math.max(-0.08, Math.min(1.08, u))));
  you.setAttribute('cy', String(PLAN.y0 + PLAN.h * Math.max(-0.08, Math.min(1.08, v))));
  if (tourCaption) return;

  const zone = ZONES.find((zn) => zn.test(x, z, walker.position.y - 1.65));
  const name = zone ? t(zone.en, zone.zh, zone.ru) : t('In the ark', '方舟内', 'Внутри ковчега');
  if (name === lastZone) return;
  lastZone = name;
  whereEl.textContent = name;
  verseEl.textContent = zone ? refFor(zone.ref) : '';
}

bindSwitch(document.querySelector('.lang-switch') as HTMLElement);
installUpdateChecker();
installSiteMenu();

function applyLocale() {
  applyStatic();
  renderTally();
  syncAtmoLabel();
  stopSelect.replaceChildren(...ARK_TOUR.map((s, i) => {
    const option = document.createElement('option');
    option.value = String(i);
    option.textContent = `${i + 1} / ${ARK_TOUR.length} · ${t(s.en, s.zh, s.ru)}`;
    return option;
  }));
  if (tour && tour.currentIndex >= 0) stopSelect.value = String(tour.currentIndex);
  document.getElementById('tour-prev')!.setAttribute('aria-label', t('Previous stop', '上一站', 'Предыдущая остановка'));
  document.getElementById('tour-next')!.setAttribute('aria-label', t('Next stop', '下一站', 'Следующая остановка'));
  lastZone = '';
  if (tourCaption) {
    whereEl.textContent = t(tourCaption.en, tourCaption.zh, tourCaption.ru);
    verseEl.textContent = refFor(tourCaption.ref);
  }
}
onLocale(applyLocale);
onRussianReady(applyLocale);
applyLocale();

const eyeAt = new THREE.Vector3();
const freeView = { fade: 0 };
function updateDeck(dt: number, tour: Pick<Tour, 'fade'>) {
  camera.getWorldPosition(eyeAt);
  ark.update(dt, eyeAt);
  veilFade.style.opacity = String(tour.fade);
}
const measuresDialog = document.getElementById('measures-panel') as HTMLDialogElement | null;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  // Nothing is drawn behind the opaque loading screen: such a frame compiles whatever the half-dressed scene needs on the
  // thread the screen's Cancel and Home need. stage.precompile() does that work in pieces (src/walk/yield.ts).
  if (handover === 'waiting') return;
  if (handover === 'done' && (document.hidden || Boolean(measuresDialog?.open))) return;
  const pose = tour?.update(dt);
  if (pose) walker.setPose(pose);
  else if (!tour?.paused) walker.update(dt);
  updateDeck(dt, tour ?? freeView);
  updateHud();
  stage.render(dt);
  if (handover === 'ready') {
    handover = 'done';
    pageReady(); stage.pictureDrawn();
    const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (idle) idle(() => void warmStorm(), { timeout: 4000 }); else setTimeout(() => void warmStorm(), 1200);
  }
});

const arkExport: Record<string, unknown> = {
  scene,
  camera,
  renderer,
  walker,
  walk: walker,
  counts: ark.counts,
  colliders: ark.colliders,
  platforms: ark.platforms,
  floorY,
  anchors: ark.anchors,
  CUBIT: cubit,
  updateHud,
  get tour() { return tour; },
  startTour,
  endTour,
  enterWalk,
  enter: enterWalk,
  exitWalk,
  TOUR: ARK_TOUR,
  ready: ark.ready,
  materialsReady: sceneReady,
  inspectStop,
  setAtmosphere,
  setCubit,
  snapshot(w = 1400, h = 900) {
    const prev = { w: renderer.domElement.width, h: renderer.domElement.height };
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    walker.yaw.updateMatrixWorld(true);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    renderer.setSize(prev.w, prev.h, false);
    return url;
  },
};

(globalThis as unknown as Record<string, unknown>).__ark = arkExport;
