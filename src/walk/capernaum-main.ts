// The village is one continuous place. The last cut takes the eye out over the lake.
import './style.css';
import './sinai.css';   // the note under the verse
import './capernaum.css';
import { DoubleSide } from 'three';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { bindInputUi } from './hud-input.ts';
import { CAPERNAUM_LOOK } from './capernaum-look.ts';
import { villagers } from './capernaum-people.ts';
import { buildVillage } from './capernaum-village.ts';
import { harbour } from './capernaum-boats.ts';
import { buildLand, WIND } from './capernaum-land.ts';
import { buildLake } from './capernaum-lake.ts';
import { addAnimals } from './render/life.ts';
import { addSmoke } from './render/atmosphere.ts';
import { ASS, SEA, walkFloor } from './capernaum-plan.ts';
import { Bag, hang, put, round, sack, shipStuffs, v } from './voyage-kit.ts';
import { CAPERNAUM_TOUR } from './capernaum-tour.ts';
import { CAPERNAUM_PHONE, CAPERNAUM_SUBJECTS, CAPERNAUM_WIDE } from './capernaum-views.ts';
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

ruStatic(() => import('./ru-static/capernaum.ts'));
bringFraming('capernaum', CAPERNAUM_SUBJECTS, CAPERNAUM_PHONE, CAPERNAUM_WIDE);

loadingSteps(5);
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'capernaum', variant: null });
await yieldToUI(); // the set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
loadingStep();

const still = stage.shot || matchMedia('(prefers-reduced-motion: reduce)').matches;
const stuffs = shipStuffs(PHONE);
stuffs.plank.side = DoubleSide; // a plank is visible from the thwart as well as the water
const village = buildVillage(stuffs, PHONE);
scene.add(village.buildings); stage.addStatic(village.buildings, { wear: false });
await yieldToUI(); loadingStep();
const { land, solids } = buildLand(stuffs, PHONE), sea = buildLake(PHONE);
scene.add(land, sea.water); stage.addStatic(land, { wear: false });
await yieldToUI(); loadingStep();
const port = harbour(stuffs, PHONE);
scene.add(port.pier, ...port.boats, ...port.far); stage.addStatic(port.pier, { wear: false });
for (const boat of [...port.boats, ...port.far]) stage.addDynamic(boat);
addSmoke(stage, { sources: [[-4.55,.7,-2.35],[18.9,.7,-6.4],[-26,.7,-6.4],[3.2,3.6,-17.6],[-29.5,3.3,-20]].map(p=>v(p as [number,number,number])), height: 3.8, puffs: PHONE ? 10 : 18, width: .7, opacity: .12, shear: [.55,-.25] });
const colliders = [...village.solids, ...solids, ...port.solids];
await yieldToUI(); loadingStep();

let people: Awaited<ReturnType<typeof villagers>> | undefined;
type WalkState = 'morning' | 'evening';
const STATE_OF_STOP = (i: number) => i === 7 ? 'evening' : 'morning';
let walkState: WalkState = 'morning';
const stateBtn = document.getElementById('state-toggle')!;
function setWalkState(st: WalkState) {
  walkState = st;
  const evening = st === 'evening';
  stage.setVariant(evening ? st : null); sea.set(evening); people?.set(evening); for (const b of port.far) b.visible = b.userData.late === evening;
  stateBtn.setAttribute('aria-pressed', String(evening));
  // both words lie in one cell, the other one unseen, so the button keeps its breadth and nothing beside it moves
  const names = [t('Evening', '傍晚', 'Вечер'), t('Morning', '清晨', 'Утро')]; stateBtn.style.display = 'inline-grid'; stateBtn.style.placeItems = 'center';
  stateBtn.replaceChildren(...names.map((name, i) => { const s = document.createElement('span'); s.textContent = name; s.style.gridArea = '1 / 1'; if (Boolean(i) !== evening) s.style.visibility = 'hidden'; return s; }));
}

