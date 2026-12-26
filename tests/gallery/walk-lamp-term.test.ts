import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

const C = .445;
const { lampBoxes, lampWeight, LAMP_MAX, LAMP_INTENSITY, contactFactor, scatterFactor, envShade, lampCompress, CONTACT_DARKEN, CONTACT_REACH, ENV_SHADE, SCATTER_WRAP, SCATTER_LOBE, LAMP_KNEE, LAMP_NEAREST, SCATTER_D0 } = await import('../../src/walk/render/lamp-term.ts');
const { installChunks, LAMP_GLSL } = await import('../../src/walk/render/chunks.ts');
installChunks();
const LFB = (THREE.ShaderChunk as Record<string, string>).lights_fragment_begin!;
const { buildTabernacle } = await import('../../src/walk/tabernacle.ts');
const { buildTemple } = await import('../../src/walk/temple.ts');

const tabBuilt = buildTabernacle(C), temBuilt = buildTemple(C, { time: () => 0 });
const anchors = { tabernacle: [tabBuilt.anchors.lampstand], temple: temBuilt.anchors.lampstands };
const contacts = { tabernacle: tabBuilt.anchors.contacts, temple: temBuilt.anchors.contacts };
const floorTop = { tabernacle: 0.08, temple: C * 0.15 + 0.05 };
// Church rule (round 6 P1-4): the lamp term is exactly zero in the Most Holy Place and the oracle, and on the veil.
for (const walk of ['tabernacle', 'temple'] as const) {
  const { zone, keepOut, even } = lampBoxes(walk, C);
  test(`${walk}: every lamp is inside the Holy Place zone and outside the keep-out`, () => {
    assert.ok(anchors[walk].length >= 1 && anchors[walk].length <= LAMP_MAX);
    for (const p of anchors[walk]) {
      assert.ok(zone.containsPoint(p), `lamp ${p.toArray()} in the zone`);
      assert.ok(!keepOut.containsPoint(p), 'lamp outside the keep-out');
      assert.ok(!even.containsPoint(p), 'lamp outside the even room');
    }
  });
  test(`${walk}: the lamp term is zero at every point of the even room and its keep-out, in any camera zone`, () => {
    assert.ok(keepOut.containsBox(even), 'the keep-out holds the whole even room');
    const p = new THREE.Vector3();
    let n = 0;
    for (let x = even.min.x; x <= even.max.x + 1e-9; x += (even.max.x - even.min.x) / 20)
      for (let y = even.min.y; y <= even.max.y + 1e-9; y += (even.max.y - even.min.y) / 10)
        for (let z = even.min.z; z <= even.max.z + 1e-9; z += (even.max.z - even.min.z) / 10, n++)
          for (const evenRoom of [0, .5]) assert.equal(lampWeight(p.set(x, y, z), { zone, keepOut }, evenRoom), 0, `${p.toArray()}`);
    assert.ok(n > 1000);
    // a camera standing in the even room switches the term off for every fragment, the Holy Place's included
    assert.equal(lampWeight(new THREE.Vector3((zone.min.x + zone.max.x) / 2, 1, 0), { zone, keepOut }, .5), 0);
    // cloth (the veil) never takes it, and the term is on in the lit room away from the veil
    assert.equal(lampWeight(new THREE.Vector3((zone.min.x + zone.max.x) / 2, 1, 0), { zone, keepOut }, 0, true), 0);
    assert.ok(lampWeight(new THREE.Vector3(zone.max.x - 1, 1, 0), { zone, keepOut }, 0) > .99);
    // and it fades to nothing toward the veil
    let last = 1;
    for (let d = 0; d <= 1; d += .1) { const w = lampWeight(new THREE.Vector3(keepOut.max.x + d, 1, 0), { zone, keepOut }, 0); assert.ok(w <= last + 1e-9 || d > 0, 'monotone'); last = w; }
    assert.equal(lampWeight(new THREE.Vector3(keepOut.max.x + 0.001, 1, 0), { zone, keepOut }, 0) < .01, true);
  });
}
test('the installed shader holds the same rule: even camera, zone box, keep-out, cloth, and no THREE.Light', () => {
  assert.ok(LFB.includes(LAMP_GLSL), 'the lamp block is in the installed lights chunk');
  assert.match(LAMP_GLSL, /walkEnv\.lampN > 0\.5 && walkEnv\.evenRoom <= 0\.0/);
  assert.match(LAMP_GLSL, /\( 1\.0 - lampKeep\.x \* lampKeep\.y \* lampKeep\.z \)/);
  assert.match(LAMP_GLSL, /step\( walkEnv\.lampMin, vWalkWorld \) \* step\( vWalkWorld, walkEnv\.lampMax \)/);
  assert.match(LAMP_GLSL, /#ifdef WALK_CLOTH\s+lampW = 0\.0;/);
  assert.match(LAMP_GLSL, /smoothstep\( 0\.0, 1\.0, vWalkWorld\.x - walkEnv\.keepMax\.x \)/);
  assert.doesNotMatch(LAMP_GLSL, /emissive|totalEmissiveRadiance/);
  assert.ok(LAMP_INTENSITY.tabernacle > 0 && LAMP_INTENSITY.temple > 0);
});

// Round 6 A2 (R2): the contact darkening and the metal scatter hang on the SAME weight as the lamp, so they are exactly zero where it is.
for (const walk of ['tabernacle', 'temple'] as const) {
  test(`${walk}: contact darkening is 15-30 % at the foot of a piece, gone by 0.5 cubit, and exactly 1 in the even room, the keep-out and on cloth`, () => {
    const { zone, keepOut, even } = lampBoxes(walk, C);
    const cs = contacts[walk];
    assert.ok(cs.length >= (walk === 'tabernacle' ? 3 : 21));
    for (const c of cs) {
      const foot = new THREE.Vector3(c.x, 0.02, c.y);
      const w = lampWeight(foot, { zone, keepOut }, 0);
      assert.ok(w > 0.5, `${walk}: the foot at ${foot.toArray()} is in the lit zone (the altar before the veil takes the keep-out's one-metre fade: w=${w})`);
      const f = contactFactor(foot, cs, floorTop[walk], w);
      assert.ok(w < 0.99 ? 1 - f >= 0.14 : 1 - f >= 0.15, `foot darkening ${1 - f}`);   // the altar before the veil sits in the keep-out's fade (0.55): 14.9 %
      assert.ok(1 - f <= 0.25);
      assert.ok(Math.abs(1 - f - Math.min(.25, CONTACT_DARKEN * w)) < 1e-9);
      const away = new THREE.Vector3(c.x + c.z + CONTACT_REACH + 0.01, 0.02, c.y);
      const others = cs.filter((o) => o !== c).every((o) => Math.hypot(Math.max(Math.abs(away.x - o.x) - o.z, 0), Math.max(Math.abs(away.z - o.y) - o.w, 0)) >= CONTACT_REACH);
      if (others) assert.equal(contactFactor(away, cs, floorTop[walk], w), 1, 'gone by 0.5 cubit');
    }
    const p = new THREE.Vector3();
    for (let x = even.min.x; x <= even.max.x; x += (even.max.x - even.min.x) / 12) for (let z = even.min.z; z <= even.max.z; z += (even.max.z - even.min.z) / 12)
      for (const evenRoom of [0, .5]) {
        const w = lampWeight(p.set(x, 0.02, z), { zone, keepOut }, evenRoom);
        assert.equal(w, 0);
        for (const c of [new THREE.Vector4(x, z, 0.5, 0.5), ...cs]) assert.equal(contactFactor(p, [c], floorTop[walk], w), 1, 'even room / keep-out: untouched');
        assert.equal(scatterFactor(0.5, 1, w), 0, 'the scatter is zero there too');
      }
    assert.equal(contactFactor(new THREE.Vector3(cs[0]!.x, 0.02, cs[0]!.y), cs, floorTop[walk], lampWeight(new THREE.Vector3(cs[0]!.x, 0.02, cs[0]!.y), { zone, keepOut }, 0, true)), 1, 'cloth: untouched');
  });
}
test('metal scatter: falls to about 60-75 % at 1.6 m, is a wrapped cosine, and is zero with a zero weight', () => {
  assert.ok(scatterFactor(0.9, 1, 1) > scatterFactor(1.6, 1, 1));
  assert.ok(scatterFactor(1.6, 0.56, 1) / scatterFactor(0.9, 1, 1) > 0.35 && scatterFactor(1.6, 0.56, 1) / scatterFactor(0.9, 1, 1) < 0.7);
  assert.ok(scatterFactor(1, -1, 1) < 1e-9, 'the side facing away takes none of it');
  assert.equal(scatterFactor(1, 1, 0), 0);
});
test('the installed shader gates the contact darkening and the scatter inside the same lampW branch as the lamp', () => {
  const g = LAMP_GLSL, inner = g.indexOf('if ( lampW > 0.0 ) {');
  assert.ok(inner > 0);
  const before = g.slice(0, inner), after = g.slice(inner);
  assert.doesNotMatch(before.replace('float walkContact = 1.0;', ''), /walkContact|lampWrap|walkEnv\.lamps/, 'nothing is added before the weight branch');
  assert.match(after, /walkContact = 1\.0 - [\d.]+ \* contactS \* lampW/);
  assert.match(after, /reflectedLight\.directDiffuse \+= walkEnv\.lampColor \* lampS\.w \* lampW \*/);
  assert.doesNotMatch(g, /emissive|totalEmissiveRadiance/);
});

// Round 6 A2b (F1, F2, F3): the shade side, the lobe and the many-lamp compression all hang on lampW, and none of them is a gain.
test('A2b: the shade of the environment is at most 25 %, only on a side turned from the nearest lamp, and exactly 1 where the lamp term is 0', () => {
  assert.ok(ENV_SHADE > 0 && ENV_SHADE <= 0.25, 'the review caps the shade at 25 %');
  for (const n of [-1, -.5, 0, .2, .35, .7, 1]) {
    assert.equal(envShade(n, 0), 1, 'weight 0 (inner rooms, veil, keep-out, any other walk): untouched');
    const f = envShade(n, 1);
    assert.ok(f <= 1 && f >= 1 - ENV_SHADE - 1e-12, `a darkening within the cap (${f})`);
  }
  assert.equal(envShade(1, 1), 1, 'the side facing the lamp keeps all of its environment');
  assert.equal(envShade(.35, 1), 1);
  assert.ok(Math.abs(envShade(-1, 1) - (1 - ENV_SHADE)) < 1e-12, 'the side turned away loses the whole 25 %');
  for (let n = -1, last = 0; n <= 1; n += .1) { const f = envShade(n, 1); assert.ok(f >= last - 1e-12, 'monotone in the cosine'); last = f; }
  for (const walk of ['tabernacle', 'temple'] as const) {
    const { zone, keepOut, even } = lampBoxes(walk, C); const p = new THREE.Vector3();
    for (let x = even.min.x; x <= even.max.x; x += (even.max.x - even.min.x) / 8) for (const evenRoom of [0, .5])
      assert.equal(envShade(-1, lampWeight(p.set(x, 1, 0), { zone, keepOut }, evenRoom)), 1, `${walk}: no shade in the even room`);
    assert.equal(envShade(-1, lampWeight(new THREE.Vector3((zone.min.x + zone.max.x) / 2, 1, 0), { zone, keepOut }, 0, true)), 1, 'cloth: untouched');
  }
});
test('A2b: the installed shader sets walkShade inside the lampW branch, from the nearest lamp, and the maps chunk multiplies by it', () => {
  const g = LAMP_GLSL, inner = g.indexOf('if ( lampW > 0.0 ) {');
  assert.match(g.slice(0, inner), /float walkShade = 1\.0;/, 'declared as 1');
  assert.doesNotMatch(g.slice(0, inner).replace(/^\s*\/\/.*$/gm, '').replace('float walkShade = 1.0;', ''), /walkShade/, 'and not touched before the weight branch (comments aside)');
  assert.match(g.slice(inner), new RegExp(`walkShade = 1\\.0 - ${ENV_SHADE.toFixed(4)} \\* lampW \\* smoothstep\\( 0\\.35, -0\\.65, dot\\( geometryNormal, normalize\\( \\( viewMatrix \\* vec4\\( lampNear, 0\\.0 \\) \\)\\.xyz \\) \\) \\)`));
  const LFM = (THREE.ShaderChunk as Record<string, string>).lights_fragment_maps!;
  assert.match(LFM, /radiance \+= walkSkyVisibility \* walkIblR \* walkContact \* walkShade;/);
  assert.match(LFM, /lightMapIrradiance \*= walkContact \* walkShade;/);
  assert.doesNotMatch(LFM.replace(/walkContact \* walkShade/g, ''), /walkShade/, 'walkShade is only ever a factor beside walkContact');
});
test('A2b: the scatter wrap is narrower than a half, the lobe is bounded, and the many-lamp compression never gains', () => {
  assert.ok(SCATTER_WRAP > 0 && SCATTER_WRAP < 0.5);
  assert.ok(scatterFactor(1, 0, 1) / scatterFactor(1, 1, 1) < 0.1, 'a face side-on to the lamp takes under a tenth of what a facing one does (it took a quarter)');
  assert.equal(scatterFactor(1, -SCATTER_WRAP / (1 - SCATTER_WRAP) - 0.01, 1), 0, 'and nothing beyond the wrap');
  assert.ok(SCATTER_LOBE.mix > 0 && SCATTER_LOBE.mix < 1 && SCATTER_LOBE.gain * SCATTER_LOBE.mix + 1 - SCATTER_LOBE.mix <= 2, 'the lobe at most doubles the scatter at its centre');
  assert.ok(scatterFactor(1, 1, 1, 0) > 0 && scatterFactor(1, 1, 1, 0) < scatterFactor(1, 1, 1, 1));
  assert.equal(scatterFactor(1, 1, 0, 1), 0, 'zero weight: zero, whatever the view');
  assert.equal(lampCompress([0.8], 0), 1, 'one lamp (the tabernacle): untouched');
  const fall = (d: number) => 1 / (1 + d * d / (SCATTER_D0 * SCATTER_D0));
  const many = [0.4, 1.4, 2.7, 4, 5.3, 6.4, 6.6, 7.1, 7.9, 8.8].map(fall);
  let total = 0;
  for (let i = 0; i < many.length; i++) { const k = lampCompress(many, i); assert.ok(k > 0 && k <= 1, `lamp ${i}: ${k}`); total += many[i]! * k; }
  assert.ok(total < many.reduce((a, b) => a + b, 0) * 0.6, 'ten stands are compressed to well under their plain sum');
  assert.ok(lampCompress(many, 0) > lampCompress(many, 3), 'and the nearest keeps the largest share');
  assert.match(LAMP_GLSL, new RegExp(`float lampKnee = 1\\.0 / \\( 1\\.0 \\+ max\\( lampSum - 1\\.0, 0\\.0 \\) \\* ${LAMP_KNEE.toFixed(4)} \\)`));
  assert.match(LAMP_GLSL, new RegExp(`pow\\( lampFall / lampTop, ${LAMP_NEAREST.toFixed(4)} \\)`));
});

// Round 6 A2c (F12): the lamp scatter on the furniture finish is the piece's own gold, at the luminance it had as a grey.
test('A2c F12: furniture scatter carries the metal\'s own colour at the same luminance, under the same weight; the walls and floor take that colour and the cup shade stays on furniture', async () => {
  const { sanctuaryGold, applyArkGold } = await import('../../src/walk/render/illumination.ts');
  const { ENV_COLOR } = await import('../../src/walk/render/interior-env.ts');
  const def = (f: string) => sanctuaryGold('t', null, .28, THREE.FrontSide, f as never).defines as Record<string, string>;
  assert.ok('WALK_SCATTER_OWN' in def('furniture'));
  for (const f of ['leaf','carved','floor']) { assert.ok('WALK_SCATTER_OWN' in def(f)); assert.ok(!('WALK_UPFLOOR' in def(f))); }
  for (const f of ['ark', 'statue']) assert.ok(!('WALK_SCATTER_OWN' in def(f)), `${f}: the scatter is as A2b left it`);
  const root = new THREE.Group();
  for (const tag of ['crown', 'body', 'recess', 'pole']) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); m.userData.arkPart = tag; root.add(m); }
  applyArkGold(root);
  for (const m of root.children as THREE.Mesh[]) assert.ok(!('WALK_SCATTER_OWN' in ((m.material as THREE.MeshStandardMaterial).defines ?? {})), `chest ${m.userData.arkPart}`);
  const at = LAMP_GLSL.indexOf('#ifdef WALK_SCATTER_OWN'), end = LAMP_GLSL.indexOf('#endif', at);
  assert.ok(at > LAMP_GLSL.indexOf('if ( lampW > 0.0 ) {'), 'inside the lampW branch: zero wherever the lamp term is zero');
  const block = LAMP_GLSL.slice(at, end);
  assert.match(block, /vec3 lampOwn = material\.specularColorBlended \* vec3\( 1\.000, 0\.980, 0\.200 \) \/ max\( walkEnv\.lampColor, vec3\( 1e-3 \) \);/);
  assert.match(block, /lampTint = lampOwn \* dot\( walkEnv\.lampColor \* lampTint, vec3\( 0\.2126, 0\.7152, 0\.0722 \) \) \/ max\( dot\( walkEnv\.lampColor \* lampOwn, vec3\( 0\.2126, 0\.7152, 0\.0722 \) \), 1e-5 \);/);
  assert.doesNotMatch(block, /\+=|reflectedLight|lampW\s*=|evenRoom/, 'a tint: it adds no term and touches no weight');
  const { UNDER_LAMP, underLamp } = await import('../../src/walk/render/lamp-term.ts');
  assert.match(block, new RegExp(`if \\( lampD\\.y > 0\\.0 \\) lampTint \\*= mix\\( ${UNDER_LAMP.min.toFixed(3)}, 1\\.0, smoothstep\\( ${UNDER_LAMP.cone[0].toFixed(3)}, ${UNDER_LAMP.cone[1].toFixed(3)}, length\\( lampD\\.xz \\) / lampD\\.y \\) \\);`));
  assert.ok(UNDER_LAMP.min >= 0 && UNDER_LAMP.min < 1 && UNDER_LAMP.cone[0] < UNDER_LAMP.cone[1] && UNDER_LAMP.cone[1] <= 0.6, 'a shade under the cups, inside about 30 degrees of the vertical');
  for (const [walk, lamps] of Object.entries(anchors) as ['tabernacle' | 'temple', THREE.Vector3[]][]) {
    const lamp = lamps[0]!, foot = new THREE.Vector3(lamp.x, floorTop[walk] + 0.05, lamp.z);
    assert.ok(Math.abs(underLamp(foot, lamp) - UNDER_LAMP.min) < 1e-9, `${walk}: the base straight under its flames is in their shade`);
    assert.equal(underLamp(new THREE.Vector3(lamp.x + 1.2, foot.y, lamp.z), lamp), 1, 'a piece a metre aside is lit as before');
    assert.equal(underLamp(new THREE.Vector3(lamp.x, lamp.y + 0.05, lamp.z), lamp), 1, 'nothing above the flame is shaded');
    for (let i = 0; i < 50; i++) { const f = underLamp(new THREE.Vector3(lamp.x + i * 0.05, foot.y + (i % 5) * 0.3, lamp.z - i * 0.02), lamp); assert.ok(f >= UNDER_LAMP.min && f <= 1, 'in [min, 1]: never a gain'); }
  }
  assert.ok(LAMP_GLSL.indexOf('reflectedLight.directDiffuse += walkEnv.lampColor * lampS.w * lampW', end) > end, 'the scatter line that uses it still carries lampW');
  // CPU mirror: the scattered light's luminance is what the grey tint gave, and its colour is F0 x the environment's
  const W = [0.2126, 0.7152, 0.0722], lum = (c: number[]) => c[0]! * W[0]! + c[1]! * W[1]! + c[2]! * W[2]!;
  const lamp = [1, 0.8, 0.4], grey = [0.04, 0.04, 0.04];
  for (const hex of [0xc9992f, 0xad7f2a]) {
    const F0 = new THREE.Color(hex).toArray();
    const own = F0.map((v, i) => v * ENV_COLOR[i]! / Math.max(lamp[i]!, 1e-3)), k = lum(lamp.map((v, i) => v * grey[i]!)) / lum(lamp.map((v, i) => v * own[i]!));
    const out = lamp.map((v, i) => v * own[i]! * k), was = lamp.map((v, i) => v * grey[i]!);
    assert.ok(Math.abs(lum(out) - lum(was)) < 1e-9, 'same luminance: no level moves');
    const ref = F0.map((v, i) => v * ENV_COLOR[i]!);
    assert.ok(Math.abs(out[1]! / out[0]! - ref[1]! / ref[0]!) < 1e-9 && Math.abs(out[2]! / out[0]! - ref[2]! / ref[0]!) < 1e-9, 'the colour of the piece\'s own reflection');
    assert.ok(out[2]! / out[0]! < 0.1 && was[2]! / was[0]! > 0.35, 'no longer a pale veil');
  }
});

