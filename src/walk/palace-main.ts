import { addWalkWoodland } from './walk-woodland.ts';
import { installTourFraming } from './tour-framing.ts';
import { installAsk } from './ui/ask.ts';
import { installTakeover } from './takeover.ts';
import { addWalkers } from './render/walkers.ts';
import './style.css';
import { installCapture } from './capture.ts';
import '../structures/panel.css';
import * as THREE from 'three';
import { Walker } from './controls';
import { bindInputUi } from './hud-input';
import { buildPalace } from './palace';
import { PALACE_TOUR } from './palace-tour';
import { PHONE } from './quality';
import { freeCopies, freePictures, lighten } from './phone-lod.ts';
import { palaceOnPhone } from './phone-walks.ts';
import { createStage } from './render/stage';
import { installTourUi, refFor } from './ui/tour-ui';
import { addMotes, addSmoke } from './render/atmosphere';
import { addAnimals, addBirds } from './render/life';
import { addJerusalemFar } from './terrain/jerusalem';
import { PALACE_FRAME } from './jerusalem-terrain';
import { materialsReady } from './materials';
import { libraryReady } from './library/materials';
import { Tour } from './tour';
import { installWalkMeasures } from '../structures/walk-measures';
import { CUBITS } from '../structures/specs-lite';
import { ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, hant, onLocale, t } from '../locale';
import { installSiteMenu, loadingStep, loadingSteps, onJourneyPick, pageReady } from '../site-shell';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/palace.ts'));

const DEFAULT_CUBIT = 0.445; // Common cubit (1 Kings 7:1-12; 10:14-21)

interface Zone {
  id: string;
  zh: string;
  en: string;
  ru: string;
  ref: string;
  test: (cx: number, cz: number, cy: number) => boolean;
}

const ZONES: Zone[] = [
  {
    id: 'forest-gallery',
    zh: '利巴嫩林宫 · 十五肘高香柏木上层楼廊',
    en: 'House of the Forest · Upper Cedar Gallery (15c)',
    ru: 'Дом из ливанского леса · верхняя кедровая галерея (15 локтей)',
    ref: '王上 7:3–5；10:16–17 · 1 Kgs 7:3–5; 10:16–17',
    test: (cx, cz, cy) => Math.abs(cx) <= 50 && cz >= -96 && cz <= -44 && cy >= 10,
  },
  {
    id: 'forest-house',
    zh: '利巴嫩林宫（100×50×30 肘 · 五百面金盾）',
    en: 'House of the Forest of Lebanon (100 × 50 × 30c)',
    ru: 'Дом из ливанского леса (100 × 50 × 30 локтей)',
    ref: '王上 7:2–5；10:16–21 · 1 Kgs 7:2–5; 10:16–21',
    test: (cx, cz) => Math.abs(cx) <= 50 && cz >= -96 && cz <= -44,
  },
  {
    id: 'porch-pillars',
    zh: '柱廊与厚梁槛顶（50×30 肘）',
    en: 'Porch of Pillars & Threshold Canopy (50 × 30c)',
    ru: 'Притвор из столбов и кедровая балка над порогом (50 × 30 локтей)',
    ref: '王上 7:6 · 1 Kgs 7:6',
    test: (cx, cz) => Math.abs(cx) <= 26 && cz >= -34.5 && cz <= 8.2,
  },
  {
    id: 'throne-dais',
    zh: '所罗门的象牙精金大宝座与六级金狮台阶',
    en: "Solomon's Ivory-and-Gold Throne & 6 Lion Steps",
    ru: 'Престол Соломона из слоновой кости и золота и шесть ступеней со львами',
    ref: '王上 10:18–20；代下 9:17–19 · 1 Kgs 10:18–20; 2 Chr 9:17–19',
    test: (cx, cz) => Math.abs(cx) <= 8.5 && cz >= 25.5 && cz <= 42.5,
  },
  {
    id: 'hall-judgment',
    zh: '审判廊 · 宝座廊（满铺雕花香柏木）',
    en: 'Hall of the Throne · Porch of Judgment',
    ru: 'Притвор с престолом · притвор для судилища',
    ref: '王上 7:7 · 1 Kgs 7:7',
    test: (cx, cz) => Math.abs(cx) <= 21 && cz > 8.2 && cz <= 44.5,
  },
  {
    id: 'inner-residence',
    zh: '另一院门与所罗门自住宫室外立面',
    en: "Inner Courtyard & Solomon's Residence Facade",
    ru: 'Внутренний двор и фасад дома, где жил Соломон',
    ref: '王上 7:8 · 1 Kgs 7:8',
    test: (cx, cz) => cx >= -79 && cx <= -15 && cz >= 52 && cz <= 87,
  },
  {
    id: 'north-terrace',
    zh: '大院北面观殿石阶台（远眺摩利亚山雅伟圣殿）',
    en: "Northern Overlook Terrace (Vista of Yahweh's Temple)",
    ru: 'Северная смотровая терраса (вид на храм Яхве)',
    ref: '王上 7:12；10:5 · 1 Kgs 7:12; 10:5',
    test: (cx, cz) => Math.abs(cx) <= 46 && cz >= 89.5 && cz <= 120,
  },
  {
    id: 'great-court',
    zh: '大院（三层凿石与一层香柏木横梁）',
    en: 'The Great Court (3 Stone Courses & Cedar Beams)',
    ru: 'Большой двор (три ряда тёсаного камня и кедровые брусья)',
    ref: '王上 7:9–12 · 1 Kgs 7:9–12',
    test: (cx, cz) => Math.abs(cx) <= 90 && cz >= -120 && cz <= 120,
  },
  {
    id: 'south-approach',
    zh: '王宫南门外广场',
    en: 'South Royal Approach Plaza',
    ru: 'Южная царская площадь перед воротами',
    ref: '王上 7:1–12 · 1 Kgs 7:1–12',
    test: () => true,
  },
];

