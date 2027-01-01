import { altarHearth } from './altar-hearth.ts';
import { incensePhase } from './capture.ts';
import { basinWater, breadFinish, dressLoaf, vessels, lampTools, oilFlame, incenseThreads } from './sanctuary-furnishings.ts';
import { METAL, metalNote } from './render/interior-env.ts';
import { sanctuaryGold, applyArkGold, evenPlane, FINISH } from './render/illumination.ts';
import * as THREE from 'three';
import { buildMenorah } from '../structures/menorah.ts';
import { buildArkChest } from '../structures/ark-chest.ts';
import { buildPillar, buildSea, buildLaver, buildStandingCherub } from '../structures/temple-parts.ts';
import {
  ashlarStone, beatenGold, bronze as bronzeTex, cedarWood, oliveWood, embroidered,
  carvedGold, goldPlanks, bronzePanel,
} from './textures.ts';
import { incenseAltarDetail, bevelBox, hanging, batchStatic, altarHorn } from './craft.ts';
import { figureFootprint, standCherubim, seatCherubim, coverGold } from './cherubim.ts';
import type { RigCrowd } from './rig-crowd.ts';
import { buildTempleGround, buildTempleLife, swapSeaOxen } from './temple-setting.ts';
import { masonryMaterial } from './jerusalem-masonry.ts';
import { timberMaterial } from './jerusalem-surfaces.ts';
import { TEMPLE_TOUR } from './temple-tour.ts';
import { PHONE } from './quality.ts';
import { castBronze } from './library/materials.ts';

// Solomon's temple, generated from the counts the text states.
//
// Primary passages: 1 Kings 6–8 and 2 Chronicles 3–4. Scripture measures this
// building more densely than any other object in the canon except Ezekiel's
// never-built temple — and every number below is one of those measurements.
// The first version of this file got the massing right and the house wrong:
// it lined the holy place with bare cedar when 6:21–22 say the whole house
// was overlaid with gold, carved with cherubim, palms and open flowers
// (6:29); it drew the cherubim facing each other when 2 Chr 3:13 has them
// facing the holy place; it called the door width unstated when 6:31 and
// 6:33 give it as a fraction of the wall; it forgot the ten lampstands, the
// ten tables, the windows, the ark, the gourds on the sea and the wheels on
// the bases. This version is built from the verses, read again.
//
//   1 Kgs 6:2     house 60 × 20 × 30 cubits
//   1 Kgs 6:3     porch 20 across the front, 10 deep
//   1 Kgs 6:4     windows, narrow and latticed ("严紧的窗棂")
//   1 Kgs 6:5–6   three storeys of side chambers round the house: 5, 6, 7
//                 wide, the beams resting on ledges, not in the wall
//   1 Kgs 6:8     the door to the chambers on the right (south) side, midway,
//                 with a winding stair inside
//   1 Kgs 6:9     roof of cedar beams and boards
//   1 Kgs 6:10    each storey five cubits high
//   1 Kgs 6:15    cedar on the walls floor to ceiling; cypress on the floor
//   1 Kgs 6:16–17 oracle 20 cubits at the rear; the house before it 40
//   1 Kgs 6:18    gourds and open flowers carved in the cedar; no stone seen
//   1 Kgs 6:20    oracle 20 × 20 × 20, overlaid with pure gold; the altar of
//                 cedar overlaid with gold
//   1 Kgs 6:21–22 the whole house overlaid with gold; chains of gold across
//                 the front of the oracle
//   1 Kgs 6:23–28 two cherubim of olive wood, 10 high, wings 5 + 5, the tips
//                 touching the walls and each other; overlaid with gold
//   1 Kgs 6:29    on all the walls, both rooms, carved cherubim, palms, open
//                 flowers
//   1 Kgs 6:30    the floor of both rooms overlaid with gold
//   1 Kgs 6:31–32 the oracle's doors of olive wood, a fifth of the wall
//                 (= 4 cubits), carved and gilded
//   1 Kgs 6:33–35 the house door: olive posts a fourth of the wall (= 5
//                 cubits), two folding leaves of cypress, carved and gilded
//   1 Kgs 6:36    the inner court: three courses of hewn stone, one of cedar
//   1 Kgs 7:15–22 Jachin and Boaz — see temple-parts.ts
//   1 Kgs 7:23–26 the molten sea — see temple-parts.ts
//   1 Kgs 7:27–39 ten bases and ten lavers, five each side; the sea on the
//                 south-east
//   1 Kgs 7:48–49 the golden altar, the table of the bread, ten lampstands
//                 five right and five left before the oracle
//   1 Kgs 8:6–8   the ark set under the cherubim's wings; the pole ends seen
//                 from the holy place
//   2 Chr 3:1     the site: Mount Moriah
//   2 Chr 3:4     the porch overlaid with gold within
//   2 Chr 3:13    the cherubim stand facing the house (the holy place)
//   2 Chr 3:14    the veil of blue, purple, crimson and fine linen, cherubim
//                 worked in it
//   2 Chr 4:1     the bronze altar, 20 × 20 × 10
//   2 Chr 4:7–8   ten lampstands and ten tables, five a side
//   2 Chr 4:9     the court gates overlaid with bronze
//
// Readings this model must NOT silently settle (the card carries both):
//   · pillars 18 cubits (1 Kgs 7:15) or 35 (2 Chr 3:15) — 18 is drawn
//   · pomegranates 200 (1 Kgs 7:20) or 100 (2 Chr 3:16) — 200 are drawn
//   · the sea 2,000 baths (1 Kgs 7:26) or 3,000 (2 Chr 4:5) — reported only
//   · the porch 120 high (2 Chr 3:4) — the house height is used
//   · one table (1 Kgs 7:48) or ten (2 Chr 4:8) — ten, one carrying the bread
//
// Not stated, and therefore display rather than measurement: roof pitch
// (flat), wall thickness (1 cubit), door heights, the number and size of the
// windows, the extent of the court, the profile of the sea's bowl, the form
// of the cherubim beyond height and span, the relief figures (silhouettes
// only), and a ramp to the altar (Exodus 20:26 forbids steps).

export interface Part { mesh: THREE.Object3D; ref: string; zh: string }

/** What the builder actually produced. Every field is a number the text
 *  gives — no "39 side chambers": the text counts storeys, not rooms. */
export interface TempleCounts {
  pillars: number;
  pomegranates: number;
  oxen: number;
  gourds: number;
  lavers: number;
  lampstands: number;
  tables: number;
  cherubim: number;
  storeys: number;
}

export interface Temple {
  group: THREE.Group;
  ready: Promise<boolean>;
  colliders: THREE.Box3[];
  /** Treads and ramps: they hold the walker up and never block them. The
   *  altar ramp and the winding stair of 6:8 are made of these — see
   *  src/walk/controls.ts for why a stair cannot be made of walls. */
  platforms: THREE.Box3[];
  /** The ground under the walker wherever the built work does not hold them
   *  up: the mount's own height field, so what a visitor stands on and what
   *  they can see are the same surface. */
  floorY: (x: number, z: number) => number;
  /** The veil's woven face, for a page that wants the crossing into the
   *  oracle to look like cloth rather than like a dissolve to black. */
  veilCanvas: HTMLCanvasElement;
  /** Half the paved summit, in metres. A visitor outside this is off the
   *  mount's top and may have no way back up. */
  summit: { halfX: number; halfZ: number };
  /** The veil of 2 Chr 3:14, and the plane it hangs in, so the page can press
   *  it as the camera goes through it. */
  veil: { group: THREE.Group; x: number };
  counts: TempleCounts;
  /** Named places the HUD can report, in metres after cubit is applied. */
  anchors: {
    porch: THREE.Vector3;
    holy: THREE.Vector3;
    debir: THREE.Vector3;
    sea: THREE.Vector3;
    jachin: THREE.Vector3;
    boaz: THREE.Vector3;
    altar: THREE.Vector3;
    /** top course of wood, for the stage's fire and smoke */
    altarFire: THREE.Vector3;
    hekhalDoor: { x: number; w: number; h: number };
    /** each lampstand's lamps (centre), metres */
    lampstands: THREE.Vector3[];
    flameOffsets: THREE.Vector3[];
    incense: THREE.Vector3; wisps: THREE.Group;
    /** feet of the lampstands, tables and the incense altar: centre x, z, half extents x, z (metres), for the lamp term's contact darkening */
    contacts: THREE.Vector4[];
    figureFeet: THREE.Vector4[];
    /** x of the oracle's front wall: windows over the oracle light the space above its lower ceiling, not the room */
    oracleFront: number;
    /** the latticed windows of 6:4: sill height, size, count, first centre (rearX + pitch/2) and the outer wall face |z| */
    windows: { y0: number; h: number; w: number; n: number; rearX: number; pitch: number; z: number };
  };
  /** the people in the court (moving; the page hands them to the stage as dynamic) */
  life: RigCrowd;
}

