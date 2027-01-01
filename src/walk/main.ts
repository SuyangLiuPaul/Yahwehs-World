import { lampBoxes, LAMP_INTENSITY } from './render/lamp-term.ts';
import { arkTermOf } from './render/ark-term.ts';
import { prepareGuide } from './guide-loader.ts';
import type { Tour } from './tour.ts';
import { onRussianReady, ruStatic } from './ru-static/load.ts';
import { installCapture } from './capture.ts';
import * as THREE from 'three';
import './style.css';
import { buildTabernacle } from './tabernacle.ts';
import { Walker } from './controls.ts';
import { createStage } from './render/stage.ts';
import { addWalkers } from './render/walkers.ts';
import { installTourUi, refFor } from './ui/tour-ui.ts';
import { buildSinai } from './terrain/sinai.ts';
import { buildCamp } from './tabernacle-camp.ts';
import { addFire, addMotes, addSmoke } from './render/atmosphere.ts';
import { addAnimals, addBirds, conformModel, loadModel } from './render/life.ts';
import { sinaiRunnel } from './terrain/sinai.ts';
import { loadNamed, place } from './figures.ts';
import { pressCloth } from './craft.ts';
import { freeCopies, freePictures, lighten } from './phone-lod.ts';
import { tabernacleOnPhone } from './phone-walks.ts';
import { bindInputUi } from './hud-input.ts';
import { TOUR } from './tour.ts';
import { applyStatic, bindSwitch, onLocale, t } from '../locale.ts';
import { installUpdateChecker } from '../updates.ts';
import { installSiteMenu, loadingStep, loadingSteps, pageReady } from '../site-shell.ts';
import { installWalkMeasures } from '../structures/walk-measures.ts';
import { materialsReady as loadMaterials } from './materials.ts';
import { libraryReady } from './library/materials.ts';
import { yieldToUI } from './yield.ts';
import { addStopPeople, figureBoxes } from './stop-people.ts';

ruStatic(() => import('./ru-static/tabernacle.ts'));

const CUBIT = 0.445;   // the common cubit; the card feed carries the argument

const canvas = document.getElementById('stage') as HTMLCanvasElement;
// The shared stage (src/walk/render/stage.ts): renderer, physical sky and its image light, one sun with cascaded
// shadows, height fog, AgX and the grade — the morning rig of the walks spec §2.1 (sun 20° from 105°, E-SE).
const stage = createStage({ canvas, walk: 'tabernacle' });
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;

const { group, colliders, counts, ready, veil, update, anchors } = buildTabernacle(CUBIT);
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
scene.add(group);
stage.addStatic(group);
// The Sinai plain kit: dead level under the court and its approach; paths worn gate → altar → laver → door and out
// along the approach; darker dirt where the fence and the tent meet the ground.
const HX = CUBIT * 50, HZ = CUBIT * 25;
const segDist = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const PATH: [number, number, number, number, number][] = [   // ax, az, bx, bz, half-width (m)
  // (the last leg, laver → door, read as a brown box on the ground before the tent: art review B5)
  [-5*CUBIT, 0, -28*CUBIT, 0, .55],
  [HX + 40, 0, HX - 0.5, 0, 1.6], [HX, 0, CUBIT * 28, 0, 1.4], [CUBIT * 28, 0, CUBIT * 14, 0, 1.1],
];
const sinai = buildSinai(stage, {
  level: (x, z) => (Math.abs(x) < HX + 4 && Math.abs(z) < HZ + 4) || (x > 0 && x < HX + 30 && Math.abs(z) < 6),
  masks: {
    path: (x, z) => Math.max(0, ...PATH.map(([ax, az, bx, bz, w]) => 1 - THREE.MathUtils.smoothstep(segDist(x, z, ax, az, bx, bz), w * 0.5, w * 1.4))),
    dirt: (x, z) => {
      const fence = Math.min(Math.abs(Math.abs(x) - HX) + Math.max(0, Math.abs(z) - HZ), Math.abs(Math.abs(z) - HZ) + Math.max(0, Math.abs(x) - HX));
      const tent = Math.min(Math.abs(Math.abs(z) - CUBIT * 5) + Math.max(0, Math.abs(x + CUBIT * 20) - CUBIT * 15), 99);
      return Math.max(1 - THREE.MathUtils.smoothstep(fence, 0.15, 0.6), 0.8 * (1 - THREE.MathUtils.smoothstep(tent, 0.2, 0.8)));
    },
  },
});
// Exposure zones (spec §2.1, §3.1 item 6): the eye adapts on entering the tent — the holy place sits 1.3 stops
// under the court, lit only by its lamps; the most holy place deeper still. Fog is off indoors.
const inTent = (p: THREE.Vector3) => p.x < CUBIT * -5 && p.x > CUBIT * -35 && Math.abs(p.z) < CUBIT * 5 && p.y < CUBIT * 10;
stage.setZones([
  // ev is the eye opening in the darker room (exposure × 2^ev): positive and less than the room's real drop in light
  { name: 'most-holy', ev: 1.0, bake: 1.5, fog: false, env: 0.15, sunless: true, test: (p) => inTent(p) && p.x < CUBIT * -25 },
  { name: 'holy', ev: 0.40, fog: false, env: 0.15, sunless: true, test: inTent },
  { name: 'court', ev: 0 },
]);