// ---------------------------------------------------------------------------
// BOOTSTRAP RENDERER & SCENE
// ---------------------------------------------------------------------------
loadingSteps(3);

const canvas = document.getElementById('stage') as HTMLCanvasElement;
// The shared stage (src/walk/render/stage.ts): physical sky, one sun with cascaded shadows, height fog, AgX and the
// grade — the palace's late-afternoon look (spec §2.1: sun 30° from 235°, SW; LOOKS.palace).
const stage = createStage({ canvas, walk: 'palace' });
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
stage.bakeAtlas = 4096;   // a large site: the phone loads the half-size file
stage.bakeAtlasInt = 4096; // the cedar hall, the porch and the throne hall on their own atlas (~32 texels/m, spec §2.3)
loadingStep();

const palace = buildPalace(DEFAULT_CUBIT, { phone: PHONE });
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
scene.add(palace.group);
addWalkWoodland(stage, palace.unitGroup, palace.trees, palace.CUBIT);
palace.crowd.traverse((o) => { o.userData.dynamic = true; });
stage.addStatic(palace.group);
stage.addDynamic(palace.crowd);
loadingStep();
addJerusalemFar(stage, PALACE_FRAME, DEFAULT_CUBIT);

// Exposure zones (spec §3.4): the cedar hall and the throne hall, lit only through their windows and doors; the Porch
// of Pillars, roofed but open, a little. No fog indoors. Tests are in cubits of the current scale.
// The cedar hall is lit only through high clerestories and its cedar is dark: the eye opens about five stops there (the bake is right: the trunks are lit only by bounce from the high windows).
// Zone ev is the eye opening in a darker room (the stage multiplies exposure by 2^ev): positive, and less than the room's
// real drop in light, so an interior still reads darker than the day outside. The spec's "−1.6 stops" is that drop.
const inCubits = (p: THREE.Vector3) => ({ cx: p.x / palace.CUBIT, cz: p.z / palace.CUBIT, cy: p.y / palace.CUBIT });
stage.setZones([
  { name: 'hall', ev: 2.5, bake: 44, fog: false, env: 0.15, test: (p) => { const { cx, cz, cy } = inCubits(p); return Math.abs(cx) <= 50 && cz >= -95 && cz <= -45 && cy < 33; } },
  { name: 'throne', ev: 2.5, bake: 10, fog: false, env: 0.15, test: (p) => { const { cx, cz, cy } = inCubits(p); return Math.abs(cx) <= 18.5 && cz > 8.2 && cz <= 42.4 && cy < 26; } },
  { name: 'porch', ev: 1.25, test: (p) => { const { cx, cz, cy } = inCubits(p); return Math.abs(cx) <= 25 && cz >= -34.5 && cz <= 6.6 && cy < 31; } },
  { name: 'court', ev: 0 },
]);

