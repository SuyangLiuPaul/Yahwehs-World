import * as THREE from 'three';
import type { WalkId } from './looks.ts';
import { sanctuaryInteriorEnv } from './interior-env.ts';
import { FURNITURE_UPFLOOR } from './ark-term.ts';

// Irradiance (scene-linear), not emissive output or an extra source. For cedar
// albedo ~0.10, 0.9 / pi gives ~0.029 diffuse before exposure. The previous 0.06
// gave ~0.002: below the capture's 20/255 black threshold even after adaptation.
export const INDIRECT_FLOORS: Record<WalkId, number> = {
  tabernacle: .6, temple: .3, ark: .42, palace: 0.38, nehemiah: .8,
};
/** The floor under surfaces outside the rooms: the ark's hull is dark timber seen in shade. */
export const EXTERIOR_FLOORS: Record<WalkId, number> = { tabernacle: .35, temple: .35, ark: .95, palace: .35, nehemiah: .35 };
export function roomDust(walk: WalkId, zone: string): number | undefined {
  if (walk === 'temple' && zone === 'hekhal') return .005;   // .018 laid a yellow veil over the whole hall (2026-12-22)
  if (walk === 'tabernacle' && zone === 'holy') return .038;
  if ((walk === 'temple' && zone === 'oracle') || (walk === 'tabernacle' && zone === 'most-holy')) return 0;
  return undefined;
}
export function sanctuaryBloom(zone: string) {
  return zone === 'most-holy' || zone === 'oracle' ? 0 : .06;
}
export const EVEN_SANCTUARY_IRRADIANCE = .5;
/** Baked ambient occlusion strength per atlas set: owner 11-27 「感觉很暗呢」, the old 0.7 / 1.0 crushed every corner and crevice. */
export const AO_INTENSITY = { int: 0.6, ext: 0.7 } as const;
export function prepareIllumination(roots: readonly THREE.Object3D[], walk: WalkId) {
  const seen = new Set<THREE.MeshStandardMaterial>();
  for (const root of roots) root.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!(mat instanceof THREE.MeshStandardMaterial) || seen.has(mat)) continue;
      seen.add(mat);
      const inside = mat.name.startsWith('Interior');
      mat.defines = { ...mat.defines, WALK_INDIRECT_FLOOR: (inside ? INDIRECT_FLOORS[walk] : EXTERIOR_FLOORS[walk]).toFixed(3) };
      if (inside) mat.defines.WALK_INTERIOR_FILL = INDIRECT_FLOORS[walk].toFixed(3);
      if (mat.name.includes('veil')) mat.defines.WALK_CLOTH = '';
      // Bronze still reflects its surroundings, with a low broad reflection
      // floor when its baked visibility is zero. Never a bright spot or halo.
      if (mat.metalness >= .8) mat.defines.WALK_RADIANCE_FLOOR = '.12';
      mat.needsUpdate = true;
    }
  });
}

/** Sanctuary gold: one conductor family, five finishes (REVIEW3 new 4: one identical khaki everywhere). F0 sits toward real
 * gold (1.0, .77, .34) with a little taken out of blue and green so a dark room does not wash it to khaki; metalness 1.0 (round 6: gold is a conductor)
 * takes all its light from the authored environment and the lamps. Carving may supply normals, never albedo; WALK_LEAF adds
 * sheet tone, seams and hammering as code (chunks.ts) without ever making a band or a pool. */
