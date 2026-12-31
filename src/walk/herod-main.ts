import * as THREE from 'three';
import './style.css';
import '../structures/panel.css';
import { applyStatic, bindSwitch, hant, onLocale, t } from '../locale.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { installWalkMeasures } from '../structures/walk-measures.ts';
import { installUpdateChecker } from '../updates.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { buildHerod, CUBIT } from './herod.ts';
import { herodOnPhone } from './herod-phone.ts';
import { LEVEL } from './herod-plan.ts';
import { buildSetting } from './herod-setting.ts';
import { HEROD_TOUR } from './herod-tour.ts';
import { bindInputUi } from './hud-input.ts';
import { libraryReady } from './library/materials.ts';
import { materialsReady } from './materials.ts';
import { freeCopies, freePictures, lighten } from './phone-lod.ts';
import { addFire, addSmoke } from './render/atmosphere.ts';
import { addAnimals, addBirds } from './render/life.ts';
import { createStage } from './render/stage.ts';
import { addWalkers } from './render/walkers.ts';
import { prepareGuide } from './guide-loader.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import type { Tour } from './tour.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { oilFlame } from './sanctuary-furnishings.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/herod.ts'));
loadingSteps(3);

const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'herod' });
await yieldToUI();
const { renderer, scene, camera } = stage, PHONE = stage.tier === 'phone', C = CUBIT;
stage.bakeAtlas = 4096;
loadingStep();

const herod = buildHerod({ phone: PHONE, cameras: HEROD_TOUR.map((s) => ({ x: s.x, z: s.z })) });
await yieldToUI();
scene.add(herod.group, herod.life.group);
stage.addStatic(herod.group);
stage.addDynamic(herod.life.group);
{ const setting = buildSetting(stage, herod.materials, C, PHONE); scene.add(setting); stage.addDynamic(setting); setting.userData.moving = false;
  for (const [x, y, z] of setting.userData.trunks as [number, number, number][]) herod.colliders.push(new THREE.Box3(new THREE.Vector3((x - 0.9) * C, y * C, (-z - 0.9) * C), new THREE.Vector3((x + 0.9) * C, (y + 5) * C, (-z + 0.9) * C))); }   // plan north is world -z
await yieldToUI();
loadingStep();

/** A world point on the plan: cubits, x east, z NORTH (the world's own z runs south, herod-compass.ts). */
const cubits = (p: THREE.Vector3): [number, number, number] => [p.x / C, p.y / C, -p.z / C];
const H = LEVEL.house;
// Two rooms without windows on the visitor's level: the outer lit by its lamps and the great doorway, the inner by nothing of its own.
stage.setZones([
  { name: 'inner', ev: 1.1, sunless: true, fog: false, env: 0.12, test: (p) => { const [x, y, z] = cubits(p); return x < -113.4 && x > -135 && Math.abs(z) < 10 && y > H && y < H + 41; } },
  { name: 'holy', ev: 0.8, sunless: true, fog: false, env: 0.18, test: (p) => { const [x, y, z] = cubits(p); return x >= -113.4 && x < -72 && Math.abs(z) < 10 && y > H && y < H + 41; } },
  { name: 'porch', ev: 0.5, test: (p) => { const [x, y, z] = cubits(p); return x >= -72 && x < -56 && Math.abs(z) < 15 && y > H && y < H + 43; } },
  { name: 'stoa', ev: 0.45, test: (p) => { const [x, y, z] = cubits(p); return z < -290 && z > -340 && y > -0.5 && y < 47 && x > -230 && x < 298; } },
  { name: 'court', ev: 0 },
]);

addFire(stage, { position: herod.altarFire, size: 1.5, intensity: 14, distance: 18, name: 'Altar fire' });
addSmoke(stage, { sources: [herod.altarFire.clone().add(new THREE.Vector3(0, 0.8, 0))], height: 3.5, puffs: 16, width: 1.8, opacity: 0.14, shear: [-0.7, -0.3], speed: 0.6 });
// the seven lamps of the holy place, and the light they give
{
  const flame = oilFlame(C * 2.2), m = new THREE.InstancedMesh(flame.geometry, flame.material, herod.flames.length);
  herod.flames.forEach((p, i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z))); m.name = 'Lamp flames'; m.userData.dynamic = m.userData.noCast = m.userData.bakeIgnore = true; m.computeBoundingSphere(); scene.add(m); stage.addDynamic(m);
  const mid = herod.flames.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(herod.flames.length);
  for (const [dx, power] of [[-1, 6], [4, 2.6], [9, 1.8]] as const) { const lamp = new THREE.PointLight('#ffdcae', power, 30, 1.5); lamp.position.copy(mid).add(new THREE.Vector3(dx, 1.6, -2.8)); lamp.name = 'Lamplight'; scene.add(lamp); }
}
addBirds(stage, { kind: 'dove', count: PHONE ? 5 : 9, centre: new THREE.Vector3(236 * C, 0, -20 * C), radius: 30, height: 9 });
addBirds(stage, { kind: 'swallow', count: 9, centre: new THREE.Vector3(0, 0, 0), radius: 90, height: 40 });

