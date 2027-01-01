import * as THREE from 'three';
import './style.css';
import '../structures/panel.css';
import { applyStatic, bindSwitch, hant, onLocale, t } from '../locale.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { installWalkMeasures } from '../structures/walk-measures.ts';
import { installUpdateChecker } from '../updates.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { buildEzekiel, CUBIT } from './ezekiel.ts';
import { buildLand } from './ezekiel-land.ts';
import { ezekielOnPhone } from './ezekiel-phone.ts';
import { HALF, LEVEL, riverHalf, riverZ, waterY } from './ezekiel-plan.ts';
import { EZEKIEL_TOUR } from './ezekiel-tour.ts';
import { bindInputUi } from './hud-input.ts';
import { libraryReady } from './library/materials.ts';
import { materialsReady } from './materials.ts';
import { freeCopies, freePictures, lighten } from './phone-lod.ts';
import { addFire, addSmoke } from './render/atmosphere.ts';
import { addBirds } from './render/life.ts';
import { createStage } from './render/stage.ts';
import { addWalkers } from './render/walkers.ts';
import { prepareGuide } from './guide-loader.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import type { Tour } from './tour.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/ezekiel.ts'));
loadingSteps(3);

const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'ezekiel' });
await yieldToUI();
const { renderer, scene, camera } = stage, PHONE = stage.tier === 'phone', C = CUBIT;
stage.bakeAtlas = 4096;
loadingStep();

const ezekiel = buildEzekiel({ phone: PHONE, cameras: EZEKIEL_TOUR.map((s) => ({ x: s.x, z: s.z })) });
await yieldToUI();
scene.add(ezekiel.group, ezekiel.life.group);
stage.addStatic(ezekiel.group);
stage.addDynamic(ezekiel.life.group);
const land = buildLand(stage, ezekiel.materials, C, PHONE);
scene.add(land.group); stage.addDynamic(land.group); land.group.userData.moving = false;
for (const [x, y, z] of land.trunks) ezekiel.colliders.push(new THREE.Box3(new THREE.Vector3((x - 0.6) * C, y * C, (-z - 0.6) * C), new THREE.Vector3((x + 0.6) * C, (y + 5) * C, (-z + 0.6) * C)));   // plan north is world -z
await yieldToUI();
loadingStep();

/** A world point on the plan: cubits, x east, z NORTH (the world's own z runs south, herod-compass.ts). */
const cubits = (p: THREE.Vector3): [number, number, number] => [p.x / C, p.y / C, -p.z / C];
const H = LEVEL.house;
// The house is lit by its high narrow windows and its doorways; no lamp is spoken of in these chapters, so none is drawn.
stage.setZones([
  { name: 'inner', ev: 1.0, sunless: true, fog: false, env: 0.2, test: (p) => { const [x, y, z] = cubits(p); return x < -113.6 && x > -135 && Math.abs(z) < 10 && y > H && y < H + 30; } },
  { name: 'holy', ev: 0.8, sunless: true, fog: false, env: 0.24, test: (p) => { const [x, y, z] = cubits(p); return x >= -113.6 && x < -72 && Math.abs(z) < 10 && y > H && y < H + 30; } },
  { name: 'porch', ev: 0.4, test: (p) => { const [x, y, z] = cubits(p); return x >= -72 && x < -54 && Math.abs(z) < 11 && y > H && y < H + 28; } },
  { name: 'court', ev: 0 },
]);
for (const [x, z, y, power, reach] of [[-79, 6.5, 24, 15, 34], [-93, 6.5, 24, 15, 34], [-107, 6.5, 24, 12, 34], [-92, -5, 14, 4, 26], [-121, 5.5, 22, 20, 30], [-126, -5, 12, 7, 26]] as const) { const lamp = new THREE.PointLight('#f6ead2', power, reach, 1.4); lamp.position.set(x * C, (H + y) * C, z * C); lamp.name = 'Window light'; scene.add(lamp); }