// The afternoon sun through the cedar hall's south clerestory: three ranks of twelve real openings (1 Kgs 7:4–5), and
// the throne hall's three west openings. The shaft VOLUMES are off (review 11-23: a volume extruded for a fixed length
// ends in the air and is not cut by a column — it cannot agree with the sun patch the shadow map draws). What remains
// is physical: the sun through the real opening, landing where the sun vector says, cut off by whatever is in the way.
// The openings are registered (in metres, world space) so scripts/walk-sunpatch.mjs can check the patch lands there.
{
  const toUnit = (o: THREE.Object3D) => { o.removeFromParent(); palace.unitGroup.add(o); };
  // Shaft volumes are off in every walk for 1.0 (owner's ruling 2026-11-23: no light-beam forms anywhere); the sun patches
  // on floors and walls through the real openings are the shadows' own work and stay.
  // the real openings, registered (in metres) for the sun-patch test (scripts/walk-sunpatch.mjs)
  const C = DEFAULT_CUBIT, V = (x: number, y: number, z: number) => new THREE.Vector3(x * C, y * C, z * C);
  palace.sunWindows.forEach(([x0, x1, y0, y1, z], i) => stage.registerOpening(`clerestory ${i + 1}`, [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)]));
  palace.hallWindows.forEach(([z0, z1, y0, y1, x], i) => stage.registerOpening(`throne-hall window ${i + 1}`, [V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0)]));
  toUnit(addMotes(stage, { kind: 'dust', centre: new THREE.Vector3(0, 14, -72), size: new THREE.Vector3(84, 22, 36), count: PHONE ? 90 : 180 }));
  toUnit(addMotes(stage, { kind: 'dust', centre: new THREE.Vector3(0, 14, 33), size: new THREE.Vector3(30, 16, 16), count: 50 }));
}
// The temple altar's smoke on Moriah, drifting in the afternoon air (far: the temple stands 222 cubits north).
addSmoke(stage, { sources: [palace.templeAltar.clone().multiplyScalar(DEFAULT_CUBIT)], height: 3.5, puffs: 14, width: 1.8, opacity: 0.14, shear: [0.7, 0.25], speed: 0.5 });
// Ambient life (spec §3.4 SHOULD): swallows wheeling over the court; doves on the court wall's cedar course; a mule at
// the south approach flicking its ears. No apes, no peacocks.
addBirds(stage, { kind: 'swallow', count: 9, centre: new THREE.Vector3(0, 0, -20 * DEFAULT_CUBIT), radius: 50, height: 22 });
addBirds(stage, { kind: 'dove', count: 5, centre: new THREE.Vector3(0, 0, 0), radius: 42, height: 4 });
const verseWalkers = addWalkers(stage, { cubit: () => palace.CUBIT, ground: (x,z) => palace.floorY(x,z), colliders: () => palace.colliders, touring: () => tour.running });
const dressingReady = addAnimals(stage, {
  url: '/walks/assets/qt-donkey.glb', height: 1.35, tint: '#8a7a68', tintAmount: 0.2, ground: (x, z) => palace.floorY(x, z), name: 'Mules',
  clips: ['Idle', 'Eating'], spots: [{ x: 15 * DEFAULT_CUBIT, z: -146 * DEFAULT_CUBIT, yaw: 1.2 }, { x: 19 * DEFAULT_CUBIT, z: -148 * DEFAULT_CUBIT, yaw: 1.9 }],
});

