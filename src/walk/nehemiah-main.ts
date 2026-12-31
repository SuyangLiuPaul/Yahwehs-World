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
import { buildNehemiah, insideCity, NEHEMIAH_DEFAULT_CUBIT } from './nehemiah';
import { NEHEMIAH_TOUR } from './nehemiah-tour';
import { PHONE } from './quality';
import { freeCopies, freePictures, lighten } from './phone-lod.ts';
import { nehemiahOnPhone } from './phone-walks.ts';
import { STATE_OF_STOP, type WalkState } from './nehemiah-states';
import { createStage } from './render/stage';
import { installTourUi, refFor } from './ui/tour-ui';
import { addFire, addMotes, addSmoke } from './render/atmosphere';
import { preloadBake } from './render/lightmap';
import { addAnimals, addBirds } from './render/life';
import { addJerusalemFar } from './terrain/jerusalem';
import { naturalCubits } from './jerusalem-terrain';
import { addStopPeople } from './stop-people';
import { nehemiahPlan, ringS } from './nehemiah';
import { materialsReady } from './materials';
import { Tour } from './tour';
import { installWalkMeasures } from '../structures/walk-measures';
import { ruStatic } from './ru-static/load.ts';
import { applyStatic, bindSwitch, hant, onLocale, t } from '../locale';
import { installSiteMenu, loadingStep, loadingSteps, onJourneyPick, pageReady } from '../site-shell';
import { yieldToUI } from './yield.ts';

ruStatic(() => import('./ru-static/nehemiah.ts'));

const DEFAULT_CUBIT = NEHEMIAH_DEFAULT_CUBIT; // 0.445 m standard cubit (rescalable across 0.445 / 0.518 / 0.525 m)

interface Zone {
  id: string;
  zh: string;
  en: string;
  ru: string;
  ref: string;
  test: (cx: number, cz: number) => boolean;
}

