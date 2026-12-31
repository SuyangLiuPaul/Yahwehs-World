import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ANIMAL_KINDS, PACK_KINDS, PACK_URL, type AnimalKind } from './ark-animals-data.ts';

// The beasts aboard, in pairs (Gen 6:19–20; 7:2–3, 8–9, 14–16): the stalls of the three decks and the gangway.
//
// ONE DRAW PER KIND. Every kind is one static, vertex-coloured mesh (scripts/ark-animals-pack.mjs posed it once from
// its Idle clip and baked its colours in), drawn as one InstancedMesh with one material shared by all kinds. Nothing
// here is skinned, so there are no bones to update: the "idle" is whole-model motion (a breath, a nod of the head;
// a walking bob on the gangway), computed only for animals within ANIMATE_M of the eye.
//
// NOT BAKED. Every mesh is `userData.dynamic` (so batchStatic leaves it alone and the lightmap never takes it as a
// target: it is also an InstancedMesh, which lightmapTargets skips) and `userData.bakeIgnore` (so a re-bake does not
// take it as an occluder either). The baked geometry, and so the bake's hashes, are untouched.

/** a stall of the ark (ark.ts records one for every pen it builds). All lengths are metres, in the ark's own frame. */
export interface PenSlot {
  deck: 0 | 1 | 2;
  /** +1 north, −1 south: the nave is at z = 0 */
  side: 1 | -1;
  /** the room's number along the deck (rooms are 5 cubits apart) */
  k: number;
  /** x of the room's middle */
  cx: number;
  /** z of the open front of the stall (its rail), signed */
  frontZ: number;
  /** z of the hull planking at the back of the stall, signed */
  backZ: number;
  /** the floor's top */
  y: number;
  /** a feeding trough stands in the front of this stall (lower deck) */
  trough: boolean;
  /** top of the front rail, which birds perch on */
  railTop: number;
  /** the stall's partitions keep a solid 0.9 m board (the large beasts: elephant, giraffe, hippo, camel, cattle) instead of 0.6 m */
  largeBoard?: boolean;
}

export interface ArkSpaces {
  cubit: number;
  pens: PenSlot[];
  /** `${deck}:${side}:${k}`: stalls already taken (the ox and the camels; the provision bays of the second deck) */
  occupied: Set<string>;
  /** the boarding gangway outside the door: it climbs in +z from footZ to headZ, from y0 to y1, `halfW` either side of x = 0 */
  gangway: { footZ: number; headZ: number; y0: number; y1: number; halfW: number; surface: number };
}

/** The pack: one geometry per kind, standing on y = 0, centred on x/z, facing +z, at the model's own scale. */
export type AnimalPack = Map<string, THREE.BufferGeometry>;

export async function loadAnimalPack(url = PACK_URL): Promise<AnimalPack> {
  return packFromGltf(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url));
}

export function packFromGltf(gltf: { scene: THREE.Object3D }): AnimalPack {
  gltf.scene.updateMatrixWorld(true);
  const pack: AnimalPack = new Map();
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const name = m.name || m.parent?.name || '';
    pack.set(name, coat(name, floatGeometry(m.geometry, m.matrixWorld)));
  });
  return pack;
}

/** The open models' palettes are toy-bright: under the ark's lamps the kangaroos were orange, the pigs salmon and the long-horned cattle blood red. Each kind's
 *  colour is drawn toward its own grey by `keep` and then tinted, so markings stay and the coat is one an animal has. */
const COAT: Record<string, [number, number, number, number]> = {
  kangaroo: [.42, .86, .80, .74], pig: [.30, .50, .41, .34], ankole: [.25, 4.4, 3.3, 1.7], dingo: [.60, .88, .84, .80], bison: [.60, 1.2, 1.1, 1], cougar: [.60, .90, .87, .82], jerboa: [.62, .88, .85, .80],
  mouse: [.40, .62, .58, .54], hedgehog: [.50, .72, .68, .62], hen: [.62, .95, .95, .95], pigeon: [.40, .85, .88, .92], hare: [.60, .88, .86, .82], duck: [.65, .9, .9, .9], rooster: [.75, 1, 1, 1], lion: [.72, .92, .90, .88], horse: [.75, 1, 1, 1], beaver: [.70, 1, 1, 1], tiger: [.85, 1, 1, 1], fox: [.80, 1, 1, 1],
};
function coat(name: string, geo: THREE.BufferGeometry) {
  const c = geo.getAttribute('color') as THREE.BufferAttribute | undefined, [keep, ...tint] = COAT[name] ?? [.85, 1, 1, 1];
  if (c) for (let i = 0; i < c.count; i++) {
    const grey = .30 * c.getX(i) + .59 * c.getY(i) + .11 * c.getZ(i);
    for (let d = 0; d < 3; d++) c.setComponent(i, d, Math.min(1, (grey + (c.getComponent(i, d) - grey) * keep) * tint[d]!));
  }
  return geo;
}

/** The pack is quantized (integer, normalized attributes): decode to floats first, then take the node's transform into the vertices. */
export function floatGeometry(src: THREE.BufferGeometry, matrix: THREE.Matrix4): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color'] as const) {
    const a = src.getAttribute(name);
    if (!a) continue;
    const n = a.itemSize, out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let d = 0; d < n; d++) out[i * n + d] = a.getComponent(i, d);
    geo.setAttribute(name, new THREE.BufferAttribute(out, n));
  }
  if (src.index) geo.setIndex(Array.from(src.index.array));
  geo.applyMatrix4(matrix);
  geo.computeBoundingBox();
  return geo;
}

/** A shared material: vertex colours carry the whole palette. The decks light a beast almost evenly from every side, so a form with one colour to it read
 *  as a paper cut-out; the shader gives back what such a room really leaves on a body: the belly and the inside of the legs darker than the back, contact
 *  shade near the floor, and the grain of the thing itself (coat, wood, straw, sackcloth, clay). No texture, no light of its own. `fitting` geometries
 *  carry `grain`: 0 wood, 1 straw, 2 sackcloth, 3 clay. */