// The camp (illustrative, Num 2–3; ruling 9: plain tents, no emblems) and the life of a morning in it.
buildCamp(stage, { cubit: CUBIT, ground: sinai.heightAt, court: { hx: HX, hz: HZ } });
// Each court pillar's bronze socket sits in a scuffed ring of disturbed gravel (spec §3.1 item 3).
{
  const ring = new THREE.InstancedMesh(new THREE.RingGeometry(0.1, 0.42, 20), new THREE.MeshStandardMaterial({
    color: 0x6b5a48, roughness: 1, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'Socket scuff (decal)' }), anchors.sockets.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  anchors.sockets.forEach((p, i) => { m.compose(new THREE.Vector3(p.x, 0.008, p.z), q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.85 + (i % 5) * 0.06)); ring.setMatrixAt(i, m); });
  ring.userData.noCast = true; ring.castShadow = false; ring.receiveShadow = true;
  scene.add(ring);
}
// Broom and saltbush along the dry runnels 80–150 m out (spec §3.1 SHOULD; CC0 shrub models toned grey-green).
const dressingJobs: Promise<unknown>[] = [];
dressingJobs.push((async () => {
  try {
    const src = await loadModel('/walks/assets/ph-shrub_04.glb');
    const r = stage.rng('shrubs');
    const spots: THREE.Vector3[] = [];
    for (let i = 0; spots.length < 90 && i < 6000; i++) {
      const a = r() * Math.PI * 2, d = 80 + r() * 70, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (sinaiRunnel(x, z) > 0.55) spots.push(new THREE.Vector3(x, sinai.heightAt(x, z), z));
    }
    src.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material as THREE.Material, spots.length);
      conformModel(inst, '#7d8466', 0.45);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion();
      spots.forEach((p, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28); m.compose(p, q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.6 + r() * 0.7)); inst.setMatrixAt(i, m); });
      inst.castShadow = true; inst.name = 'Shrubs along the runnels';
      scene.add(inst);
    });
    stage.markShadowsDirty();
  } catch { /* optional dressing */ }
})());
// The altar's fire, low and real (27:1–8 gives a fire on it; Lev 6:13 keeps it burning), and its smoke going straight
// up in the still morning air, shearing a little with height; embers; scuffed ground already under it.
addFire(stage, { position: anchors.altarFire, onLogs: true, size: 0.75, intensity: 9, distance: 10, name: 'Altar fire' });
addSmoke(stage, { sources: [anchors.altarFire.clone().add(new THREE.Vector3(0, 0.6, 0))], height: 3, puffs: 14, width: 1.3, opacity: 0.14, shear: [-0.65, 0.2], speed: 0.55 });
// The seven lamps' light is in the bake (the bake has no other local light): the holy place's bounce, its gold and the
// room probe are lamplit, and a little reaches past the veil.
stage.bakeLamps.push({ position: anchors.lampstand.clone(), intensity: 9, color: new THREE.Color('#ffdcaa') });
// and the same lamp lights the room live (render/lamp-term.ts): zero in the most holy place and on the veil, by construction.
{ const { zone, keepOut } = lampBoxes('tabernacle', CUBIT); stage.setLampTerm({ lamps: [anchors.lampstand.clone()], intensity: LAMP_INTENSITY.tabernacle, zone, keepOut, contacts: anchors.contacts, incense: anchors.incense, wisps: anchors.wisps, floorTop: 0.08 }); }
// and the chest sits on its floor and its panels part by relief (render/ark-term.ts): two darkening terms, no light, no lamp weight.
stage.setArkTerm(arkTermOf(group, CUBIT));
// Incense before the veil: slow wisps (Ex 30:7–8).
// The sun's sliver through the parted door screen, with the dust it shows (a real gap, the real sun).
// Shaft volumes are off in every walk for 1.0 (owner's ruling 2026-11-23: no light-beam forms anywhere); the sun patches
// on floors and walls through the real openings are the shadows' own work and stay.
// The door's parted gap is registered for the sun-patch test (scripts/walk-sunpatch.mjs).
stage.registerOpening('tent door', anchors.door);
// Low dust kicked up in the court where people walk.
addMotes(stage, { kind: 'dust', centre: new THREE.Vector3(CUBIT * 24, 0.6, 0), size: new THREE.Vector3(CUBIT * 40, 1.2, CUBIT * 18), count: 60 });
// Ambient life: a flock grazing by the Levite tents with its shepherd's dog-less quiet; a donkey tethered by a tent;
// a raven far overhead; doves over the court.
dressingJobs.push(addAnimals(stage, {
  url: '/walks/assets/oga-sheep.glb', height: 0.85, tint: '#cfc6b2', tintAmount: 0.6, ground: sinai.heightAt, name: 'Flock',
  spots: Array.from({ length: 11 }, (_, i) => ({ x: -HX - CUBIT * 18 + Math.sin(i * 2.3) * 7, z: HZ + CUBIT * 30 + Math.cos(i * 1.7) * 6, yaw: i * 1.3 })),
}));
dressingJobs.push(addAnimals(stage, {
  url: '/walks/assets/qt-donkey.glb', height: 1.3, tint: '#8a7a68', tintAmount: 0.2, ground: sinai.heightAt, name: 'Donkey',
  clips: ['Idle', 'Eating'], spots: [{ x: HX + CUBIT * 62, z: -HZ - CUBIT * 58, yaw: 0.6 }],
}));
addBirds(stage, { kind: 'raven', count: 1, centre: new THREE.Vector3(0, 0, 0), radius: 120, height: 70 });
addBirds(stage, { kind: 'dove', count: 4, centre: new THREE.Vector3(CUBIT * 10, 0, 0), radius: 45, height: 16 });
// The formerly static priests and family now patrol; their animals remain at the gate.
// Outside the gate (stop 2): a man and a woman with a priest, waiting where the court's entrance is, so the stop is not two animals
const figures: THREE.Box3[] = []; // who stands before the gate: solid for the walker (below, once everyone has arrived)
dressingJobs.push(addStopPeople(stage, (x, z) => sinai.heightAt(x, z), [
  { cam: [74 * CUBIT, 0], at: [50 * CUBIT, 0], people: [[6.4, -2.6, 'man'], [7.2, .8, 'woman'], [8.4, 3.4, 'priest']] },
]).then((people) => figures.push(...figureBoxes(people))));
dressingJobs.push(addWalkers(stage, { cubit: () => CUBIT, ground: (x,z) => sinai.heightAt(x,z), colliders: () => colliders, touring: () => !!tour?.running }).ready);
dressingJobs.push((async () => {
  const [lamb, goat] = await Promise.all([loadNamed('lamb'), loadNamed('goat')]);
  const animals = new THREE.Group(); animals.name = 'Animals at the gate';
  animals.add(place(lamb, CUBIT * 57.2, 0, CUBIT * .6, -Math.PI / 2));
  animals.add(place(goat, CUBIT * 59.8, 0, CUBIT * -5.2, -Math.PI / 2, 1));
  animals.traverse(o => { o.userData.dynamic = true; });
  scene.add(animals); stage.addDynamic(animals); stage.markShadowsDirty();
  figures.push(...figureBoxes(animals));
})());