const ZONES: Zone[] = [
  {
    id: 'temple-house',
    zh: '所罗巴伯重建圣殿（高六十肘、宽六十肘）',
    en: 'Zerubbabel’s Second Temple (60 cubits high, 60 wide)',
    ru: 'Второй храм Зоровавеля (60 локтей в высоту и 60 в ширину)',
    ref: '拉 6:3–4 · Ezra 6:3–4',
    test: (cx, cz) => cx >= 80 && cx <= 152 && cz >= 218 && cz <= 282,
  },
  {
    id: 'temple-altar',
    zh: '圣殿东院与重建的燔祭坛',
    en: 'Temple Court & Rebuilt Altar of Burnt Offering',
    ru: 'Двор храма и восстановленный жертвенник всесожжения',
    ref: '拉 3:2–3；尼 12:40 · Ezra 3:2–3; Neh 12:40',
    test: (cx, cz) => cx > 152 && cx <= 184 && cz >= 218 && cz <= 282,
  },
  {
    id: 'sheep-gate',
    zh: '羊门与祭司修造段',
    en: 'Sheep Gate & Priests’ Wall Sector',
    ru: 'Овечьи ворота и участок стены, возведённый священниками',
    ref: '尼 3:1、32；12:39 · Neh 3:1, 32; 12:39',
    test: (cx, cz) => cx >= 125 && cx <= 175 && cz >= 322 && cz <= 368,
  },
  {
    id: 'north-towers',
    zh: '哈米亚楼（百人楼）与哈楠业楼',
    en: 'Tower of the Hundred (Meah) & Tower of Hananel',
    ru: 'Башня Меа и башня Хананела',
    ref: '尼 3:1；12:39 · Neh 3:1; 12:39',
    test: (cx, cz) => cx >= 20 && cx < 125 && cz >= 324 && cz <= 372,
  },
  {
    id: 'fish-gate',
    zh: '鱼门（北城通道）',
    en: 'Fish Gate',
    ru: 'Рыбные ворота',
    ref: '尼 3:3；12:39 · Neh 3:3; 12:39',
    test: (cx, cz) => cx >= -42 && cx <= 12 && cz >= 320 && cz <= 368,
  },
  {
    id: 'old-gate',
    zh: '古门（耶沙拿门）',
    en: 'Old Gate (Jeshanah)',
    ru: 'Старые ворота',
    ref: '尼 3:6；12:39 · Neh 3:6; 12:39',
    test: (cx, cz) => cx >= -124 && cx < -68 && cz >= 320 && cz <= 368,
  },
  {
    id: 'broad-wall',
    zh: '宽墙（约十六肘厚，阿维加德考古估计）',
    en: 'The Broad Wall (~16 cubits thick, Avigad’s archaeological estimate)',
    ru: 'Широкая стена (около 16 локтей в толщину — археологическая оценка Авигада)',
    ref: '尼 3:8 · Neh 3:8',
    test: (cx, cz) => cx >= -226 && cx <= -194 && cz >= 122 && cz <= 240,
  },
  {
    id: 'tower-furnaces',
    zh: '炉楼（西墙戍楼）',
    en: 'Tower of the Furnaces',
    ru: 'Печная башня',
    ref: '尼 3:11；12:38 · Neh 3:11; 12:38',
    test: (cx, cz) => cx >= -232 && cx <= -196 && cz >= 72 && cz < 122,
  },
  {
    id: 'valley-gate',
    zh: '谷门（夜间巡城起点 · 两班称谢诗班分道处）',
    en: 'Valley Gate · Parting Point of the Two Choirs',
    ru: 'Ворота Долины · место, где разошлись два хора',
    ref: '尼 2:13；3:13；12:31 · Neh 2:13; 3:13; 12:31',
    test: (cx, cz) => cx >= -240 && cx <= -192 && cz >= -26 && cz <= 42,
  },
  {
    id: 'dung-gate',
    zh: '粪厂门（欣嫩子谷南端）',
    en: 'Dung Gate · Overlooking Hinnom Valley',
    ru: 'Навозные ворота · над долиной Енном',
    ref: '尼 3:13–14；12:31 · Neh 3:13–14; 12:31',
    test: (cx, cz) => cx >= -74 && cx <= -18 && cz >= -342 && cz <= -302,
  },
  {
    id: 'siloam-fountain',
    zh: '泉门、西罗亚池（设拉池）与王园梯田',
    en: 'Fountain Gate, Pool of Shelah (Siloam) & King’s Garden',
    ru: 'Ворота Источника, водоём Селах и царский сад',
    ref: '尼 3:15；12:37 · Neh 3:15; 12:37',
    test: (cx, cz) => cx >= -10 && cx <= 118 && cz >= -312 && cz <= -256,
  },
  {
    id: 'city-of-david-steps',
    zh: '从大卫城下来的阶梯与大卫宫旧址',
    en: 'Stairs of the City of David & House of David Terrace',
    ru: 'Ступени города Давидова и терраса дома Давида',
    ref: '尼 3:15；12:37 · Neh 3:15; 12:37',
    test: (cx, cz) => cx >= 6 && cx <= 52 && cz > -256 && cz <= -182,
  },
  {
    id: 'water-gate-square',
    zh: '水门宽阔广场与以斯拉宣读律法书木台',
    en: 'Water Gate Square & Ezra’s Wooden Podium',
    ru: 'Площадь у Водяных ворот и деревянное возвышение Ездры',
    ref: '尼 3:26；8:1–8；12:37 · Neh 3:26; 8:1–8; 12:37',
    test: (cx, cz) => cx >= 30 && cx <= 108 && cz >= 4 && cz <= 64,
  },
  {
    id: 'ophel-tower',
    zh: '俄斐勒突出来的大楼',
    en: 'Great Projecting Tower of Ophel',
    ru: 'Большая выступающая башня Офела',
    ref: '尼 3:25–27 · Neh 3:25–27',
    test: (cx, cz) => cx >= 76 && cx <= 116 && cz > 64 && cz <= 106,
  },
  {
    id: 'horse-gate',
    zh: '马门与祭司住宅段',
    en: 'Horse Gate & Priests’ Houses',
    ru: 'Конские ворота и дома священников',
    ref: '尼 3:28 · Neh 3:28',
    test: (cx, cz) => cx >= 122 && cx <= 178 && cz >= 96 && cz <= 136,
  },
  {
    id: 'east-gate',
    zh: '东门（正对圣殿与汲沦溪）',
    en: 'East Gate · Facing the Kidron Valley',
    ru: 'Восточные ворота · напротив долины Кедрон',
    ref: '尼 3:29 · Neh 3:29',
    test: (cx, cz) => cx > 176 && cx <= 212 && cz >= 228 && cz <= 274,
  },
  {
    id: 'miphkad-gate',
    zh: '哈米弗甲门（检阅门）与城角楼',
    en: 'Inspection Gate (Miphkad) & Upper Chamber of the Corner',
    ru: 'Ворота Гаммифкад и горница угла',
    ref: '尼 3:31–32 · Neh 3:31–32',
    test: (cx, cz) => cx > 176 && cx <= 212 && cz > 274 && cz <= 352,
  },
  {
    id: 'city-interior',
    zh: '耶路撒冷城内与大卫城山脊',
    en: 'Walled Jerusalem & City of David Ridge',
    ru: 'Обнесённый стеной Иерусалим и хребет города Давидова',
    ref: '尼 7:4；11:1 · Neh 7:4; 11:1',
    test: (cx, cz) => insideCity(cx, cz),
  },
  {
    id: 'kidron-olives',
    zh: '汲沦溪谷与橄榄山坡',
    en: 'Kidron Valley & Mount of Olives',
    ru: 'Долина Кедрон и Елеонская гора',
    ref: '尼 2:15；8:15 · Neh 2:15; 8:15',
    test: (cx) => cx > 90,
  },
  {
    id: 'hinnom-valley',
    zh: '欣嫩子谷与城外山坡',
    en: 'Valley of Hinnom & Outer Hills',
    ru: 'Долина Енном и окрестные холмы',
    ref: '尼 2:13–15；11:30 · Neh 2:13–15; 11:30',
    test: () => true,
  },
];

