// Small builders for the walk at Mount Sinai: rough stones, and copies of them cut into parts that stand together.
import * as THREE from 'three';
import { rnd } from './sinai-plan.ts';

/** One uneven block, a metre across, with worn corners: `square` 1 keeps its edges, 0 is a river stone. */
export function stoneForm(seed: number, square = 0.55, cut = 2, flat = 0.5): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1, cut, cut, cut).toNonIndexed(), p = g.attributes.position!, v = new THREE.Vector3();
  const planes = Array.from({ length: 5 }, (_, i) => new THREE.Vector4(rnd(seed, 40 + i) - 0.5, rnd(seed, 50 + i) - 0.5, rnd(seed, 60 + i) - 0.5, 0.36 + 0.12 * rnd(seed, 70 + i)));
  for (const q of planes) { const l = Math.hypot(q.x, q.y, q.z); q.x /= l; q.y /= l; q.z /= l; }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const key = Math.round(v.x * cut + 9) * 361 + Math.round(v.y * cut + 9) * 19 + Math.round(v.z * cut + 9);
    const round = v.clone().normalize().multiplyScalar(0.62); v.lerp(round, 1 - square);
    v.multiplyScalar(1 + (rnd(seed, key) - 0.5) * 0.42 / cut); v.x += (rnd(seed, key + 500) - 0.5) * 0.09; v.y += (rnd(seed, key + 900) - 0.5) * 0.09;
    for (const q of planes) { const d = v.x * q.x + v.y * q.y + v.z * q.z - q.w; if (d > 0) { v.x -= q.x * d; v.y -= q.y * d; v.z -= q.z * d; } }   // broken faces
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const n = new Map<string, THREE.Vector3>(), k = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), face: THREE.Vector3[] = [];
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const f = b.clone().cross(c); face.push(f); for (let j = 0; j < 3; j++) { const q = n.get(k(i + j)) ?? new THREE.Vector3(); q.add(f); n.set(k(i + j), q); } }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) a.copy(n.get(k(i))!).normalize().lerp(face[Math.floor(i / 3)]!.clone().normalize(), flat).normalize().toArray(out, i * 3);
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); g.deleteAttribute('uv');
  return g;
}

export interface Copy { m: THREE.Matrix4; c: THREE.Color; cell: number }
/** Copies of a few forms, cut into parts that stand together so that only what is seen is drawn. */
export function scatter(name: string, forms: THREE.BufferGeometry[], material: THREE.Material, list: Copy[], opts: { cast?: boolean } = {}): THREE.Group {
  const g = new THREE.Group(); g.name = name;
  const by = new Map<string, Copy[]>();
  list.forEach((q, i) => { const k = `${q.cell}:${i % forms.length}`, l = by.get(k); if (l) l.push(q); else by.set(k, [q]); });
  for (const [k, l] of by) {
    const mesh = new THREE.InstancedMesh(forms[Number(k.split(':')[1])]!, material, l.length); mesh.name = name;
    l.forEach((q, i) => { mesh.setMatrixAt(i, q.m); mesh.setColorAt(i, q.c); });
    mesh.castShadow = opts.cast !== false; mesh.receiveShadow = true; if (opts.cast === false) mesh.userData.noCast = true;
    mesh.userData.noLightmap = mesh.userData.noWear = true; mesh.computeBoundingSphere(); g.add(mesh);
  }
  return g;
}