export const animalMaterial = (fitting = false) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vBe;\nvarying float vBeUp;\n${fitting ? 'attribute float grain;\nvarying float vBeG;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
	vec3 beS = vec3( 1.0 );
	#ifdef USE_INSTANCING
	beS = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
	#endif
	vBe = position * beS; vBeUp = normalize( objectNormal ).y;${fitting ? ' vBeG = grain;' : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBe; varying float vBeUp; ${fitting ? 'varying float vBeG;' : ''}
float beH( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float beN( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( beH( i ), beH( i + vec3( 1, 0, 0 ) ), f.x ), mix( beH( i + vec3( 0, 1, 0 ) ), beH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( beH( i + vec3( 0, 0, 1 ) ), beH( i + vec3( 1, 0, 1 ) ), f.x ), mix( beH( i + vec3( 0, 1, 1 ) ), beH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	{
		float near = 1.0 - smoothstep( 8.0, 26.0, length( vViewPosition ) );
		float shade = mix( 0.50, 1.10, smoothstep( -0.85, 0.75, vBeUp ) ) * mix( 0.72, 1.0, smoothstep( 0.0, 0.38, vBe.y ) );
${fitting ? `		float g;
		if ( vBeG < 0.5 ) g = 0.80 + 0.40 * beN( vBe * vec3( 5.0, 46.0, 46.0 ) );
		else if ( vBeG < 1.5 ) { float s1 = beN( vBe * vec3( 9.0, 95.0, 70.0 ) ), s2 = beN( vBe * vec3( 24.0, 60.0, 130.0 ) + 7.0 ); g = 0.56 + 0.52 * s1 + 0.40 * s2 * s2; }
		else if ( vBeG < 2.5 ) { vec3 w = vBe * 210.0; g = 0.93 + 0.11 * near * sin( w.x + w.z ) * sin( w.y ); g *= 0.80 + 0.36 * beN( vBe * 9.0 ); }
		else { g = 0.78 + 0.30 * beN( vBe * vec3( 4.0, 13.0, 4.0 ) ) + 0.10 * beN( vBe * 60.0 ); g *= 1.0 - 0.10 * smoothstep( 0.85, 1.0, sin( vBe.y * 55.0 ) ); }` : `		float coat = beN( vBe * vec3( 26.0, 34.0, 11.0 ) ) * 0.6 + beN( vBe * vec3( 85.0, 100.0, 34.0 ) ) * 0.4;
		float g = 0.90 + 0.20 * beN( vBe * 3.2 + 5.0 ); g *= 1.0 + near * 0.34 * ( coat - 0.5 );`}
		diffuseColor.rgb *= g * shade;
	}`);
  };
  m.customProgramCacheKey = () => `ark-beast-1${fitting ? 'f' : ''}`;
  return m;
};

// ── fixed tables (no Math.random: what is photographed today stands there tomorrow, handoff/FIGURES.md) ────────
const SIZE = [1.0, 0.975, 1.03, 0.99, 1.02, 0.965, 1.01, 1.035];
/** instance tints, multiplied into the baked colours: pale, warm, dim and a few darker, so a herd is not one colour */
const LIFT: Record<string, number> = { hippo: 5.5, rhino: 1.25 };
const TINT = [0xffffff, 0xf4eee6, 0xe6dccb, 0xd2c8b8, 0xfff8ee, 0xc8bdad, 0xeee6dc, 0xdccfba].map((c) => new THREE.Color(c));
/** a fixed pseudo-random in [0, 1) */
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** yaws a herd member may take from facing the nave (radians), tried from a per-animal start until the animal's footprint fits its cell */
const HERD_TURN = [0, 0.45, -0.5, 0.85, -0.9, 0.2, -0.25, 1.3, -1.35, 2.5, -2.6, 0.65, -0.7, 0.12, -0.15, 0.3, -0.35, 0.08, -0.08];

export interface Item {
  id: string;
  /** the stall this animal stands in, when it was placed as one of a pair (the test reads it) */
  pen?: string;
  x: number; y: number; z: number;
  yaw: number; scale: number;
  tint: number;
  /** 0 breathing, 1 walking */
  motion: 0 | 1;
  phase: number;
  /** a lean forward or back about the feet (a head lowered to graze), radians */
  pitch?: number;
}

/** a wooden fitting the small animals stand in: a shelf plank with legs on the rail, a slatted crate, a cage, a low fenced pen */
export interface Prop {
  shape: 'stand' | 'crate' | 'cage' | 'pen' | 'bales' | 'sacks' | 'jars' | 'trough';
  x: number; y: number; z: number;
  yaw: number;
  /** pens are scaled in x and z only (width and depth) */
  sx: number; sz: number;
}

/** a placement for a legacy kind (ox, camel, dove, raven), which ark.ts instantiates from its own templates */
export interface LegacyPlacement { id: string; x: number; y: number; z: number; yaw: number; n: number }

export interface ArkAnimals {
  group: THREE.Group;
  /** for the earlier figures that moved with this layout (doves in their pen, ravens on the rails) */
  legacy: LegacyPlacement[];
  /** where every animal and fitting stands, and what each stall holds (animals, stores, or taken by the ark's own fittings) */
  items: Item[]; props: Prop[]; penUse: Map<string, 'animals' | 'stores' | 'other'>;
  update: (dt: number, eye?: THREE.Vector3) => void;
  /** kinds and animals standing, by deck, for the tally and the report. `draws` = animal kinds + fittings (crates, cages, pens) */
  stats: { kinds: number; animals: number; draws: number; props: number; byDeck: Record<string, { kinds: string[]; animals: number }> };
}

export const ANIMATE_M = 25;
/** kinds farther than this (horizontally, past their own extent) are not drawn: desktop, and the phone tier */
export const DRAW_M = 55;
export const DRAW_M_PHONE = 36;

interface Dim { w: number; l: number; h: number; scale: number }

function dims(geo: THREE.BufferGeometry, kind: AnimalKind): Dim {
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  const w = b.max.x - b.min.x, l = b.max.z - b.min.z, h = b.max.y - b.min.y;
  const scale = kind.h ? kind.h / h : kind.len! / Math.max(w, l);
  return { w: w * scale, l: l * scale, h: h * scale, scale };
}

/** the earlier figures have no pack geometry: their footprint, for the layout only (metres) */
const LEGACY_DIM: Record<string, Dim> = { dove: { w: 0.17, l: 0.3, h: 0.3, scale: 1 } };

// ── the fittings, built from boxes (one merged geometry each, vertex-coloured, no texture) ──────────────
const WOOD = 0x8d6c47, WOOD_DARK = 0x5f4731, IRON = 0x4c4741;
type Grain = 0 | 1 | 2 | 3;
/** one colour and one grain over a whole piece, no uv, so pieces of any origin merge */
function dyed(g: THREE.BufferGeometry, hex: number, grain: Grain): THREE.BufferGeometry {
  g.deleteAttribute('uv');
  const c = new THREE.Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('grain', new THREE.BufferAttribute(new Float32Array(n).fill(grain), 1));
  return g;
}
const part = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, grain: Grain = 0) => dyed(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex, grain);
/** a bale: a pressed block with soft corners and faces that bulge between its two cords */
function bale(w: number, h: number, d: number, x: number, y: number, z: number, hex: number, n: number): THREE.BufferGeometry[] {
  const g = new THREE.BoxGeometry(w, h, d, 8, 4, 4), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2), t = p.getZ(i) / (d / 2), edge = (a: number, b: number) => 1 - 0.07 * Math.max(0, Math.abs(a) - 0.4) * Math.max(0, Math.abs(b) - 0.4) / 0.36;
    const cord = Math.exp(-(((Math.abs(u) - 0.5) / 0.10) ** 2)), swell = 1 + 0.035 * (1 - u * u) - 0.05 * cord, r = 0.012 * (hash(Math.round(u * 40) * 3.1 + Math.round(v * 40) * 7.7 + Math.round(t * 40) * 13.3 + n) - 0.5);
    p.setXYZ(i, u * (w / 2) * edge(v, t) + r, v * (h / 2) * swell * edge(u, t) + r, t * (d / 2) * swell * edge(u, v) - r);
  }
  const turn = (hash(n * 5.3) - 0.5) * 0.12, set = (q: THREE.BufferGeometry) => q.rotateY(turn).translate(x, y, z);
  g.computeVertexNormals();
  return [dyed(set(g), hex, 1), ...[-1, 1].map((k) => dyed(set(new THREE.BoxGeometry(0.018, h * 0.99, d * 0.99).translate(k * w * 0.25, 0, 0)), 0x6b5230, 2))];
}
/** a filled sack, standing: slumped on its foot, bulged, drawn in to a corded neck with the mouth flaring above it */
function sack(x: number, z: number, h: number, r: number, hex: number, n: number, lean = 0): THREE.BufferGeometry[] {
  const prof: [number, number][] = [[0.01, 0], [0.84, 0.01], [1.02, 0.09], [1.06, 0.24], [1.0, 0.42], [0.90, 0.58], [0.72, 0.72], [0.40, 0.82], [0.22, 0.87], [0.20, 0.90], [0.34, 0.96], [0.38, 1.0], [0.10, 0.985]];
  const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * r, b * h)), 16), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px), t = py / h;
    const fold = 1 + 0.05 * Math.sin(a * 2 + n) + (t > 0.55 ? 0.09 * Math.sin(a * 6 + n) * Math.min(1, (t - 0.55) * 4) : 0.03 * Math.sin(a * 5 + t * 9 + n));
    p.setXYZ(i, px * fold + lean * t * t * h, py - 0.02 * h * Math.sin(a + n) * t, pz * fold * 0.86);
  }
  g.computeVertexNormals();
  const cord = new THREE.CylinderGeometry(r * 0.25, r * 0.25, h * 0.035, 10).translate(lean * 0.78 * h, h * 0.885, 0);
  return [dyed(g.rotateY(n).translate(x, 0, z), hex, 2), dyed(cord.rotateY(n).translate(x, 0, z), 0x6b5230, 2)];
}
/** a wheel-thrown storage jar: pointed foot sunk in the straw, full shoulder, rolled rim, two handles, clay stopper */
function storeJar(x: number, z: number, h: number, r: number, hex: number, n: number): THREE.BufferGeometry[] {
  const prof: [number, number][] = [[0.02, 0], [0.34, 0.02], [0.56, 0.12], [0.80, 0.32], [0.97, 0.54], [1.0, 0.66], [0.90, 0.78], [0.62, 0.87], [0.43, 0.91], [0.40, 0.95], [0.50, 0.975], [0.50, 1.0], [0.40, 1.0]];
  const body = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * r, b * h)), 18);
  const out = [dyed(body.translate(x, 0, z), hex, 3), dyed(new THREE.CylinderGeometry(r * 0.38, r * 0.42, h * 0.05, 14).translate(x, h * 1.015, z), 0x8d6b4c, 3)];
  for (const k of [0, Math.PI]) out.push(dyed(new THREE.TorusGeometry(h * 0.075, r * 0.085, 6, 10, Math.PI).rotateZ(-Math.PI / 2).translate(r * 0.86, h * 0.76, 0).rotateY(k + n).translate(x, 0, z), hex, 3));
  return out;
}
const PLANK_W = 1.3, PLANK_D = 0.7, PLANK_Z = 0.3;       // the shelf plank: centred 0.3 m in from the rail's middle, 0.04 thick
const LEG_H = 0.787;                                    // the rail's top above the stall floor (1.65 + 0.12 cubits)
export const PROP_GEOMETRY: Record<Prop['shape'], () => THREE.BufferGeometry> = {
  // the plank rests on the rail bar (its near edge) and on two legs at the far corners, down to the floor; it sits at y = rail top
  stand: () => mergeGeometries([
    part(PLANK_W, 0.04, PLANK_D, 0, 0.02, PLANK_Z, WOOD),
    part(0.06, LEG_H, 0.06, -PLANK_W / 2 + 0.06, -LEG_H / 2, PLANK_Z + PLANK_D / 2 - 0.06, WOOD_DARK),
    part(0.06, LEG_H, 0.06, PLANK_W / 2 - 0.06, -LEG_H / 2, PLANK_Z + PLANK_D / 2 - 0.06, WOOD_DARK),
  ])!,
  // an open slatted crate on the plank (interior 1.0 × 0.5, 0.3 high)
  crate: () => {
    const W = 1.1, D = 0.62, H = 0.3, z = 0.04 + D / 2 - 0.01, parts: THREE.BufferGeometry[] = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][]) parts.push(part(0.05, H, 0.05, sx * (W / 2 - 0.025), H / 2, z + sz * (D / 2 - 0.025), WOOD_DARK));
    for (const y of [0.07, 0.15, 0.23]) {
      for (const sz of [-1, 1]) parts.push(part(W, 0.05, 0.025, 0, y, z + sz * (D / 2 - 0.0125), WOOD));
      for (const sx of [-1, 1]) parts.push(part(0.025, 0.05, D, sx * (W / 2 - 0.0125), y, z, WOOD));
    }
    return mergeGeometries(parts)!;
  },
  // a barred cage with a roof, on the plank (interior 0.9 × 0.5, 0.7 high)
  cage: () => {
    const W = 1.0, D = 0.58, H = 0.7, z = 0.04 + D / 2 + 0.01, parts: THREE.BufferGeometry[] = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][]) parts.push(part(0.04, H, 0.04, sx * (W / 2 - 0.02), H / 2, z + sz * (D / 2 - 0.02), WOOD_DARK));
    parts.push(part(W, 0.04, D, 0, H + 0.02, z, WOOD_DARK), part(W, 0.03, D, 0, 0.015, z, WOOD_DARK));
    for (let i = 1; i < 9; i++) {
      const x = -W / 2 + (W * i) / 9;
      for (const sz of [-1, 1]) parts.push(part(0.012, H, 0.012, x, H / 2, z + sz * (D / 2 - 0.02), IRON));
    }
    for (let i = 1; i < 5; i++) {
      const zz = z - D / 2 + (D * i) / 5;
      for (const sx of [-1, 1]) parts.push(part(0.012, H, 0.012, sx * (W / 2 - 0.02), H / 2, zz, IRON));
    }
    return mergeGeometries(parts)!;
  },
  // provisions (Gen 6:21), unit-sized at the stall's own scale: pressed bales, sackcloth and thrown clay, vertex-coloured with a grain each
  // a stack of straw bales: two tiers, a sheaf on top
  bales: () => {
    const straw = [0xb59a58, 0xa68a4a, 0xbfa563], at: number[][] = [[-0.45, 0.2, 0], [0.45, 0.2, 0], [-0.45, 0.2, 0.55], [0.45, 0.2, 0.55], [-0.45, 0.6, 0.05], [0.45, 0.6, 0.05], [0, 0.6, 0.6], [0, 1.0, 0.3]];
    // natural heights now that the stalls are open: bales two to three high (1.2 m at most)
    return mergeGeometries(at.flatMap(([x, y, z], n) => bale(0.82, 0.4, 0.5, x!, y!, z!, straw[n % 3]!, n + 1)))!;
  },
  // grain sacks: tied bags of undyed sackcloth, standing and leaning on each other
  sacks: () => mergeGeometries([[-0.42, 0, 0.74, 0.235, 0xa8966f, 0.10], [0.04, 0.03, 0.66, 0.225, 0x978561, -0.06], [0.50, 0, 0.72, 0.235, 0xb09d75, -0.12], [-0.22, 0.48, 0.60, 0.225, 0x9f8c66, 0.08], [0.30, 0.5, 0.69, 0.23, 0xa59269, -0.04]]
    .flatMap(([x, z, h, r, hex, lean], n) => sack(x!, z!, h!, r!, hex!, n * 1.9 + 0.4, lean!)))!,
  // clay storage jars
  jars: () => mergeGeometries([[-0.55, 0, 0.92, 0.27, 0x8b6e54], [0, 0.08, 1.05, 0.30, 0x7b5f49], [0.56, 0, 0.88, 0.26, 0x937a5e], [-0.27, 0.56, 0.70, 0.22, 0x84684f], [0.30, 0.6, 0.78, 0.235, 0x8d7053]]
    .flatMap(([x, z, h, r, hex], n) => storeJar(x!, z!, h!, r!, hex!, n * 1.3 + 0.5)))!,
  // a long water trough on legs, a dark water surface in it
  trough: () => mergeGeometries([
    part(1.7, 0.3, 0.46, 0, 0.35, 0, WOOD_DARK), part(1.6, 0.02, 0.36, 0, 0.5, 0, 0x3b5a66),
    part(0.08, 0.2, 0.4, -0.7, 0.1, 0, WOOD), part(0.08, 0.2, 0.4, 0.7, 0.1, 0, WOOD),
  ])!,
  // a low pen on the floor: unit width and depth (scaled by sx, sz), 0.38 high, front edge at z = 0
  pen: () => {
    const parts: THREE.BufferGeometry[] = [];
    for (const [sx, sz] of [[-1, 0], [1, 0], [-1, 1], [1, 1]] as [number, number][]) parts.push(part(0.05, 0.4, 0.05, sx * 0.5, 0.2, sz * 1 - (sz ? 0.025 : -0.025), WOOD_DARK));
    for (const y of [0.17, 0.33]) {
      for (const z of [0.012, 0.988]) parts.push(part(1, 0.045, 0.025, 0, y, z, WOOD));
      for (const sx of [-1, 1]) parts.push(part(0.025, 0.045, 1, sx * 0.4875, y, 0.5, WOOD));
    }
    return mergeGeometries(parts)!;
  },
};

/** the width one herd member needs, with room to turn a few tenths of a radian */
const cellW = (d: Dim) => Math.max(0.34, d.w * 1.05 + 0.14 + 0.28 * d.l);

export interface Region { cx: number; w: number; z0: number; depth: number; side: 1 | -1; y: number }

/**
 * Stands `count` animals of one kind in a region, as a herd: a grid of cells, each animal turned by its own yaw as far as its cell
 * allows, sized ±10 %, tinted, and shifted inside the slack of its cell. Rows start at the open front (z0) and go back.
 */
export function scatterHerd(id: string, d: Dim, count: number, reg: Region, seed: number, out: Item[], phaseSeq: () => number): void {
  const cols = Math.max(1, Math.min(count, Math.floor(reg.w / cellW(d))));
  const rows = Math.ceil(count / cols);
  const cl = Math.min(reg.depth / rows, d.l * 1.1 + 0.5);
  for (let k = 0; k < count; k++) {
    const row = Math.floor(k / cols), col = k - row * cols;
    const inRow = row === rows - 1 ? count - row * cols : cols;
    const cw = reg.w / inRow;
    const s = 0.9 + 0.2 * hash(seed + k * 3.1);
    const off = Math.floor(hash(seed + k * 1.7 + 9) * HERD_TURN.length);
    let th = 0, hx = d.w * s / 2, hz = d.l * s / 2;
    for (let i = 0; i < HERD_TURN.length; i++) {
      const t = HERD_TURN[(off + i) % HERD_TURN.length]!;
      const ex = Math.abs(Math.cos(t)) * d.w * s / 2 + Math.abs(Math.sin(t)) * d.l * s / 2;
      const ez = Math.abs(Math.sin(t)) * d.w * s / 2 + Math.abs(Math.cos(t)) * d.l * s / 2;
      if (ex <= cw / 2 - 0.02 && ez <= cl / 2 - 0.02) { th = t; hx = ex; hz = ez; break; }
    }
    const slackX = Math.max(0, cw / 2 - hx - 0.02), slackZ = Math.max(0, cl / 2 - hz - 0.02);
    const x = reg.cx - reg.w / 2 + col * cw + cw / 2 + (hash(seed + k * 5.3) * 2 - 1) * slackX;
    const dz = row * cl + cl / 2 + (hash(seed + k * 7.9) * 2 - 1) * slackZ;
    out.push({
      id, x, y: reg.y, z: reg.z0 + reg.side * dz, yaw: (reg.side > 0 ? Math.PI : 0) + th, scale: s,
      tint: Math.floor(hash(seed + k * 2.9 + 4) * TINT.length), motion: 0, phase: phaseSeq(),
      pitch: (hash(seed + k * 4.1 + 2) - 0.5) * 0.09,
    });
  }
}

/** how many animals of a kind one room (about 2 m wide) takes standing as a herd */
const ROOM_W = 1.95;
export const herdCapacity = (d: Dim, depth: number) => Math.max(1, Math.floor(ROOM_W / cellW(d))) * Math.max(1, Math.floor(depth / (d.l * 1.1 + 0.04)));

/** Where every animal stands. Pure: no three.js objects needed, so the layout can be tested and reported on. */
export function layoutAnimals(sizes: Map<string, Dim>, spaces: ArkSpaces, opts: { phone?: boolean } = {}): { items: Item[]; legacy: LegacyPlacement[]; props: Prop[]; penUse: Map<string, 'animals' | 'stores' | 'other'> } {
  const items: Item[] = [];
  const legacy: LegacyPlacement[] = [];
  const props: Prop[] = [];
  const C = spaces.cubit;
  const taken = spaces.occupied;
  const key = (p: PenSlot) => `${p.deck}:${p.side}:${p.k}`;
  // Stalls fill contiguously from where the tour's stops stand, so every view down a deck meets occupied stalls, not a scatter with gaps.
  const FOCUS: Record<number, number> = { 0: -45, 1: 50, 2: -35 };
  let seq = 0;
  const phase = () => (seq++ * 2.399) % (Math.PI * 2);
  const half = 7; // Every tier shows the same fourteen; phones reduce draw distance instead.
  void opts;

  const free = (deck: number, pred: (p: PenSlot) => boolean = () => true) => spaces.pens
    .filter((p) => p.deck === deck && !taken.has(key(p)) && pred(p))
    .sort((a, b) => Math.abs(a.cx / C - FOCUS[deck]!) - Math.abs(b.cx / C - FOCUS[deck]!) || b.side - a.side);
  /** the next free run of n adjacent stalls on one side, nearest the deck's focus */
  /** the large beasts stand in the stalls with the solid 0.9 m board; every other kind prefers the open ones */
  const BIG = new Set(['elephant', 'giraffe', 'hippo', 'rhino', 'camel', 'ox', 'bison', 'ankole', 'elk', 'horse', 'zebra', 'donkey', 'stag', 'muledeer', 'polarbear', 'bear', 'lion', 'tiger']);
  let want: boolean | undefined;
  const takeRun = (deck: number, n: number, pred?: (p: PenSlot) => boolean): PenSlot[] | null => {
    if (want !== undefined) {
      const w = want, mine = (p: PenSlot) => !!p.largeBoard === w && (!pred || pred(p));
      want = undefined;
      const r = takeRun(deck, n, mine); want = w;
      if (r) return r;
    }
    for (const p of free(deck, pred)) {
      const run = [p];
      for (let i = 1; i < n; i++) {
        const nx = spaces.pens.find((q) => q.deck === deck && q.side === p.side && q.k === p.k + i && !taken.has(key(q)) && (!pred || pred(q)));
        if (!nx) break;
        run.push(nx);
      }
      if (run.length === n) { run.forEach((q) => taken.add(key(q))); return run; }
    }
    return null;
  };
  const noTrough = (p: PenSlot) => !p.trough;
  const penUse = new Map<string, 'animals' | 'stores' | 'other'>();
  const pre = new Set(spaces.occupied);

  const faceNave = (side: number) => (side > 0 ? Math.PI : 0);
  // ── what each stall holds ─────────────────────────────────────────────────────────────────────────────
  // A clean hoofed kind (14) is a herd: seven males in a run of stalls, seven females in the next run, each stall packed like a pen.
  const herd = (deck: 0 | 1 | 2, kind: AnimalKind, d: Dim, n: number, base: number) => {
    const depthOf = (p: PenSlot) => Math.abs(p.backZ - p.frontZ) - (p.trough ? 1.45 : 0.55) - 0.25;
    const cap = herdCapacity(d, Math.min(...spaces.pens.filter((p) => p.deck === deck).map(depthOf)));
    const r = Math.max(2, Math.ceil(n / cap)); // at least two stalls a side: a herd stands in several pens, not one packed room
    // bulls on one side of the nave, cows on the other, so a big herd is half the run along each side, and other kinds stand between
    const north = takeRun(deck, r, (p) => p.side === 1), south = takeRun(deck, r, (p) => p.side === -1);
    let rooms: PenSlot[] | null = north && south ? [...north, ...south] : null;
    if (!rooms) { [north, south].forEach((x) => x?.forEach((q) => taken.delete(key(q)))); const a = takeRun(deck, r), b = takeRun(deck, r); rooms = a && b ? [...a, ...b] : null; }
    if (!rooms) return;
    for (const g of [0, 1]) {
      for (let i = 0; i < r; i++) {
        const pen = rooms[g * r + i]!;
        const m = Math.floor(n / r) + (i < n % r ? 1 : 0);
        const margin = pen.trough ? 1.45 : 0.55;
        scatterHerd(kind.id, d, m, { cx: pen.cx, w: ROOM_W, z0: pen.frontZ + pen.side * margin, depth: depthOf(pen), side: pen.side, y: pen.y }, base + g * 40 + i * 7, items, phase);
      }
    }
  };
  // Small animals: crate, cage or low pen at the front of one stall.
  const house = (deck: 0 | 1 | 2, kind: AnimalKind, d: Dim, n: number, base: number, legacyId?: string) => {
    const shape = kind.pen!;
    const pen = takeRun(deck, 1, shape === 'low' ? noTrough : (p) => !p.trough)?.[0];
    if (!pen) return;
    const put = (list: Item[]) => { if (legacyId) list.forEach((it, i) => legacy.push({ id: legacyId, x: it.x, y: it.y, z: it.z, yaw: it.yaw, n: legacy.length + i })); else items.push(...list); };
    const out: Item[] = [];
    if (shape === 'low') {
      const cols = Math.max(1, Math.min(n, Math.floor((ROOM_W - 0.12) / cellW(d))));
      const rows = Math.ceil(n / cols);
      const Wp = n > 2 ? ROOM_W : Math.min(ROOM_W, Math.max(0.9, 2 * (d.w * 1.1 + 0.15)));
      const Dp = n > 2 ? rows * (d.l * 1.1 + 0.12) + 0.3 : d.l * 1.1 + 0.45;
      const z0 = pen.frontZ - pen.side * 0.55;
      props.push({ shape: 'pen', x: pen.cx, y: pen.y, z: z0, yaw: pen.side > 0 ? 0 : Math.PI, sx: Wp, sz: Dp });
      scatterHerd(kind.id, d, n, { cx: pen.cx, w: Wp - 0.14, z0: z0 + pen.side * 0.07, depth: Dp - 0.14, side: pen.side, y: pen.y }, base, out, phase);
    } else {
      const barX = pen.cx + 0.8 * C;
      props.push({ shape: 'stand', x: barX, y: pen.railTop, z: pen.frontZ, yaw: pen.side > 0 ? 0 : Math.PI, sx: 1, sz: 1 });
      props.push({ shape, x: barX, y: pen.railTop + 0.04, z: pen.frontZ, yaw: pen.side > 0 ? 0 : Math.PI, sx: 1, sz: 1 });
      const inner = shape === 'crate' ? { w: 0.98, depth: 0.5 } : { w: 0.9, depth: 0.5 };
      scatterHerd(kind.id, d, n, { cx: barX, w: inner.w, z0: pen.frontZ + pen.side * 0.1, depth: inner.depth, side: pen.side, y: pen.railTop + 0.04 }, base, out, phase);
    }
    put(out);
  };
  // Birds on the third deck's rails: a pair on the bar.
  const perch = (kind: AnimalKind, d: Dim | undefined, legacyId?: string) => {
    const pen = takeRun(2, 1)?.[0];
    if (!pen) return;
    const barX = pen.cx + 0.8 * C;                      // the bar is 3.2 cubits long, 0.8 off the room's middle
    for (const sx of [-1, 1]) {
      const x = barX + sx * 0.9 * C, z = pen.frontZ, y = pen.railTop;
      const yaw = faceNave(pen.side) + (sx > 0 ? 0.35 : -0.35) * pen.side;
      if (legacyId) legacy.push({ id: legacyId, x, y, z, yaw, n: legacy.length });
      else if (d) items.push({ id: kind.id, x, y, z, yaw, scale: SIZE[(seq + (sx > 0 ? 1 : 0)) % SIZE.length]!, tint: (seq + (sx > 0 ? 1 : 0)) % TINT.length, motion: 0, phase: phase() });
    }
  };

  // A pair of the unclean: both in ONE stall, side by side if the stall is wide enough, else one behind the other, else (the very large)
  // made to fit it by a smaller scale. They face the nave, the male a little turned toward the female, so two read as a pair.
  const pair = (deck: 0 | 1 | 2, kind: AnimalKind, d: Dim, base: number) => {
    const pen = takeRun(deck, 1)?.[0];
    if (!pen) return;
    const margin = pen.trough ? 1.45 : 0.55;
    const depth = Math.abs(pen.backZ - pen.frontZ) - margin - 0.2;
    // a model whose long side lies across x (the polar bear) is turned a quarter so it faces the nave
    const turned = d.w > d.l * 1.8, w = turned ? d.l : d.w, l = turned ? d.w : d.l, q = turned ? Math.PI / 2 : 0;
    const sbs = Math.min(1, (ROOM_W - 0.4) / (2 * w), depth / l);
    const inl = Math.min(1, (depth - 0.35) / (2 * l), (ROOM_W - 0.3) / w);
    const id = key(pen), face = faceNave(pen.side) + q;
    if (sbs >= inl) {
      const off = (w * sbs) / 2 + 0.12;
      for (const [j, sx] of [[0, -1], [1, 1]] as const) items.push({ id: kind.id, x: pen.cx + sx * off, y: pen.y, z: pen.frontZ + pen.side * (margin + l * sbs / 2), yaw: face + sx * 0.12,
        scale: sbs * SIZE[(base + j) % SIZE.length]!, tint: (base + j) % TINT.length, motion: 0, phase: phase(), pitch: (hash(base + j) - 0.5) * 0.05, pen: id });
    } else {
      for (const j of [0, 1]) items.push({ id: kind.id, x: pen.cx + (j ? 0.05 : -0.05), y: pen.y, z: pen.frontZ + pen.side * (margin + l * inl / 2 + j * (l * inl + 0.3)), yaw: face + (j ? -0.1 : 0.1),
        scale: inl * SIZE[(base + j) % SIZE.length]!, tint: (base + j) % TINT.length, motion: 0, phase: phase(), pitch: (hash(base + j) - 0.5) * 0.05, pen: id });
    }
  };

  // Every stall no animal takes is a store (Gen 6:21): bales, sheaves, grain sacks, clay jars and a water trough, so no stall stands bare.
  const provisions = () => {
    spaces.pens.forEach((pen, n) => {
      const id = key(pen);
      if (taken.has(id)) { penUse.set(id, pre.has(id) ? 'other' : 'animals'); return; }
      const yaw = pen.side > 0 ? 0 : Math.PI;
      const z0 = pen.frontZ + pen.side * (pen.trough ? 1.5 : 0.5);
      const v = Math.floor(hash(n * 3.7 + 1) * 4);
      const put = (shape: Prop['shape'], dx: number, dz: number, sx = 1, sz = 1, r = 0) => props.push({ shape, x: pen.cx + dx, y: pen.y, z: z0 + pen.side * dz, yaw: yaw + r, sx, sz });
      if (v === 0) { put('bales', 0, 0.55, 1, 1); put('sacks', -0.45, 2.0, 1, 1, 0.2); put('jars', 0.5, 2.2, 1, 1); }
      else if (v === 1) { put('sacks', 0.1, 0.5, 1, 1); put('bales', 0, 2.0, 1, 1, 0.08); put('trough', 0, 3.6, 1, 1); }
      else if (v === 2) { put('jars', -0.3, 0.45, 1, 1, 0.5); put('bales', 0.1, 1.8, 1, 1, -0.06); put('sacks', 0.35, 3.1, 1, 1, 1.2); }
      else { put('bales', -0.05, 0.6, 1, 1, 0.04); put('jars', 0.4, 2.0, 1, 1, 1.1); put('sacks', -0.4, 2.2, 1, 1); put('trough', 0, 3.8, 1, 1); }
      penUse.set(id, 'stores');
    });
  };

  // Mix along every deck: a herd, a pair, a flock, a crate, a perch, then the next herd … so the eye going down a deck meets different kinds side by side.
  for (const deck of [0, 1, 2] as const) {
    const all = ANIMAL_KINDS.filter((k) => k.deck === deck && k.id !== 'ox' && k.id !== 'camel');
    const bySize = (a: AnimalKind, b: AnimalKind) => (b.h ?? b.len ?? 1) - (a.h ?? a.len ?? 1);
    const classes: AnimalKind[][] = [
      all.filter((k) => k.clean && !k.pen && !k.perch).sort(bySize),            // herds of hoofed game
      all.filter((k) => !k.clean && !k.pen && !k.perch).sort(bySize),           // pairs in their own stalls
      all.filter((k) => k.clean && k.pen).sort(bySize),                         // flocks in low pens
      all.filter((k) => !k.clean && k.pen).sort(bySize),                        // pairs in crates, cages and low pens
      all.filter((k) => k.perch).sort(bySize),                                  // pairs on the rails
    ];
    const order: AnimalKind[] = [];
    while (classes.some((c) => c.length)) for (const c of classes) { const k = c.shift(); if (k) order.push(k); }
    let n = 0;
    for (const kind of order) {
      n++; want = undefined;
      if (deck === 2) FOCUS[2] = [-70, -35, 5, -10][n % 4]!;
      if (deck === 0) FOCUS[0] = [-85, -30, 20][n % 3]!;
      const base = n * 101;
      if (kind.legacy) {
        if (kind.pen) house(deck, kind, LEGACY_DIM[kind.id]!, kind.count, base, kind.id);
        else if (kind.perch || kind.id === 'raven') perch(kind, undefined, kind.id);
        continue;
      }
      const d = sizes.get(kind.id);
      if (!d) continue;
      want = BIG.has(kind.id) ? true : false;
      if (kind.perch) perch(kind, d);
      else if (kind.pen) house(deck, kind, d, kind.clean ? 14 : 2, base);
      else if (kind.clean) herd(deck, kind, d, half, base);
      else pair(deck, kind, d, base);
    }
  }

  provisions();

  // the gangway (Gen 7:8–9, 7:15): pairs coming up two by two, the slimmest nearest the door, the broad ones still on the ground
  const g = spaces.gangway;
  const yard = PACK_KINDS.filter((k) => k.deck === 'yard');
  const onRamp = yard.slice(0, 4), onGround = yard.slice(4);
  const surfaceAt = (z: number) => g.y0 + (g.y1 - g.y0) * Math.min(1, Math.max(0, (z - g.footZ) / (g.headZ - g.footZ))) + g.surface;
  const lane = 0.78;                                      // m either side of the middle: the tour's camera walks the middle
  // A male and a female together, not mirror images: one leads by a stride, each keeps its own line and its own turn of the head.
  onRamp.forEach((kind, i) => {
    const d = sizes.get(kind.id); if (!d) return;
    const z0 = g.headZ - 1.6 * C - i * 3.5 * C, lead = i % 2 ? 1 : -1;
    [-1, 1].forEach((sx, j) => {
      const z = z0 + sx * lead * (0.18 + 0.3 * hash(i * 3.7 + j)) * d.l;
      items.push({ id: kind.id, x: sx * (lane + 0.16 * (hash(i * 5.1 + j * 2.3) - 0.4)), y: surfaceAt(z), z, yaw: (hash(i * 2.9 + j * 7.7 + 1) - 0.5) * 0.34, scale: j ? 0.93 : 1.03, tint: (i * 3 + j * 2) % TINT.length, motion: 1, phase: (i * 1.3 + j * 2.6) });
    });
  });
  onGround.forEach((kind, i) => {
    const d = sizes.get(kind.id); if (!d) return;
    const z0 = g.footZ - 2.5 * C - i * 4 * C;
    [-1, 1].forEach((sx, j) => items.push({ id: kind.id, x: sx * (1.05 + 0.4 * hash(i + j * 4.3)), y: g.y0, z: z0 + sx * 0.5 * d.l, yaw: (hash(i * 6.1 + j * 1.9) - 0.5) * 0.5, scale: j ? 0.93 : 1.03, tint: (i * 3 + j * 2) % TINT.length, motion: 1, phase: (i * 1.7 + j * 2.9 + 2) }));
  });
  return { items, legacy, props, penUse };
}

/** Boxes for the beasts and fittings a walker can come up against: those in the yard, on the gangway, and the ones that stand out into the aisle from a stall's
 *  front (low pens, crates and cages on the rails). What is behind the front rail is closed off by the stall itself (ark.ts). The middle of the gangway, a metre
 *  wide, stays free, and no box is lower than 1.1 m: a hare's pen is walked round, not stepped onto. */
export function aisleBoxes(group: THREE.Group, spaces: ArkSpaces): THREE.Box3[] {
  const out: THREE.Box3[] = [], m = new THREE.Matrix4(), g = spaces.gangway, front = Math.abs(spaces.pens[0]!.frontZ);
  for (const mesh of group.children as THREE.InstancedMesh[]) {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      const b = mesh.geometry.boundingBox!.clone().applyMatrix4(m), outside = b.min.z < g.headZ;
      if (!outside && Math.max(b.min.z, -b.max.z) > front - 0.1) continue;
      if (outside && b.max.z > g.footZ) { if (b.min.x > 0) b.min.x = Math.max(b.min.x, 0.5); else b.max.x = Math.min(b.max.x, -0.5); }
      b.max.y = Math.max(b.max.y, b.min.y + 1.1);
      out.push(b);
    }
  }
  return out;
}

export function buildArkAnimals(pack: AnimalPack, spaces: ArkSpaces, opts: { phone?: boolean; drawM?: number } = {}): ArkAnimals {
  const kinds = new Map(PACK_KINDS.map((k) => [k.id, k]));
  const sizes = new Map<string, Dim>();
  for (const [id, geo] of pack) { const k = kinds.get(id); if (k) sizes.set(id, dims(geo, k)); }
  const { items, legacy, props, penUse } = layoutAnimals(sizes, spaces, opts);

  const group = new THREE.Group();
  group.name = 'ark-animals';
  const material = animalMaterial(), fittingMaterial = animalMaterial(true);
  const byKind = new Map<string, Item[]>();
  for (const it of items) { const a = byKind.get(it.id); if (a) a.push(it); else byKind.set(it.id, [it]); }

  const flag = (mesh: THREE.InstancedMesh) => {
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.dynamic = true;                       // never batched, never a lightmap target
    mesh.userData.bakeIgnore = true;                    // never an occluder of a re-bake
    mesh.userData.noWear = true;
  };
  const meshes: { mesh: THREE.InstancedMesh; items: Item[]; k: number; fit: number }[] = [];
  const byDeck: ArkAnimals['stats']['byDeck'] = {};
  for (const [id, list] of byKind) {
    const geo = pack.get(id)!; const d = sizes.get(id)!;
    const mesh = new THREE.InstancedMesh(geo, material, list.length);
    mesh.name = `animals:${id}`;
    flag(mesh);
    mesh.userData.animalKind = id;
    // a few source models are near black under the deck lamps (the hippo reads as a hole); lift them, keep their hue
    const lift = LIFT[id] ?? 1;
    list.forEach((it, i) => mesh.setColorAt(i, TINT[it.tint]!.clone().multiplyScalar(lift)));
    meshes.push({ mesh, items: list, k: d.scale, fit: d.scale });
    group.add(mesh);
    const deck = String(kinds.get(id)!.deck);
    (byDeck[deck] ??= { kinds: [], animals: 0 }).kinds.push(id);
    byDeck[deck]!.animals += list.length;
  }

  // the fittings: one instanced mesh per shape
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3(), scl = new THREE.Vector3();
  let propDraws = 0;
  for (const shape of Object.keys(PROP_GEOMETRY) as Prop['shape'][]) {
    const whole = props.filter((p) => p.shape === shape);
    if (!whole.length) continue;
    // a phone gets them in pieces, by deck and by stretch of the hull, so that the cull below can drop what is out of sight; and without
    // shadows of their own (the baked light seats them): together they were 2.5 million of its triangles
    const pieces: Prop[][] = opts.phone ? [] : [whole];
    if (opts.phone) {
      const by = new Map<string, Prop[]>();
      for (const p of whole) { const key = `${Math.round(p.y)}:${Math.floor(p.x / 24)}`; const a = by.get(key); if (a) a.push(p); else { by.set(key, [p]); pieces.push(by.get(key)!); } }
    }
    const form = PROP_GEOMETRY[shape]();
    for (const list of pieces) {
    const mesh = new THREE.InstancedMesh(form, fittingMaterial, list.length);
    mesh.name = `animals-fitting:${shape}`;
    flag(mesh);
    mesh.userData.animalFitting = shape; if (opts.phone) mesh.castShadow = false;
    list.forEach((p, i) => {
      q.setFromEuler(e.set(0, p.yaw, 0)); pos.set(p.x, p.y, p.z); scl.set(p.sx, 1, p.sz);
      m4.compose(pos, q, scl); mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, TINT[(i * 3 + 1) % TINT.length]!);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    propDraws++;
    }
  }

  const pose = (mesh: THREE.InstancedMesh, list: Item[], k: number, t: number, only?: (it: Item) => boolean) => {
    for (let i = 0; i < list.length; i++) {
      const it = list[i]!;
      if (only && !only(it)) continue;
      const s = k * it.scale;
      if (it.motion === 0) {
        // a breath, and now and then a nod: whole-model motion about the feet
        const w = t * 1.15 + it.phase;
        scl.set(s, s * (1 + 0.011 * Math.sin(w)), s);
        e.set((it.pitch ?? 0) + 0.014 * Math.sin(w * 0.37 + 1.3), it.yaw + 0.02 * Math.sin(w * 0.23), 0);
        pos.set(it.x, it.y, it.z);
      } else {
        // walking in step: the weight rises and falls twice a stride, the body rolls with the legs
        const w = t * 5.2 + it.phase;
        scl.set(s, s, s);
        e.set(0.025 * Math.sin(w), it.yaw, 0.035 * Math.sin(w * 0.5));
        pos.set(it.x, it.y + 0.03 * Math.abs(Math.sin(w * 0.5)) * Math.max(1, s), it.z);
      }
      q.setFromEuler(e);
      m4.compose(pos, q, scl);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  for (const { mesh, items: list, k } of meshes) {
    pose(mesh, list, k, 0);
    mesh.computeBoundingSphere();
    mesh.boundingSphere!.radius += 2;                   // the motion moves it a little
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // Draw calls: a kind (and a fitting) is not drawn when it is too far to read, or on another deck than the eye's (the floors hide it).
  const culls: { mesh: THREE.InstancedMesh; c: THREE.Vector3; r: number }[] = [];
  for (const mesh of group.children as THREE.InstancedMesh[]) {
    const sp = mesh.boundingSphere!;
    culls.push({ mesh, c: sp.center.clone(), r: sp.radius - (mesh.userData.animalKind ? 2 : 0) });
  }
  const R = opts.drawM ?? (opts.phone ? DRAW_M_PHONE : DRAW_M);
  const cull = (eye: THREE.Vector3) => {
    const aboard = Math.abs(eye.x)<150*spaces.cubit && Math.abs(eye.z)<24.4*spaces.cubit && eye.y<30*spaces.cubit;
    for (const { mesh, c, r } of culls) {
      const far = Math.hypot(c.x - eye.x, c.z - eye.z) - r > R;
      const above = c.y - r > eye.y + 2.2, below = c.y + r < eye.y - 3.5;
      mesh.visible = !aboard || !(far || above || below);
    }
  };

  let t = 0;
  const near2 = ANIMATE_M * ANIMATE_M;
  const update = (dt: number, eye?: THREE.Vector3) => {
    t += dt;
    if (eye) cull(eye);
    if (!eye || dt === 0) return;                       // a held frame (capture, shotAt) holds the pose
    for (const { mesh, items: list, k } of meshes) {
      pose(mesh, list, k, t, (it) => {
        const dx = it.x - eye.x, dz = it.z - eye.z, dy = it.y - eye.y;
        return dx * dx + dz * dz + dy * dy < near2;     // beyond 25 m: left as it last stood
      });
    }
  };

  return {
    group, legacy, update, items, props, penUse,
    stats: { kinds: byKind.size, animals: items.length, draws: meshes.length + propDraws, props: props.length, byDeck },
  };
}