const jobs: Promise<unknown>[] = [herod.ready];
// Sheep brought for sale (John 2:14), at the edge of the outer court beside the tables
jobs.push(addAnimals(stage, { url: '/walks/assets/oga-sheep.glb', height: 0.8, tint: '#d6ccb6', tintAmount: 0.55, ground: herod.standY, name: 'Sheep', spots: Array.from({ length: PHONE ? 5 : 8 }, (_, i) => ({ x: (-104 + Math.sin(i * 2.1) * 5) * C, z: (268 + Math.cos(i * 1.7) * 5) * C, yaw: i * 1.3 })) }));
jobs.push(addAnimals(stage, { url: '/walks/assets/qt-ox.glb', height: 1.45, tint: '#8a6a4c', tintAmount: 0.3, ground: herod.standY, name: 'Oxen', clips: ['Idle', 'Eating'], spots: [{ x: -84 * C, z: 272 * C, yaw: 0.6 }, { x: -77 * C, z: 268 * C, yaw: 1.4 }] }));
jobs.push(addWalkers(stage, { cubit: () => C, ground: herod.standY, colliders: () => herod.colliders, touring: () => !!tour?.running }).ready);

const walker = new Walker(camera, canvas, herod.colliders, { platforms: herod.platforms, floorY: herod.floorY });
scene.add(walker.yaw);
bindInputUi(walker);
/** Before the opening in the balustrade, with the eastern gate and the front of the house straight ahead. */
const spawn = () => walker.moveTo(236 * C, 0, Math.PI / 2);
spawn();

let tour: Tour | undefined;
const guide = prepareGuide({ stage, walk: 'herod', stops: HEROD_TOUR, cubit: () => C, colliders: () => herod.colliders });
const ui = installTourUi({
  stage, title: { en: "Herod's temple", zh: '希律的圣殿', ru: 'Храм Ирода' },
  sound: { bed: '/walks/sound/temple.m4a', sources: [{ url: '/walks/sound/fire.m4a', position: herod.altarFire.clone(), radius: 14, gain: 0.8 }] },
});

// ── places, for a visitor walking on his own ──
interface Zone { en: string; zh: string; ru: string; ref: string; test: (x: number, z: number, y: number) => boolean }
const ZONES: Zone[] = [
  { en: 'The most holy place', zh: '至圣所', ru: 'Святое святых', ref: '来 9:7 · Heb 9:7', test: (x, z) => x < -113.4 && x > -135 && Math.abs(z) < 10.5 },
  { en: 'The holy place', zh: '圣所', ru: 'Святилище', ref: '路 1:8–11 · Luke 1:8–11', test: (x, z) => x < -67 && x >= -113.4 && Math.abs(z) < 10.5 },
  { en: 'The porch of the house', zh: '殿的门廊', ru: 'Притвор храма', ref: '太 23:16–17 · Matt 23:16–17', test: (x, z) => x < -36 && x >= -67 && Math.abs(z) < 50 },
  { en: "The priests' court", zh: '祭司院', ru: 'Двор священников', ref: '太 5:23–24 · Matt 5:23–24', test: (x, z) => x < 13.6 && x > -162 && Math.abs(z) < 67.5 },
  { en: 'The court of Israel', zh: '以色列院', ru: 'Двор Израиля', ref: '诗 134:1–2 · Ps 134:1–2', test: (x, z) => x >= 13.6 && x < 30 && Math.abs(z) < 67.5 },
  { en: "The women's court and the treasury", zh: '女院和银库', ru: 'Женский двор и сокровищница', ref: '路 21:1–4 · Luke 21:1–4', test: (x, z) => x >= 30 && x < 165 && Math.abs(z) < 67.5 },
  { en: 'The Beautiful Gate', zh: '美门', ru: 'Красные ворота', ref: '徒 3:1–10 · Acts 3:1–10', test: (x, z) => x >= 165 && x < 197 && Math.abs(z) < 16 },
  { en: 'Inside the balustrade', zh: '隔栏以内', ru: 'За оградой', ref: '徒 21:28–30 · Acts 21:28–30', test: (x, z) => x > -195 && x < 199 && Math.abs(z) < 100.5 },
  { en: 'The royal portico', zh: '王家廊子', ru: 'Царский портик', ref: '路 19:47 · Luke 19:47', test: (x, z, y) => z < -288 && z > -340 && y > -1 && x > MOUNT_WEST },
  { en: "Solomon's portico", zh: '所罗门的廊', ru: 'Притвор Соломонов', ref: '约 10:23 · John 10:23', test: (x, z) => x > 266 && x < 300 && z > -288 && z < 190 },
  { en: 'The southern stair', zh: '南面的台阶', ru: 'Южная лестница', ref: '路 18:10 · Luke 18:10', test: (_x, z) => z < -340 },
  { en: 'The outer court', zh: '外院', ru: 'Внешний двор', ref: '约 2:14–16 · John 2:14–16', test: () => true },
];
const MOUNT_WEST = -231;

