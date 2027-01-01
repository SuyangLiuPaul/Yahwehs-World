// Shader-chunk overrides shared by every walk on the stage (walks spec §2.1–§2.4, §2.7; owner's addendum #2 and #4).
//
// These replace three's own chunks once, at import, so every built-in material — ours, the CC0 models', the figures' —
// takes them without a per-material onBeforeCompile (which three lets a material have only one of, and the walks already
// use for other things). What they do:
//
//  · cascaded shadows: the sun is one lit DirectionalLight (cascade 0) plus shadow-only cascades of intensity 0. Each
//    fragment takes the shadow of the first cascade whose box contains it, so it needs no split uniforms; the last
//    cascade fades out over its outer 7.5 % so nothing pops at its edge.
//  · height fog: Beer attenuation with density halving every `halfHeight` metres above the site, a low dust/mist layer,
//    and a colour that leans from the cool horizon to the warm sun side by (view·sun)^4.
//  · lightmaps (the Cycles bake): the IBL diffuse term is dropped where a lightmap exists (the bake already holds sky
//    light and bounce), and the IBL specular is scaled by how much of the sky the bake says this point sees, so gold in
//    a closed room does not reflect the open sky.
//  · AO into the direct term at 0.35 (spec §2.3: seats objects; never more).
//  · wear (materials with `defines.USE_WEAR`): grime at the ground line on walls, dust on up-facing faces, ±4 % value
//    variation so no two boards or blocks match, wetness for the storm.
//
// The parameters travel in one shared uniform struct, `walkEnv`, put into every built-in shader's uniform table by
// reference (three copies a plain-object uniform value by reference when it clones a material's uniforms), so writing
// WALK_ENV.* updates every material at once.
import * as THREE from 'three';
import { DISTANCE } from './looks.ts';
import { CONTACT } from '../quality.ts';
import { LAMP_MAX, CONTACT_MAX, CONTACT_DARKEN, CONTACT_REACH, SCATTER_D0, SCATTER_WRAP, SCATTER_LOBE, ENV_SHADE, LAMP_KNEE, LAMP_NEAREST, UNDER_LAMP } from './lamp-term.ts';
import { ENV_COLOR, METAL } from './interior-env.ts';
import { ROOM_GOLD_GLSL, ROOM_GOLD_DEFAULT } from './room-gold.ts';
import { ARK_CONTACT, ARK_CONTACT_REACH, ARK_CAVITY, OBJECT_FLOOR_FORM, OBJECT_FLOOR_UP } from './ark-term.ts';

/** the hammer octaves' tilt amplitudes where a finish names none (chunks' own defaults: A2b's values; illumination.ts FINISH sets them per finish) */
export const HAM_DEFAULT = { coarse: 0.15, fine: 0.05, mid: 0, swell: 0.06 } as const;
/** a sheet of wall leaf sits off its neighbour by a tilt of up to 0.6 degrees in all (1.2 until 2026-12-22: with the room in the reflection it drew a grid of squares): the slope of its plane per axis, x and z at half of y */
export const SHEET_TILT = 0.0086;

export const WALK_ENV = {
  enabled: 0,
  sunDir: new THREE.Vector3(0, 1, 0),
  warm: new THREE.Color(1, 1, 1),
  halfHeight: 60,
  baseY: 0,
  flameOffsets: Array.from({length:7},()=>new THREE.Vector3()),
  poolRadiusSq: SCATTER_D0**2, hasWicks: 0, incense: new THREE.Vector3(), roomHaze: 0,
  detailNormals: 1, detailWear: 1, hazeScale: 1,
  dust: 0,
  dustTop: 8,
  wet: 0,
  time: 0,
  /** QA output (tech roadmap §1.5, §8): 1 = the sun's visibility as the shader sees it (cascade shadow × N·L ≥ 0) */
  debug: 0,
  /** baked-light gain of the current zone (Zone.bake): the 1.0 bake under-lights rooms behind small openings */
  lmGain: 1,
  evenRoom: 0,
  /** the constant, neutral specular radiance of an even sanctuary (oracle / Most Holy Place): no probe horizon, no floor mirrored on the walls */
  evenSpec: 0.17,
  /** 1 in a tent's rooms: no direct sun (the cloth and boards are closed; those rooms are lit by their lamps alone) */
  sunOff: 0,
  /** a per-look tint on the baked light (Look.bakeTint): Nehemiah's shaded limestone leaned green under the v2 sky fill */
  lmTint: new THREE.Color(1, 1, 1),
  /** how far the interior atlas set's baked light goes toward its luminance (Look.bakeDesatInt) */
  lmDesatInt: 0,
  /** 1 while the walk's lightmap is cube-root encoded with the sun's visibility in alpha (bake v2) */
  lmCube: 0,
  /** 1 while that atlas is a v2 bake: its alpha is the sun's visibility (used beyond the last cascade) */
  lmVis: 0,
  /** a room probe is the environment (render/probes.ts): reflections are box-projected to the room, sky visibility is 1 */
  probeOn: 0,
  /** how far a room probe's reflected light is taken to neutral (0–1) */
  probeDesat: 0.85,
  probeMin: new THREE.Vector3(-1, -1, -1),
  probeMax: new THREE.Vector3(1, 1, 1),
  probePos: new THREE.Vector3(0, 0, 0),
  /** the Holy Place lamp term (lamp-term.ts): lampN sources, 0 = off (every other walk) */
  lampN: 0,
  lampColor: new THREE.Color(1, 0.8, 0.4),
  lampMin: new THREE.Vector3(1e9, 1e9, 1e9), lampMax: new THREE.Vector3(-1e9, -1e9, -1e9),
  keepMin: new THREE.Vector3(-1e9, -1e9, -1e9), keepMax: new THREE.Vector3(1e9, 1e9, 1e9),
  lamps: Array.from({ length: LAMP_MAX }, () => new THREE.Vector4(0, 0, 0, 0)),
  /** contact footprints (lamp-term.ts): centre x, z, half extents x, z */
  contactN: 0, contactY: 0, figureReach: 0,
  contacts: Array.from({ length: CONTACT_MAX }, () => new THREE.Vector4(0, 0, 0, 0)),
  /** the chest in the inner room (ark-term.ts): footprint centre x, z, half extents x, z (z <= 0: no chest); panel y, half height, inset, band */
  arkFoot: new THREE.Vector4(0, 0, 0, 0), arkPanel: new THREE.Vector4(0, 0, 0, 0),
  /** what the active room's surfaces give back to its gold, as shares of the wall's level: floor, ceiling, west end, east end; the boards' pitch (room-gold.ts) */
  goldRoom: new THREE.Vector4(ROOM_GOLD_DEFAULT.floor, ROOM_GOLD_DEFAULT.ceiling, ROOM_GOLD_DEFAULT.west, ROOM_GOLD_DEFAULT.east), goldJoint: ROOM_GOLD_DEFAULT.joint,
};