// ---------------------------------------------------------------------------
// BOOTSTRAP RENDERER & SCENE
// ---------------------------------------------------------------------------
loadingSteps(3);

const canvas = document.getElementById('stage') as HTMLCanvasElement;
// The shared stage (src/walk/render/stage.ts). Nehemiah's two states are the look and its variant (LOOKS.nehemiah):
// Building — mid-morning, sun 34° from 120°, dusty; Dedication — late afternoon, sun 24° from 250°, golden. The free walk
// opens in Dedication; a bake export (scripts/bake-walk.mjs) asks for its variant in the URL.
const urlParams = new URLSearchParams(location.search);
const exportVariant = urlParams.get('bake') === 'export' ? (urlParams.get('variant') || null) : undefined;
const stage = createStage({ canvas, walk: 'nehemiah', variant: exportVariant === undefined ? 'dedication' : exportVariant });
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
const { renderer, scene, camera } = stage;
stage.bakeAtlas = 4096;   // a large site: the phone loads the half-size file
loadingStep();

// Building (stops 1–6) / Dedication (7–14): props, people, light and its bake swap; a 1.2 s dissolve on the tour.
let walkState: WalkState = exportVariant === null ? 'building' : 'dedication';
const stateBtn = document.getElementById('state-toggle');
const stateFns: ((st: WalkState) => void)[] = [];
function setWalkState(st: WalkState, immediate = true): void {
  if (st !== walkState) void warmOther();
  const apply = () => {
    walkState = st;
    nehemiah.setState(st);
    stage.setVariant(st === 'dedication' ? 'dedication' : null);
    if (stage.lightmapped) void stage.useBake();
    for (const fn of stateFns) fn(st);
    stage.markShadowsDirty();
    if (stateBtn) {
      stateBtn.setAttribute('aria-pressed', st === 'building' ? 'true' : 'false');
      stateBtn.textContent = st === 'building' ? t('Building', hant('修造中'), 'Строительство') : t('Dedication', hant('献城'), 'Освящение');
    }
  };
  if (st === walkState && immediate) { apply(); return; }
  if (immediate || stage.shot) { apply(); return; }
  const fade = document.getElementById('view-transition');
  if (!fade) { apply(); return; }
  fade.style.transition = 'opacity 0.6s ease';
  fade.style.opacity = '1';
  setTimeout(() => { apply(); fade.style.opacity = '0'; setTimeout(() => { fade.style.transition = ''; }, 650); }, 600);
}

