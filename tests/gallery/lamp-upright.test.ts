import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildWalks } from './fixtures/walk-builders.ts';

// Owner, temple stop 7: the lamps and flames on the lampstands looked crooked. Every lamp bowl, almond cup and flame
// must stand along world +Y whatever the branch's slope, and every flame must sit on the centre of its own bowl's rim.
const walks = await buildWalks();
const UP = new THREE.Vector3(0, 1, 0);
const MAX_DEG = 2;
const TOL = 0.004;   // a few mm

function worldUp(o: THREE.Object3D, m?: THREE.Matrix4) {
  const q = new THREE.Quaternion(); const mat = m ? o.matrixWorld.clone().multiply(m) : o.matrixWorld;
  mat.decompose(new THREE.Vector3(), q, new THREE.Vector3());
  return UP.clone().applyQuaternion(q);
}
const deg = (v: THREE.Vector3) => THREE.MathUtils.radToDeg(v.angleTo(UP));

for (const name of ['tabernacle', 'temple'] as const) {
  test(`${name}: lamp bowls, almond cups and flames stand upright and each flame sits on its bowl`, () => {
    const root = walks[name].group; root.updateMatrixWorld(true);
    const bowls: THREE.Object3D[] = [], cups: THREE.Object3D[] = [], flames: { pos: THREE.Vector3; up: THREE.Vector3 }[] = [];
    root.traverse((o) => {
      if (o.userData.lampBowl) bowls.push(o);
      if (o.userData.cup) cups.push(o);
      if (o.userData.flames) {
        const inst = o as THREE.InstancedMesh;
        if (inst.isInstancedMesh) {
          const m = new THREE.Matrix4();
          for (let i = 0; i < inst.count; i++) { inst.getMatrixAt(i, m); flames.push({ pos: new THREE.Vector3().setFromMatrixPosition(m).applyMatrix4(inst.matrixWorld), up: worldUp(inst, m) }); }
        } else flames.push({ pos: o.getWorldPosition(new THREE.Vector3()), up: worldUp(o) });
      }
    });
    const lampstands = name === 'temple' ? 10 : 1;
    assert.equal(bowls.length, 7 * lampstands);
    assert.equal(flames.length, 7 * lampstands);
    assert.equal(cups.length, 22 * lampstands);
    for (const o of [...bowls, ...cups]) assert.ok(deg(worldUp(o)) <= MAX_DEG, `${o.name || o.type} leans ${deg(worldUp(o)).toFixed(1)} deg`);
    for (const f of flames) assert.ok(deg(f.up) <= MAX_DEG, `flame leans ${deg(f.up).toFixed(1)} deg`);
    const tops = bowls.map((b) => b.localToWorld(new THREE.Vector3(0, b.userData.rim, 0)));
    const used = new Set<number>();
    for (const f of flames) {
      let best = -1, d = Infinity;
      tops.forEach((t, i) => { const e = t.distanceTo(f.pos); if (e < d) { d = e; best = i; } });
      assert.ok(d <= TOL, `a flame is ${(d * 1000).toFixed(1)} mm off its bowl's rim centre`);
      assert.ok(!used.has(best), 'two flames on one bowl'); used.add(best);
    }
  });
}
test('flame flicker sway stays under 2 degrees', async () => {
  const { readFileSync } = await import('node:fs');
  for (const [file, re] of [['src/walk/temple.ts', /rotation\.set\(0, 0, Math\.sin\(t \* 4\.2 \+ fp\.phase\) \* ([\d.]+)\)/], ['src/walk/tabernacle.ts', /rotation\.z = Math\.sin\(t \* 4\.1 \+ f\.phase \* 2\) \* ([\d.]+)/]] as const) {
    const m = re.exec(readFileSync(file, 'utf8')); assert.ok(m, file);
    assert.ok(THREE.MathUtils.radToDeg(Number(m![1])) <= MAX_DEG, `${file} sway ${m![1]} rad`);
  }
});
