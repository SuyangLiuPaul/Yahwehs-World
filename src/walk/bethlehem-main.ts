// Two times share one place: harvest and evening in the days of Ruth and David, and the night of Luke 2 about a thousand years later.
import './style.css';
import './sinai.css';   // the note under the verse
import './bethlehem.css';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { bindInputUi } from './hud-input.ts';
import { BETHLEHEM_LOOK } from './bethlehem-look.ts';
import { villagers } from './bethlehem-people.ts';
import { stoneStuffs } from './bethlehem-stone.ts';
import { buildFloor, buildHearth, buildVillage } from './bethlehem-village.ts';
import { buildHouse, LAMPS } from './bethlehem-house.ts';
import { buildLand } from './bethlehem-land.ts';
import { beasts } from './bethlehem-beasts.ts';
import { addFire, addLamp, addMotes, addSmoke } from './render/atmosphere.ts';
import { FIRE, ground, HOUSE, ORDER, STATE_OF_STOP, walkFloor, WELL, type WalkState } from './bethlehem-plan.ts';
import { shipStuffs, v } from './voyage-kit.ts';
import { BETHLEHEM_TOUR } from './bethlehem-tour.ts';
import { BETHLEHEM_PHONE, BETHLEHEM_SUBJECTS, BETHLEHEM_WIDE } from './bethlehem-views.ts';
import { bringFraming } from './tour-framing.ts';
import { addLevels, freeCopies, freePictures, lighten } from './phone-lod.ts';
import { PHONE } from './quality.ts';
import { createStage } from './render/stage.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { materialsReady } from './materials.ts';
import { libraryReady } from './library/materials.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { installUpdateChecker } from '../updates.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/bethlehem.ts'));
bringFraming('bethlehem', BETHLEHEM_SUBJECTS, BETHLEHEM_PHONE, BETHLEHEM_WIDE);

loadingSteps(5);
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'bethlehem', variant: null });
await yieldToUI(); // the set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
loadingStep();

const still = stage.shot || matchMedia('(prefers-reduced-motion: reduce)').matches;
const stuffs = shipStuffs(PHONE);
const stone = stoneStuffs(PHONE), village = buildVillage(stuffs, stone, PHONE);
scene.add(village.buildings); stage.addStatic(village.buildings, { wear: false });
await yieldToUI(); loadingStep();
const { land, solids } = buildLand(stone, PHONE);
scene.add(land); stage.addStatic(land, { wear: false });
await yieldToUI(); loadingStep();
const home = buildHouse(stuffs, stone, PHONE), floor = buildFloor(stuffs, stone, PHONE), hearth = buildHearth(stuffs, PHONE);
scene.add(home.house, floor.floor, hearth); for (const g of [home.house, floor.floor, hearth]) stage.addStatic(g, { wear: false });
const before = new Set(scene.children);
const hearthAt = new Vector3(FIRE.x, ground(FIRE.x, FIRE.z) + .06, FIRE.z), fire = addFire(stage, { position: hearthAt, size: .62, light: false, onLogs: true });
// its light is a lamp of our own, so that by day it can go far under the ground; its sparks are hidden then
const sparks = scene.children.filter((o) => !before.has(o) && (o as { isPoints?: boolean }).isPoints), glow = addLamp(stage, { position: hearthAt.clone().add(new Vector3(0, .5, 0)), intensity: 9, distance: 24, flame: false });
const light = (on: boolean) => { for (const o of sparks) o.visible = on; glow.position.y = hearthAt.y + (on ? .5 : -900); };
const windows = lampsInTheVillage(), smoke = addSmoke(stage, { sources: [[-5.8,3.6,-8],[4.4,3.2,-17],[-20.2,3.4,9],[3.4,3.5,8]].map(p=>v(p as [number,number,number])), height: 3.8, puffs: PHONE ? 8 : 16, width: .7, opacity: .10, shear: [.55,.1] });
const chaff = addMotes(stage, { kind: 'chaff', centre: new Vector3(79.3,-6.5,35.3), size: new Vector3(8,2.6,4.6), count: PHONE ? 70 : 220 });
for (const [x,y,z] of LAMPS) addLamp(stage, { position: new Vector3(x,y,z), intensity: z > 12 ? 2.4 : z < 6 ? 3.4 : 4.2, distance: 9 });
const colliders = [...village.solids, ...solids, ...home.solids, ...floor.solids];
await yieldToUI(); loadingStep();