// the hearths of the north-east corner court, where the tour stops
for (const p of ezekiel.pots.slice(15, 18)) { const at = p.clone(); at.y = 1.2 * C; at.z += 2.1 * C; addFire(stage, { position: at, size: 0.42, intensity: 4, distance: 7, name: 'Hearth fire' }); }
addSmoke(stage, { sources: ezekiel.pots.slice(15, 18), height: 2.6, puffs: 8, width: 0.6, opacity: 0.12, shear: [-0.5, -0.2], speed: 0.5 });
addBirds(stage, { kind: 'dove', count: PHONE ? 5 : 9, centre: new THREE.Vector3(150 * C, 0, -90 * C), radius: 30, height: 10 });
addBirds(stage, { kind: 'swallow', count: 9, centre: new THREE.Vector3(420 * C, -4, 20 * C), radius: 90, height: 34 });

const jobs: Promise<unknown>[] = [ezekiel.ready];
jobs.push(addWalkers(stage, { cubit: () => C, ground: ezekiel.standY, colliders: () => ezekiel.colliders, touring: () => !!tour?.running }).ready);

const walker = new Walker(camera, canvas, ezekiel.colliders, { platforms: ezekiel.platforms, floorY: ezekiel.floorY });
scene.add(walker.yaw);
bindInputUi(walker);
/** On the ground before the east gate, with its steps and its doorway straight ahead. */
const spawn = () => walker.moveTo(284 * C, 0, Math.PI / 2);
spawn();

let tour: Tour | undefined;
const guide = prepareGuide({ stage, walk: 'ezekiel', stops: EZEKIEL_TOUR, cubit: () => C, colliders: () => ezekiel.colliders });
const ui = installTourUi({
  stage, title: { en: "Ezekiel's temple", zh: '以西结圣殿', ru: 'Храм Иезекииля' },
  sound: { bed: '/walks/sound/temple.m4a', sources: [{ url: '/walks/sound/fire.m4a', position: ezekiel.pots[11]!.clone(), radius: 9, gain: 0.7 }] },
});

