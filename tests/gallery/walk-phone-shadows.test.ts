// The phone's lean shadow casters (render/shadows.ts, Cascades.lean): what each cascade is given, and that nothing of it reaches the picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Cascades, SMALL } from '../../src/walk/render/shadows.ts';

/** three's shadow pass, as far as lean() depends on it: updateMatrices per light, then every visible caster */
function rig() {
  const drawn: { cascade: number; mesh: THREE.Object3D; geometry: THREE.BufferGeometry }[] = [];
  const shadowMap = {
    render(lights: THREE.DirectionalLight[], scene: THREE.Scene) {
      lights.forEach((l, cascade) => {
        if (!l.shadow.needsUpdate) return;
        l.shadow.updateMatrices(l);
        scene.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.castShadow) drawn.push({ cascade, mesh: m, geometry: m.geometry }); });
        l.shadow.needsUpdate = false;
      });
    },
  };
  const cascades = new Cascades([16, 90], 1024, new THREE.Vector3(1, 1, 0)), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  cascades.lean({ shadowMap } as unknown as THREE.WebGLRenderer);
  scene.add(cascades.group);
  const mesh = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.castShadow = true; scene.add(m); return m; };
  const render = () => { drawn.length = 0; cascades.invalidate(); cascades.update(camera); scene.updateMatrixWorld(true); (shadowMap.render as (...a: unknown[]) => void)(cascades.lights, scene, camera); };
  return { cascades, scene, mesh, render, drawn };
}

test('a mesh casts with its simpler shape and is drawn with its own', () => {
  const { cascades, mesh, render, drawn } = rig();
  const own = new THREE.SphereGeometry(1, 32, 32), shape = new THREE.SphereGeometry(1, 6, 4), m = mesh(own);
  cascades.castWith(m, shape);
  render();
  assert.equal(drawn.length, 2);
  assert.ok(drawn.every((d) => d.geometry === shape));
  assert.equal(m.geometry, own);
});

test('a caster under a couple of texels is left out of that cascade only, and still casts next time', () => {
  const { mesh, render, drawn } = rig();
  const far = (SMALL * 180) / 1024, small = mesh(new THREE.SphereGeometry(far * 0.4)), big = mesh(new THREE.SphereGeometry(far));
  const herd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.01), new THREE.MeshBasicMaterial(), 1); herd.setMatrixAt(0, new THREE.Matrix4().makeScale(100, 100, 100)); herd.castShadow = true; small.parent!.add(herd);
  render();
  const at = (o: THREE.Object3D) => drawn.filter((d) => d.mesh === o).map((d) => d.cascade);
  assert.deepEqual([at(small), at(big), at(herd)], [[0], [0, 1], [0, 1]]);
  assert.ok(small.castShadow && big.castShadow);
});

test('a shape for the shadow maps alone is never visible outside them', () => {
  const { cascades, scene, mesh, render, drawn } = rig();
  const every = mesh(new THREE.BoxGeometry(9, 9, 9)), one = new THREE.InstancedMesh(new THREE.BoxGeometry(9, 9, 9), new THREE.MeshBasicMaterial(), 4), fitted: boolean[] = [];
  one.count = 0; one.castShadow = true; scene.add(one);   // nothing in it until it is fitted: it must not be taken for a small caster
  cascades.castOnly(every); cascades.castOnly(one, 1, (f, least) => { one.count = 4; fitted.push(f instanceof THREE.Frustum && Math.abs(least - (SMALL * 180) / 1024) < 1e-6); });
  assert.ok(!every.visible && !one.visible);
  render();
  assert.deepEqual(drawn.map((d) => [d.cascade, d.mesh === every ? 'every' : 'one']), [[0, 'every'], [1, 'every'], [1, 'one']]);
  assert.deepEqual(fitted, [true]);
  scene.traverseVisible((o) => assert.ok(o !== every && o !== one));
  cascades.asShown = true; render();
  assert.equal(drawn.length, 0, 'the warm-up draws a few objects at a time: what it hides is not brought back');
});

test('a crowd mesh the warm-up shows while it holds nobody still casts once people are in it', () => {
  const { scene, render, drawn } = rig();
  const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(9, 9, 9), new THREE.MeshBasicMaterial(), 2); crowd.castShadow = true; crowd.count = 0; scene.add(crowd);
  render();
  for (const i of [0, 1]) crowd.setMatrixAt(i, new THREE.Matrix4()); crowd.count = 2; crowd.computeBoundingSphere();
  render();
  assert.deepEqual(drawn.map((d) => d.cascade), [0, 1]);
});

test('only the phone casts lean', () => {
  const src = readFileSync(new URL('../../src/walk/render/stage.ts', import.meta.url), 'utf8');
  assert.deepEqual(src.match(/^.*cascades\.lean\(.*$/gm)?.map((l) => /TIER === 'phone'/.test(l)), [true]);
});
