import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

const { LOOKS, resolveLook } = await import('../../src/walk/render/looks.ts');
const { FinalPass } = await import('../../src/walk/render/post.ts');

// Round 6 A2c (F14): the temple read as one yellow. The bright end of its rooms loses a little green in the grade; nothing else moves.
test('A2c F14: only the temple trims green at the bright end, only indoors, and the trim keeps luminance', () => {
  const g = LOOKS.temple.grade.interiorGreenHi!;
  assert.ok(g >= 0.03 && g <= 0.10, `a trim, not a tint (${g})`);
  for (const w of ['tabernacle', 'ark', 'palace', 'nehemiah'] as const) assert.equal(LOOKS[w].grade.interiorGreenHi, undefined, `${w} is untouched`);
  const pass = new FinalPass(), u = pass.material.uniforms;
  pass.setLook(resolveLook('temple', null), true); assert.equal(u.greenHi!.value, g);
  pass.setLook(resolveLook('temple', null), false); assert.equal(u.greenHi!.value, 0, 'the court outside is not graded by it');
  pass.setLook(resolveLook('tabernacle', null), true); assert.equal(u.greenHi!.value, 0);
  const fs = pass.material.fragmentShader;
  assert.match(fs, /if \( greenHi > 0\.0 \) \{ c\.g \*= 1\.0 - greenHi \* smoothstep\( 0\.18, 0\.45, l \); c \*= l \/ max\( dot\( c, vec3\( 0\.2126, 0\.7152, 0\.0722 \) \), 1e-5 \); \}/);
  assert.ok(fs.indexOf('greenHi * smoothstep') > fs.indexOf('mix( saturation, saturationHi'), 'after the saturation push it corrects');
  // CPU mirror: luminance kept, green share down, nothing below display-linear 0.18 moves
  const W = [0.2126, 0.7152, 0.0722], lum = (c: number[]) => c[0]! * W[0]! + c[1]! * W[1]! + c[2]! * W[2]!;
  const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  const trim = (c: number[]) => { const l = lum(c), d = [c[0]!, c[1]! * (1 - g * ss(0.18, 0.45, l)), c[2]!], k = l / lum(d); return d.map((v) => v * k); };
  for (const c of [[0.55, 0.36, 0.05], [0.45, 0.30, 0.04], [0.20, 0.12, 0.02], [0.9, 0.9, 0.9]]) {
    const o = trim(c);
    assert.ok(Math.abs(lum(o) - lum(c)) < 1e-9, 'luminance kept');
    if (lum(c) <= 0.18) assert.deepEqual(o.map((v) => +v.toFixed(12)), c.map((v) => +v.toFixed(12)), 'a dark mid-tone is untouched');
    else assert.ok(o[1]! / o[0]! < c[1]! / c[0]!, 'green over red falls: toward gold, away from lemon');
  }
});

test('A2c F14: the gold floor is redder than the walls and mirrors less of them', async () => {
  const { FINISH } = await import('../../src/walk/render/illumination.ts');
  const hue = (hex: number) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).h * 360;
  assert.ok(hue(FINISH.floor.color) <= hue(FINISH.carved.color) - 5, `floor ${hue(FINISH.floor.color).toFixed(1)} against wall ${hue(FINISH.carved.color).toFixed(1)}`);
  assert.ok(FINISH.floor.env >= 1.3 && FINISH.floor.env <= 1.6, 'env lowered from 1.8 toward 1.4');
  assert.ok((FINISH.floor.color & 255) >= 0x40, 'enough blue in the albedo that the unlit floor stays under 78 % saturation');
});