// A single static local reflection probe stops indoor gold reflecting the
// open desert sky as if the tent had no walls. Never refreshed while walking.
const materialsReady=loadMaterials();
let toRooms: (() => void) | null = null;
const sceneReady=Promise.all([materialsReady,ready,libraryReady(),sinai.ready,...dressingJobs]).then(async ([ok])=>{
  document.body.dataset.materials=ok?'ready':'fallback';
  stage.markShadowsDirty();
  // The Cycles bake (public/walks/bake/tabernacle/) before the room probe, so the probe sees the baked room.
  await stage.useBake();
  // The door pillars' gilding: the library's roughness map scales the roughness down to a near mirror, and with the
  // morning sun straight behind a visitor at the court each pillar showed a crisp neon line. A flat, rough sheen instead.
  scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.name === 'Door-pillar gold') { m.roughnessMap = null; m.roughness = 0.62; m.needsUpdate = true; } });
  // A phone draws the same scene from fewer triangles (phone-lod.ts).
  if (stage.tier === 'phone') { toRooms = await lighten(scene, camera, stage.statics, tabernacleOnPhone(CUBIT)); freeCopies(scene); }
  // the tent's two rooms each get their own probe (render/probes.ts), box-projected to the room: gold reflects the
  // lamplit room it stands in
  {
    const box = (x0: number, x1: number) => new THREE.Box3(new THREE.Vector3(CUBIT * x0, 0, CUBIT * -5), new THREE.Vector3(CUBIT * x1, CUBIT * 10, CUBIT * 5));
    group.traverse((o) => { if (o instanceof THREE.Mesh) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m instanceof THREE.MeshStandardMaterial && m.name.startsWith('Interior ')) stage.probeMaterials.add(m); });
    await stage.addProbes([
      { name: 'holy place', zone: 'holy', position: new THREE.Vector3(CUBIT * -15, CUBIT * 5, 0), box: box(-25, -5), neutral: 1, gold: { floor: .30, ceiling: .42, west: .45, east: .55, joint: CUBIT * 1.5 } }   /* boards, an earth floor, the cherubim cloth above, the veil and the door screen at the ends */,
      { name: 'most holy place', zone: 'most-holy', position: new THREE.Vector3(CUBIT * -30, CUBIT * 5.5, 0), box: box(-35, -26), neutral: 1, gold: { floor: .30, ceiling: .42, west: 1, east: .66, joint: CUBIT * 1.5 } },
    ]);
  }
  if (toRooms) stage.onFrame(toRooms);
  await stage.precompile();
  if (stage.tier === 'phone') freePictures(scene, renderer);
  document.body.dataset.reflections='ready';
  return ok;
});
stage.waitFor(sceneReady);

