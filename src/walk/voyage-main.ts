// Paul's voyage, Acts 27 and 28:1: the page. The order of work is the other walks' own (crossing-main.ts); what is different is said here. The ship
// stands still in the world and the sea moves about her (voyage-sea.ts); where she is seen from outside, the eye keeps still in the sea instead.
import './style.css';
import './sinai.css';   // the note under the verse
import * as THREE from 'three';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { installCapture } from './capture.ts';
import { Walker } from './controls.ts';
import { bindInputUi } from './hud-input.ts';
import { VOYAGE_LOOK } from './voyage-look.ts';
import { buildLand } from './voyage-land.ts';
import { buildSea } from './voyage-sea.ts';
import { buildShip, flotsam } from './voyage-ship.ts';
import { addVoyagePeople, ALL, FIRE } from './voyage-people.ts';
import { CROWD_NOTE, VOYAGE_TOUR } from './voyage-tour.ts';
import { clearFor, VOYAGE_PHONE, VOYAGE_SUBJECTS, VOYAGE_WIDE } from './voyage-views.ts';
import { LIGHT, OUTSIDE, STATE_OF_STOP, STATES, type WalkState } from './voyage-states.ts';
import { boardFloors, boardWalls, deck, half, HATCH, HOLD, HOUSE, malta, rail, shoreX } from './voyage-plan.ts';
import { bringFraming } from './tour-framing.ts';
import { addLevels, freeCopies, freePictures, lighten } from './phone-lod.ts';
import { PHONE } from './quality.ts';
import { createStage } from './render/stage.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { addFire, addLamp, addSmoke } from './render/atmosphere.ts';
import { materialsReady } from './materials.ts';
import { libraryReady } from './library/materials.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { installUpdateChecker } from '../updates.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/voyage.ts'));
bringFraming('voyage', VOYAGE_SUBJECTS, VOYAGE_PHONE, VOYAGE_WIDE);

loadingSteps(5);
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'voyage', variant: null });
await yieldToUI(); // the set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
loadingStep();

const still = stage.shot || matchMedia('(prefers-reduced-motion: reduce)').matches;
const clearIn = (s: WalkState) => clearFor(VOYAGE_TOUR, PHONE, VOYAGE_TOUR.flatMap((_, i) => STATE_OF_STOP(i) === s && (!OUTSIDE.includes(i) || i === 10) ? [i] : []), s === 'beach' ? 16 : s === 'cables' ? 6.2 : 4.4);
const clear = Object.fromEntries(STATES.map((s) => [s, clearIn(s)])) as Record<WalkState, ReturnType<typeof clearIn>>;
const ship = buildShip(PHONE); scene.add(ship.root);
await yieldToUI(); loadingStep();
const sea = buildSea(stage, still), cargo = flotsam(PHONE, ship.stuffs, false), wreck = flotsam(PHONE, ship.stuffs, true);
for (const f of [...cargo, ...wreck]) sea.frame.add(f.o);
await yieldToUI(); loadingStep();
const land = buildLand(stage, clear.beach);
const people = addVoyagePeople(stage, { clear, still, blocks: land.blocks });
await yieldToUI(); loadingStep();

