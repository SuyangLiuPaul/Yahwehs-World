import { HEKHAL_POOL_RADIUS, lampBoxes, LAMP_INTENSITY } from './render/lamp-term.ts';
import { arkTermOf } from './render/ark-term.ts';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { addWalkers } from './render/walkers.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { installCapture } from './capture.ts';
import * as THREE from 'three';
import './style.css';
import { buildTemple } from './temple.ts';
import { pressCloth } from './craft.ts';
import { Walker } from './controls.ts';
import { bindInputUi } from './hud-input.ts';
import { TEMPLE_TOUR } from './temple-tour.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { installUpdateChecker } from '../updates.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { installWalkMeasures } from '../structures/walk-measures.ts';
import { materialsReady as loadMaterials } from './materials.ts';
import { libraryReady } from './library/materials.ts';
import { createStage } from './render/stage.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { addFire, addSmoke } from './render/atmosphere.ts';
import { addAnimals, addBirds } from './render/life.ts';
import { addJerusalemFar } from './terrain/jerusalem.ts';
import { TEMPLE_FRAME } from './jerusalem-terrain.ts';
import { yieldToUI } from './yield.ts';
import { freeCopies, freePictures, lighten } from './phone-lod.ts';
import { templeOnPhone } from './phone-walks.ts';

ruStatic(() => import('./ru-static/temple.ts'));

const CUBIT = 0.445;   // the common cubit; the card feed carries the argument

const canvas = document.getElementById('stage') as HTMLCanvasElement;
// The shared stage (src/walk/render/stage.ts): physical sky and its image light, one sun with cascaded shadows, height
// fog, AgX and the grade — the temple's mid-morning look (spec §2.1: sun 38° from 125°, SE).
const stage = createStage({ canvas, walk: 'temple' });
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;

const { group, colliders, platforms, floorY, counts, veilCanvas, summit, veil, anchors, life, ready } = buildTemple(CUBIT, { time: () => stage.time });
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
scene.add(group);
stage.addStatic(group);
scene.add(life);
stage.addDynamic(life);
stage.onFrame(() => life.update(stage.time, stage.camera));
// Far layers: the same hills to the Mount of Olives and the wilderness ridges, baked into haze-separated cards.
addJerusalemFar(stage, TEMPLE_FRAME, CUBIT);

// Exposure zones (spec §3.2): the eye adapts going in — the porch a little, the hekhal lit by its ten lampstands; the
// oracle deepest, with no light of its own. No fog indoors.
// Zone ev is the eye opening in a darker room (the stage multiplies exposure by 2^ev): positive, and less than the room's
// real drop in light, so an interior still reads darker than the day outside. The spec's "−1.6 stops" is that drop.
const inHouse = (p: THREE.Vector3) => Math.abs(p.z) < CUBIT * 10 && p.y < CUBIT * 30;
stage.setZones([
  { name: 'oracle', ev: 0.05, bake: 1, sunless: true, fog: false, env: 0.15, test: (p) => inHouse(p) && p.x < CUBIT * -10 && p.x > CUBIT * -30 },
  { name: 'hekhal', ev: 0.4, bake: 1, sunless: true, fog: false, env: 0.15, test: (p) => inHouse(p) && p.x >= CUBIT * -10 && p.x < CUBIT * 30 },
  { name: 'porch', ev: 0.2, test: (p) => inHouse(p) && p.x >= CUBIT * 30 && p.x < CUBIT * 40 },
  { name: 'court', ev: 0 },
]);

