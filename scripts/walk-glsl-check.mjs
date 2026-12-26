#!/usr/bin/env node
// Compile check for the walks' patched three.js shaders without a browser or a GPU (round 6 A2c: written while captures were held).
// Assembles MeshStandardMaterial's fragment and vertex shaders the way WebGLProgram does (prefix, #include, light counts, unrolled loops)
// with the walks' chunks installed, over the define sets the sanctuaries, the ark and the palace use, and runs each through glslc
// (OpenGL target; glslc makes SPIR-V, which wants ES 3.10, so the version line is 310 es: the same strict ES typing as WebGL2's 3.00, and three's
// own `average()` is renamed because glslang reserves that name). It proves the text compiles; it proves nothing about the picture.
// Usage: node scripts/walk-glsl-check.mjs [--keep <dir>]     (exit 1 on any compile error; exit 2 if glslc is not installed)
import '../tests/gallery/fixtures/walk-builders.ts';
import * as THREE from 'three';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { installChunks } = await import('../src/walk/render/chunks.ts');
installChunks();
if (spawnSync('glslc', ['--version']).status !== 0) { console.error('glslc not found: no compile check'); process.exit(2); }
const keepAt = process.argv.indexOf('--keep');
const out = keepAt > 0 ? process.argv[keepAt + 1] : mkdtempSync(join(tmpdir(), 'walk-glsl-'));
mkdirSync(out, { recursive: true });

const C = THREE.ShaderChunk;
const resolve = (s) => s.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, n) => { if (C[n] === undefined) throw Error('no chunk ' + n); return resolve(C[n]); });
const nums = (s, p) => s.replace(/NUM_DIR_LIGHTS/g, p.dir).replace(/NUM_SPOT_LIGHTS/g, 0).replace(/NUM_SPOT_LIGHT_MAPS/g, 0).replace(/NUM_SPOT_LIGHT_COORDS/g, 0)
  .replace(/NUM_RECT_AREA_LIGHTS/g, 0).replace(/NUM_POINT_LIGHTS/g, 0).replace(/NUM_HEMI_LIGHTS/g, 0).replace(/NUM_DIR_LIGHT_SHADOWS/g, p.shadows)
  .replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g, 0).replace(/NUM_SPOT_LIGHT_SHADOWS/g, 0).replace(/NUM_POINT_LIGHT_SHADOWS/g, 0)
  .replace(/NUM_CLIPPING_PLANES/g, 0).replace(/UNION_CLIPPING_PLANES/g, 0);
const unroll = (s) => s.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g,
  (_, a, b, body) => { let r = ''; for (let i = +a; i < +b; i++) r += body.replace(/\[\s*i\s*\]/g, '[ ' + i + ' ]').replace(/UNROLLED_LOOP_INDEX/g, i); return r; });
const precision = ['float', 'int', 'sampler2D', 'samplerCube', 'sampler3D', 'sampler2DArray', 'sampler2DShadow', 'samplerCubeShadow', 'sampler2DArrayShadow',
  'isampler2D', 'isampler3D', 'isamplerCube', 'isampler2DArray', 'usampler2D', 'usampler3D', 'usamplerCube', 'usampler2DArray'].map((t) => `precision highp ${t};`).join('\n') + '\n#define HIGH_PRECISION';
const def = (d) => Object.entries(d).map(([k, v]) => `#define ${k} ${v}`).join('\n');