// ── lamps for the two dark hours, and the fire the islanders lit (28:2) ─────────────────────────────────────────────────────────────────────
const lanterns = [[HOUSE.x1 + 0.45, HOUSE.top + 1.25, -1.5], [4.9, deck(4.9) + 2.35, -0.3], [-20.4, rail(-20.4) + 1.2, 0.4]] as const, lampOn = new THREE.Group(); lampOn.name = 'Lamps (ours, to see by)';
const lights = lanterns.map(([x, y, z], i) => { const light = addLamp(stage, { position: new THREE.Vector3(x, y, z), intensity: i === 1 ? 7 : 5, distance: 13, flame: false }), body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.20, 8, 1, true), new THREE.MeshBasicMaterial({ name: 'Horn of a lantern', color: new THREE.Color(0.42, 0.185, 0.055), side: THREE.DoubleSide })), cap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.09, 8), new THREE.MeshStandardMaterial({ color: '#3a2c20', roughness: 0.6 })), rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, i === 2 ? 0.1 : 0.9, 4), cap.material); body.position.set(x, y, z); cap.position.set(x, y + 0.14, z); rope.position.set(x, y + (i === 2 ? 0.2 : 0.62), z); lampOn.add(body, cap, rope); if (i !== 1) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.4, 0.06), cap.material); arm.position.set(x + (i ? 0.12 : -0.35), y - 0.35, z); if (!i) { const out = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), cap.material); out.position.set(x - 0.05, y + 0.34, z); lampOn.add(out); } lampOn.add(arm); } return { light, home: light.position.clone() }; });
scene.add(lampOn);
const fireAt = new THREE.Vector3(FIRE.x, malta(FIRE.x, FIRE.z), FIRE.z), fire = addFire(stage, { position: fireAt, size: 1.1, light: false, name: 'The fire (28:2)' }), smoke = addSmoke(stage, { sources: [fireAt.clone().setY(fireAt.y + 0.9)], height: 3.4, puffs: 12, width: 0.7, opacity: 0.16, shear: [0.8, 0.3] }), glow = addLamp(stage, { position: fireAt.clone().setY(fireAt.y + 0.9), intensity: 14, distance: 12, flame: false }), GLOW = glow.position.clone();

// ── the days, in their order (voyage-states.ts) ─────────────────────────────────────────────────────────────────────────────────────────────
let walkState: WalkState = 'harbour';
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const colliders: THREE.Box3[] = [], platforms: THREE.Box3[] = [];
const shut = box(HATCH.x0, HATCH.x1, 2.5, 3.9, -HATCH.z, HATCH.z), stones = land.blocks.map((b) => box(b.x - b.r, b.x + b.r, b.y - 2, b.y + b.r, b.z - b.r, b.z + b.r)), pyre = box(FIRE.x - 0.7, FIRE.x + 0.7, 0, fireAt.y + 1.6, FIRE.z - 0.7, FIRE.z + 0.7);
const onShip = (x: number, z: number) => x > -23 && x < 22.5 && Math.abs(z) < half(x, deck(x)) + 0.1;
/** Under everything: the floor of the hold, or the sand of Malta. Elsewhere there is only sea, which nobody walks into further than his knees. */
const walkFloor = (x: number, z: number) => { if (onShip(x, z)) return HOLD.floor; if (walkState !== 'beach') return 60; const y = malta(x, z); return y < -1.05 || x > 150 || Math.abs(z) > 62 ? y + 60 : y; };
const stateBtn = document.getElementById('state-toggle')!;
const NAME: Record<WalkState, { en: string; zh: string; ru: string }> = { harbour: { en: 'Harbour', zh: '港口', ru: 'Гавань' }, storm: { en: 'Storm', zh: '狂风', ru: 'Буря' }, cables: { en: 'Next day', zh: '次日', ru: 'На другой день' }, night: { en: 'Night', zh: '夜间', ru: 'Ночь' }, dawn: { en: 'Before day', zh: '天渐亮', ru: 'Перед рассветом' }, beach: { en: 'Malta', zh: '马耳他', ru: 'Мелит' } };
const after = (s: WalkState) => STATES[(STATES.indexOf(s) + 1) % STATES.length]!;
function setWalkState(st: WalkState) {
  const changed = st !== walkState; walkState = st; const light = LIGHT[st], broken = st === 'beach', boat = st === 'cables' || st === 'night', dark = st === 'night' || st === 'dawn';
  ship.set(st); (boat ? ship.root : sea.frame).add(ship.boat); sea.set(st); land.set(st); people.setState(st);
  for (const f of cargo) f.o.visible = st === 'cables'; for (const f of wreck) f.o.visible = broken;
  lampOn.visible = dark; for (const l of lights) l.light.position.copy(l.home).setY(dark ? l.home.y : -9000); fire.visible = smoke.visible = broken; glow.position.copy(GLOW).setY(broken ? GLOW.y : -9000);
  platforms.splice(0, platforms.length, ...boardFloors(broken)); colliders.splice(0, colliders.length, ...boardWalls({ boat, broken, yard: st === 'storm' }), ...(broken ? [shut, ...stones, pyre] : []), ...people.solids()); 
  if (changed || stage.variant !== light) { stage.setVariant(light); stage.markShadowsDirty(); }
  const next = NAME[after(st)]; stateBtn.setAttribute('aria-pressed', String(st !== 'harbour')); stateBtn.textContent = t(next.en, next.zh, next.ru);   // the button says what a press will show
}
function veil(then: () => void) {
  const fade = document.getElementById('view-transition')!; fade.style.transition = 'opacity 0.6s ease'; fade.style.opacity = '1';
  setTimeout(() => { then(); fade.style.opacity = '0'; setTimeout(() => { fade.style.transition = ''; }, 650); }, 600);
}

