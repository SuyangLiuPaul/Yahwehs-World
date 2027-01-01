import * as THREE from 'three';
import type { WalkId } from './looks.ts';
import { finishLaver } from '../library/materials.ts';
import { PHONE } from '../quality.ts';
import { PLATE_GLSL } from './room-gold.ts';
import { metalLampChunk } from './lamp-term.ts';
import { METAL, metalNote, sanctuaryInteriorEnv } from './interior-env.ts';
import { FURNITURE_UPFLOOR } from './ark-term.ts';
import { CARVE_CUT } from '../textures.ts';

// Irradiance (scene-linear), not emissive output or an extra source. For cedar
// albedo ~0.10, 0.9 / pi gives ~0.029 diffuse before exposure. The previous 0.06
// gave ~0.002: below the capture's 20/255 black threshold even after adaptation.
export const INDIRECT_FLOORS: Record<WalkId, number> = {
  tabernacle: .6, temple: .3, ark: .42, palace: 0.38, nehemiah: .8, herod: .8, jericho: .8, sinai: .8, ezekiel: .8, crossing: .1, babylon: .8, capernaum: .4, voyage: .1, 'new-jerusalem': .8,
};
/** The floor under surfaces outside the rooms: the ark's hull is dark timber seen in shade. */
export const EXTERIOR_FLOORS: Record<WalkId, number> = { tabernacle: .35, temple: .35, ark: .95, palace: .35, nehemiah: .35, herod: .35, jericho: .35, sinai: .35, ezekiel: .35, crossing: .04, babylon: .35, capernaum: .23, voyage: .08, 'new-jerusalem': .35 };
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
      if ('WALK_LEAF' in mat.defines) {
        // Undo the separate green tint applied by the board builder.
        mat.color.setRGB(...METAL.gold);
      } else if (mat.metalness >= .8 && !('WALK_SOCKET' in mat.defines) && mat.name !== 'InteriorGold') {
        mat.defines.WALK_RADIANCE_FLOOR = '.12';
        if (walk === 'tabernacle') finishLaver(mat);
      }
      mat.needsUpdate = true;
    }
  });
}

// One conductor. The former sRGB swatches are exposure references only.
// Use their relative brightness to keep the floor below the wall when both
// have the same F0. No finish colour is applied to the metal.
export type GoldFinish = 'leaf' | 'floor' | 'carved' | 'furniture' | 'ark' | 'statue';
export const FINISH: Record<GoldFinish, { color: number; rough: number; env: number; ham: number; sheetTilt: number; sheetRough: number; scatter?: number; hamC?: number; hamF?: number; hamM?: number; hamS?: number }> = {
  leaf:      { color: 0xbc8a2e, rough: .39, env: 1, ham: 1.4, sheetTilt: 1, sheetRough: .20, hamC: .05, hamF: .11, hamM: .08 },   // wall overlay: leaf over cedar (roughness .29 to .49 once WALK_LEAF varies it)
  floor:     { color: 0x90664c, rough: .47, env: 1.48, ham: 1, sheetTilt: 0, sheetRough: .12, hamC: .04, hamS: .02 },   // cypress boards overlaid with gold: darker and softer (.40 to .55). A2c F14: was 0x89653a at env 1.8, which mirrored the yellow wall band and read olive (39 degrees); redder, less of the wall
  carved:    { color: 0xad7f2a, rough: .38, env: 1.12, ham: 1.4, sheetTilt: 1, sheetRough: .20, hamC: .05, hamF: .11, hamM: .08 },   // carved relief: relief catches the light, recesses sink
  furniture: { color: 0xd09a33, rough: .26, env: .95, ham: 1, sheetTilt: 0, sheetRough: .12, scatter: 1.25 },   // lampstands, tables, altars: flats .26, burnished edges .16 (WALK_LEAF wear)
  ark:       { color: 0xcfa03a, rough: .25, env: 1.15, ham: .233, sheetTilt: 0, sheetRough: .12 },
  statue:    { color: 0xb58630, rough: .36, env: 1.00, ham: .233, sheetTilt: 0, sheetRough: .10 },   // free-standing gold in the oracle
};
/** the chest's hammer scale whatever finish a part borrows (the body and recess take 'carved' for their tone) */
const ARK_HAM = FINISH.ark.ham;
/** How much of the room's reflection a carved flank loses, at its steepest (chunks.ts WALK_CARVE_SHADE). Darkening only. */
export const CARVE_SHADE = 0.35;

const floorShare = new THREE.Color(FINISH.floor.color).r / new THREE.Color(FINISH.carved.color).r;

