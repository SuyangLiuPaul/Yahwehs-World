#!/usr/bin/env node
// A look at the sanctuary figures without a browser or a GPU (round 6 step 15, written while captures were held): builds the named meshes in node and writes
// their triangles as JSON; scripts/walk-mesh-preview.py draws them (orthographic, flat clay shading). It shows form and proportion only: no material,
// no room, no light of the walk. It does not stand in for a capture.
// Usage: node scripts/walk-mesh-preview.mjs <outdir> [standing] [kneeling] [chest]   then   python3 -I scripts/walk-mesh-preview.py <outdir>
import '../tests/gallery/fixtures/walk-builders.ts';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { installCherubFiles } from '../tests/gallery/fixtures/cherub-glbs.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** the first primitive of a plain .glb (no extensions): positions and indices */
export function readGlb(file) {
  const b = readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(20 + n + 8);
  const acc = (i) => { const a = j.accessors[i], bv = j.bufferViews[a.bufferView], off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), nc = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType]; return new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + a.count * nc * T.BYTES_PER_ELEMENT)); };
  const p = j.meshes[0].primitives[0];
  return { position: acc(p.attributes.POSITION), index: acc(p.indices) };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const out = process.argv[2]; if (!out) { console.error('usage: node scripts/walk-mesh-preview.mjs <outdir> [names]'); process.exit(2); }
  mkdirSync(out, { recursive: true });
  const want = process.argv.slice(3), all = want.length === 0, C = 0.445;
  const { standingCherubGeometry, kneelingCherubGeometry } = await import('../src/walk/cherubim.ts');
  installCherubFiles();
  const { loadCherubMesh } = await import('../src/walk/cherub-mesh.ts');
  const dump = (g, name) => { g.computeBoundingBox(); const b = g.boundingBox;
    console.log(name, 'vertices', g.attributes.position.count, 'triangles', g.index.count / 3, 'min', b.min.toArray().map((v) => +(v / C).toFixed(3)), 'max', b.max.toArray().map((v) => +(v / C).toFixed(3)), '(cubits)');
    writeFileSync(`${out}/${name}.json`, JSON.stringify({ p: Array.from(g.attributes.position.array, (v) => +v.toFixed(5)), i: Array.from(g.index.array) })); };
  if (all || want.includes('standing')) dump(standingCherubGeometry(await loadCherubMesh('standing'), C), 'standing');
  const kneel = async () => kneelingCherubGeometry(await loadCherubMesh('kneeling'), C, (1.04 - .015) * C, .75 * C);
  if (all || want.includes('kneeling')) dump(await kneel(), 'kneeling');
  if (all || want.includes('chest')) {
    // the chest with both figures on its cover, as the walks set them
    const { buildArkChest } = await import('../src/structures/ark-chest.ts');
    const { seatCherubim } = await import('../src/walk/cherubim.ts');
    const chest = buildArkChest(C); const parts = [];
    await seatCherubim(chest,C,new THREE.MeshBasicMaterial(),loadCherubMesh('kneeling'));
    chest.updateMatrixWorld(true);
    chest.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      const q = new THREE.BufferGeometry();
      q.setAttribute('position',g.getAttribute('position'));
      q.setIndex(g.index ?? Array.from({length:g.attributes.position.count},(_,i)=>i));
      parts.push(q);
    });
    dump(mergeGeometries(parts), 'chest');
  }
}