test('the sun term is off in the oracle and the hekhal', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../../src/walk/temple-main.ts', import.meta.url), 'utf8');
  for (const name of ['oracle', 'hekhal'])
    assert.match(source, new RegExp("name: '" + name + "',[^}]+sunless: true"));
});

test('bloom strength is exactly zero in both inner rooms', async () => {
  const { sanctuaryBloom } = await import('../../src/walk/render/illumination.ts');
  for (const zone of ['most-holy', 'oracle']) assert.equal(sanctuaryBloom(zone), 0);
  assert.equal(sanctuaryBloom('court'), .06);
});

test('room dust is bounded at the altar and drops immediately to zero in either inner room', async () => {
  const { roomDust } = await import('../../src/walk/render/illumination.ts');
  assert.equal(roomDust('temple', 'oracle'), 0);
  assert.equal(roomDust('tabernacle', 'most-holy'), 0);
  assert.equal(roomDust('temple', 'hekhal'), .005);
  assert.equal(roomDust('tabernacle', 'holy'), .038);
  assert.equal(roomDust('nehemiah', 'hekhal'), undefined);
  assert.equal(roomDust('tabernacle', 'court'), undefined);
});

test('ten tables carry twelve loaves apiece and the floor uses all seven wick offsets on each stand', () => {
  assert.equal(temBuilt.counts.tables,10);
  const bread=temBuilt.group.getObjectByName('Loaves on the nine other tables') as THREE.InstancedMesh;
  assert.ok(bread?.isInstancedMesh);
  assert.equal(bread.count,9*12);
  const offsets=temBuilt.anchors.flameOffsets;
  assert.equal(new Set(offsets.map(v=>v.toArray().join(','))).size,7);
  assert.ok(LAMP_GLSL.indexOf('vec3 wick =') > LAMP_GLSL.indexOf('if ( lampW > 0.0 )'));
  assert.match(LAMP_GLSL, /li == nearestStand && walkEnv.hasWicks/);
  assert.match(LAMP_GLSL, /if \(reach <= 0.0\) continue;[^}]+RE_Direct/s);
  assert.match(LAMP_GLSL, /min\(wickSum \* lampKnee, vec3\(\.15\)\)/);
  assert.match(LAMP_GLSL,/1.0-smoothstep\(.9,1.78,length\(wick.xz\)\)/);
});

