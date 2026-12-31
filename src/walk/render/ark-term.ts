// The chest's seat and relief in the two inner rooms (round 6 A2b, F5 and F6). Two SHADER terms (chunks.ts, ARK_GLSL), both a darkening:
//   - contact: the floor under and round the chest is taken down by ARK_CONTACT, even on all four sides, gone by 0.5 cubit;
//   - cavity: a band ARK_CAVITY_BAND wide along the inside of every recessed panel's frame, and the cove under the crown, taken down by
//     ARK_CAVITY, so the panels part by relief and not by a drawn hairline.
// CHURCH RULE, as arithmetic: both factors are in [1 - depth, 1]. Neither can brighten anything, neither has a direction (no light,
// no source, no side of the chest is favoured), and neither depends on the lamp term's weight, which is zero in these rooms.
// tests/gallery/walk-even-room.test.ts holds the GLSL and these mirrors to that, mutation-checked.
import * as THREE from 'three';

/** linear darkening of the floor's light at the chest's foot, and its reach: 0.5 cubit. 0.10 until 12-31: the chest seemed to hover */
export const ARK_CONTACT = 0.50, ARK_CONTACT_REACH = 0.22;
/** linear darkening of a recessed panel's reflection at its frame (reads 10-18 % in the frame), and the band's width, metres */
export const ARK_CAVITY = 0.30, ARK_CAVITY_BAND = 0.026;
/** a floor on a reflection for faces that look up, as a share of the horizon's level, and how much form shows under it. The inner rooms' own objects
 *  used it until 12-31 (0.95 of the wall's level on every upward face: one flat tone); there the room itself is mirrored now, and the floor serves the
 *  furniture of the lamp rooms alone (FURNITURE_UPFLOOR). */
export const OBJECT_FLOOR = 0.95, OBJECT_FLOOR_FORM = 0.15;
/** the floor applies by how far a face looks up (the world normal's y, eased between these): the temple's cherubim lost their wings' 18 % against the
 *  wall when every face took it */
export const OBJECT_FLOOR_UP = [0.35, 0.85] as const;
/** the same floor for the `furniture` finish's up-facing faces in the lamp rooms (round 6 A2c, F12; the review's starting value): a lampstand's base,
 *  a table's top. Under OBJECT_FLOOR and under 1: a floor on a reflection, never a gain. Never inside the even box. */
export const FURNITURE_UPFLOOR = 0.80;

export interface ArkTerm {
  /** the chest's footprint: centre x, z; half extents x, z (world axes: the chest stands square to the room in both sanctuaries) */
  foot: THREE.Vector4;
  /** the panels: y of the body's middle, half height of a panel's opening, the opening's inset from a face's end (stile, rail and the inner bead), band width */
  panel: THREE.Vector4;
}

/** The ark's term from the built walk: the chest is the one group holding two cherubim (userData.shimmer), as ark-gold.test.ts finds it. */
export function arkTermOf(root: THREE.Object3D, C: number): ArkTerm | null {
  root.updateWorldMatrix(true, true);
  let chest: THREE.Object3D | null = null;
  root.traverse((o) => { if (o.children.filter((c) => typeof c.userData.shimmer === 'number').length === 2) chest = o; });
  if (!chest) return null;
  const c = chest as THREE.Object3D;
  const p = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld);
  const ax = new THREE.Vector3(1, 0, 0).transformDirection(c.matrixWorld);   // the chest's length, in the world
  const L = 2.5 * C, W = 1.5 * C, H = 1.5 * C;
  const alongX = Math.abs(ax.x) > Math.abs(ax.z);
  const legH = 0.07 * C, bodyH = H - legH - 0.1 * C, stile = 0.1 * C, rail = 0.05 * C, bead = 0.022 * C;   // the inner bead's far edge: the panel is seen from there
  return {
    foot: new THREE.Vector4(p.x, p.z, (alongX ? L : W) / 2, (alongX ? W : L) / 2),
    panel: new THREE.Vector4(p.y + legH + bodyH / 2, bodyH / 2 - rail - bead, stile + rail + bead, ARK_CAVITY_BAND),
  };
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
/** CPU mirror of the contact factor (tests): what the floor's light is multiplied by at p. 1 = untouched. No lamp weight in it. */
export function arkContactFactor(p: THREE.Vector3, term: Pick<ArkTerm, 'foot'>, floorTop: number): number {
  if (term.foot.z <= 0 || p.y >= floorTop) return 1;
  const q = Math.hypot(Math.max(Math.abs(p.x - term.foot.x) - term.foot.z, 0), Math.max(Math.abs(p.z - term.foot.y) - term.foot.w, 0));
  return 1 - ARK_CONTACT * (1 - smooth(0, ARK_CONTACT_REACH, q));
}
/** CPU mirror of the cavity factor (tests) on a recess fragment at p whose face looks along x (faceX) or z. 1 = untouched. */
export function arkCavityFactor(p: THREE.Vector3, faceX: boolean, term: ArkTerm): number {
  if (term.foot.z <= 0) return 1;
  const u = faceX ? Math.abs(p.z - term.foot.y) : Math.abs(p.x - term.foot.x), half = faceX ? term.foot.w : term.foot.z;
  const d = Math.min(half - term.panel.z - u, term.panel.y - Math.abs(p.y - term.panel.x));
  return 1 - ARK_CAVITY * (1 - smooth(0, term.panel.w, d));
}
/** CPU mirror of the object floor (tests): the level an object's reflection is seen at, given what it sampled and the horizon's level. */
export function objectFloor(level: number, horizon: number, normalY = 1, k: number = OBJECT_FLOOR): number {
  const f = k * horizon, t = Math.min(Math.max(level / Math.max(f, 1e-6), 0), 1);
  const up = smooth(OBJECT_FLOOR_UP[0], OBJECT_FLOOR_UP[1], normalY);
  return level + (Math.max(level, f * (1 - OBJECT_FLOOR_FORM + OBJECT_FLOOR_FORM * t * t)) - level) * up;
}