// Walker Rig
const walker = new Walker(camera, canvas, palace.colliders, {
  platforms: palace.platforms,
  floorY: (x, z) => palace.floorY(x, z),
});
scene.add(walker.yaw);
bindInputUi(walker);

function spawnOutsideSouth(): void {
  walker.moveTo(0, -136 * palace.CUBIT, Math.PI);
}
spawnOutsideSouth();

const tour = new Tour(palace.CUBIT, PALACE_TOUR);
installTourFraming(tour, camera, 'palace', PALACE_TOUR, () => palace.CUBIT, () => palace.colliders);
installAsk({ stops: PALACE_TOUR, camera, canvas: document.getElementById('stage')!, cubit: () => palace.CUBIT, colliders: () => palace.colliders });
tour.handheld = stage.tier !== 'phone' && !stage.shot;
const ui = installTourUi({
  stage,
  title: { en: "Solomon's palace", zh: '所罗门的王宫', ru: 'Дворец Соломона' },
  sound: { bed: '/walks/sound/palace.m4a' },
});

// ---------------------------------------------------------------------------
// HUD, TALLY, GATE, STOP SELECTOR, PLAN SVG, MEASURES & ASSUMPTIONS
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

function renderTally(): void {
  const c = palace.counts;
  const rows = [
    { n: c.cedarPillars, en: 'Cedar pillars (4×15)', zh: '香柏木柱 (四行)', ref: '王上 7:2 · 1 Kgs 7:2', ru: 'Кедровых столбов (4 × 15)' },
    { n: c.sideChambers, en: 'Chamber beams (3×15)', zh: '三层旁室梁木', ref: '王上 7:3 · 1 Kgs 7:3', ru: 'Балок боковых покоев (3 × 15)' },
    { n: c.largeShields, en: 'Gold large shields', zh: '锤金大盾牌', ref: '王上 10:16 · 1 Kgs 10:16', ru: 'Больших золотых щитов' },
    { n: c.smallShields, en: 'Gold bucklers', zh: '锤金小盾牌', ref: '王上 10:17 · 1 Kgs 10:17', ru: 'Малых золотых щитов' },
    { n: c.throneSteps, en: 'Ivory throne steps', zh: '象牙宝座台阶', ref: '王上 10:19 · 1 Kgs 10:19', ru: 'Ступеней престола из слоновой кости' },
    { n: c.stepLions + c.armrestLions, en: 'Standing gold lions', zh: '精金立狮 (12+2)', ref: '王上 10:19–20 · 1 Kgs 10:19–20', ru: 'Золотых львов (12 + 2)' },
  ];
  tallyEl.innerHTML = rows
    .map((r) => `<div><b>${r.n}</b><span>${t(r.en, hant(r.zh), r.ru)}</span><i>${refFor(r.ref)}</i></div>`)
    .join('');
}

function populateStops(): void {
  const cur = tour.currentIndex;
  stopSelectEl.innerHTML = PALACE_TOUR.map(
    (s, i) => `<option value="${i}">${i + 1} / ${PALACE_TOUR.length} · ${t(s.en, hant(s.zh), s.ru)}</option>`,
  ).join('');
  stopSelectEl.value = String(Math.max(0, cur));
}

function setGate(visible: boolean): void {
  gateEl.classList.toggle('hidden', !visible);
}

