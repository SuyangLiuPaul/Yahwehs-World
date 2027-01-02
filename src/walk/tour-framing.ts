// Subject envelopes, in the builders' cubits. These describe the named furnishing or architectural span,
// independently of viewport/camera; tests project all eight corners through the same camera used by the tour.
import * as THREE from 'three';
import type { Stop, Tour } from './tour.ts';
import { EZEKIEL_PHONE, EZEKIEL_SUBJECTS } from './ezekiel-views.ts';
import { NEW_JERUSALEM_PHONE, NEW_JERUSALEM_SUBJECTS } from './new-jerusalem-views.ts';
import { JERICHO_PHONE, JERICHO_SUBJECTS } from './jericho-views.ts';
import { SINAI_PHONE, SINAI_SUBJECTS } from './sinai-views.ts';
export type WalkName = 'tabernacle' | 'temple' | 'ark' | 'palace' | 'nehemiah' | 'herod' | 'jericho' | 'sinai' | 'ezekiel' | 'crossing' | 'babylon' | 'capernaum' | 'bethlehem' | 'egypt' | 'voyage' | 'new-jerusalem';
type Envelope = readonly [number, number, number, number, number, number]; // centre x, y, z; width, height, depth
export const SUBJECTS: Record<Exclude<WalkName, 'crossing' | 'babylon' | 'capernaum' | 'bethlehem' | 'egypt' | 'voyage'>, readonly Envelope[]> & { crossing?: readonly Envelope[]; babylon?: readonly Envelope[]; capernaum?: readonly Envelope[]; bethlehem?: readonly Envelope[]; egypt?: readonly Envelope[]; voyage?: readonly Envelope[] } = {
  sinai: SINAI_SUBJECTS,
  tabernacle: [
    [0,2.5,0,100,5,50], [-20,5,0,30,10,10], [50,2.5,0,1,5,20], [28,1.5,0,5,3,5],
    [28,1.5,0,5,3,5], [14,1,0,2.6,2,2.6], [-5,5,0,0.5,10,10],
    [-15,1.7,-3,2,3.4,1], [-15,0.9,3,2,1.8,1], [-22.8,1,0,1,2,1],
    [-25,5,0,0.5,10,10], [-30,1.4,0,2.5,2.8,1.5],
  ],
  temple: [
    [0,15,0,144,30,76], [35.5,15,0,20,30,25], [44,11.5,0,6,23,18], [61,5,0,20,10,20],
    [42,3.5,-24,11,7,11], [30,5.5,0,1,11,8], [-3,1.8,-7.2,2.5,3.6,1.5],
    [13,1,7.6,2,2,1.5], [-7.4,1,0,1,2,1], [-10,5,0,0.5,10,4],
    [-23,5,0,8,10,20], [0,15,0,76,30,36], [0,15,0,76,30,36],
  ],
  ark: [
    [0,15,0,300,30,50], [-30,15,-25,240,30,2], [0,5,-25,7,10,1],
    [22,3,0,24,5,14], [-60,3,0,40,5,14], [-94,2.5,13,16,4,10], [-34,3,-13,14,5,10],
    [90,13,-8,24,5,14], [85,13,0,35,5,14], [13,13,0,28,5,12],
    [-90,13,-8,24,5,14], [-85,23,0,35,5,14], [-34,24,-8,14,6,1],
    [40,27.3,-9.2,6,5,5], [0,15,0,300,30,50],
  ],
  palace: [
    [0,15,0,180,30,250], [0,6,-120,24,12,2], [0,15,-95,100,30,2],
    [-15,12,-70,35,22,28], [-10,22,-46,25,14,1], [-18,6.5,-82,10,10,8],
    [-20,10,-70,20,16,16], [0,11,-12,40,22,24], [0,10,26,26,18,16],
    [0,11,36,20,18,10], [0,7,36,12,10,9], [-47,5,70,14,10,2],
    [0,23,222,76,38,90],
  ],
  // Absolute builder cubits, rounded outward from nehemiahPlan(): gate floor/top, wallTop,
  // square.level + podium.h, and temple.level + podium + naveH (51.70 + 3.5 + 56.5).
  nehemiah: [
    [0,55,10,460,130,700], [150,41.5,340,42,18,18], [60,29,344,70,38,28], [-95,17,340,30,15,18],
    [-208,50,110,16,16,38], [-217,36,92,18,20,18], [-205,38,-30,16,10,30],
    [-140,30,-180,35,24,90], [-15,13,-320,76,22,12], [60,15,-282,12,16,24],
    [55,34,-15,22,22,70], [62,34,32,20,10,28], [189.5,53,318,12,16,30], [129,82,250,98,64,70],
  ],
  // Herod's temple: +z is south in this one walk (herod-compass.ts)
  herod: [
    [20,40,30,300,100,290], [-46,2,347,44,18,4], [-40,20,313.5,60,40,24], [-128,7,286,44,14,8],
    [276.5,10,40,16,18,50], [199.5,3.4,-9,4,7,16], [168,19,0,8,34,32], [66,17,0,70,30,60],
    [88,6,51,20,6,5], [30,18,0,12,32,36], [-20,12,14,32,14,30], [-53,58,0,12,112,104],
    [-98,19,0,24,12,16], [-113.4,19.5,0,1,12,14], [-124,17.5,0,16,9,16], [-185,14,-140,40,28,34],
    [190,5,346,130,40,6], [-10,16,30,120,170,420],
  ],
  jericho: JERICHO_SUBJECTS,
  ezekiel: EZEKIEL_SUBJECTS,
  'new-jerusalem': NEW_JERUSALEM_SUBJECTS,
};
export function subjectBox(walk: WalkName, index: number, _stop: Stop, aspect = 1): THREE.Box3 {
  const e = phoneStop(walk, index, aspect)?.box ?? SUBJECTS[walk]?.[index];
  if (!e) throw Error(`No subject envelope: ${walk} ${index}`);
  const [x,y,z,w,h,d] = e;
  return new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x,y,z), new THREE.Vector3(w,h,d));
}
export function corners(box: THREE.Box3): THREE.Vector3[] {
  return [0,1,2,3,4,5,6,7].map(i => new THREE.Vector3(i&1 ? box.max.x : box.min.x, i&2 ? box.max.y : box.min.y, i&4 ? box.max.z : box.min.z));
}
// W11, W12: a phone's narrow frame showed eight stops without the thing their title names: no ramp, no window, no gate (the camera stood
// on the gate). Here a phone has a camera of its own: where it stands, what it looks at (box, whose centre is the middle of the frame, so
// it reaches down over the ground before the subject: the panel covers that part) and its field of view at 380 x 714. Tablets (aspect .7
// and up) and desktops keep theirs.
const PHONE_ASPECT = 0.7;
interface PhoneStop { x:number; y:number; z:number; fov:number; /** more than 78 degrees, where a tall phone needs it */ widest?: number; box:Envelope }
const PHONE: Partial<Record<WalkName,Record<number,PhoneStop>>> = {
  ark: {
    2:{x:7,y:1.1,z:-66,fov:48,box:[0,.2,-26,8,18,8]},                       // from the yard: the door, its leaf and the whole gangway
    7:{x:147.5,y:14.4,z:4,fov:72,box:[126,7,-1,8,14,6.4]},                  // the landing, at the end of the rail: down onto the ramp
    8:{x:145.6,y:14.2,z:-1.5,fov:74,box:[122,7,0,8,16,6.4]},                // the head of the stairwell: the ramp, and the deck it comes up to
    10:{x:-147,y:14.4,z:-7.5,fov:72,box:[-126,14.6,.2,8,14,6.4]},           // beside the foot of the aft ramp
    13:{x:38,y:24.2,z:0,fov:62,box:[40,27.5,-9,4,5,4.5]},                   // up into the open hatch in the roof
  },
  sinai: SINAI_PHONE,
  nehemiah: {
    6:{x:-262,y:14,z:-22,fov:60,box:[-210,22,0,16,30,24]},                  // on the ground outside the Valley Gate
    8:{x:-66,y:8.5,z:-366,fov:60,box:[-45,10,-325,24,22,10]},              // on the ground outside the Dung Gate
    12:{x:240,y:62,z:-40,fov:60,box:[166,40,150,80,90,100]},                // over the Kidron, the one side both gates are seen from
  },
  jericho: JERICHO_PHONE,
  ezekiel: EZEKIEL_PHONE,
  'new-jerusalem': NEW_JERUSALEM_PHONE,
};
/** Stops a phone comes to by a cut: from outside the Valley Gate up onto the wall, and from the wall out before the Dung Gate, the way leads
 *  through the wall. */
