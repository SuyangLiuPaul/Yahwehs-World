// The ark on a phone: what a visitor there cannot see is not drawn. Called once the bake is on (ark-main.ts), for the phone tier only.
//
// The hull is closed but for the door, the light opening along both sides and the roof's window, so from outside the stalls are seen only
// through those, and from inside the plain is. A deck hides the two others. What is left is drawn as simply as its distance allows (render/lod.ts).
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { DRAW_M } from './ark-animals-data.ts';
import { loadLods, Lods, type Seen } from './render/lod.ts';
import { tileGround } from './render/tiles.ts';
import { shrinkRelief } from './render/pictures.ts';

/** Which things can be seen from where, in metres, for a hull `C` metres to the cubit. */
export function arkSight(C: number) {
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0 * C, y0 * C, z0 * C), new THREE.Vector3(x1 * C, y1 * C, z1 * C));
  const door = box(-3.2, 0, -25, 3.2, 8.5, -24), high = [box(-149, 26.6, -25, 149, 27.6, -24), box(-149, 26.6, 24, 149, 27.6, 25), box(38, 27.5, -11.5, 42, 30, -7)];
  const aboard = (p: THREE.Vector3, r = 0) => Math.abs(p.x) < 150 * C + r && Math.abs(p.z) < 24.4 * C + r && p.y > -0.5 * C - r && p.y < 30 * C + r;
  /** the openings that matter to an eye there: aboard, the door from the lowest deck only and the light opening from the highest */
  const openings = (eye: THREE.Vector3) => (!aboard(eye) ? [door, ...high] : [...(eye.y < 10.5 * C ? [door] : []), ...(eye.y > 18.5 * C ? high : [])]);
  const ray = new THREE.Ray(), wide = new THREE.Box3(), hit = new THREE.Vector3();
  const through = (eye: THREE.Vector3, at: THREE.Vector3, r: number) => {
    const far = eye.distanceTo(at) + r;
    ray.set(eye, ray.direction.subVectors(at, eye).normalize());
    return openings(eye).some((o) => { wide.copy(o).expandByScalar(r); return wide.containsPoint(eye) || (ray.intersectBox(wide, hit) !== null && hit.distanceTo(eye) < far); });
  };
  /** people, and the few beasts that stand alone: at any distance */
  const seen: Seen = (eye, at, r) => {
    if (aboard(eye) !== aboard(at)) return through(eye, at, r);
    return !aboard(eye) || (at.y - r < eye.y + 2.2 && at.y + r > eye.y - 3.5);
  };
  /** Away from the ramps, whose wells lie past 117 cubits fore and aft, the stalls of the deck above that are away from them too are behind its planks. */
  const deck = (p: THREE.Vector3) => Math.min(2, Math.floor(p.y / (10 * C))), planked = (eye: THREE.Vector3, at: THREE.Vector3) => Math.abs(eye.x) < 100 * C && Math.abs(at.x) < 112 * C && deck(at) > deck(eye);
  /** the kinds in their stalls and their stores: as far as on a desktop */
  const stalls: Seen = (eye, at, r) => seen(eye, at, r) && !(aboard(eye) && aboard(at) && planked(eye, at)) && (!aboard(eye) || !aboard(at) || Math.hypot(at.x - eye.x, at.z - eye.z) - r < DRAW_M);
  return { aboard, openings, seen, stalls };
}

export async function leanArk(stage: Stage, cubit: number) {
  await loadLods();
  const lods = new Lods(stage), sight = arkSight(cubit), herds: THREE.InstancedMesh[] = [];
  lods.add(stage.scene, sight.seen);
  stage.scene.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isInstancedMesh || m.count === 0) return;
    const of = (name: string) => { for (let p: THREE.Object3D | null = m; p; p = p.parent) if (p.name === name) return true; return false; };
    if (of('ark-animals') || of('Understorey') || of('Woodland (illustrative forms)') || /^(Grain sack|Hemp lashing)$/.test((m.material as THREE.Material).name)) herds.push(m);
  });
  for (const m of herds) lods.herd(m, { seen: sight.stalls });
  const ground = stage.scene.getObjectByName('Ground') as THREE.Mesh | undefined;
  if (ground?.geometry.index) {
    const tiles = tileGround(ground);
    // aboard, the plain shows only through an opening that is in view
    stage.onFrame(() => { const { eye, frustum } = lods.view, on = !sight.aboard(eye) || sight.openings(eye).some((o) => frustum.intersectsBox(o)); for (const t of tiles) t.visible = on; });
  }
  // the woodland's edge: seen from 20 m and more, but for a visitor who walks right out to it
  shrinkRelief(stage.scene, /^(shrub_0[34]|tree_stump_01|dead_tree_trunk|dry_branches_medium_01|stone_fire_pit)$/, 256);
  stage.markShadowsDirty();
}