function updateHud(): void {
  const c = palace.CUBIT;
  const wp = walker.position;
  const cx = wp.x / c;
  const cz = wp.z / c;
  const cy = (wp.y - palace.COURT_Y) / c;

  if (pYouEl) {
    const px = Math.max(-112, Math.min(112, cx));
    const py = Math.max(-140, Math.min(140, -cz));
    pYouEl.setAttribute('cx', px.toFixed(1));
    pYouEl.setAttribute('cy', py.toFixed(1));
  }

  let z = ZONES[ZONES.length - 1]!;
  for (const item of ZONES) {
    if (item.test(cx, cz, cy)) {
      z = item;
      break;
    }
  }
  if (tour.running || tour.paused) {
    const s = PALACE_TOUR[tour.currentIndex] ?? PALACE_TOUR[0]!;
    whereEl.textContent = t(s.en, hant(s.zh), s.ru);
    verseEl.textContent = refFor(s.ref);   // (the cubit / coordinate debug line is gone: spec 2.12)
    stopSelectEl.value = String(Math.max(0, tour.currentIndex));
    if (tourFillEl) {
      tourFillEl.style.width = `${(((tour.currentIndex + 1) / PALACE_TOUR.length) * 100).toFixed(1)}%`;
    }
  } else {
    whereEl.textContent = t(z.en, hant(z.zh), z.ru);
    verseEl.textContent = refFor(z.ref);
  }
}

function startTour(): void {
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
  tour.stop();
  stage.setZone(null);
  tourToggleEl.hidden = true;
  tourBarEl.hidden = true;
  veilFadeEl.style.opacity = '0';
  const wp = walker.position;
  // Clamp exterior aerial stop coordinates safely inside the Great Court / South Plaza
  const safeX = THREE.MathUtils.clamp(wp.x, -82 * palace.CUBIT, 82 * palace.CUBIT);
  const safeZ = THREE.MathUtils.clamp(wp.z, -140 * palace.CUBIT, 114 * palace.CUBIT);
  const ceiling = Math.min(palace.GALLERY_Y + 3 * palace.CUBIT, Math.max(palace.DAIS_Y + 2 * palace.CUBIT, wp.y));
  walker.moveTo(safeX, safeZ, walker.yaw.rotation.y, ceiling);
  updateHud();
}

function exitWalk(): void {
  endTour();
  walker.exit();
  setGate(true);
  hudEl.hidden = true;
}

function inspectStop(index: number): void {
  const idx = Math.max(0, Math.min(PALACE_TOUR.length - 1, index));
  setGate(false);
  hudEl.hidden = false;
  tourBarEl.hidden = false;
  tourToggleEl.hidden = false;
  tour.pause();
  veilFadeEl.style.opacity = '0'; // the frame loop writes the veil only while the tour runs: a jump mid-cut left the screen black
  const pose = tour.goTo(idx);
  walker.setPose(pose);
  showToggle('play');
  updateHud();
}

tour.onStop = (stop, i) => {
  if (tour.running) showToggle('pause');
  updateHud();
  ui.stop(stop, i);
  stage.setZone(stop.zone ?? null);
};
ui.bindEnd({ id: 'palace', tour, count: PALACE_TOUR.length, inspectStop, endTour, startTour, keepCaption: false });

installTakeover({ walker, tour, stops: PALACE_TOUR, canStand: () => walker.position.y <= palace.DAIS_Y + 3 * palace.CUBIT, endTour });

walker.onLockChange = (locked) => {
  setGate(!locked);
  hudEl.hidden = !locked;
  if (locked && !tour.running) ui.free();
};

// Gate & HUD buttons
document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false);
  hudEl.hidden = false;
  spawnOutsideSouth();
  if (Walker.touchOnly || walker.inputMode === 'touch') walker.enterTouch();
  else canvas.click();
});
document.getElementById('tour')!.addEventListener('click', startTour);
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
tourToggleEl.addEventListener('click', () => {
  if (tour.running) {
    tour.pause();
    showToggle('play');
  } else if (tour.paused) {
    tour.resume();
    showToggle('pause');
  } else startTour(); // after the tour has ended, the same button starts it again
});
document.getElementById('tour-prev')!.addEventListener('click', () => inspectStop(tour.currentIndex - 1));
stopSelectEl.addEventListener('change', () => inspectStop(Number(stopSelectEl.value)));
// Capture mode (capture.ts): a full-bleed, held view of one stop for the store screenshots; off unless the URL asks for it.
installCapture({ tour, stops: PALACE_TOUR, camera, walker, inspectStop });