const TEX = {
  gold: beatenGold(),
  carved: carvedGold(2.6),
  planks: goldPlanks(),
  bronze: bronzeTex(),
  panel: bronzePanel(),
  stone: ashlarStone(),
  cedar: cedarWood(),
  olive: oliveWood(),
  // 2 Chr 3:14 names the cherubim on it, so the veil gets the embroidered
  // cloth the tabernacle's does and not the plain weave it had.
  veil: embroidered(true),
};
for (const surface of Object.values(TEX)) {
  surface.map.colorSpace = THREE.SRGBColorSpace;
  if (surface.normalMap) surface.normalMap.colorSpace = THREE.NoColorSpace;
}


function makeEmberTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#28201a';
  ctx.fillRect(0, 0, 128, 128);
  let seed = 29;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 75; i++) {
    const x = rnd() * 128, y = rnd() * 128, r = 4 + rnd() * 11;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(90, 80, 70, 0.36)');
    g.addColorStop(1, 'rgba(40, 32, 26, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 110; i++) {
    const x = rnd() * 128, y = rnd() * 128, r = 3 + rnd() * 11;
    const edgeDist = Math.hypot((x - 64) / 64, (y - 64) / 64);
    const heat = Math.max(0, 1 - edgeDist * 0.96) * (0.42 + rnd() * 0.58);
    if (heat <= 0.05) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, ${Math.round(148 + 82 * heat)}, 48, ${(0.8 * heat).toFixed(2)})`);
    g.addColorStop(0.45, `rgba(195, 68, 18, ${(0.34 * heat).toFixed(2)})`);
    g.addColorStop(1, 'rgba(38, 26, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}




// The gold maps (#f0d585) sit near real gold's F0 (1.0/0.78/0.34); the old tint 0xebffe0 multiplied green UP and pulled the
// metal olive. This one only takes blue down, so the reflection of a white-ish lit room keeps its saturation.


const M = {
  // A touch under white: at full strength the sunlit faces blew out to a
  // flat sheet and the courses in the texture vanished with them.
  stone: () => new THREE.MeshStandardMaterial({
    name: 'Temple ashlar', color: 0xe8ddc6, roughness: 0.88, metalness: 0,
    map: TEX.stone.map, normalMap: TEX.stone.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75), envMapIntensity: 0.62,
  }),
  cedar: () => new THREE.MeshStandardMaterial({
    name: 'Cedar', color: 0xffffff, roughness: 0.72,
    map: TEX.cedar.map, normalMap: TEX.cedar.normalMap,
    normalScale: new THREE.Vector2(0.62, 0.62),
  }),
  // A single conductor F0 for every gold surface; normal detail changes the finish only.
  carvedGold: () => sanctuaryGold('Interior carved gold', TEX.carved.normalMap, .8, THREE.DoubleSide, 'carved', TEX.carved.shadeMap ?? null),
  furnGold: () => sanctuaryGold('Interior furnishing gold', TEX.gold.normalMap, .28, THREE.FrontSide, 'furniture'),
  floorGold: () => sanctuaryGold('Interior gold floor', TEX.planks.normalMap, .35, THREE.FrontSide, 'floor'),
  gold: () => sanctuaryGold('Interior beaten gold', TEX.gold.normalMap, .28, THREE.FrontSide, 'leaf'),
  // Cast bronze (library/materials.ts castBronze): a dark warm metal with a patina written as code, not a pale stain map.
  bronze: () => castBronze({ tile: 2.4, name: 'Molten bronze' }),
  panel: () => castBronze({ tile: 2, name: 'Cast bronze panel', patina: 0.7 }),
  // Baked loaves: a crust of two browns, the crumb showing at the seams (procedural, no texture file).
  bread: () => breadFinish('Bread of the Presence'),
  // The great door's leaves: olive wood (6:33–34), named Interior so the room fill and probe reach them.
  doorOlive: () => sanctuaryGold('Door olive', TEX.olive.normalMap,.18,THREE.DoubleSide),
  olive: () => sanctuaryGold('Olive wood', TEX.olive.normalMap,.18),
  // The procedural weave and cherubim only (no generated texture over it); no emissive — cloth does not glow.
  veil: () => new THREE.MeshPhysicalMaterial({
    name: 'Interior veil', color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide, fog: false,
    map: TEX.veil.map, normalMap: TEX.veil.normalMap,
    sheen: 0.15, sheenColor: 0xffffff, sheenRoughness: 0.95,
  }),
  // Flagstones, not boards: broad stones of mixed length in uneven rows, each its own value, in the shader like the walls (the printed map drew one long
  // plank over and over).
  paving: (cubit: number) => {
    const m = masonryMaterial({ kind: 'sawn', color: '#cdbf9f', course: 2.1, len: [1.9, 3.5], groundY: -100, wallH: 200, roughness: 0.84 }, () => cubit);
    m.name = 'Court paving'; m.envMapIntensity = 0.58; return m;
  },
};

/** A door of two leaves hung on posts, each leaf folding in two (6:34), all
 *  standing open — a shut door was a wall the tour flew through. The relief
 *  of 6:32/35 (cherubim, palms, open flowers) is the carved-gold surface. */
function foldingDoor(
  height: number, width: number, thickness: number,
  wood: THREE.Material, carved: THREE.Material, open: number, fold: number, unbaked = false,
): THREE.Group {
  const g = new THREE.Group();
  const leaves: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const leafW = width / 2 - height * 0.006;
    const hinge = new THREE.Group();
    hinge.position.set(side * (width / 2), 0, 0);
    hinge.rotation.y = -side * open;
    g.add(hinge);
    leaves.push(hinge);
    // Each leaf is two panels; the outer panel hangs from the post, the
    // inner one folds back on it.
    const panelW = leafW / 2;
    const outer = bevelBox(panelW, height, thickness, wood, 0.004);
    outer.position.set(-side * panelW / 2, height / 2, 0);
    hinge.add(outer);
    const gilt = bevelBox(panelW * 0.8, height * 0.92, thickness * 0.3, carved, 0.002);
    gilt.position.set(-side * panelW / 2, height / 2, thickness * 0.55);
    hinge.add(gilt);
    const giltB = gilt.clone(); giltB.position.z = -thickness * 0.55; hinge.add(giltB);
    const knuckle = new THREE.Group();
    knuckle.position.set(-side * panelW, 0, 0);
    knuckle.rotation.y = side * fold;
    hinge.add(knuckle);
    const inner = bevelBox(panelW, height, thickness, wood, 0.004);
    inner.position.set(-side * panelW / 2, height / 2, 0);
    knuckle.add(inner);
    const gilt2 = bevelBox(panelW * 0.8, height * 0.92, thickness * 0.3, carved, 0.002);
    gilt2.position.set(-side * panelW / 2, height / 2, thickness * 0.55);
    knuckle.add(gilt2);
    const gilt2B = gilt2.clone(); gilt2B.position.z = -thickness * 0.55; knuckle.add(gilt2B);
  }
  // The great door's leaves stand in the court. The baked atlas gave the ext-set charts at the door (posts, both leaves, gilt)
  // no light at all, so they drew black; as ordinary lit meshes the sun, its shadow and the sky light them like any
  // other court surface.
  if (unbaked) g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.userData.dynamic = true; });
  g.userData.leaves = leaves;
  // Five-sided posts for the oracle door (6:31), four-square for the house
  // (6:33): the segment count is the text's word.
  return g;
}

export function buildTemple(cubit: number, opts: { time?: () => number } = {}): Temple {
  metalNote('temple');
  const g = new THREE.Group();
  const colliders: THREE.Box3[] = [];
  const platforms: THREE.Box3[] = [];
  /** A tread or a ramp surface, in world metres: it supports, never blocks. */
  const addTread = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
    platforms.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
  const C = (n: number) => n * cubit;
  const counts: TempleCounts = {
    pillars: 0, pomegranates: 0, oxen: 0, gourds: 0, lavers: 0,
    lampstands: 0, tables: 0, cherubim: 0, storeys: 0,
  };
  const addCollider = (o: THREE.Object3D) => {
    o.updateWorldMatrix(true, false);
    colliders.push(new THREE.Box3().setFromObject(o));
  };

  const animators: ((t: number) => void)[] = [];
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const emberTex = makeEmberTex();
  let prevAnimMs = -1;
  const animDriver = new THREE.Mesh(
    new THREE.PlaneGeometry(0.001, 0.001),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }),
  );
  animDriver.position.set(0, -1, 0);
  animDriver.frustumCulled = false;
  animDriver.userData.dynamic = true;
  animDriver.userData.noCast = true;
  animDriver.onBeforeRender = () => {
    if (reducedMotion) return;
    const now = performance.now();
    if (prevAnimMs >= 0 && now - prevAnimMs < 12) return;
    prevAnimMs = now;
    // the stage's clock when given (frozen in review shots, so a capture repeats), else wall time
    const t = opts.time ? opts.time() : now * 0.001;
    for (const fn of animators) fn(t);
  };
  g.add(animDriver);

  // House walls in sawn ashlar from the code: courses one cubit high (interpretive, labelled), the bond turning every
  // corner, joints tight — "stone prepared at the quarry" (1 Kgs 6:7). jerusalem-masonry.ts.
  const stone = masonryMaterial({ kind: 'sawn', color: '#e3d8c0', course: 1.0, len: [2.0, 3.4], groundY: 0, wallH: 30, roughness: 0.72 }, () => cubit);
  void M.stone;
  const cedar = M.cedar();
  cedar.defines = { ...cedar.defines, WALK_INTERIOR_FILL: '0.06' };
  const weatheredCedar = timberMaterial('#8a7a68', () => cubit, true);
  const gold = M.gold();
  // round 6 A2 (N2): the walls' carved leaf and the ceiling's beaten leaf are the even sanctuary's planes (flattened in the oracle). Same material objects as
  // before, so the baked batches do not change (a new material mismatches the lightmap, no bake in this phase); the ark, cherubim and floor are other finishes.
  evenPlane(gold);
  const furn = M.furnGold();
  // Linear gold F0, without an albedo map multiplying it orange a second time. Match the walls' reflection gain;
  // the Interior prefix includes the chest in the room probe. No emissive or additional source.
  const arkGold = sanctuaryGold('Interior Ark gold', null, .28, THREE.FrontSide, 'statue');
  const carved = evenPlane(M.carvedGold());
  for (const leaf of [gold,carved]) leaf.defines!.WALK_ORACLE_FINE = '1.50';
  const floorGold = M.floorGold();
  const bronze = M.bronze();
  const panel = M.panel();
  const olive = M.olive();
  const breadMat = M.bread();
  const doorWood = M.doorOlive();
  // The great door's gold is seen from the court: a room-named gold took the hekhal probe from outside and mirrored black.
  // 0.9 of what this gold is lit by, kept as a share: sanctuaryGold sets the carved finish's level up by what the relief's
  // shade takes away (textures.ts CARVE_CUT), and writing a flat 0.9 here would have taken the leaves' gold down with it.
  const doorGilt = M.carvedGold(); doorGilt.name = 'Door carved gold'; doorGilt.envMapIntensity *= 0.9 / FINISH.carved.env;

  // ── the site: MOUNT Moriah, 2 Chr 3:1 ─────────────────────────────────
  // The house stood on a mountain, at a threshing floor, and the canon speaks
  // of going UP to it. It used to stand on a slab in a flat plain, which is
  // the one thing 2 Chr 3:1 rules out. The mount is generated in
  // environment.ts, which explains what of its shape is the text's and what
  // is not; here the summit is levelled for the court, the paving is laid on
  // it, and the road comes up the south ridge.
  // The paving is cut close round the court — 164 × 96 cubits against the
  // court's 144 × 76 — and the rock of the summit runs four metres further.
  // A broader apron read as a plain: from anywhere a visitor stands, the fall
  // must start close enough to be seen, or the mountain is a rumour.
  const platW = C(164), platD = C(96), platH = C(3);
  // The shared Jerusalem hills (temple-setting.ts): Moriah a rounded summit levelled for the court, the City of
  // David ridge falling away south with the palace precinct's massing at the palace walk's own coordinates.
  const mount = buildTempleGround(cubit, platW / 2 + 4.5, platD / 2 + 4.5, PHONE);
  g.add(mount.group);
  mount.group.traverse((o) => { o.userData.dynamic = true; });
  const platform = new THREE.Mesh(new THREE.BoxGeometry(platW, platH, platD), M.paving(cubit));
  platform.position.y = -platH / 2;
  platform.receiveShadow = true;
  platform.userData.noCast = true;
  g.add(platform);
  // Standing on the paving is a fact about the world rather than an assumption
  // in the camera: the walker has a vertical axis, so the paving has to hold
  // them up.
  addCollider(platform);
  // The far hills start beyond the mount, and the ground they stand on is the
  // valley the mount falls to.
  // (The alpine far ridges are gone: the hills carry on to the haze line.)

  // ── house massing, 1 Kgs 6:2 ──────────────────────────────────────────
  // 60 long (east–west), 20 wide, 30 high, the interior at the stated
  // measures and one-cubit walls outside them. Front faces east (+x).
  const houseL = C(60), houseW = C(20), houseH = C(30);
  const wall = C(1);
  const frontX = houseL / 2;          // +30
  const rearX = -houseL / 2;          // −30
  const halfW = houseW / 2;           // ±10
  const debirL = C(20), debirH = C(20);
  const debirFrontX = rearX + debirL;  // −10

  // The floor: cypress boards overlaid with gold — 6:15, 6:30.
  const floor = bevelBox(houseL, C(0.15), houseW, floorGold, 0.003);
  floor.position.y = C(0.075);
  g.add(floor);
  addCollider(floor);

  /** A wall of ashlar with an opening cut through it (door or window row). */
  const ashlar = (w: number, h: number, t: number, x: number, y: number, z: number, rotY = 0) => {
    const m = bevelBox(w, h, t, stone, 0.01);
    m.position.set(x, y, z); m.rotation.y = rotY;
    g.add(m); addCollider(m);
    return m;
  };

  // The long walls, with the windows of 6:4 in a band above the side
  // chambers: the chambers rise to 18 cubits (6:6, 6:10), so the only wall a
  // window can pierce is above that. Seven each side, two cubits wide, five
  // high, latticed — number and size are display; the verse gives neither.
  const winY0 = C(21), winH = C(5), winW = C(2), winN = 7;
  for (const sz of [-1, 1]) {
    const z = sz * (halfW + wall / 2);
    ashlar(houseL + wall * 2, winY0, wall, 0, winY0 / 2, z);                     // below the windows
    ashlar(houseL + wall * 2, houseH - winY0 - winH, wall, 0, winY0 + winH + (houseH - winY0 - winH) / 2, z); // above
    const pitch = houseL / winN;
    // Windows centred at rearX + (i + ½)·pitch; the piers are what is left.
    for (let k = 0; k <= winN; k++) {
      const left = k === 0 ? rearX - wall : rearX + (k - 0.5) * pitch + winW / 2;
      const right = k === winN ? frontX + wall : rearX + (k + 0.5) * pitch - winW / 2;
      const pier = bevelBox(right - left, winH, wall, stone, 0.01);
      pier.position.set((left + right) / 2, winY0 + winH / 2, z);
      g.add(pier);
    }
    // The lattice ("窗棂"): cedar bars, three across and five up, in each
    // opening. Out of reach, so no collider.
    for (let i = 0; i < winN; i++) {
      const cx = rearX + (i + 0.5) * pitch;
      for (let k = 1; k < 4; k++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(C(0.08), winH, C(0.12)), cedar);
        bar.position.set(cx - winW / 2 + (winW * k) / 4, winY0 + winH / 2, z);
        g.add(bar);
      }
      for (let k = 1; k < 6; k++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(winW, C(0.08), C(0.12)), cedar);
        bar.position.set(cx, winY0 + (winH * k) / 6, z);
        g.add(bar);
      }
    }
  }
  // Rear wall.
  ashlar(houseW, houseH, wall, rearX - wall / 2, houseH / 2, 0, Math.PI / 2);
  // Front wall, with the door of 6:33: posts a fourth of the wall — a
  // five-cubit opening in a twenty-cubit front. Height is not given; twelve
  // cubits keeps the proportion of a doorway in a thirty-cubit front.
  const doorW = C(5), doorH = C(12);
  const jambW = (houseW - doorW) / 2;
  for (const sz of [-1, 1]) ashlar(jambW, houseH, wall, frontX + wall / 2, houseH / 2, sz * (doorW / 2 + jambW / 2), Math.PI / 2);
  ashlar(doorW, houseH - doorH, wall, frontX + wall / 2, doorH + (houseH - doorH) / 2, 0, Math.PI / 2);

  // ── the house within: gold on every face, carved — 6:15, 6:18, 6:21–22, 6:29
  // The old model lined the holy place with bare cedar. The text lines it
  // with cedar and then covers every board with gold, carved before the
  // gilding; what a reader sees is gold with the carving in it.
  const lining = C(0.08);
  const roomZ = halfW - lining / 2;
  for (const sz of [-1, 1]) {
    // Holy place, x −10…30; the oracle, x −30…−10 — the same surface, the
    // text's 6:29 covering both rooms.
    const wallH = bevelBox(houseL, houseH, lining, carved, 0.002);
    wallH.position.set(0, houseH / 2, sz * roomZ);
    g.add(wallH);
  }
  const rearLining = bevelBox(lining, houseH, houseW - lining * 2, carved, 0.002);
  rearLining.position.set(rearX + lining / 2, houseH / 2, 0);
  g.add(rearLining);
  const frontLining = bevelBox(lining, houseH - doorH, houseW - lining * 2, carved, 0.002);
  frontLining.position.set(frontX - lining / 2, doorH + (houseH - doorH) / 2, 0);
  g.add(frontLining);
  for (const sz of [-1, 1]) {
    const jamb = bevelBox(lining, doorH, jambW - lining, carved, 0.002);
    jamb.position.set(frontX - lining / 2, doorH / 2, sz * (doorW / 2 + (jambW - lining) / 2));
    g.add(jamb);
  }

  // The ceiling: cedar beams and boards (6:9), overlaid with gold like the
  // rest (6:22; 2 Chr 3:7 names the beams among the gilded work). Beams
  // across the width every three cubits, boards above them.
  const beamY = houseH - C(0.6);
  for (let x = rearX + C(1.5); x < frontX; x += C(3)) {
    const beam = bevelBox(C(0.8), C(1.2), houseW - lining * 2, gold, 0.006);
    beam.position.set(x, beamY, 0);
    g.add(beam);
  }
  const ceiling = bevelBox(houseL, lining, houseW, gold, 0.002);
  ceiling.position.set(0, houseH - lining / 2, 0);
  g.add(ceiling);
  // The oracle is a twenty-cubit cube (6:20): its own gilded ceiling at
  // twenty, with the upper rooms of 2 Chr 3:9 sealed above it.
  const debirCeiling = bevelBox(debirL, C(0.6), houseW - lining * 2, gold, 0.004);
  debirCeiling.position.set((rearX + debirFrontX) / 2, debirH + C(0.3), 0);
  g.add(debirCeiling);
  for (let x = rearX + C(1.5); x < debirFrontX; x += C(3)) {
    const beam = bevelBox(C(0.7), C(1.0), houseW - lining * 2, gold, 0.006);
    beam.position.set(x, debirH - C(0.5), 0);
    g.add(beam);
  }

  // The roof, seen from outside: cedar (6:9), flat — 6:9 gives a height and
  // never a pitch. A cedar cornice runs the top of the walls.
  const roof = bevelBox(houseL + wall * 2, C(0.5), houseW + wall * 2, cedar, 0.01);
  roof.position.y = houseH + C(0.25);
  g.add(roof); addCollider(roof);
  const cornice = bevelBox(houseL + wall * 2 + C(0.6), C(0.6), houseW + wall * 2 + C(0.6), cedar, 0.02);
  cornice.position.y = houseH - C(0.3);
  g.add(cornice);

  // ── the partition and the oracle door, 6:16, 6:31–32; the veil, 2 Chr 3:14
  // Cedar, gilded and carved like the rest, full height, with the oracle
  // doorway a fifth of the wall — four cubits — and two olive-wood leaves
  // standing open. The veil hangs in the opening behind them.
  const oracleDoorW = C(4), oracleDoorH = C(10);
  const partT = C(0.6);
  const partJamb = (houseW - lining * 2 - oracleDoorW) / 2;
  for (const sz of [-1, 1]) {
    const seg = bevelBox(partT, houseH, partJamb, carved, 0.003);
    seg.position.set(debirFrontX, houseH / 2, sz * (oracleDoorW / 2 + partJamb / 2));
    g.add(seg); addCollider(seg);
  }
  const partHead = bevelBox(partT, houseH - oracleDoorH, oracleDoorW, carved, 0.003);
  partHead.position.set(debirFrontX, oracleDoorH + (houseH - oracleDoorH) / 2, 0);
  g.add(partHead); addCollider(partHead);
  const oracleDoor = foldingDoor(oracleDoorH, oracleDoorW, C(0.15), olive, carved, THREE.MathUtils.degToRad(150), 0);
  oracleDoor.position.set(debirFrontX + partT / 2, 0, 0);
  oracleDoor.rotation.y = -Math.PI / 2;
  g.add(oracleDoor);
  for (const leaf of oracleDoor.userData.leaves as THREE.Group[]) addCollider(leaf);
  const veil = hanging(oracleDoorW, oracleDoorH * 0.98, M.veil());
  veil.rotation.y = Math.PI / 2;
  veil.position.set(debirFrontX - partT / 2 - C(0.1), 0, 0);
  // Kept out of the static batch: the page presses this cloth as the tour
  // crosses it, and a merged mesh cannot be deformed.
  veil.traverse((o) => { o.userData.dynamic = true; });
  g.add(veil);
  // No free walk through the veil; the tour cuts past it. A collider keeps
  // WASD out.
  addCollider(veil);
  // Chains of gold across the front of the oracle — 6:21. Four festoons
  // slung between gilded rings, above the doorway.
  for (let i = 0; i < 4; i++) {
    const z0 = -halfW + C(2) + i * C(4), z1 = z0 + C(4);
    const top = oracleDoorH + C(3.5);
    const chain = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(debirFrontX + partT / 2 + C(0.2), top, z0),
      new THREE.Vector3(debirFrontX + partT / 2 + C(0.6), top - C(1.6), (z0 + z1) / 2),
      new THREE.Vector3(debirFrontX + partT / 2 + C(0.2), top, z1)), 16, C(0.06), 6, false), gold);
    g.add(chain);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(C(0.16), C(0.04), 6, 16), gold);
    ring.position.set(debirFrontX + partT / 2 + C(0.15), top, z0); ring.rotation.y = Math.PI / 2;
    g.add(ring);
  }

  // ── the house door, 6:33–35: cypress leaves, olive posts, gilded ────────
  const door = foldingDoor(doorH, doorW, C(0.18), doorWood, doorGilt, THREE.MathUtils.degToRad(155), THREE.MathUtils.degToRad(20), true);
  door.position.set(frontX + wall, 0, 0);
  door.rotation.y = -Math.PI / 2;
  g.add(door);
  for (const leaf of door.userData.leaves as THREE.Group[]) addCollider(leaf);
  for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(C(0.28), C(0.3), doorH + C(0.4), 4), olive);
    post.position.set(frontX + wall, (doorH + C(0.4)) / 2, sz * (doorW / 2 + C(0.3)));
    post.rotation.y = Math.PI / 4;
    post.userData.dynamic = true;   // same unlit-atlas fault as the leaves (see foldingDoor)
    g.add(post);
  }

  // ── cherubim of the oracle, 1 Kgs 6:23–28; 2 Chr 3:10–13 ──────────────
  // Ten cubits high, wings five and five: one tip at each wall, the inner
  // tips meeting at the middle of the room — so they stand side by side
  // across the width at z = ±5 — and they face the holy place (2 Chr 3:13):
  // a visitor at the veil meets them face on.
  const debirMidX = (rearX + debirFrontX) / 2;
  // Round 6 step 15 (P1-10): the figures themselves are render/../cherubim.ts (a robed, winged, one-faced figure standing on its feet; wings in three
  // feather tracts, five cubits each to the cubit). The coded placeholders below stay in the scene as a ghost: their batch is in the temple's bake
  // layout and the temple is not re-baked, so they keep their place and their hash and their material is switched off once the figures stand
  // (or stays on, as it was, if the model cannot be had). Their colliders serve the new figures: same feet, same span.
  const ghostGold = sanctuaryGold('Interior Ark gold', null, .28, THREE.FrontSide, 'statue');
  ghostGold.userData.cherubGhost = true;
  const cherubSpots: THREE.Vector3[] = [];
  for (const sz of [-1, 1]) {
    const cherub = buildStandingCherub(cubit, ghostGold);
    cherub.position.set(debirMidX - C(2), 0, sz * C(5));
    g.add(cherub);
    addCollider(cherub);
    cherubSpots.push(cherub.position.clone().setY(C(.15)));
    counts.cherubim++;
  }
  const figureFeet = cherubSpots.map(at => new THREE.Vector4(at.x, at.z, 0, 0));
  arkGold.defines!.WALK_FEATHERS = '';
  // Round 6 B5 K6: the oracle figures are one carved body: no world-aligned sheet grid across the robe (and no per-sheet tone). Their own clone, as the
  // cover's figures have in coverGold.
  const figureGold = arkGold.clone();
  // Even at the 1.10 object ceiling the figure stays under the wall.
  figureGold.envMapIntensity = ghostGold.envMapIntensity = METAL.figure;
  figureGold.defines = { ...arkGold.defines, WALK_ONE_PIECE: '' };
  const cherubimReady = standCherubim(g, cherubSpots, cubit, figureGold, ghostGold).then(loaded => {
    if (loaded) {
      const standing = g.children.filter(o => o.userData.cherub === 'standing') as THREE.Mesh[];
      standing.forEach((mesh, i) => figureFeet[i]!.copy(figureFootprint(mesh.geometry, mesh.position, cubit)));
    }
    return loaded;
  });
  // The ark set under their wings — 1 Kgs 8:6–8 — the same object the
  // measurement card builds, its poles toward the door so their ends could
  // be seen from the holy place (8:8).
  let coverReady: Promise<boolean>;
  {
    const ark = buildArkChest(cubit);
    applyArkGold(ark);
    coverReady = seatCherubim(ark, cubit, coverGold(ark));   // the cover's two kneeling figures, of one piece with it (round 6 step 15); dynamic, like the chest
    ark.position.set(debirMidX - C(2), 0, 0);
    g.add(ark);
    addCollider(ark);

    // No light of its own in the oracle (spec §3.2 MUST 8; the church's rule: no light-beam 'presence'). The room is
    // as dark as the text keeps it (1 Kgs 8:12); what reaches it is the hekhal's lamplight through the doorway.
  }

  // ── the holy place: lampstands, tables, the golden altar ──────────────
  // Ten lampstands of pure gold, five on the right and five on the left
  // before the oracle (7:49; 2 Chr 4:7); ten tables, five a side (2 Chr
  // 4:8) — Kings names one table of the bread (7:48), so one of the ten
  // carries the twelve loaves; the golden altar before the oracle (6:20–22,
  // 7:48). The Exodus dimensions are used for the furniture Exodus measures.
  // As in the tabernacle: the flame is HDR, above the bloom threshold, and bloom makes its glow. The old painted
  // halo (an 8×6 additive sphere) read as a flat octagon disc behind each flame at close range (spec §2.9).
  const {geometry:flameGeo, material:flameMat} = oilFlame(cubit);
  const oilMat = new THREE.MeshBasicMaterial({ color: 0xffc663 });
  const oilGeo = new THREE.CircleGeometry(0.014, 10);
  oilGeo.rotateX(-Math.PI / 2);
  const flamePositions: { x: number; y: number; z: number; phase: number }[] = [];
  const lampstandTops: THREE.Vector3[] = [];
  const contacts: THREE.Vector4[] = [];
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = debirFrontX + C(3) + i * C(3);
      const z = sz * C(7.2);
      const { group: lamp } = buildMenorah(1.5);
      lamp.remove(lamp.children[0]!);
      const foot = new THREE.Mesh(new THREE.LatheGeometry(
        [[0, 0], [0.25, 0.01], [0.27, 0.04], [0.24, 0.08], [0.13, 0.13], [0.065, 0.22]].map(([r, y]) => new THREE.Vector2(r, y)), 40), furn);
      lamp.add(foot);
      lamp.traverse((o) => { if (o instanceof THREE.Mesh) o.material = furn; });
      lamp.position.set(x, 0, z);
      lampstandTops.push(new THREE.Vector3(x, 7.5 * (1.5 / 8.6) + 0.1, z));
      contacts.push(new THREE.Vector4(x, z, 0.27, 0.27));
      lamp.rotation.y = Math.PI / 2;
      g.add(lamp);
      addCollider(lamp);
      counts.lampstands++;
      const tools = lampTools(cubit,furn);
      tools.position.set(x,C(.54),z-Math.sign(z)*C(.95));
      g.add(tools);
      // Each flame stands on the centre of its own bowl's rim, straight up in the world (menorah.ts lampTops).
      lamp.updateMatrix();
      (lamp.userData.lampTops as THREE.Vector3[]).forEach((top, k) => {
        const w = top.clone().applyMatrix4(lamp.matrix);
        flamePositions.push({ x: w.x, y: w.y, z: w.z, phase: (counts.lampstands * 7 + k) * 0.91 });
      });
    }

  }
  const flameInst = new THREE.InstancedMesh(flameGeo, flameMat, flamePositions.length);
  const oilInst = new THREE.InstancedMesh(oilGeo, oilMat, flamePositions.length);
  flameInst.userData.flames = true;
  flameInst.userData.dynamic = oilInst.userData.dynamic = true;
  flameInst.userData.noCast = oilInst.userData.noCast = true;
  const fDummy = new THREE.Object3D();
  const flameColor = new THREE.Color();
  flamePositions.forEach((fp, idx) => {
    fDummy.position.set(fp.x, fp.y - 0.001, fp.z); fDummy.rotation.set(0, 0, 0); fDummy.scale.setScalar(1);
    fDummy.updateMatrix(); oilInst.setMatrixAt(idx, fDummy.matrix);
    fDummy.position.set(fp.x, fp.y, fp.z); fDummy.updateMatrix();
    flameInst.setMatrixAt(idx, fDummy.matrix);
    flameInst.setColorAt(idx, flameColor);
  });
  g.add(oilInst, flameInst);
  animators.push((t) => {
    for (let idx = 0; idx < flamePositions.length; idx++) {
      const fp = flamePositions[idx]!;
      const flicker = 1+.06*Math.sin(t*5.6+fp.phase);
      flameInst.setColorAt(idx, flameColor.setRGB(flicker,flicker,flicker));
      const sy = 1+.06*Math.sin(t*7+fp.phase);
      fDummy.position.set(fp.x, fp.y, fp.z);
      fDummy.rotation.set(0, 0, Math.sin(t * 4.2 + fp.phase) * 0.025);
      fDummy.scale.set(1 - (sy - 1) * 0.25, sy, 1 - (sy - 1) * 0.25);
      fDummy.updateMatrix();
      flameInst.setMatrixAt(idx, fDummy.matrix);
    }
    flameInst.instanceMatrix.needsUpdate = true;
    if (flameInst.instanceColor) flameInst.instanceColor.needsUpdate=true;
  });

  const extraBread = new THREE.InstancedMesh(dressLoaf(bevelBox(C(.27),C(.11),C(.36),breadMat,.03).geometry,cubit,true,false),breadMat,108);
  extraBread.userData.dynamic = true;
  extraBread.name = 'Loaves on the nine other tables';
  let loafIndex = 0;
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = C(4) + i * C(4.5);
      const z = sz * C(7.6);
      const table = new THREE.Group();
      // A table of acacia overlaid with gold (Ex 25:23–24): top, an apron under it, a crown of gold round the edge,
      // and four legs with a gilded ring each.
      const top = bevelBox(C(2), C(0.12), C(1), furn, 0.004);
      top.position.y = C(1.44);
      table.add(top);
      const apron = bevelBox(C(1.9), C(0.2), C(0.9), furn, 0.004);
      apron.position.y = C(1.28);
      table.add(apron);
      for (const s2 of [-1, 1]) {
        const border = bevelBox(C(2.05), C(0.15), C(0.07), furn, 0.004);
        border.position.set(0, C(1.49), s2 * C(0.5)); table.add(border);
        const end = bevelBox(C(0.07), C(0.15), C(1.0), furn, 0.004);
        end.position.set(s2 * C(1.0), C(1.49), 0); table.add(end);
      }
      for (const [sx, s2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(C(0.07), C(0.07), C(1.5), 10), furn);
        leg.position.set(sx * C(0.88), C(0.75), s2 * C(0.38));
        table.add(leg);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(C(0.085), C(0.025), 6, 14), furn);
        ring.rotation.x = Math.PI / 2; ring.position.set(sx * C(0.88), C(1.1), s2 * C(0.38));
        table.add(ring);
      }
      {
        // The bread of the Presence: twelve loaves in two rows of six — Lev 24:5–6.
        for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) {
          const u=(k-2.5)*C(.3), v=(r-.5)*C(.46), y=C(1.555);
          if(sz>0 && i===0){
            const loaf = bevelBox(C(.27),C(.11),C(.36),breadMat,.03);
            dressLoaf(loaf.geometry,cubit,true,true,u);
            loaf.position.set(u,y,v); table.add(loaf);
          } else {
            const matrix = new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(x+v,y,z-u*2/3);
            extraBread.setMatrixAt(loafIndex++,matrix);
          }
        }
      }
      table.position.set(x, 0, z);
      table.rotation.y = Math.PI / 2;
      contacts.push(new THREE.Vector4(x, z, C(0.5), C(1)));
      g.add(table);
      addCollider(table);
      counts.tables++;
      table.add(vessels(cubit,furn,true));
    }
  }
  extraBread.receiveShadow=true; g.add(extraBread);
  // The golden altar before the oracle — 6:20, 6:22, 7:48; Exodus 30:1–3
  // gives a cubit square and two high, with horns and a moulding.
  const incense = new THREE.Group();
  const iBody = bevelBox(C(1), C(2), C(1), furn, 0.01);
  iBody.position.y = C(1);
  incense.add(iBody);
  const moulding = new THREE.Mesh(new THREE.BoxGeometry(C(1.1), C(0.08), C(1.1)), furn);
  moulding.position.y = C(2) - C(0.04);
  incense.add(moulding);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const horn = altarHorn(C(0.3), C(0.085), furn);
    horn.rotation.y = Math.atan2(-sz, sx);
    horn.position.set(sx * C(0.42), C(2), sz * C(0.42));
    incense.add(horn);
  }
  incense.add(incenseAltarDetail(C(1), furn));
  incense.position.set(debirFrontX + C(2.6), 0, 0);
  contacts.push(new THREE.Vector4(debirFrontX + C(2.6), 0, C(0.5), C(0.5)));
  g.add(incense);
  addCollider(incense);

  const iCoalsMat = new THREE.MeshStandardMaterial({
    color: 0x2a140d, roughness: 0.9, map: emberTex, emissiveMap: emberTex,
    emissive: new THREE.Color(0xff8438), emissiveIntensity: 1.55,
  });
  const iCoals = new THREE.Mesh(new THREE.PlaneGeometry(C(0.72), C(0.72)), iCoalsMat);
  iCoals.rotation.x = -Math.PI / 2;
  iCoals.position.set(debirFrontX + C(2.6), C(2.01), 0);
  iCoals.userData.dynamic = true;
  iCoals.userData.noCast = true;
  g.add(iCoals);
  const thread=incenseThreads(cubit);
  thread.position.copy(iCoals.position);
  g.add(thread);
  animators.push(t => {
    iCoalsMat.emissiveIntensity = 1.55*(.9+.08*Math.sin(t*2.2));
    thread.rotation.y = .65*Math.sin(incensePhase(t)*.7);
  });

  // ── the porch, 1 Kgs 6:3; 2 Chr 3:4 ───────────────────────────────────
  // Twenty across the front, ten deep, gilded within. Its height is the
  // house's; 2 Chr 3:4's 120 is on the card as the disputed reading it is.
  const porchD = C(10);
  const porchCX = frontX + wall + porchD / 2;
  for (const sz of [-1, 1]) {
    const side = bevelBox(porchD, houseH, wall, stone, 0.01);
    side.position.set(porchCX, houseH / 2, sz * (halfW + wall / 2));
    g.add(side); addCollider(side);
    const inner = bevelBox(porchD, houseH, lining, carved, 0.002);
    inner.position.set(porchCX, houseH / 2, sz * (halfW - lining / 2));
    g.add(inner);
  }
  const porchRoof = bevelBox(porchD + wall, C(0.5), houseW + wall * 2, cedar, 0.01);
  porchRoof.position.set(porchCX + wall / 2, houseH + C(0.25), 0);
  g.add(porchRoof);
  const porchCeiling = bevelBox(porchD, lining, houseW, gold, 0.002);
  porchCeiling.position.set(porchCX, houseH - lining / 2, 0);
  g.add(porchCeiling);
  // The front of the porch: a lintel beam across the open face.
  const porchLintel = bevelBox(wall, C(3), houseW + wall * 2, stone, 0.01);
  porchLintel.position.set(frontX + wall + porchD + wall / 2, houseH - C(1.5), 0);
  g.add(porchLintel);
  const porchFloor = bevelBox(porchD, C(0.2), houseW, stone, 0.008);
  porchFloor.position.set(porchCX, C(0.1), 0);
  g.add(porchFloor); addCollider(porchFloor);
  // Three shallow steps up to the porch floor — display, so the threshold
  // is not a lip to trip on.
  for (let i = 0; i < 3; i++) {
    const h = C(0.2) * (3 - i) / 3;
    const step = bevelBox(C(0.8), h, houseW, stone, 0.006);
    step.position.set(frontX + wall + porchD + wall + C(0.4) + i * C(0.8), h / 2, 0);
    g.add(step);
  }

  // ── Jachin and Boaz, 1 Kgs 7:15–22 ────────────────────────────────────
  // Before the porch; the right pillar (Jachin) on the south, the left
  // (Boaz) on the north: Kings counts right and left as the house itself
  // faces, east, for its "right side" is the south (7:39). Kings' 18 cubits and 200 pomegranates.
  const pillarX = frontX + wall + porchD + wall + C(4);
  const jachinZ = -C(5.5), boazZ = C(5.5);
  for (const z of [boazZ, jachinZ]) {
    const { group: p, pomegranates } = buildPillar({ cubit, height: 18, girth: 12, capital: 5, pomegranates: 200, lily: 'both' }, bronze);
    p.position.set(pillarX, 0, z);
    p.userData.pillar = z === jachinZ ? 'Jachin' : 'Boaz';
    g.add(p);
    addCollider(p.children[0]!);
    counts.pillars++;
    counts.pomegranates += pomegranates;
  }

  // ── the molten sea, 1 Kgs 7:23–26 ─────────────────────────────────────
  // On the south-east (7:39; 2 Chr 4:10): on the left of one who goes in.
  const { group: sea, oxen, gourds } = buildSea({ cubit, diameter: 10, height: 5, girth: 30 }, bronze);
  sea.position.set(frontX + C(12), 0, -halfW - C(14));
  g.add(sea);
  // The twelve oxen take the authored cast-bronze form (ruling 7); the coded ones stay out of the batch so they
  // can be hidden when it loads.
  sea.traverse((o) => { if (Math.abs(o.scale.x - cubit * 1.55) < 1e-6) o.traverse((q) => { q.userData.dynamic = true; }); });
  const ready = Promise.all([swapSeaOxen(sea, cubit * 1.55, bronze), cherubimReady, coverReady]).then(([oxen]) => oxen);
  addCollider(sea);
  counts.oxen += oxen; counts.gourds += gourds;

  const waterMat = basinWater();
  const seaWater = new THREE.Mesh(new THREE.CircleGeometry(C(4.86), 96).rotateX(-Math.PI / 2), waterMat);
  seaWater.position.set(sea.position.x, C(1.283 + 4.79), sea.position.z);
  seaWater.userData.dynamic = true;
  seaWater.userData.noCast = true;
  g.add(seaWater);


  // ── ten lavers on their bases, 1 Kgs 7:27–39 ──────────────────────────
  // Five on the south side of the house, five on the north. Where along the
  // side each one stands is not given. The north row is evenly spaced; the
  // south row leaves the way to the chambers' door clear, because a base four
  // cubits square standing in a doorway two and a half cubits wide is a door
  // nobody can use — which is exactly what the even spacing produced, and it
  // took a bot walking into it to notice.
  const LAVER_X = {
    north: [-18, -8, 2, 12, 22],
    south: [-26, -16, 6, 16, 26],
  };
  const laverWaterInst = new THREE.InstancedMesh(
    new THREE.CircleGeometry(C(1.74), 32).rotateX(-Math.PI / 2),
    waterMat,
    10,
  );
  laverWaterInst.userData.dynamic = true;
  laverWaterInst.userData.noCast = true;
  const laverWaterDummy = new THREE.Object3D();
  for (let i = 0; i < 5; i++) {
    for (const sz of [-1, 1]) {
      const stand = buildLaver(cubit, bronze, panel);
      stand.position.set(C((sz < 0 ? LAVER_X.south : LAVER_X.north)[i]!), 0, sz * (halfW + C(8)));
      stand.rotation.y = sz > 0 ? Math.PI : 0;
      g.add(stand);
      addCollider(stand);
      laverWaterDummy.position.set(stand.position.x, C(4.79), stand.position.z);
      laverWaterDummy.updateMatrix();
      laverWaterInst.setMatrixAt(counts.lavers, laverWaterDummy.matrix);
      counts.lavers++;
    }
  }
  g.add(laverWaterInst);

  // ── the bronze altar, 2 Chr 4:1 ───────────────────────────────────────
  // Twenty cubits square and ten high, before the house. Its construction
  // is not described; a cast shell with a hearth ledge, horns at the corners
  // (1 Kgs 1:50 assumes them), and a ramp on the south — Exodus 20:26
  // forbids steps — which is a display choice the dialog owns.
  const altarL = C(20), altarH = C(10);
  const altar = new THREE.Group();
  for (const side of [-1, 1]) {
    const w1 = bevelBox(altarL, altarH, C(0.4), bronze, 0.012);
    w1.position.set(0, altarH / 2, side * (altarL / 2 - C(0.2)));
    altar.add(w1);
    const w2 = bevelBox(C(0.4), altarH, altarL - C(0.8), bronze, 0.012);
    w2.position.set(side * (altarL / 2 - C(0.2)), altarH / 2, 0);
    altar.add(w2);
  }
  const hearth = bevelBox(altarL - C(0.8), C(0.3), altarL - C(0.8), bronze, 0.01);
  hearth.position.y = altarH - C(0.6);
  altar.add(hearth);
  const ledge = bevelBox(altarL + C(0.6), C(0.4), altarL + C(0.6), bronze, 0.01);
  ledge.position.y = altarH * 0.5;
  altar.add(ledge);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const horn = altarHorn(C(1.2), C(0.28), bronze);
    horn.name = 'altar-horn';
    horn.rotation.y = Math.atan2(-dz, dx);
    horn.position.set(dx * (altarL / 2 - C(0.3)), altarH, dz * (altarL / 2 - C(0.3)));
    altar.add(horn);
  }
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(C(6), altarH, C(22)), bronze);
  ramp.geometry.translate(0, altarH / 2, 0);
  // A wedge: shear the box into a ramp rising toward the altar.
  const rp = ramp.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rp.count; i++) {
    const z = rp.getZ(i);
    if (z < 0) rp.setY(i, rp.getY(i) * Math.max(0.02, (z + C(11)) / C(22)) );
  }
  ramp.geometry.computeVertexNormals();
  ramp.position.set(0, 0, -altarL / 2 - C(11));
  altar.add(ramp);
  altar.position.set(frontX + wall + porchD + wall + C(19), 0, 0);
  g.add(altar);
  // Two colliders, not one: a single box round altar-plus-ramp is a block
  // thirty cubits long that the lane past the pillars runs straight into.
  altar.updateWorldMatrix(true, true);
  const altarBody = new THREE.Box3();
  const horns = altar.children.filter((c) => c.name === 'altar-horn');
  for (const child of altar.children) {
    if (child === ramp || horns.includes(child)) continue;
    altarBody.expandByObject(child);
  }
  colliders.push(altarBody);
  // The horns are four posts on the corners, not a lid over the whole altar.
  // Rolled into the body box they raised its top by their own height, so a
  // visitor who walked up the ramp ended standing half a metre above the
  // hearth on nothing at all.
  for (const horn of horns) addCollider(horn);
  // And the ramp is a ramp. It was a solid box: ten cubits of bronze wall
  // that a visitor walked into and stopped at, on the one part of the court
  // the text builds specifically to be walked UP (Exodus 20:26 forbids steps,
  // so this is a slope). The wedge rises from the ground at its south end to
  // the altar's full height at its north; the treads below trace that same
  // line, one every 13 cm, which is under the walker's own step height.
  const rampZ0 = altar.position.z - altarL / 2 - C(22);
  const rampZ1 = altar.position.z - altarL / 2;
  const RAMP_TREADS = 34;
  for (let i = 0; i < RAMP_TREADS; i++) {
    const z0 = THREE.MathUtils.lerp(rampZ0, rampZ1, i / RAMP_TREADS);
    const z1 = THREE.MathUtils.lerp(rampZ0, rampZ1, (i + 1) / RAMP_TREADS);
    const top = (altarH * (i + 1)) / RAMP_TREADS;
    addTread(altar.position.x - C(3), top - C(0.5), z0, altar.position.x + C(3), top, z1);
    // the wedge under the tread is bronze too: without it the walker went into the ramp from either side, and out through the other
    colliders.push(new THREE.Box3(new THREE.Vector3(altar.position.x - C(3), 0, z0), new THREE.Vector3(altar.position.x + C(3), top, z1)));
  }

  // Outside the collider, so the ramp and footing stay as built.
  const bed = altarHearth(altarL - C(.8), altarL - C(.8), 1, 107);
  bed.position.set(altar.position.x, altarH - C(.45), 0);
  g.add(bed);

  // ── side chambers, 1 Kgs 6:5–10; the door and the winding stair, 6:8 ──
  // Three storeys round the north, south and west — not the front — five,
  // six and seven cubits wide, each five high, the beams of every storey
  // resting on a ledge in the wall so the upper storeys stand a cubit
  // further out than the one below: the annex steps outward as it rises.
  //
  // 6:8 puts the door on the right (south) side, midway, "and they went up by
  // winding stairs into the middle chamber, and out of the middle into the
  // third". That sentence describes the one part of this building whose whole
  // purpose is to be climbed, and the first version drew it as a dark panel
  // painted on a solid wall. There is now a stair well cut through all three
  // storeys at that door, a winding stair inside it, and a way out at the top
  // onto the roof of the chambers — which is also the only place a visitor
  // can stand and see the house from above without leaving the ground.
  const storeys: { y0: number; w: number }[] = [
    { y0: 0, w: C(5) }, { y0: C(5), w: C(6) }, { y0: C(10), w: C(7) },
  ];
  const storeyH = C(5);
  // The well is nine cubits along the wall, which is wider than the stair
  // needs: the door stands at one end of it and the stair at the other, so a
  // visitor steps in onto a floor rather than onto a tread. With the stair
  // centred on the door, the treads reach into the doorway, the first one
  // lifts you three quarters of a metre, and then the lintel is at your
  // forehead and you can go nowhere at all. That was measured, not imagined.
  const shaftHalf = C(4.5);
  const shaftZ = -(halfW + wall + C(2.15));       // the stair's axis, clear of both walls
  const stairX = C(1.6);                          // …and at the east end of the well
  const chamberTop = C(15);
  const chamberDoorW = C(2.4), chamberDoorH = C(4.5), chamberDoorX = -C(2.6);
  for (const st of storeys) {
    // North: one run, unbroken.
    const north = bevelBox(houseL + wall * 2, storeyH, st.w, stone, 0.01);
    north.position.set(0, st.y0 + storeyH / 2, halfW + wall + st.w / 2);
    g.add(north); addCollider(north);
    // South: the same run, in two lengths, with the stair well between them.
    for (const sx of [-1, 1]) {
      const outer = sx < 0 ? rearX - wall : frontX + wall;
      const len = Math.abs(outer) - shaftHalf;
      const run = bevelBox(len, storeyH, st.w, stone, 0.01);
      run.position.set(sx * (shaftHalf + len / 2), st.y0 + storeyH / 2, -(halfW + wall + st.w / 2));
      g.add(run); addCollider(run);
    }
    // The well's own outer face, in line with this storey's face. The lowest
    // one is the door of 6:8: two jambs and a lintel, and an opening a person
    // walks through rather than a dark rectangle painted on stone.
    const faceZ = -(halfW + wall + st.w) + C(0.35);
    if (st.y0 === 0) {
      for (const sx of [-1, 1]) {
        const edge = sx * shaftHalf;
        const inner = chamberDoorX + sx * chamberDoorW / 2;
        const jambW = Math.abs(edge - inner);
        const jamb = bevelBox(jambW, storeyH, C(0.7), stone, 0.01);
        jamb.position.set((edge + inner) / 2, storeyH / 2, faceZ);
        g.add(jamb); addCollider(jamb);
      }
      const head = bevelBox(chamberDoorW, storeyH - chamberDoorH, C(0.7), stone, 0.01);
      head.position.set(chamberDoorX, chamberDoorH + (storeyH - chamberDoorH) / 2, faceZ);
      g.add(head); addCollider(head);
      const lintel = bevelBox(chamberDoorW + C(0.8), C(0.4), C(0.9), cedar, 0.006);
      lintel.position.set(chamberDoorX, chamberDoorH + C(0.2), faceZ);
      g.add(lintel);
    } else {
      const face = bevelBox(shaftHalf * 2, storeyH, C(0.7), stone, 0.01);
      face.position.set(0, st.y0 + storeyH / 2, faceZ);
      g.add(face); addCollider(face);
    }
    // The cedar beam course each storey rests on (6:6, 6:10). Broken at the
    // well like the run it sits on, so no beam crosses the stair.
    const beamN = bevelBox(houseL + wall * 2 + st.w * 0.2, C(0.35), st.w + C(0.25), cedar, 0.006);
    beamN.position.set(0, st.y0 + storeyH, halfW + wall + st.w / 2);
    g.add(beamN);
    for (const sx of [-1, 1]) {
      const outer = sx < 0 ? rearX - wall - st.w * 0.1 : frontX + wall + st.w * 0.1;
      const len = Math.abs(outer) - shaftHalf;
      const beamS = bevelBox(len, C(0.35), st.w + C(0.25), cedar, 0.006);
      beamS.position.set(sx * (shaftHalf + len / 2), st.y0 + storeyH, -(halfW + wall + st.w / 2));
      g.add(beamS);
    }
    const west = bevelBox(st.w, storeyH, houseW + wall * 2 + st.w * 2, stone, 0.01);
    west.position.set(rearX - wall - st.w / 2, st.y0 + storeyH / 2, 0);
    g.add(west); addCollider(west);
    const beamW = bevelBox(st.w + C(0.25), C(0.35), houseW + wall * 2 + st.w * 2 + C(0.3), cedar, 0.006);
    beamW.position.set(rearX - wall - st.w / 2, st.y0 + storeyH, 0);
    g.add(beamW);
    counts.storeys++;
  }

  // The winding stair itself: a newel of cedar with wedge treads round it,
  // rising the fifteen cubits of the three storeys in 36 steps of five
  // twelfths of a cubit — a rise of 18 cm, which is a stair, not a ladder.
  // Two and a quarter turns, ending facing the roof so the last tread is a
  // step and not a leap. The treads are platforms, never walls: see
  // src/walk/controls.ts on why a spiral made of boxes is otherwise solid.
  const STAIR_STEPS = 36;
  const stairR = C(2.1), newelR = C(0.45), treadT = C(0.3);
  const walkR = (newelR + stairR) / 2;
  const turn = THREE.MathUtils.degToRad(810 / STAIR_STEPS);   // 2¼ turns
  const newel = new THREE.Mesh(new THREE.CylinderGeometry(newelR, newelR, chamberTop, 12), cedar);
  newel.position.set(stairX, chamberTop / 2, shaftZ);
  g.add(newel);
  for (let i = 0; i < STAIR_STEPS; i++) {
    const a = i * turn;
    const top = (chamberTop * (i + 1)) / STAIR_STEPS;
    const tread = new THREE.Mesh(
      new THREE.CylinderGeometry(stairR, stairR, treadT, 8, 1, false, a - turn / 2, turn), cedar);
    tread.position.set(stairX, top - treadT / 2, shaftZ);
    g.add(tread);
    const cx = stairX + Math.sin(a) * walkR, cz = -Math.cos(a) * walkR;
    addTread(cx - C(0.7), top - treadT, shaftZ + cz - C(0.7),
             cx + C(0.7), top, shaftZ + cz + C(0.7));
    // From the floor, nobody walks through the lower turn: a tread too high to step on and lower than a head is solid under itself. The box stops short
    // of the tread, so the walker on the stair, who has the next few treads over their footing, is not held; higher turns get none.
    if (top > 0.9 && top < 2.4) colliders.push(new THREE.Box3(new THREE.Vector3(cx - C(0.7), 0, shaftZ + cz - C(0.7)), new THREE.Vector3(cx + C(0.7), top - 0.3, shaftZ + cz + C(0.7))));
  }
  // The landing at the head of the stair, level with the roof of the
  // chambers, reaching across to the edge of the terrace.
  const landing = bevelBox(shaftHalf - C(2.4), C(0.3), C(2.6), cedar, 0.006);
  landing.position.set((shaftHalf + C(2.4)) / 2, chamberTop - C(0.15), shaftZ);
  g.add(landing);
  addTread(C(2.4), chamberTop - C(0.3), shaftZ - C(1.3), shaftHalf, chamberTop, shaftZ + C(1.3));

  // ── the inner court, 1 Kgs 6:36; its gates, 2 Chr 4:9 ─────────────────
  // Three courses of hewn stone and one of cedar. The court's extent is not
  // stated for Solomon's temple; the wall here encloses the house and what
  // the text sets beside it, and says so on the card. Bronze-clad gates at
  // the east, standing open.
  const courtHalfX = C(72), courtHalfZ = C(38);
  const courseH = C(1.2);
  const courtRun = (from: THREE.Vector3, to: THREE.Vector3) => {
    const dir = to.clone().sub(from);
    const len = dir.length();
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const yaw = -Math.atan2(dir.z, dir.x);
    for (let row = 0; row < 3; row++) {
      const course = bevelBox(len, courseH, C(0.9), stone, 0.008);
      course.position.set(mid.x, courseH * (row + 0.5), mid.z);
      course.rotation.y = yaw;
      g.add(course); addCollider(course);
    }
    // the course of cedar beams, weathered, with cross-tie ends showing every 6 cubits (1 Kgs 6:36)
    const cedarRow = bevelBox(len, C(0.55), C(0.95), weatheredCedar, 0.02);
    cedarRow.position.set(mid.x, courseH * 3 + C(0.275), mid.z);
    cedarRow.rotation.y = yaw;
    g.add(cedarRow);
    const n = Math.floor(len / C(6));
    for (let k = 0; k < n; k++) {
      const end = bevelBox(C(0.6), C(0.4), C(1.5), weatheredCedar, 0.02);
      const u = -len / 2 + C(3) + k * C(6);
      end.position.set(mid.x + Math.cos(-yaw) * u, courseH * 3 + C(0.25), mid.z + Math.sin(-yaw) * u);
      end.rotation.y = yaw;
      g.add(end);
    }
  };
  const gateHalf = C(8);
  courtRun(new THREE.Vector3(courtHalfX, 0, courtHalfZ), new THREE.Vector3(courtHalfX, 0, gateHalf));
  courtRun(new THREE.Vector3(courtHalfX, 0, -gateHalf), new THREE.Vector3(courtHalfX, 0, -courtHalfZ));
  courtRun(new THREE.Vector3(courtHalfX, 0, courtHalfZ), new THREE.Vector3(-courtHalfX, 0, courtHalfZ));
  courtRun(new THREE.Vector3(courtHalfX, 0, -courtHalfZ), new THREE.Vector3(-courtHalfX, 0, -courtHalfZ));
  courtRun(new THREE.Vector3(-courtHalfX, 0, courtHalfZ), new THREE.Vector3(-courtHalfX, 0, -courtHalfZ));
  for (const sz of [-1, 1]) {
    const post = bevelBox(C(1.2), C(5), C(1.2), stone, 0.01);
    post.position.set(courtHalfX, C(2.5), sz * gateHalf);
    g.add(post); addCollider(post);
    // Each leaf hangs on its post and stands swung open to the east, lying
    // nearly along the outside of the wall, so the way in is clear.
    const pivot = new THREE.Group();
    pivot.position.set(courtHalfX + C(0.7), 0, sz * (gateHalf - C(0.6)));
    pivot.rotation.y = -sz * THREE.MathUtils.degToRad(105);
    const leafLen = gateHalf - C(0.8);
    const leaf = bevelBox(C(0.2), C(4), leafLen, bronze, 0.006);
    leaf.position.set(0, C(2), -sz * leafLen / 2);
    pivot.add(leaf);
    g.add(pivot); addCollider(pivot);
  }

  batchStatic(g);

  // People: priests at the altar and the sea, Levites on the porch steps, worshippers in the court — none inside the
  // house, none within 5 m of the tour's eye (temple-setting.ts).
  const life = buildTempleLife(cubit, PHONE, TEMPLE_TOUR.flatMap((s) => [...((s.y ?? 0) < 10 ? [s] : []), ...(s.via ?? [])]).map((s) => ({ x: s.x * cubit, z: s.z * cubit })), sea.position, altar.position);

  const anchors = {
    porch: new THREE.Vector3(porchCX, 0, 0),
    holy: new THREE.Vector3((frontX + debirFrontX) / 2, 0, 0),
    debir: new THREE.Vector3(debirMidX, 0, 0),
    sea: sea.position.clone(),
    jachin: new THREE.Vector3(pillarX, 0, jachinZ),
    boaz: new THREE.Vector3(pillarX, 0, boazZ),
    altar: altar.position.clone(),
    altarFire: bed.position.clone().setY(bed.position.y + bed.userData.fireY),
    hekhalDoor: { x: frontX, w: doorW, h: doorH },
    lampstands: lampstandTops,
    flameOffsets: flamePositions.slice(0,7).map(p=>new THREE.Vector3(p.x,p.y,p.z).sub(lampstandTops[0]!)),
    wisps: thread,
    incense: iCoals.position.clone(),
    contacts,
    figureFeet,
    oracleFront: debirFrontX,
    windows: { y0: winY0, h: winH, w: winW, n: winN, rearX, pitch: houseL / winN, z: halfW + wall },
  };
  return {
    group: g, colliders, platforms, counts, anchors, life, ready,
    floorY: mount.heightAt,
    summit: { halfX: platW / 2, halfZ: platD / 2 },
    veil: { group: veil, x: veil.position.x },
    veilCanvas: TEX.veil.map.image as HTMLCanvasElement,
  };
}