// Tour legs (cubits) that houses, rubble and trees must keep clear of.
const tourLegs: { x: number; z: number }[][] = NEHEMIAH_TOUR.map((s, i) => {
  const prev = NEHEMIAH_TOUR[Math.max(0, i - 1)]!;
  return [{ x: prev.x, z: prev.z }, ...(s.via ?? []), { x: s.x, z: s.z }];
});
const nehemiah = buildNehemiah(DEFAULT_CUBIT, { avoid: tourLegs, phone: PHONE });
await yieldToUI(); // the module's set-up is seconds of synchronous work on a phone: let a tap on Cancel/Home through (yield.ts)
scene.add(nehemiah.group);
addWalkWoodland(stage, nehemiah.unitGroup, nehemiah.works.trees, nehemiah.CUBIT);
nehemiah.setState(walkState);
// The state props (scaffolds, doors hung, crowds) are left out of the bake (spec §5.3) so both states share one
// lightmap layout and only the atlases change; the figures are moving things.
for (const g of [nehemiah.works.building, nehemiah.works.dedication, nehemiah.works.always]) g.traverse((o) => { o.userData.noLightmap = true; });
nehemiah.group.getObjectByName('Nehemiah · doors hung (Dedication)')?.traverse((o) => { o.userData.noLightmap = true; });
for (const c of Object.values(nehemiah.works.crowds)) c.traverse((o) => { o.userData.dynamic = true; });
stage.addStatic(nehemiah.group);
for (const c of Object.values(nehemiah.works.crowds)) stage.addDynamic(c);
addJerusalemFar(stage, { ox: 0, oz: 0, level: 0 }, DEFAULT_CUBIT, naturalCubits(0, 0) * DEFAULT_CUBIT + 1.6);
loadingStep();

// Exposure zones (spec §3.5): the gate passages, the second temple's hekhal.
// Zone ev is the eye opening in a darker room (the stage multiplies exposure by 2^ev): positive, and less than the room's
// real drop in light, so an interior still reads darker than the day outside. The spec's "−1.6 stops" is that drop.
{
  const C = () => nehemiah.CUBIT;
  const tm = nehemiah.plan.temple;
  const podTop = tm.level + tm.podium;
  stage.setZones([
    { name: 'hekhal', ev: 1.0, fog: false, env: 0.15, test: (p) => { const x = p.x / C(), z = p.z / C(), y = p.y / C(); return x > 105 && x < 140 && Math.abs(z - 250) < 9.5 && y > podTop - 1 && y < podTop + 16; } },
    { name: 'gate', ev: 0.4, test: (p) => { const x = p.x / C(), z = p.z / C(), y = p.y / C(); return nehemiah.plan.gates.some((g) => Math.hypot(x - g.x, z - g.z) < g.thick * 0.6 + 1 && y < g.floor + 9); } },
    { name: 'outdoor', ev: 0 },
  ]);
}