// Three milestones before this page is anything: the geometry is written, the
// materials are painted, the first frame is drawn.
loadingSteps(3);
loadingStep();
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void sceneReady.then(() => { loadingStep(); handover = 'ready'; walker.setColliders([...colliders, ...figures]); });
// The architecture and sun are static. Build the shadow atlas once, then
// refresh when the authored GLB arrives, not on every first-person frame.
void ready.then(ok=>{stage.markShadowsDirty();document.body.dataset.laver=ok?'ready':'fallback';});

const ui = installTourUi({
  stage,
  title: { en: 'The Tabernacle', zh: '会幕', ru: 'Скиния' },
  sound: {
    bed: '/walks/sound/tabernacle.m4a',
    sources: [{ url: '/walks/sound/fire.m4a', position: new THREE.Vector3(CUBIT * 28, 1, 0), radius: 12, gain: 0.8 }],
  },
});
const walker = new Walker(camera, canvas, colliders);
scene.add(walker.yaw);
// Standing outside the eastern gate, looking in — the way anyone approaching
// the tabernacle would have come to it. A yaw of +PI/2 turns the camera's own
// -Z toward -X, which is where the court lies; -PI/2 faces the empty desert.
// One place, named once: the free walk starts outside the gate and every
// handover from the tour comes back here.
const SPAWN = { x: CUBIT * 62, z: 0, facing: Math.PI / 2 };
const spawn = () => walker.moveTo(SPAWN.x, SPAWN.z, SPAWN.facing);
spawn();