// ── places, for a visitor walking on his own ──
interface Zone { en: string; zh: string; ru: string; ref: string; test: (x: number, z: number) => boolean }
const ZONES: Zone[] = [
  { en: 'The most holy place', zh: '至圣所', ru: 'Святое святых', ref: '结 41:3–4 · Ezek 41:3–4', test: (x, z) => x < -113 && x > -135 && Math.abs(z) < 10.5 },
  { en: 'The outer sanctuary', zh: '外殿', ru: 'Храм внутри', ref: '结 41:18–22 · Ezek 41:18–22', test: (x, z) => x < -67 && x >= -113 && Math.abs(z) < 10.5 },
  { en: 'The porch of the house', zh: '殿的廊子', ru: 'Притвор храма', ref: '结 40:48–49 · Ezek 40:48–49', test: (x, z) => x < -38 && x >= -67 && Math.abs(z) < 16 },
  { en: 'Beside the side rooms', zh: '旁屋的旁边', ru: 'У боковых комнат', ref: '结 41:5–11 · Ezek 41:5–11', test: (x, z) => x < -50 && x > -172 && Math.abs(z) < 50 },
  { en: 'The inner court and the altar', zh: '内院和祭坛', ru: 'Внутренний двор и жертвенник', ref: '结 43:13–17 · Ezek 43:13–17', test: (x, z) => x >= -50 && x < 50 && Math.abs(z) < 50 },
  { en: 'The inner north gate', zh: '内院北门', ru: 'Внутренние северные ворота', ref: '结 40:38–43 · Ezek 40:38–43', test: (x, z) => Math.abs(x) < 24 && z >= 50 && z < 120 },
  { en: 'The inner south gate', zh: '内院南门', ru: 'Внутренние южные ворота', ref: '结 40:28–31 · Ezek 40:28–31', test: (x, z) => Math.abs(x) < 24 && z <= -50 && z > -112 },
  { en: 'The inner east gate', zh: '内院东门', ru: 'Внутренние восточные ворота', ref: '结 40:32–34 · Ezek 40:32–34', test: (x, z) => x >= 50 && x < 112 && Math.abs(z) < 13 },
  { en: 'The holy chambers', zh: '圣屋', ru: 'Священные комнаты', ref: '结 42:1–14 · Ezek 42:1–14', test: (x, z) => x < -48 && x > -152 && Math.abs(z) >= 50 && Math.abs(z) < 102 },
  { en: 'The outer east gate', zh: '外院东门', ru: 'Внешние восточные ворота', ref: '结 40:6–16 · Ezek 40:6–16', test: (x, z) => x >= 198 && x < 252 && Math.abs(z) < 13 },
  { en: 'The outer north gate', zh: '外院北门', ru: 'Внешние северные ворота', ref: '结 40:20–23 · Ezek 40:20–23', test: (x, z) => Math.abs(x) < 13 && z >= 198 && z < 252 },
  { en: 'The outer south gate', zh: '外院南门', ru: 'Внешние южные ворота', ref: '结 40:24–27 · Ezek 40:24–27', test: (x, z) => Math.abs(x) < 13 && z <= -198 && z > -252 },
  { en: 'A corner kitchen', zh: '院角的厨房', ru: 'Угловая поварня', ref: '结 46:21–24 · Ezek 46:21–24', test: (x, z) => Math.abs(x) > 203 && Math.abs(x) < 245 && Math.abs(z) > 213 && Math.abs(z) < 245 },
  { en: 'The outer court', zh: '外院', ru: 'Внешний двор', ref: '结 40:17–19 · Ezek 40:17–19', test: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < HALF },
  { en: 'By the river', zh: '河边', ru: 'У потока', ref: '结 47:3–12 · Ezek 47:3–12', test: (x, z) => x > 300 && Math.abs(z - riverZ(x)) < riverHalf(x) + 14 },
  { en: 'Outside the wall', zh: '墙外', ru: 'Снаружи стены', ref: '结 40:5 · Ezek 40:5', test: () => true },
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
  const n = ezekiel.counts;
  const rows: [number, string, string][] = [
    [n.gates, t('Gates, three outer and three inner', hant('门，外院三座，内院三座'), 'Ворот: трое внешних и трое внутренних'), refFor('结 40:6–37 · Ezek 40:6–37')],
    [n.chambers, t('Rooms facing the pavement', hant('铺石地上的屋子'), 'Комнат на каменном помосте'), refFor('结 40:17 · Ezek 40:17')],
    [n.tables, t('Tables at the inner north gate', hant('内院北门的桌子'), 'Столов у внутренних северных ворот'), refFor('结 40:39–41 · Ezek 40:39–41')],
[n.kitchens, t('Kitchens, one in each corner', hant('厨房，四角各一座'), 'Поварен, по одной в каждом углу'), refFor('结 46:21–24 · Ezek 46:21–24')],
  ];
  tallyEl.innerHTML = rows.map(([v, name, source]) => `<div><b>${v}</b><span>${name}</span><i>${source}</i></div>`).join('');
}
/** What stands where at each stop: the man of 40:3 in one place at a time, the courts empty at 43:4-5, and the east gate open until it is shut (44:1-2). */
const MAN: Record<number, [number, number, number, number]> = {   // plan cubits x, y, z, and the way he faces in the world
  1: [258.4, LEVEL.outside, 19, 2.2], 8: [-129.5, H + 0.06, 1.8, 0.9], 14: [-38.5, LEVEL.inner, -13.6, 0.5], 16: [505, waterY(505) - 0.8, riverZ(505) + 2.4, 1.3],
};
let setting = -1;
function dress(index: number): void {
  if (index === setting) return; setting = index;
  ezekiel.life.man.stand(MAN[index] ?? null); { const alone = index === 11 || index === 12, strollers = scene.getObjectByName('Verse walkers (illustrative)'); ezekiel.life.quiet(alone); if (strollers) strollers.visible = !alone; } ezekiel.setShut(index >= 13); stage.markShadowsDirty();
}
function populateStops(): void {
  stopSelect.innerHTML = EZEKIEL_TOUR.map((s, i) => `<option value="${i}">${i + 1} / ${EZEKIEL_TOUR.length} · ${t(s.en, hant(s.zh), s.ru)}</option>`).join('');
  stopSelect.value = String(Math.max(0, tour?.currentIndex ?? 0));
}
function updateHud(): void {
  const [x, , z] = cubits(walker.position);
  youEl?.setAttribute('cx', THREE.MathUtils.clamp(x, -290, 430).toFixed(1)); youEl?.setAttribute('cy', THREE.MathUtils.clamp(-z, -290, 290).toFixed(1));
  if (tour?.running || tour?.paused) {
    const s = EZEKIEL_TOUR[Math.max(0, tour.currentIndex)]!;
    whereEl.textContent = t(s.en, hant(s.zh), s.ru); verseEl.textContent = refFor(s.ref); stopSelect.value = String(Math.max(0, tour.currentIndex));
    if (fillEl) fillEl.style.width = `${(((tour.currentIndex + 1) / EZEKIEL_TOUR.length) * 100).toFixed(1)}%`;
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
  const p = walker.position, [x, y, z] = cubits(p), foot = ezekiel.standY(p.x, p.z) / C;
  if (Math.hypot(x, z) < 900 && y - foot < 7 && y >= foot && Math.abs(x) < 800) walker.moveTo(p.x, p.z, walker.yaw.rotation.y, p.y); else spawn();
}
function endTour(): void {
  ui.dismissEnd(); guide.cancel(); tour?.stop(); stage.setZone(null); toggleEl.hidden = true; barEl.hidden = true; veilFadeEl.style.opacity = '0'; setDown(); updateHud();
}
function exitWalk(): void { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
function inspectStop(index: number): void {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(EZEKIEL_TOUR.length - 1, index));
  setGate(false); hudEl.hidden = false; barEl.hidden = false; toggleEl.hidden = false; tour.pause(); veilFadeEl.style.opacity = '0';
  walker.setPose(tour.goTo(i)); dress(i); showToggle('play'); updateHud();
}
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (player.running) showToggle('pause'); dress(i); updateHud(); ui.stop(stop, i); stage.setZone(stop.zone ?? null); };
  ui.connect(part, { id: 'ezekiel', tour, count: EZEKIEL_TOUR.length, inspectStop, endTour, startTour, keepCaption: false });
  part.installTakeover({ walker, tour, stops: EZEKIEL_TOUR, canStand: () => { const p = walker.position, [, y] = cubits(p); return y - ezekiel.standY(p.x, p.z) / C < 7; }, endTour });
  installCapture({ tour, stops: EZEKIEL_TOUR, camera, walker, inspectStop });
});
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

