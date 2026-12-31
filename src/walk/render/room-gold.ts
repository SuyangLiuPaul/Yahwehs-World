// What the sanctuary's gold reflects: the room it stands in (owner's ruling 2026-12-22). Until now every gold wall reflected one gradient by
// elevation and, in the two inner rooms, one flat constant; metal that reflects nothing reads as yellow plaster. Here the reflected ray is
// followed to the room's own box (the probe's box: walls, floor, ceiling) and takes the level of the surface it meets: gold boards, dark floor,
// the covering above, the veil at the end. The corners between those surfaces blur with roughness, as a beaten sheet blurs them.
//
// CHURCH RULE, as arithmetic: this is a share of the level the room's own wall is seen at, never more than ROOM_GOLD_MAX of it. There is no lamp,
// no sun, no source and no spot in it, nothing stands in for light coming from the ark, and nothing in it knows where the ark is. The mirror below
// is held to the GLSL and to that cap by tests/gallery/walk-room-gold.test.ts, and the pictures by scripts/measure-mhp-evenness.py.
import * as THREE from 'three';
import { METAL } from './interior-env.ts';

export const ROOM_GOLD_MAX = 1.00;
/** Shares of the wall's level, by surface: the floor, the ceiling, the west end (x min) and the east end (x max); `joint`: the pitch of the boards or
 *  panels along the side walls in metres (their joints darken the reflection), 0 for none. */
export interface RoomGold { floor: number; ceiling: number; west: number; east: number; joint: number }
export const ROOM_GOLD_DEFAULT: RoomGold = { floor: .30, ceiling: .45, west: 1, east: 1, joint: 0 };