// ── where you are ─────────────────────────────────────────────────────────
// Named zones rather than coordinates, each carrying the verse that defines it.
const ZONES: { test: (x: number, z: number) => boolean; zh: string; en: string; ru: string; ref: string }[] = [
  { zh: '至圣所', en: 'The most holy place', ru: 'Святое святых', ref: '出 26:33–34 · Ex 26:33–34',
    test: (x,z) => x < CUBIT * -25 && x>CUBIT*-35 && Math.abs(z)<CUBIT*5 },
  { zh: '圣所 · 灯台 · 陈设饼桌 · 香坛',
    en: 'The holy place — lampstand, table, incense',
    ru: 'Святилище — светильник, стол, жертвенник для курений',
    ref: '出 25:23–40、26:35、30:1–6 · Ex 25:23–40, 26:35, 30:1–6',
    test: (x,z) => x < CUBIT * -5 && x>=CUBIT*-25 && Math.abs(z)<CUBIT*5 },
  { zh: '会幕内', en: 'Inside the tent', ru: 'Внутри скинии', ref: '出 26:15 · Ex 26:15',
    test: (x) => x < CUBIT * 10 },
  { zh: '院内 · 铜坛旁', en: 'The court — by the bronze altar', ru: 'Двор — у медного жертвенника', ref: '出 27:1 · Ex 27:1',
    test: (x) => x > CUBIT * 20 && x < CUBIT * 36 },
  { zh: '院子内', en: 'Inside the court', ru: 'Внутри двора', ref: '出 27:18 · Ex 27:18',
    test: (x, z) => Math.abs(x) < CUBIT * 50 && Math.abs(z) < CUBIT * 25 },
];

const gateEl = document.getElementById('gate')!;

/** display:none does not pause a video — it keeps decoding, and a looping clip
 * decoding behind a WebGL walk costs enough frames that the controls feel
 * unresponsive and the visitor reads it as being stuck. Every place that shows
 * or hides the gate goes through here so the film cannot be left running. */
const film = document.querySelector<HTMLVideoElement>('#gate-film video');
function setGate(visible: boolean) {
  gateEl.classList.toggle('hidden', !visible);
  if (!film) return;
  if (visible) void film.play().catch(() => {/* autoplay refused; poster stands */});
  else film.pause();
}
const hud = document.getElementById('hud')!;
const whereEl = document.getElementById('where')!;
const verseEl = document.getElementById('verse')!;

const TALLY: [number, string, string, string, string][] = [
  [counts.courtPillars, 'pillars of the court', '院子的柱子', '出 27:10–16 · Ex 27:10–16', 'столбов двора'],
  [counts.boards, 'boards', '竖板', '出 26:18–25 · Ex 26:18–25', 'брусьев'],
  [counts.sockets, 'silver sockets', '带卯的座', '出 26:19 · Ex 26:19', 'серебряных подножий'],
  [counts.bars, 'bars', '横闩', '出 26:26–27 · Ex 26:26–27', 'шестов'],
  [counts.clasps, 'gold clasps', '金钩', '出 26:6 · Ex 26:6', 'золотых крючков'],
  [counts.curtains, 'curtains', '幔子', '出 26:1 · Ex 26:1', 'покрывал'],
];
function renderTally() {
  document.getElementById('tally')!.innerHTML = TALLY
    .map(([n, en, zh, ref, ru]) => `<div><b>${n}</b><span>${t(en, zh, ru)}</span><i>${refFor(ref)}</i></div>`)
    .join('');
}

