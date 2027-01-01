import * as THREE from 'three';
import './style.css';
import '../structures/panel.css';
import { applyStatic, bindSwitch, hant, onLocale, t } from '../locale.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { installWalkMeasures } from '../structures/walk-measures.ts';
import { installUpdateChecker } from '../updates.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { buildLife } from './herod-life.ts';
import { buildCity } from './new-jerusalem-city.ts';
import { buildLand } from './new-jerusalem-land.ts';
import { cityPeople } from './new-jerusalem-life.ts';
import { CUBIT, footing, GATES, HALF, LANE, STREET, toRiver, WALL } from './new-jerusalem-plan.ts';
import { evenLight } from './new-jerusalem-surfaces.ts';
import { NEW_JERUSALEM_TOUR as TOUR } from './new-jerusalem-tour.ts';
import { bindInputUi } from './hud-input.ts';
import { libraryReady } from './library/materials.ts';
import { materialsReady } from './materials.ts';
import { freeCopies, freePictures } from './phone-lod.ts';
import { addBirds } from './render/life.ts';
import { createStage } from './render/stage.ts';
import { WALK_ENV } from './render/chunks.ts';
import { prepareGuide } from './guide-loader.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import type { Tour } from './tour.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/new-jerusalem.ts'));
loadingSteps(3);

const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'new-jerusalem' });
await yieldToUI();
const { renderer, scene, camera } = stage, PHONE = stage.tier === 'phone', C = CUBIT;
const air = evenLight(stage); scene.add(air); WALK_ENV.warm.copy(stage.sky.horizonWarm);
loadingStep();

const city = buildCity(PHONE);
await yieldToUI();
scene.add(city.group);
stage.addStatic(city.group);
const land = buildLand(stage, PHONE);
scene.add(land.group); stage.addDynamic(land.group); land.group.userData.moving = false;
for (const [x, z] of land.trunks) city.colliders.push(new THREE.Box3(new THREE.Vector3((x - 1.1) * C, 0, (z - 1.1) * C), new THREE.Vector3((x + 1.1) * C, 6 * C, (z + 1.1) * C)));
await yieldToUI();
/** What a foot finds at a point, cubits: a bridge, else the street, else the ground outside. */
const ground = (x: number, z: number) => city.top(x, z) ?? footing(x, z);
const floorY = (x: number, z: number) => footing(x / C, z / C) * C, standY = (x: number, z: number) => ground(x / C, z / C) * C;
const life = buildLife(cityPeople(ground, PHONE), { unitsPerMetre: 1 / C, phone: PHONE, keepClear: TOUR.map((s) => ({ x: s.x, z: s.z })) });
life.group.scale.setScalar(C); scene.add(life.group); stage.addDynamic(life.group);
await yieldToUI();
loadingStep();

const cubits = (p: THREE.Vector3): [number, number, number] => [p.x / C, p.y / C, p.z / C];
stage.setZones([{ name: 'open', ev: 0 }]);
addBirds(stage, { kind: 'swallow', count: 10, centre: new THREE.Vector3(150 * C, 0, 40 * C), radius: 90, height: 34 });

const jobs: Promise<unknown>[] = [life.ready];

const walker = new Walker(camera, canvas, city.colliders, { platforms: city.platforms, floorY });
scene.add(walker.yaw);
bindInputUi(walker);
/** On the road before the middle gate of the east side. */
const spawn = () => walker.moveTo(120 * C, 0, Math.PI / 2);
spawn();

let tour: Tour | undefined;
const guide = prepareGuide({ stage, walk: 'new-jerusalem', stops: TOUR, cubit: () => C, colliders: () => city.colliders });
const ui = installTourUi({
  stage, title: { en: 'The New Jerusalem', zh: '新耶路撒冷', ru: 'Новый Иерусалим' },
  sound: { bed: '/walks/sound/temple.m4a', sources: [] },
});