const el = (id: string) => document.getElementById(id)!;
const gateEl = el('gate'), hudEl = el('hud'), whereEl = el('where'), verseEl = el('verse'), tallyEl = el('tally'), veilFadeEl = el('view-transition'), barEl = el('tour-bar'), toggleEl = el('tour-toggle');
const fillEl = barEl.querySelector('i') as HTMLElement | null, youEl = document.getElementById('p-you'), stopSelect = el('tour-stop') as HTMLSelectElement;
const showToggle = (next: 'pause' | 'play') => {
  toggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  toggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (on: boolean) => gateEl.classList.toggle('hidden', !on);

function renderTally(): void {
  const n = herod.counts;
  // Scripture gives the first number; the others are from writers outside it, and are named as theirs.
  const josephus = (at: string) => t(`Josephus, Antiquities ${at}`, hant(`约瑟夫《犹太古史》${at}`), `Иосиф Флавий, «Древности» ${at}`);
  const mishnah = (en: string, zh: string, ru: string) => t(`Mishnah, ${en}`, hant(`《密西拿》${zh}`), `Мишна, ${ru}`);
  const rows: [number, string, string][] = [
    [46, t('Years of building so far', '已经造了的年数', 'Лет строился храм к тому времени'), refFor('约 2:20 · John 2:20')],
    [n.columns, t('Columns in the royal portico', hant('王家廊子的柱子'), 'Колонны царского портика'), josephus('15.414')],
    [n.steps, t('Round steps to the inner gate', hant('通往内门的半圆台阶'), 'Полукруглые ступени к внутренним воротам'), mishnah('Middot 2:5', hant('尺寸篇 2:5'), 'Миддот 2:5')],
    [n.chests, t('Chests for offerings', hant('收奉献的银柜'), 'Ящики для приношений'), mishnah('Shekalim 6:5', hant('舍客勒篇 6:5'), 'Шкалим 6:5')],
  ];
  tallyEl.innerHTML = rows.map(([v, name, source]) => `<div><b>${v}</b><span>${name}</span><i>${source}</i></div>`).join('');
}
function populateStops(): void {
  stopSelect.innerHTML = HEROD_TOUR.map((s, i) => `<option value="${i}">${i + 1} / ${HEROD_TOUR.length} · ${t(s.en, hant(s.zh), s.ru)}</option>`).join('');
  stopSelect.value = String(Math.max(0, tour?.currentIndex ?? 0));
}
function updateHud(): void {
  const [x, eye, z] = cubits(walker.position), y = eye - 1.65 / C;
  youEl?.setAttribute('cx', THREE.MathUtils.clamp(x, -250, 320).toFixed(1)); youEl?.setAttribute('cy', THREE.MathUtils.clamp(-z, -210, 410).toFixed(1));
  if (tour?.running || tour?.paused) {
    const s = HEROD_TOUR[Math.max(0, tour.currentIndex)]!;
    whereEl.textContent = t(s.en, hant(s.zh), s.ru); verseEl.textContent = refFor(s.ref); stopSelect.value = String(Math.max(0, tour.currentIndex));
    if (fillEl) fillEl.style.width = `${(((tour.currentIndex + 1) / HEROD_TOUR.length) * 100).toFixed(1)}%`;
  } else {
    const place = ZONES.find((k) => k.test(x, z, y))!;
    whereEl.textContent = t(place.en, hant(place.zh), place.ru); verseEl.textContent = refFor(place.ref);
  }
}

function startTour(): void {
  if (!tour) return guide.run(startTour);
  showToggle('pause'); setGate(false); hudEl.hidden = false; barEl.hidden = false; toggleEl.hidden = false;
  ui.start(); tour.start(walker.pose); updateHud();
}
/** Where a visitor is set down when he takes over at a stop that hangs in the air or stands outside the Mount. */
function setDown(): void {
  const p = walker.position, [x, y, z] = cubits(p), foot = herod.standY(p.x, p.z) / C;
  const onMount = x > -228 && x < 296 && z > -338 && z < 186 && y - foot < 6 && y >= foot;
  if (onMount || (z < -346 && z > -430 && Math.abs(x) < 84 && y - foot < 6)) walker.moveTo(p.x, p.z, walker.yaw.rotation.y, p.y); else spawn();
}
function endTour(): void {
  ui.dismissEnd(); guide.cancel(); tour?.stop(); stage.setZone(null); toggleEl.hidden = true; barEl.hidden = true; veilFadeEl.style.opacity = '0'; setDown(); updateHud();
}
function exitWalk(): void { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
function inspectStop(index: number): void {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(HEROD_TOUR.length - 1, index));
  setGate(false); hudEl.hidden = false; barEl.hidden = false; toggleEl.hidden = false; tour.pause(); veilFadeEl.style.opacity = '0';
  walker.setPose(tour.goTo(i)); showToggle('play'); updateHud();
}
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (player.running) showToggle('pause'); updateHud(); ui.stop(stop, i); stage.setZone(stop.zone ?? null); };
  ui.connect(part, { id: 'herod', tour, count: HEROD_TOUR.length, inspectStop, endTour, startTour, keepCaption: false });
  part.installTakeover({ walker, tour, stops: HEROD_TOUR, canStand: () => { const p = walker.position, [x, y, z] = cubits(p); return y - herod.standY(p.x, p.z) / C < 6 && x > -230 && x < 298 && z > -430 && z < 188; }, endTour });
  installCapture({ tour, stops: HEROD_TOUR, camera, walker, inspectStop });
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
    setGate(false); hudEl.hidden = false; walker.moveTo(x * C, z * C, yaw, herod.standY(x * C, z * C) + 2.2); updateHud();
  });
});