// A phone has neither pointer lock nor a keyboard, so the enter button cannot
// ask for a lock — it would fail silently and leave the visitor at the gate for
// good. On touch the gate simply opens and the two-thumb controls take over.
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
// The gate is up at load; ask once, since a muted autoplay is refused often
// enough that leaving it to the attribute shows a still where a clip was meant.
setGate(true);

walker.onLockChange = (locked) => {
  setGate(!locked);
  hud.hidden = !locked;
  if (locked && !tour?.running) ui.free();
};

// The plan's viewBox maps the court's own extent, so the dot's position is the
// walker's actual position and not an approximation drawn to look right.
const you = document.getElementById('p-you')!;
const PLAN = { x0: 1, y0: 1, w: 130, h: 72 };
const COURT_L = CUBIT * 100, COURT_W = CUBIT * 50;

// ── the guided walk ───────────────────────────────────────────────────────
let tour: Tour | undefined;
const guide = prepareGuide({ stage, walk: 'tabernacle', stops: TOUR, cubit: () => CUBIT, colliders: () => colliders });
const tourBar = document.getElementById('tour-bar')!;
const tourFill = tourBar.querySelector('i') as HTMLElement;
const tourToggle = document.getElementById('tour-toggle')!;
const stopSelect=document.getElementById('tour-stop') as HTMLSelectElement;
const veilFade=document.getElementById('view-transition')!;

// Going in past the veil. The camera goes THROUGH the cloth — it slows to a
// walk, the weave fills the lens, and the veil gives where the lens presses
// into it, then springs back. The cloth does not part: 26:33 hangs it to
// divide the holy from the most holy and Lev 16:2 keeps it shut, so a curtain
// that opened by itself for a visitor would say what the text does not.
// See pressCloth in craft.ts, and the same crossing on /temple.html.
let pressed = false;
function crossVeil(fade: number) {
  const depth = 0.42 * Math.exp(-(((walker.position.x - veil.x) / 0.55) ** 2));
  pressCloth(veil.group, walker.position.y, -walker.position.z, depth);
  pressed = depth > 0.002;
  // Only while the lens is inside the weave, where no polygon can be drawn.
  veilFade.style.opacity = String(
    Math.max(0, 1 - Math.abs(walker.position.x - veil.x) / 0.12) * 0.9 * fade);
}
function releaseVeil() {
  if (pressed) { pressCloth(veil.group, 0, 0, 0); pressed = false; }
}

let tourCaption: { zh: string; en: string; ru?: string; ref: string } | null = null;

guide.connect((part, player) => {
  tour = player;
  tour.onStop = (stop, i, total) => {
    tourCaption = stop;
    whereEl.textContent = t(stop.en, stop.zh, stop.ru);
    verseEl.textContent = refFor(stop.ref);
    tourFill.style.width = `${((i + 1) / total * 100).toFixed(0)}%`;
    lastZone = '__tour';           // keep the zone readout from overwriting this
    stopSelect.value=String(i);
    ui.stop(stop, i);
    stage.setZone(stop.zone ?? null);
  };
  ui.connect(part, { id: 'tabernacle', tour, count: TOUR.length, inspectStop, endTour, startTour });

  // A tap pauses the tour; walking takes it over where a person could stand (takeover.ts).
  part.installTakeover({ walker, tour, stops: TOUR, holding: () => !!tourCaption, canStand: () => walker.position.y <= 3 && !ZONES[0]!.test(walker.position.x, walker.position.z), endTour });
  installCapture({ tour, stops: TOUR, camera, scene, walker, inspectStop, setZone: z=>stage.setZone(z) });
});