/** GLSL of the Holy Place lamp term (lamp-term.ts states the church rule it keeps). */
export const LAMP_GLSL = /* glsl */`
// Round 6 A2 (R2): the contact factor the floor's light is multiplied by (lights_fragment_maps); 1 everywhere the lamp term is 0.
float walkContact = 1.0;
// Round 6 A2b (F3): the share of its environment a fragment keeps (lights_fragment_maps): under 1 only on a side turned away from the
// nearest lamp, inside the lamp zone; exactly 1 wherever the lamp term is 0 (the inner rooms, the veils, every other walk).
float walkShade = 1.0;
// a finish's own gain on the scatter (illumination.ts FINISH.scatter), eased in away from the lamp
#ifndef WALK_SCATTER
	#define WALK_SCATTER 1.0
#endif
#if defined( RE_Direct ) && defined( STANDARD )   // three's own Lambert materials (the lights of the Measures card's room) have no metalness or roughness to read
// Round 6 P1-4: Holy Place lamps. Exactly zero in a camera-in-the-even-room frame, outside the zone box, inside the keep-out box
// (the Most Holy Place / oracle and the cubit before the veil), and on the veil's cloth. No THREE.Light, no glow.
// Round 6 A2 (R2) adds two terms under the SAME weight lampW (so they are exactly zero wherever it is): a rough scatter for metals (a
// gold surface has no diffuse; its lit side is the lamp's light scattered by the beaten surface, anchored on the lamp, not on a mirror
// point) and a contact darkening at the foot of the furniture.
// Round 6 A2b, all under the same lampW: the scatter's wrap is narrowed so a leg has a lit and a shade side (F3); a third of it is a
// broad lobe about the half vector, so a wall answers its hammering, each sheet's tilt and the angle it is seen at (F1: flat scatter read
// as paint); the sum over many lampstands is compressed (F2: ten stands washed the temple's furniture to cream); and the environment's
// share is taken down on the side away from the nearest lamp (walkShade).
if ( walkEnv.lampN > 0.5 && walkEnv.evenRoom <= 0.0 ) {
	vec3 lampFlatN = normalize( cross( dFdx( vWalkWorld ), dFdy( vWalkWorld ) ) );
	vec3 lampIn = step( walkEnv.lampMin, vWalkWorld ) * step( vWalkWorld, walkEnv.lampMax );
	vec3 lampKeep = step( walkEnv.keepMin, vWalkWorld ) * step( vWalkWorld, walkEnv.keepMax );
	float lampW = lampIn.x * lampIn.y * lampIn.z * ( 1.0 - lampKeep.x * lampKeep.y * lampKeep.z ) * smoothstep( 0.0, 1.0, vWalkWorld.x - walkEnv.keepMax.x );
	#ifdef WALK_CLOTH
	lampW = 0.0;
	#endif
	if ( lampW > 0.0 ) {
		if ( vWalkWorld.y < walkEnv.contactY && abs( lampFlatN.y ) > 0.7 ) {
			float contactS = 0.0;
			for ( int ci = 0; ci < ${CONTACT_MAX}; ci ++ ) {
				if ( float( ci ) >= walkEnv.contactN ) break;
				vec4 contactB = walkEnv.contacts[ ci ];
				vec2 contactQ = max( abs( vWalkWorld.xz - contactB.xy ) - contactB.zw, 0.0 );
				contactS = max( contactS, 1.0 - smoothstep( 0.0, ${CONTACT_REACH.toFixed(3)}, length( contactQ ) ) );
			}
			walkContact = 1.0 - ${CONTACT_DARKEN.toFixed(3)} * contactS * lampW;
            walkContact = max(walkContact, 0.75);
		}
		// the nearest lamp (the shade side) and the summed fall-off of all of them (the compression)
		int nearestStand = -1;
        float lampSum = 0.0, lampNearD2 = 1e9, lampTop = 0.0; vec3 lampNear = vec3( 0.0, 1.0, 0.0 );
		for ( int lj = 0; lj < ${LAMP_MAX}; lj ++ ) {
			if ( float( lj ) >= walkEnv.lampN ) break;
			vec3 lampE = walkEnv.lamps[ lj ].xyz - vWalkWorld; float lampE2 = dot( lampE, lampE );
			float lampF = 1.0 / ( 1.0 + lampE2 / walkEnv.poolRadiusSq );
			lampSum += lampF; lampTop = max( lampTop, lampF );
			if ( lampE2 < lampNearD2 ) { lampNearD2 = lampE2; lampNear = lampE; nearestStand = lj; }
		}
		float lampKnee = 1.0 / ( 1.0 + max( lampSum - 1.0, 0.0 ) * ${LAMP_KNEE.toFixed(4)} );
		walkShade = 1.0 - ${ENV_SHADE.toFixed(4)} * lampW * smoothstep( 0.35, -0.65, dot( geometryNormal, normalize( ( viewMatrix * vec4( lampNear, 0.0 ) ).xyz ) ) );
		for ( int li = 0; li < ${LAMP_MAX}; li ++ ) {
			if ( float( li ) >= walkEnv.lampN ) break;
			vec4 lampS = walkEnv.lamps[ li ];
			vec3 lampD = lampS.xyz - vWalkWorld;
			float lampD2 = max( dot( lampD, lampD ), 0.0317 );   // 0.4 cubit = 0.178 m floor
			directLight.color = walkEnv.lampColor * lampS.w * lampW / lampD2 * mix( 2.6, 1.0, material.metalness ) * walkContact;   // a floor, cloth or timber takes the lamp's diffuse at 2.6x: the metal walls take the scatter below
			directLight.direction = normalize( ( viewMatrix * vec4( lampD, 0.0 ) ).xyz );
			directLight.visible = true;
			// a small flame in a polished wall is a hot mirror image: its specular is taken at a broad lobe (roughness >= 0.85: round 6 A2, the pool now comes from the scatter term, so the mirror image is spread out)
			float lampRough = material.roughness; material.roughness = max( lampRough, 0.85 );
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
            material.roughness = lampRough;
            #ifdef WALK_GROUND
            if (li == nearestStand && walkEnv.hasWicks > .5 && lampFlatN.y > .7 && vWalkWorld.y < walkEnv.contactY && length(lampD.xz) < 2.6) {
              vec3 wickSum = vec3(0.0);
              for(int k=0;k<7;k++){
                vec3 wick = lampD+walkEnv.flameOffsets[k];
                float reach = 1.0-smoothstep(.9,1.78,length(wick.xz));
                if (reach <= 0.0) continue;
                directLight.direction = normalize((viewMatrix*vec4(wick,0.0)).xyz);
                directLight.color = walkEnv.lampColor*(lampS.w*lampW*walkContact*reach)/(7.0*max(dot(wick,wick),.032));
                ReflectedLight wickLight = ReflectedLight(vec3(0),vec3(0),vec3(0),vec3(0));
                RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,wickLight);
                wickSum += wickLight.directSpecular;
              }
              reflectedLight.directSpecular += min(wickSum * lampKnee, vec3(.15));
              directLight.direction = normalize((viewMatrix*vec4(lampD,0.0)).xyz);
            }
            #endif
			// rough scatter for metals: F0 x lamp x 1 / ( 1 + d^2 / D0^2 ) x wrapped cosine squared (the lit side of a table or a lampstand foot is the one facing the flame)
			float lampWrap = clamp( dot( geometryNormal, directLight.direction ) * ( 1.0 - ${SCATTER_WRAP.toFixed(4)} ) + ${SCATTER_WRAP.toFixed(4)}, 0.0, 1.0 );
			float lampFall = 1.0 / ( 1.0 + dot( lampD, lampD ) / walkEnv.poolRadiusSq );
			float lampLobe = pow( clamp( dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ), 0.0, 1.0 ), ${SCATTER_LOBE.power.toFixed(4)} );
			// F0 deepened (^1.8) at the same luminance: a brighter lit wall otherwise leans pale in the tone mapper (AgX) and loses its colour
			vec3 lampTint = pow( max( material.specularColor, vec3( 1e-4 ) ), vec3( 1.8 ) ); lampTint *= dot( material.specularColor, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( dot( lampTint, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );
			// Round 6 A2c (F12): under three 0.185 material.specularColor is the dielectric 0.04 (a metal's own F0 is specularColorBlended), so the tint above
			// is a grey: the scatter is the lamp's colour on grey. Under its own seven flames that greyed a lampstand's base to a frosted glass disc (54.8 % at
			// tabernacle 7, 59 % in the temple, stems 69 to 78 %). On the furniture finish (WALK_SCATTER_OWN) the scatter carries the piece's own gold as its
			// reflection shows it (F0 x the environment's colour) at the SAME luminance as before, so no level moves: lit and shade side, pool and contrast are
			// as tuned; only the colour of the lit side is the metal's and not a veil's. Same weight lampW: still exactly zero wherever the lamp term is.
			#ifdef WALK_SCATTER_OWN
			{
				vec3 lampOwn = material.specularColorBlended * vec3( ${ENV_COLOR[0].toFixed(3)}, ${ENV_COLOR[1].toFixed(3)}, ${ENV_COLOR[2].toFixed(3)} ) / max( walkEnv.lampColor, vec3( 1e-3 ) );
				lampTint = lampOwn * dot( walkEnv.lampColor * lampTint, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( dot( walkEnv.lampColor * lampOwn, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
				// and a piece straight under this flame stands in the shade of the lamp's own cups and arms (lamp-term.ts UNDER_LAMP): a factor in [min, 1]
				#ifdef WALK_UPFLOOR
				if ( lampD.y > 0.0 ) lampTint *= mix( ${UNDER_LAMP.min.toFixed(3)}, 1.0, smoothstep( ${UNDER_LAMP.cone[0].toFixed(3)}, ${UNDER_LAMP.cone[1].toFixed(3)}, length( lampD.xz ) / lampD.y ) );
				#endif
			}
			#endif
			reflectedLight.directDiffuse += walkEnv.lampColor * lampS.w * lampW * walkContact * lampFall * pow( lampFall / lampTop, ${LAMP_NEAREST.toFixed(4)} ) * lampWrap * lampWrap * ( 1.0 - ${SCATTER_LOBE.mix.toFixed(4)} + ${SCATTER_LOBE.mix.toFixed(4)} * ${SCATTER_LOBE.gain.toFixed(4)} * lampLobe ) * lampKnee * material.metalness * lampTint * 0.9 * mix( 1.0, WALK_SCATTER, 1.0 - lampFall * lampFall );
		}
	}
}
#endif
`;

/** GLSL of the chest's contact darkening (ark-term.ts): after the lamp block, with no lamp weight in it. A factor in [1 - depth, 1]. */
export const ARK_GLSL = /* glsl */`
if ( walkEnv.arkFoot.z > 0.0 && vWalkWorld.y < walkEnv.contactY ) {
	vec3 arkFlatN = normalize( cross( dFdx( vWalkWorld ), dFdy( vWalkWorld ) ) );
	if ( abs( arkFlatN.y ) > 0.7 ) {
		#ifdef WALK_GROUND
        for ( int ci = ${CONTACT_MAX-2}; ci < ${CONTACT_MAX}; ci++ ) {
            vec4 foot = walkEnv.contacts[ ci ];
            if (min(foot.z,foot.w) <= 0.0 || walkEnv.figureReach <= 0.0) continue;
            vec2 delta = vWalkWorld.xz - foot.xy;
            float radius = length(delta / foot.zw);
            float distanceFromHem = length(delta) * max(0.0, 1.0 - 1.0 / max(radius, .0001));
            walkContact *= 1.0 - .5 * pow(1.0 - smoothstep(0.0, walkEnv.figureReach, distanceFromHem), 1.5);
        }
        #endif
        vec2 arkQ = max( abs( vWalkWorld.xz - walkEnv.arkFoot.xy ) - walkEnv.arkFoot.zw, 0.0 );
		walkContact *= 1.0 - ${ARK_CONTACT.toFixed(4)} * ( 1.0 - smoothstep( 0.0, ${ARK_CONTACT_REACH.toFixed(3)}, length( arkQ ) ) );
	}
}
`;

/** The line of three's aomap_fragment that the even-room clamp follows (a failed match throws in installChunks). */
export const AO_LINE = 'float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;';
/** GLSL: ambientOcclusion = mix( ambientOcclusion, 1.0, evenIn ), evenIn = 1 inside the even room box (probe box +- 0.3 m). */
export const AO_EVEN_GLSL = `#ifdef WALK_EVEN_PLANE
	if ( walkEnv.evenRoom > 0.0 && walkEnv.probeOn > 0.5 ) {
		vec3 aoEven = step( walkEnv.probeMin - 0.3, vWalkWorld ) * step( vWalkWorld, walkEnv.probeMax + 0.3 );
		ambientOcclusion = mix( ambientOcclusion, 1.0, aoEven.x * aoEven.y * aoEven.z );
	}
	#endif`;
/** GLSL: a surface that takes no baked occlusion (round 6 step 14, N3: the tabernacle's linen ceiling, pinched between the board tops and the next covering). */
export const AO_OFF_GLSL = `#ifdef WALK_AO_OFF
	ambientOcclusion = 1.0;
	#endif`;
/** CPU mirror of the clamp above (tests): the AO factor a fragment at `p` receives, given the baked factor `ao`. `evenPlane` is the
 *  material's WALK_EVEN_PLANE define: only wall and ceiling leaf takes the clamp (round 6 A2, N2). */
export function evenRoomAo(ao: number, p: THREE.Vector3, box: THREE.Box3, evenRoom: number, probeOn: number, evenPlane = true): number {
  if (!(evenRoom > 0 && probeOn > 0.5) || !evenPlane) return ao;
  const m = 0.3;
  const inside = p.x >= box.min.x - m && p.y >= box.min.y - m && p.z >= box.min.z - m && p.x <= box.max.x + m && p.y <= box.max.y + m && p.z <= box.max.z + m;
  return inside ? 1 : ao;
}