function build(custom, p, lib = THREE.ShaderLib.standard) {
  const basic = lib !== THREE.ShaderLib.standard;
  const flags = basic ? ['USE_FOG','FOG_EXP2','USE_COLOR','OPAQUE',...(p.lightmap ? ['USE_INSTANCING','USE_INSTANCING_COLOR'] : [])] : ['STANDARD', 'USE_FOG', 'FOG_EXP2', 'USE_ENVMAP', 'ENVMAP_TYPE_CUBE_UV', 'ENVMAP_MODE_REFLECTION', 'ENVMAP_BLENDING_NONE',
    ...(p.lightmap ? ['USE_LIGHTMAP', 'USE_AOMAP', 'USE_UV1'] : []), ...(p.normalMap ? ['USE_NORMALMAP', 'USE_NORMALMAP_TANGENTSPACE'] : []),
    ...(p.shadows ? ['USE_SHADOWMAP', 'SHADOWMAP_TYPE_PCF'] : []), 'OPAQUE'];
  const shared = `#define SHADER_TYPE MeshStandardMaterial\n#define SHADER_NAME check\n${def(custom)}\n${flags.map((f) => '#define ' + f).join('\n')}\n`;
  const uv = (p.lightmap ? '#define LIGHTMAP_UV uv1\n#define AOMAP_UV uv1\n' : '') + (p.normalMap ? '#define NORMALMAP_UV uv\n' : '');
  const frag = '#version 300 es\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define gl_FragDepthEXT gl_FragDepth\n#define texture2D texture\n#define textureCube texture\n#define texture2DProj textureProj\n#define texture2DLodEXT textureLod\n#define texture2DProjLodEXT textureProjLod\n#define textureCubeLodEXT textureLod\n#define texture2DGradEXT textureGrad\n#define texture2DProjGradEXT textureProjGrad\n#define textureCubeGradEXT textureGrad\n'
    + precision + '\n' + shared + '#define CUBEUV_TEXEL_WIDTH 0.0013\n#define CUBEUV_TEXEL_HEIGHT 0.00098\n#define CUBEUV_MAX_MIP 8.0\nuniform mat4 viewMatrix;\nuniform vec3 cameraPosition;\nuniform bool isOrthographic;\n'
    + C.colorspace_pars_fragment + '\nvec4 linearToOutputTexel( vec4 value ) { return value; }\nfloat luminance( const in vec3 rgb ) { return dot( vec3( 0.2126, 0.7152, 0.0722 ), rgb ); }\n'
    + unroll(nums(resolve(lib.fragmentShader), p));
  const vert = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n' + precision + '\n' + shared + uv
    + 'uniform mat4 modelMatrix;\nuniform mat4 modelViewMatrix;\nuniform mat4 projectionMatrix;\nuniform mat4 viewMatrix;\nuniform mat3 normalMatrix;\nuniform vec3 cameraPosition;\nuniform bool isOrthographic;\nattribute vec3 position;\nattribute vec3 normal;\nattribute vec2 uv;\n#ifdef USE_UV1\nattribute vec2 uv1;\n#endif\n'
    + '#ifdef USE_INSTANCING\nattribute mat4 instanceMatrix;\n#endif\n#ifdef USE_INSTANCING_COLOR\nattribute vec3 instanceColor;\n#endif\n#ifdef USE_COLOR\nattribute vec3 color;\n#endif\n' + unroll(nums(resolve(lib.vertexShader), p));
  return { frag, vert };
}

const { sanctuaryGold, evenPlane, applyArkGold, sanctuarySilver } = await import('../src/walk/render/illumination.ts');
const sets = [];
for (const f of ['leaf', 'floor', 'carved', 'furniture', 'ark', 'statue']) {
  sets.push([`gold-${f}`, { ...sanctuaryGold('Interior t', null, .28, THREE.FrontSide, f).defines, WALK_INDIRECT_FLOOR: '0.300', WALK_INTERIOR_FILL: '0.300', WALK_RADIANCE_FLOOR: '.12' }]);
}
sets.push(['feathers', {...sanctuaryGold('Figure',null,.28,THREE.FrontSide,'statue').defines,WALK_FEATHERS:''}]);
sets.push(['gold-leaf-even', { ...evenPlane(sanctuaryGold('Interior t', null, .28, THREE.FrontSide, 'leaf')).defines, WALK_INDIRECT_FLOOR: '0.300', LIGHTMAP_GAIN: '' }]);
{ const g = new THREE.Group(); for (const tag of ['crown', 'body', 'recess', 'pole']) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); m.userData.arkPart = tag; g.add(m); }
  applyArkGold(g); for (const m of g.children) sets.push([`chest-${m.userData.arkPart}`, { ...m.material.defines }]); }