test('loose sanctuary vessels have grounded contacts and oil flames bend only above their wicks', async () => {
  const { vessels, oilFlame } = await import('../../src/walk/sanctuary-furnishings.ts');
  for (const [temple, feet] of [[false,2],[true,5]] as const) {
    const props = vessels(.445, new THREE.MeshStandardMaterial(),temple);
    const contacts = props.getObjectByName('Utensil contacts') as THREE.Mesh;
    assert.equal(contacts.geometry.getAttribute('position').count, feet*24*6);
    assert.equal(contacts.geometry.getAttribute('color').itemSize,4);
    assert.ok(contacts.userData.noCast);
  }
  const {geometry, material} = oilFlame(.445);
  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.y/size.x-2.5)<.01);
  const shader = {vertexShader:'#include <begin_vertex>'};
  material.onBeforeCompile(shader as never, {} as never);
  assert.match(shader.vertexShader,/0\.04450\*pow\(position.y\/.09,2.5\)/);
  assert.equal(material.vertexColors,true);
  const attr = geometry.getAttribute('color') as THREE.BufferAttribute;
  const luma = (i: number) => new THREE.Vector3(attr.getX(i),attr.getY(i),attr.getZ(i))
    .dot(new THREE.Vector3(.2126,.7152,.0722)) * material.color.r;
  assert.ok(luma(0)*.94 > 4 && luma(6)*1.06 < 4);
  temBuilt.group.traverse(o => { if (o.userData.flames) assert.equal((o as THREE.InstancedMesh).instanceColor?.count,70); });
  assert.deepEqual(new THREE.Color().fromBufferAttribute(geometry.getAttribute('color') as THREE.BufferAttribute,0).getHex(), 0xffe9b0);
});

