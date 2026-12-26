import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

// 1 Kgs 10:16-17: the large shields and bucklers hang in the House of the Forest of Lebanon. Every instance must sit ON its
// mount: a ray from the shield's front through its back meets the cedar lining or the pillar's shaft within 2 cm of the
// plate's back face, and the plate faces away from that surface (round 5: shields floated in front of the pillars and in
// the air beside the walls).
const { buildPalace } = await import('../../src/walk/palace.ts');

test('every large shield and buckler is mounted on its wall or pillar (gap under 2 cm, facing outward)', () => {
  const palace = buildPalace(.445, { phone: false });
  palace.group.updateMatrixWorld(true);
  const shields: { mesh: THREE.InstancedMesh; half: number }[] = [];
  const targets: THREE.Object3D[] = [];
  palace.group.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (m.isInstancedMesh && m.name === 'Large gold shields') shields.push({ mesh: m, half: 0.06 });
    else if (m.isInstancedMesh && m.name === 'Gold bucklers') shields.push({ mesh: m, half: 0.045 });
    else if ((o as THREE.Mesh).isMesh && !m.isInstancedMesh) targets.push(o);
  });
  assert.equal(shields.length, 2, 'both shield sets are named and found');
  const ray = new THREE.Raycaster();
  const world = new THREE.Matrix4(), inst = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  let checked = 0; const worst: string[] = [];
  for (const { mesh, half } of shields) {
    const set = mesh.name; mesh.getWorldScale(scale);   // the cubit: the palace is built in cubits inside a scaled group
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, inst); world.multiplyMatrices(mesh.matrixWorld, inst);
      const pos = new THREE.Vector3().setFromMatrixPosition(world);
      const normal = new THREE.Vector3(0, 0, 1).transformDirection(world);   // the plate faces local +z
      const out = 0.1 * scale.x;                                              // start in front of the plate
      ray.set(pos.clone().addScaledVector(normal, out), normal.clone().negate());
      ray.far = 3 * scale.x;
      const hit = ray.intersectObjects(targets, false)[0];
      assert.ok(hit, `${set} #${i} has nothing behind it`);
      const gap = hit.distance - out - half * scale.x;                        // metres between the plate's back and the mount
      const faceN = hit.face!.normal.clone().transformDirection(hit.object.matrixWorld);
      if (Math.abs(gap) > 0.02 || faceN.dot(normal) < 0.85) worst.push(`${set} #${i} gap ${(gap * 100).toFixed(1)} cm, facing ${faceN.dot(normal).toFixed(2)}`);
      checked++;
    }
  }
  assert.equal(checked, 500, '200 large shields and 300 bucklers (1 Kgs 10:16-17)');
  assert.equal(worst.length, 0, `${worst.length} instances off their mount, e.g. ${worst.slice(0, 5).join('; ')}`);
});

test('a buckler hangs clear of its trunk: no part of a rim cuts into the cedar (2026-12-22: the bent plates had been half swallowed)', () => {
  const palace = buildPalace(.445, { phone: false });
  palace.group.updateMatrixWorld(true);
  let set: THREE.InstancedMesh | undefined;
  palace.group.traverse((o) => { if (o.name === 'Gold bucklers') set = o as THREE.InstancedMesh; });
  const m = set!, p = m.geometry.attributes.position!, at = new THREE.Matrix4(), v = new THREE.Vector3(), rows = [-85.5, -77, -63, -54.5];
  let worst = 9;
  for (let i = 0; i < m.count; i += 7) {
    m.getMatrixAt(i, at);
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k).applyMatrix4(at);
      const cx = -42 + 6 * Math.min(14, Math.max(0, Math.round((v.x + 42) / 6))), cz = rows.reduce((a, b) => Math.abs(b - v.z) < Math.abs(a - v.z) ? b : a);
      worst = Math.min(worst, Math.hypot(v.x - cx, v.z - cz));
    }
  }
  assert.ok(worst > .60, `nearest point of any buckler to a trunk's axis: ${worst.toFixed(3)} cubits (the trunk is .625 at its thinnest)`);
});