let people: Awaited<ReturnType<typeof villagers>> | undefined, green: typeof import('./bethlehem-fields.ts') | undefined, crops: import('three').Group | undefined, herd: Awaited<ReturnType<typeof beasts>> | undefined;
let walkState: WalkState = 'harvest';
const stateBtn = document.getElementById('state-toggle')!;
const LIGHTS: readonly WalkState[] = ['harvest', 'evening', 'night'];
function setWalkState(st: WalkState) {
  walkState = st; const night = st === 'night';
  stage.setVariant(st === 'harvest' ? null : st); people?.set(st); herd?.set(st);
  fire.visible = night; light(night); windows.visible = night; hearth.visible = night; smoke.visible = !night; chaff.visible = st === 'evening'; if (crops) crops.visible = !night;
  // the button names the next time; the three words lie in one cell, the others unseen, so it keeps its breadth and nothing beside it moves
  const next = LIGHTS[(LIGHTS.indexOf(st) + 1) % 3]!, names: [WalkState, string][] = [['harvest', t('Harvest', '收割', 'Жатва')], ['evening', t('Evening', '傍晚', 'Вечер')], ['night', t('Night', '夜间', 'Ночь')]]; stateBtn.style.display = 'inline-grid'; stateBtn.style.placeItems = 'center';
  stateBtn.replaceChildren(...names.map(([id, name]) => { const s = document.createElement('span'); s.textContent = name; s.style.gridArea = '1 / 1'; if (id !== next) s.style.visibility = 'hidden'; return s; }));
}

