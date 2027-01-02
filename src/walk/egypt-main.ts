// Three times share one land: the years of plenty, the years of famine, and Goshen in the years after (Gen 41 and 47).
import './style.css';
import './sinai.css';   // the note under the verse
import './egypt.css';
import { Vector3 } from 'three';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { bindInputUi } from './hud-input.ts';
import { EGYPT_LOOK } from './egypt-look.ts';
import { folk } from './egypt-people.ts';
import { muds } from './egypt-kit.ts';
import { buildHouses, buildStores } from './egypt-stores.ts';
import { buildGoshen } from './egypt-goshen.ts';
import { buildLand, DRY } from './egypt-land.ts';
import { PALMS, TREES } from './egypt-groves.ts';
import { beasts } from './egypt-beasts.ts';
import { addFire, addSmoke } from './render/atmosphere.ts';
import { canalZ, COURT, ground, HEARTH, LEVEL, ORDER, riverE, solid, STATE_OF_STOP, walkFloor, type WalkState } from './egypt-plan.ts';
import { shipStuffs, v } from './voyage-kit.ts';
import { EGYPT_TOUR } from './egypt-tour.ts';
import { EGYPT_PHONE, EGYPT_SUBJECTS, EGYPT_WIDE } from './egypt-views.ts';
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

ruStatic(() => import('./ru-static/egypt.ts'));
bringFraming('egypt', EGYPT_SUBJECTS, EGYPT_PHONE, EGYPT_WIDE);

loadingSteps(5);
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'egypt', variant: null });
await yieldToUI(); // the set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
loadingStep();

const still = stage.shot || matchMedia('(prefers-reduced-motion: reduce)').matches;
const stuffs = shipStuffs(PHONE);
const skins = muds(), stores = buildStores(stuffs, skins, PHONE);
scene.add(stores.buildings, stores.comes, stores.goes); for (const g of [stores.buildings, stores.comes, stores.goes]) stage.addStatic(g, { wear: false });
await yieldToUI(); loadingStep();
const earth = buildLand(PHONE);
scene.add(earth.land); stage.addStatic(earth.land, { wear: false });
await yieldToUI(); loadingStep();
const goshen = buildGoshen(stuffs, PHONE), homes = buildHouses(stuffs, skins, ground, PHONE);
scene.add(goshen.camp, homes.houses); for (const g of [goshen.camp, homes.houses]) stage.addStatic(g, { wear: false });
const hearthAt = new Vector3(HEARTH.x, ground(HEARTH.x, HEARTH.z) + .06, HEARTH.z), before = new Set(scene.children), fire = addFire(stage, { position: hearthAt, size: .42, light: false, onLogs: true }), sparks = scene.children.filter((o) => !before.has(o));
const rise = (list: [number, number, number][], height: number, opacity: number) => addSmoke(stage, { sources: list.map(v), height, puffs: PHONE ? 8 : 14, width: .6, opacity, shear: [.35,.5], color: 0xcfc8bd });
const ovens = rise([[21.6,.8,-25.2],[43,.8,-24.6],[54,.8,-37.4]], 3.6, .12), hearths = rise([[HEARTH.x, hearthAt.y + .3, HEARTH.z]], 3, .12);
const colliders = [...stores.solids, ...goshen.solids];
// each trunk stops a walker
for (const [x, z] of [...PALMS(PHONE), ...TREES]) colliders.push(solid(x, ground(x, z) - .3, z, .55, 3, .55));
await yieldToUI(); loadingStep();

let people: Awaited<ReturnType<typeof folk>> | undefined, green: typeof import('./egypt-plants.ts') | undefined, grown: ReturnType<typeof import('./egypt-plants.ts').plants> | undefined, herd: Awaited<ReturnType<typeof beasts>> | undefined;
let walkState: WalkState = 'plenty';
const stateBtn = document.getElementById('state-toggle')!;
const YEARS: readonly WalkState[] = ['plenty', 'famine', 'after'];
function setWalkState(st: WalkState) {
  walkState = st; const lean = st === 'famine', after = st === 'after';
  stage.setVariant(st === 'plenty' ? null : st); people?.set(st); herd?.set(st); DRY.value = lean ? 1 : 0; earth.set(LEVEL[st]);
  stores.comes.visible = !lean; stores.goes.visible = lean; homes.houses.visible = after; fire.visible = after; for (const o of sparks) o.visible = after; hearths.visible = after; ovens.visible = !after;
  // the houses of the later years stop a walker only when they stand
  for (const b of homes.solids) { const i = colliders.indexOf(b); if (after && i < 0) colliders.push(b); else if (!after && i >= 0) colliders.splice(i, 1); }
  if (grown) { grown.corn.visible = grown.cut.visible = !lean; grown.pasture.visible = !lean; }
  // the button names the next time; the three words lie in one cell, the others unseen, so it keeps its breadth and nothing beside it moves
  const next = YEARS[(YEARS.indexOf(st) + 1) % 3]!, names: [WalkState, string][] = [['plenty', t('Plenty', '丰年', 'Жатва')], ['famine', t('Famine', '荒年', 'Голод')], ['after', t('After', '以后', 'После')]]; stateBtn.style.display = 'inline-grid'; stateBtn.style.placeItems = 'center';
  stateBtn.replaceChildren(...names.map(([id, name]) => { const s = document.createElement('span'); s.textContent = name; s.style.gridArea = '1 / 1'; if (id !== next) s.style.visibility = 'hidden'; return s; }));
}

