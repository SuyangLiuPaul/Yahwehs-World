import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { WATER_GLSL, WATERLINE, STILL } from '../../src/games/engine/water.ts';
import { rampFor, OUTLINE_GOLD } from '../../src/games/engine/mesh.ts';
// pixel.ts cannot be imported by node (the pipeline class needs a canvas): the two shaders are read from its source and their template values filled in as the module does
const src = readFileSync(new URL('../../src/games/engine/pixel.ts', import.meta.url), 'utf8');
const grab = (name: string) => { const head = 'const ' + name + ' = `', a = src.indexOf(head) + head.length; assert.ok(a >= head.length, name); return src.slice(a, src.indexOf('`;', a)); };
const EDGE_T = Number(/export const EDGE_T = ([\d.]+);/.exec(src)![1]), JOINT_T = Number(/export const JOINT_T = ([\d.]+);/.exec(src)![1]), COMMON = grab('COMMON');
const FINAL_FRAG = grab('FINAL_FRAG').replace('${COMMON}', COMMON).replace('${WATER_GLSL}', WATER_GLSL).replace('${EDGE_T.toFixed(1)}', EDGE_T.toFixed(1)).replaceAll('${JOINT_T}', String(JOINT_T)).replace("${WATERLINE.join(',')}", WATERLINE.join(','))
    // B4R4 item 4: the outline ink of the cast figures and the id from which the gold ink starts
    .replace("${CAST_INK.bronze.map(v => v.toFixed(4)).join(',')}", rampFor('bronze').ramp[0]!.map(v => v.toFixed(4)).join(',')).replace("${CAST_INK.gold.map(v => v.toFixed(4)).join(',')}", rampFor('gold').ramp[0]!.map(v => v.toFixed(4)).join(',')).replaceAll('${OUTLINE_GOLD}', String(OUTLINE_GOLD))
    // B4R4 item 13: the still water's numbers
    .replace(/\$\{STILL\.runs\.length\}/g, String(STILL.runs.length)).replace(/\$\{STILL\.runs\[(\d)\]\}/g, (_m, i) => STILL.runs[Number(i)]!).replace(/\$\{STILL\.(\w+)\}/g, (_m, k) => String((STILL as unknown as Record<string, number>)[k]));
const SHADOW_FRAG = grab('SHADOW_FRAG').replace('${COMMON}', COMMON);

// B4R3 changed the post pass in four places (swell and rain, the waterline, the edge rule, the one-texel world lines) while no browser could be
// started. A shader that does not compile is a black screen, so the source is compiled here whenever glslc (shaderc) is installed. glslc takes
// ES shaders for SPIR-V from version 3.10 only; nothing the pass uses differs between 3.00 and 3.10.
test('B4R3: the post-pass shaders compile (glslc, when it is installed)', (t) => {
    assert.ok(!FINAL_FRAG.includes('${') && !SHADOW_FRAG.includes('${'), 'every template value is resolved');
    for (const src of [FINAL_FRAG, SHADOW_FRAG]) { let depth = 0, par = 0; for (const ch of src) { if (ch === '{') depth++; else if (ch === '}') depth--; else if (ch === '(') par++; else if (ch === ')') par--; assert.ok(depth >= 0 && par >= 0); } assert.equal(depth, 0); assert.equal(par, 0); }
    for (const piece of ['vec3 floodWater(ivec2 px)', 'vec3 rainOn(vec3 c,ivec2 px)', 'float edgeK(vec2 q)', 'uniform vec3 segA[16]', 'uniform float rain;', 'uniform mat4 viewProj;', 'float oid(sampler2D s,vec2 p)', 'const vec3 CAST_INK_BRONZE=vec3(']) assert.ok(FINAL_FRAG.includes(piece), piece);
    let glslc = ''; for (const p of ['glslc', '/opt/homebrew/bin/glslc', '/usr/local/bin/glslc', '/usr/bin/glslc']) { try { execFileSync(p, ['--version'], { stdio: 'pipe' }); glslc = p; break; } catch { /* not here */ } }
    if (!glslc) { t.skip('glslc is not installed on this machine'); return; }
    const dir = mkdtempSync(join(tmpdir(), 'yw-games-glsl-'));
    for (const [name, src] of [['final', FINAL_FRAG], ['shadow', SHADOW_FRAG]] as const) {
        const file = join(dir, `${name}.frag`), out = join(dir, `${name}.spv`); writeFileSync(file, '#version 310 es\n' + src);
        let err = ''; try { execFileSync(glslc, ['-fshader-stage=frag', '--target-env=opengl', '-fauto-map-locations', '-fauto-bind-uniforms', file, '-o', out], { stdio: 'pipe' }); } catch (e) { err = String((e as { stderr?: Buffer }).stderr ?? e); }
        assert.equal(err, '', `${name}: ${err}`); assert.ok(existsSync(out), `${name} compiled`);
    }
});