// ── places, for a visitor walking on his own ──
interface Zone { en: string; zh: string; ru: string; ref: string; test: (x: number, z: number) => boolean }
const ZONES: Zone[] = [
  { en: 'By the river of the water of life', zh: '生命水的河边', ru: 'У реки воды жизни', ref: '启 22:1–2 · Rev 22:1–2', test: (x, z) => x < -WALL.thick && toRiver(x, z) < 24 },
  { en: 'In the gate, a single pearl', zh: '在一颗珍珠的门里', ru: 'В воротах из одной жемчужины', ref: '启 21:21 · Rev 21:21', test: (x, z) => x <= 14 && x >= -WALL.thick && GATES.some((g) => Math.abs(z - g) < 14) },
  { en: 'The street of the city', zh: '城内的街道', ru: 'Улица города', ref: '启 21:21 · Rev 21:21', test: (x, z) => x < -LANE && Math.abs(z) < STREET + 1 },
  { en: 'Inside the wall', zh: '城墙里面', ru: 'Внутри стены', ref: '启 21:18 · Rev 21:18', test: (x, z) => x < 0 && Math.abs(z) < HALF },
  { en: 'Before a gate', zh: '城门前', ru: 'Перед воротами', ref: '启 21:12–13, 25 · Rev 21:12–13, 25', test: (x, z) => x < 90 && GATES.some((g) => Math.abs(z - g) < 40) },
  { en: 'At the foundations', zh: '城墙的根基', ru: 'У оснований стены', ref: '启 21:14, 19–20 · Rev 21:14, 19–20', test: (x, z) => x < 60 && Math.abs(z) < HALF + 40 },
  { en: 'Before the city', zh: '城外', ru: 'Перед городом', ref: '启 21:12, 24 · Rev 21:12, 24', test: () => true },
];

const el = (id: string) => document.getElementById(id)!;
const gateEl = el('gate'), hudEl = el('hud'), whereEl = el('where'), verseEl = el('verse'), tallyEl = el('tally'), veilFadeEl = el('view-transition'), barEl = el('tour-bar'), toggleEl = el('tour-toggle');
const fillEl = barEl.querySelector('i') as HTMLElement | null, youEl = document.getElementById('p-you'), stopSelect = el('tour-stop') as HTMLSelectElement;
const showToggle = (next: 'pause' | 'play') => {
  toggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  toggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (on: boolean) => gateEl.classList.toggle('hidden', !on);

function renderTally(): void {
  const rows: [string, string, string][] = [
    [t('12,000 stadia', '四千里', '12000 стадий'), t('The city: its length, width and height', hant('城的长、宽、高'), 'Длина, широта и высота города'), refFor('启 21:16 · Rev 21:16')],
    [t('144 cubits', hant('一百四十四肘'), '144 локтя'), t('The wall', hant('城墙'), 'Стена'), refFor('启 21:17 · Rev 21:17')],
    ['12', t('Gates, three on each side', hant('门，每边三座'), 'Ворот, по трое с каждой стороны'), refFor('启 21:12–13 · Rev 21:12–13')],
    ['12', t('Foundations, each a precious stone', hant('根基，每一根基是一样宝石'), 'Оснований, каждое — драгоценный камень'), refFor('启 21:14, 19–20 · Rev 21:14, 19–20')],
  ];
  tallyEl.innerHTML = rows.map(([v, name, source]) => `<div><b>${v}</b><span>${name}</span><i>${source}</i></div>`).join('');
}
function populateStops(): void {
  stopSelect.innerHTML = TOUR.map((s, i) => `<option value="${i}">${i + 1} / ${TOUR.length} · ${t(s.en, hant(s.zh), s.ru)}</option>`).join('');
  stopSelect.value = String(Math.max(0, tour?.currentIndex ?? 0));
}
function updateHud(): void {
  const [x, , z] = cubits(walker.position);
  youEl?.setAttribute('cx', THREE.MathUtils.clamp(x, -440, 300).toFixed(1)); youEl?.setAttribute('cy', THREE.MathUtils.clamp(z, -430, 430).toFixed(1));
  if (tour?.running || tour?.paused) {
    const s = TOUR[Math.max(0, tour.currentIndex)]!;
    whereEl.textContent = t(s.en, hant(s.zh), s.ru); verseEl.textContent = refFor(s.ref); stopSelect.value = String(Math.max(0, tour.currentIndex));
    if (fillEl) fillEl.style.width = `${(((tour.currentIndex + 1) / TOUR.length) * 100).toFixed(1)}%`;
  } else {
    const place = ZONES.find((k) => k.test(x, z))!;
    whereEl.textContent = t(place.en, hant(place.zh), place.ru); verseEl.textContent = refFor(place.ref);
  }
}

function startTour(): void {
  if (!tour) return guide.run(startTour);
  showToggle('pause'); setGate(false); hudEl.hidden = false; barEl.hidden = false; toggleEl.hidden = false;
  ui.start(); tour.start(walker.pose); updateHud();
}
/** Where a visitor is set down when he takes over at a stop that hangs in the air. */
function setDown(): void {
  const p = walker.position, [x, y, z] = cubits(p), foot = standY(p.x, p.z) / C;
  if (Math.abs(x) < 420 && Math.abs(z) < 420 && y - foot < 7 && y >= foot) walker.moveTo(p.x, p.z, walker.yaw.rotation.y, p.y); else spawn();
}
function endTour(): void {
  ui.dismissEnd(); guide.cancel(); tour?.stop(); stage.setZone(null); toggleEl.hidden = true; barEl.hidden = true; veilFadeEl.style.opacity = '0'; setDown(); updateHud();
}
function exitWalk(): void { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
function inspectStop(index: number): void {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(TOUR.length - 1, index));
  setGate(false); hudEl.hidden = false; barEl.hidden = false; toggleEl.hidden = false; tour.pause(); veilFadeEl.style.opacity = '0';
  walker.setPose(tour.goTo(i)); showToggle('play'); updateHud();
}
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (player.running) showToggle('pause'); updateHud(); ui.stop(stop, i); stage.setZone(stop.zone ?? null); };
  ui.connect(part, { id: 'new-jerusalem', tour, count: TOUR.length, inspectStop, endTour, startTour, keepCaption: false });
  part.installTakeover({ walker, tour, stops: TOUR, canStand: () => { const p = walker.position, [, y] = cubits(p); return y - standY(p.x, p.z) / C < 7; }, endTour });
  installCapture({ tour, stops: TOUR, camera, walker, inspectStop });
});
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

