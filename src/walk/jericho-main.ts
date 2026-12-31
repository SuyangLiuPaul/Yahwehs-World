// Jericho, Joshua 2 to 6: the page. The order of work is the other walks' own (nehemiah-main.ts); what is different is said here.
import './style.css';
import './jericho.css';
import { installCapture } from './capture.ts';
import '../structures/panel.css';
import * as THREE from 'three';
import { Walker } from './controls';
import { bindInputUi } from './hud-input';
import { buildJericho } from './jericho.ts';
import { buildLand } from './jericho-land.ts';
import { addJerichoPeople } from './jericho-people.ts';
import { addWalkers } from './render/walkers.ts';
import { PATROLS } from './walkers-data.ts';
import { JERICHO_TOUR } from './jericho-tour.ts';
import { LIGHT_OF, STATE_OF_STOP, WALL_OF, type WalkState } from './jericho-states.ts';
import { GILGAL, GATE_S, marchPoint, marchOf, nearRahab, RAHAB_S, ringOf, STONES, walkFloor } from './jericho-plan.ts';
import { PHONE } from './quality';
import { addLevels, freeCopies, freePictures, lighten } from './phone-lod.ts';
import { createStage } from './render/stage';
import { installTourUi, refFor } from './ui/tour-ui';
import { addMotes } from './render/atmosphere';
import { addAnimals, addBirds } from './render/life';
import { materialsReady } from './materials';
import type { Tour } from './tour.ts';
import { prepareGuide } from './guide-loader.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, hant, onLocale, t } from '../locale';
import { installSiteMenu, loadingStep, loadingSteps, onJourneyPick, pageReady } from '../site-shell';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/jericho.ts'));

interface Zone { zh: string; en: string; ru: string; ref: string; test: (x: number, z: number) => boolean }
const place = (x: number, z: number) => (Math.abs(x) < 130 && Math.abs(z) < 170 ? ringOf(x, z) : { s: 0, off: 999 });
const ZONES: Zone[] = [
  { en: 'The twelve stones at Gilgal', zh: '吉甲的十二块石头', ru: 'Двенадцать камней в Галгале', ref: '书 4:20 · Josh 4:20', test: (x, z) => Math.hypot(x - STONES.x, z - STONES.z) < 16 },
  { en: 'Israel’s camp at Gilgal', zh: '以色列人在吉甲的营', ru: 'Стан Израиля в Галгале', ref: '书 4:19；5:10 · Josh 4:19; 5:10', test: (x, z) => x > 190 && Math.abs(z - GILGAL.z) < 220 },
  { en: 'Rahab’s house on the wall', zh: '城墙上喇合的房子', ru: 'Дом Раав в городской стене', ref: '书 2:15 · Josh 2:15', test: (x, z) => { const p = place(x, z); return p.off < 24 && p.off > -14 && nearRahab(p.s, 8); } },
  { en: 'The gate of Jericho', zh: '耶利哥的城门', ru: 'Ворота Иерихона', ref: '书 6:1 · Josh 6:1', test: (x, z) => { if (walkState === 'fallen') return false; const p = place(x, z), d = Math.abs(p.s - GATE_S); return p.off < 24 && p.off > -14 && Math.min(d, 586 - d) < 16; } },
  { en: 'The city of Jericho', zh: '耶利哥城', ru: 'Город Иерихон', ref: '书 6:20 · Josh 6:20', test: (x, z) => place(x, z).off < 0 },
  { en: 'The way round the city', zh: '绕城的路', ru: 'Путь вокруг города', ref: '书 6:3 · Josh 6:3', test: (x, z) => place(x, z).off < 46 },
  { en: 'The plain of Jericho, the city of palms', zh: '棕树城耶利哥的平原', ru: 'Равнина Иерихона, города Пальм', ref: '申 34:3 · Deut 34:3', test: () => true },
];

loadingSteps(4);
const canvas = document.getElementById('stage') as HTMLCanvasElement;
const stage = createStage({ canvas, walk: 'jericho', variant: null });
await yieldToUI(); // the set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
loadingStep();