function startTour() {
  if (!tour) return guide.run(startTour);
  setGate(false);
  hud.hidden = false;
  tourBar.hidden = false;
  tourToggle.hidden = false;
  tourToggle.textContent = '❚❚';
  tourToggle.setAttribute('aria-label',t('Pause tour','暂停导览','Приостановить экскурсию'));
  const first = TOUR[0]!;
  // Start already facing the first stop's subject, so the tour does not open
  // by swinging the whole world around.
  walker.moveTo(first.x * CUBIT, first.z * CUBIT,
                Math.atan2(-(first.at.x - first.x), -(first.at.z - first.z)));
  ui.start();
  tour.start(walker.pose);
}
function endTour() {
  ui.dismissEnd();
  guide.cancel();
  tour?.stop();
  stage.setZone(null);
  // The walk now has stops above head height. Handing a visitor back a camera
  // eighteen metres up and letting gravity have it is not a handover.
  // Nor is anyone left to walk about where the tour only looks: the most holy place is no one's to enter (Lev 16:2).
  if (walker.position.y > 3 || ZONES[0]!.test(walker.position.x, walker.position.z)) spawn();
  tourCaption = null;
  tourToggle.hidden = true;
  tourBar.hidden = true;
  lastZone = '';
}
document.getElementById('tour')!.addEventListener('click', startTour);
tourToggle.addEventListener('click', () => {
  if (tour?.running) { tour.pause(); tourToggle.textContent = '▶';tourToggle.setAttribute('aria-label',t('Resume tour','继续导览','Продолжить экскурсию')); }
  else if(tour?.paused){tour.resume();tourToggle.textContent='❚❚';tourToggle.setAttribute('aria-label',t('Pause tour','暂停导览','Приостановить экскурсию'));}
  else startTour();
});
function inspectStop(index:number){
  if (!tour) return guide.run(() => inspectStop(index));
  setGate(false);hud.hidden=false;tourBar.hidden=false;
  tour.pause();walker.setPose(tour.goTo(index));tourToggle.hidden=false;
  tourToggle.textContent='▶';tourToggle.setAttribute('aria-label',t('Resume tour','继续导览','Продолжить экскурсию'));
}
stopSelect.addEventListener('change',()=>inspectStop(Number(stopSelect.value)));
document.getElementById('tour-prev')!.addEventListener('click',()=>guide.run(() => inspectStop(tour!.currentIndex - 1)));
function exitWalk(){endTour();walker.exit();setGate(true);hud.hidden=true;}
document.getElementById('walk-exit')!.addEventListener('click',exitWalk);
// Esc closes whichever dialog is over the walk before it means "leave the
// walk" — otherwise closing the Measures panel also exited the building.
addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || document.querySelector('dialog[open]')) return;
  exitWalk();
});
document.getElementById('model-info')!.addEventListener('click',()=>{
  if(tour?.running){tour.pause();tourToggle.textContent='▶';}
  (document.getElementById('assumptions') as HTMLDialogElement).showModal();
});

// The measurements this walk was generated from, as the cards that used to be
// a page of their own. Which cards belong here is decided in specs.ts by where
// the thing physically stands, not by a list kept on this page.
installWalkMeasures({
  walk: 'tabernacle',
  dialog: document.getElementById('measures-panel') as HTMLDialogElement,
  openers: [document.getElementById('measures'), document.getElementById('gate-measures')],
  beforeOpen: () => { if (tour?.running) { tour.pause(); tourToggle.textContent = '▶'; } },
});

