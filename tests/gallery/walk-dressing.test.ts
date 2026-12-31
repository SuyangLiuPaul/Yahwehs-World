import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

// The dressing added on 2026-12-22 (GAPS P2-2, 6, 8, 9, 11): it stays where it belongs, and it is not one flat colour.
const { buildHillDress } = await import('../../src/walk/hill-dress.ts');
const { PROP_GEOMETRY, animalMaterial } = await import('../../src/walk/ark-animals.ts');
const { clothTint, crowdFinish, UNDYED, DYED } = await import('../../src/walk/rig-crowd.ts');

test('hill dressing keeps clear of what it is told to, stands on the ground, and is lighter on phones', () => {
  const heightAt = (x: number, z: number) => .22 * x + 2 * Math.sin(z * .05), clear = (x: number, z: number) => Math.hypot(x, z) > 40;
  const count = (phone: boolean) => {
    const g = buildHillDress({ heightAt, clear, cx: 0, cz: 0, hx: 200, hz: 200, u: 1, phone }), m = new THREE.Matrix4(), p = new THREE.Vector3(); let n = 0;
    for (const o of g.children as THREE.InstancedMesh[]) {
      assert.equal(o.userData.dynamic, true, 'never in the baked layout'); assert.ok(o.count > 0, o.name); n += o.count;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m); assert.ok(Math.hypot(p.x, p.z) > 38, `${o.name} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); assert.ok(p.y - heightAt(p.x, p.z) > -.3 && p.y - heightAt(p.x, p.z) < 1.2); }
    }
    return n;
  };
  const desk = count(false), phone = count(true); assert.ok(desk > 3000, String(desk)); assert.ok(phone < desk * .5, `${phone} of ${desk}`);
  const bare = buildHillDress({ heightAt, clear, cx: 0, cz: 0, hx: 200, hz: 200, u: 1, phone: false, walls: 0, boulders: 0 });
  assert.equal((bare.children[0] as THREE.InstancedMesh).count, 0, 'no terraces where nobody farmed');
});

test('ark stores are sacks, bales and jars with their own grain, not blocks', () => {
  for (const [shape, grain, least] of [['sacks', 2, 1500], ['bales', 1, 1500], ['jars', 3, 1500]] as const) {
    const g = PROP_GEOMETRY[shape](), tri = g.index!.count / 3; g.computeBoundingBox();
    assert.ok(tri >= least && tri <= 6000, `${shape}: ${tri} triangles`);
    assert.ok([...(g.attributes.grain!.array as Float32Array)].includes(grain)); assert.ok(g.attributes.position!.array.every(Number.isFinite)); assert.ok(g.attributes.normal!.array.every(Number.isFinite));
    assert.ok(g.boundingBox!.min.y > -.06 && g.boundingBox!.max.y < 1.3, `${shape} stands on the deck: ${g.boundingBox!.min.y} to ${g.boundingBox!.max.y}`);
  }
  for (const shape of Object.keys(PROP_GEOMETRY) as (keyof typeof PROP_GEOMETRY)[]) assert.ok(PROP_GEOMETRY[shape]().attributes.grain, `${shape} has the attribute its shader reads`);
  assert.notEqual(animalMaterial().customProgramCacheKey(), animalMaterial(true).customProgramCacheKey());
});

test('a crowd wears many cloths, priests wear linen, and the dye leaves skin alone', () => {
  const tones = new Set(Array.from({ length: 200 }, (_, i) => { const c = clothTint({ seed: i * 7 + 1, kind: 'man' }); return [...UNDYED, ...DYED].findIndex(d => Math.abs(d[0] / d[1] - c.r / c.g) < 1e-4 && Math.abs(d[1] / d[2] - c.g / c.b) < 1e-4); }));
  assert.ok(tones.size >= 10 && !tones.has(-1), [...tones].join(' '));
  for (let i = 0; i < 50; i++) { const c = clothTint({ seed: i, kind: 'priest' }); assert.ok(Math.max(c.r, c.g, c.b) / Math.min(c.r, c.g, c.b) < 1.05); }
  assert.equal(crowdFinish(), crowdFinish(), 'one program for the whole crowd');
  const sh = { uniforms: {}, fragmentShader: THREE.ShaderLib.standard.fragmentShader, vertexShader: THREE.ShaderLib.standard.vertexShader } as any; crowdFinish().onBeforeCompile(sh, {} as any); assert.match(sh.fragmentShader, /mix\(vFigure\.rgb[^;]*,crCloth\);/);
});

test('those of a crowd who walk have a step, those who stand do not, and full hands do not swing', () => {
  const uniforms = (...a: Parameters<typeof crowdFinish>) => { const sh = { uniforms: {} as any, fragmentShader: THREE.ShaderLib.standard.fragmentShader, vertexShader: THREE.ShaderLib.standard.vertexShader } as any; crowdFinish(...a).onBeforeCompile(sh, {} as any); assert.match(sh.vertexShader, /float leg|leg=/); return [sh.uniforms.crPace.value, sh.uniforms.crHold.value, sh.uniforms.crBeard.value]; };
  assert.deepEqual(uniforms(), [0, 0, 0]); assert.deepEqual(uniforms(.45), [.45, 0, 0]); assert.deepEqual(uniforms(.45, true, true), [.45, 1, 1]);
  assert.equal(new Set([crowdFinish(), crowdFinish(.45), crowdFinish(0, false, true)].map((m) => m.customProgramCacheKey())).size, 1, 'one program for all of them');
});