let installed = false;
export function installChunks() {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk as Record<string, string>;

  for (const key of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap', 'points', 'sprite', 'dashed'] as const) {
    const lib = (THREE.ShaderLib as Record<string, { uniforms: Record<string, THREE.IUniform> }>)[key];
    if (lib) lib.uniforms.walkEnv = { value: WALK_ENV };
  }

  C.uv_pars_vertex += '\n#ifdef WALK_LOAF\nattribute vec3 loafOffset; attribute float crust; varying float vCrust;\n#endif\n';
  C.begin_vertex += '\n#ifdef WALK_LOAF\ntransformed += loafOffset; vCrust = crust;\n#endif\n';
  C.uv_pars_fragment += '\n#ifdef WALK_LOAF\nvarying float vCrust;\n#endif\n';
  C.uv_pars_vertex += '\n#ifdef WALK_SOCKET\nattribute vec2 socketOrigin; varying vec2 vSocketOrigin;\n#endif\n';
  C.begin_vertex += '\n#ifdef WALK_SOCKET\nvSocketOrigin = socketOrigin;\n#endif\n';
  C.uv_pars_fragment += '\n#ifdef WALK_SOCKET\nvarying vec2 vSocketOrigin;\n#endif\n';
  C.uv_pars_vertex += '\n#ifdef WALK_FEATHERS\nattribute float featherRecess; attribute float foldValley; varying float vFoldValley; varying float vFeatherRecess;\n#endif\n';
  C.begin_vertex += '\n#ifdef WALK_FEATHERS\nvFeatherRecess = featherRecess; vFoldValley = foldValley;\n#endif\n';
  C.uv_pars_fragment += '\n#ifdef WALK_FEATHERS\nvarying float vFoldValley; varying float vFeatherRecess;\n#endif\n';
  C.common += /* glsl */`
struct WalkEnv { float poolRadiusSq; float hasWicks; vec3 flameOffsets[7]; vec3 incense; float roomHaze; float detailNormals; float detailWear; float hazeScale; float enabled; vec3 sunDir; vec3 warm; float halfHeight; float baseY; float dust; float dustTop; float wet; float time; float lmCube; float probeOn; vec3 probeMin; vec3 probeMax; vec3 probePos; float debug; float lmGain; float evenRoom; float lmVis; float probeDesat; vec3 lmTint; float evenSpec; float sunOff; float lmDesatInt; float lampN; vec3 lampColor; vec3 lampMin; vec3 lampMax; vec3 keepMin; vec3 keepMax; vec4 lamps[ ${LAMP_MAX} ]; float figureReach; float contactN; float contactY; vec4 contacts[ ${CONTACT_MAX} ]; vec4 arkFoot; vec4 arkPanel; vec4 goldRoom; float goldJoint; };
uniform WalkEnv walkEnv;
${ROOM_GOLD_GLSL}
#ifdef WALK_SEPARATE_VIS
uniform sampler2D walkVisibilityMap;
#endif
varying vec3 vWalkWorld;
float walkHash3( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float walkNoise3( vec3 x ) {
  vec3 i = floor( x ); vec3 f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( walkHash3( i ), walkHash3( i + vec3( 1, 0, 0 ) ), f.x ), mix( walkHash3( i + vec3( 0, 1, 0 ) ), walkHash3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( walkHash3( i + vec3( 0, 0, 1 ) ), walkHash3( i + vec3( 1, 0, 1 ) ), f.x ), mix( walkHash3( i + vec3( 0, 1, 1 ) ), walkHash3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
`;

  // ── world-space materials (library/materials.ts): textures at real-world scale whatever the geometry's UVs ──
  // A material with defines USE_WORLDMAP and WORLDMAP_SCALE (tiles per metre) samples its colour, normal and
  // roughness/metal maps triplanar in world space, with sharp (pow 8) blending so most pixels take one sample, and
  // gradients taken outside the branches so mip selection stays right at the seams.
  C.map_fragment = C.map_fragment!.replace('vec4 sampledDiffuseColor = texture2D( map, vMapUv );', `
	#if defined( USE_WORLDMAP ) && defined( USE_FOG )
		vec3 walkWN = normalize( ( vec4( vNormal, 0.0 ) * viewMatrix ).xyz );
		vec3 walkWW = walkTriWeights( walkWN );
		vec3 walkWP = vFogWorld * WORLDMAP_SCALE;
		vec4 sampledDiffuseColor = walkTri( map, walkWP, walkWW );
	#else
		vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#endif`);
  C.roughnessmap_fragment = C.roughnessmap_fragment!.replace('vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );', `
	#if defined( USE_WORLDMAP ) && defined( USE_FOG ) && defined( USE_MAP )
		vec4 texelRoughness = walkTri( roughnessMap, walkWP, walkWW );
	#else
		vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	#endif`);
  C.metalnessmap_fragment = C.metalnessmap_fragment!.replace('vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );', `
	#if defined( USE_WORLDMAP ) && defined( USE_FOG ) && defined( USE_MAP )
		vec4 texelMetalness = walkTri( metalnessMap, walkWP, walkWW );
	#else
		vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	#endif`);
  C.roughnessmap_fragment += `
#ifdef WALK_ROUGH_MIN
  #ifdef USE_ROUGHNESSMAP
    roughnessFactor = mix(WALK_ROUGH_MIN, WALK_ROUGH_MAX, clamp(texelRoughness.g, 0.0, 1.0));
  #else
    roughnessFactor = WALK_ROUGH_MAX;
  #endif
#endif
`;
  C.normal_fragment_maps = C.normal_fragment_maps!.replace('#elif defined( USE_NORMALMAP_TANGENTSPACE )', `#elif defined( USE_NORMALMAP_TANGENTSPACE ) && defined( USE_WORLDMAP ) && defined( USE_FOG )
	{
		vec3 nW = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
		vec3 w = walkTriWeights( nW );
		vec3 p = vFogWorld * WORLDMAP_SCALE;
		vec3 tx = texture2D( normalMap, p.zy ).xyz * 2.0 - 1.0; tx.xy *= normalScale;
		vec3 ty = texture2D( normalMap, p.xz ).xyz * 2.0 - 1.0; ty.xy *= normalScale;
		vec3 tz = texture2D( normalMap, p.xy ).xyz * 2.0 - 1.0; tz.xy *= normalScale;
		vec3 wx = vec3( tx.xy + nW.zy, abs( tx.z ) * nW.x ).zyx;
		vec3 wy = vec3( ty.xy + nW.xz, abs( ty.z ) * nW.y ).xzy;
		vec3 wz = vec3( tz.xy + nW.xy, abs( tz.z ) * nW.z );
		vec3 nB = normalize( wx * w.x + wy * w.y + wz * w.z );
		normal = normalize( ( viewMatrix * vec4( nB, 0.0 ) ).xyz );
	}
#elif defined( USE_NORMALMAP_TANGENTSPACE )`);

  // hammered gold (round 6 P1-3): octaves of beaten-sheet relief on the normal, default tilt amplitudes 0.15 and 0.05, and 0.06 at a 32 cm sheet undulation (per finish since A2c, below), (round 6 A2: 0.035 and 0.012 were invisible) at 9 cm and
  // 2 cm wavelength in world space (height = tilt * wavelength / 2 pi), each faded out once a pixel is a third of its wavelength
  // round 6 A2 (R1): a conductor's grazing reflection is grey-white by three's F90 = 1, which drew a white outline on every rounded
  // gold part; WALK_LEAF takes F90 to 0.15 (the grey term was also most of a gold wall's blue: F0 blue is 0.03) so the rim carries the (warm, authored) environment's colour instead
  C.lights_physical_fragment += `
#ifdef WALK_LEAF
	material.specularF90 = 0.15;
#endif
`;
  // Round 6 A2b (F1): the hammer tilt is per finish (WALK_HAM scales both octaves and the swell: walls 1.4, statue and ark 0.233 = the 0.035 /
  // 0.012 of phase A, so a robe or the chest never goes blocky), and each sheet of wall leaf sits up to 1.2 degrees off its neighbour
  // (WALK_SHEET_TILT; a plane of height per sheet, its derivative taken analytically so there is no step at a seam).
  // Round 6 A2c (F13): the octaves' own tilts are per finish too (WALK_HAM_C at 9 cm, WALK_HAM_F at 2 cm, WALK_HAM_S the 32 cm swell; defaults are
  // A2b's 0.15 / 0.05 / 0.06). At 0.15 the 9 cm octave carried a wall and read as damp plaster (soft clouds 4 to 10 cm across): hand-beaten leaf
  // dimples at 1 to 3 cm, so on wall leaf the 2 cm octave carries the surface and the 9 cm one is a trace (illumination.ts FINISH). WALK_HAM_M is a
  // 4 cm octave that stands in for the 2 cm one as that fades with distance (weight 1 - the fine octave's own fade: zero wherever the fine
  // one is whole, so it adds nothing at desk size up close; on a phone at tabernacle 11 it is what is seen). Same amount, another scale: no new term.
  C.normal_fragment_maps += /* glsl */`
#ifdef WALK_BASIN_WATER
    vec2 waterP=vWalkWorld.xz;
    float ripple=.0034*walkNoise3(vec3(waterP*vec2(1.6,8.3),walkEnv.time*.13))
                +.0018*walkNoise3(vec3(waterP.yx*vec2(3.7,12.1)+8.7,walkEnv.time*.17));
    normal=walkBump(-vViewPosition,normal,vec2(dFdx(ripple),dFdy(ripple))*walkEnv.detailNormals,faceDirection);
#endif
#if defined(WALK_LEAF) || defined(WALK_SOCKET)
	#ifndef WALK_HAM
		#define WALK_HAM 1.0
	#endif
	#ifndef WALK_HAM_C
		#define WALK_HAM_C ${HAM_DEFAULT.coarse.toFixed(3)}
	#endif
	#ifndef WALK_HAM_F
		#define WALK_HAM_F ${HAM_DEFAULT.fine.toFixed(3)}
	#endif
	#ifndef WALK_HAM_M
		#define WALK_HAM_M ${HAM_DEFAULT.mid.toFixed(3)}
	#endif
	#ifndef WALK_HAM_S
		#define WALK_HAM_S ${HAM_DEFAULT.swell.toFixed(3)}
	#endif
	{
		vec3 hammerPoint = vWalkWorld;
        #ifdef WALK_SOCKET
        hammerPoint = socketPoint + socketSeed*7.0;
        vec3 inward = rearSocket ? vec3(1,0,0) : vec3(0,0,-sign(vWalkWorld.z));
        vec3 nw = inverseTransformDirection(normal,viewMatrix);
        if (vSocketOrigin.x < 0.0 && nw.y > .70)
          normal = normalize(mat3(viewMatrix)*normalize(nw + .46631 * inward));
        #endif
		float hamFp = length( fwidth( vWalkWorld ) );
		float hamSwell = WALK_HAM * ( 1.0 - smoothstep( 0.1, 0.3, hamFp ) ) * WALK_HAM_S * 0.32 / 6.2832 * 2.0 * walkNoise3( hammerPoint / 0.32 + 13.0 );
		float hamFineFade = 1.0 - smoothstep( 0.007, 0.02, hamFp );
		float hamH = hamSwell + WALK_HAM * ( ( 1.0 - smoothstep( 0.03, 0.09, hamFp ) ) * WALK_HAM_C * 0.09 / 6.2832 * 2.0 * walkNoise3( hammerPoint / 0.09 )
		           + ( 1.0 - hamFineFade ) * ( 1.0 - smoothstep( 0.014, 0.04, hamFp ) ) * WALK_HAM_M * 0.04 / 6.2832 * 2.0 * walkNoise3( hammerPoint / 0.04 + 9.0 )
		           + hamFineFade * WALK_HAM_F * 0.02 / 6.2832 * 2.0 * walkNoise3( hammerPoint / 0.02 + 5.0 ) );
        #ifdef WALK_ORACLE_FINE
        if (walkEnv.evenRoom>0.0 && vWalkWorld.x < walkEnv.keepMax.x) hamH +=
          (WALK_ORACLE_FINE-1.0)*WALK_HAM*hamFineFade*WALK_HAM_F*.02/6.2832*2.0*walkNoise3(hammerPoint/.02+5.0);
        #endif
		vec2 hamD = vec2( dFdx( hamH ), dFdy( hamH ) );
		#ifdef WALK_SHEET_TILT
		float sheetH = walkHash3( vec3( floor( leafC ) + 17.0, floor( dot( leafN, vec3( 1.0, 2.0, 3.0 ) ) + 0.5 ) ) );
		vec3 sheetT = WALK_SHEET_TILT * ${SHEET_TILT.toFixed(4)} * ( vec3( 0.5 * fract( sheetH * 7.31 ), sheetH, 0.5 * fract( sheetH * 13.7 ) ) * 2.0 - vec3( 0.5, 1.0, 0.5 ) );
		vec2 sheetD = vec2( dot( dFdx( vWalkWorld ), sheetT ), dot( dFdy( vWalkWorld ), sheetT ) );
		hamD += sheetD;
		#endif
		normal = walkBump( - vViewPosition, normal, hamD * walkEnv.detailNormals, faceDirection );
	}
#endif
`;

  // world position for the room probe's box projection (written wherever three computes worldPosition)
  C.worldpos_vertex = C.worldpos_vertex!.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n\tvWalkWorld = worldPosition.xyz;');

  // ── room probes: reflections box-projected to the room (roadmap §3.3) ──
  C.envmap_physical_pars_fragment = C.envmap_physical_pars_fragment!.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', `reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			#ifndef WALK_AUTHORED_ENV
			if ( walkEnv.probeOn > 0.5 ) {
				vec3 rb = ( mix( walkEnv.probeMin, walkEnv.probeMax, step( 0.0, reflectVec ) ) - vWalkWorld ) / ( reflectVec + ( step( 0.0, reflectVec ) * 2.0 - 1.0 ) * 1e-5 );   // signed: a ray going −x meets the min plane at a positive t
				float tHit = min( rb.x, min( rb.y, rb.z ) );
				reflectVec = normalize( vWalkWorld + reflectVec * max( tHit, 0.0 ) - walkEnv.probePos );
			}
			#endif`);

  // ── fog ──
  C.fog_pars_vertex = /* glsl */`
#ifdef USE_FOG
	varying float vFogDepth;
	varying vec3 vFogWorld;
#endif
`;
  C.fog_vertex = /* glsl */`
#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
	vFogWorld = ( inverse( viewMatrix ) * mvPosition ).xyz;
#endif
`;
  C.fog_pars_fragment = /* glsl */`
// Mean density along a segment. Air is constant below the site's datum and
// exponential above. Dust falls linearly to zero at the top of its layer.
// Split at both boundaries: clamping just the endpoints overcounts dust
// when looking down from high above the plain.
vec2 walkAir( float a, float b, float halfHeight, float top ) {
  float lo = min(a,b), hi = max(a,b), span = hi - lo;
  float k = .69314718 / max(halfHeight, 1.);
  top = max(top, .1);
  float x = max(lo, 0.), y = max(hi, 0.);
  float above = (y - x) / max(span, .0001);
  float u = k * (y - x);
  float meanAir = u < .001 ? exp(-.5 * k * (x+y)) : (exp(-k*x) - exp(-k*y)) / u;
  float l = min(x,top), h = min(y,top);
  float meanDust = (1. - .5 * (l+h) / top) * (h-l) / max(y-x, .0001);
  if (span < .0001) return vec2(meanAir, 1. - .5 * (l+h) / top);
  return mix(vec2(1.), vec2(meanAir,meanDust), above);
}

// Gopher-wood planking, in world space (round 6 P1-7, P1-8; Gen 6:14): boards one cubit (0.445 m) wide, each with its own value and
// a restrained lean, random butt joints, pitch-dark seams. along runs with the grain, across over the boards. Every fine
// term is faded out once a pixel is wider than half its period (the 0.24 m rows and 38 /m grain of round 5 beat against the pixel
// grid into a plaid moire at distance), and the seams widen to the pixel and keep their mean darkness instead of aliasing.
vec3 walkPlanks( vec3 col, float along, float across, float fp ) {
	const float timW = 0.445;
	const float timL = 2.67;
	float timRow = floor( across / timW );
	float timCol = floor( ( along + walkHash3( vec3( timRow, 1.0, 2.0 ) ) * timL ) / timL );
	float timT = walkHash3( vec3( timRow, timCol, 4.0 ) ), timU = walkHash3( vec3( timRow, timCol, 9.0 ) );
	float timGrainFade = 1.0 - smoothstep( 0.006, 0.014, fp );
	float timGrain = mix( 0.5, walkNoise3( vec3( along * 2.2, across * 38.0, timRow ) ), timGrainFade );
	col *= ( 0.8 + 0.4 * timT ) * mix( vec3( 1.0, 0.95, 0.88 ), vec3( 0.95, 0.95, 0.96 ), timU ) * ( 0.86 + 0.28 * timGrain );
	col = mix( vec3( dot( col, vec3( 0.2126, 0.7152, 0.0722 ) ) ), col, 0.62 );
	float timSeamW = max( 0.006, 0.8 * fp );
	float timEdgeA = abs( fract( across / timW ) - 0.5 ) * timW;
	float timJ = fract( ( along + walkHash3( vec3( timRow, 1.0, 2.0 ) ) * timL ) / timL );
	float timEdgeB = min( timJ, 1.0 - timJ ) * timL;
	float timSeam = max( 1.0 - smoothstep( 0.0, timSeamW, timW * 0.5 - timEdgeA ), 1.0 - smoothstep( 0.0, timSeamW, timEdgeB ) ) * min( 1.0, 0.006 / timSeamW );
	return col * ( 1.0 - 0.6 * timSeam );
}
// perturb a view-space normal by a height field's screen-space derivative (heights in metres, derivatives per pixel; the surface
// position derivatives are taken unnormalised so the units agree: three's perturbNormalArb normalises them for a bump texture)
vec3 walkBump( vec3 surfPos, vec3 surfNorm, vec2 dH, float faceDirection ) {
  vec3 sx = dFdx( surfPos ), sy = dFdy( surfPos );
  vec3 r1 = cross( sy, surfNorm ), r2 = cross( surfNorm, sx );
  float det = dot( sx, r1 ) * faceDirection;
  vec3 grad = sign( det ) * ( dH.x * r1 + dH.y * r2 );
  return normalize( abs( det ) * surfNorm - grad );
}
vec3 walkTriWeights( vec3 n ) { vec3 w = pow( abs( n ), vec3( 8.0 ) ); w *= step( 0.02, w / ( w.x + w.y + w.z ) ); return w / max( w.x + w.y + w.z, 1e-5 ); }
vec4 walkTri( sampler2D t, vec3 p, vec3 w ) {
  vec2 ax = p.zy, ay = p.xz, az = p.xy;
  vec2 dxx = dFdx( ax ), dyx = dFdy( ax ), dxy = dFdx( ay ), dyy = dFdy( ay ), dxz = dFdx( az ), dyz = dFdy( az );
  vec4 c = vec4( 0.0 );
  if ( w.x > 0.0 ) c += textureGrad( t, ax, dxx, dyx ) * w.x;
  if ( w.y > 0.0 ) c += textureGrad( t, ay, dxy, dyy ) * w.y;
  if ( w.z > 0.0 ) c += textureGrad( t, az, dxz, dyz ) * w.z;
  return c;
}

#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	varying vec3 vFogWorld;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif
`;
  C.fog_fragment = /* glsl */`
#ifdef USE_FOG
	vec3 walkFogColor = fogColor;
	#ifdef FOG_EXP2
		float fogFactor;
		if ( walkEnv.enabled > 0.5 ) {
			vec3 rd = vFogWorld - cameraPosition;
			float d = max( length( rd ), 1e-4 );
			vec2 air = walkAir(cameraPosition.y - walkEnv.baseY, vFogWorld.y - walkEnv.baseY,
				walkEnv.halfHeight, walkEnv.dustTop);
			float od = d * fogDensity * air.x;
			float dustDensity = walkEnv.dust * air.y;
            if (walkEnv.roomHaze > .5) {
              // Closest point on the view segment to the incense altar.
              vec3 safeRay = mix(vec3(-1.0),vec3(1.0),step(vec3(0.0),rd))*max(abs(rd),vec3(1e-6));
              vec3 a=(walkEnv.lampMin-cameraPosition)/safeRay, b=(walkEnv.lampMax-cameraPosition)/safeRay;
              vec3 lo=min(a,b), hi=max(a,b);
              float enter=clamp(max(lo.x,max(lo.y,lo.z)),0.0,1.0), leave=clamp(min(hi.x,min(hi.y,hi.z)),0.0,1.0);
              float roomSegment=max(0.0,leave-enter);
              float t = clamp(dot(walkEnv.incense-cameraPosition,rd)/(d*d),enter,max(enter,leave));
              float nearAltar = 1.0-smoothstep(0.0,.89,length(cameraPosition+t*rd-walkEnv.incense));
              dustDensity = walkEnv.dust*roomSegment*(1.0+.8*nearAltar);
              if(vFogWorld.x <= walkEnv.keepMax.x) dustDensity=0.0;
            }
            od += d * walkEnv.hazeScale * dustDensity;
			// Preserve the bounded incense volume's response in the lamp room.
			fogFactor = 1.0 - exp( walkEnv.roomHaze > .5 ? -od * od : -od );
			#if defined(WALK_RIDGE) && defined(USE_MAP)
				// Only the cut itself vanishes into air. A fixed view angle
				// painted a level stripe through slopes below a high camera.
				if (fogDensity > 0.) fogFactor = mix(1., fogFactor, smoothstep(.08, ${DISTANCE.ridgeFoot.toFixed(3)}, vMapUv.y));
			#endif
			float s = pow( max( dot( rd / d, walkEnv.sunDir ), 0.0 ), 4.0 );
			walkFogColor = walkEnv.roomHaze > .5 ? vec3(.30,.24,.16) : mix( fogColor, walkEnv.warm, s );
		} else {
			fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
		}
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
    if (walkEnv.roomHaze>.5) {
      float floorBand=1.0-smoothstep(.08,.60,vFogWorld.y-walkEnv.baseY);
      walkFogColor=mix(walkFogColor,min(walkFogColor,gl_FragColor.rgb),floorBand);
    }
	gl_FragColor.rgb = mix( gl_FragColor.rgb, walkFogColor, fogFactor );
#endif
`;

  // ── cascaded shadows ──
  const LFB = C.lights_fragment_begin!;
  const dirStart = LFB.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )');
  const dirEnd = LFB.indexOf('#pragma unroll_loop_end', dirStart) + '#pragma unroll_loop_end'.length;
  const dirEndIf = LFB.indexOf('#endif', dirEnd) + '#endif'.length;
  if (dirStart < 0 || dirEnd < dirStart) throw Error('lights_fragment_begin changed: cascaded shadow patch cannot apply');
  C.lights_fragment_begin = LFB.slice(0, dirStart) + /* glsl */`
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )

	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	// Beyond the last cascade: the bake's own sun visibility (separate mask; legacy alpha), else lit
	float csmBeyond = 1.0;
	#ifdef USE_LIGHTMAP
	if ( walkEnv.lmVis > 0.5 ) {
      #ifdef WALK_SEPARATE_VIS
        csmBeyond = texture2D( walkVisibilityMap, vLightMapUv ).r;
      #else
        csmBeyond = texture2D( lightMap, vLightMapUv ).a;
      #endif
    }
	#endif
	float csmShadow = csmBeyond;
	float csmFound = 0.0;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		if ( csmFound < 0.5 ) {
			vec4 csmCoord = vDirectionalShadowCoord[ i ];
			vec3 csmP = csmCoord.xyz / csmCoord.w;
			vec2 csmE = min( csmP.xy, 1.0 - csmP.xy );
			float csmEdge = min( csmE.x, csmE.y );
			if ( csmEdge > 0.004 && csmP.z <= 1.0 ) {
				directionalLightShadow = directionalLightShadows[ i ];
				csmShadow = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, csmCoord );
				#if UNROLLED_LOOP_INDEX == NUM_DIR_LIGHT_SHADOWS - 1 && NUM_DIR_LIGHT_SHADOWS > 1
				csmShadow = mix( csmBeyond, csmShadow, smoothstep( 0.004, 0.15, csmEdge ) );
				#endif
				csmFound = 1.0;
			}
		}
	}
	#pragma unroll_loop_end
	#define WALK_SUNVIS
	float walkSunVis = csmShadow * step( 0.0, dot( geometryNormal, normalize( ( viewMatrix * vec4( walkEnv.sunDir, 0.0 ) ).xyz ) ) );
	#endif
	#ifdef USE_TRANSLUCENCY
	vec3 walkSunOpen = vec3( 0.0 );
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

		directionalLight = directionalLights[ i ];

		getDirectionalLightInfo( directionalLight, directLight );
		#ifdef USE_TRANSLUCENCY
		walkSunOpen = directLight.color;
		#endif

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directLight.color *= ( directLight.visible && receiveShadow ) ? csmShadow : 1.0;
		#endif
		directLight.color *= 1.0 - walkEnv.sunOff;

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		#ifdef USE_TRANSLUCENCY
		// thin cloth with the sun behind it: the light that comes through (spec §2.7 linen, 35 %)
		reflectedLight.directDiffuse += walkSunOpen * material.diffuseColor * TRANSLUCENCY * RECIPROCAL_PI * max( 0.0, - dot( geometryNormal, directLight.direction ) );
		#endif

	}
	#pragma unroll_loop_end

#endif
` + LAMP_GLSL + ARK_GLSL + LFB.slice(dirEndIf);
  // The shadow lookup's normal offset always goes TOWARD the sun. three offsets along the vertex normal; on thin cloth
  // seen from its back (the tabernacle's door screen, its normals facing into the tent, the morning sun on its other
  // side) that pushed the lookup behind the cloth's own depth: moiré acne over the whole sunlit face (sun-patch test,
  // the door's one failing point read 0.3).
  {
    const from = 'shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );';
    if (!C.shadowmap_vertex!.includes(from)) throw Error('shadowmap_vertex changed: normal-offset patch cannot apply');
    C.shadowmap_vertex = C.shadowmap_vertex!.replace(from, 'shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * ( walkEnv.enabled > 0.5 && dot( shadowWorldNormal, walkEnv.sunDir ) < 0.0 ? - 1.0 : 1.0 ) * directionalLightShadows[ i ].shadowNormalBias, 0 );');
  }

  // ── lightmap: bake replaces IBL diffuse; bake's sky visibility occludes IBL specular ──
  C.lights_fragment_maps = /* glsl */`
float walkSkyVisibility = 1.0;
#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		// bake v2: the atlas holds cbrt( light / scale ) — 8 bits spent where the eye needs them, in the dark end
		if ( walkEnv.lmCube > 0.5 ) lightMapTexel.rgb = lightMapTexel.rgb * lightMapTexel.rgb * lightMapTexel.rgb;
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity * walkEnv.lmTint;
		#ifdef LIGHTMAP_GAIN
			// rooms only (lightmap.ts), and with a room probe active only the room the camera stands in: the next room seen
			// past the veil's edge, lifted by this room's gain, drew bright streaks in the Most Holy Place's gold
			if ( walkEnv.enabled > 0.5 ) {
				vec3 walkIn = step( walkEnv.probeMin - 0.3, vWalkWorld ) * step( vWalkWorld, walkEnv.probeMax + 0.3 );
				lightMapIrradiance *= ( walkEnv.probeOn < 0.5 || walkIn.x * walkIn.y * walkIn.z > 0.5 ) ? walkEnv.lmGain : 1.0;
			}
		#endif
		#ifdef WALK_INTERIOR_FILL
          lightMapIrradiance = max(lightMapIrradiance, vec3(WALK_INTERIOR_FILL));
        #endif
        #ifdef WALK_ROOM_FILL
          // the planar ground bake under a tent's cloth roof is near black: inside the active room probe's box the ground
          // takes an even, low indirect floor (no light source, no pool)
          if ( walkEnv.probeOn > 0.5 ) {
            vec3 walkInR = step( walkEnv.probeMin - 0.3, vWalkWorld ) * step( vWalkWorld, walkEnv.probeMax + 0.3 );
            if ( walkInR.x * walkInR.y * walkInR.z > 0.5 ) {
              lightMapIrradiance = max( lightMapIrradiance, vec3( WALK_ROOM_FILL ) );
              // the veil and the blue screens bled their colour into the ground's few bounce samples (a red tint along the veil's
              // hem, REVIEW3): the tent floor takes the baked light's brightness and only a quarter of its colour
              lightMapIrradiance = mix( vec3( dot( lightMapIrradiance, vec3( 0.2126, 0.7152, 0.0722 ) ) ), lightMapIrradiance, 0.25 );
              #ifdef WALK_TENT_EARTH
              lightMapIrradiance = vec3(dot(lightMapIrradiance,vec3(.2126,.7152,.0722)));
              #endif
            }
          }
        #endif
        #ifdef WALK_CLOTH
          lightMapIrradiance = vec3(dot(lightMapIrradiance, vec3(0.2126, 0.7152, 0.0722)));
        #endif
        #if defined(WALK_PLANAR_BAKE) && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
          float groundBakeEdge = smoothstep(0.0, 0.04, min(min(vLightMapUv.x, vLightMapUv.y), min(1.0-vLightMapUv.x, 1.0-vLightMapUv.y)));
          lightMapIrradiance = mix(getIBLIrradiance(geometryNormal), lightMapIrradiance, groundBakeEdge);
        #endif
        #ifdef WALK_INDIRECT_FLOOR
          lightMapIrradiance = max(lightMapIrradiance, vec3(WALK_INDIRECT_FLOOR));
        #endif
        // Round 6 A2c (F10): the temple's gold floor (the one WALK_GROUND leaf) takes the room's flat level of baked light, not the texel. The bake
        // holds the door's sun patch as diffuse irradiance, and a polished metal has no diffuse term: fed through, it lay on the hekhal floor as a pale
        // quadrilateral, like a sheet of paper. The level is the room's own floor of baked light (illumination.ts INDIRECT_FLOORS), so the open floor,
        // which sits on that floor already, does not move. No direction, no source; the contact and shade factors below still seat the furniture.
        // The atlas, the bake and every other surface are untouched.
        #if defined( WALK_GROUND ) && defined( WALK_LEAF )
          #if defined( WALK_INTERIOR_FILL )
            lightMapIrradiance = vec3( WALK_INTERIOR_FILL );
          #elif defined( WALK_INDIRECT_FLOOR )
            lightMapIrradiance = vec3( WALK_INDIRECT_FLOOR );
          #else
            lightMapIrradiance = vec3( 0.3 );
          #endif
        #endif
        #if defined(WALK_AO_OFF) && defined(WALK_INTERIOR_FILL)
          lightMapIrradiance = vec3(WALK_INTERIOR_FILL);
          #ifdef WALK_LINEN_FILL
          if (walkEnv.sunOff > .5) lightMapIrradiance = vec3(WALK_LINEN_FILL);
          #endif
        #endif
        // A whole-room irradiance replaces the low-wall lamp gradient in the
        // oracle, bounded to its walls. No source, emission, or ark-height band.
        if (walkEnv.evenRoom > 0.0 && walkEnv.probeOn > 0.5) {
          vec3 evenInside = step(walkEnv.probeMin - .3, vWalkWorld) * step(vWalkWorld, walkEnv.probeMax + .3);
          if (evenInside.x * evenInside.y * evenInside.z > .5) lightMapIrradiance = vec3(walkEnv.evenRoom);
        }
        #ifdef LIGHTMAP_GAIN
          lightMapIrradiance = mix( lightMapIrradiance, vec3( dot( lightMapIrradiance, vec3( 0.2126, 0.7152, 0.0722 ) ) ), walkEnv.lmDesatInt );   // the interior set's baked colour cast (Look.bakeDesatInt), after the fills
        #endif
        lightMapIrradiance *= walkContact * walkShade;
        irradiance += lightMapIrradiance;
		#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV ) && ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) )
			vec3 walkOpenSky = getIBLIrradiance( geometryNormal );
			walkSkyVisibility = clamp( dot( lightMapIrradiance, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( dot( walkOpenSky, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ), 0.0, 1.0 );
			// with a room probe as the environment the reflection is already the room's own light: the ratio only guards
			// against the open sky leaking indoors, and a thin gold stile whose few lightmap texels are dark must not go black
			walkSkyVisibility = max( walkSkyVisibility, max(0.35, walkEnv.probeOn * 0.85) );
		#endif
	#else
		#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
			#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
				vec3 walkIbl = getIBLIrradiance( geometryNormal );
				// under a room probe the unbaked things (the veil, the figures) take the room's light part-neutral too: a
				// blue veil under pure gold-room light went olive
				if ( walkEnv.probeOn > 0.5 ) walkIbl = mix( walkIbl, vec3( 1.04, 1.0, 0.92 ) * dot( walkIbl, vec3( 0.2126, 0.7152, 0.0722 ) ), walkEnv.probeDesat );
				#ifdef LIGHTMAP_OFF
					// a baked room's surface drawn without the atlas (lightmap.ts, userData.lightmapOff) takes the room probe's light
					// only inside the probe's room; seen from outside (the court's open sky as the environment) it has none, as the
					// unlit room round it reads in its bake: the palace drums glowed sky-blue through the hall doors
					if ( walkEnv.enabled > 0.5 ) {
						vec3 walkIn = step( walkEnv.probeMin - 0.3, vWalkWorld ) * step( vWalkWorld, walkEnv.probeMax + 0.3 );
						if ( walkEnv.probeOn < 0.5 || walkIn.x * walkIn.y * walkIn.z < 0.5 ) walkIbl *= 0.2;
					}
				#endif
				#ifdef WALK_CLOTH
                  walkIbl = vec3(dot(walkIbl, vec3(0.2126, 0.7152, 0.0722)));
                #endif
                #ifdef WALK_INTERIOR_FILL
                  walkIbl = max(walkIbl, vec3(WALK_INTERIOR_FILL));
                #endif
                #ifdef WALK_INDIRECT_FLOOR
                  walkIbl = max(walkIbl, vec3(WALK_INDIRECT_FLOOR));
                #endif
                if (walkEnv.evenRoom > 0.0 && walkEnv.probeOn > .5) {
                  vec3 evenInside = step(walkEnv.probeMin - .3, vWalkWorld) * step(vWalkWorld, walkEnv.probeMax + .3);
                  if (evenInside.x * evenInside.y * evenInside.z > .5) walkIbl = vec3(walkEnv.evenRoom);
                }
                #ifdef WALK_LINEN_FILL
                if (walkEnv.sunOff > .5 && walkEnv.evenRoom == 0.0) walkIbl = vec3(WALK_LINEN_FILL);
                #endif
                iblIrradiance += walkIbl * walkContact * walkShade;
			#endif
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += walkSkyVisibility * getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		#ifdef WALK_AUTHORED_ENV
		walkSkyVisibility = 1.0;
		#endif
		vec3 walkIblR = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
		#ifdef WALK_AUTHORED_ENV
		// 2026-12-22: gold inside a sanctuary room reflects that room's own walls, floor and ceiling (room-gold.ts), in the even rooms too. It took the place of
		// round 6's flattening of the even walls to one constant (97 %), which made metal read as yellow plaster. A share of the horizon's level, capped
		// at ROOM_GOLD_MAX: no light, no source, no spot. The cherubim and the lid's crown do not carry the define and keep the gradient they had.
		#ifdef WALK_ROOM_GOLD
		if ( walkEnv.probeOn > 0.5 ) {
			vec3 walkRgIn = step( walkEnv.probeMin - 0.3, vWalkWorld ) * step( vWalkWorld, walkEnv.probeMax + 0.3 );
			if ( walkRgIn.x * walkRgIn.y * walkRgIn.z > 0.5 ) {
				vec3 walkRgHz = normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );
				vec3 walkRgR = normalize( mix( reflect( - geometryViewDir, geometryNormal ), geometryNormal, material.roughness * material.roughness ) );
				walkIblR = getIBLRadiance( walkRgHz, walkRgHz, material.roughness ) * max( walkRoomGold( vWalkWorld, inverseTransformDirection( walkRgR, viewMatrix ), material.roughness ), WALK_ROOM_GOLD );
			}
		}
		#endif
		bool walkInner = false;
		if ( walkEnv.evenRoom > 0.0 && walkEnv.probeOn > 0.5 ) {
			vec3 walkInIn = step( walkEnv.probeMin - 0.3, vWalkWorld ) * step( vWalkWorld, walkEnv.probeMax + 0.3 );
			if ( walkInIn.x * walkInIn.y * walkInIn.z > 0.5 ) {
				walkInner = true;
				vec3 walkInHz = normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );
				vec3 walkInN = geometryNormal;
				#if defined( WALK_CAVITY ) || defined( WALK_LID_FLOOR )
				// a chest's plate is mirrored off the plate, not off the hammer's fine grain on it: that drew blocks and streaks across the front
				walkInN = normalize( mix( geometryNormal, nonPerturbedNormal, 1.0 ) );
				#endif
				vec3 walkInR = normalize( mix( reflect( - geometryViewDir, walkInN ), walkInN, material.roughness * material.roughness ) );
				// the level is read at one roughness: read at the sheet's own it stepped wherever the grain crossed from one stored blur to the next, and looked like grit
				vec3 walkInW = inverseTransformDirection( walkInR, viewMatrix );
				#if defined( WALK_CAVITY ) || defined( WALK_LID_FLOOR )
				// a plate beaten by hand is never quite flat: what it mirrors swims over it, in long soft waves with no edge to them
				vec3 walkInQ = vWalkWorld * 5.2;
				walkInW = normalize( walkInW + 0.14 * vec3( sin( walkInQ.x * 1.3 + 1.7 * sin( walkInQ.y + 0.6 ) ), sin( walkInQ.y * 1.7 + walkInQ.z * 1.1 + 1.3 * sin( walkInQ.x * 0.9 ) ), sin( walkInQ.z * 1.4 + 1.5 * sin( walkInQ.y * 1.2 + 2.0 ) ) ) );
				#endif
				#if defined( WALK_CAVITY )
				float walkInQr = 0.36;   // the panel's roughness is one value: the grain in it drew faint lines across the front, like wood
				#else
				float walkInQr = material.roughness;
				#endif
				walkIblR = getIBLRadiance( walkInHz, walkInHz, 0.35 ) * walkInnerGold( vWalkWorld, walkInW, walkInQr );
				#ifdef WALK_LID_FLOOR
				// the broad cover is a beaten sheet: long shallow swells, each a little deeper in tone where it leans away (never above the level it had)
				walkIblR *= 0.90 - 0.10 * sin( vWalkWorld.x * 9.0 + 2.1 * sin( vWalkWorld.z * 7.0 + 0.8 ) ) * sin( vWalkWorld.z * 11.0 + 1.6 * sin( vWalkWorld.x * 6.0 ) );
				#endif
				#ifdef WALK_OBJ_CEIL
				walkIblR /= max( envMapIntensity, 0.1 );   // the chest's parts were each held down against the old gradient: here they mirror the room as the walls do
				#endif
			}
		}
		#ifdef WALK_CARVE_SHADE
		// The carving in the gold (1 Kgs 6:29: cherubim, palm trees and open flowers, carved and then overlaid): where the sheet is beaten
		// into a flank the surface turns away from the room, and a face that is turned away catches less of it. Without this the carving
		// was read only by the direction the room was mirrored in, and in a room whose six faces now give back nearly the same level it had
		// almost nothing left to read by (2026-12-27). A shade on a reflection and nothing else: it can only take away, never add, so it
		// cannot make a bright place anywhere; and it knows nothing but the wall's own relief.
		walkIblR *= 1.0 - WALK_CARVE_SHADE * smoothstep( 0.02, 0.45, 1.0 - max( dot( geometryNormal, nonPerturbedNormal ), 0.0 ) );
		#endif
		#ifndef WALK_EVEN_PLANE
		// The level of the room's horizon, for the cap in lights_fragment_end. (Until 12-31 every upward face was lifted to 0.95 of it as well: that floor
		// is what made the cover one flat tone. What it was for, a cover that mirrored a brown ceiling, the room's own reflection above now settles.)
		bool walkObEven = false;
		#ifdef WALK_OBJ_CEIL
		vec3 walkEvenLevel = vec3( 0.0 );
		#endif
		if ( walkInner ) {
			walkObEven = true;
			#ifdef WALK_OBJ_CEIL
			vec3 walkHzO = normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );
			walkEvenLevel = ${METAL.innerLevel.toFixed(2)} * material.specularColorBlended * getIBLRadiance( walkHzO, walkHzO, 0.35 ) / max( envMapIntensity, 0.1 );
			#endif
		}
		#ifdef WALK_UPFLOOR
		// Round 6 A2c (F12): the furniture finish keeps the same floor on its up-facing faces in the lamp rooms, at a lower value (ark-term.ts
		// FURNITURE_UPFLOOR): a lampstand's base read as a frosted glass disc under a gold stem. A floor on a reflection, by how far the face looks
		// up; never above the level a wall is seen at (the value is under 1), no direction, no lamp weight. An object inside the even box took the
		// rule above and takes nothing here (walkObEven), so nothing in an inner room is floored twice.
		if ( ! walkObEven ) {
			vec3 walkHzU = normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );
			vec3 walkUpF = WALK_UPFLOOR * getIBLRadiance( walkHzU, walkHzU, material.roughness );
			float walkUpT = clamp( dot( walkIblR, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( dot( walkUpF, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), 0.0, 1.0 );
			float walkUpUp = smoothstep( ${OBJECT_FLOOR_UP[0].toFixed(2)}, ${OBJECT_FLOOR_UP[1].toFixed(2)}, normalize( ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz ).y );
			walkIblR = mix( walkIblR, max( walkIblR, walkUpF * ( 1.0 - ${OBJECT_FLOOR_FORM.toFixed(2)} + ${OBJECT_FLOOR_FORM.toFixed(2)} * walkUpT * walkUpT ) ), walkUpUp );
		}
		#endif
		#endif
		#ifdef WALK_CAVITY
		// Round 6 A2b (F5): the chest's recessed panels part by relief: a band along the inside of each panel's frame, and the cove under
		// the crown, are taken down (ark-term.ts). Non-directional, and a darkening only.
		if ( walkEnv.arkFoot.z > 0.0 ) {
			vec3 cavN = abs( normalize( cross( dFdx( vWalkWorld ), dFdy( vWalkWorld ) ) ) );
			if ( cavN.y < 0.7 ) {
				float cavU = cavN.x > cavN.z ? abs( vWalkWorld.z - walkEnv.arkFoot.y ) : abs( vWalkWorld.x - walkEnv.arkFoot.x );
				float cavHalf = cavN.x > cavN.z ? walkEnv.arkFoot.w : walkEnv.arkFoot.z;
				float cavD = min( cavHalf - walkEnv.arkPanel.z - cavU, walkEnv.arkPanel.y - abs( vWalkWorld.y - walkEnv.arkPanel.x ) );
				walkIblR *= 1.0 - ${ARK_CAVITY.toFixed(4)} * ( 1.0 - smoothstep( 0.0, walkEnv.arkPanel.w, cavD ) );
			}
		}
		#endif
		#endif
		#ifdef WALK_EVEN_PLANE
		// The oracle's outer wing tips touch the side walls (1 Kgs 6:27). Mirrored gold gave no sign of it: the wall is darker where each one rests.
		if ( walkInner && walkEnv.contacts[ ${CONTACT_MAX - 1} ].z > 0.0 && inverseTransformDirection( geometryNormal, viewMatrix ).y < 0.3 ) {
			float tipC = ( walkEnv.probeMax.z - walkEnv.probeMin.z ) / 20.0;
			vec3 tipD = ( vWalkWorld - vec3( walkEnv.probeMin.x + 7.65 * tipC, 8.1 * tipC, 0.0 ) ) / tipC;
			float tipWall = smoothstep( 9.5, 9.9, abs( tipD.z ) );
			walkIblR *= 1.0 - 0.5 * tipWall * exp( - tipD.x * tipD.x * 2.2 - tipD.y * tipD.y * 0.9 );
		}
		#endif
		#ifdef WALK_LID_FLOOR
		// The two cherubim stand on the cover's ends (Ex 25:18-19): the cover is darker where each one meets it, and nowhere brighter.
		if ( walkInner && walkEnv.arkFoot.z > 0.0 && inverseTransformDirection( geometryNormal, viewMatrix ).y > 0.7 ) {
			vec2 lidP = vWalkWorld.xz - walkEnv.arkFoot.xy; float lidHalf = walkEnv.arkFoot.z;
			if ( walkEnv.arkFoot.w > walkEnv.arkFoot.z ) { lidP = lidP.yx; lidHalf = walkEnv.arkFoot.w; }
			float lidD = length( vec2( ( abs( lidP.x ) - lidHalf * 0.80 ) / 0.085, lidP.y / 0.13 ) );
			walkIblR *= 1.0 - 0.55 * pow( 1.0 - smoothstep( 0.7, 2.6, lidD ), 1.5 );
		}
		#endif
		radiance += walkSkyVisibility * walkIblR * walkContact * walkShade;
	#endif
	// a room probe's light is the room's own colour (cedar: red), and gold mirroring it read copper (walk-hue 18°). The eye
	// in that room has adapted to its light: the reflected radiance is taken part of the way to a warm white
	// (plain grey made the gold olive).
	#ifndef WALK_AUTHORED_ENV
	if ( walkEnv.probeOn > 0.5 ) radiance = mix( radiance, vec3( 1.04, 1.0, 0.92 ) * dot( radiance, vec3( 0.2126, 0.7152, 0.0722 ) ), walkEnv.probeDesat );
	#endif
	// the even sanctuary (oracle, Most Holy Place): the room reflects one constant, evenly dark light. A metal wall mirroring
	// the lit floor and the probe's horizon drew a pale band at one height (REVIEW3 P0): there is no horizon here, and no band.
	#ifndef WALK_AUTHORED_ENV
	if ( walkEnv.evenRoom > 0.0 && walkEnv.probeOn > 0.5 ) {
		vec3 evenIn = step( walkEnv.probeMin - 0.3, vWalkWorld ) * step( vWalkWorld, walkEnv.probeMax + 0.3 );
		if ( evenIn.x * evenIn.y * evenIn.z > 0.5 ) radiance = vec3( 1.04, 1.0, 0.92 ) * walkEnv.evenSpec;
	}
	#endif
    #ifdef WALK_SPEC_SCALE
      radiance *= WALK_SPEC_SCALE;
    #endif
    #ifdef WALK_RADIANCE_FLOOR
      radiance = max(radiance, vec3(WALK_RADIANCE_FLOOR));
    #endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += walkSkyVisibility * getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif
`;

  // ── AO seats things in the sun as well, at 0.35; specular occlusion adds a horizon term (roadmap §3.4) ──
  // Round 6 P1-1: inside the even room box (oracle, Most Holy Place: evenRoom > 0 with its probe on, the same `evenIn` test as the
  // lightmap and the specular above) the baked AO is taken to 1. The room's irradiance there is one constant by the church rule,
  // and AO 0.85 (lightmap.ts, kept for the Holy Place) multiplied it by the board seams' occlusion: a ladder of dark seams.
  C.lights_fragment_end += `
#if defined( WALK_OBJ_CEIL ) && defined( USE_ENVMAP ) && defined( STANDARD ) && ! defined( USE_ANISOTROPY ) && ! defined( WALK_EVEN_PLANE )
  if ( walkObEven ) {
    float walkCeil = WALK_OBJ_CEIL;
    #ifdef WALK_FEATHERS
    // Round 6 B5 K8: a wing (every wing vertex carries featherRecess >= 0.02; the body's is exactly 0) is seen at the wall's own level, never above it:
    // its up-facing roll took the 1.10 an object may have and read +19 over the wall at stop 11. The body keeps WALK_OBJ_CEIL.
    if ( vFeatherRecess > 0.01 ) walkCeil = 1.0;
    #endif
    reflectedLight.indirectSpecular = min( reflectedLight.indirectSpecular, walkEvenLevel * walkCeil );
    #ifdef WALK_FEATHERS
    reflectedLight.indirectSpecular *= 1.0 - .26*clamp( vFeatherRecess, 0.0, 3.5 );   // clamped: an edge sample can run past the vertex values
    #endif
  }
#endif
`;
  if (!C.aomap_fragment!.includes(AO_LINE)) throw Error('aomap_fragment changed: even-room AO clamp cannot apply');
  C.aomap_fragment = C.aomap_fragment!.replace(AO_LINE, AO_LINE + '\n\t' + AO_EVEN_GLSL + '\n\t' + AO_OFF_GLSL);
  C.aomap_fragment = C.aomap_fragment!.replace('reflectedLight.indirectDiffuse *= ambientOcclusion;',
    'reflectedLight.indirectDiffuse *= ambientOcclusion;\n\treflectedLight.directDiffuse *= mix( 1.0, ambientOcclusion, 0.35 );')
    .replace('reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );', `// a metal's thin trim (a 3 cm gold stile is under one lightmap texel) reads the bake's margin, not its own AO: let most of it go
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, mix( ambientOcclusion, 1.0, ( walkEnv.evenRoom > 0.0 && walkEnv.probeOn > 0.5 ) ? 0.2 : 0.75 * metalnessFactor ), material.roughness );
		float walkHorizon = clamp( 1.0 + dot( reflect( - geometryViewDir, geometryNormal ), nonPerturbedNormal ), 0.0, 1.0 );
		walkHorizon = ( walkEnv.evenRoom > 0.0 && walkEnv.probeOn > 0.5 ) ? 1.0 : walkHorizon * walkHorizon;
		#ifdef WALK_AUTHORED_ENV
		walkHorizon = 1.0;
		#endif
		reflectedLight.indirectSpecular *= walkHorizon;`);

  // Skinning and snapshotting move the same bind-space occlusion. Keep
  // direct sun, point lights, the cloth dye and the material itself intact.
  C.uv_pars_vertex += '\n#ifdef WALK_SELF\nattribute float walkCavity; varying float vWalkCavity;\n#endif\n';
  C.begin_vertex += '\n#ifdef WALK_SELF\nvWalkCavity = walkCavity;\n#endif\n';
  C.uv_pars_fragment += '\n#ifdef WALK_SELF\nvarying float vWalkCavity;\n#endif\n';
  C.aomap_fragment += /* glsl */`
#ifdef WALK_SELF
  float walkVisibility = 1.0 - WALK_SELF * vWalkCavity;
  reflectedLight.indirectDiffuse *= walkVisibility;
  reflectedLight.indirectSpecular *= walkVisibility;
#endif
`;

  // In the opaque HDR target alpha is spare (FinalPass always outputs 1). Zero
  // masks the hanging panels, including the unnamed embroidered screens with
  // sheen. The reserved low eighth keeps even a sunlit caster in the depth map.
  // Translucent particles and sky already have depthWrite:false.
  if (CONTACT.screen) C.opaque_fragment += /* glsl */`
#if defined( OPAQUE ) && !defined( STANDARD )
  // This includes the solid MeshBasic oil wicks and flame tips.
  gl_FragColor.a = 0.0;
#elif defined( STANDARD ) && defined( OPAQUE ) && !defined( USE_TRANSMISSION )
  #if defined( USE_SWAY ) || defined( USE_SHEEN ) || defined( WALK_CLOTH )
    gl_FragColor.a = 0.0;
  #else
    vec3 walkLum = vec3(0.2126, 0.7152, 0.0722);
    float walkIndirect = dot(reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular, walkLum);
    float walkShare = clamp(walkIndirect / max(dot(outgoingLight, walkLum), 1e-5), 0.0, 1.0);
    #ifdef USE_AOMAP
      walkShare *= saturate(ambientOcclusion);
    #endif
    gl_FragColor.a = 0.125 + 0.875 * walkShare;
    if (walkEnv.lampN > 0.5 && all(greaterThanEqual(vWalkWorld, walkEnv.keepMin))
        && all(lessThanEqual(vWalkWorld, walkEnv.keepMax))) gl_FragColor.a = 0.0;
  #endif
#endif
`;

  // ── cloth sway (USE_SWAY + attribute aSway): 0.3 Hz, a wave travelling along the run ──
  C.begin_vertex += /* glsl */`
#ifdef USE_SWAY
	transformed.z += aSway * SWAY_AMP * sin( walkEnv.time * 1.885 - position.x * 0.9 + SWAY_PHASE );
#endif
`;
  C.uv_pars_vertex += /* glsl */`
#ifdef USE_SWAY
	attribute float aSway;
#endif
`;

  C.color_fragment += '\nvec3 walkBaseColor = diffuseColor.rgb;\n';
  // ── wear ──
  C.color_fragment += /* glsl */`
#if defined( USE_WEAR ) && defined( USE_FOG )
	vec3 wearN = normalize( cross( dFdx( vFogWorld ), dFdy( vFogWorld ) ) );
	float wearUp = wearN.y;
	float wearH = vFogWorld.y - walkEnv.baseY;
	float wearN1 = walkNoise3( vFogWorld * 1.3 );
	float wearN2 = walkNoise3( vFogWorld * 0.17 + 7.1 );
	// value jitter: two scales, ±4 % combined
	diffuseColor.rgb *= 0.96 + 0.05 * wearN1 + 0.03 * wearN2;
	// grime at the ground line, on walls only
	float wearBand = ( 1.0 - smoothstep( 0.0, 0.42 + 0.25 * wearN2, wearH ) ) * ( 1.0 - abs( wearUp ) );
	diffuseColor.rgb *= 1.0 - 0.3 * wearBand * ( 0.7 + 0.3 * wearN1 );
	// dust on up-facing faces
	float wearDust = smoothstep( 0.6, 0.95, wearUp ) * step( 0.25, wearH );
	diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.04 + 0.012, wearDust * 0.6 );
	diffuseColor.rgb *= mix( 1.0, 0.8, walkEnv.wet );
#endif
#ifdef WALK_LOAF
    diffuseColor.rgb *= vCrust;
#endif
#ifdef WALK_FEATHERS
    diffuseColor.rgb *= 1.0 - .15*max(0.0,vFoldValley);
#endif
#ifdef WALK_SOCKET
    bool rearSocket = vWalkWorld.x < -34.74 * WALK_SOCKET;
    float socketU = rearSocket ? vWalkWorld.z + 5.0 * WALK_SOCKET : vWalkWorld.x + 35.0 * WALK_SOCKET;
    float socketCell = socketU / (0.75 * WALK_SOCKET);
    float socketSeed = vSocketOrigin.x < 0.0 ? walkHash3(vec3(vSocketOrigin,3.0))
      : walkHash3(vec3(floor(socketCell),sign(vWalkWorld.z),float(rearSocket)));
    vec3 socketPoint = vWalkWorld - vec3(vSocketOrigin.x,0.0,vSocketOrigin.y);
    float tarnish = 1.0-smoothstep(.0165*WALK_SOCKET,.033*WALK_SOCKET,vWalkWorld.y);
    if (vSocketOrigin.x < 0.0) diffuseColor.rgb *= mix(.76,1.0,smoothstep(.04,.18,vWalkWorld.y/WALK_SOCKET));
    diffuseColor.rgb = mix(diffuseColor.rgb*(.97+.06*socketSeed),vec3(.112,.098,.065),tarnish);
#endif
#ifdef WALK_LEAF
	// gold leaf and beaten gold, as code (round 6 P1-3): sheets about a cubit square, each only +-2.5 % in value (round 5's +-8 %,
	// doubled in the lit rooms, read as a checkerboard of tan squares), hairline seams 3 mm wide and 8 % darker, a slow mottle
	// and fine hammering. Value moves a few percent only; it must never make a pool or a band.
	vec3 leafN = abs( normalize( cross( dFdx( vWalkWorld ), dFdy( vWalkWorld ) ) ) );
	vec2 leafP = leafN.y > max( leafN.x, leafN.z ) ? vWalkWorld.xz : ( leafN.x > leafN.z ? vWalkWorld.zy : vWalkWorld.xy );
	vec2 leafC = leafP / 0.52;
	// (+ 0.5: a wall's own number is whole, and floor alone let it fall to either side from pixel to pixel: white grit on every gold wall)
	float leafSh = walkHash3( vec3( floor( leafC ), floor( dot( leafN, vec3( 1.0, 2.0, 3.0 ) ) + 0.5 ) ) );
	vec2 leafF = abs( fract( leafC ) - 0.5 );
	float leafFp = max( length( fwidth( vWalkWorld ) ), 1e-4 );
	// the seam is 1.5 mm; seen from further than a pixel's worth it widens to the pixel and keeps its mean darkening
	float leafSeamW = max( 0.003, 0.6 * leafFp );
	float leafSeam = ( 1.0 - smoothstep( 0.0, leafSeamW, ( 0.5 - max( leafF.x, leafF.y ) ) * 0.52 ) ) * min( 1.0, 0.003 / leafSeamW );
	// Continuous gold surfaces keep the hammering but show no seam, sheet tone or sheet roughness.
	#ifdef WALK_ONE_PIECE
	leafSeam = 0.0; leafSh = 0.5;
	#endif
	float leafHamFade = 1.0 - smoothstep( 0.01, 0.03, leafFp );
	float leafHam = mix( 0.5, walkNoise3( vWalkWorld * 46.0 ), leafHamFade );
	float leafMot = walkNoise3( vWalkWorld * 1.9 + 3.0 );
	// where the surface turns fast (a bevel, a lamp arm, a rail's roundover) the metal is burnished: smoother and 6 % brighter
	float leafCurv = length( fwidth( normalize( vNormal ) ) ) / leafFp;
	float leafWear = smoothstep( 5.0, 25.0, leafCurv );
	// Round 6 A2 (R1): gold is a conductor, so its life is in the normal and the roughness, not in its tone. Albedo varies by at most
	// +-4 % in all: the sheet +-2.5 %, a slow mottle +-1.5 %, the hammering and the beaten-sheet swell not at all (they are relief, above,
	// and roughness, below). Phase A took them as albedo (up to +-17 %), which painted the wall like a sponge.
	diffuseColor.rgb *= ( 1.0 + 0.05 * ( leafSh - 0.5 ) ) * ( 1.0 + 0.03 * ( leafMot - 0.5 ) ) * ( 1.0 - 0.08 * leafSeam );
    #ifdef WALK_SHEET_TONE
    diffuseColor.rgb *= 1.0 + WALK_SHEET_TONE*(leafSh-.5);
    #endif
    // Long fine strokes break across a burnished sheet. Fade subpixel spacing before minification.
    float strokeNoise = walkNoise3(vec3(leafP.x*7.0,leafP.y*185.0,leafSh*9.0));
    float scratch = smoothstep(.54,.84,strokeNoise)*(1.0-smoothstep(.002,.007,leafFp));
    #if defined( WALK_CAVITY ) || defined( WALK_LID_FLOOR )
    scratch = 0.0;   // on the chest's broad plates the strokes looked like the grain of wood
    #endif
    float leafDust = 0.0;
    #ifdef WALK_WALL_WEAR
    leafDust = (1.0-smoothstep(.0,.1335,vWalkWorld.y))* (1.0-leafN.y);
    float soot = 0.0;
    if (walkEnv.evenRoom == 0.0 && vWalkWorld.x > walkEnv.keepMax.x && vWalkWorld.x < walkEnv.lampMax.x && leafN.z > .65) {
      for(int i=0;i<${LAMP_MAX};i++){
        vec4 lamp=walkEnv.lamps[i];
        float dy=vWalkWorld.y-lamp.y;
        if(lamp.w>0.0 && lamp.z*vWalkWorld.z>0.0 && dy>0.0 && dy<.267){
          float dx=(vWalkWorld.x-lamp.x)/(.065+.25*dy);
          soot=max(soot,exp(-dx*dx)*sin(3.14159*dy/.267));
        }
      }
    }
    diffuseColor.rgb *= (1.0-.05*leafDust)*(1.0-.08*soot);
    #endif
    diffuseColor.rgb *= 1.0-.045*scratch;
	// outside the even sanctuary a wall of gold sits deeper at its foot and its head (contact and ceiling), so a lit room has
	// form; the even room (oracle, Most Holy Place) takes none of this: no height-dependent tone there, church rule
	if ( walkEnv.evenRoom <= 0.0 ) {
		float leafY = vWalkWorld.y - walkEnv.baseY;
		diffuseColor.rgb *= mix( 0.6, 1.0, smoothstep( 0.0, 2.0, leafY ) ) * mix( 1.0, 0.68, smoothstep( 1.8, 5.0, leafY ) );
	}
#endif
#ifdef WALK_TIMBER
	// decks and ceilings run fore-aft (x); walls along their length (posts stay horizontal until the ark is re-baked, P2-17)
	vec3 timN = abs( normalize( cross( dFdx( vWalkWorld ), dFdy( vWalkWorld ) ) ) );
	float timFp = max( length( fwidth( vWalkWorld ) ), 1e-4 );
	float timAlong, timAcross;
	if ( timN.y > max( timN.x, timN.z ) ) { timAlong = vWalkWorld.x; timAcross = vWalkWorld.z; }
	else { timAlong = timN.x > timN.z ? vWalkWorld.z : vWalkWorld.x; timAcross = vWalkWorld.y; }
	diffuseColor.rgb = walkPlanks( diffuseColor.rgb, timAlong, timAcross, timFp );
#endif
#if defined( USE_SEAMS ) && defined( USE_FOG )
	// sheet / strip seams every SEAM_PITCH metres along SEAM_AXIS (gold sheets each cubit; goat-hair strips each 4 cubits)
	float seamC = vFogWorld[ SEAM_AXIS ] / SEAM_PITCH;
	float seamD = abs( fract( seamC ) - 0.5 ) * SEAM_PITCH;
	float seamL = 1.0 - smoothstep( 0.0, SEAM_WIDTH, seamD );
	diffuseColor.rgb *= 1.0 - 0.32 * seamL;
#endif
#if defined( USE_HULL ) && defined( USE_FOG )
	#ifndef HULL_PITCH_K
		#define HULL_PITCH_K 0.6
	#endif
	#ifndef HULL_PITCH
		#define HULL_PITCH vec3( 0.11, 0.072, 0.045 )
	#endif
	// Gopher-wood planking, pitched (spec §2.7): strakes HULL_PLANK high with butt joints staggered per strake, trenail dots
	// at the frame lines, and pitch that behaves like pitch — glossy runs and drips below the seams, matte where thin, bare
	// wood at 10–15 %.
	vec3 hN = normalize( cross( dFdx( vFogWorld ), dFdy( vFogWorld ) ) );
	float hU = abs( hN.z ) > abs( hN.x ) ? vFogWorld.x : vFogWorld.z;
	float hRow = floor( vFogWorld.y / HULL_PLANK ), hRowF = fract( vFogWorld.y / HULL_PLANK );
	float hSeamH = 1.0 - smoothstep( 0.0, 0.01, min( hRowF, 1.0 - hRowF ) * HULL_PLANK );
	float hJ = fract( ( hU + walkHash3( vec3( hRow, 3.0, 7.0 ) ) * 6.0 ) / 5.4 );
	float hSeamV = 1.0 - smoothstep( 0.0, 0.008, min( hJ, 1.0 - hJ ) * 5.4 );
	float hStreak = walkNoise3( vec3( hU * 2.6, vFogWorld.y * 0.12, 1.3 ) ) * 0.65 + walkNoise3( vec3( hU * 9.0, vFogWorld.y * 0.35, 2.0 ) ) * 0.35;
	float hDrip = ( 1.0 - smoothstep( 0.0, 0.7, hRowF ) ) * walkNoise3( vec3( hU * 9.0, hRow, 1.0 ) );
	float hPitch = smoothstep( 0.2, 0.34, hStreak + hDrip * 0.25 );
	vec2 hT = vec2( ( fract( hU / 2.225 + 0.5 ) - 0.5 ) * 2.225, ( hRowF - 0.5 ) * HULL_PLANK );
	float hNail = 1.0 - smoothstep( 0.012, 0.02, length( hT ) );
	diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.9 + 0.2 * walkHash3( vec3( hRow, floor( ( hU + walkHash3( vec3( hRow, 3.0, 7.0 ) ) * 6.0 ) / 5.4 ), 5.0 ) ) ), HULL_PITCH * ( 0.7 + 0.6 * hStreak ), hPitch * HULL_PITCH_K );
	diffuseColor.rgb *= ( 1.0 - 0.55 * max( hSeamH, hSeamV ) ) * ( 1.0 - 0.35 * hNail );
	// round 6 P1-8: the underside of the covering (a face looking down, seen from the deck) is deck-head planking, not the pitched
	// strakes of the hull and not the library map's white weathering: planks fore-aft, one cubit wide, the floor's world-space scale
	float hCeil = smoothstep( -0.35, -0.6, hN.y );
	diffuseColor.rgb = mix( diffuseColor.rgb, walkPlanks( vec3( 0.082, 0.056, 0.034 ), vFogWorld.x, vFogWorld.z, max( length( fwidth( vFogWorld ) ), 1e-4 ) ), hCeil );
#endif
#if defined( USE_SKINS ) && defined( USE_FOG )
	// individual hides: cell outlines with a stitched seam (rams' skins, the outer covering)
	vec2 skP = vec2( vFogWorld.x, vFogWorld.y + vFogWorld.z ) / SKIN_SIZE;
	vec2 skI = floor( skP ); vec2 skF = fract( skP );
	float skD1 = 9.0, skD2 = 9.0; float skId = 0.0;
	for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) {
		vec2 o = vec2( float( i ), float( j ) );
		vec2 h = vec2( walkHash3( vec3( skI + o, 1.0 ) ), walkHash3( vec3( skI + o, 2.0 ) ) );
		vec2 r = o + 0.15 + 0.7 * h - skF;
		float d = dot( r, r );
		if ( d < skD1 ) { skD2 = skD1; skD1 = d; skId = h.x; } else if ( d < skD2 ) skD2 = d;
	}
	float skEdge = sqrt( skD2 ) - sqrt( skD1 );
	float skSeam = 1.0 - smoothstep( 0.0, 0.035, skEdge );
	float stitch = step( 0.5, fract( ( skP.x + skP.y ) * 9.0 ) ) * ( 1.0 - smoothstep( 0.035, 0.07, skEdge ) ) * smoothstep( 0.02, 0.035, skEdge );
	diffuseColor.rgb *= ( 0.9 + 0.2 * skId ) * ( 1.0 - 0.45 * skSeam ) * ( 1.0 - 0.25 * stitch );
#endif
`;
  C.color_fragment += '\ndiffuseColor.rgb = mix(walkBaseColor, diffuseColor.rgb, walkEnv.detailWear);\n';
  C.roughnessmap_fragment += /* glsl */`
#ifdef WALK_SOCKET
    roughnessFactor = mix(.38,.55,socketSeed) + .2*tarnish;
#endif
#ifdef WALK_LEAF
	// per sheet +-0.06, hammering +-0.07 (round 6 A2: the surface's life is here and in the normal), seams +0.2, burnished edges toward 0.16
	#ifndef WALK_SHEET_ROUGH
		#define WALK_SHEET_ROUGH 0.12
	#endif
	roughnessFactor = clamp( roughnessFactor + ( walkEnv.evenRoom > 0.0 ? 0.03 : 0.14 ) * ( leafHam - 0.5 ) + WALK_SHEET_ROUGH * ( leafSh - 0.5 ) + 0.2 * leafSeam, 0.14, 0.9 );
	roughnessFactor = mix( roughnessFactor, 0.16, leafWear );
    #ifdef WALK_FINISH_MIN
    roughnessFactor = clamp(roughnessFactor - .045*scratch, WALK_FINISH_MIN, WALK_FINISH_MAX);
    #ifdef WALK_GROUND
    float wornPath = 1.0-smoothstep(.35,1.05,abs(vWalkWorld.z+.12*sin(vWalkWorld.x)));
    roughnessFactor -= .08*wornPath;
    #endif
    roughnessFactor += .15*leafDust;
    #endif
#endif
#if defined( USE_WEAR ) && defined( USE_FOG )
	roughnessFactor = clamp( roughnessFactor + 0.1 * wearBand + 0.15 * wearDust - 0.25 * walkEnv.wet, 0.25, 1.0 );
#endif
#if defined( USE_SEAMS ) && defined( USE_FOG )
	roughnessFactor = clamp( roughnessFactor + 0.25 * seamL, 0.25, 1.0 );
#endif
#if defined( USE_HULL ) && defined( USE_FOG )
	roughnessFactor = clamp( mix( 0.78, mix( 0.5, 0.25, smoothstep( 0.45, 0.7, hStreak ) ), hPitch ), 0.25, 1.0 );
	roughnessFactor = mix( roughnessFactor, 0.9, hCeil );   // deck-head planks: matte, no specular streaks
#endif
#ifdef WALK_FEATHERS
if (vFoldValley >= 0.0) roughnessFactor = mix(.45,.58,vFoldValley);
#endif
#ifdef WALK_CAST_BOWL
roughnessFactor=clamp(roughnessFactor,WALK_ROUGH_MIN,WALK_ROUGH_MAX);
#endif
roughnessFactor = mix(roughness, roughnessFactor, walkEnv.detailWear);
`;

  // QA: the sun's visibility as the shader sees it, written raw (no fog, no lighting) when walkEnv.debug == 1
  C.dithering_fragment = C.dithering_fragment! + /* glsl */`
#ifdef WALK_SUNVIS
	if ( walkEnv.debug > 0.5 ) gl_FragColor = vec4( vec3( walkSunVis ), 1.0 );
#endif
`;
}