const walker = new Walker(camera, canvas, colliders, { floorY: walkFloor });
scene.add(walker.yaw); bindInputUi(walker);
const spawn = () => walker.moveTo(4.5, 3.6, -1.5, 0);
setWalkState('plenty'); spawn();
stage.setZones([
  { name: 'open', ev: 0 },
]);
const ui = installTourUi({ stage, title: { en: 'Joseph’s Egypt', zh: '约瑟时代的埃及', ru: 'Египет при Иосифе' }, sound: { bed: '/walks/sound/ark-dawn.m4a' } });
const gateEl = document.getElementById('gate')!, hudEl = document.getElementById('hud')!, whereEl = document.getElementById('where')!, verseEl = document.getElementById('verse')!, noteEl = document.getElementById('said')!;
const tourBarEl = document.getElementById('tour-bar')!, tourFillEl = tourBarEl.querySelector('i') as HTMLElement, tourToggleEl = document.getElementById('tour-toggle')!;
const stopSelectEl = document.getElementById('tour-stop') as HTMLSelectElement, veilFadeEl = document.getElementById('view-transition')!, youEl = document.getElementById('p-you');
const showToggle = (next: 'pause' | 'play') => {
  tourToggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  tourToggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (visible: boolean) => { gateEl.classList.toggle('hidden', !visible); };

function nearby(x: number, z: number) {
  const index = x > 130 ? walkState === 'after' ? 6 : 5 : x > COURT.x0 && x < COURT.x1 && z > COURT.z0 && z < COURT.z1 ? walkState === 'famine' ? 4 : 3 : x - riverE(z) < 12 ? 1 : x < 6 && z < canalZ(x) ? 2 : 0;
  return EGYPT_TOUR[index]!;
}
const TALLY: [string, string, string, string, string][] = [
  ['7', 'years of plenty', '个丰年', '创 41:53 · Genesis 41:53', 'лет изобилия'],
  ['7', 'years of famine', '个荒年', '创 41:54 · Genesis 41:54', 'лет голода'],
  ['1/5', 'of the harvest for Pharaoh', '的收成归法老', '创 47:24 · Genesis 47:24', 'урожая фараону'],
];
function renderTally() { document.getElementById('tally')!.innerHTML = TALLY.map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`).join(''); }
let tour: Tour | undefined, last = '';
const guide = prepareGuide({ stage, walk: 'egypt', stops: EGYPT_TOUR, cubit: () => 1, colliders: () => colliders });
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (tour!.running) showToggle('pause'); last = ''; ui.stop(stop, i); stage.setZone(stop.zone ?? null); updateHud(); };
  ui.connect(part, { id: 'egypt', tour, count: EGYPT_TOUR.length, inspectStop, endTour, startTour });
  part.installTakeover({ walker, tour, stops: EGYPT_TOUR, holding: () => !!(tour?.running || tour?.paused), canStand: () => canStand(), endTour });
  installCapture({ tour, stops: EGYPT_TOUR, camera, scene, walker, inspectStop, setZone: (z) => stage.setZone(z) });
});

const canStand = () => {
  const { x, z, y } = walker.position, base = walkFloor(x,z);
  return Math.abs(y-base-1.65)<1.55 && !colliders.some(b =>
    b.min.y<base+1.78 && b.max.y>base+.1 && x>b.min.x-.32 && x<b.max.x+.32 && z>b.min.z-.32 && z<b.max.z+.32);
};
function updateHud() {
  const { x, z } = walker.position;
  youEl?.setAttribute('visibility', x < -64 || x > 256 || z < -80 || z > 84 ? 'hidden' : 'visible');
  youEl?.setAttribute('cx', x.toFixed(1)); youEl?.setAttribute('cy', z.toFixed(1));
  const held = tour && !tourBarEl.hidden ? EGYPT_TOUR[Math.min(EGYPT_TOUR.length - 1, Math.max(0, tour.currentIndex))]! : null, at = held ?? nearby(x,z), key = `${held ? 's' : 'z'}${at.en}${walkState}`;
  if (key === last) return; last = key; document.getElementById('plan')!.dataset.day = walkState;
  whereEl.textContent = t(at.en, at.zh, at.ru); verseEl.textContent = refFor(at.ref);
  noteEl.textContent = held ? t(held.note.en, held.note.zh, held.note.ru) : '';
  if (held) { const current = EGYPT_TOUR.indexOf(held); stopSelectEl.value = String(current); tourFillEl.style.width = `${(current + 1) / EGYPT_TOUR.length * 100}%`; }
}
const openTour = () => { setGate(false); hudEl.hidden = false; tourBarEl.hidden = false; tourToggleEl.hidden = false; };
function startTour() {
  if (!tour) return guide.run(startTour);
  openTour(); showToggle('pause'); setWalkState('plenty'); ui.start(); tour.start(walker.pose); updateHud();
}
function endTour() {
  ui.dismissEnd(); guide.cancel(); const stands = canStand(), { x, y, z } = walker.position, yaw = walker.yaw.rotation.y; tour?.stop(); stage.setZone(null); last = '';
  tourToggleEl.hidden = true; tourBarEl.hidden = true; veilFadeEl.style.opacity = '0';
  if (stands) walker.moveTo(x, z, yaw, y - 1.0); else spawn();
  updateHud();
}
function inspectStop(index: number) {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(EGYPT_TOUR.length - 1, index)); openTour(); tour.pause(); veilFadeEl.style.opacity = '0';
  if (STATE_OF_STOP(i) !== walkState) setWalkState(STATE_OF_STOP(i)); walker.setPose(tour.goTo(i)); showToggle('play'); last = ''; updateHud();
}
function exitWalk() { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false); hudEl.hidden = false; setWalkState('plenty'); spawn(); last = ''; updateHud();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } else if (tour?.paused) { tour.resume(); showToggle('pause'); } else startTour(); });
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));
stateBtn.addEventListener('click', () => {
  const next = YEARS[(YEARS.indexOf(walkState) + 1) % 3]!;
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
  stopSelectEl.replaceChildren(...EGYPT_TOUR.map((s, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = `${i + 1} / ${EGYPT_TOUR.length} · ${t(s.en, s.zh, s.ru)}`; return o; }));
  stopSelectEl.value = String(Math.max(0, tour?.currentIndex ?? 0)); setWalkState(walkState); updateHud();
};
applyLocale(); onLocale(applyLocale); onRussianReady(applyLocale);

function animate(time: number) { earth.time.value = time; if (green) green.WIND.value = time; people?.update(time, camera); }
let sceneReady = false;
const readyPromise = (async () => {
  const [leaves] = await Promise.all([import('./egypt-plants.ts'), materialsReady(), libraryReady()]);
  green = leaves; grown = leaves.plants(PHONE); scene.add(grown.all); stage.addStatic(grown.all, { wear: false });
  [herd, people] = await Promise.all([beasts(stage, stuffs, PHONE), folk(stage, PHONE, still, stuffs)]); setWalkState(walkState);
  scene.add(people.group); stage.addDynamic(people.group);
  if (!PHONE) await addLevels(people.group);
  else { await lighten(scene,camera,stage.statics,{ still: m => /^(Trees|The storehouses|Grain that|A house|Tents|Guy|Tent poles|What a|Papyrus|Reeds|Stubble|Grass|Wheat|Sheaves|Date palms)/.test(m.name) }); freeCopies(scene); }
  animate(0); stage.markShadowsDirty();
  await stage.precompile(); if (PHONE) freePictures(scene,renderer);
  sceneReady=true;
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });
function warmOther() { stage.prewarmVariant('famine'); stage.prewarmVariant('after'); }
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
    else if (tour.fade > .94) walker.setPose(tour.poseOf(EGYPT_TOUR[tour.currentIndex]!));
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
    scene, camera, renderer, stage, walker, get people() { return people; }, land: earth.land, colliders, floorY: walkFloor, look: EGYPT_LOOK, CUBIT: 1,
    get tour() { return tour; }, get materialsReady() { return sceneReady; }, ready: readyPromise, updateHud, startTour, endTour, TOUR: EGYPT_TOUR, inspectStop, spawn,
    get walkState() { return walkState; }, setWalkState, snapshot() { stage.render(0); return canvas.toDataURL('image/png'); },
};
Object.assign(globalThis, { __egypt: handle, __walk: handle });