el('enter').addEventListener('click', () => {
  dress(-2); setGate(false); hudEl.hidden = false; spawn();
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
    setGate(false); hudEl.hidden = false; walker.moveTo(x * C, z * C, yaw, ezekiel.standY(x * C, z * C) + 2.2); updateHud();
  });
});

const assumptions = el('assumptions') as HTMLDialogElement, measures = el('measures-panel') as HTMLDialogElement;
el('model-info').addEventListener('click', () => assumptions.showModal());
el('close-assumptions').addEventListener('click', () => assumptions.close());
installWalkMeasures({ walk: 'ezekiel', cubit: 'long', dialog: measures, openers: [el('measures'), el('gate-measures')], beforeOpen: () => { if (tour?.running) { tour.pause(); showToggle('play'); } } });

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
  ezekiel.group.traverse((o) => { const m = (o as THREE.Mesh).material; for (const k of Array.isArray(m) ? m : m ? [m] : []) if (k instanceof THREE.MeshStandardMaterial && k.name.startsWith('Interior')) stage.probeMaterials.add(k); });
  let rooms: (() => void) | null = null;
  if (PHONE) { rooms = await lighten(scene, camera, stage.statics, ezekielOnPhone(C)); freeCopies(scene); }
  const box = (x0: number, x1: number, h: number) => new THREE.Box3(new THREE.Vector3(x0 * C, H * C, -10 * C), new THREE.Vector3(x1 * C, (H + h) * C, 10 * C));
  await stage.addProbes([{ name: 'outer sanctuary', zone: 'holy', position: new THREE.Vector3(-90 * C, (H + 8) * C, 0), box: box(-113, -73, 30), neutral: 0.9 }]);
  if (rooms) stage.onFrame(rooms);
  await stage.precompile();
  if (PHONE) freePictures(scene, renderer);
  document.body.dataset.reflections = 'ready';
});
stage.waitFor(sceneReady);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void sceneReady.then(() => { loadingStep(); handover = 'ready'; });