const jericho = buildJericho({ phone: PHONE });
scene.add(jericho.group); stage.addStatic(jericho.group, { wear: false });
await yieldToUI();
loadingStep();

// ── three states: the wall standing, the seventh day's dawn, the wall fallen ─────────────────────────────────────────────
let walkState: WalkState = 'standing';
const stateBtn = document.getElementById('state-toggle')!;
function setWalkState(st: WalkState, immediate = true): void {
  const apply = () => {
    if (WALL_OF(st) === 'fallen' && walkState !== 'fallen') people.outAgain();
    walkState = st; jericho.setState(WALL_OF(st)); stage.setVariant(LIGHT_OF(st)); stage.markShadowsDirty();
    stateBtn.setAttribute('aria-pressed', st === 'fallen' ? 'true' : 'false');
    // the button says what a press will show
    stateBtn.textContent = st === 'fallen' ? t('Wall standing', hant('城墙未塌'), 'Стена стоит') : t('Wall fallen', hant('城墙塌陷'), 'Стена пала');
  };
  if (st === walkState || immediate || stage.shot) { apply(); return; }
  veil(apply);
}
function veil(then: () => void) {
  const fade = document.getElementById('view-transition')!;
  fade.style.transition = 'opacity 0.6s ease'; fade.style.opacity = '1';
  setTimeout(() => { then(); fade.style.opacity = '0'; setTimeout(() => { fade.style.transition = ''; }, 650); }, 600);
}

// the tour's cameras and the ways between them, kept clear of palms, tents, scrub and people
const OPEN: [number, number, number, number, number][] = [[JERICHO_TOUR[5]!.x, JERICHO_TOUR[5]!.z, 74, 10, 140], [JERICHO_TOUR[5]!.x, JERICHO_TOUR[5]!.z, 100, 70, 140]];
const legs = JERICHO_TOUR.flatMap((s, i) => (s.cut || i === 0 ? [[s.x, s.z, s.at.x, s.at.z, 16]] as number[][] : [...[JERICHO_TOUR[i - 1]!, ...(s.via ?? [])].map((p, k, l) => { const n = l[k + 1] ?? s; return [p.x, p.z, n.x, n.z, 999]; }), [s.x, s.z, s.at.x, s.at.z, 16]])).concat(OPEN);
const clear = (x: number, z: number, room: number) => legs.some(([ax, az, bx, bz, most]) => { const dx = bx! - ax!, dz = bz! - az!, l = Math.hypot(dx, dz) || 1, u = THREE.MathUtils.clamp(((x - ax!) * dx + (z - az!) * dz) / l, 0, Math.min(l, most!)); return Math.hypot(x - ax! - dx / l * u, z - az! - dz / l * u) < room + 0.10 * u; }) || PATROLS.jericho!.some((w) => { const X = w.loop.map((p) => p[0]), Z = w.loop.map((p) => p[1]), g = Math.min(room, 3); return x > Math.min(...X) - g && x < Math.max(...X) + g && z > Math.min(...Z) - g && z < Math.max(...Z) + g; });   // and where the verse walkers go to and fro
const land = buildLand(stage, { clear });
await yieldToUI();
loadingStep();
const people = addJerichoPeople(stage, { phone: PHONE, state: () => WALL_OF(walkState), keepClear: (x, z, room) => clear(x, z, room) || land.tents.some((p) => Math.hypot(p.x - x, p.z - z) < 3.6) });
{
  const post = (x: number, z: number, r: number, h: number) => new THREE.Box3(new THREE.Vector3(x - r, -2, z - r), new THREE.Vector3(x + r, h, z + r));
  jericho.block([...land.palms.map((p) => post(p.x, p.z, 0.34 * p.scale, 9)), ...land.stones.map((s) => post(s.x, s.z, s.r, 1.5)), ...land.tents.map((p) => post(p.x, p.z, Math.min(p.l, p.w) * 0.62, 2.4)), ...people.knots.map(([x, z]) => post(x, z, 0.8, 1.6))]);
}