export type GoldFinish = 'leaf' | 'floor' | 'carved' | 'furniture' | 'ark' | 'statue';
// Saturated gold albedo, sRGB hexes (round 5): around #B8892E to #D4A84A, deeper for the floor. Metal F0 is this colour; the
// authored interior environment (interior-env.ts) is what it reflects.
// ham: the hammer tilt's scale (chunks.ts WALK_HAM; 1 = tilt amplitudes 0.15 / 0.05, 0.233 = phase A's 0.035 / 0.012); sheetTilt: each sheet's own tilt, as a
// share of 1.2 degrees; sheetRough: the per-sheet roughness offset's full width (round 6 A2b, F1: per finish, so a wall can be beaten hard
// while a robe or the chest stays smooth).
// hamC / hamF / hamM / hamS (round 6 A2c, F13): the tilt of the 9 cm, 2 cm and 4 cm octaves and of the 32 cm swell before `ham` scales them (chunks.ts
// WALK_HAM_C / _F / _M / _S; unset = HAM_DEFAULT, A2b's 0.15 / 0.05 / 0 / 0.06). Wall leaf: the 2 cm octave carries the surface (hand-beaten leaf
// dimples at 1 to 3 cm), the 9 cm one is a trace (at 0.15 it read as water-stained plaster), and the 4 cm one stands in where the 2 cm one has
// faded with distance. The floor's slabs are polished: its 9 cm octave and swell come down (the same clouds read as suede there).
export const FINISH: Record<GoldFinish, { color: number; rough: number; env: number; ham: number; sheetTilt: number; sheetRough: number; scatter?: number; hamC?: number; hamF?: number; hamM?: number; hamS?: number }> = {
  leaf:      { color: 0xbc8a2e, rough: .39, env: 1, ham: 1.4, sheetTilt: 1, sheetRough: .20, hamC: .05, hamF: .11, hamM: .08 },   // wall overlay: leaf over cedar (roughness .29 to .49 once WALK_LEAF varies it)
  floor:     { color: 0x90664c, rough: .47, env: 1.48, ham: 1, sheetTilt: 0, sheetRough: .12, hamC: .04, hamS: .02 },   // cypress boards overlaid with gold: darker and softer (.40 to .55). A2c F14: was 0x89653a at env 1.8, which mirrored the yellow wall band and read olive (39 degrees); redder, less of the wall
  carved:    { color: 0xad7f2a, rough: .38, env: 1.12, ham: 1.4, sheetTilt: 1, sheetRough: .20, hamC: .05, hamF: .11, hamM: .08 },   // carved relief: relief catches the light, recesses sink
  furniture: { color: 0xd09a33, rough: .26, env: .95, ham: 1, sheetTilt: 0, sheetRough: .12, scatter: 3 },   // lampstands, tables, altars: flats .26, burnished edges .16 (WALK_LEAF wear)
  ark:       { color: 0xcfa03a, rough: .25, env: 1.15, ham: .233, sheetTilt: 0, sheetRough: .12 },
  statue:    { color: 0xb58630, rough: .52, env: 1.00, ham: .233, sheetTilt: 0, sheetRough: .10 },   // free-standing gold in the oracle
};
/** the chest's hammer scale whatever finish a part borrows (the body and recess take 'carved' for their tone) */
const ARK_HAM = FINISH.ark.ham;
export function sanctuaryGold(name: string, normalMap: THREE.Texture | null = null, normalScale = .28, side: THREE.Side = THREE.FrontSide, finish: GoldFinish = 'leaf') {
  const f = FINISH[finish];
  const mat = new THREE.MeshStandardMaterial({ name, color: new THREE.Color(f.color), metalness: 1.0, roughness: f.rough,
    envMap: sanctuaryInteriorEnv(), envMapIntensity: f.env, normalMap, normalScale: new THREE.Vector2(normalScale, normalScale), side });
  // WALK_LEAF: sheet tone, seams, hammering as code; WALK_AUTHORED_ENV: reflect the authored interior (no probe, no room box projection)
  mat.defines = { ...(mat.defines ?? {}), WALK_LEAF: '', WALK_AUTHORED_ENV: '', WALK_HAM: f.ham.toFixed(3), WALK_SHEET_ROUGH: f.sheetRough.toFixed(3) };
  const ranges = {leaf:[.30,.52], carved:[.30,.52], furniture:[.16,.34], statue:[.45,.58], floor:[.40,.55], ark:[.16,.34]} as const;
  const [min,max] = ranges[finish];
  mat.defines.WALK_FINISH_MIN = min.toFixed(2);
  mat.defines.WALK_FINISH_MAX = max.toFixed(2);
  if (finish === 'leaf' || finish === 'carved') mat.defines.WALK_WALL_WEAR = '';
  if (f.sheetTilt > 0) mat.defines.WALK_SHEET_TILT = f.sheetTilt.toFixed(3);
  for (const [k, v] of [['WALK_HAM_C', f.hamC], ['WALK_HAM_F', f.hamF], ['WALK_HAM_M', f.hamM], ['WALK_HAM_S', f.hamS]] as const) if (v !== undefined) mat.defines[k] = v.toFixed(3);
  if (finish === 'statue' || finish === 'ark') mat.defines.WALK_OBJ_CEIL = '1.10';
  if (finish === 'floor') mat.defines.WALK_GROUND = '';
  if (finish !== 'statue' && finish !== 'ark') mat.defines.WALK_ROOM_GOLD = '0.0';   // reflects the room it stands in (room-gold.ts); the figures' own gold is left as it was
  if (f.scatter !== undefined) mat.defines.WALK_SCATTER = f.scatter.toFixed(3);
  // round 6 A2c (F12): the furniture finish keeps a floor on its up-facing faces in the lamp rooms (chunks.ts WALK_UPFLOOR)
  if (finish === 'furniture') mat.defines.WALK_UPFLOOR = FURNITURE_UPFLOOR.toFixed(3);
  if (['leaf','carved','floor','furniture'].includes(finish)) mat.defines.WALK_SCATTER_OWN = '';   // and its lamp scatter is its own gold, not a grey (chunks.ts)
  mat.userData.authoredEnv = true;
  return mat;
}