// Fire and smoke, life and dust (spec §3.5, §4.1). Everything here is in cubits inside the city's scaled group, so it
// follows the Measures cubit slider with the walls.
const dressingJobs: Promise<unknown>[] = [];
dressingJobs.push(addWalkers(stage, { cubit: () => nehemiah.CUBIT, ground: (x,z) => nehemiah.floorY(x,z), colliders: () => nehemiah.colliders, touring: () => tour.running }).ready);
{
  const toUnit = <T extends THREE.Object3D>(o: T) => { o.removeFromParent(); nehemiah.unitGroup.add(o); return o; };
  const c = DEFAULT_CUBIT;
  // the rebuilt altar (Ezra 3:2–3): a low fire and its smoke, both states
  addFire(stage, { position: nehemiah.altarFire.clone().multiplyScalar(c), size: 0.5, intensity: 5, distance: 12, name: 'Altar fire' });
  addSmoke(stage, { sources: [nehemiah.altarFire.clone().multiplyScalar(c).add(new THREE.Vector3(0, 0.5, 0))], height: 3, puffs: 14, width: 1.6, opacity: 0.14, shear: [0.65, 0.2], speed: 0.55 });
  // Building: warm work dust at every station, back-lit by the morning sun, and lime-pit smoke
  const building = new THREE.Group(); building.name = 'Building · dust and lime smoke';
  for (const p of nehemiah.works.stationCentres) {
    building.add(toUnit(addMotes(stage, { kind: 'dust', centre: p, size: new THREE.Vector3(26, 5, 14), count: PHONE ? 30 : 60 })));
  }
  const lime = addSmoke(stage, { sources: nehemiah.works.limePits.filter((_, i) => i % 2 === 0).map((p) => p.clone().multiplyScalar(c)), height: 7, puffs: 8, width: 1.2, opacity: 0.12, color: '#e9e2d4', shear: [0.3, 0.1], speed: 0.4 });
  nehemiah.unitGroup.add(building);
  // Dedication: chaff on the breeze over the open ground by the square
  const chaff = toUnit(addMotes(stage, { kind: 'chaff', centre: new THREE.Vector3(40, nehemiah.plan.groundC(40, 40) + 3, 40), size: new THREE.Vector3(120, 8, 120), count: PHONE ? 60 : 120 }));
  const show = (st: WalkState) => { for (const o of building.children) o.visible = st === 'building'; lime.visible = st === 'building'; chaff.visible = st === 'dedication'; };
  stateFns.push(show); show(walkState);
  // People near two Building stops for scale (lite figures at 7–8.5 m, facing the work; robed figures stay beyond
  // 10 m): shepherds by the flock at the Sheep Gate (stop 2), masons along the Broad Wall's walk (stop 5, on the wall top).
  const plan = nehemiahPlan();
  const wallTop = (x: number, z: number) => plan.wallTop(ringS(x / c, z / c)) * c;
  const near = [
    addStopPeople(stage, (x, z) => nehemiah.floorY(x, z), [
      { cam: [158 * c, 372 * c], at: [147 * c, 340 * c], people: [[7.2, -2.2, 'man'], [8.2, 1.6, 'man']] },
    ]),
    addStopPeople(stage, wallTop, [
      { cam: [-211 * c, 161 * c], at: [-208 * c, 95 * c], people: [[7, -1.4, 'man'], [7.9, 1.2, 'man'], [8.6, -0.2, 'woman']] },
    ]),
  ];
  dressingJobs.push(Promise.all(near).then((groups) => {
    const showNear = (st: WalkState) => { for (const g of groups) g.visible = st === 'building'; };
    stateFns.push(showNear); showNear(walkState);
  }));
  // swallows over the walls (both states); doves over the house roofs
  addBirds(stage, { kind: 'swallow', count: 10, centre: new THREE.Vector3(-40 * c, 0, 120 * c), radius: 90, height: 34 });
  addBirds(stage, { kind: 'dove', count: 6, centre: new THREE.Vector3(20 * c, 0, 20 * c), radius: 60, height: 26 });
  // a donkey by the Valley Gate; sheep driven in at the Sheep Gate
  const floor = (x: number, z: number) => nehemiah.floorY(x, z);
  dressingJobs.push(addAnimals(stage, { url: '/walks/assets/qt-donkey.glb', height: 1.3, tint: '#8a7a68', tintAmount: 0.2, ground: floor, name: 'Donkey',
    clips: ['Idle', 'Eating'], spots: [{ x: -224 * c, z: 9 * c, yaw: 1.4 }] }));
  dressingJobs.push(addAnimals(stage, { url: '/walks/assets/oga-sheep.glb', height: 0.85, tint: '#cfc6b2', tintAmount: 0.7, ground: floor, name: 'Sheep at the Sheep Gate',
    // in the gate's mouth, at least 12 m from stop 2's camera (158, 372): nearer, they filled the phone's frame as blocks
    spots: Array.from({ length: 9 }, (_, i) => ({ x: (147 + Math.sin(i * 2.2) * 4) * c, z: (339 + i * 0.9 + Math.cos(i * 1.3) * 1.5) * c, yaw: Math.PI + Math.sin(i) * 0.4 })) }));
}

const walker = new Walker(camera, canvas, nehemiah.colliders, {
  platforms: nehemiah.platforms,
  floorY: (x, z) => nehemiah.floorY(x, z),
});
scene.add(walker.yaw);
bindInputUi(walker);

function spawnOutsideValleyGate(): void {
  const cx = -232;
  const cz = 0;
  const ceil = (nehemiah.plan.groundC(cx, cz) + 4.5) * nehemiah.CUBIT;
  walker.moveTo(cx * nehemiah.CUBIT, cz * nehemiah.CUBIT, -Math.PI * 0.5, ceil);
}
spawnOutsideValleyGate();

const tour = new Tour(nehemiah.CUBIT, NEHEMIAH_TOUR);
installTourFraming(tour, camera, 'nehemiah', NEHEMIAH_TOUR, () => nehemiah.CUBIT, () => nehemiah.colliders);
installAsk({ stops: NEHEMIAH_TOUR, camera, canvas: document.getElementById('stage')!, cubit: () => nehemiah.CUBIT, colliders: () => nehemiah.colliders });
tour.handheld = stage.tier !== 'phone' && !stage.shot;
const ui = installTourUi({
  stage,
  title: { en: "Nehemiah's Jerusalem", zh: '尼希米的耶路撒冷', ru: 'Иерусалим Неемии' },
  sound: { bed: '/walks/sound/nehemiah-dedication.m4a', layers: { building: { url: '/walks/sound/nehemiah-building.m4a', gain: 1, duckBed: 0 } } },
});
const syncSound = (st: WalkState) => ui.sound?.setLayer('building', st === 'building');
stateFns.push(syncSound); syncSound(walkState);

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