const jobs: Promise<unknown>[] = [people.ready];
{
  const floor = (x: number, z: number) => jericho.floorY(x, z);
  jobs.push(addAnimals(stage, { url: '/walks/assets/oga-sheep.glb', height: 0.85, tint: '#cfc6b2', tintAmount: 0.7, ground: floor, name: 'Sheep at Gilgal',
    spots: Array.from({ length: PHONE ? 7 : 13 }, (_, i) => ({ x: 226 + Math.sin(i * 2.2) * 5, z: 8 + Math.cos(i * 1.7) * 4.5, yaw: i * 1.9 })) }));
  jobs.push(addAnimals(stage, { url: '/walks/assets/qt-donkey.glb', height: 1.3, tint: '#8a7a68', tintAmount: 0.2, ground: floor, name: 'Donkeys at Gilgal', clips: ['Idle', 'Eating'],
    spots: [{ x: 221, z: 46.5, yaw: 1.4 }, { x: 223.4, z: 48, yaw: 2.4 }] }));
  addBirds(stage, { kind: 'swallow', count: 9, centre: new THREE.Vector3(96, 0, -60), radius: 70, height: 26 });
  // dust hangs over the fallen wall, seen against the light
  const dust = addMotes(stage, { kind: 'dust', centre: new THREE.Vector3(74, 6, 52), size: new THREE.Vector3(60, 12, 80), count: PHONE ? 50 : 130 });
  const show = () => { dust.visible = walkState === 'fallen'; }; show(); stage.onFrame(show);
}

const walker = new Walker(camera, canvas, jericho.colliders, { platforms: jericho.platforms, floorY: (x, z) => walkFloor(x, z, WALL_OF(walkState)) });
jobs.push(addWalkers(stage, { cubit: () => 1, ground: (x, z) => jericho.floorY(x, z), colliders: () => jericho.colliders, touring: () => !!tour?.running }).ready);
scene.add(walker.yaw);
bindInputUi(walker);
const spawn = () => walker.moveTo(118, -6, Math.PI / 2, 4);
spawn();

let tour: Tour | undefined;
const guide = prepareGuide({ stage, walk: 'jericho', stops: JERICHO_TOUR, cubit: () => 1, colliders: () => jericho.colliders });
const ui = installTourUi({ stage, title: { en: 'Jericho', zh: '耶利哥', ru: 'Иерихон' }, sound: { bed: '/walks/sound/tabernacle.m4a' } });

// The column is where each stop needs it when the stop begins, and walks on from there.
let held = -1;
function cue(i: number) {
  held = i;
  if (i === 4) people.cue(GATE_S, -8);
  else if (i === 5) people.cue(GATE_S, -10);
  else if (i === 2 || i === 3) people.cue(RAHAB_S, -90);
  else if (i === 6) people.outAgain();
}
/** Held at the march until the last man has gone by: let them come round again rather than leave an empty road. */
function comeRound() {
  if (held !== 4 && held !== 5 || !(tour?.running || tour?.paused)) return;
  const a = people.arkAt(), s = JERICHO_TOUR[held]!; const m = marchOf(ringOf(a.x, a.z).s), at = marchOf(ringOf(s.x, s.z).s), gone = ((m - at + people.round * 1.5) % people.round) - people.round / 2;
  if (gone > (held === 4 ? 22 : 150)) { const h = held; held = -1; veil(() => { if (tour?.currentIndex === h) cue(h); }); }
}
void marchPoint;

// ---------------------------------------------------------------------------
// HUD, TALLY, GATE, STOP SELECTOR, PLAN
// ---------------------------------------------------------------------------
const gateEl = document.getElementById('gate')!;
const hudEl = document.getElementById('hud')!;
const whereEl = document.getElementById('where')!;
const verseEl = document.getElementById('verse')!;
const pYouEl = document.getElementById('p-you');
const tourBarEl = document.getElementById('tour-bar')!;
const tourFillEl = tourBarEl.querySelector('i') as HTMLElement | null;
const tourToggleEl = document.getElementById('tour-toggle')!;
// The toggle's label follows its glyph: a screen reader heard "Pause tour" on a paused tour, and the state read nowhere else.
const showToggle = (next: 'pause' | 'play') => {
  tourToggleEl.textContent = next === 'pause' ? '❚❚' : '▶';
  tourToggleEl.setAttribute('aria-label', next === 'pause' ? t('Pause tour', '暂停导览', 'Приостановить экскурсию') : t('Resume tour', '继续导览', 'Продолжить экскурсию'));
};
const stopSelectEl = document.getElementById('tour-stop') as HTMLSelectElement;
const veilFadeEl = document.getElementById('view-transition')!;
const tallyEl = document.getElementById('tally')!;