const walker = new Walker(camera, canvas, colliders, { floorY: walkFloor, platforms });
scene.add(walker.yaw);
bindInputUi(walker);
/** on deck beside the hatch, facing the bow; at Malta on the sand, facing the ship */
const spawn = () => { if (walkState === 'beach') walker.moveTo(93, 0.5, 1.45, 40); else walker.moveTo(-8.0, -1.9, -Math.PI / 2, 5.6); };
setWalkState('harbour'); spawn();
stage.setZones([{ name: 'hold', ev: 1.35, env: 0.42, test: (p) => p.y < 2.75 && onShip(p.x, p.z) && p.x > HOLD.x0 && p.x < HOLD.x1 && walkState !== 'beach' }, { name: 'open', ev: 0 }]);
const jobs: Promise<unknown>[] = [people.ready];

const ui = installTourUi({ stage, title: { en: 'Paul’s voyage', zh: '保罗的航程', ru: 'Плавание Павла' }, sound: { bed: '/walks/sound/ark-rain.m4a' } });

const gateEl = document.getElementById('gate')!, hudEl = document.getElementById('hud')!, whereEl = document.getElementById('where')!, verseEl = document.getElementById('verse')!, noteEl = document.getElementById('said')!;
const tourBarEl = document.getElementById('tour-bar')!, tourFillEl = tourBarEl.querySelector('i') as HTMLElement, tourToggleEl = document.getElementById('tour-toggle')!;
const stopSelectEl = document.getElementById('tour-stop') as HTMLSelectElement, veilFadeEl = document.getElementById('view-transition')!, youEl = document.getElementById('p-you');
const showToggle = (next: 'pause' | 'play') => {
  tourToggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  tourToggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const setGate = (visible: boolean) => { gateEl.classList.toggle('hidden', !visible); };

interface Zone { zh: string; en: string; ru: string; ref: string; test: (x: number, z: number, y: number) => boolean }
const ZONES: Zone[] = [
  { en: 'The fire on the beach', zh: '岸上的火', ru: 'Огонь на берегу', ref: '徒 28:2 · Acts 28:2', test: (x, z) => walkState === 'beach' && Math.hypot(x - FIRE.x, z - FIRE.z) < 6 },
  { en: 'The beach of Malta', zh: '马耳他的海滩', ru: 'Берег Мелита', ref: '徒 28:1 · Acts 28:1', test: (x) => x > 40 },
  { en: 'The hold, with wheat', zh: '装麦子的船舱', ru: 'Трюм с пшеницей', ref: '徒 27:38 · Acts 27:38', test: (_x, _z, y) => y < 2.75 },
  { en: 'The stern, by the steering oars', zh: '船尾，舵的旁边', ru: 'Корма, у рулевых вёсел', ref: '徒 27:29、40 · Acts 27:29, 40', test: (x) => x < -11.6 },
  { en: 'The bow', zh: '船头', ru: 'Нос корабля', ref: '徒 27:30、41 · Acts 27:30, 41', test: (x) => x > 12.5 },
  { en: 'On deck', zh: '甲板上', ru: 'На палубе', ref: '徒 27:37 · Acts 27:37', test: () => true },
];

const TALLY: [string, string, string, string, string][] = [
  ['276', 'people on board, all saved', '个人在船上，都得了救', '徒 27:37、44 · Acts 27:37, 44', 'душ на корабле, все спаслись'],
  ['14', 'nights driven by the storm', '夜，被狂风催逼', '徒 27:27 · Acts 27:27', 'ночей носила буря'],
  ['11', 'stops, from Crete to Malta', '站，从克里特到马耳他', '徒 27–28 · Acts 27–28', 'остановок, от Крита до Мелита'],
];
function renderTally() { document.getElementById('tally')!.innerHTML = TALLY.map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`).join(''); }
// what the page says of the number of people is true of this screen
const everyone = people.counted('dawn') >= ALL && people.counted('beach') >= ALL, crowdNote = CROWD_NOTE[everyone ? 'all' : 'some'];
document.getElementById(everyone ? 'crowd-some' : 'crowd-all')!.hidden = true;

let tour: Tour | undefined, last = '';
const guide = prepareGuide({ stage, walk: 'voyage', stops: VOYAGE_TOUR, cubit: () => 1, colliders: () => colliders });
guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => { if (tour!.running) showToggle('pause'); last = ''; ui.stop(stop, i); stage.setZone(stop.zone ?? null); updateHud(); };
  ui.connect(part, { id: 'voyage', tour, count: VOYAGE_TOUR.length, inspectStop, endTour, startTour });
  part.installTakeover({ walker, tour, stops: VOYAGE_TOUR, holding: () => !!(tour?.running || tour?.paused), canStand: () => canStand(), endTour });
  installCapture({ tour, stops: VOYAGE_TOUR, camera, scene, walker, inspectStop, setZone: (z) => stage.setZone(z) });
});
/** whether somebody could stand under the eye: on a deck, in the hold or on the sand, and not in the air beside the ship */
const canStand = () => { const { x, y, z } = walker.position; return onShip(x, z) ? y < 10.2 && (walkState !== 'beach' || x > -6.5) : walkState === 'beach' && x > shoreX(z) - 8 && Math.abs(malta(x, z) + 1.65 - y) < 3.2; };

function updateHud() {
  const { x, y, z } = walker.position;
  youEl?.setAttribute('cx', Math.max(-23, Math.min(walkState === 'beach' ? 104 : 23, x)).toFixed(1)); youEl?.setAttribute('cy', Math.max(-28, Math.min(28, z)).toFixed(1));
  const held = tour && (tour.running || tour.paused) ? VOYAGE_TOUR[Math.max(0, tour.currentIndex)]! : null, at = held ?? ZONES.find((q) => q.test(x, z, y))!, key = `${held ? 's' : 'z'}${at.en}${walkState}`;
  if (key === last) return; last = key; document.getElementById('plan')!.dataset.day = walkState;
  whereEl.textContent = t(at.en, at.zh, at.ru); verseEl.textContent = refFor(at.ref);
  const more = held && (held === VOYAGE_TOUR[8] || held === VOYAGE_TOUR[10]) ? ` ${t(crowdNote.en, crowdNote.zh, crowdNote.ru)}` : ''; noteEl.textContent = held ? (t(held.note.en, held.note.zh, held.note.ru) + more).replace(/([。！]) /g, '$1') : '';
  if (held) { stopSelectEl.value = String(tour!.currentIndex); tourFillEl.style.width = `${(tour!.currentIndex + 1) / VOYAGE_TOUR.length * 100}%`; }
}
const openTour = () => { setGate(false); hudEl.hidden = false; tourBarEl.hidden = false; tourToggleEl.hidden = false; };
function startTour() {
  if (!tour) return guide.run(startTour);
  openTour(); showToggle('pause'); setWalkState('harbour'); ui.start(); tour.start(walker.pose); updateHud();
}
function endTour() {
  ui.dismissEnd(); guide.cancel(); const stands = canStand(), { x, y, z } = walker.position, yaw = walker.yaw.rotation.y; tour?.stop(); stage.setZone(null); last = '';
  tourToggleEl.hidden = true; tourBarEl.hidden = true; veilFadeEl.style.opacity = '0';
  if (stands) walker.moveTo(x, z, yaw, y - 1.0); else spawn();   // set down on the deck under the eye, or beside the hatch where nobody could stand
  updateHud();
}
function inspectStop(index: number) {
  if (!tour) return guide.run(() => inspectStop(index));
  const i = Math.max(0, Math.min(VOYAGE_TOUR.length - 1, index)); openTour(); tour.pause(); veilFadeEl.style.opacity = '0';
  if (STATE_OF_STOP(i) !== walkState) setWalkState(STATE_OF_STOP(i)); walker.setPose(tour.goTo(i)); showToggle('play'); last = ''; updateHud();
}
function exitWalk() { endTour(); walker.exit(); setGate(true); hudEl.hidden = true; }
walker.onLockChange = (locked) => { setGate(!locked); hudEl.hidden = !locked; if (locked && !tour?.running) ui.free(); };

document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false); hudEl.hidden = false; setWalkState('harbour'); spawn(); last = ''; updateHud();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } else if (tour?.paused) { tour.resume(); showToggle('pause'); } else startTour(); });
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));
stateBtn.addEventListener('click', () => { if (tour?.running || tour?.paused) endTour(); veil(() => { setWalkState(after(walkState)); spawn(); last = ''; updateHud(); }); });
document.getElementById('model-info')!.addEventListener('click', () => { if (tour?.running) { tour.pause(); showToggle('play'); } (document.getElementById('assumptions') as HTMLDialogElement).showModal(); });
// the small plan: a press on a place sets the walker down there
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => { const [x, z, yaw, top] = (el.dataset.jump ?? '').split(',').map(Number); if (tour?.running || tour?.paused) endTour(); const day = el.dataset.hour as WalkState | undefined; if (day && day !== walkState) setWalkState(day); setGate(false); hudEl.hidden = false; walker.moveTo(x!, z!, yaw!, top); last = ''; updateHud(); });
});
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.code === 'Escape') { if (!hudEl.hidden) exitWalk(); } else if (e.key.toLowerCase() === 't') { if (tour?.running) endTour(); else startTour(); }
});

installSiteMenu(); installUpdateChecker();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch')!);
const applyLocale = () => {
  applyStatic(); renderTally(); last = '';
  stopSelectEl.replaceChildren(...VOYAGE_TOUR.map((s, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = `${i + 1} / ${VOYAGE_TOUR.length} · ${t(s.en, s.zh, s.ru)}`; return o; }));
  stopSelectEl.value = String(Math.max(0, tour?.currentIndex ?? 0)); setWalkState(walkState); updateHud();
};
applyLocale(); onLocale(applyLocale); onRussianReady(applyLocale);

// ── what floats, and the eye beside the ship ────────────────────────────────────────────────────────────────────────────────────────────────
const tow = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 5), ship.stuffs.rope); tow.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tow.geometry.attributes.position!.count * 3).fill(0.6), 3)); tow.name = 'The boat’s rope'; scene.add(tow);
const A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), base = new THREE.Matrix4(), M = new THREE.Matrix4(), S = new THREE.Vector3(); let leaning = false;
const lie = (o: THREE.Object3D, x: number, z: number, deep: number, k = 1) => { const y = sea.high(x, z), e = 0.9; o.position.set(x, y + deep, z); o.rotation.x = Math.atan((sea.high(x, z + e) - sea.high(x, z - e)) / (2 * e)) * k; o.rotation.z = -Math.atan((sea.high(x - e, z) - sea.high(x + e, z)) / (2 * e)) * k; };
function float(dt: number) {
  sea.step(dt, stage.time + dt);
  if (walkState === 'harbour' || walkState === 'storm') { const x = walkState === 'harbour' ? -27.5 : -33, z = walkState === 'harbour' ? 2.5 : -3.2; lie(ship.boat, x, z, 0.12); ship.boat.rotation.y = 0.08; A.set(-22.3, 5.4, 0.3); B.set(x + 3.0, ship.boat.position.y + 0.8, z).applyMatrix4(sea.frame.matrix); tow.visible = true; tow.position.copy(A).add(B).multiplyScalar(0.5); tow.scale.set(1, A.distanceTo(B), 1); tow.quaternion.setFromUnitVectors(UP, B.sub(A).normalize()); } else tow.visible = false;
  for (const f of walkState === 'cables' ? cargo : walkState === 'beach' ? wreck : []) { const turn = f.o.rotation.y; lie(f.o, f.x, f.z, 0.02, 0.9); f.o.rotation.y = turn; }
  // beside the ship the eye keeps its place in the sea: undo here what the sea's frame does to it
  const beside = !!tour && (tour.running || tour.paused || tour.settling) && OUTSIDE.includes(tour.currentIndex) && !hudEl.hidden;
  sea.shelter(camera.getWorldPosition(A).y < 2.75 && onShip(A.x, A.z));
  if (beside) { walker.yaw.updateMatrixWorld(true); base.copy(walker.pitch.matrixWorld); M.copy(base).invert().multiply(sea.lean).multiply(base).decompose(camera.position, camera.quaternion, S); leaning = true; } else if (leaning) { leaning = false; camera.position.set(0, 0, 0); camera.quaternion.identity(); }
}

let sceneReady = false;
const readyPromise = (async () => {
  await Promise.all([materialsReady(), ...jobs]); await libraryReady(); sceneReady = true;
  setWalkState(walkState);
  // once only: a second addLevels would let the crowds' shadow copies, which wear no dye, into the picture (`lighten` calls it for the whole scene)
  if (!PHONE) for (const c of Object.values(people.crowds)) await addLevels(c);
  else { await lighten(scene, camera, stage.statics, { still: (m) => /^(Shore stones|Scrub)/.test(m.name) }); freeCopies(scene); }
  stage.markShadowsDirty(); float(0);
  await stage.precompile(); if (PHONE) freePictures(scene, renderer);
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });

// The other lights are made ready after the first picture rather than before it, one at a time with frames between them.
async function warmOther() { for (const v of ['storm', 'night', 'dawn', 'beach']) { stage.prewarmVariant(v); await new Promise((r) => setTimeout(r, 250)); } }

let changing = false;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  if (handover === 'waiting') return;                      // nothing is drawn behind the opaque loading screen
  if (handover === 'done' && document.hidden) return;
  if (tour?.running || tour?.settling) {
    // every stop is come to by a cut: the light, the sea and the people change in the dark of it
    const want = STATE_OF_STOP(tour.currentIndex);
    if (want !== walkState && (tour.settling || tour.fade > 0.94 || tour.currentIndex === 0)) setWalkState(want);
    const pose = tour.update(dt); if (pose) walker.setPose(pose);
    veilFadeEl.style.opacity = tour.fade.toFixed(3); changing = true;
  } else { if (changing) { changing = false; veilFadeEl.style.opacity = '0'; } if (!tour?.paused) walker.update(dt); }
  float(dt);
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
    scene, camera, renderer, stage, walker, people, ship, sea, land, colliders, platforms, floorY: walkFloor, look: VOYAGE_LOOK, CUBIT: 1,
    get tour() { return tour; }, get materialsReady() { return sceneReady; }, ready: readyPromise, updateHud, startTour, endTour, TOUR: VOYAGE_TOUR, inspectStop, spawn,
    get walkState() { return walkState; }, setWalkState, snapshot() { stage.render(0); return canvas.toDataURL('image/png'); },
};
Object.assign(globalThis, { __voyage: handle, __walk: handle });
