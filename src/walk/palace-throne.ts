import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Solomon's throne lions (1 Kgs 10:19–20; walks spec §4.2 D; ruling 7). The COUNT and PLACE are the text's and stay in
// palace.ts — twelve standing on the six steps, one at each end of each, and two beside the armrests. The FORM is ours
// (tools/sculpt/lion.py, a distance field meshed by marching cubes → public/models/walks-b/lion.glb, 15 k tris): Iron Age Levantine,
// standing, a ruff round the face, the mane in rows of pointed locks. One instanced draw for all fourteen, in the library gold.
// Until it loads (or if it cannot), the coded placeholder lions stay.

const URL = '/models/walks-b/lion.glb';

/** Heads at ~1.25 c on the steps and ~1.7 c beside the arms (interpretive; the text gives no size). */
const HEAD_ON_STEP = 1.25;

export function placeThroneLions(
  parent: THREE.Object3D,
  spots: { x: number; y: number; z: number; rotY: number; scale: number }[],
  gold: THREE.Material,
  placeholders: THREE.Object3D,
): Promise<void> {
  return new GLTFLoader().loadAsync(URL).then((gltf) => {
    let geo: THREE.BufferGeometry | null = null;
    gltf.scene.traverse((o) => { if (!geo && (o as THREE.Mesh).isMesh) geo = (o as THREE.Mesh).geometry; });
    if (!geo) return;
    const mesh = new THREE.InstancedMesh(geo, gold, spots.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    spots.forEach((s, i) => {
      // The step lions were placed with scale ~0.96, the armrest pair 1.08: keep that ratio.
      const h = HEAD_ON_STEP * (s.scale / 0.96);
      // The sculpt faces +z; the placements face the hall (rotY ≈ π). The form is symmetric: no mirroring.
      q.setFromAxisAngle(up, s.rotY);
      m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(h, h, h));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.dynamic = true;
    mesh.name = 'Throne lions (authored form; count and place from 1 Kgs 10:19–20)';
    mesh.computeBoundingSphere();
    parent.add(mesh);
    placeholders.traverse((o) => { if (o.userData.placeholderLion) o.visible = false; });
  }).catch((e: unknown) => { console.warn('throne lions: sculpt not loaded, keeping the coded lions', e); });
}