// The two inner rooms (12-31). The gold there had been held to one level, 0.94 of the horizon with 0.075 of the reflection on it, and it read as ochre
// plaster. All the gold in them, walls, chest, cover and figures, now mirrors the room's own box at its full range. What a sheet sees twice over it
// sees through gold, so a darker reflection is a deeper colour. INNER_LEVEL raises walls and objects alike and keeps the room as bright as it was.
export const ROOM_GOLD_GLSL = /* glsl */`
#ifdef WALK_AUTHORED_ENV
float walkRoomGold( vec3 p, vec3 r, float rough ) {
	vec3 lo = walkEnv.probeMin, hi = walkEnv.probeMax, s = step( 0.0, r );
	// Near an edge a displacement of a few mm used to flip the reflected
    // face. Give the ray origin a roughness-dependent margin.
    float blurAngle = smoothstep( 0.15, 0.50, rough );
    vec3 edge = ( hi - lo ) * mix( ${METAL.cornerBlur[0]}, ${METAL.cornerBlur[1]}, blurAngle );
    p = clamp( p, lo + edge, hi - edge );
	vec3 t = max( ( mix( lo, hi, s ) - p ) / ( r + ( s * 2.0 - 1.0 ) * 1e-4 ), vec3( 0.02 ) );
	float tm = min( t.x, min( t.y, t.z ) );
	vec3 w = pow( tm / t, vec3( mix( 3.5, 1.65, blurAngle ) ) );
	w /= w.x + w.y + w.z;
	vec3 hit = p + r * tm;
	float h = clamp( ( hit.y - lo.y ) / ( hi.y - lo.y ), 0.0, 1.0 );
	float wall = mix( 0.78, ${ROOM_GOLD_MAX.toFixed(2)}, smoothstep( 0.0, 0.6, h ) ) * ( 1.0 - 0.20 * smoothstep( 0.8, 1.0, h ) );
	float side = wall;
	if ( walkEnv.goldJoint > 0.0 && walkEnv.evenRoom <= 0.0 ) {   // in an inner room a joint seen in dimpled gold broke up into blots
		float e = ( 0.5 - abs( fract( ( hit.x - lo.x ) / walkEnv.goldJoint ) - 0.5 ) ) * walkEnv.goldJoint;
		float blur = max( 0.05, rough * tm * 0.45 );
		side *= 1.0 - 0.30 * min( 1.0, 0.07 / blur ) * ( 1.0 - smoothstep( 0.0, blur, e ) );
	}
	// The curtain and entrance return less than the surrounding end wall.
    // Blur both edges over the cone width as the ray travels.
    float end = mix( walkEnv.goldRoom.z, walkEnv.goldRoom.w, s.x );
    float across = abs( ( hit.z - lo.z ) / ( hi.z - lo.z ) - 0.5 );
    float spread = min( 0.36, 0.045 + rough * tm * 0.44 / ( hi.z - lo.z ) );
    float opening = ( 1.0 - smoothstep( 0.16 - spread, 0.16 + spread, across ) )
                  * ( 1.0 - smoothstep( 0.54 - spread, 0.54 + spread, h ) );
    // An inner room's end is one surface, the veil or the doors, all of it.
    if ( walkEnv.evenRoom > 0.0 ) opening = 0.0;
    end *= 1.0 - ${METAL.curtain} * opening * ( 1.0 - smoothstep( 0.85, 1.0, end ) );
    float lv = w.x * wall * end + w.y * mix( walkEnv.goldRoom.x, walkEnv.goldRoom.y, s.y ) + w.z * side;
    return min( lv, ${ROOM_GOLD_MAX.toFixed(2)} );
}
vec3 walkInnerGold( vec3 p, vec3 r, float rough ) {
	float lv = walkRoomGold( p, r, max( rough, 0.34 ) );
	#ifdef WALK_EVEN_PLANE
	lv = mix( ${METAL.innerWall[0].toFixed(2)}, lv, ${METAL.innerWall[1].toFixed(2)} );
	// In a corner two gold walls mirror each other and nothing else, and the corner behind the chest stood out like a lit place: there each holds the
	// other back, in every corner of the room alike.
	vec2 side = min( p.xz - walkEnv.probeMin.xz, walkEnv.probeMax.xz - p.xz );
	lv *= 1.0 - ${METAL.innerWall[2].toFixed(2)} * ( 1.0 - smoothstep( 0.0, 0.32 * ( walkEnv.probeMax.z - walkEnv.probeMin.z ), max( side.x, side.y ) ) );
	#elif defined( WALK_SOCKET )
	lv *= 0.55;
	#elif defined( WALK_CAVITY )
	lv = mix( 0.72, lv, 0.78 );   // a chest's front mirrors the deep-toned floor before it: at the full range it was brown
	#endif
	#ifdef WALK_EVEN_PLANE
	float deep = 1.0;
	#else
	float deep = 0.44 + 0.56 * smoothstep( 0.28, 0.80, lv );   // cast and beaten pieces are seen whole, deep folds and bright edges together
	#endif
	return ${METAL.innerLevel.toFixed(2)} * pow( lv, ${METAL.innerContrast.toFixed(2)} ) * deep * mix( vec3( 1.03, 0.90, 0.60 ), vec3( 1.0, 0.98, 0.86 ), smoothstep( 0.30, 0.95, lv ) );
}
#endif
`;

const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** CPU mirror of walkRoomGold (tests): the share of the wall's level that gold at p, reflecting along r (unit), is seen at. */
export function roomGoldLevel(p: THREE.Vector3, r: THREE.Vector3, rough: number, box: THREE.Box3, g: RoomGold): number {
  const blurAngle = ss(.15, .5, rough);
  const edge = box.getSize(new THREE.Vector3()).multiplyScalar(mix(...METAL.cornerBlur, blurAngle));
  const q = p.clone().clamp(box.min.clone().add(edge), box.max.clone().sub(edge));
  const t = (['x', 'y', 'z'] as const).map((k) => Math.max(((r[k] >= 0 ? box.max[k] : box.min[k]) - q[k]) / (r[k] + (r[k] >= 0 ? 1e-4 : -1e-4)), .02));
  const tm = Math.min(...t), k = mix(3.5, 1.65, blurAngle);
  const w = t.map((v) => (tm / v) ** k), sum = w[0]! + w[1]! + w[2]!;
  const hit = q.clone().addScaledVector(r, tm), h = Math.min(Math.max((hit.y - box.min.y) / (box.max.y - box.min.y), 0), 1);
  const wall = mix(.78, ROOM_GOLD_MAX, ss(0, .6, h)) * (1 - .2 * ss(.8, 1, h));
  let side = wall;
  if (g.joint > 0) {
    const f = (hit.x - box.min.x) / g.joint, e = (.5 - Math.abs(f - Math.floor(f) - .5)) * g.joint, blur = Math.max(.05, rough * tm * .45);
    side *= 1 - .30 * Math.min(1, .07 / blur) * (1 - ss(0, blur, e));
  }
  let end = r.x >= 0 ? g.east : g.west;
  const width = box.max.z - box.min.z, across = Math.abs((hit.z - box.min.z) / width - .5);
  const spread = Math.min(.36, .045 + rough * tm * .44 / width);
  const opening = (1 - ss(.16 - spread, .16 + spread, across)) * (1 - ss(.54 - spread, .54 + spread, h));
  end *= 1 - METAL.curtain * opening * (1 - ss(.85, 1, end));
  const lv = (w[0]! * wall * end + w[1]! * (r.y >= 0 ? g.ceiling : g.floor) + w[2]! * side) / sum;
  return Math.min(lv, ROOM_GOLD_MAX);
}