let lastZone = '';
function updateHud() {
  const { x, z } = walker.position;
  // While the tour is speaking, the caption is its own; the plan still tracks.
  if (tourCaption) {
    const u0 = (x + COURT_L / 2) / COURT_L;
    const v0 = (COURT_W / 2 - z) / COURT_W;
    you.setAttribute('cx', String(PLAN.x0 + PLAN.w * Math.max(-0.12, Math.min(1.12, u0))));
    you.setAttribute('cy', String(PLAN.y0 + PLAN.h * Math.max(-0.12, Math.min(1.12, v0))));
    return;
  }

  // World +x is the court's eastern end, which the plan draws on the right; +z is its north (compass.ts), drawn at the top.
  const u = (x + COURT_L / 2) / COURT_L;
  const v = (COURT_W / 2 - z) / COURT_W;
  you.setAttribute('cx', String(PLAN.x0 + PLAN.w * Math.max(-0.12, Math.min(1.12, u))));
  you.setAttribute('cy', String(PLAN.y0 + PLAN.h * Math.max(-0.12, Math.min(1.12, v))));

  const zone = ZONES.find((zn) => zn.test(x, z));
  const name = zone ? t(zone.en, zone.zh, zone.ru) : t('Outside the court', '院外', 'Вне двора');
  if (name === lastZone) return;
  lastZone = name;
  whereEl.textContent = name;
  verseEl.textContent = refFor(zone?.ref ?? '');
}

// ── language ──────────────────────────────────────────────────────────────
bindSwitch(document.querySelector('.lang-switch') as HTMLElement);
installUpdateChecker();
installSiteMenu();
function applyLocale() {
  applyStatic();
  renderTally();
  stopSelect.replaceChildren(...TOUR.map((s,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=`${i+1} / ${TOUR.length} · ${t(s.en,s.zh,s.ru)}`;return option;}));
  if(tour && tour.currentIndex>=0)stopSelect.value=String(tour.currentIndex);
  document.getElementById('tour-prev')!.setAttribute('aria-label',t('Previous stop','上一站','Предыдущая остановка'));
  document.getElementById('tour-next')!.setAttribute('aria-label',t('Next stop','下一站','Следующая остановка'));
  lastZone = '';                       // force the zone readout to re-render
  if (tourCaption) {
    whereEl.textContent = t(tourCaption.en, tourCaption.zh, tourCaption.ru);
    verseEl.textContent = refFor(tourCaption.ref);
  }
}
onLocale(applyLocale);
onRussianReady(applyLocale);
applyLocale();

const measuresDialog = document.getElementById('measures-panel') as HTMLDialogElement | null;
let elapsed = 0;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  // Nothing is drawn behind the opaque loading screen: such a frame compiles whatever the half-dressed scene needs on the
  // thread the screen's Cancel and Home need. stage.precompile() does that work in pieces (src/walk/yield.ts).
  if (handover === 'waiting') return;
  if (handover === 'done' && (document.hidden || Boolean(measuresDialog?.open))) return;
  elapsed += dt;
  const pose = tour?.update(dt);
  // The tour owns the camera while it runs; otherwise the walker does.
  if (pose) walker.setPose(pose); else if (!tour?.paused) walker.update(dt);
  if (tour) {
    if (tour.crossing === 'veil') crossVeil(tour.fade);
    else { veilFade.style.opacity = String(tour.fade); releaseVeil(); }
  }
  update?.(elapsed, dt);
  updateHud();
  stage.render(dt);
  // The loading screen comes off when there is something behind it: after the
  // materials and the generated figures have arrived AND one frame has
  // actually been drawn with them. Handing over at the promise alone shows an
  // empty frame for a moment, which is the thing this is here to prevent.
  if (handover === 'ready') { handover = 'done'; pageReady(); stage.pictureDrawn(); }
});

if (import.meta.env.DEV) {
  (globalThis as unknown as Record<string, unknown>).__walk = {
    scene, camera, renderer, walker, counts, colliders, CUBIT, updateHud,
    get tour() { return tour; }, startTour, endTour, TOUR, ready, materialsReady: sceneReady, inspectStop,
    veilX: veil.x,
    /** Renders one frame at an arbitrary size and returns it, so the scene can
     *  be inspected where the page is not being painted. */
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