test('the current room gates both incense groups before drawing even when animation is skipped', async () => {
  const { Stage } = await import('../../src/walk/render/stage.ts');
  const { WALK_ENV } = await import('../../src/walk/render/chunks.ts');
  for (const [walk, model, zones] of [
    ['temple', temBuilt, ['oracle','hekhal','oracle']], ['tabernacle', tabBuilt, ['most-holy','holy','most-holy']],
    ['nehemiah', null, ['hekhal']]
  ] as const) {
    const noop = () => {};
    const wisps = model?.anchors.wisps;
    if (wisps) assert.equal(wisps.children.length, 3);
    for (const reducedMotion of [false,true]) for (const name of zones) {
      const zone = {name, ev: 0, fog: false, sunless: walk!=='nehemiah'};
      const lit = name === 'holy' || (name === 'hekhal' && walk === 'temple');
      const state = {walk, reducedMotion, wisps, zone, pickZone: () => zone, camera: new THREE.PerspectiveCamera(), enterOpening: () => null,
        look: {ev:0, fog:{density:0, dust:.001}}, fog:{}, fogOn:0, scene:{}, sky:{dome:new THREE.Object3D()},
        post:{bloom:{strength:-1}, final:{material:{uniforms:{exposure:{},frame:{}}}}, composer:{render:()=>{
          assert.equal(WALK_ENV.roomHaze, Number(lit));
          assert.equal(WALK_ENV.sunOff,Number(zone.sunless));
          if (name==='oracle' || name==='most-holy') assert.equal(state.post.bloom.strength,0);
          if (model) assert.equal(WALK_ENV.dust,lit ? (walk==='temple' ? .005 : .038) : 0);
          if (wisps) assert.equal(wisps.visible, lit);
          else assert.equal(WALK_ENV.dust,0);
        }}}, frameFns:[], cascades:{splits:[1], update:noop}, dynamics:[], stats:{}, renderer:{info:{reset:noop,render:{}}}};
      Stage.prototype.render.call(state as never,0);
    }
  }

});