/** Under the loading screen: the first two places of the tour are drawn once with the man standing there, so nothing of theirs is sent to the graphics chip on arrival. */
function warmFirstStops(): void {
  const at = camera.position.clone(), turn = camera.quaternion.clone(), far = new THREE.Vector3(), here = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), local = new THREE.Matrix4(), parent = camera.parent!;
  parent.updateWorldMatrix(true, false);
  ezekiel.life.man.stand(MAN[1]!);
  for (const i of [0, 1]) {
    const s = EZEKIEL_TOUR[i]!; here.set(s.x * C, s.y! * C, s.z * C); far.set(s.at!.x * C, (s.atY ?? s.y!) * C, s.at!.z * C);
    local.lookAt(here, far, up).setPosition(here).premultiply(parent.matrixWorld.clone().invert()); local.decompose(camera.position, camera.quaternion, far.set(1, 1, 1));
    ezekiel.life.update(0, camera); stage.markShadowsDirty(); stage.render(0); stage.render(0.016);
  }
  ezekiel.life.man.stand(null); camera.position.copy(at); camera.quaternion.copy(turn); stage.markShadowsDirty();
}

let elapsed = 0;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  if (handover === 'waiting') return;
  if (handover === 'done' && (document.hidden || measures.open)) return;
  elapsed += dt;
  { const now = stage.shot ? stage.time : elapsed; ezekiel.life.update(now, camera); land.flow.value = now % 3600; }
  if (tour?.running || tour?.settling) { const pose = tour.update(dt); if (pose) walker.setPose(pose); veilFadeEl.style.opacity = tour.fade.toFixed(3); } else if (!tour?.paused) walker.update(dt);
  updateHud();
  // From far off, a nearer near plane leaves too little depth to keep thin courses apart from the stone behind them.
  const eye = walker.position, near = eye.y - ezekiel.standY(eye.x, eye.z) > 5 ? 0.6 : 0.04;
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  if (handover === 'ready' && !stage.shot) warmFirstStops();
  stage.render(dt);
  if (handover === 'ready') { handover = 'done'; pageReady(); stage.pictureDrawn(); }
});

(globalThis as unknown as Record<string, unknown>).__ezekiel = {
  stage, scene, camera, renderer, walker, counts: ezekiel.counts, colliders: ezekiel.colliders, platforms: ezekiel.platforms,
  floorY: ezekiel.floorY, standY: ezekiel.standY, CUBIT: C, get tour() { return tour; }, startTour, endTour, TOUR: EZEKIEL_TOUR, inspectStop, updateHud,
  get materialsReady() { return sceneIsReady; },
  get ready() { return handover === 'done' ? true : sceneReady; },
  snapshot: () => { stage.render(0); return canvas.toDataURL('image/png'); },
};