const assumptions = el('assumptions') as HTMLDialogElement, measures = el('measures-panel') as HTMLDialogElement;
el('model-info').addEventListener('click', () => assumptions.showModal());
el('close-assumptions').addEventListener('click', () => assumptions.close());
installWalkMeasures({ walk: 'herod', dialog: measures, openers: [el('measures'), el('gate-measures')], beforeOpen: () => { if (tour?.running) { tour.pause(); showToggle('play'); } } });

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
  herod.group.traverse((o) => { const m = (o as THREE.Mesh).material; for (const k of Array.isArray(m) ? m : m ? [m] : []) if (k instanceof THREE.MeshStandardMaterial && k.name.startsWith('Interior')) stage.probeMaterials.add(k); });
  let rooms: (() => void) | null = null;
  if (PHONE) { rooms = await lighten(scene, camera, stage.statics, herodOnPhone(C)); freeCopies(scene); }
  const box = (x0: number, x1: number, h: number) => new THREE.Box3(new THREE.Vector3(x0 * C, H * C, -10 * C), new THREE.Vector3(x1 * C, (H + h) * C, 10 * C));
  await stage.addProbes([{ name: 'holy place', zone: 'holy', position: new THREE.Vector3(-90 * C, (H + 8) * C, 0), box: box(-113, -73, 40), neutral: 0.6 }]);
  if (rooms) stage.onFrame(rooms);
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
  herod.life.update(stage.shot ? stage.time : elapsed, camera);
  if (tour?.running || tour?.settling) { const pose = tour.update(dt); if (pose) walker.setPose(pose); veilFadeEl.style.opacity = tour.fade.toFixed(3); } else if (!tour?.paused) walker.update(dt);
  updateHud();
  // From far off, a nearer near plane leaves too little depth to keep thin gold sheets apart from the stone behind them.
  const eye = walker.position, near = eye.y - herod.standY(eye.x, eye.z) > 12 || eye.x > 320 * C ? 0.8 : 0.04;
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  stage.render(dt);
  if (handover === 'ready') { handover = 'done'; pageReady(); stage.pictureDrawn(); }
});

(globalThis as unknown as Record<string, unknown>).__herod = {
  stage, scene, camera, renderer, walker, counts: herod.counts, colliders: herod.colliders, platforms: herod.platforms,
  floorY: herod.floorY, standY: herod.standY, CUBIT: C, get tour() { return tour; }, startTour, endTour, TOUR: HEROD_TOUR, inspectStop, updateHud,
  get materialsReady() { return sceneIsReady; },
  get ready() { return handover === 'done' ? true : sceneReady; },
  snapshot: () => { stage.render(0); return canvas.toDataURL('image/png'); },
};