const noteEl = document.getElementById('said')!;

// How much of each thing is written: the counts are Scripture's own (Josh 4:20; 6:4, 13; 6:15).
function renderTally(): void {
  const rows = [
    { n: '12', en: 'Stones from the Jordan', zh: '约旦河里取来的石头', ru: 'Камней из Иордана', ref: '书 4:20 · Josh 4:20' },
    { n: '7', en: 'Priests with rams’ horns', zh: '拿羊角的祭司', ru: 'Священников с трубами', ref: '书 6:4 · Josh 6:4' },
    { n: '6 + 1', en: 'Days they marched', zh: '绕城的日子', ru: 'Дней обходили город', ref: '书 6:3–4 · Josh 6:3–4' },
    { n: '7', en: 'Times round on the last day', zh: '第七日绕城的次数', ru: 'Раз в последний день', ref: '书 6:15 · Josh 6:15' },
  ];
  tallyEl.innerHTML = rows
    .map((r) => `<div><b>${r.n}</b><span>${t(r.en, hant(r.zh), r.ru)}</span><i>${refFor(r.ref)}</i></div>`)
    .join('');
}

function populateStops(): void {
  const cur = tour?.currentIndex ?? 0;
  stopSelectEl.innerHTML = JERICHO_TOUR.map(
    (s, i) => `<option value="${i}">${i + 1} / ${JERICHO_TOUR.length} · ${t(s.en, hant(s.zh), s.ru ?? s.en)}</option>`,
  ).join('');
  stopSelectEl.value = String(Math.max(0, cur));
}

function setGate(visible: boolean): void {
  gateEl.classList.toggle('hidden', !visible);
}

const say = (en: string, zh: string, ru: string) => { const w = t(en, hant(zh), ru); if (noteEl.textContent !== w) noteEl.textContent = w; };
function updateHud(): void {
  const cx = walker.position.x, cz = walker.position.z;
  if (pYouEl) { pYouEl.setAttribute('cx', Math.max(-150, Math.min(318, cx)).toFixed(1)); pYouEl.setAttribute('cy', Math.max(-196, Math.min(196, cz)).toFixed(1)); }

  let z = ZONES[ZONES.length - 1]!;
  for (const item of ZONES) {
    if (item.test(cx, cz)) {
      z = item;
      break;
    }
  }
  if (tour?.running || tour?.paused) {
    const s = JERICHO_TOUR[tour.currentIndex] ?? JERICHO_TOUR[0]!;
    whereEl.textContent = t(s.en, hant(s.zh), s.ru ?? s.en);
    whereEl.dataset.en = s.en;
    whereEl.dataset.zh = s.zh;
    whereEl.dataset.ru = s.ru ?? s.en;
    verseEl.textContent = refFor(s.ref);
    say(s.note.en, s.note.zh, s.note.ru);
    stopSelectEl.value = String(Math.max(0, tour.currentIndex));
    if (tourFillEl) {
      tourFillEl.style.width = `${(((tour.currentIndex + 1) / JERICHO_TOUR.length) * 100).toFixed(1)}%`;
    }
  } else {
    whereEl.textContent = t(z.en, hant(z.zh), z.ru);
    whereEl.dataset.en = z.en;
    whereEl.dataset.zh = z.zh;
    whereEl.dataset.ru = z.ru;
    verseEl.textContent = refFor(z.ref);
    say('', '', '');
  }
}

function startTour(): void {
  if (!tour) return guide.run(startTour);
  showToggle('pause');
  setGate(false);
  hudEl.hidden = false;
  tourBarEl.hidden = false;
  tourToggleEl.hidden = false;
  ui.start();
  tour.start(walker.pose);
  updateHud();
}