const cubitAbbr = (): string => t('c', '肘', ' лок.');

function renderTally(): void {
  const c = nehemiah.counts;
  const cu = cubitAbbr();
  const rows = [
    { n: String(c.gates), en: 'Rebuilt city gates', zh: '重修城门', ru: 'Восстановленные городские ворота', ref: '尼 3:1–32 · Neh 3:1–32' },
    { n: String(c.towers), en: 'Named fortress towers', zh: '具名戍楼', ru: 'Названные по имени башни', ref: '尼 3:1、11、26 · Neh 3:1, 11, 26' },
    { n: `${c.broadWallCubits}${cu}`, en: 'Broad Wall thickness (Avigad’s archaeological estimate)', zh: '宽墙厚度（阿维加德考古估计）', ru: 'Толщина широкой стены (археологическая оценка Авигада)', ref: '尼 3:8 · Neh 3:8' },
    { n: `${c.templeCubits}×${c.templeCubits}${cu}`, en: 'Second Temple height × width', zh: '重建圣殿高与宽', ru: 'Высота и ширина второго храма', ref: '拉 6:3 · Ezra 6:3' },
    { n: String(c.daysRebuilt), en: 'Days to finish wall', zh: '修完城墙日数', ru: 'Дней на завершение стены', ref: '尼 6:15 · Neh 6:15' },
  ];
  tallyEl.innerHTML = rows
    .map((r) => `<div><b>${r.n}</b><span>${t(r.en, hant(r.zh), r.ru)}</span><i>${refFor(r.ref)}</i></div>`)
    .join('');
}

function populateStops(): void {
  const cur = tour.currentIndex;
  stopSelectEl.innerHTML = NEHEMIAH_TOUR.map(
    (s, i) => `<option value="${i}">${i + 1} / ${NEHEMIAH_TOUR.length} · ${t(s.en, hant(s.zh), s.ru ?? s.en)}</option>`,
  ).join('');
  stopSelectEl.value = String(Math.max(0, cur));
}

function setGate(visible: boolean): void {
  gateEl.classList.toggle('hidden', !visible);
}