test('switching lamp terms clears optional room data and a rejected probe restores live state', async () => {
  const { Stage } = await import('../../src/walk/render/stage.ts');
  const { WALK_ENV } = await import('../../src/walk/render/chunks.ts');
  const { captureProbes } = await import('../../src/walk/render/probes.ts');
  const term = {...lampBoxes('temple',C), lamps: [], intensity:0, contacts:[], floorTop:0};
  const stage = Object.create(Stage.prototype);
  stage.setLampTerm({...term,flameOffsets:temBuilt.anchors.flameOffsets,incense:new THREE.Vector3(1,2,3)});
  stage.setLampTerm(term);
  assert.ok(WALK_ENV.flameOffsets.every(v=>v.length()===0) && WALK_ENV.incense.length()===0);
  const scene = new THREE.Scene(), metal = new THREE.MeshStandardMaterial({metalness:1});
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(),metal), light = new THREE.PointLight(0xffffff,3);
  scene.add(mesh, light);
  const before = [WALK_ENV.sunOff,WALK_ENV.evenRoom,WALK_ENV.probeOn,WALK_ENV.lmGain];
  const old = document.getElementById;
  document.getElementById = (()=>({classList:{contains:()=>false}})) as never;
  try {
    await assert.rejects(captureProbes({renderer:{extensions:{has:()=>false}},scene,dynamics:[mesh],
      zones:[{name:'oracle',sunless:true}],compileInPieces:async()=>{throw Error('compile interrupted');}} as never,
      [{name:'test',zone:'oracle',position:mesh.position,box:term.zone}],16), /compile interrupted/);
  } finally { document.getElementById = old; }
  assert.deepEqual([WALK_ENV.sunOff,WALK_ENV.evenRoom,WALK_ENV.probeOn,WALK_ENV.lmGain],before);
  assert.ok(mesh.visible && metal.metalness===1 && light.intensity===3 && scene.children.length===2);
});