// Interactive #plan SVG minimap click-to-jump
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => {
    const raw = el.dataset.jump;
    if (!raw) return;
    const [cxStr, czStr, yawStr] = raw.split(',');
    const cx = Number(cxStr);
    const cz = Number(czStr);
    const yaw = yawStr !== undefined ? Number(yawStr) : Math.PI;
    if (tour.running || tour.paused) endTour();
    setGate(false);
    hudEl.hidden = false;
    const isGalleryJump = cx >= 42 && cz <= -46 && cz >= -94;
    const jumpCeiling = isGalleryJump ? palace.GALLERY_Y + 3 * palace.CUBIT : palace.DAIS_Y + 2 * palace.CUBIT;
    walker.moveTo(cx * palace.CUBIT, cz * palace.CUBIT, yaw, jumpCeiling);
    updateHud();
  });
});

// Assumptions dialog
const assumptionsEl = document.getElementById('assumptions') as HTMLDialogElement;
document.getElementById('model-info')!.addEventListener('click', () => assumptionsEl.showModal());
document.getElementById('close-assumptions')!.addEventListener('click', () => assumptionsEl.close());

// Measures drawer + live 3D cubit rescaling
const measuresDialog = document.getElementById('measures-panel') as HTMLDialogElement;
const rescaledToCubit = (newCubit: number) => {
  const prevCubit = palace.CUBIT;
  if (Math.abs(newCubit - prevCubit) < 1e-4) return;
  const pose = walker.pose;
  const cx = pose.x / prevCubit;
  const cy = (pose.y ?? 1.65) / prevCubit;
  const cz = pose.z / prevCubit;

  palace.rescale(newCubit);
  stage.markShadowsDirty();
  walker.setPose({
    x: cx * newCubit,
    y: cy * newCubit,
    z: cz * newCubit,
    yaw: pose.yaw,
    pitch: pose.pitch,
  });
  (tour as unknown as { cubit: number }).cubit = newCubit;
  updateHud();
};

installWalkMeasures({
  walk: 'palace',
  dialog: measuresDialog,
  openers: [document.getElementById('measures'), document.getElementById('gate-measures')],
  beforeOpen: () => {
    if (tour.running) {
      tour.pause();
      showToggle('play');
    }
  },
});

const onCubitSlider = (ev: Event) => {
  const tgt = ev.target as HTMLInputElement | null;
  if (tgt && tgt.id === 'mp-c-range') {
    const chosen = CUBITS[Number(tgt.value)]?.m ?? DEFAULT_CUBIT;
    rescaledToCubit(chosen);
  }
};
measuresDialog.addEventListener('input', onCubitSlider);
measuresDialog.addEventListener('change', onCubitSlider);

// Sync initial cubit if user saved a non-default cubit in localStorage
try {
  const savedCubitId = localStorage.getItem('ydh.cubit');
  const savedStd = CUBITS.find((c) => c.id === savedCubitId);
  if (savedStd && Math.abs(savedStd.m - DEFAULT_CUBIT) > 1e-4) {
    rescaledToCubit(savedStd.m);
  }
} catch {
  /* ignore storage errors */
}

// Shell, Locale & Keyboard
installSiteMenu();
bindSwitch(document.querySelector<HTMLElement>('.lang-switch'));
const syncAllLocale = () => {
  applyStatic();
  renderTally();
  populateStops();
  updateHud();
};
syncAllLocale();
onLocale(syncAllLocale);
onJourneyPick((id) => {
  window.location.href = `/#journey=${id}`;
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !document.querySelector('dialog[open]')) {
    if (!hudEl.hidden) exitWalk();
    return;
  }
  if (e.key.toLowerCase() === 't' && !document.querySelector('dialog[open]')) {
    if (tour.running) endTour();
    else startTour();
  }
});

