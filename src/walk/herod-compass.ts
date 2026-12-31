// The plan of this walk is written with +z to the north. On a screen that is a mirror image: with +x east and +y up, three.js has the south at +z.
// So the finished plan is reflected once, here, and the visitor who faces west has the south on his left hand, as at Jerusalem.
//   plan (x east, z north)  ->  world (x east, z south)
import * as THREE from 'three';
import type { FigureSpec } from './robed-figures.ts';

const flipZ = (m: THREE.Matrix4) => { const e = m.elements; for (const i of [2, 6, 8, 9, 14]) e[i] = -e[i]!; return m; };   // R·M·R with R = diag(1, 1, -1)

/** Reflect everything under `root` (not its own transform). Lettering is turned back so that it reads. */
export function planToWorld(root: THREE.Object3D): void {
  const done = new Set<THREE.BufferGeometry>();
  root.traverse((o) => {
    if (o !== root) { o.position.z *= -1; o.quaternion.set(-o.quaternion.x, -o.quaternion.y, o.quaternion.z, o.quaternion.w); o.updateMatrix(); }
    const mesh = o as THREE.InstancedMesh; if (!mesh.isMesh) return;
    if (mesh.isInstancedMesh) {
      const m = new THREE.Matrix4();
      for (let i = 0; i < mesh.instanceMatrix.count; i++) { mesh.getMatrixAt(i, m); mesh.setMatrixAt(i, flipZ(m)); }
      mesh.instanceMatrix.needsUpdate = true; mesh.boundingBox = null;
    }
    const g = mesh.geometry; if (!done.has(g)) { done.add(g); reflect(g, (mesh.material as THREE.Material).name === 'Warning notice'); }
    if (mesh.isInstancedMesh) mesh.computeBoundingSphere();
  });
}
function reflect(g: THREE.BufferGeometry, lettering: boolean): void {
  for (const name of ['position', 'normal']) { const a = g.getAttribute(name); if (a) { for (let i = 0; i < a.count; i++) a.setZ(i, -a.getZ(i)); a.needsUpdate = true; } }
  if (lettering) { const uv = g.getAttribute('uv')!; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  const n = g.index ? g.index.count : g.getAttribute('position').count;
  if (g.index) for (let i = 0; i + 2 < n; i += 3) { const a = g.index.getX(i + 1); g.index.setX(i + 1, g.index.getX(i + 2)); g.index.setX(i + 2, a); }
  else for (const a of Object.values(g.attributes)) for (let i = 0; i + 2 < n; i += 3) for (let k = 0; k < a.itemSize; k++) { const v = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, v); }
  g.boundingBox = null; g.boundingSphere = null; g.computeBoundingSphere();
}
export const boxToWorld = (b: THREE.Box3): THREE.Box3 => new THREE.Box3(new THREE.Vector3(b.min.x, b.min.y, -b.max.z), new THREE.Vector3(b.max.x, b.max.y, -b.min.z));
export const pointToWorld = (p: THREE.Vector3): THREE.Vector3 => new THREE.Vector3(p.x, p.y, -p.z);
export const figureToWorld = (f: FigureSpec): FigureSpec => ({ ...f, z: -f.z, yaw: Math.PI - f.yaw, to: f.to ? [f.to[0], f.to[1], -f.to[2]] : undefined });
