// What the sanctuary's gold reflects: the room it stands in (owner's ruling 2026-12-22). Until now every gold wall reflected one gradient by
// elevation and, in the two inner rooms, one flat constant; metal that reflects nothing reads as yellow plaster. Here the reflected ray is
// followed to the room's own box (the probe's box: walls, floor, ceiling) and takes the level of the surface it meets: gold boards, dark floor,
// the covering above, the veil at the end. The corners between those surfaces blur with roughness, as a beaten sheet blurs them.
//
// CHURCH RULE, as arithmetic: this is a share of the level the room's own wall is seen at, never more than ROOM_GOLD_MAX of it. There is no lamp,
// no sun, no source and no spot in it, nothing stands in for light coming from the ark, and nothing in it knows where the ark is. The mirror below
// is held to the GLSL and to that cap by tests/gallery/walk-room-gold.test.ts, and the pictures by scripts/measure-mhp-evenness.py.
import * as THREE from 'three';

export const ROOM_GOLD_MAX = 1.06;
/** Shares of the wall's level, by surface: the floor, the ceiling, the west end (x min) and the east end (x max); `joint`: the pitch of the boards or
 *  panels along the side walls in metres (their joints darken the reflection), 0 for none. */
export interface RoomGold { floor: number; ceiling: number; west: number; east: number; joint: number }
export const ROOM_GOLD_DEFAULT: RoomGold = { floor: .30, ceiling: .45, west: 1, east: 1, joint: 0 };

export const ROOM_GOLD_GLSL = /* glsl */`
float walkRoomGold( vec3 p, vec3 r, float rough ) {
	vec3 lo = walkEnv.probeMin, hi = walkEnv.probeMax, s = step( 0.0, r );
	p = clamp( p, lo + 0.02, hi - 0.02 );
	vec3 t = max( ( mix( lo, hi, s ) - p ) / ( r + ( s * 2.0 - 1.0 ) * 1e-4 ), vec3( 0.02 ) );
	float tm = min( t.x, min( t.y, t.z ) );
	vec3 w = pow( tm / t, vec3( mix( 4.5, 2.0, smoothstep( 0.15, 0.50, rough ) ) ) );
	w /= w.x + w.y + w.z;
	vec3 hit = p + r * tm;
	float h = clamp( ( hit.y - lo.y ) / ( hi.y - lo.y ), 0.0, 1.0 );
	float wall = mix( 0.78, ${ROOM_GOLD_MAX.toFixed(2)}, smoothstep( 0.0, 0.6, h ) ) * ( 1.0 - 0.20 * smoothstep( 0.8, 1.0, h ) );
	float side = wall;
	if ( walkEnv.goldJoint > 0.0 ) {
		float e = ( 0.5 - abs( fract( ( hit.x - lo.x ) / walkEnv.goldJoint ) - 0.5 ) ) * walkEnv.goldJoint;
		float blur = max( 0.05, rough * tm * 0.45 );
		side *= 1.0 - 0.30 * min( 1.0, 0.07 / blur ) * ( 1.0 - smoothstep( 0.0, blur, e ) );
	}
	float lv = w.x * wall * mix( walkEnv.goldRoom.z, walkEnv.goldRoom.w, s.x ) + w.y * mix( walkEnv.goldRoom.x, walkEnv.goldRoom.y, s.y ) + w.z * side;
	return min( lv, ${ROOM_GOLD_MAX.toFixed(2)} );
}
`;

const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** CPU mirror of walkRoomGold (tests): the share of the wall's level that gold at p, reflecting along r (unit), is seen at. */
export function roomGoldLevel(p: THREE.Vector3, r: THREE.Vector3, rough: number, box: THREE.Box3, g: RoomGold): number {
  const q = p.clone().clamp(box.min.clone().addScalar(.02), box.max.clone().addScalar(-.02));
  const t = (['x', 'y', 'z'] as const).map((k) => Math.max(((r[k] >= 0 ? box.max[k] : box.min[k]) - q[k]) / (r[k] + (r[k] >= 0 ? 1e-4 : -1e-4)), .02));
  const tm = Math.min(...t), k = mix(4.5, 2, ss(.15, .5, rough));
  const w = t.map((v) => (tm / v) ** k), sum = w[0]! + w[1]! + w[2]!;
  const hit = q.clone().addScaledVector(r, tm), h = Math.min(Math.max((hit.y - box.min.y) / (box.max.y - box.min.y), 0), 1);
  const wall = mix(.78, ROOM_GOLD_MAX, ss(0, .6, h)) * (1 - .2 * ss(.8, 1, h));
  let side = wall;
  if (g.joint > 0) {
    const f = (hit.x - box.min.x) / g.joint, e = (.5 - Math.abs(f - Math.floor(f) - .5)) * g.joint, blur = Math.max(.05, rough * tm * .45);
    side *= 1 - .30 * Math.min(1, .07 / blur) * (1 - ss(0, blur, e));
  }
  return Math.min((w[0]! * wall * (r.x >= 0 ? g.east : g.west) + w[1]! * (r.y >= 0 ? g.ceiling : g.floor) + w[2]! * side) / sum, ROOM_GOLD_MAX);
}