// The altar's fire (2 Chr 4:1; Lev 6:13) and its smoke drifting across the morning sun; embers.
addFire(stage, { position: anchors.altarFire, onLogs: true, size: 1.4, intensity: 14, distance: 16, name: 'Altar fire' });
addSmoke(stage, { sources: [anchors.altarFire.clone().add(new THREE.Vector3(0, 0.8, 0))], height: 3.5, puffs: 16, width: 1.8, opacity: 0.14, shear: [-0.7, 0.25], speed: 0.6 });
// Shaft volumes are off in every walk for 1.0 (owner's ruling 2026-11-23: no light-beam forms anywhere); the sun patches
// on floors and walls through the real openings are the shadows' own work and stay.
// The house's real openings, registered for the sun-patch test (scripts/walk-sunpatch.mjs).
{
  const d = anchors.hekhalDoor;
  stage.registerOpening('hekhal door', [new THREE.Vector3(d.x, 0.15, -d.w / 2), new THREE.Vector3(d.x, 0.15, d.w / 2), new THREE.Vector3(d.x, d.h, d.w / 2), new THREE.Vector3(d.x, d.h, -d.w / 2)]);
  const w = anchors.windows;
  for (const side of [-1, 1]) for (let i = 0; i < w.n; i++) {
    const cx = w.rearX + (i + 0.5) * w.pitch;
    if (cx < anchors.oracleFront) continue;
    const zi = side * (w.z - CUBIT);   // the inner face, where the light leaves the reveal for the room
    stage.registerOpening(`window ${side < 0 ? 'S' : 'N'}${i + 1}`, [new THREE.Vector3(cx - w.w / 2, w.y0, zi), new THREE.Vector3(cx + w.w / 2, w.y0, zi), new THREE.Vector3(cx + w.w / 2, w.y0 + w.h, zi), new THREE.Vector3(cx - w.w / 2, w.y0 + w.h, zi)]);
  }
}
// Lampstand anchors are real oil-lamp locations, outside the oracle. Cycles casts their
// shadows through the veil; shadowless runtime points used to light the rear wall.
for (const position of anchors.lampstands) stage.bakeLamps.push({ position, intensity: 1.8, color: new THREE.Color('#fff0d2') });
{ const { zone, keepOut } = lampBoxes('temple', CUBIT); stage.setLampTerm({ lamps: anchors.lampstands.map((p) => p.clone()), intensity: LAMP_INTENSITY.temple, zone, keepOut, contacts: anchors.contacts, figureFeet: anchors.figureFeet, poolRadius: HEKHAL_POOL_RADIUS, figureReach: .30 * CUBIT, flameOffsets: anchors.flameOffsets, incense: anchors.incense, wisps: anchors.wisps, floorTop: CUBIT * 0.15 + 0.05 }); }
// and the chest sits on its floor and its panels part by relief (render/ark-term.ts): two darkening terms, no light, no lamp weight.
stage.setArkTerm(arkTermOf(group, CUBIT));
// Incense haze at the golden altar before the oracle (2 Chr 2:4).
// The low, normal-blended wisps live in temple.ts; no luminous incense particles.
// Ambient life (spec §3.2 SHOULD): doves along the court wall and the porch cornice, swallows over the roof, sheep and a
// donkey outside the court gate on the road up.
addBirds(stage, { kind: 'dove', count: 5, centre: new THREE.Vector3(CUBIT * 20, 0, 0), radius: CUBIT * 70, height: CUBIT * 12 });
addBirds(stage, { kind: 'swallow', count: 7, centre: new THREE.Vector3(0, 0, 0), radius: CUBIT * 60, height: CUBIT * 42 });
const dressingJobs: Promise<unknown>[] = [life.ready];
dressingJobs.push(addAnimals(stage, {
  url: '/walks/assets/oga-sheep.glb', height: 0.85, tint: '#cfc6b2', tintAmount: 0.6, ground: floorY, name: 'Sheep',
  spots: Array.from({ length: 6 }, (_, i) => ({ x: CUBIT * (90 + Math.sin(i * 2.1) * 6), z: CUBIT * (-62 - i * 3.2 + Math.cos(i * 1.4) * 3), yaw: i * 1.1 })),
}));
dressingJobs.push(addAnimals(stage, {
  url: '/walks/assets/qt-donkey.glb', height: 1.3, tint: '#8a7a68', tintAmount: 0.2, ground: floorY, name: 'Donkey',
  clips: ['Idle', 'Eating'], spots: [{ x: CUBIT * 98, z: CUBIT * -72, yaw: 2.4 }],
}));