const walker = new Walker(camera, canvas, colliders, { floorY: walkFloor });
scene.add(walker.yaw); bindInputUi(walker);
const spawn = () => walker.moveTo(-1.25, 4.8, 0, .25);
setWalkState('morning'); spawn();
stage.setZones([
  { name: 'hall', ev: .86, env: .68, test: p => p.x>9 && p.x<21 && p.z< -6 && p.z> -18 && p.y<4.65 },
  { name: 'open', ev: 0 },
]);
const ui = installTourUi({ stage, title: { en: 'Capernaum by the lake', zh: '湖边的迦百农', ru: 'Капернаум у озера' }, sound: { bed: '/walks/sound/ark-dawn.m4a' } });
const gateEl = document.getElementById('gate')!, hudEl = document.getElementById('hud')!, whereEl = document.getElementById('where')!, verseEl = document.getElementById('verse')!, noteEl = document.getElementById('said')!;
const tourBarEl = document.getElementById('tour-bar')!, tourFillEl = tourBarEl.querySelector('i') as HTMLElement, tourToggleEl = document.getElementById('tour-toggle')!;
const stopSelectEl = document.getElementById('tour-stop') as HTMLSelectElement, veilFadeEl = document.getElementById('view-transition')!, youEl = document.getElementById('p-you');
const showToggle = (next: 'pause' | 'play') => {
  tourToggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  tourToggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (visible: boolean) => { gateEl.classList.toggle('hidden', !visible); };

function nearby(x: number,z: number) {
  const index = z>8 ? x< -3 ? 2 : 1 : x>=9 && z< -5 ? 5 :
    x< -7 && z> -5 && z<3 ? 6 : x>3.9 && x<9 && z>1 ? 3 :
    Math.abs(x)<5 && z> -11 && z<3 ? 4 : 0;
  return CAPERNAUM_TOUR[index]!;
}
const TALLY: [string, string, string, string, string][] = [
  ['2', 'boats by the lake', '只船在湖边', '路 5:2 · Luke 5:2', 'лодки на озере'],
  ['4', 'people carrying a man', '个人抬着瘫子', '可 2:3 · Mark 2:3', 'человека несли расслабленного'],
  ['1', 'synagogue built for the people', '座会堂为百姓而建', '路 7:5 · Luke 7:5', 'синагога построена для народа'],
];
function renderTally() { document.getElementById('tally')!.innerHTML = TALLY.map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`).join(''); }
let tour: Tour | undefined, last = '';
const guide = prepareGuide({ stage, walk: 'capernaum', stops: CAPERNAUM_TOUR, cubit: () => 1, colliders: () => colliders });
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (tour!.running) showToggle('pause'); last = ''; ui.stop(stop, i); stage.setZone(stop.zone ?? null); updateHud(); };
  ui.connect(part, { id: 'capernaum', tour, count: CAPERNAUM_TOUR.length, inspectStop, endTour, startTour });
  part.installTakeover({ walker, tour, stops: CAPERNAUM_TOUR, holding: () => !!(tour?.running || tour?.paused), canStand: () => canStand(), endTour });
  installCapture({ tour, stops: CAPERNAUM_TOUR, camera, scene, walker, inspectStop, setZone: (z) => stage.setZone(z) });
});

const canStand = () => {
  const { x, z, y } = walker.position, base = walkFloor(x,z);
  return Math.abs(y-base-1.65)<1.55 && !colliders.some(b =>
    b.min.y<base+1.78 && b.max.y>base+.1 && x>b.min.x-.32 && x<b.max.x+.32 && z>b.min.z-.32 && z<b.max.z+.32);
};
function updateHud() {
  const { x, z } = walker.position;
  youEl?.setAttribute('visibility', Math.abs(x)>33 || z< -28 || z>23 ? 'hidden' : 'visible');
  youEl?.setAttribute('cx', x.toFixed(1)); youEl?.setAttribute('cy', z.toFixed(1));
  const held = tour && !tourBarEl.hidden ? CAPERNAUM_TOUR[Math.min(7, Math.max(0, tour.currentIndex))]! : null, at = held ?? nearby(x,z), key = `${held ? 's' : 'z'}${at.en}${walkState}`;
  if (key === last) return; last = key; document.getElementById('plan')!.dataset.day = walkState;
  whereEl.textContent = t(at.en, at.zh, at.ru); verseEl.textContent = refFor(at.ref);
  noteEl.textContent = held ? t(held.note.en, held.note.zh, held.note.ru) : '';
  if (held) { const current = CAPERNAUM_TOUR.indexOf(held); stopSelectEl.value = String(current); tourFillEl.style.width = `${(current + 1) / CAPERNAUM_TOUR.length * 100}%`; }
}
const openTour = () => { setGate(false); hudEl.hidden = false; tourBarEl.hidden = false; tourToggleEl.hidden = false; };
function startTour() {
  if (!tour) return guide.run(startTour);
  openTour(); showToggle('pause'); setWalkState('morning'); ui.start(); tour.start(walker.pose); updateHud();
}
function endTour() {
  ui.dismissEnd(); guide.cancel(); const stands = canStand(), { x, y, z } = walker.position, yaw = walker.yaw.rotation.y; tour?.stop(); stage.setZone(null); last = '';
  tourToggleEl.hidden = true; tourBarEl.hidden = true; veilFadeEl.style.opacity = '0';
  if (stands) walker.moveTo(x, z, yaw, y - 1.0); else spawn();
  updateHud();
}
function inspectStop(index: number) {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(CAPERNAUM_TOUR.length - 1, index)); openTour(); tour.pause(); veilFadeEl.style.opacity = '0';
  if (STATE_OF_STOP(i) !== walkState) setWalkState(STATE_OF_STOP(i)); walker.setPose(tour.goTo(i)); showToggle('play'); last = ''; updateHud();
}
function exitWalk() { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false); hudEl.hidden = false; setWalkState('morning'); spawn(); last = ''; updateHud();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } else if (tour?.paused) { tour.resume(); showToggle('pause'); } else startTour(); });
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));
stateBtn.addEventListener('click', () => {
  const next = walkState === 'morning' ? 'evening' : 'morning';
  if (!tourBarEl.hidden) endTour();
  setWalkState(next); updateHud();
});
document.getElementById('model-info')!.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } (document.getElementById('assumptions') as HTMLDialogElement).showModal(); });
// the small plan: a press on a place sets the walker down there
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => { const [x, z, yaw, top] = (el.dataset.jump ?? '').split(',').map(Number); if (!tourBarEl.hidden) endTour(); setGate(false); hudEl.hidden = false; walker.moveTo(x!, z!, yaw!, top); last = ''; updateHud(); });
});
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.code === 'Escape') { if (!hudEl.hidden) exitWalk(); } else if (e.key.toLowerCase() === 't') { if (tour?.running) endTour(); else startTour(); }
});

installSiteMenu(); installUpdateChecker();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch')!);
const applyLocale = () => {
  applyStatic(); renderTally(); last = '';
  stopSelectEl.replaceChildren(...CAPERNAUM_TOUR.map((s, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = `${i + 1} / ${CAPERNAUM_TOUR.length} · ${t(s.en, s.zh, s.ru)}`; return o; }));
  stopSelectEl.value = String(Math.max(0, tour?.currentIndex ?? 0)); setWalkState(walkState); updateHud();
};
applyLocale(); onLocale(applyLocale); onRussianReady(applyLocale);

function animate(time: number) {
  sea.uniforms.uTime.value = WIND.value = time; sea.uniforms.uFogD.value = stage.fog.density * .55;
  const sun = stage.cascades.sun; sea.uniforms.uFog.value.copy(stage.sky.horizonCool); sea.uniforms.uFogWarm.value.copy(stage.sky.horizonWarm); sea.uniforms.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize();
  port.boats.forEach((boat,i)=>{
    boat.position.y = SEA + .033*Math.sin(1.42*time+i);
    boat.rotation.order = 'YXZ';
    boat.rotation.x = .019*Math.sin(1.85*time+i);
    boat.rotation.z = .012*Math.cos(1.12*time+i); boat.updateMatrixWorld(true); sea.uniforms.uBoat.value[i]!.copy(boat.matrixWorld).invert();
  });
  port.far.forEach((b,i)=>{ b.rotation.x=.03*Math.sin(1.1*time+i*2); });
  people?.update(time,camera);
}
let sceneReady = false;
const readyPromise = (async () => {
  const [plants] = await Promise.all([import('./capernaum-plants.ts'),materialsReady(),libraryReady()]);
  const green = plants.plants(PHONE); scene.add(green); stage.addStatic(green, { wear: false });
  const ass = await addAnimals(stage, { url: '/walks/assets/qt-donkey.glb', tint: '#8a7a68', tintAmount: .2, clips: ['Idle'], spots: [{ x: ASS.x, y: 0, z: ASS.z, yaw: ASS.yaw }], height: 1.3, name: 'An ass with a load (illustrative)' }), pack = new Bag();
  for (const s of [-1,1]) { pack.add('sack', put(sack(.72,s+5,PHONE),[.27*s,.76,0],[0,Math.PI/2,0],[1,1.5,1]),'#a98d62'); pack.add('rope',round(hang([.27*s,.98,-.2],[-.05*s,1.03,-.2],-.03,4),.012,5)); pack.add('rope',round(hang([.27*s,.98,.2],[-.05*s,1.03,.2],-.03,4),.012,5)); }
  const load = pack.join('The ass’s load',stuffs); load.position.set(ASS.x,0,ASS.z); load.rotation.y=ASS.yaw; ass.add(load);
  people = await villagers(stage,PHONE,still,port.boats[2]!,port.far); people.set((walkState as WalkState)==='evening');
  scene.add(people.group); stage.addDynamic(people.group);
  if (!PHONE) await addLevels(people.group);
  else { await lighten(scene,camera,stage.statics,{ still: m => /^(Date palms|Timber, clay|Reeds|Grass|Landing|Fishing|Cobbles|Basalt|Worked|Mud)/.test(m.name) }); freeCopies(scene); }
  animate(0); stage.markShadowsDirty();
  await stage.precompile(); if (PHONE) freePictures(scene,renderer);
  sceneReady=true;
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });
function warmOther() { stage.prewarmVariant('evening'); }
let changing = false;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  if (handover === 'waiting') return;                      // nothing is drawn behind the opaque loading screen
  if (handover === 'done' && document.hidden) return;
  if (tour?.running || tour?.settling) {
    // every stop is come to by a cut: the light changes in the dark of it
    const want = STATE_OF_STOP(Math.min(7,tour.currentIndex));
    if (want !== walkState && (tour.settling || tour.fade > 0.94 || tour.currentIndex === 0)) setWalkState(want);
    const pose = tour.update(dt);
    // The common player interpolates even in a cut. Hold the two real views
    // on either side of black instead of passing the eye through a house.
    if (pose && tour.fade === 0) walker.setPose(pose);
    else if (tour.fade > .94) walker.setPose(tour.poseOf(CAPERNAUM_TOUR[tour.currentIndex]!));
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
    scene, camera, renderer, stage, walker, get people(){return people;}, port, land, colliders, floorY: walkFloor, look: CAPERNAUM_LOOK, CUBIT: 1,
    get tour() { return tour; }, get materialsReady() { return sceneReady; }, ready: readyPromise, updateHud, startTour, endTour, TOUR: CAPERNAUM_TOUR, inspectStop, spawn,
    get walkState() { return walkState; }, setWalkState, snapshot() { stage.render(0); return canvas.toDataURL('image/png'); },
};
Object.assign(globalThis, { __capernaum: handle, __walk: handle });