// Sheet coordinates, curvature and projected pixel size come from WALK_LEAF.
// The gradient of one shallow dent per sheet is analytic. Differentiating a
// discontinuous height field across the joint made sparkles at grazing angles.
export const PLATE_GLSL = /* glsl */`
#ifdef WALK_WALL_WEAR
  // Save the actual relief, independent of the high-frequency hammer.
  // mapN and tbn are already sampled by r185's tangent-space normal chunk.
  vec3 backing = nonPerturbedNormal;
  #if defined(WALK_CARVED) && defined(USE_NORMALMAP_TANGENTSPACE)
    backing = normalize(tbn * mapN);
    float cut = smoothstep(.0004, .035, dot(mapN.xy, mapN.xy)) * walkEnv.detailWear;
  #endif
  normal = normalize(mix(backing, normal, ${METAL.fineRelief} * (walkEnv.evenRoom > 0.0 ? .6 : 1.0)));
  // The sheets are worked the same in the inner rooms: a dent moves a reflection and adds none.
  if (walkEnv.probeOn > .5) {
    vec2 sheetUV = fract(leafC);
    vec2 centre = vec2(.28) + .44 * fract(vec2(7.31, 13.7) * leafSh);
    vec2 offset = (sheetUV - centre) * 2.6;
    float bowl = max(0.0, 1.0 - dot(offset, offset));
    vec2 slope = ${METAL.dent} * offset * bowl * bowl * (1.0 + leafSh);
    vec2 joint = sheetUV * .52;
    vec2 lip = 1.0 - smoothstep(vec2(.001), vec2(.012), joint);
    slope -= ${METAL.lap} * lip * (1.0 - smoothstep(.004, .014, leafFp));
    float worked = max(lip.x, lip.y) * min(1.0, .006 / leafFp);
    #ifndef WALK_SMALL_METAL
      // Small fastener heads on the overlap, illustrative (2 Chr 3:9
      // gives the weight of the nails, not their placement).
      vec2 stud = vec2(joint.x - .016, abs(joint.y - .26) - .224);
      float radius = ${METAL.nailRadius};
      float head = (1.0 - smoothstep(radius - min(radius, leafFp), radius + leafFp, length(stud)))
                 * (1.0 - smoothstep(radius, 3.0 * radius, leafFp));
      slope += .28 * head * stud / radius;
      worked = max(worked, head);
    #endif
    vec2 tilt = ${METAL.plateTilt} * (fract(centre * vec2(23.1, 11.3)) * 2.0 - 1.0);
    slope = (slope + tilt) * walkEnv.detailNormals;
    vec3 delta = leafN.y > max(leafN.x, leafN.z) ? vec3(slope.x, 0, slope.y)
               : leafN.x > leafN.z ? vec3(0, slope.y, slope.x) : vec3(slope, 0);
    normal = normalize(normal + mat3(viewMatrix) * delta);
    // Keep the low-frequency differences between plates. Feeding each
    // dimple's full roughness back into the cone makes its boundary crawl.
    // Seen from an arm's length the dimples' own roughness was grit on the metal: the inner rooms take a quarter of it.
    float plateRough = roughnessFactor - (walkEnv.evenRoom > 0.0 ? .02 : .11) * (leafHam - .5)
                     + .12 * (leafSh - .5) - (walkEnv.evenRoom > 0.0 ? .04 : .09) * bowl - .17 * worked;
    roughnessFactor = mix(roughnessFactor, clamp(plateRough, ${METAL.plateRange[0]}, ${METAL.plateRange[1]}),
                          walkEnv.detailWear);
  }
#endif
`;