// Bake warm cedar-and-gold interior environment probe & mark page ready
let readyDone = false;
let sceneReadyFlag = false;
const readyPromise = (async () => {
  await Promise.all([materialsReady(), libraryReady(), dressingReady, palace.ready, verseWalkers.ready]);
  sceneReadyFlag = true;
  stage.markShadowsDirty();
  // The Cycles bake (public/walks/bake/palace/) first, then the room probes (render/probes.ts) so each sees its baked
  // room: the cedar hall, the Porch of Pillars and the throne hall each get their own HDR cube, box-projected to the
  // room, swapped in as the camera's zone changes — gold reflects cedar and window light, not the open sky.
  await stage.useBake();
  palace.group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material])
      if (mat instanceof THREE.MeshStandardMaterial && mat.name.startsWith('Interior')) stage.probeMaterials.add(mat);
  });
  // A phone draws the same scene from fewer triangles (phone-lod.ts).
  if (PHONE) { await lighten(scene, camera, stage.statics, palaceOnPhone()); freeCopies(scene); }
  const c = palace.CUBIT;
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0 * c, y0 * c, z0 * c), new THREE.Vector3(x1 * c, y1 * c, z1 * c));
  await stage.addProbes([
    { name: 'cedar hall', zone: 'hall', position: new THREE.Vector3(0, (palace.FOREST_Y / c + 9) * c, -70 * c), box: box(-48.3, 1.2, -94.2, 48.3, 31.2, -45.8), neutral: 0.5 },
    { name: 'porch of pillars', zone: 'porch', position: new THREE.Vector3(0, (palace.PORCH_Y / c + 8) * c, -8 * c), box: box(-23.4, 1.8, -28, 23.4, 23.8, 6.6), neutral: 0.5 },
    { name: 'throne hall', zone: 'throne', position: new THREE.Vector3(0, (palace.THRONE_Y / c + 8) * c, 24 * c), box: box(-18.3, 2.4, 8.2, 18.3, 26.4, 42.2), neutral: 0.5 },
  ]);
  stage.markShadowsDirty();
  await stage.precompile();
  if (PHONE) freePictures(scene, renderer);
  readyDone = true;
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });

let elapsed = 0;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  // Nothing is drawn behind the opaque loading screen: such a frame compiles whatever the half-dressed scene needs on the
  // thread the screen's Cancel and Home need. stage.precompile() does that work in pieces (src/walk/yield.ts).
  if (handover === 'waiting') return;
  if (handover === 'done' && (document.hidden || Boolean(measuresDialog?.open))) return;
  elapsed += dt;
  palace.update(dt, stage.shot ? stage.time : elapsed, camera);
  if (tour.running) {
    const pose = tour.update(dt);
    if (pose) walker.setPose(pose);
    veilFadeEl.style.opacity = String(tour.fade.toFixed(3));
  } else if (!tour.paused) {
    walker.update(dt);
  }
  updateHud();
  stage.render(dt);
  if (handover === 'ready') { handover = 'done'; pageReady(); }
});

function snapshot(): string {
  stage.render(0);
  return canvas.toDataURL('image/png');
}

(globalThis as unknown as Record<string, unknown>).__palace = {
  scene,
  camera,
  renderer,
  walker,
  counts: palace.counts,
  colliders: palace.colliders,
  platforms: palace.platforms,
  // the terrain under a point (scripts/audit-tour.mjs tests the eye against this: it must not include platforms, or a
  // camera walking under the gallery reads as underground)
  floorY: (x: number, z: number) => palace.floorY(x, z),
  // the surface a visitor stands on there, platforms included (the review capture stands its free viewpoints on this)
  standY: (x: number, z: number) => {
    let y = palace.floorY(x, z);
    for (const p of palace.platforms) if (x >= p.min.x && x <= p.max.x && z >= p.min.z && z <= p.max.z) y = Math.max(y, p.max.y);
    return y;
  },
  get CUBIT() {
    return palace.CUBIT;
  },
  get materialsReady() {
    return sceneReadyFlag;
  },
  get ready() {
    return readyDone ? true : readyPromise;
  },
  updateHud,
  tour,
  startTour,
  endTour,
  TOUR: PALACE_TOUR,
  inspectStop,
  rescale: rescaledToCubit,
  snapshot,
  hant,
};