const PHONE_CUT: Partial<Record<WalkName, readonly number[]>> = { nehemiah: [7, 8] };
function phoneStop(walk: WalkName, index: number, aspect: number): PhoneStop | undefined { return aspect<PHONE_ASPECT ? PHONE[walk]?.[index] : undefined; }
/** A phone narrower than 380 x 714 widens the field of view until the same width is in the frame. */
function phoneFov(fov: number, aspect: number, widest = 78) { return Math.min(widest, THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(fov/2))*Math.max(1,380/714/aspect)))); }
/** Out of doors: wide for the mountain, close for the tablets. */
const WIDE: Partial<Record<WalkName, readonly number[]>> = { sinai: [62, 50, 62, 50, 58, 44, 56, 40], 'new-jerusalem': [40] };
/** A walk that brings its own cameras (crossing-views.ts, babylon-views.ts, capernaum-views.ts), so that the other walks need not load them. */
export function bringFraming(walk: 'crossing' | 'babylon' | 'capernaum' | 'bethlehem' | 'egypt' | 'voyage', subjects: readonly Envelope[], phone: Record<number, PhoneStop>, wide: readonly number[]) { SUBJECTS[walk] = subjects; PHONE[walk] = phone; WIDE[walk] = wide; }
export const FRAME_MARGIN = 0.88; // 6% at each edge: leaves room for the tour's 0.22 m parallax and breathing.
export function tourFov(aspect: number, walk: WalkName, index: number) {
  const phone = phoneStop(walk, index, aspect);
  if (phone) return phoneFov(phone.fov, aspect, phone.widest);
  const inside = walk === 'tabernacle' ? index>=7 : walk === 'temple' ? index>=6 && index<=10 : walk === 'ark' ? index>=3 && index<=13 : walk === 'palace' ? index>=3 && index<=10 : walk === 'herod' ? index>=12 && index<=14 : walk === 'ezekiel' ? index===2 || index===7 || index===8 : false;
  if (WIDE[walk]) return WIDE[walk]![index] ?? 50;
  // round 6 P1-5: the veil seen from the door in a portrait frame needs the room's side walls (>= 30 % of the width) round it
  if (aspect<1 && walk==='tabernacle' && index===10) return 80;
  // round 6 A2 R3: the table seen from the door side toward the veil end, a 56 degree vertical field (it was a table against one wall)
  if (aspect<1 && walk==='tabernacle' && index===8) return 56;
  if (aspect<1 && walk==='temple' && index===10) return 96;   // round 6 step 15: both cherubim, seen across the oracle from its corner
  return aspect<1 && inside ? 66 : 50;
}
// REVIEW3 new 12: the portrait fit used to look along the long axis of wide subjects and crop them. These stops view their
// subject on the diagonal, or from the end, so its length runs into the depth of the frame rather than across it.
const PORTRAIT: Partial<Record<WalkName,Record<number,{x:number;z:number;y?:number;maxFov?:number}>>> = {
  tabernacle: { 7:{x:-8.5,z:3.2,y:2.1}, 8:{x:-10,z:1.2,y:2.2}, 10:{x:-7.5,z:0,y:2.3}, 0:{x:105,z:-72,y:32}, 1:{x:33,z:-27,y:18}, 2:{x:90,z:0,y:3.4} },   // 2: on the gate's axis: from beside it the curtain cut the altar's fire off (playtest 12-31)
  // palace 10: from far enough back, and off the middle, that all twelve lions stand in a phone's frame (1 Kgs 10:20)
  palace: { 0:{x:-215,z:-250,y:72}, 10:{x:-2.5,z:4,y:8.4},
    // palace 11: far enough back to see over the court wall and through the gate; beside it, a phone's frame was one wall (GAPS P2-12)
    11:{x:-43,z:14,y:7.6} },
  // round 6 step 15 (P1-10): the oracle on a phone showed two robe edges and a wall. From the room's north-east corner, on the diagonal, both figures
  // stand in the frame from foot to crown (the wings' outer tips, on the walls, cannot: the room is as wide as it is deep). A value to be judged on its first capture.
  temple: {5:{x:47,z:-13,y:5.5}, 10:{x:-11.1,z:9.1,y:4.5,maxFov:96}},
  // ark 0 looked east from the stern, straight into the dawn sun: a phone opened on a white-out. Now from the other end with the sun behind it, the door's side in view.
  ark: { 0:{x:345,z:-140,y:46}, 14:{x:390,z:30,y:72}, 5:{x:-140,z:0,y:4.2}, 6:{x:-74,z:0,y:4.2},
    7:{x:140,z:-6,y:14.2}, 10:{x:-140,z:-6,y:14.2} },
};
export function framedStop(walk: WalkName,index:number,stop:Stop,aspect:number):Stop {
  const phone = phoneStop(walk,index,aspect);
  if (phone) { const {box:_box,fov,widest,...pose} = phone; return {...stop,...pose,maxFov:phoneFov(fov,aspect,widest)}; }
  return aspect<1 ? {...stop,...stop.portrait,...PORTRAIT[walk]?.[index]} : stop;
}
// Camera clearance includes the near plane and the tour's small handheld motion.
export const CAMERA_CLEARANCE = 0.32;
export const MAX_RETREAT_CUBITS = 8;
export const MIN_SUBJECT_HEIGHT = 0.35;
/** Stop a dolly at the FIRST solid, not just when its final point happens to be inside a box. */
export function clearDolly(start: THREE.Vector3, end: THREE.Vector3, solids: readonly THREE.Box3[]) {
  const delta = end.clone().sub(start), length = delta.length();
  if (!length) return start.clone();
  const ray = new THREE.Ray(start, delta.divideScalar(length));
  let allowed = length;
  for (const solid of solids) {
    const expanded = solid.clone().expandByScalar(CAMERA_CLEARANCE);
    const hit = ray.intersectBox(expanded, new THREE.Vector3());
    if (expanded.containsPoint(start)) continue; // the caller repairs an authored position separately
    if (hit) allowed = Math.min(allowed, Math.max(0, start.distanceTo(hit) - .01));
  }
  return start.clone().addScaledVector(ray.direction, allowed);
}
export function frameCamera(stop: Stop, box: THREE.Box3, cubit: number, aspect: number, fov: number, solids: readonly THREE.Box3[] = []): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.04, 10000);
  const centre = box.getCenter(new THREE.Vector3()).multiplyScalar(cubit);
  camera.position.set(stop.x*cubit, stop.y === undefined ? 1.65 : stop.y*cubit, stop.z*cubit);
  // Repair an authored eye in a solid by the shortest exit, before considering any dolly.
  for (let pass=0;pass<8;pass++) {
    const hit = solids.find(b=>b.clone().expandByScalar(CAMERA_CLEARANCE).containsPoint(camera.position));
    if (!hit) break;
    const b=hit.clone().expandByScalar(CAMERA_CLEARANCE+.01), p=camera.position;
    const exits=[p.clone().setX(b.min.x),p.clone().setX(b.max.x),p.clone().setY(b.min.y),p.clone().setY(b.max.y),p.clone().setZ(b.min.z),p.clone().setZ(b.max.z)];
    exits.sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p));p.copy(exits[0]!);
  }
  const origin=camera.position.clone();
  const points=corners(box).map(p=>p.multiplyScalar(cubit));
  const extent=()=>{
    camera.lookAt(centre);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    const projected=points.map(p=>p.clone().project(camera));
    const ys=projected.map(p=>p.y);
    return {height:(Math.max(...ys)-Math.min(...ys))/2, edge:Math.max(...projected.flatMap(p=>[Math.abs(p.x),Math.abs(p.y)]))};
  };
  // Fit in angle first. Wide architectural spans may extend past the sides in portrait;
  // fitting their full width at the expense of their height made a city a speck in haze.
  const maxFov=stop.maxFov ?? 78;
  camera.fov=maxFov;camera.updateProjectionMatrix();
  let bounds=extent();
  if(bounds.height>FRAME_MARGIN) {
    const direction=origin.clone().sub(centre).setY(0).normalize();
    const desired=origin.clone().addScaledVector(direction,MAX_RETREAT_CUBITS*cubit);
    camera.position.copy(clearDolly(origin,desired,solids));bounds=extent();
  }
  camera.fov=24;bounds=extent();
  if(bounds.height<MIN_SUBJECT_HEIGHT+.01) {
    const fraction=Math.max(.1,bounds.height/(MIN_SUBJECT_HEIGHT+.02));
    camera.position.copy(clearDolly(camera.position,camera.position.clone().lerp(centre,1-fraction),solids));
  }
  // Find the largest angle that keeps the vertical subject legible; then use as
  // much of it as needed to fit the width, with the original angle as a lower preference.
  let lo=24,hi=maxFov;
  for(let i=0;i<24;i++){camera.fov=(lo+hi)/2;if(extent().height>=MIN_SUBJECT_HEIGHT+.005)lo=camera.fov;else hi=camera.fov;}
  const limit=lo;lo=24;hi=limit;
  for(let i=0;i<24;i++){camera.fov=(lo+hi)/2;if(extent().edge>FRAME_MARGIN)lo=camera.fov;else hi=camera.fov;}
  camera.fov=Math.min(limit,Math.max(fov,hi));extent();
  return camera;
}
/** The camera a stop settles to at `aspect`: the one pose and field of view the tour, the capture and the figure-mask script all use.
 *  Round 6 B5 K5: scripts/walk-figure-mask.mjs rebuilt this inline and the phone page then drifted from it (see capture.ts, `hold`). */
