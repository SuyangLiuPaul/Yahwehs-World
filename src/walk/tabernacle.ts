import { altarHearth } from './altar-hearth.ts';
import { incensePhase } from './capture.ts';
import { basinWater, breadFinish, dressLoaf, vessels, lampTools, oilFlame, FLAME_CORE_GAIN, incenseThreads } from './sanctuary-furnishings.ts';
import { sanctuaryGold, applyArkGold, evenPlane, type GoldFinish, sanctuarySilver } from './render/illumination.ts';
import * as THREE from 'three';
import { buildMenorah } from '../structures/menorah.ts';
import { veilCloth, embroidered } from './textures.ts';
import { cloneLibraryMaterial, libraryMaterial, castBronze } from './library/materials.ts';
import { buildArkChest } from '../structures/ark-chest.ts';
import { incenseAltarDetail, bevelBox, cord, hanging, batchStatic, altarHorn } from './craft.ts';
import { seatCherubim, coverGold } from './cherubim.ts';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { detailedSurface } from './materials.ts';

// The tabernacle of Exodus 26-27, generated from the counts the text states.
//
// This is the passage readers skip, and it is the densest specification in
// Scripture. It does not say "boards" — it says how many, how wide, how tall,
// and how many sockets go under each one:
//
//   26:1     ten curtains, each 28 x 4 cubits
//   26:6     fifty gold clasps
//   26:7-8   eleven goat-hair curtains, each 30 x 4 cubits
//   26:15-25 forty-eight boards: twenty south, twenty north, six west, two corners
//            each 10 x 1.5 cubits, on ninety-six silver sockets, two per board
//   26:26-28 fifteen bars, five to a side
//   26:32    the veil on four pillars, four silver sockets
//   26:37    the screen on five pillars, five bronze sockets
//   27:1     the bronze altar, 5 x 5 x 3 cubits
//   27:9-15  the court: twenty pillars south, twenty north, ten west,
//            three and three flanking a twenty-cubit gate on four
//   27:18    the court itself, 100 x 50, hangings 5 cubits high
//
// Sixty court pillars, forty-eight boards, ninety-six sockets, fifty clasps.
// Density here is not an art decision — it is arithmetic from the passage, and
// every piece can name the verse that put it there.

export interface Part { mesh: THREE.Object3D; ref: string; zh: string }

/** What the builder actually produced, so the UI can state the tally instead of
 *  asserting it. Every field is a number Exodus gives. */
export interface TabernacleCounts {
  courtPillars: number; boards: number; sockets: number;
  clasps: number; bars: number; curtains: number;
}

export interface Tabernacle {
  group: THREE.Group;
  /** Axis-aligned boxes the walker cannot pass through. */
  colliders: THREE.Box3[];
  counts: TabernacleCounts;
  ready: Promise<boolean>;
  /** The veil of 26:31 and the plane it hangs in, so the page can press the
   *  cloth as the camera goes through it — see pressCloth in craft.ts. */
  veil: { group: THREE.Group; x: number };
  /** Where the real fires, lamps and openings are, for the page's atmosphere (render/atmosphere.ts). */
  anchors: {
    altarFire: THREE.Vector3; lampstand: THREE.Vector3; incense: THREE.Vector3; wisps: THREE.Group;
    /** the door screen's parted opening, as four corners (for the light shaft) */
    door: THREE.Vector3[];
    laver: THREE.Vector3; sockets: THREE.Vector3[];
    /** feet of the lampstand, the table and the incense altar: centre x, z, half extents x, z (metres), for the lamp term's contact darkening */
    contacts: THREE.Vector4[];
  };
  /** Advances subtle sanctuary lighting, flame flicker, incense wisps, and
   *  laver water ripples without affecting static shadow caches. */
  update?: (elapsed: number, dt: number) => void;
}

/** A soft disc for ground decals (ash, scuff rings) — generated, zero bytes. */
function radialAlpha(ring = false): THREE.CanvasTexture {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  if (ring) { g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, n, n);
  const img = ctx.getImageData(0, 0, n, n);
  for (let i = 0; i < img.data.length; i += 4) img.data[i] = img.data[i + 1] = img.data[i + 2] = img.data[i + 3]! * (0.75 + 0.25 * Math.sin(i * 0.013) * Math.sin(i * 0.0007));
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}



function makeEmberTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#241c16';
  ctx.fillRect(0, 0, 128, 128);
  let seed = 17;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 65; i++) {
    const x = rnd() * 128, y = rnd() * 128, r = 4 + rnd() * 10;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(84, 74, 65, 0.35)');
    g.addColorStop(1, 'rgba(36, 28, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 95; i++) {
    const x = rnd() * 128, y = rnd() * 128, r = 3 + rnd() * 10;
    const edgeDist = Math.hypot((x - 64) / 64, (y - 64) / 64);
    const heat = Math.max(0, 1 - edgeDist * 0.92) * (0.45 + rnd() * 0.55);
    if (heat <= 0.05) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, ${Math.round(145 + 85 * heat)}, 48, ${(0.82 * heat).toFixed(2)})`);
    g.addColorStop(0.45, `rgba(195, 68, 16, ${(0.38 * heat).toFixed(2)})`);
    g.addColorStop(1, 'rgba(36, 24, 18, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}




// The embroidered veil and screens are the project's own designs (textures.ts); every other surface is the shared
// material library (library/materials.ts: CC0 scans sampled in world space at real scale, moved onto the walk's palette,
// walks spec §2.0 / §2.7). Nothing here glows: the light through linen is real translucency (chunks.ts), not emissive.
const TEX = { veil: veilCloth(), veilWork: embroidered(true), screenWork: embroidered(false) };
for (const surface of Object.values(TEX)) {
  surface.map.colorSpace = THREE.SRGBColorSpace;
  surface.normalMap.colorSpace = THREE.NoColorSpace;
}
const CUBIT_M = 0.445;
const def = <T extends THREE.Material>(m: T, d: Record<string, string>) => { m.defines = { ...(m.defines ?? {}), ...d }; return m; };

/** gold's F0, sRGB of linear (1.00, 0.77, 0.34) */
// F0 linear (1.00, 0.89, 0.34): walk-hue 11-23 measured the rendered gold at 31° under the warm lamp and grade with
// (1.00, 0.77, 0.34); the roadmap's band is 36–54°


const M = {
  // Fine twined linen, off-white; 35 % of the sun behind it comes through (spec §2.7).
  linen: () => def(libraryMaterial('linen-cloth', { tile: 0.25, albedo: '#e9e2d0', roughness: [0.8, 0.88], side: THREE.DoubleSide, name: 'Linen' }),
    { USE_TRANSLUCENCY: '', TRANSLUCENCY: '0.35', WALK_INTERIOR_FILL: '0.12' }),
  acacia: () => libraryMaterial('acacia-wood', { tile: 0.6, albedo: '#6f5034', roughness: [0.5, 0.6] }),
  // Beaten gold: F0 (1.00, 0.77, 0.34), hammer dimples, a sheet seam every cubit (spec §2.7). No emissive. Rough enough
  // that the lampstand shows as a soft warm sheen on the boards, not a hot round mirror image (spec §3.1 item 6).
  // F0 given directly (no conformTint on a metal): linear (1.00, 0.77, 0.34) — tech roadmap §4.1.
  gold: (finish: GoldFinish = 'leaf') => sanctuaryGold('Interior gold', null, .28, THREE.DoubleSide, finish),
  silver: () => libraryMaterial('silver', { tile: 0.4, color: '#f2efe8', metalness: 1, roughness: [0.35, 0.5], name: 'Interior silver' }),
  // Working bronze (sockets, pegs, the altar): fully metallic, F0 linear (0.50, 0.30, 0.15) — bright enough that it
  // reads as bronze, not the black box the old dark F0 made (tech roadmap §4.1).
  bronze: () => castBronze({ tile: 1.8, name: 'Working bronze' }),
  // Goats' hair: near-black brown, sewn in strips four cubits wide (Ex 26:8).
  goat: () => def(libraryMaterial('goat-hair-cloth', { tile: 0.3, albedo: '#3a2f29', roughness: [0.9, 0.97], side: THREE.DoubleSide, name: 'Goat hair' }),
    { USE_SEAMS: '', SEAM_AXIS: '0', SEAM_PITCH: (4 * CUBIT_M).toFixed(4), SEAM_WIDTH: '0.012' }),
  // Rams' skins dyed red: madder red-brown, individual skins stitched together (26:14).
  rams: () => def(libraryMaterial('leather-hide', { tile: 0.9, albedo: '#74382a', roughness: [0.6, 0.75], side: THREE.DoubleSide, name: "Rams' skins" }),
    { USE_SKINS: '', SKIN_SIZE: '0.9' }),
  // The outer covering: larger hides, dull grey-brown (26:14; the animal is uncertain).
  outer: () => def(libraryMaterial('leather-hide', { tile: 1.4, albedo: '#6b5e52', roughness: [0.65, 0.8], side: THREE.DoubleSide, name: 'Outer hides' }),
    { USE_SKINS: '', SKIN_SIZE: '1.6' }),
  veil: (repeat:[number,number]=[1,1]) => {
    const m = new THREE.MeshPhysicalMaterial({
      name: 'Interior veil', color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide, fog: false,
      map: TEX.veilWork.map.clone(), normalMap: TEX.veilWork.normalMap,
      sheen: 0.15, sheenColor: 0xffffff, sheenRoughness: 0.95,
    });
    m.map!.repeat.set(...repeat);
    return m;
  },
  screen: () => detailedSurface(new THREE.MeshPhysicalMaterial({
    name: 'Screen cloth', color: 0xffffff, roughness: 0.88, side: THREE.DoubleSide,
    map: TEX.screenWork.map, normalMap: TEX.screenWork.normalMap,
    sheen:.4,sheenColor:0x9aa4cf,sheenRoughness:.8,
  }), 'screen-embroidery', 1, .003),
  rope: () => libraryMaterial('rope-hemp', { tile: 0.04, albedo: '#8f7a5e', roughness: [0.85, 0.95], name: 'Rope' }),
};

/** the coverings' sag at mid-span, cubits (not measured: what cloth ten cubits across does) */
export const COVERING_SAG = .62;
/** the sag of the coverings at `along` cubits from the door and `a` cubits from the centre line: one function for every layer and for what stands under them */
export function coveringSag(along: number, a: number): number {
  const span = Math.min(1, a / 5);
  return (1 - span * span) * COVERING_SAG * (.75 + .25 * Math.cos(Math.min(1, along / 30) * Math.PI * 3));
}
/** the underside of the linen ceiling at a world point inside the tent, metres (round 6 step 14, N3: the veil, the screen and their pillars end under it).
 *  The tent runs from the door at x = -5 cubits west to -35; the linen lies 25 mm over the frame. */
export function linenUnderside(x: number, z: number, cubit: number): number {
  return cubit * (10 - coveringSag(-5 - x / cubit, Math.min(5, Math.abs(z) / cubit))) + .025;
}

export function buildTabernacle(cubit: number): Tabernacle {
  const g = new THREE.Group();
  const colliders: THREE.Box3[] = [];
  const C = (n: number) => n * cubit;
  const animators: ((elapsed: number, dt: number) => void)[] = [];
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const emberTex = makeEmberTex();

  const counts: TabernacleCounts = {
    courtPillars: 0, boards: 0, sockets: 0, clasps: 0, bars: 0, curtains: 0,
  };

  const addCollider = (o: THREE.Object3D) => {
    o.updateWorldMatrix(true, false);
    colliders.push(new THREE.Box3().setFromObject(o));
  };

  /** Both halves of a screen across the way in (at x, from z0 out to z1 on either side), as solid as the hangings. */
  const closedCloth = (x: number, z0: number, z1: number, h: number) => {
    for (const s of [-1, 1]) colliders.push(new THREE.Box3(new THREE.Vector3(x - .06, 0, Math.min(s * z0, s * z1)), new THREE.Vector3(x + .06, h, Math.max(s * z0, s * z1))));
  };

  // ── the court, Exodus 27:9-18 ──────────────────────────────────────────
  const courtL = C(100), courtW = C(50), hangH = C(5);
  // A displaced floor. A perfectly flat plane reads as a table the building was
  // set on; the desert has drift in it, and the horizon needs something to
  // catch the light unevenly.
  // The ground is the Sinai plain kit (src/walk/terrain/sinai.ts), added by the page with the stage.

  const linen = M.linen();
  const bronze = M.bronze();
  const silver = M.silver();
  const rope = M.rope();
  linen.userData.bakeAlpha = 0.7;
  const sockets: THREE.Vector3[] = [];

  /** A run of hangings on its pillars. Each pillar carries one bronze socket,
   *  a silver hook and a silver band — 27:10-11 names all three. */
  let runIndex = 0;
  function hangingRun(
    from: THREE.Vector3, to: THREE.Vector3, pillars: number, height: number, mat: THREE.Material,
  ) {
    const dir = to.clone().sub(from);
    const len = dir.length();
    const mid = from.clone().add(to).multiplyScalar(0.5);

    // Cloth on a rope sags between its posts. A plane hung dead flat is the
    // single detail that made the court read as cardboard panels.
    const segs = Math.max(48, pillars * 20);
    const clothGeo = new THREE.PlaneGeometry(len, height, segs, 6);
    const cp = clothGeo.attributes.position as THREE.BufferAttribute;
    const bay = len / Math.max(1, pillars - 1);
    const sway = new Float32Array(cp.count);
    for (let i = 0; i < cp.count; i++) {
      const u = cp.getX(i) + len / 2;               // 0..len along the run
      const v = (cp.getY(i) + height / 2) / height; // 0 bottom .. 1 top
      const inBay = (u % bay) / bay;                // 0..1 across one bay
      const sag = Math.sin(inBay * Math.PI);        // deepest mid-bay
      // Hangs from the top rope: the top edge stays put, the middle bellies.
      cp.setZ(i, sag * (1 - v) * cubit * 0.22 + sag * cubit * 0.05 + Math.sin(u*25)*.025);
      // Top: a 5–8 cm catenary between the hooks. Hem: 2–4 cm off the gravel with an irregular lift (spec §3.1 item 3).
      const hem = (1 - v) ** 6 * (0.03 + 0.012 * Math.sin(u * 3.7) + 0.008 * Math.sin(u * 11.3));
      cp.setY(i, cp.getY(i) - sag * v * cubit * 0.12 + hem);
      sway[i] = Math.sin(inBay * Math.PI) * (1 - v) ** 1.3;
    }
    clothGeo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    clothGeo.computeVertexNormals();
    const swayMat = cloneLibraryMaterial(mat as THREE.MeshStandardMaterial);   // not .clone(): the maps may still be loading
    swayMat.defines = { ...(swayMat.defines ?? {}), USE_SWAY: '', SWAY_AMP: '0.02', SWAY_PHASE: (runIndex++ * 1.7).toFixed(2) };
    swayMat.userData.bakeAlpha = 0.7;
    const cloth = new THREE.Mesh(clothGeo, swayMat);
    // It moves in the wind, so it stays out of the static batch and the lightmap.
    cloth.userData.dynamic = true;
    cloth.position.set(mid.x, height / 2, mid.z);
    cloth.rotation.y = -Math.atan2(dir.z, dir.x);
    g.add(cloth);
    addCollider(cloth);

    for (let i = 0; i < pillars; i++) {
      const t = pillars === 1 ? 0.5 : i / (pillars - 1);
      const p = from.clone().lerp(to, t);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(cubit * 0.11, cubit * 0.13, height * 1.06, 12), bronze);
      post.position.set(p.x, height * 0.53, p.z);
      g.add(post);
      const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(cubit * 0.2, cubit * 0.24, cubit * 0.16, 12), bronze);
      socket.position.set(p.x, cubit * 0.08, p.z);
      g.add(socket);
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(cubit * 0.14, cubit * 0.03, 6, 12), silver);
      band.rotation.x = Math.PI / 2;
      band.position.set(p.x, height * 0.94, p.z);
      g.add(band);
      // the silver hook the hanging's cord takes (27:10)
      const hook = new THREE.Mesh(new THREE.TorusGeometry(cubit * 0.05, cubit * 0.014, 6, 10, Math.PI * 1.3), silver);
      hook.position.set(p.x, height * 0.985, p.z); hook.rotation.y = -Math.atan2(dir.z, dir.x);
      g.add(hook);
      sockets.push(new THREE.Vector3(p.x, 0, p.z));
      const outward = new THREE.Vector3(p.x===-hx?-1:p.x===hx?1:0,0,p.z<0?-1:1).normalize();
      const pegPos=p.clone().addScaledVector(outward,C(2.4));
      const peg=new THREE.Mesh(new THREE.CylinderGeometry(.018,.026,.27,8),bronze);
      peg.position.copy(pegPos).add(new THREE.Vector3(0,.06,0));peg.rotation.z=.2;g.add(peg);
      g.add(cord([new THREE.Vector3(p.x,height*.96,p.z),new THREE.Vector3((p.x+pegPos.x)/2,height*.44,(p.z+pegPos.z)/2),new THREE.Vector3(pegPos.x,.16,pegPos.z)],.009,rope));
      counts.courtPillars++;
    }
  }

  const hx = courtL / 2, hz = courtW / 2;
  // Twenty pillars each on the long sides, ten on the west — 27:10-12.
  hangingRun(new THREE.Vector3(-hx, 0, -hz), new THREE.Vector3(hx, 0, -hz), 20, hangH, linen);
  hangingRun(new THREE.Vector3(-hx, 0, hz), new THREE.Vector3(hx, 0, hz), 20, hangH, linen);
  hangingRun(new THREE.Vector3(-hx, 0, -hz), new THREE.Vector3(-hx, 0, hz), 10, hangH, linen);
  // The east end: fifteen cubits of hangings on three pillars each side of a
  // twenty-cubit gate carried on four — 27:14-16.
  const gateHalf = C(10);
  hangingRun(new THREE.Vector3(hx, 0, -hz), new THREE.Vector3(hx, 0, -gateHalf), 3, hangH, linen);
  hangingRun(new THREE.Vector3(hx, 0, gateHalf), new THREE.Vector3(hx, 0, hz), 3, hangH, linen);
  const gate = hanging(C(20),hangH,M.screen(),C(3));
  gate.position.set(hx, 0, 0);
  gate.rotation.y = -Math.PI / 2;
  g.add(gate);
  for (let i = 0; i < 4; i++) {
    const z = -gateHalf + (C(20) / 3) * i;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(cubit * 0.11, cubit * 0.13, hangH * 1.06, 12), bronze);
    post.position.set(hx, hangH * 0.53, z);
    g.add(post);
    addCollider(post);
    counts.courtPillars++;
  }
  // The gate is entered where its screen is parted, three cubits in the middle; each half of the cloth is a cloth, not a way through.
  closedCloth(hx, C(1.5), C(10), hangH);

  // ── the bronze altar, Exodus 27:1 ──────────────────────────────────────
  // 27:8 explicitly says hollow boards, not a solid bronze cube. The network
  // at half-height is visible through the open top, not buried inside a box.
  const altar = new THREE.Group();
  for(const side of [-1,1]){
    const wall=bevelBox(C(5),C(3),C(.13),bronze);
    wall.position.set(0,C(1.5),side*C(2.435));altar.add(wall);
    const end=bevelBox(C(.13),C(3),C(4.74),bronze);
    end.position.set(side*C(2.435),C(1.5),0);altar.add(end);
    for(const y of [C(.16),C(2.85)]){
      const rail=bevelBox(C(5.08),C(.09),C(.16),bronze);
      rail.position.set(0,y,side*C(2.45));altar.add(rail);
      const rail2=bevelBox(C(.16),C(.09),C(5.08),bronze);
      rail2.position.set(side*C(2.45),y,0);altar.add(rail2);
    }
  }
  altar.position.set(hx - C(22), 0, 0);
  g.add(altar);
  addCollider(altar);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    // "Horns on its four corners" — 27:2. Large enough to read from across
    // the court; a horn the size of a finger is not a horn.
    const horn=altarHorn(.30,.075,bronze);horn.rotation.y=Math.atan2(-dz,dx);
    horn.position.set(hx - C(22) + dx * C(2.3), C(3), dz * C(2.3));
    g.add(horn);
  }
  // "A grating, a bronze network" halfway up (27:4-5), and the poles it was
  // carried by, through rings on two sides (27:6-7).
  for (let i = -10; i <= 10; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(C(5.1), cubit * 0.07, cubit * 0.07), bronze);
    bar.position.set(hx - C(22), C(1.5), i * C(.23));
    g.add(bar);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(cubit * 0.07, cubit * 0.07, C(5.1)), bronze);
    bar2.position.set(hx - C(22) + i * C(.23), C(1.5), 0);
    g.add(bar2);
  }
  for (const sz of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(cubit * 0.09, cubit * 0.09, C(7), 10), bronze);
    pole.rotation.z = Math.PI / 2;
    pole.position.set(hx - C(22), C(1.7), sz * C(2.7));
    g.add(pole);
    for(const sx of [-1,1]){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(C(.18),C(.035),8,24),bronze);
      ring.rotation.y=Math.PI/2;ring.position.set(hx-C(22)+sx*C(2.1),C(1.7),sz*C(2.7));g.add(ring);
    }
  }
  // Leave the outer ash below the half-height grating. Bank the centre up to the fire.
  const altarX = hx - C(22);
  const bed = altarHearth(C(4.74), C(4.74), .64, 613, .42);
  bed.position.set(altarX, C(1.32), 0);
  g.add(bed);
  // Ash and scuffed ground round the altar (the fire, smoke and embers are the page's: render/atmosphere.ts).
  const ash = new THREE.Mesh(new THREE.CircleGeometry(C(5.2), 48), new THREE.MeshStandardMaterial({
    color: 0x6e6660, roughness: 1, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    alphaMap: radialAlpha(), name: 'Ash and scuff (decal)' }));
  ash.rotation.x = -Math.PI / 2; ash.position.set(altarX, 0.012, 0);
  ash.userData.dynamic = true; ash.userData.noCast = true;
  g.add(ash);

  // ── the laver, Exodus 30:18 ─────────────────────────────────────────
  // "A bronze basin with its bronze stand, for washing, between the tent of
  // meeting and the altar." No dimension is given; this one stands hip-high,
  // which is what a basin for washing hands and feet has to be.
  const laver = new THREE.Group();
  const basin = new THREE.Mesh(
    new THREE.LatheGeometry(([
      [0, 0], [0.55, 0.02], [0.62, 0.12], [0.6, 0.3], [0.52, 0.36], [0.5, 0.32], [0.42, 0.14], [0, 0.1],
    ] as [number, number][]).map(([x, y]) => new THREE.Vector2(x * cubit * 1.6, y * cubit * 1.6)), 32),
    bronze);
  basin.geometry.computeVertexNormals();
  basin.position.y = C(1.1);
  const stand = new THREE.Mesh(
    new THREE.LatheGeometry(([
      [0, 0], [0.5, 0], [0.42, 0.08], [0.16, 0.2], [0.14, 0.9], [0.3, 1.0], [0, 1.02],
    ] as [number, number][]).map(([x, y]) => new THREE.Vector2(x * cubit * 1.2, y * cubit * 1.1)), 24),
    bronze);
  stand.geometry.computeVertexNormals();
  laver.add(basin, stand);
  laver.position.set(hx - C(36), 0, 0);
  g.add(laver);
  addCollider(laver);
  const laverColliderIndex=colliders.length-1;
  laver.traverse(o=>o.userData.dynamic=true);
  const laverWaterMat = basinWater();
  const laverWater = new THREE.Mesh(new THREE.CircleGeometry(1, 36), laverWaterMat);
  laverWater.rotation.x = -Math.PI / 2;
  laverWater.scale.setScalar(C(0.75));
  laverWater.position.set(laver.position.x, C(1.48), laver.position.z);
  laverWater.userData.dynamic = true;
  laverWater.userData.noCast = true;
  g.add(laverWater);

  let cherubimReady: Promise<boolean> = Promise.resolve(false);
  const ready=new GLTFLoader().loadAsync('models/laver.glb').then(gltf=>{
    const asset=gltf.scene.getObjectByName('Laver_Exodus30_18');
    if(!asset)throw Error('Laver root missing');
    // Preserve glTF's Blender-Z-up conversion; root world pose is captured
    // by attach rather than copying its local transform out of the hierarchy.
    gltf.scene.updateMatrixWorld(true);
    const clean=new THREE.Group();clean.attach(asset);
    clean.position.copy(laver.position);
    clean.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
    g.add(clean);clean.updateWorldMatrix(true,true);
    const cleanBox = new THREE.Box3().setFromObject(clean);
    const span = Math.min(cleanBox.max.x - cleanBox.min.x, cleanBox.max.z - cleanBox.min.z);
    laverWater.scale.setScalar(span * 0.34);
    laverWater.position.set(laver.position.x, cleanBox.max.y - C(0.1), laver.position.z);
    colliders[laverColliderIndex]=cleanBox;
    laver.visible=false;return true;
  }).catch(()=>false);

  // ── the dwelling itself, Exodus 26 ─────────────────────────────────────
  // Twenty boards a side at a cubit and a half make the thirty-cubit length.
  const boardW = C(1.5), boardH = C(10);
  const tentL = boardW * 20, tentW = C(10);
  const tentX = -hx + C(30);
  const gold = M.gold('furniture');   // lampstand, table, altar, bars, clasps: the burnished furniture finish (round 6)
  // Gold over acacia boards: sheets a cubit high, their seams catching the lamp (spec §3.1 item 6).
  const boardGold = evenPlane(M.gold()); boardGold.name='Interior sheet gold';
  boardGold.color.g *= 1.055;
  boardGold.defines!.WALK_SHEET_TONE = '.02';   // round 6 A2 (N2): the board walls are the even room's plane
  boardGold.defines = { ...(boardGold.defines ?? {}), USE_SEAMS: '', SEAM_AXIS: '1', SEAM_PITCH: CUBIT_M.toFixed(4), SEAM_WIDTH: '0.004' };

  // The boards' and the veil pillars' sockets (Ex 26:19, 26:32): silver lit by its own authored environment (round 6 step 14, P2-1 and P3-4: under the
  // room probe they were grey concrete blocks, dark in the Most Holy Place and pale in the Holy Place). The court's silver hooks and bands keep `silver`.
  const socketSilver = sanctuarySilver('Interior socket silver', cubit);
  const jointMatrices: THREE.Matrix4[] = [];
  // An inset silver return closes the joint on its top and both sides. Only
  // the central 4 mm is exposed between the rolled lips.
  const jointMetal = socketSilver.clone();
  jointMetal.name = 'Interior silver joint';
  jointMetal.defines = {...jointMetal.defines, WALK_AUTHORED_ENV:''};
  delete jointMetal.defines.WALK_SOCKET;
  jointMetal.color.set(0x5e5848); jointMetal.roughness = .8;
  /** the joint between two sockets, metres (the spec: no gap wider than 2 cm) */
  const SOCKET_JOINT = 0.008; // retain the measured, baked block positions

  // `west` boards run along z and so turn ninety degrees. The old test rotated
  // only a board whose z happened to be zero, which left the whole west wall as
  // slats set edge-on — a picket fence with daylight through it, in the one
  // room the text seals off from everyone.
  function boardRow(count: number, place: (i: number) => [number, number, number], west = false, corner = false) {
    for (let i = 0; i < count; i++) {
      const [x, y, z] = place(i);
      const board = bevelBox(boardW, boardH, cubit * 0.3, boardGold,.009);
      board.position.set(x, y, z);
      if (west) board.rotation.y = Math.PI / 2;
      g.add(board);addCollider(board);
      counts.boards++;
      // "Two sockets under one board" — 26:19. Ninety-six in all.
      // Round 6 step 14 (P2-1): each is half the board long, so the pair fills the board's foot and the row is one unbroken course of cast silver
      // (they stood 12 cm apart, like kerb stones, with a 3 cm overlap at every board joint); a joint of SOCKET_JOINT shows between neighbours.
      // The two corner boards (26:23) overlap the rear row: theirs are a touch lower and deeper, so no two faces lie in one plane.
      for (const s of [-0.25, 0.25]) {
        const sock = bevelBox(boardW * 0.5 - SOCKET_JOINT, cubit * 0.22 * (corner ? 0.965 : 1), cubit * 0.42 * (corner ? 1.05 : 1), socketSilver, 0.006);
        if (west) sock.rotation.y = Math.PI / 2;
        sock.position.set(x + (west ? 0 : s * boardW), cubit * 0.11 * (corner ? 0.965 : 1), z + (west ? s * boardW : 0));
        const origins = new Float32Array(sock.geometry.getAttribute('position').count*2);
        for (let k=0;k<origins.length;k+=2) { origins[k]=sock.position.x; origins[k+1]=sock.position.z; }
        sock.geometry.setAttribute('socketOrigin',new THREE.BufferAttribute(origins,2));
        sock.userData.socket = corner ? 'corner' : west ? 'west' : z < 0 ? 'south' : 'north';
        g.add(sock);
        if (s < 0 || (i < count-1 && !corner)) {
          const joint = new THREE.Object3D();
          joint.position.copy(sock.position);
          joint.position[west ? 'z' : 'x'] += boardW*.25;
          joint.rotation.copy(sock.rotation);
          joint.scale.set(.020, 2*sock.position.y-.003, cubit*.42*(corner?1.05:1)-.006);
          joint.position.y = joint.scale.y/2;
          joint.updateMatrix(); jointMatrices.push(joint.matrix);
        }
        counts.sockets++;
      }
    }
  }

  const x0 = tentX - tentL / 2 + boardW / 2;
  boardRow(20, (i) => [x0 + i * boardW, boardH / 2, -tentW / 2]);   // 26:18 south
  boardRow(20, (i) => [x0 + i * boardW, boardH / 2,  tentW / 2]);   // 26:20 north
  boardRow(6,  (i) => [tentX - tentL / 2, boardH / 2, -tentW / 2 + boardW + i * boardW], true); // 26:22 west
  boardRow(2,  (i) => [tentX - tentL / 2, boardH / 2, (i ? 1 : -1) * (tentW / 2 - boardW * 0.4)], true, true); // 26:23 corners

  const joints = new THREE.InstancedMesh(new THREE.BoxGeometry(),jointMetal,jointMatrices.length);
  jointMatrices.forEach((m,i) => joints.setMatrixAt(i,m));
  joints.userData.dynamic = true;
  g.add(joints);
  // Fill the shoulders of the 8 mm opening. These two returns sit ahead of
  // the dark recessed backing, with exactly 4 mm left visible between them.
  const lips = new THREE.InstancedMesh(new THREE.BoxGeometry(),socketSilver,jointMatrices.length*2);
  lips.geometry.setAttribute('socketOrigin',new THREE.BufferAttribute(new Float32Array(lips.geometry.getAttribute('position').count*2),2));
  for(const [i,joint] of jointMatrices.entries()) for(const [k,sign] of [-1,1].entries()) {
    const local = new THREE.Matrix4().makeScale(.4,1.012,1.012).setPosition(sign*.30,0,0);
    lips.setMatrixAt(2*i+k,joint.clone().multiply(local));
  }
  lips.userData.dynamic = true;
  g.add(lips);

  // Fifteen bars, five to a side — 26:26-27.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(cubit * 0.09, cubit * 0.09, tentL, 8), gold);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(tentX, boardH * (0.16 + i * 0.18), side * (tentW / 2 + cubit * 0.2));
      g.add(bar);
      counts.bars++;
    }
  }
  for (let i = 0; i < 5; i++) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(cubit * 0.09, cubit * 0.09, tentW, 8), gold);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(tentX - tentL / 2 - cubit * 0.2, boardH * (0.16 + i * 0.18), 0);
    g.add(bar);
    counts.bars++;
  }

  // Ten linen curtains over the frame, joined by fifty gold clasps — 26:1,6.
  // These are the CEILING seen from inside; from outside they lie under three
  // more layers.
  const ceiling=M.veil([1,4]);ceiling.map=ceiling.map!.clone();ceiling.map.repeat.set(1,4);ceiling.map.wrapS=ceiling.map.wrapT=THREE.RepeatWrapping;
  // A curtain laid over the frame. The first version drew the coverings as a
  // flat-topped box with square corners — the owner saw the whole tent from
  // above and said so, and it was right: cloth 10 cubits across, carried on
  // boards and nothing else, does not hold a plane. So the section is a real
  // one: it sags across the span, turns the corner over a radius instead of a
  // right angle, falls down the side in folds, and stops at the ground.
  //
  // What the text fixes and this keeps: the linen is 28 across (26:2), so it
  // reaches 9 cubits down each side and leaves the last cubit of the boards
  // showing; the goats' hair is 30 (26:8), so it reaches the ground; 44 cubits
  // of it run along a 30-cubit house, and the remainder hangs over the back
  // (26:12). The sag, the corner radius and the folds are not measured — they
  // are what cloth does, and the card says so.
  // Round 6 step 14 (N3): the linen is pinched under the goats' hair and over the board tops, so its baked occlusion is black along the walls and
  // wherever a pillar met it, in texel-sized saw-teeth (2 to 6 % of a phone frame under luma 20). The ceiling takes no baked occlusion (chunks.ts
  // WALK_AO_OFF); its baked light, floored by the room's fill, stays.
  ceiling.defines = { ...(ceiling.defines ?? {}), WALK_AO_OFF: '', WALK_LINEN_FILL: '1.24' };
  const linenY = (x: number, z: number) => linenUnderside(x, z, cubit);
  /** what stands under the linen ends this far below it, metres */
  const CLEAR = 0.012;
  /** Height and half-width of the cloth's section at `a` cubits from the
   *  centre line: over the boards to their edge, then down.
   *
   *  An earlier version rounded the eave with a fillet drawn INSIDE the
   *  corner, which put the cloth below the top of the boards for the last
   *  cubit — so the gold tops showed through the outermost hide along the
   *  whole length. Cloth laid over a square edge creases on it; the softness
   *  belongs in the sag and in the bow of what hangs free, not in the corner. */
  function section(a:number){
    if(a<=5)return{y:10,z:a};
    const d=a-5;
    return{y:10-d,z:5+.22*Math.exp(-d/1.1)};
  }
  function drape(length:number,width:number,offset:number,material:THREE.Material,raise:number){
    const geo=new THREE.PlaneGeometry(C(length),C(width),24,96);
    const p=geo.attributes.position as THREE.BufferAttribute;
    for(let i=0;i<p.count;i++){
      const along=p.getX(i)/cubit+length/2+offset, across=p.getY(i)/cubit;
      const a=Math.abs(across), side=Math.sign(across)||1;
      const s=section(a);
      // Sag across the span, and a little along it between the boards.
      const sag=coveringSag(along,a);
      // Vertical folds down the sides, deepest where the cloth hangs free.
      const hang=Math.max(0,a-5);
      // Outward only. A fold that swings both ways puts the cloth INSIDE the
      // boards for half of every wave, and the gold shows through the hide in
      // stripes down the whole side.
      const fold=((Math.sin(along*1.35)*.5+.5)*.12+(Math.sin(along*3.1+1.7)*.5+.5)*.05)
        *Math.min(1,hang/1.5);
      const nose=Math.max(0,along-30);            // what hangs over the back
      const front=Math.max(0,-along);             // the doubled sixth curtain, folded down over the front (26:9)
      p.setXYZ(i,
        C(-5-Math.max(0,Math.min(along,30)))-raise*.15-C(nose*.06)+C(front*.05)+(front>0?raise*.4:0),
        // The hem is cloth, not a cut edge.
        Math.max(.03,C(s.y-sag-nose-front*.9+(hang>0?Math.sin(along*2.6+.9)*.09*Math.min(1,hang/3):0)))+raise,
        C(s.z+fold)*side+side*raise);
    }
    geo.computeVertexNormals();return new THREE.Mesh(geo,material);
  }
  for(let i=0;i<10;i++) {g.add(drape(4,28,i*4,ceiling,.025));counts.curtains++;}
  for (let i = 0; i < 50; i++) {
    const clasp = new THREE.Mesh(new THREE.TorusGeometry(cubit * 0.07, cubit * 0.02, 6, 10), gold);
    // on the cloth they join: over the span they ride the sag (round 6 step 14; they hung in the air above it, level with the board tops)
    const claspA = Math.abs(-14 + i * 28 / 49);
    clasp.position.set(
      C(-25), Math.max(.04,C(10-Math.max(0,claspA-5)-coveringSag(20,Math.min(5,claspA))))+.05,
      C(Math.max(-5,Math.min(5,-14+i*28/49))));
    clasp.rotation.x = Math.PI / 2;
    g.add(clasp);
    counts.clasps++;
  }

  // Over the linen: goat hair (26:7), then ram skins dyed red, then sea-cow
  // hides (26:14). From outside the tabernacle was a dark leather tent — the
  // gold boards were only ever seen from within. Rendering the boards on the
  // outside, as this did, showed a building the text says nobody saw. The
  // covering stops short of the east end, where the door screen hangs.
  // Four materials, readable at stop 2 without the caption (spec §3.1 item 4): goats' hair in eleven sewn strips with
  // the sixth doubled over the front (26:9); rams' skins dyed red as stitched skins; the outer covering as larger,
  // dull grey-brown hides.
  const goat=M.goat(),outer=M.outer(),red=M.rams();
  for(let i=0;i<11;i++)g.add(drape(4,30,i*4,goat,.06));
  // "Double the sixth curtain at the front of the tent" — 26:9: the fold hangs over the east edge.
  {const fold=drape(2,30,-2,goat,.075);g.add(fold);}
  g.add(drape(39,29,0,red,.095));
  // The outermost hide species and exact coverage are uncertain (26:14).
  // Open at the east end: no hidden box face for the camera to walk through.
  g.add(drape(38,28.6,0,outer,.14));
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=C(-6-i*4),z=side*C(5.3);
    g.add(cord([new THREE.Vector3(x,C(9.8),z),new THREE.Vector3(x,C(4.5),side*C(7)),new THREE.Vector3(x,.1,side*C(10))],.015,rope));
    const pin=new THREE.Mesh(new THREE.CylinderGeometry(.025,.04,.35,8),bronze);
    pin.position.set(x,.10,side*C(10));pin.rotation.x=side*.25;g.add(pin);
  }

  // The veil on four pillars, dividing holy from most holy — 26:31-33.
  const veilX = tentX - tentL / 2 + C(10);
  // a woven veil is not a wall: a little of the holy place's lamplight comes through it in the bake (15 %), which is all
  // the light the Most Holy Place has
  const veilMat = M.veil(); veilMat.userData.bakeAlpha = 0.85;
  /** Round 6 step 14 (N3): a hanging across the tent is hung under the linen: its top edge follows the ceiling's sag a finger below it (it stood up to
   *  half a cubit through the cloth in mid-span), each column of cloth drawn in by the same share, so the weave is not sheared. It still closes the
   *  room to its full width and to the ceiling: nothing is opened (the veil is shut, Lev 16:2). */
  const underCeiling = (hung: THREE.Group, x: number, height: number) => {
    hung.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const p = o.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const top = linenY(x, p.getX(i)) - CLEAR;   // the panel's own x is across the tent; at the walls this also closes the 7 cm the hanging stood short of the cloth
        p.setY(i, (p.getY(i) + height / 2) * (top / height) - height / 2);
      }
      p.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
      if (o.userData.rest) o.userData.rest = (p.array as Float32Array).slice();
    });
  };
  const veil = hanging(tentW,boardH*.985,veilMat);
  veil.rotation.y = Math.PI / 2;
  veil.position.set(veilX, 0, 0);
  underCeiling(veil, veilX, boardH * .985);
  // Kept out of the static batch so the crossing can deform it.
  veil.traverse((o) => { o.userData.dynamic = true; });
  g.add(veil);
  addCollider(veil);
  // A pillar with its socket and its hook — the veil's four stand in silver
  // (26:32), the door's five in bronze (26:37); both are gold-overlaid with
  // gold hooks. The curtain hangs from the hooks, so the hooks sit at the top.
  // Round 6 step 14 (N3): a pillar ends a finger under the sagging linen (the inner ones stood 0.4 to 0.6 cubit through it: ten cubits is the boards' height,
  // 26:16; no height is given for these pillars). The outer ones, at the walls where the cloth lies on the board tops, keep the full ten.
  const pillar = (x: number, z: number, socketMat: THREE.Material, skin: THREE.Material = gold) => {
    const pillarH = Math.min(boardH, linenY(x, z) - CLEAR);
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(cubit * 0.15, cubit * 0.15, pillarH, 14), skin);
    p.position.set(x, pillarH / 2, z);
    p.userData.pillarTop = pillarH;
    g.add(p);
    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(cubit * 0.22, cubit * 0.27, cubit * 0.18, 14), socketMat);
    socket.position.set(x, cubit * 0.09, z);
    g.add(socket);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(cubit * 0.2, cubit * 0.15, cubit * 0.12, 14), skin);
    cap.position.set(x, pillarH - cubit * 0.06, z);
    g.add(cap);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(cubit * 0.06, cubit * 0.018, 6, 12), gold);
    hook.position.set(x, pillarH - cubit * 0.12, z);
    g.add(hook);
    return p;
  };
  for (let i = 0; i < 4; i++) pillar(veilX, -tentW / 2 + (tentW / 3) * i, socketSilver);
  // The screen at the door — 26:36: "a curtain for the entrance to the tent,
  // of blue, purple and scarlet yarn and finely twisted linen, the work of an
  // embroiderer", on five pillars — 26:37. The pillars were here and the
  // curtain was not, so the tent simply had no door.
  const doorX = tentX + tentL / 2;
  const screenMat = M.screen(); screenMat.userData.bakeAlpha = 0.85;   // the faint warm leak through the screen (spec §3.1 item 6)
  // Parted 2.2 cubits, not 4: the low morning sun (20° from 105°) through a wide gap lit half the holy place; the spec
  // asks for the dark interior just visible from the court and a sliver of sun at the screen's edge (§3.1 stop 7).
  const doorScreen = hanging(tentW,boardH*.985,screenMat,C(2.2));
  doorScreen.rotation.y = -Math.PI / 2;
  // The curtain hangs from hooks on the pillars, so it sits a hand's breadth
  // inside them and the five pillars stand in front of it, seen from the
  // court. With the curtain outside, the pillars were invisible and the door
  // read as a square of cloth on a black frame.
  doorScreen.position.set(doorX - cubit * 0.2, 0, 0);
  underCeiling(doorScreen, doorX - cubit * 0.2, boardH * .985);
  g.add(doorScreen);
  // No collider in the two bays beside the middle pillar, where the cloth is parted: this is the way in. The outer bays are closed. The veil keeps its own
  // whole width, because the one barrier in this building that means something is the one at 26:33.
  closedCloth(doorX - cubit * 0.2, tentW / 4, tentW / 2, boardH);
  // The door's five stand in the morning sun: their own gold, outside the room's reflection probe and rougher, so the sun
  // makes a soft sheen on them, not five neon tubes (review 11-23).
  const doorGold = sanctuaryGold('Door-pillar gold');
  for (let i = 0; i < 5; i++) addCollider(pillar(doorX, -tentW / 2 + (tentW / 4) * i, bronze, doorGold));

  // ── the holy place furnishings, Exodus 25, 30 ─────────────────────────
  // Walking into an empty gold box teaches nothing. These three are what stood
  // in the holy place, and the passage measures every one of them, so they can
  // be built the same way the building was — from the numbers.
  const holyMidX = (veilX + doorX) / 2;

  // "Put the table outside the veil on the north side of the tabernacle, and
  // the lampstand opposite it on the south side" — Exodus 26:35.
  const { group: lamp } = buildMenorah(1.5);
  // No Roman-period tiered base is asserted for Moses' lampstand here: a
  // plain support and branch shape are openly interpretive display choices.
  lamp.children[0]!.visible=false;
  lamp.remove(lamp.children[0]!);
  const lampFoot=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.25,.01],[.27,.04],[.24,.08],[.13,.13],[.065,.22]].map(([r,y])=>new THREE.Vector2(r,y)),40),gold);
  lamp.add(lampFoot);
  lamp.traverse(o=>{if(o instanceof THREE.Mesh)o.material=gold;});
  lamp.position.set(holyMidX, 0, -tentW * 0.3);
  g.add(lamp);
  addCollider(lamp);
  const tools=lampTools(cubit,gold);
  tools.position.copy(lamp.position).z+=C(.96);
  tools.position.y=C(.39);
  g.add(tools);

  // "Make its seven lamps and set them up on it so that they light the space
  // in front of it" — 25:37. The lampstand was the only light inside; unlit,
  // the holy place is a dark box. Seven small flames, and one point light
  // standing in for all of them together.
  // Flames are the only thing brighter than white in here: HDR colour, above the bloom threshold.
  const {geometry:flameGeo, material:flameMat} = oilFlame(cubit);
  const lampY = 7.5 * (1.5 / 8.6);
  const flames: { mesh: THREE.Mesh; phase: number }[] = [];
  const oilMat = new THREE.MeshBasicMaterial({ color: 0xffc663 });
  const oilGeo = new THREE.CircleGeometry(0.014, 10);
  oilGeo.rotateX(-Math.PI / 2);
  lamp.updateMatrix();
  (lamp.userData.lampTops as THREE.Vector3[]).forEach((top, idx) => {
    // each flame stands on the centre of its own bowl's rim, straight up in the world (menorah.ts lampTops)
    const lt = top.clone().applyMatrix4(lamp.matrix);
    const fx = lt.x, fz = lt.z, fy = lt.y - 0.015;
    const oil = new THREE.Mesh(oilGeo, oilMat);
    oil.position.set(fx, fy + 0.014, fz);
    oil.userData.noCast = true;
    oil.userData.noAO = true;
    g.add(oil);
    const flame = new THREE.Mesh(flameGeo, flameMat.clone());
    flame.material.onBeforeCompile = flameMat.onBeforeCompile;
    flame.position.set(fx, fy + 0.015, fz);
    flame.userData.dynamic = true;
    flame.userData.flames = true;
    flame.userData.noCast = true;
    flame.userData.noAO = true;
    g.add(flame);
    flames.push({mesh:flame,phase:idx*1.37});

  });
  // Flicker the visible flames; the shadowed bake carries their room light.
  animators.push((t) => {
    for (const f of flames) {
      (f.mesh.material as THREE.MeshBasicMaterial).color.setScalar(FLAME_CORE_GAIN*(1+.06*Math.sin(t*5.8+f.phase)));
      const sy = 1+.06*Math.sin(t*7+f.phase);
      f.mesh.scale.set(1 - (sy - 1) * 0.25, sy, 1 - (sy - 1) * 0.25);
      f.mesh.rotation.z = Math.sin(t * 4.1 + f.phase * 2) * 0.025;
    }
  });

  // The table of the Presence: two cubits by one, a cubit and a half high —
  // Exodus 25:23, overlaid with gold and crowned with a moulding.
  const table = new THREE.Group();
  const top = bevelBox(C(2), C(0.12), C(1), gold);
  top.position.y = C(1.44);
  table.add(top);
  for(const sz of [-1,1]){
    const border=bevelBox(C(2.05),C(.15),C(.07),gold);border.position.set(0,C(1.49),sz*C(.5));table.add(border);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(C(.045),C(.045),C(3.8),16),gold);pole.rotation.z=Math.PI/2;
    pole.position.set(0,C(1.23),sz*C(.64));table.add(pole);
    for(const sx of [-1,1]){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(C(.095),C(.022),8,20),gold);ring.rotation.y=Math.PI/2;
      ring.position.set(sx*C(.8),C(1.23),sz*C(.64));table.add(ring);
    }
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const legMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(cubit * 0.07, cubit * 0.07, C(1.5), 10), gold);
    legMesh.position.set(sx * C(0.88), C(0.75), sz * C(0.38));
    table.add(legMesh);
  }
  // "Put the bread of the Presence on this table" — 25:30; twelve loaves in
  // two rows of six — Leviticus 24:5-6.
  const bread = breadFinish('Baked bread');
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 6; i++) {
      // Two arrangements of six (Lev 24:6); stacking is interpretive.
      const loaf = new THREE.Mesh(new THREE.SphereGeometry(C(.24),24,12), bread);
      dressLoaf(loaf.geometry,cubit,false,true);
      loaf.scale.set(1,.15,1);loaf.position.set((r-.5)*C(.85),C(1.53+i*.065),0);
      table.add(loaf);
    }
  }
  table.position.set(holyMidX, 0, tentW * 0.3);
  // Dishes and pouring vessels are named at 25:29; profiles and placement
  // remain illustrative, just as the basin dimensions do.
  for(const sx of [-1,1]){
    const dish=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.04,0],[.063,.012],[.068,.028],[.060,.03],[.048,.015],[0,.01]].map(([r,y])=>new THREE.Vector2(r,y)),28),gold);
    dish.position.set(sx*C(.75),C(1.5),C(.30));table.add(dish);
  }
  const jug=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.025,0],[.045,.02],[.055,.07],[.035,.12],[.021,.15],[.025,.18],[.017,.18],[.015,.15]].map(([r,y])=>new THREE.Vector2(r,y)),32),gold);
  jug.position.set(C(.72),C(1.5),-C(.22));table.add(jug);
  g.add(table);
  addCollider(table);
  table.add(vessels(cubit,gold,false));

  // ── the ark, Exodus 25:10-22, in the most holy place ───────────────────
  // Behind the veil. The same generator the measurement cards use, so it is
  // the same object: two and a half cubits by one and a half by one and a
  // half, with the mercy seat and the two cherubim.
  {
    const ark = buildArkChest(cubit);
    // Use linear gold F0 once, without multiplying by an already-gold albedo map. The Interior prefix gives every
    // part, including the cherubim, the same room probe as the gold walls; the old Ark gold missed that registration.
    applyArkGold(ark);
    cherubimReady = seatCherubim(ark, cubit, coverGold(ark));   // the cover's two kneeling figures, of one piece with it (round 6 step 15)
    ark.position.set(tentX - tentL / 2 + C(5), 0, 0);
    // Length across the room, north–south, so that from the veil the two
    // cherubim stand side by side facing each other, as 25:20 describes
    // them. Lengthwise, the near one hid the far one and the pair read as a
    // single trophy.
    ark.rotation.y = Math.PI / 2;
    g.add(ark);
    addCollider(ark);
    // No light of its own in the most holy place (spec §3.1 stop 12: no added glow; the church's rule: no light-beam
    // 'presence'). What reaches it is the lampstand's light from the holy place.
  }

  // The altar of incense: a cubit square and two cubits high, with horns —
  // Exodus 30:1-3. It stands before the veil, 30:6.
  const incense = new THREE.Group();
  const body = bevelBox(C(1), C(2), C(1), gold);
  body.position.y = C(1);
  incense.add(body);
  for (const [hx, hz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const horn=altarHorn(C(.3),C(.085),gold);horn.rotation.y=Math.atan2(-hz,hx);
    horn.position.set(hx * C(0.42), C(2), hz * C(0.42));
    incense.add(horn);
  }
  // "A gold moulding around it" (30:3), two gold rings under the moulding on
  // opposite sides, and poles through them (30:4-5).
  const moulding = new THREE.Mesh(new THREE.BoxGeometry(C(1.1), cubit * 0.08, C(1.1)), gold);
  moulding.position.y = C(2) - cubit * 0.04;
  incense.add(moulding);
  for (const hz of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(cubit * 0.09, cubit * 0.02, 8, 18), gold);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0, C(1.7), hz * C(0.6));
    incense.add(ring);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(cubit * 0.035, cubit * 0.035, C(2.6), 10), gold);
    pole.rotation.z = Math.PI / 2;
    pole.position.set(0, C(1.7), hz * C(0.6));
    incense.add(pole);
  }
  incense.add(incenseAltarDetail(C(1), gold));
  incense.position.set(veilX + C(2.2), 0, 0);
  g.add(incense);
  addCollider(incense);

  // Subtle glowing incense coals and fragrant curls rising before the veil.
  const incenseCoalsMat = new THREE.MeshStandardMaterial({
    color: 0x2a140d, roughness: 0.9, map: emberTex, emissiveMap: emberTex,
    emissive: new THREE.Color(0xff8438), emissiveIntensity: 1.5,
  });
  const incenseCoals = new THREE.Mesh(new THREE.PlaneGeometry(C(0.72), C(0.72)), incenseCoalsMat);
  incenseCoals.rotation.x = -Math.PI / 2;
  incenseCoals.position.set(veilX + C(2.2), C(2.01), 0);
  incenseCoals.userData.dynamic = true;
  incenseCoals.userData.noCast = true;
  g.add(incenseCoals);
  const thread=incenseThreads(cubit);
  thread.position.copy(incenseCoals.position);
  g.add(thread);

  animators.push((t) => {
    const pulse = 0.9 + Math.sin(t * 2.1 + 0.4) * 0.08;
    thread.rotation.y = .65*Math.sin(incensePhase(t)*.7);
    incenseCoalsMat.emissiveIntensity = 1.45 * pulse;
  });

  batchStatic(g);
  g.traverse(o => {
    if (o instanceof THREE.Mesh && o.material === ceiling) {
      o.userData.noReceiveShadow = true;
      o.receiveShadow = false;
    }
  });

  const update = (elapsed: number, dt: number) => {
    if (reducedMotion) return;
    for (const fn of animators) fn(elapsed, dt);
  };
  const doorHalf = C(1.1), doorTop = C(9.6);
  const anchors = {
    altarFire: bed.position.clone().setY(bed.position.y + bed.userData.fireY),
    lampstand: new THREE.Vector3(holyMidX, lampY + 0.3, -tentW * 0.3),
    wisps: thread,
    incense: new THREE.Vector3(veilX + C(2.2), C(2.05), 0),
    door: [new THREE.Vector3(doorX, C(0.02), -doorHalf), new THREE.Vector3(doorX, C(0.02), doorHalf),
      new THREE.Vector3(doorX, doorTop, doorHalf), new THREE.Vector3(doorX, doorTop, -doorHalf)],
    laver: laver.position.clone(),
    sockets,
    contacts: [new THREE.Vector4(holyMidX, -tentW * 0.3, 0.2, 0.2), new THREE.Vector4(holyMidX, tentW * 0.3, C(1), C(0.5)), new THREE.Vector4(veilX + C(2.2), 0, C(0.5), C(0.5))],
  };
  return { group: g, colliders, counts, ready: Promise.all([ready, cherubimReady]).then(([laver]) => laver), veil: { group: veil, x: veilX }, update, anchors };
}
