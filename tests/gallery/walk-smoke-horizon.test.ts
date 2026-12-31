// Geometry/material checks use real Three objects and a renderer stub. Shader compilation and the actual intro
// silhouettes still need the supervisor's browser, at the reader's camera and device pixel ratio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import * as THREE from 'three';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('every altar uses a low drifting smoke volume, and shared smoke caps legacy tall/wide callers', () => {
  const src = read('src/walk/render/atmosphere.ts');
  const start = src.indexOf('export function addSmoke');
  const end = src.indexOf('// ── motes', start);
  const addSmoke = vm.runInNewContext(stripTypeScriptTypes(src.slice(start, end)).replace('export ', '') + '\naddSmoke;', {
    THREE, softTexture: () => new THREE.Texture(),
  });
  const configs: { height: number; puffs: number; width: number; opacity: number; shear: [number, number]; speed: number }[] = [];
  for (const main of ['main', 'temple-main', 'palace-main', 'nehemiah-main', 'herod-main']) {
    const line = read(`src/walk/${main}.ts`).split('\n').find((line) => line.includes('addSmoke(stage') && /altarFire|templeAltar/.test(line))!;
    assert.ok(line, main);
    const opts = line.slice(line.indexOf('height:'), line.lastIndexOf('}'));
    configs.push(vm.runInNewContext(`({${opts}})`));
    assert.ok(configs.at(-1)!.height <= 3.5, `${main}: disperses within a few metres`);
    assert.ok(Math.hypot(...configs.at(-1)!.shear) >= 0.6, `${main}: wind drift`);
  }
  for (const options of [...configs, { height: 26, width: 3, opacity: 0.4 }]) {
    const frames: ((_dt: number, t: number) => void)[] = [];
    const stage = { rng: () => () => 0.5, scene: new THREE.Scene(), onFrame: (fn: any) => frames.push(fn) };
    const mesh = addSmoke(stage, { ...options, sources: [new THREE.Vector3(0, 2, 0)] });
    const mat = mesh.material as THREE.ShaderMaterial;
    assert.ok(mat.uniforms.height!.value <= 4);
    assert.ok(mat.uniforms.width!.value <= 1.8);
    assert.ok(mat.uniforms.opacity!.value <= 0.16);
    assert.equal(mat.depthWrite, false); assert.equal(mat.transparent, true);
    assert.equal(mat.blending, THREE.NormalBlending);
    assert.match(mat.vertexShader, /smoothstep\(0\.18, 0\.8, age\)/, 'gone before the simulation ceiling');
    assert.match(mat.vertexShader, /shear \* y \* \(0\.6 \+ age\)/);
    assert.match(mat.vertexShader, /vec2\(size, size \* 0\.55\)/, 'wisps spread sideways');
    assert.doesNotMatch(mat.fragmentShader, /fwd|dot\(.*sunDir/);
    assert.match(mat.fragmentShader, /min\(sunColor, vec3\(1\.0\)\)/, 'sun cannot blow smoke out to white');
    assert.match(mat.fragmentShader, /texture2D\( tPuff, vUv \)\.r/, 'round-1 opaque mask retained');
  }
});

test('phone and desktop horizon cards preserve soft alpha with linear/mipmap filtering and no texture over 2048 x 256', async () => {
  const source = stripTypeScriptTypes(read('src/walk/render/farcards.ts')).replace(/^import .*;\n/gm, '').replace(/export /g, '');
  const addFarLayers = vm.runInNewContext(source + '\naddFarLayers;', {
    THREE: { ...THREE, CubeCamera: class extends THREE.Object3D { update() {} } },
    sunVector: () => new THREE.Vector3(1, 1, 1).normalize(),
    exposeFar() {}, loadFarData: async () => null, yieldToUI: async () => {},
  });
  for (const tier of ['phone', 'desktop']) {
    const shaders: THREE.ShaderMaterial[] = [];
    const stage = { tier, look: { sun: { color: '#fff', intensity: 1 } }, sky: { env: null }, variant: null,
      renderer: { getClearAlpha: () => 1, getClearColor: (c: THREE.Color) => c, setClearColor() {}, setRenderTarget() {}, clear() {},
        render: (s: THREE.Scene) => shaders.push((s.children[0] as THREE.Mesh).material as THREE.ShaderMaterial) },
      scene: new THREE.Scene(), onVariant() {}, onPrewarm() {}, walk: 'test', warm: Promise.resolve() as Promise<unknown>, beforeWarm(p: Promise<unknown>) { this.warm = p; },
    };
    const group = addFarLayers(stage, { height: () => 5, color: (_x: number, _z: number, _h: number, _s: number, c: THREE.Color) => c.setRGB(0.4, 0.3, 0.2),
      bands: [[400, 800], [800, 1600]], angular: 8, radial: 2 });
    await stage.warm;
    assert.equal(group.children.length, 2);
    for (const card of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]) {
      const mat = card.material, texture = mat.map!;
      assert.equal(texture.image.width, 2048);
      assert.equal(texture.image.height, 256);
      assert.equal(texture.type, THREE.HalfFloatType);
      assert.equal(texture.minFilter, THREE.LinearMipmapLinearFilter); assert.equal(texture.magFilter, THREE.LinearFilter);
      assert.equal(texture.generateMipmaps, true); assert.equal(texture.wrapS, THREE.RepeatWrapping);
      assert.equal(mat.premultipliedAlpha, true);
      const shader = { fragmentShader: THREE.ShaderLib.basic.fragmentShader } as THREE.WebGLProgramParametersWithUniforms;
      mat.onBeforeCompile(shader, stage.renderer as unknown as THREE.WebGLRenderer);
      assert.match(shader.fragmentShader, /diffuseColor.rgb \/= max\(diffuseColor.a/);
      assert.ok(shader.fragmentShader.indexOf('diffuseColor.rgb /=') < shader.fragmentShader.indexOf('#include <fog_fragment>'));
      assert.ok(shader.fragmentShader.includes('#include <premultiplied_alpha_fragment>'));
      assert.equal(mat.alphaTest, 0); assert.equal(mat.transparent, true); assert.equal(mat.depthWrite, false);
    }
    assert.equal(shaders.length, 2);
    for (const shader of shaders) {
      // Ignore the explanatory comment about the removed threshold; inspect executable shader lines.
      const glsl = shader.fragmentShader.replace(/\/\/[^\n]*/g, '');
      assert.doesNotMatch(glsl, /\bstep\s*\(/);
      assert.match(glsl, /gl_FragColor = c;/, 'mipmaps retain premultiplied colour');
      assert.doesNotMatch(glsl, /c\.rgb [*\/]/, 'cube filtering already premultiplies coverage');
      assert.equal((glsl.match(/coverage\(vUv/g) ?? []).length, 4, 'four subpixel samples');
    }
  }
});