const walker = new Walker(camera, canvas, colliders, { floorY: walkFloor });
scene.add(walker.yaw); bindInputUi(walker);
const spawn = () => walker.moveTo(25.5, 1.2, 1.32, 0);
setWalkState('harvest'); spawn();
stage.setZones([
  { name: 'house', ev: .2, env: .22, test: p => p.x > HOUSE.x0 && p.x < HOUSE.x1 && p.z > HOUSE.z0 && p.z < HOUSE.z1 && p.y < HOUSE.top + .2 },
  { name: 'open', ev: 0 },
]);
const ui = installTourUi({ stage, title: { en: 'Bethlehem', zh: '伯利恒', ru: 'Вифлеем' }, sound: { bed: '/walks/sound/ark-dawn.m4a' } });
const gateEl = document.getElementById('gate')!, hudEl = document.getElementById('hud')!, whereEl = document.getElementById('where')!, verseEl = document.getElementById('verse')!, noteEl = document.getElementById('said')!;
const tourBarEl = document.getElementById('tour-bar')!, tourFillEl = tourBarEl.querySelector('i') as HTMLElement, tourToggleEl = document.getElementById('tour-toggle')!;
const stopSelectEl = document.getElementById('tour-stop') as HTMLSelectElement, veilFadeEl = document.getElementById('view-transition')!, youEl = document.getElementById('p-you');
const showToggle = (next: 'pause' | 'play') => {
  tourToggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  tourToggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (visible: boolean) => { gateEl.classList.toggle('hidden', !visible); };

function nearby(x: number, z: number) {
  const near = (i: number, a: number, b: number, r: number) => Math.hypot(x - a, z - b) < r ? i : -1, night = walkState === 'night';
  const found = [near(7, -10.4, 9, 6.4), near(4, WELL.x, WELL.z, 6.5), near(3, 18, -5, 9), near(2, 76, 36, 13), near(6, 110, 18, 17), near(5, 42, -47, 20), x > 70 && z < 2 ? 1 : -1].filter((i) => i >= 0 && (night || i < 6));
  return BETHLEHEM_TOUR[found[0] ?? 0]!;
}
const TALLY: [string, string, string, string, string][] = [
  ['10', 'elders sit at the gate', '位长老坐在城门', '得 4:2 · Ruth 4:2', 'старейшин у ворот'],
  ['1', 'well near the gate', '口井在城门旁', '撒下 23:15 · 2 Samuel 23:15', 'колодезь у ворот'],
  ['2', 'times, about a thousand years apart', '个时代，相隔约一千年', '得 1:22；路 2:8 · Ruth 1:22, Luke 2:8', 'времени, между ними около тысячи лет'],
];
function renderTally() { document.getElementById('tally')!.innerHTML = TALLY.map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`).join(''); }
let tour: Tour | undefined, last = '';
const guide = prepareGuide({ stage, walk: 'bethlehem', stops: BETHLEHEM_TOUR, cubit: () => 1, colliders: () => colliders });
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (tour!.running) showToggle('pause'); last = ''; ui.stop(stop, i); stage.setZone(stop.zone ?? null); updateHud(); };
  ui.connect(part, { id: 'bethlehem', tour, count: BETHLEHEM_TOUR.length, inspectStop, endTour, startTour });
  part.installTakeover({ walker, tour, stops: BETHLEHEM_TOUR, holding: () => !!(tour?.running || tour?.paused), canStand: () => canStand(), endTour });
  installCapture({ tour, stops: BETHLEHEM_TOUR, camera, scene, walker, inspectStop, setZone: (z) => stage.setZone(z) });
});

const canStand = () => {
  const { x, z, y } = walker.position, base = walkFloor(x,z);
  return Math.abs(y-base-1.65)<1.55 && !colliders.some(b =>
    b.min.y<base+1.78 && b.max.y>base+.1 && x>b.min.x-.32 && x<b.max.x+.32 && z>b.min.z-.32 && z<b.max.z+.32);
};
function updateHud() {
  const { x, z } = walker.position;
  youEl?.setAttribute('visibility', x < -34 || x > 124 || z < -60 || z > 50 ? 'hidden' : 'visible');
  youEl?.setAttribute('cx', x.toFixed(1)); youEl?.setAttribute('cy', z.toFixed(1));
  const held = tour && !tourBarEl.hidden ? BETHLEHEM_TOUR[Math.min(7, Math.max(0, tour.currentIndex))]! : null, at = held ?? nearby(x,z), key = `${held ? 's' : 'z'}${at.en}${walkState}`;
  if (key === last) return; last = key; document.getElementById('plan')!.dataset.day = walkState;
  whereEl.textContent = t(at.en, at.zh, at.ru); verseEl.textContent = refFor(at.ref);
  noteEl.textContent = held ? t(held.note.en, held.note.zh, held.note.ru) : '';
  if (held) { const current = BETHLEHEM_TOUR.indexOf(held); stopSelectEl.value = String(current); tourFillEl.style.width = `${(current + 1) / BETHLEHEM_TOUR.length * 100}%`; }
}
const openTour = () => { setGate(false); hudEl.hidden = false; tourBarEl.hidden = false; tourToggleEl.hidden = false; };
function startTour() {
  if (!tour) return guide.run(startTour);
  openTour(); showToggle('pause'); setWalkState('harvest'); ui.start(); tour.start(walker.pose); updateHud();
}
function endTour() {
  ui.dismissEnd(); guide.cancel(); const stands = canStand(), { x, y, z } = walker.position, yaw = walker.yaw.rotation.y; tour?.stop(); stage.setZone(null); last = '';
  tourToggleEl.hidden = true; tourBarEl.hidden = true; veilFadeEl.style.opacity = '0';
  if (stands) walker.moveTo(x, z, yaw, y - 1.0); else spawn();
  updateHud();
}
function inspectStop(index: number) {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(BETHLEHEM_TOUR.length - 1, index)); openTour(); tour.pause(); veilFadeEl.style.opacity = '0';
  if (STATE_OF_STOP(i) !== walkState) setWalkState(STATE_OF_STOP(i)); walker.setPose(tour.goTo(i)); showToggle('play'); last = ''; updateHud();
}
function exitWalk() { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false); hudEl.hidden = false; setWalkState('harvest'); spawn(); last = ''; updateHud();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } else if (tour?.paused) { tour.resume(); showToggle('pause'); } else startTour(); });
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));
stateBtn.addEventListener('click', () => {
  const next = LIGHTS[(LIGHTS.indexOf(walkState) + 1) % 3]!;
  if (!tourBarEl.hidden) endTour();
  setWalkState(next); updateHud();
});
document.getElementById('model-info')!.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } (document.getElementById('assumptions') as HTMLDialogElement).showModal(); });
// the small plan: a press on a place sets the walker down there
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => { const way = (el.dataset.jump ?? '').split(','), [x, z, yaw, top] = way.map(Number); if (!tourBarEl.hidden) endTour(); setGate(false); hudEl.hidden = false; if (way[4]) setWalkState(way[4] as WalkState); walker.moveTo(x!, z!, yaw!, top); last = ''; updateHud(); });
});
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.code === 'Escape') { if (!hudEl.hidden) exitWalk(); } else if (e.key.toLowerCase() === 't') { if (tour?.running) endTour(); else startTour(); }
});

installSiteMenu(); installUpdateChecker();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch')!);
const applyLocale = () => {
  applyStatic(); renderTally(); last = '';
  stopSelectEl.replaceChildren(...BETHLEHEM_TOUR.map((s, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = `${i + 1} / ${BETHLEHEM_TOUR.length} · ${t(s.en, s.zh, s.ru)}`; return o; }));
  stopSelectEl.value = String(Math.max(0, tour?.currentIndex ?? 0)); setWalkState(walkState); updateHud();
};
applyLocale(); onLocale(applyLocale); onRussianReady(applyLocale);

/** a few small windows with a lamp behind them, seen from the fields by night */
function lampsInTheVillage() {
  const spots = [[13.85,2.6,-12.2],[13.85,2.5,12.6],[23.95,1.75,-11.4],[7.08,1.85,8.3],[9.0,1.7,-16.2],[9.0,1.75,16.8],[1.4,5.0,5.6]] as const, g = new BufferGeometry(), pos: number[] = [];
  for (const [x,y,z] of spots) for (const [a,b] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]] as const) pos.push(x+.03, y+b*.44, z-a*.2);
  g.setAttribute('position', new Float32BufferAttribute(pos,3)); const m = new Mesh(g, new MeshBasicMaterial({ name: 'Lamplight in a window', color: new Color(1.5,.62,.2), side: DoubleSide })); m.name = 'Lamplit windows'; m.userData = { noCast: true, dynamic: true, bakeIgnore: true, noLightmap: true }; m.visible = false; scene.add(m); stage.addDynamic(m); return m;
}
function animate(time: number) { if (green) green.WIND.value = time; people?.update(time, camera); }
let sceneReady = false;
const readyPromise = (async () => {
  const [grown] = await Promise.all([import('./bethlehem-fields.ts'), materialsReady(), libraryReady()]);
  green = grown; const grow = grown.fields(PHONE); crops = grow.crops; scene.add(grow.all); stage.addStatic(grow.all, { wear: false });
  [herd, people] = await Promise.all([beasts(stage, PHONE), villagers(stage, PHONE, still)]); setWalkState(walkState);
  scene.add(people.group); stage.addDynamic(people.group);
  if (!PHONE) await addLevels(people.group);
  else { await lighten(scene,camera,stage.statics,{ still: m => /^(Trees|The village|The house|The threshing|Terrace|The folds|Limestone|Stones on|Stubble|Grass|Barley|Vines|Sheaves)/.test(m.name) }); freeCopies(scene); }
  animate(0); stage.markShadowsDirty();
  await stage.precompile(); if (PHONE) freePictures(scene,renderer);
  sceneReady=true;
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });
function warmOther() { stage.prewarmVariant('evening'); stage.prewarmVariant('night'); }
let changing = false;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  if (handover === 'waiting') return;                      // nothing is drawn behind the opaque loading screen
  if (handover === 'done' && document.hidden) return;
  if (tour?.running || tour?.settling) {
    // every stop is come to by a cut: the light changes in the dark of it
    const want = STATE_OF_STOP(Math.min(ORDER.length - 1, tour.currentIndex));
    if (want !== walkState && (tour.settling || tour.fade > 0.94 || tour.currentIndex === 0)) setWalkState(want);
    const pose = tour.update(dt);
    // The common player interpolates even in a cut. Hold the two real views
    // on either side of black instead of passing the eye through a house.
    if (pose && tour.fade === 0) walker.setPose(pose);
    else if (tour.fade > .94) walker.setPose(tour.poseOf(BETHLEHEM_TOUR[tour.currentIndex]!));
    veilFadeEl.style.opacity = tour.fade.toFixed(3); changing = true;
  } else { if (changing) { changing = false; veilFadeEl.style.opacity = '0'; } if (tourBarEl.hidden) walker.update(dt); }
  animate(still ? 0 : stage.time);
  updateHud();
  stage.render(dt);
  if (handover === 'ready') {
    handover = 'done'; pageReady(); stage.pictureDrawn();
    const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (idle) idle(() => void warmOther(), { timeout: 4000 }); else setTimeout(() => void warmOther(), 1200);
  }
});

const handle = {
    scene, camera, renderer, stage, walker, get people() { return people; }, land, colliders, floorY: walkFloor, look: BETHLEHEM_LOOK, CUBIT: 1,
    get tour() { return tour; }, get materialsReady() { return sceneReady; }, ready: readyPromise, updateHud, startTour, endTour, TOUR: BETHLEHEM_TOUR, inspectStop, spawn,
    get walkState() { return walkState; }, setWalkState, snapshot() { stage.render(0); return canvas.toDataURL('image/png'); },
};
Object.assign(globalThis, { __bethlehem: handle, __walk: handle });