/** Sanctuary silver (round 6 step 14; Ex 26:19, 26:32: the boards' ninety-six sockets and the veil pillars' four). A conductor like the gold, and like
 *  it lit by an authored environment and nothing else: the room probe gave it one flat grey (dark concrete in the Most Holy Place, pale in the
 *  Holy Place). Level: its top faces read at the gold wall's own level in the inner room and its sides a shade under (the rule there: nothing
 *  brighter than the wall), which is under the spec's #B9BDC2; in the lamp room the lamps add to it. No emissive, no map, no light. */
export const SILVER = { environment: [1,.94,.77], f0: [.97,.96,.91], rough: .465, env: .22 } as const;
export function sanctuarySilver(name = 'Interior socket silver', cubit = .445) {
  const mat = new THREE.MeshStandardMaterial({ name, color: new THREE.Color(...SILVER.f0), metalness: 1.0, roughness: SILVER.rough,
    envMap: sanctuaryInteriorEnv(1, {color: SILVER.environment}), envMapIntensity: SILVER.env });
  mat.defines = { ...(mat.defines ?? {}), WALK_AUTHORED_ENV: '', WALK_SOCKET: cubit.toFixed(5), WALK_OBJ_CEIL:'1.10', WALK_HAM: '.700', WALK_HAM_C: '.05', WALK_HAM_F: '.11', WALK_HAM_M: '.08' };
  mat.userData.authoredEnv = true;
  return mat;
}

/** Round 6 A2 (N2): mark a material as the even sanctuary's wall or ceiling leaf: the shader takes
 *  the baked AO to 1 on it inside the even room box, and on nothing else (the ark, mercy seat, cherubim, floor and cloth keep their form). */
export function evenPlane<T extends THREE.Material>(mat: T): T {
  const m = mat as unknown as { defines?: Record<string, unknown> };
  m.defines = { ...(m.defines ?? {}), WALK_EVEN_PLANE: '' };
  return mat;
}

/** The ark's finishes by part (structures/ark-chest.ts tags each mesh): burnished crown, rails and rings; the panels and
 * body a shade deeper and softer, so the recessed panels read as recessed; the poles between. All named Interior so the
 * room's probe reaches them. */
export function applyArkGold(root: THREE.Object3D, name = 'Interior Ark gold') {
  const crown = sanctuaryGold(name, null, .28, THREE.FrontSide, 'ark');
  const recess = sanctuaryGold(`${name} recess`, null, .28, THREE.FrontSide, 'carved');   // round 6: the chest is one gold (Ex 25:11); the panels part by relief shadow, not by the dark 'floor' finish
  const pole = sanctuaryGold(`${name} pole`, null, .28, THREE.FrontSide, 'furniture');
  // round 6 A2 (N2): with the walls and the objects no longer flattened together, the crown, rails and poles read 24 luma above the wall
  // (the evenness gate's object line allows 12): the ark is seen at the wall's own level, never above it
  crown.envMapIntensity = 0.62; pole.envMapIntensity = 0.65; recess.envMapIntensity = 0.74;   // x0.78 once the plateau sloped (R1)
  // round 6 A2b: the chest is small and smooth: phase A's hammer scale on every part, no per-sheet tilt (a 52 cm cell would kink a 67 cm face),
  // and the recess carries the cavity term (F5: panels part by relief; chunks.ts WALK_CAVITY, ark-term.ts)
  for (const m of [crown, recess, pole]) { m.defines!.WALK_OBJ_CEIL = '1.10'; m.defines!.WALK_HAM = ARK_HAM.toFixed(3); delete m.defines!.WALK_SHEET_TILT; for (const k of ['WALK_WALL_WEAR', 'WALK_HAM_C', 'WALK_HAM_F', 'WALK_HAM_M', 'WALK_HAM_S', 'WALK_UPFLOOR', 'WALK_SCATTER_OWN']) delete m.defines![k]; m.defines!.WALK_SHEET_ROUGH = FINISH.ark.sheetRough.toFixed(3); }
  // the chest stands low, and its sides look down at the bare ground: gold all the same (Ex 25:11), so its panels keep this share of the wall's level
  recess.defines!.WALK_ROOM_GOLD = '0.74'; pole.defines!.WALK_ROOM_GOLD = '0.5';
  recess.defines!.WALK_CAVITY = '';
  // round 6 A2c (F15): the cover is one piece of pure gold with its cherubim (Ex 25:17-19) and may show no seam. In structures/ark-chest.ts the
  // lid's plate is the one 'body' part; its bead, the cherubim and the mouldings are 'crown'. The overlaid chest ('recess') keeps its sheets.
  crown.defines!.WALK_ONE_PIECE = '';
  const plate = crown.clone();
  plate.defines = {...crown.defines, WALK_LID_FLOOR: '.70', WALK_ROOM_GOLD: '0.0'};
  plate.name = name + ' plate';
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const tag = o.userData.arkPart as string | undefined;
    o.material = tag === 'recess' ? recess : tag === 'pole' ? pole : tag === 'body' ? plate : crown;
    o.userData.dynamic = true;   // the baked atlas holds almost no light on the lid's top: drawn lit
  });
}