function updateHud(): void {
  const c = nehemiah.CUBIT;
  const wp = walker.position;
  const cx = wp.x / c;
  const cz = wp.z / c;

  if (pYouEl) {
    const px = Math.max(-248, Math.min(228, cx));
    const py = Math.max(-375, Math.min(355, -cz));
    pYouEl.setAttribute('cx', px.toFixed(1));
    pYouEl.setAttribute('cy', py.toFixed(1));
  }

  let z = ZONES[ZONES.length - 1]!;
  for (const item of ZONES) {
    if (item.test(cx, cz)) {
      z = item;
      break;
    }
  }
  if (tour.running || tour.paused) {
    const s = NEHEMIAH_TOUR[tour.currentIndex] ?? NEHEMIAH_TOUR[0]!;
    whereEl.textContent = t(s.en, hant(s.zh), s.ru ?? s.en);
    whereEl.dataset.en = s.en;
    whereEl.dataset.zh = s.zh;
    whereEl.dataset.ru = s.ru ?? s.en;
    verseEl.textContent = refFor(s.ref);   // (the cubit / coordinate debug line is gone: spec 2.12)
    stopSelectEl.value = String(Math.max(0, tour.currentIndex));
    if (tourFillEl) {
      tourFillEl.style.width = `${(((tour.currentIndex + 1) / NEHEMIAH_TOUR.length) * 100).toFixed(1)}%`;
    }
  } else {
    whereEl.textContent = t(z.en, hant(z.zh), z.ru);
    whereEl.dataset.en = z.en;
    whereEl.dataset.zh = z.zh;
    whereEl.dataset.ru = z.ru;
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
  const gFloor = nehemiah.floorY(wp.x, wp.z);
  // If ending from a high aerial overview, set down cleanly on ground; otherwise keep current wall-walk or court level
  const ceiling = wp.y > nehemiah.MAX_WALL_Y + 8 * nehemiah.CUBIT ? gFloor + 6 * nehemiah.CUBIT : wp.y + 0.6;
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
  const idx = Math.max(0, Math.min(NEHEMIAH_TOUR.length - 1, index));
  setGate(false);
  hudEl.hidden = false;
  tourBarEl.hidden = false;
  tourToggleEl.hidden = false;
  tour.pause();
  veilFadeEl.style.opacity = '0'; // the frame loop writes the veil only while the tour runs: a jump mid-cut left the screen black
  const pose = tour.goTo(idx);
  walker.setPose(pose);
  setWalkState(STATE_OF_STOP(idx), true);
  showToggle('play');
  updateHud();
}

tour.onStop = (stop, i) => {
  if (tour.running) showToggle('pause');
  ui.stop(stop, i);
  stage.setZone(stop.zone ?? null);
  updateHud();
};
ui.bindEnd({ id: 'nehemiah', tour, count: NEHEMIAH_TOUR.length, inspectStop, endTour, startTour, keepCaption: false });

installTakeover({ walker, tour, stops: NEHEMIAH_TOUR, canStand: () => walker.position.y <= nehemiah.MAX_WALL_Y + 8 * nehemiah.CUBIT, endTour });

walker.onLockChange = (locked) => {
  setGate(!locked);
  hudEl.hidden = !locked;
  if (locked && !tour.running) ui.free();
};

// Gate & HUD buttons
document.getElementById('enter')!.addEventListener('click', () => {
  setGate(false);
  hudEl.hidden = false;
  spawnOutsideValleyGate();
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
installCapture({ tour, stops: NEHEMIAH_TOUR, camera, walker, inspectStop });

// Interactive #plan click-to-jump
document.querySelectorAll<SVGElement>('#plan [data-jump]').forEach((el) => {
  el.style.cursor = 'pointer';
  el.addEventListener('click', () => {
    const raw = el.dataset.jump;
    if (!raw) return;
    const [cxStr, czStr, yawStr, modeStr] = raw.split(',');
    const cx = Number(cxStr);
    const cz = Number(czStr);
    const yaw = yawStr !== undefined ? Number(yawStr) : 0;
    if (tour.running || tour.paused) endTour();
    setGate(false);
    hudEl.hidden = false;
    const ceiling =
      modeStr === 'wall'
        ? nehemiah.MAX_WALL_Y
        : (nehemiah.plan.groundC(cx, cz) + 4.8) * nehemiah.CUBIT;
    walker.moveTo(cx * nehemiah.CUBIT, cz * nehemiah.CUBIT, yaw, ceiling);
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
  const prevCubit = nehemiah.CUBIT;
  if (Math.abs(newCubit - prevCubit) < 1e-4) return;
  const pose = walker.pose;
  const cx = pose.x / prevCubit;
  const cy = (pose.y ?? 1.65) / prevCubit;
  const cz = pose.z / prevCubit;

  nehemiah.rescale(newCubit);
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
  walk: 'nehemiah',
  dialog: measuresDialog,
  openers: [document.getElementById('measures'), document.getElementById('gate-measures')],
  beforeOpen: () => {
    if (tour.running) {
      tour.pause();
      showToggle('play');
    }
  },
});

const cubitMapByRange: Record<string, number> = {
  '0': 0.445,
  '1': 0.518,
  '2': 0.525,
};
const onCubitSlider = (ev: Event) => {
  const tgt = ev.target as HTMLInputElement | null;
  if (tgt && tgt.id === 'mp-c-range') {
    rescaledToCubit(cubitMapByRange[tgt.value] ?? DEFAULT_CUBIT);
  }
};
measuresDialog.addEventListener('input', onCubitSlider);
measuresDialog.addEventListener('change', onCubitSlider);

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

// Ready & frame loop
let readyDone = false;
let sceneReadyFlag = false;
const readyPromise = (async () => {
  await Promise.all([materialsReady(), ...dressingJobs, ...Object.values(nehemiah.works.crowds).map(c => c.ready)]);
  sceneReadyFlag = true;
  stage.markShadowsDirty();
  // The Cycles bake (public/walks/bake/nehemiah[-dedication]/) for the current state, before the room probe.
  await stage.useBake();
  // A phone draws the same scene from fewer triangles (phone-lod.ts).
  if (PHONE) { await lighten(scene, camera, stage.statics, nehemiahOnPhone()); freeCopies(scene); }
  const tm = nehemiah.plan.temple;
  // the second temple's hekhal gets its own probe (render/probes.ts), box-projected to the room
  {
    const c = nehemiah.CUBIT, y0 = tm.level + tm.podium;
    nehemiah.group.traverse((o) => { const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if ((o as THREE.Mesh).isMesh && mat && mat.isMeshStandardMaterial && mat.name && mat.name.startsWith('Interior')) stage.probeMaterials.add(mat); });
    await stage.addProbes([{ name: 'hekhal', zone: 'hekhal', position: new THREE.Vector3(118 * c, (y0 + 7) * c, 250 * c),
      box: new THREE.Box3(new THREE.Vector3(105 * c, y0 * c, 240.5 * c), new THREE.Vector3(140 * c, (y0 + 16) * c, 259.5 * c)), neutral: 0.35 }]);
  }
  stage.markShadowsDirty();
  // The other state, ready before anyone asks for it (tech roadmap §7.4): its sky and its bake on the GPU, and every
  // program compiled with both states' props shown once — the switch then swaps uniforms and textures only.
  readyDone = true;
})();
stage.waitFor(readyPromise);
let handover: 'waiting' | 'ready' | 'done' = 'waiting';
void readyPromise.then(() => { loadingStep(); handover = 'ready'; });

// The other state's sky, bake and programs, made ready after the first picture rather than before it: making them first
// held the loading screen up by about three seconds, and nobody can ask for the other state until the walk is on the
// screen (2026-12-27). A switch that comes before it is ready starts it and waits behind its own 1.2 s dissolve.
let otherWarm: Promise<void> | null = null;
function warmOther(): Promise<void> {
  if (!otherWarm) otherWarm = (async () => {
    if (stage.bakeExport) return;
    const other = walkState === 'building' ? 'dedication' : null;
    stage.prewarmVariant(other);
    await preloadBake('nehemiah', other);
    await stage.precompile();
    if (PHONE) freePictures(scene, renderer); // after the warm-up: only what is on the card by now is let go
  })();
  return otherWarm;
}

let stateDissolving = false;
stateBtn?.addEventListener('click', () => setWalkState(walkState === 'building' ? 'dedication' : 'building', false));
let elapsed = 0;
renderer.setAnimationLoop(() => {
  const dt = stage.clock();
  // Nothing is drawn behind the opaque loading screen: such a frame compiles whatever the half-dressed scene needs on the
  // thread the screen's Cancel and Home need. stage.precompile() does that work in pieces (src/walk/yield.ts).
  if (handover === 'waiting') return;
  if (handover === 'done' && (document.hidden || Boolean(measuresDialog?.open))) return;
  elapsed += dt;
  nehemiah.update(dt, stage.shot ? stage.time : elapsed, camera);
  if (tour.running) {
    const want = STATE_OF_STOP(tour.currentIndex);
    if (want !== walkState && !stateDissolving) {
      stateDissolving = true;
      setWalkState(want, false);
      setTimeout(() => { stateDissolving = false; }, 1300);
    }
    const pose = tour.update(dt);
    if (pose) walker.setPose(pose);
    veilFadeEl.style.opacity = String(tour.fade.toFixed(3));
  } else if (!tour.paused) {
    walker.update(dt);
  }
  updateHud();
  stage.render(dt);
  if (handover === 'ready') {
    handover = 'done'; pageReady();
    const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (idle) idle(() => void warmOther(), { timeout: 4000 }); else setTimeout(() => void warmOther(), 1200);
  }
});

function snapshot(): string {
  stage.render(0);
  return canvas.toDataURL('image/png');
}

(globalThis as unknown as Record<string, unknown>).__nehemiah = {
  scene,
  camera,
  renderer,
  walker,
  counts: nehemiah.counts,
  colliders: nehemiah.colliders,
  platforms: nehemiah.platforms,
  floorY: (x: number, z: number) => nehemiah.floorY(x, z),
  get CUBIT() {
    return nehemiah.CUBIT;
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
  TOUR: NEHEMIAH_TOUR,
  inspectStop,
  get walkState() {
    return walkState;
  },
  setWalkState,
  works: nehemiah.works.counts,
  rescale: rescaledToCubit,
  snapshot,
  hant,
};