dressingJobs.push(addWalkers(stage, { cubit: () => CUBIT, ground: (x, z) => Math.abs(x) < summit.halfX && Math.abs(z) < summit.halfZ ? 0 : floorY(x, z),   // on the paving, not in it
  colliders: () => colliders, touring: () => !!tour?.running }).ready);

const materialsReady = loadMaterials();
let toRooms: (() => void) | null = null;
const sceneReady = Promise.all([materialsReady, ready, ...dressingJobs]).then(async ([ok]) => {
  const libraryOk = await libraryReady();
  document.body.dataset.materials = ok && libraryOk ? 'ready' : 'fallback';
  stage.markShadowsDirty();
  // The Cycles bake (public/walks/bake/temple/) before the room probe, so the probe sees the baked room.
  await stage.useBake();
  // the hekhal's own reflection probe, captured without the sky, twice so the gold sees lit gold (stage.ts)
  const materials = new Set<THREE.MeshStandardMaterial>();
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (m instanceof THREE.MeshStandardMaterial && m.name.startsWith('Interior ')) materials.add(m);
      if (m instanceof THREE.MeshStandardMaterial && m.name.includes('gold')) materials.add(m);
    }
  });
  materials.forEach((m) => stage.probeMaterials.add(m));
  // A phone draws the same scene from fewer triangles (phone-lod.ts).
  if (stage.tier === 'phone') { toRooms = await lighten(scene, camera, stage.statics, templeOnPhone(CUBIT, anchors.lampstands)); freeCopies(scene); }
  // the house's two rooms each get their own probe (render/probes.ts), box-projected to the room
  {
    const box = (x0: number, x1: number, h: number) => new THREE.Box3(new THREE.Vector3(CUBIT * x0, 0, CUBIT * -10), new THREE.Vector3(CUBIT * x1, CUBIT * h, CUBIT * 10));
    await stage.addProbes([
      { name: 'hekhal', zone: 'hekhal', position: new THREE.Vector3(CUBIT * 8, CUBIT * 9, 0), box: box(-10, 30, 30), neutral: 0.7, gold: { floor: .36, ceiling: .50, west: .85, east: .70, joint: CUBIT * 2.5 } }   /* gold on every side; panelled walls, doors at the ends */,
      { name: 'oracle', zone: 'oracle', position: new THREE.Vector3(CUBIT * -20, CUBIT * 9, 0), box: box(-30, -10, 20), neutral: 0.7,
        // Every surface of this room is overlaid with gold, the floor included (1 Kgs 6:20-22, 30), but it is dim gold: seen a second time, in the wall,
        // floor and covering come back deeper than the wall itself. That difference is what makes the metal read as metal; at .88 and .92 (2026-12-26)
        // everything was one ochre. Too much of it (.36 and .50) leaves a bright band round the ark at eye height, which the picture gate reads as a halo,
        // so the walls also hold back what two of them give each other in a corner (METAL.innerWall). Shares of the room's own wall: nothing here emits.
        gold: { floor: .38, ceiling: .64, west: 1, east: .70, joint: CUBIT * 2.5 } },
    ]);
  }
  if (toRooms) stage.onFrame(toRooms);
  await stage.precompile();
  if (stage.tier === 'phone') freePictures(scene, renderer);
  document.body.dataset.reflections = 'ready';
  return ok;
});
stage.waitFor(sceneReady);

// Three milestones before this page is anything: the geometry is written, the
// materials are painted, the first frame is drawn.
loadingSteps(3);
loadingStep();
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void sceneReady.then(() => { loadingStep(); handover = 'ready'; });
const ui = installTourUi({
  stage,
  title: { en: "Solomon's temple", zh: '所罗门的圣殿', ru: 'Храм Соломона' },
  sound: {
    bed: '/walks/sound/temple.m4a',
    sources: [{ url: '/walks/sound/fire.m4a', position: anchors.altarFire.clone(), radius: 14, gain: 0.8 }],
  },
});