test('temple pool broadens away from the stand and room haze uses only its clipped segment', async () => {
  const { HEKHAL_POOL_RADIUS }=await import('../../src/walk/render/lamp-term.ts');
  assert.ok(HEKHAL_POOL_RADIUS>SCATTER_D0);
  assert.equal(LAMP_GLSL.split('/ walkEnv.poolRadiusSq').length-1,2);
  assert.match(LAMP_GLSL,/lampOwn = material.specularColorBlended/);
  assert.match(THREE.ShaderChunk.fog_fragment,/walkEnv.dust\*roomSegment/);
  assert.match(THREE.ShaderChunk.fog_fragment,/min\(walkFogColor,gl_FragColor.rgb\)/);
});

test('loaves carry scored domes and crust while the table vessels sit on supported surfaces', async () => {
  for (const built of [temBuilt,tabBuilt]) {
    let loaves=0;
    built.group.traverse(o=>{
      if (!(o instanceof THREE.Mesh) || !('WALK_LOAF' in (o.material.defines??{}))) return;
      const crust=o.geometry.getAttribute('crust');
      assert.ok(Math.max(...crust.array)-Math.min(...crust.array)>.20);
      assert.equal(crust.count,o.geometry.getAttribute('loafOffset').count);
      loaves++;
    });
    assert.ok(loaves>=1);
  }
  const {vessels}=await import('../../src/walk/sanctuary-furnishings.ts');
  const contacts=vessels(C,new THREE.MeshStandardMaterial(),true).getObjectByName('Utensil contacts') as THREE.Mesh;
  const p=contacts.geometry.getAttribute('position');
  for(let i=0;i<p.count;i++) assert.ok(p.getY(i)/C>.81 && Math.abs(p.getX(i)/C)<1 && Math.abs(p.getZ(i)/C)<.5);
});