el('enter').addEventListener('click', () => {
  setGate(false); hudEl.hidden = false; spawn();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
el('tour').addEventListener('click', startTour);
el('walk-exit').addEventListener('click', exitWalk);
toggleEl.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } else if (tour?.paused) { tour.resume(); showToggle('pause'); } else startTour(); });
el('tour-prev').addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelect.addEventListener('change', () => inspectStop(Number(stopSelect.value)));
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((shape) => {
  shape.style.cursor = 'pointer';
  shape.addEventListener('click', () => {
    const [x, z, yaw] = shape.dataset.jump!.split(',').map(Number) as [number, number, number];
    if (tour?.running || tour?.paused) endTour();
    setGate(false); hudEl.hidden = false; walker.moveTo(x * C, z * C, yaw, standY(x * C, z * C) + 2.2); updateHud();
  });
});

const assumptions = el('assumptions') as HTMLDialogElement, measures = el('measures-panel') as HTMLDialogElement;
el('model-info').addEventListener('click', () => assumptions.showModal());
el('close-assumptions').addEventListener('click', () => assumptions.close());
installWalkMeasures({ walk: 'new-jerusalem', dialog: measures, openers: [el('measures'), el('gate-measures')], beforeOpen: () => { if (tour?.running) { tour.pause(); showToggle('play'); } } });

installUpdateChecker();
installSiteMenu();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch'));
const syncLocale = () => { applyStatic(); renderTally(); populateStops(); updateHud(); };
syncLocale();
onLocale(syncLocale);
onRussianReady(syncLocale);
window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.code === 'Escape') { if (!hudEl.hidden) exitWalk(); return; }
  if (e.key.toLowerCase() === 't') { if (tour?.running) endTour(); else startTour(); }
});

let sceneIsReady = false;
const sceneReady = Promise.all([materialsReady(), libraryReady(), ...jobs]).then(async () => {
  sceneIsReady = true;
  document.body.dataset.materials = 'ready';
  stage.markShadowsDirty();
  await stage.useBake();
  if (PHONE) freeCopies(scene);
  await stage.precompile();
  if (PHONE) freePictures(scene, renderer);
  document.body.dataset.reflections = 'ready';
});
stage.waitFor(sceneReady);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void sceneReady.then(() => { loadingStep(); handover = 'ready'; });

let elapsed = 0;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  if (handover === 'waiting') return;
  if (handover === 'done' && (document.hidden || measures.open)) return;
  elapsed += dt;
  { const now = stage.shot ? stage.time : elapsed; life.update(now, camera); land.flow.value = now % 3600; }
  if (tour?.running || tour?.settling) { const pose = tour.update(dt); if (pose) walker.setPose(pose); veilFadeEl.style.opacity = tour.fade.toFixed(3); } else if (!tour?.paused) walker.update(dt);
  updateHud();
  // From far off, a nearer near plane leaves too little depth to keep thin courses apart from the stone behind them.
  const eye = walker.position, near = eye.y > 60 * C || eye.y - standY(eye.x, eye.z) > 5 ? 0.6 : 0.04;
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  stage.render(dt);
  if (handover === 'ready') { handover = 'done'; pageReady(); stage.pictureDrawn(); }
});

(globalThis as unknown as Record<string, unknown>).__newjerusalem = {
  stage, scene, camera, renderer, walker, counts: city.counts, colliders: city.colliders, platforms: city.platforms,
  floorY, standY, CUBIT: C, get tour() { return tour; }, startTour, endTour, TOUR, inspectStop, updateHud,
  get materialsReady() { return sceneIsReady; },
  get ready() { return handover === 'done' ? true : sceneReady; },
  snapshot: () => { stage.render(0); return canvas.toDataURL('image/png'); },
};