const walker = new Walker(camera, canvas, colliders, { platforms, floorY });
scene.add(walker.yaw);
// Inside the gate and north of the axis, looking at the porch. One place,
// named once: the free walk starts here and every handover from the tour
// comes back here.
//
// NOT on the axis, which is where it used to be. The bronze altar is twenty
// cubits square and stands in the court directly before the house, so a
// visitor set down on the centre line opens their eyes two cubits from a wall
// of bronze and sees nothing else at all. Off the corner of the altar, the
// first frame is the porch, the two pillars and the house behind them.
const SPAWN = { x: CUBIT * 64, z: CUBIT * 27, facing: Math.atan2(30, 27) };
const spawn = () => walker.moveTo(SPAWN.x, SPAWN.z, SPAWN.facing);
spawn();

// Where the visitor is, now that "where" includes how high. The first two
// entries are places the walk could not reach at all before this pass.
const ZONES: { test: (x: number, z: number, y: number) => boolean; zh: string; en: string; ru: string; ref: string }[] = [
  { zh: '旁屋顶上', en: 'On the roof of the side chambers', ru: 'На крыше боковых пристроек', ref: '王上 6:6、6:8 · 1 Kgs 6:6, 6:8',
    test: (_x, _z, y) => y > CUBIT * 13 },
  { zh: '铜坛上', en: 'On the bronze altar', ru: 'На медном жертвеннике', ref: '代下 4:1；出 20:26 · 2 Chr 4:1; Ex 20:26',
    test: (x, z, y) => y > CUBIT * 8 && Math.abs(x - CUBIT * 61) < CUBIT * 12 && Math.abs(z) < CUBIT * 12 },
  { zh: '至圣所', en: 'The most holy place', ru: 'Святое святых', ref: '王上 6:16–20 · 1 Kgs 6:16–20',
    test: (x, z) => x < CUBIT * -10 && x > CUBIT * -30 && Math.abs(z) < CUBIT * 10 },
  { zh: '圣所', en: 'The holy place', ru: 'Святилище', ref: '王上 6:17 · 1 Kgs 6:17',
    test: (x, z) => x < CUBIT * 30 && x >= CUBIT * -10 && Math.abs(z) < CUBIT * 10 },
  { zh: '廊', en: 'The porch', ru: 'Притвор', ref: '王上 6:3 · 1 Kgs 6:3',
    test: (x, z) => x >= CUBIT * 30 && x < CUBIT * 42 && Math.abs(z) < CUBIT * 10 },
  { zh: '铜坛前', en: 'By the bronze altar', ru: 'У медного жертвенника', ref: '代下 4:1 · 2 Chr 4:1',
    test: (x, z) => x > CUBIT * 48 && Math.abs(z) < CUBIT * 12 && Math.abs(x - CUBIT * 60) < CUBIT * 12 },
  { zh: '铜海旁', en: 'By the molten sea', ru: 'У медного моря', ref: '王上 7:23 · 1 Kgs 7:23',
    test: (x, z) => z < CUBIT * -12 && x > CUBIT * 40 },
  { zh: '院内', en: 'In the court', ru: 'Во дворе', ref: '王上 6:36 · 1 Kgs 6:36',
    test: (x, z) => Math.abs(x) < CUBIT * 55 && Math.abs(z) < CUBIT * 28 },
];

const gateEl = document.getElementById('gate')!;
const film = document.querySelector<HTMLVideoElement>('#gate-film video');
function setGate(visible: boolean) {
  gateEl.classList.toggle('hidden', !visible);
  if (!film) return;
  if (visible) void film.play().catch(() => { /* no clip on this gate yet */ });
  else film.pause();
}
const hud = document.getElementById('hud')!;
const whereEl = document.getElementById('where')!;
const verseEl = document.getElementById('verse')!;