function endTour(): void {
  ui.dismissEnd();
  guide.cancel();
  tour?.stop();
  stage.setZone(null);
  tourToggleEl.hidden = true;
  tourBarEl.hidden = true;
  veilFadeEl.style.opacity = '0';
  const wp = walker.position;
  const gFloor = jericho.floorY(wp.x, wp.z);
  const ceiling = gFloor + 2.4;
  walker.moveTo(wp.x, wp.z, walker.yaw.rotation.y, ceiling);
  updateHud();
}

function exitWalk(): void {
  endTour();
  walker.exit();
  setGate(true);
  hudEl.hidden = true;
}

function inspectStop(index: number): void {
  if (!tour) return guide.run(() => inspectStop(index));
  const idx = Math.max(0, Math.min(JERICHO_TOUR.length - 1, index));
  setGate(false);
  hudEl.hidden = false;
  tourBarEl.hidden = false;
  tourToggleEl.hidden = false;
  tour.pause();
  veilFadeEl.style.opacity = '0'; // the frame loop writes the veil only while the tour runs: a jump mid-cut left the screen black
  const pose = tour.goTo(idx);
  walker.setPose(pose);
  setWalkState(STATE_OF_STOP(idx), true);
  cue(idx);
  showToggle('play');
  updateHud();
}

guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i) => {
    if (player.running) showToggle('pause');
    cue(i);
    ui.stop(stop, i);
    stage.setZone(stop.zone ?? null);
    updateHud();
  };
  ui.connect(part, { id: 'jericho', tour, count: JERICHO_TOUR.length, inspectStop, endTour, startTour, keepCaption: false });
  part.installTakeover({ walker, tour, stops: JERICHO_TOUR, canStand: () => true, endTour });
  // Capture mode (capture.ts): a full-bleed, held view of one stop for the store screenshots; off unless the URL asks for it.
  installCapture({ tour, stops: JERICHO_TOUR, camera, walker, inspectStop });
});

walker.onLockChange = (locked) => {
  setGate(!locked);
  hudEl.hidden = !locked;
  if (locked && !tour?.running) ui.free();
};

// Gate & HUD buttons
document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false);
  hudEl.hidden = false;
  spawn();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch();
  else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => {
  if (tour?.running) {
    tour.pause();
    showToggle('play');
  } else if (tour?.paused) {
    tour.resume();
    showToggle('pause');
  } else startTour(); // after the tour has ended, the same button starts it again
});
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));

// The small plan: a press on a place sets the walker down there.
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => {
    const [x, z, yaw] = (el.dataset.jump ?? '').split(',').map(Number);
    if (tour?.running || tour?.paused) endTour();
    setGate(false); hudEl.hidden = false;
    walker.moveTo(x!, z!, yaw!, jericho.floorY(x!, z!) + 2.4);
    updateHud();
  });
});

// Assumptions dialog
const assumptionsEl = document.getElementById('assumptions') as HTMLDialogElement;
document.getElementById('model-info')!.addEventListener('click', () => assumptionsEl.showModal());
document.getElementById('close-assumptions')!.addEventListener('click', () => assumptionsEl.close());

// Shell, Locale & Keyboard
installSiteMenu();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch'));
const syncAllLocale = () => {
  applyStatic();
  renderTally();
  populateStops();
  updateHud();
  setWalkState(walkState);
};
syncAllLocale();
onLocale(syncAllLocale);
onRussianReady(syncAllLocale);
onJourneyPick((id) => {
  window.location.href = `/#journey=${id}`;
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !document.querySelector('dialog[open]')) {
    if (!hudEl.hidden) exitWalk();
    return;
  }
  if (e.key.toLowerCase() === 't' && !document.querySelector('dialog[open]')) {
    if (tour?.running) endTour();
    else startTour();
  }
});

let readyDone = false, sceneReady = false;
const readyPromise = (async () => {
  await Promise.all([materialsReady(), ...jobs]);
  sceneReady = true;
  // far figures from fewer triangles of the same model, on every machine (phone-lod.ts)
  await addLevels(people.column); await addLevels(people.folk);
  if (PHONE) { await lighten(scene, camera, stage.statics, { still: (m) => /^(Date palms|Tents|Field stones|Loose brick|Gate footing)/.test(m.name) }); freeCopies(scene); }
  stage.markShadowsDirty();
  readyDone = true;
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });

// The other two lights and the fallen wall, made ready after the first picture rather than before it.
// The last step is one long piece of work. On a running tour it waits for the dark in the middle of a cut and the tour waits for it there;
// before, someone who began the tour at once saw the opening flight stand still.
let warm: Promise<void> | null = null, inDark: (() => void) | null = null, darkHeld = false;
const inTheDark = () => !!tour?.running && tour.fade > 0.94;
function warmOther(): Promise<void> {
  return (warm ??= (async () => {
    // one sky at a time, with frames drawn between them
    for (const v of ['dawn', 'fallen']) { stage.prewarmVariant(v); await new Promise((r) => setTimeout(r, 250)); }
    if (tour?.running) await new Promise<void>((go) => { inDark = go; });
    try { await stage.precompile(); } finally { darkHeld = false; }
    if (PHONE) freePictures(scene, renderer);
  })());
}
stateBtn.addEventListener('click', () => setWalkState(walkState === 'fallen' ? 'standing' : 'fallen', false));

// The stage redraws a shadow band when the camera moves; the column walked away from its own shadows while you stood and watched. Each band
// it is walking in is drawn again as it goes, the far ones less often (their squares are wider than its step).
const shadowWait: number[] = [];
function marchShadows(dt: number) {
  const { lights, splits } = stage.cascades, { nearest, farthest } = people.column;
  for (let i = 0; i < lights.length; i++) {
    shadowWait[i] = (shadowWait[i] ?? 0) + dt;
    if (walkState === 'fallen' || nearest > splits[i]! + 6 || farthest < (splits[i - 1] ?? 0) * 0.7 || shadowWait[i]! < [0.03, 0.06, 0.25][Math.min(i, 2)]!) continue;
    lights[i]!.shadow.needsUpdate = true; shadowWait[i] = 0;
  }
}

let changing = false;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  if (handover === 'waiting') return;                      // nothing is drawn behind the opaque loading screen
  if (handover === 'done' && document.hidden) return;
  people.update(dt, camera);
  marchShadows(dt);
  if (tour?.running || tour?.settling) {
    const want = STATE_OF_STOP(tour.currentIndex);
    if (want !== walkState && !changing) {
      changing = true; const cut = JERICHO_TOUR[tour.currentIndex]?.cut === true;
      // a cut is dark in its middle: the light and the wall change there
      if (cut) { if (tour.settling || tour.fade > 0.94) { setWalkState(want, true); changing = false; } else changing = false; }
      else { setWalkState(want, false); setTimeout(() => { changing = false; }, 1300); }
    }
    if (inDark && inTheDark()) { darkHeld = true; inDark(); inDark = null; }
    const pose = darkHeld ? null : tour.update(dt);
    if (pose) walker.setPose(pose);
    veilFadeEl.style.opacity = darkHeld ? '1' : String(tour.fade.toFixed(3));
  } else if (inDark) { inDark(); inDark = null; }           // the tour was stopped or left before any cut
  else if (!tour?.paused) {
    walker.update(dt);
  }
  comeRound();
  updateHud();
  stage.render(dt);
  if (handover === 'ready') {
    handover = 'done'; pageReady(); stage.pictureDrawn();
    const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (idle) idle(() => void warmOther(), { timeout: 4000 }); else setTimeout(() => void warmOther(), 1200);
  }
});

const handle = {
  scene, camera, renderer, stage, walker, people, land, jericho, counts: jericho.counts, colliders: jericho.colliders, platforms: jericho.platforms,
  floorY: (x: number, z: number) => jericho.floorY(x, z), CUBIT: 1,
  get materialsReady() { return sceneReady; },
  get ready() { return readyDone ? true : readyPromise; },
  updateHud, get tour() { return tour; }, startTour, endTour, TOUR: JERICHO_TOUR, inspectStop,
  get walkState() { return walkState; }, setWalkState,
  snapshot() { stage.render(0); return canvas.toDataURL('image/png'); }, hant,
};
Object.assign(globalThis, { __jericho: handle, __walk: handle });