// A material hook survives the lightmap surface clone. Leave the shared
// shader chunks and all other walks alone. The common lamp loop still owns
// the keep-out, camera and cloth tests. Inner objects never get this hook.
const litMetal: THREE.Material['onBeforeCompile'] = shader => {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' +
      (PHONE ? '#define WALK_SMALL_METAL\n' : '') + PLATE_GLSL)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      if (walkEnv.evenRoom <= 0.0) material.specularF90 = ${METAL.litF90};
    `)
    .replace('#include <lights_fragment_begin>', metalLampChunk())
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
        #if defined(WALK_CARVED) && defined(USE_NORMALMAP_TANGENTSPACE)
          // The incised edge occludes its own reflection, including in
          // the oracle where there is no directional light to show it.
          radiance *= 1.0 - ${METAL.carvingOcclusion} * cut;
        #endif
        if (walkEnv.probeOn > .5 && walkEnv.evenRoom <= 0.0) {
          // Earth and timber return less green than the gold walls.
          float low = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix).y;
          radiance *= mix(vec3(.86, .64, .57), vec3(1.0), smoothstep(-.48, .12, low));
        }
      #endif
    `)
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      #ifdef USE_AOMAP
        if (walkEnv.evenRoom <= 0.0) {
          float occlusion = mix(1.0, ambientOcclusion, ${METAL.wallAO});
          reflectedLight.indirectSpecular *= occlusion;
          reflectedLight.directSpecular *= occlusion;
        }
      #endif
    `);
};

// A different hook also gives the atlas clone a distinct program cache key.
const carvedMetal: THREE.Material['onBeforeCompile'] = (shader, renderer) => {
  litMetal(shader, renderer);
  shader.fragmentShader = '#define WALK_CARVED\n' + shader.fragmentShader;
};

export function sanctuaryGold(name: string, normalMap: THREE.Texture | null = null, normalScale = .28, side: THREE.Side = THREE.FrontSide, finish: GoldFinish = 'leaf', shadeMap: THREE.Texture | null = null) {
  const f = FINISH[finish];
  const mat = new THREE.MeshStandardMaterial({ name, color: new THREE.Color(...METAL.gold), metalness: 1.0, roughness: f.rough,
    envMap: sanctuaryInteriorEnv(1, { color: METAL.room }), envMapIntensity: f.env, normalMap, normalScale: new THREE.Vector2(normalScale, normalScale), map: shadeMap, side });
  // The authored horizon supplies radiance. WALK_ROOM_GOLD projects it onto the active room box.
  mat.defines = { ...(mat.defines ?? {}), WALK_LEAF: '', WALK_AUTHORED_ENV: '', WALK_HAM: f.ham.toFixed(3), WALK_SHEET_ROUGH: f.sheetRough.toFixed(3) };
  const ranges = {leaf:[.30,.52], carved:[.30,.52], furniture:[.16,.34], statue:[.28,.44], floor:[.40,.55], ark:[.16,.34]} as const;
  const [min,max] = ranges[finish];
  mat.defines.WALK_FINISH_MIN = min.toFixed(2);
  mat.defines.WALK_FINISH_MAX = max.toFixed(2);
  if (finish === 'leaf' || finish === 'carved') mat.defines.WALK_WALL_WEAR = '';
  // the relief of 1 Kgs 6:29 reads by its own flanks, not by light (chunks.ts WALK_CARVE_SHADE)
  if (finish === 'carved') mat.defines.WALK_CARVE_SHADE = CARVE_SHADE.toFixed(3);
  if (f.sheetTilt > 0) mat.defines.WALK_SHEET_TILT = f.sheetTilt.toFixed(3);
  for (const [k, v] of [['WALK_HAM_C', f.hamC], ['WALK_HAM_F', f.hamF], ['WALK_HAM_M', f.hamM], ['WALK_HAM_S', f.hamS]] as const) if (v !== undefined) mat.defines[k] = v.toFixed(3);
  if (finish === 'statue' || finish === 'ark') mat.defines.WALK_OBJ_CEIL = '1.10';
  if (finish === 'floor') {
    mat.defines.WALK_GROUND = '';
    mat.defines.WALK_SPEC_SCALE = floorShare.toFixed(3);
  }
  if (finish !== 'statue' && finish !== 'ark') mat.defines.WALK_ROOM_GOLD = '0.0';   // reflects the room it stands in (room-gold.ts); the figures' own gold is left as it was
  if (f.scatter !== undefined) mat.defines.WALK_SCATTER = f.scatter.toFixed(3);
  // round 6 A2c (F12): the furniture finish keeps a floor on its up-facing faces in the lamp rooms (chunks.ts WALK_UPFLOOR)
  if (finish === 'furniture') mat.defines.WALK_UPFLOOR = FURNITURE_UPFLOOR.toFixed(3);
  if (finish !== 'ark' && finish !== 'statue') {
    mat.defines.WALK_SCATTER_OWN = '';
    if (finish !== 'floor') mat.onBeforeCompile = finish === 'carved' ? carvedMetal : litMetal;
  }
  // The carving's shade takes a share of the sheet's face away wherever the ground lies between the figures (textures.ts CARVE_CUT);
  // the room's level is set back up by the same share, so what changes is the relief and not the room's brightness.
  if (shadeMap) mat.envMapIntensity /= 1 - 0.75 * CARVE_CUT;
  mat.userData.authoredEnv = true;
  return mat;
}

/** Sanctuary silver (round 6 step 14; Ex 26:19, 26:32: the boards' ninety-six sockets and the veil pillars' four). A conductor like the gold, and like
 *  it lit by an authored environment and nothing else: the room probe gave it one flat grey (dark concrete in the Most Holy Place, pale in the
 *  Holy Place). Level: its top faces read at the gold wall's own level in the inner room and its sides a shade under (the rule there: nothing
 *  brighter than the wall), which is under the spec's #B9BDC2; in the lamp room the lamps add to it. No emissive, no map, no light. */
export const SILVER = { environment: [1,.94,.77], f0: [.97,.96,.91], rough: .465, env: .22 } as const;
export function sanctuarySilver(name = 'Interior socket silver', cubit = .445) {
  metalNote('tabernacle');
  const mat = new THREE.MeshStandardMaterial({ name, color: new THREE.Color(...SILVER.f0), metalness: 1.0, roughness: SILVER.rough,
    envMap: sanctuaryInteriorEnv(1, {color: SILVER.environment}), envMapIntensity: SILVER.env });
  mat.defines = { ...(mat.defines ?? {}), WALK_AUTHORED_ENV: '', WALK_SOCKET: cubit.toFixed(5), WALK_OBJ_CEIL:'1.10', WALK_HAM: '.700', WALK_HAM_C: '.05', WALK_HAM_F: '.11', WALK_HAM_M: '.08' };
  mat.userData.authoredEnv = true;
  mat.defines.WALK_ROOM_GOLD = '0.0';
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Each block supplies its centre in metres. The separate return
        // lips and pillar bases have zero origin and need no extra joints.
        if (vSocketOrigin.x < 0.0) {
          float side = abs(rearSocket ? socketPoint.z : socketPoint.x);
          float corner = smoothstep(.31, .37, side / WALK_SOCKET);
          float heel = 1.0 - smoothstep(.015, .12, vWalkWorld.y / WALK_SOCKET);
          float stain = corner * (.32 + .68 * heel) * walkEnv.detailWear;
          diffuseColor.rgb *= 1.0 - ${METAL.silverEdge} * stain;
          float polished = mix(.25, .42, socketSeed) + .14 * stain + .18 * tarnish;
          roughnessFactor = mix(roughnessFactor, polished, walkEnv.detailWear);
        }
      `)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #ifdef USE_ENVMAP
          float groundRay = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix).y;
          radiance *= mix(vec3(1.0, .94, .82) * ${METAL.silverFloor}, vec3(1.0), smoothstep(-.52, .08, groundRay));
        #endif
      `);
  };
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
  for (const m of [crown, recess, pole]) {
    m.onBeforeCompile = THREE.Material.prototype.onBeforeCompile;
    const d = m.defines!;
    d.WALK_OBJ_CEIL = '1.10';
    d.WALK_HAM = ARK_HAM.toFixed(3);
    d.WALK_SHEET_ROUGH = FINISH.ark.sheetRough.toFixed(3);
    for (const k of ['WALK_SHEET_TILT', 'WALK_WALL_WEAR', 'WALK_HAM_C', 'WALK_HAM_F', 'WALK_HAM_M', 'WALK_HAM_S', 'WALK_UPFLOOR', 'WALK_SCATTER_OWN']) delete d[k];
  }
  // the chest stands low, and its sides look down at the bare ground: gold all the same (Ex 25:11), so its panels keep this share of the wall's level
  recess.defines!.WALK_ROOM_GOLD = '0.74'; pole.defines!.WALK_ROOM_GOLD = '0.5';
  recess.defines!.WALK_CAVITY = '';
  // No sheet grid on the gold overlay (Ex 25:11) or the cover and its cherubim (25:17-19). The 'body' plate inherits the crown's finish.
  recess.defines!.WALK_ONE_PIECE = '';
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