// Every line is a number the text gives and the builder counted while
// building. There is no "39 side chambers" here any more: 6:5–10 count
// storeys, not rooms, and a tally that says more than the verse is a claim.
const TALLY: [number, string, string, string, string][] = [
  [counts.pillars, 'bronze pillars', '铜柱', '王上 7:15 · 1 Kgs 7:15', 'медные столбы'],
  [counts.pomegranates, 'pomegranates on the two capitals', '两柱顶的石榴', '王上 7:42 · 1 Kgs 7:42', 'гранатовые яблоки на двух венцах'],
  [counts.oxen, 'oxen under the sea', '铜海下的牛', '王上 7:25 · 1 Kgs 7:25', 'волы под морем'],
  [counts.gourds, 'gourds cast under its brim', '海边的野瓜', '王上 7:24 · 1 Kgs 7:24', 'огурцы под краем моря'],
  [counts.lavers, 'lavers on wheeled bases', '盆座与盆', '王上 7:38 · 1 Kgs 7:38', 'умывальницы на колёсных подставах'],
  [counts.lampstands, 'lampstands of gold', '金灯台', '王上 7:49 · 1 Kgs 7:49', 'золотые светильники'],
  [counts.tables, 'tables', '桌子', '代下 4:8 · 2 Chr 4:8', 'столы'],
  [counts.cherubim, 'cherubim in the oracle', '至圣所基路伯', '王上 6:23 · 1 Kgs 6:23', 'херувимы в давире'],
  [counts.storeys, 'storeys of side chambers', '旁屋层数', '王上 6:6 · 1 Kgs 6:6', 'ярусы боковых пристроек'],
];
function renderTally() {
  document.getElementById('tally')!.innerHTML = TALLY
    .map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`)
    .join('');
}

// The stick, the run and jump buttons and the key legend — all of them
// following the walker's observed input mode rather than a guess at the
// device. See src/walk/hud-input.ts.
bindInputUi(walker);
const touchOnly = Walker.touchOnly;
document.getElementById('enter')!.addEventListener('click', () => {
  // A device with no pointer lock cannot be asked for one: it fails silently
  // and the visitor never gets past the gate.
  if (touchOnly || walker.inputMode === 'touch') walker.enterTouch(); else canvas.click();
});
setGate(true);

walker.onLockChange = (locked) => {
  setGate(!locked);
  hud.hidden = !locked;
  if (locked && !tour?.running) ui.free();
};

// Plan viewBox maps the court extent (110 × 56 cubits plus margin).
const you = document.getElementById('p-you')!;
const PLAN = { x0: 1, y0: 1, w: 130, h: 72 };
const COURT_L = CUBIT * 110, COURT_W = CUBIT * 56;

let tour: Tour | undefined;
const guide = prepareGuide({ stage, walk: 'temple', stops: TEMPLE_TOUR, cubit: () => CUBIT, colliders: () => colliders });
const tourBar = document.getElementById('tour-bar')!;
const tourFill = tourBar.querySelector('i') as HTMLElement;
const tourToggle = document.getElementById('tour-toggle')!;
const stopSelect = document.getElementById('tour-stop') as HTMLSelectElement;
const veilFade = document.getElementById('view-transition')!;

// Crossing into the most holy place was a dissolve to near-black, and then a
// picture of cloth faded over the screen. Both are what a SCENE CHANGE looks
// like; neither is what a curtain looks like. The camera now goes through the
// cloth itself: it slows to a walk, the weave fills the lens, the veil gives
// where the lens presses into it and springs back once the camera is through.
// The cloth does not part — 幔子 is a barrier the text keeps shut (Lev 16:2),
// and a curtain that opens by itself for a visitor says something the text
// does not.
//
// veilCanvas is still the fallback tint for the instant the lens is inside the
// weave, where a polygon cannot be drawn at all.
let veilUrl = '';
let pressed = false;
function crossVeil(fade: number) {
  const depth = 0.42 * Math.exp(-(((walker.position.x - veil.x) / 0.55) ** 2));
  // The panel's own across-axis runs opposite the world's z, so the point of
  // contact is −z.
  pressCloth(veil.group, walker.position.y, -walker.position.z, depth);
  pressed = depth > 0.002;
  if (!veilUrl) {
    veilUrl = veilCanvas.toDataURL('image/png');
    veilFade.style.backgroundImage = `url(${veilUrl})`;
    veilFade.style.backgroundColor = '#241c3d';
    veilFade.style.backgroundSize = '260%';
    veilFade.style.backgroundPosition = 'center';
  }
  // Only while the lens is actually inside the cloth, and never to black.
  veilFade.style.opacity = String(Math.max(0, 1 - Math.abs(walker.position.x - veil.x) / 0.12) * 0.9 * fade);
}
function releaseVeil() {
  if (pressed) { pressCloth(veil.group, 0, 0, 0); pressed = false; }
  veilFade.style.opacity = '0';
}

let tourCaption: { zh: string; en: string; ru?: string; ref: string } | null = null;

guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i, total) => {
    tourCaption = stop;
    whereEl.textContent = t(stop.en, stop.zh, stop.ru);
    verseEl.textContent = refFor(stop.ref);
    tourFill.style.width = `${((i + 1) / total * 100).toFixed(0)}%`;
    lastZone = '__tour';
    stopSelect.value = String(i);
    ui.stop(stop, i);
    stage.setZone(stop.zone ?? null);
  };
  ui.connect(part, { id: 'temple', tour, count: TEMPLE_TOUR.length, inspectStop, endTour, startTour });

  // A tap pauses the tour; walking takes it over where a person could stand (takeover.ts).
  part.installTakeover({ walker, tour, stops: TEMPLE_TOUR, holding: () => !!tourCaption, canStand: onSummit, endTour });
  installCapture({ tour, stops: TEMPLE_TOUR, camera, scene, walker, inspectStop, setZone: z=>stage.setZone(z) });
});

function startTour() {
  if (!tour) return guide.run(startTour);
  setGate(false);
  hud.hidden = false;
  tourBar.hidden = false;
  tourToggle.hidden = false;
  tourToggle.textContent = '❚❚';
  tourToggle.setAttribute('aria-label', t('Pause tour', '暂停导览', 'Приостановить экскурсию'));
  const first = TEMPLE_TOUR[0]!;
  walker.moveTo(first.x * CUBIT, first.z * CUBIT,
    Math.atan2(-(first.at.x - first.x), -(first.at.z - first.z)));
  ui.start();
  tour.start(walker.pose);
}
/** A tour can end in the air, or over the side of the mountain. Handing the
 *  visitor back a camera in either place is not a handover: the owner took
 *  control at the closing stop, was set down on the north slope under a scarp
 *  too steep to climb, and was stuck there. The rule is now about the ground
 *  under them rather than about which stop the tour happened to end on —
 *  anyone who is not standing on the paved summit is returned to the gate. */
function onSummit() {
  const { x, y, z } = walker.position;
  // the oracle is looked into, not walked from (Lev 16:2): a tour that ends there hands back at the gate
  const oracle = x < CUBIT * -10 && x > CUBIT * -30 && Math.abs(z) < CUBIT * 10;
  return !oracle && Math.abs(x) < summit.halfX && Math.abs(z) < summit.halfZ && y < 4;
}
function landIfAirborne() {
  if (onSummit()) return;
  spawn();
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
    tour.pause(); tourToggle.textContent = '▶';
    tourToggle.setAttribute('aria-label', t('Resume tour', '继续导览', 'Продолжить экскурсию'));
  } else if (tour?.paused) {
    tour.resume(); tourToggle.textContent = '❚❚';
    tourToggle.setAttribute('aria-label', t('Pause tour', '暂停导览', 'Приостановить экскурсию'));
  } else startTour();
});
function inspectStop(index: number) {
  if (!tour) return guide.run(() => inspectStop(index));
  // Jumping to a stop is a tour action: the gate must not sit over the view.
  setGate(false);
  hud.hidden = false;
  tourBar.hidden = false;
  tour.pause(); walker.setPose(tour.goTo(index)); tourToggle.hidden = false;
  tourToggle.textContent = '▶';
  tourToggle.setAttribute('aria-label', t('Resume tour', '继续导览', 'Продолжить экскурсию'));
}
stopSelect.addEventListener('change', () => inspectStop(Number(stopSelect.value)));
document.getElementById('tour-prev')!.addEventListener('click', () => guide.run(() => inspectStop(tour!.currentIndex - 1)));
function exitWalk() { endTour(); walker.exit(); setGate(true); hud.hidden = true; }
document.getElementById('walk-exit')!.addEventListener('click', exitWalk);
// Esc closes whichever dialog is over the walk before it means "leave the
// walk" — otherwise closing the Measures panel also exited the building.
addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || document.querySelector('dialog[open]')) return;
  exitWalk();
});
document.getElementById('model-info')!.addEventListener('click', () => {
  if (tour?.running) { tour.pause(); tourToggle.textContent = '▶'; }
  (document.getElementById('assumptions') as HTMLDialogElement).showModal();
});

// The measurements this walk was generated from, as the cards that used to be
// a page of their own. Which cards belong here is decided in specs.ts by where
// the thing physically stands, not by a list kept on this page.
installWalkMeasures({
  walk: 'temple',
  dialog: document.getElementById('measures-panel') as HTMLDialogElement,
  openers: [document.getElementById('measures'), document.getElementById('gate-measures')],
  beforeOpen: () => { if (tour?.running) { tour.pause(); tourToggle.textContent = '▶'; } },
});

let lastZone = '';
function updateHud() {
  const { x, z } = walker.position;
  const u = (x + COURT_L / 2) / COURT_L;
  const v = (COURT_W / 2 - z) / COURT_W;   // north, +z here (compass.ts), at the top
  you.setAttribute('cx', String(PLAN.x0 + PLAN.w * Math.max(-0.12, Math.min(1.12, u))));
  you.setAttribute('cy', String(PLAN.y0 + PLAN.h * Math.max(-0.12, Math.min(1.12, v))));
  if (tourCaption) return;

  const zone = ZONES.find((zn) => zn.test(x, z, walker.position.y - 1.65));
  const name = zone ? t(zone.en, zone.zh, zone.ru) : t('In the court', '院内', 'Во дворе');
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
  stopSelect.replaceChildren(...TEMPLE_TOUR.map((s, i) => {
    const option = document.createElement('option');
    option.value = String(i);
    option.textContent = `${i + 1} / ${TEMPLE_TOUR.length} · ${t(s.en, s.zh, s.ru)}`;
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

const measuresDialog = document.getElementById('measures-panel') as HTMLDialogElement | null;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  // Nothing is drawn behind the opaque loading screen: such a frame compiles whatever the half-dressed scene needs on the
  // thread the screen's Cancel and Home need. stage.precompile() does that work in pieces (src/walk/yield.ts).
  if (handover === 'waiting') return;
  if (handover === 'done' && (document.hidden || Boolean(measuresDialog?.open))) return;
  const pose = tour?.update(dt);
  // A paused tour still owns the camera. Without this the walker's own
  // physics ran under a posed camera, and every stop above head height fell
  // out of the sky the moment the tour was paused — which is also how the
  // aerial views were first photographed from the floor.
  if (pose) walker.setPose(pose); else if (!tour?.paused) walker.update(dt);
  const fade = tour?.fade ?? 0;
  if (tour?.crossing === 'veil') crossVeil(fade);
  else { veilFade.style.opacity = String(fade); releaseVeil(); }
  updateHud();
  stage.render(dt);
  // The loading screen comes off when there is something behind it: after the
  // materials and the generated figures have arrived AND one frame has
  // actually been drawn with them. Handing over at the promise alone shows an
  // empty frame for a moment, which is the thing this is here to prevent.
  if (handover === 'ready') { handover = 'done'; pageReady(); stage.pictureDrawn(); }
});

if (import.meta.env.DEV) {
  (globalThis as unknown as Record<string, unknown>).__temple = {
    scene, camera, renderer, walker, counts, colliders, platforms, floorY, CUBIT, updateHud,
    veilX: veil.x,
    get tour() { return tour; }, startTour, endTour, TOUR: TEMPLE_TOUR, ready, materialsReady: sceneReady, inspectStop,
    snapshot(w = 1400, h = 900) {
      const prev = { w: renderer.domElement.width, h: renderer.domElement.height };
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      walker.yaw.updateMatrixWorld(true);
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL('image/png');
      renderer.setSize(prev.w, prev.h, false);
      return url;
    },
  };
}