export function settledCamera(walk: WalkName, index: number, stop: Stop, aspect: number, cubit: number, solids: readonly THREE.Box3[] = []): THREE.PerspectiveCamera {
  return frameCamera(framedStop(walk,index,stop,aspect),subjectBox(walk,index,stop,aspect),cubit,aspect,tourFov(aspect,walk,index),solids);
}
/** The opening screen on a phone: a panel covers the lower part, so the walk's first stop is framed in the band that stays clear above it
 *  (stage.ts). Eye-level at the spawn point filled that band with sky or a bare wall. */
export const OPENING: { frame: ((aspect: number) => THREE.PerspectiveCamera) | null } = { frame: null };
export function installTourFraming(tour: Tour, camera: THREE.PerspectiveCamera, walk: WalkName, stops: readonly Stop[], cubit: () => number, solids: () => readonly THREE.Box3[] = () => []) {
  OPENING.frame = aspect => settledCamera(walk,0,stops[0]!,aspect,cubit(),solids());
  const cache = new WeakMap<Stop,{key:string;pose:{x:number;y:number;z:number;yaw:number;pitch:number};fov:number}>();
  tour.leg = stop => camera.aspect < PHONE_ASPECT && PHONE_CUT[walk]?.includes(stops.indexOf(stop)) ? { cut: true, travel: 2.2 } : stop;
  tour.frame = stop => {
    const index = stops.indexOf(stop);
    if (index < 0) return null;
    const fov = tourFov(camera.aspect,walk,index);
    const key=`${cubit()}:${camera.aspect}:${fov}`, previous=cache.get(stop);
    if(previous?.key===key){camera.fov=previous.fov;camera.updateProjectionMatrix();return previous.pose;}
    const framed = settledCamera(walk,index,stop,camera.aspect,cubit(),solids());
    camera.fov=framed.fov;camera.updateProjectionMatrix();
    const rotation = new THREE.Euler().setFromQuaternion(framed.quaternion,'YXZ');
    const pose={ x:framed.position.x,y:framed.position.y,z:framed.position.z,yaw:rotation.y,pitch:rotation.x };
    cache.set(stop,{key,pose,fov:framed.fov});return pose;
  };
}