sets.push(['silver', { ...sanctuarySilver().defines, WALK_INDIRECT_FLOOR: '0.600', WALK_INTERIOR_FILL: '0.600', WALK_RADIANCE_FLOOR: '.12' }], ['ceiling-linen', { WALK_INDIRECT_FLOOR: '0.6', WALK_CLOTH: '', WALK_INTERIOR_FILL: '0.6', WALK_AO_OFF: '', WALK_LINEN_FILL:'1.24' }]);
sets.push(['basin-water',{WALK_BASIN_WATER:''}],['oracle-wall',{...evenPlane(sanctuaryGold('oracle')).defines,WALK_ORACLE_FINE:'1.50'}]);
sets.push(['bread',{WALK_LOAF:''}]);
sets.push(['plain', { WALK_INDIRECT_FLOOR: '0.350' }], ['cloth', { WALK_INDIRECT_FLOOR: '0.6', WALK_CLOTH: '', WALK_INTERIOR_FILL: '0.6' }],
  ['timber', { WALK_TIMBER: '', WALK_INDIRECT_FLOOR: '0.42' }], ['timber-post', { WALK_TIMBER: '', WALK_TIMBER_POST: '', WALK_INDIRECT_FLOOR: '0.42' }],
  ['hull', { USE_HULL: '', HULL_PLANK: '0.3', HULL_PITCH_K: '0.88', WALK_INDIRECT_FLOOR: '0.95' }], ['wear', { USE_WEAR: '', WALK_INDIRECT_FLOOR: '0.35' }],
  ['room-fill-ground', { WALK_ROOM_FILL: '0.2', WALK_PLANAR_BAKE: '', WALK_INDIRECT_FLOOR: '0.6' }]);
const { castBronze } = await import('../src/walk/library/materials.ts');
for (const name of ['Cast bronze','Molten bronze']) {
  sets.push([name.replace(' ','-'), { ...castBronze({name}).defines, USE_MAP:'', MAP_UV:'uv', USE_ROUGHNESSMAP:'', ROUGHNESSMAP_UV:'uv' }]);
}
sets.push(['oracle-floor', {...sanctuaryGold('Interior floor',null,.3,THREE.FrontSide,'floor').defines, WALK_GROUND:''}]);
const { oilFlame } = await import('../src/walk/sanctuary-furnishings.ts');
const flame = {...THREE.ShaderLib.basic};
oilFlame(.445).material.onBeforeCompile(flame);
sets.push(['wick-flame', {}, flame]);
for (const extra of globalThis.WALK_GLSL_EXTRA_SETS ?? []) sets.push(extra);

let bad = 0, n = 0;
for (const [name, defines, shader] of sets) for (const p of [{ dir: 1, shadows: 0, lightmap: false, normalMap: false }, { dir: 3, shadows: 3, lightmap: true, normalMap: true }]) {
  const variant = shader ? (p.lightmap ? 'instanced' : 'single') : (p.lightmap ? 'baked' : 'dynamic');
  const tag = `${name}-${variant}`, { frag, vert } = build(defines, p, shader);
  for (const [stage, src] of [['frag', frag], ['vert', vert]]) {
    const file = join(out, `${tag}.${stage}`); writeFileSync(file, src.replace('#version 300 es', '#version 310 es').replace(/\baverage\(/g, 'walkAverageFn(')); n++;
    const r = spawnSync('glslc', ['--target-env=opengl', '-fauto-map-locations', '-fauto-bind-uniforms', `-fshader-stage=${stage}`, '-o', '/dev/null', file], { encoding: 'utf8' });
    if (r.status !== 0) { bad++; console.error(`FAIL ${tag}.${stage}\n${(r.stderr || r.stdout).split('\n').slice(0, 12).join('\n')}`); }
  }
}
console.log(`${n - bad} / ${n} shaders compile (${sets.length} define sets x baked and dynamic x 2 stages); sources in ${out}`);
process.exit(bad ? 1 : 0);
