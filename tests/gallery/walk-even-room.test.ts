import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

const { installChunks, evenRoomAo, AO_EVEN_GLSL } = await import('../../src/walk/render/chunks.ts');
installChunks();
const AO = (THREE.ShaderChunk as Record<string, string>).aomap_fragment!;
const { buildTabernacle: bTab } = await import('../../src/walk/tabernacle.ts');
const { buildTemple: bTem } = await import('../../src/walk/temple.ts');
const buildTab = () => bTab(.445), buildTem = () => bTem(.445, { time: () => 0 });

// Round 6 P1-1: the board seams' baked AO may not modulate the even rooms' constant irradiance.
test('even room: the installed aomap chunk takes the AO to 1 inside the even box, before the AO is applied', () => {
  const clamp = AO.indexOf('ambientOcclusion = mix( ambientOcclusion, 1.0, aoEven.x * aoEven.y * aoEven.z )');
  const apply = AO.indexOf('reflectedLight.indirectDiffuse *= ambientOcclusion;');
  assert.ok(clamp > 0, 'the clamp is in the installed chunk');
  assert.ok(apply > clamp, 'the clamp comes before every use of ambientOcclusion');
  assert.ok(AO.indexOf('float ambientOcclusion') < clamp);
  assert.match(AO_EVEN_GLSL, /walkEnv\.evenRoom > 0\.0 && walkEnv\.probeOn > 0\.5/);
});

test('even room: the clamp tests the same box as the lightmap irradiance replacement', () => {
  const box = /step\( walkEnv\.probeMin - 0\.3, vWalkWorld \) \* step\( vWalkWorld, walkEnv\.probeMax \+ 0\.3 \)/;
  assert.match(AO_EVEN_GLSL, box);
  assert.match((THREE.ShaderChunk as Record<string, string>).lights_fragment_maps!, /evenInside = step\(walkEnv\.probeMin - \.3, vWalkWorld\) \* step\(vWalkWorld, walkEnv\.probeMax \+ \.3\)/);
});

test('even room: the AO factor is 1 inside the box (and its 0.3 m margin), the baked value outside and in any lit room', () => {
  const C = .445;
  const mhp = new THREE.Box3(new THREE.Vector3(C * -35, 0, C * -5), new THREE.Vector3(C * -26, C * 10, C * 5));
  for (const ao of [0, .4, .9]) {
    assert.equal(evenRoomAo(ao, new THREE.Vector3(C * -30, C * 3, 0), mhp, .5, 1), 1);
    assert.equal(evenRoomAo(ao, new THREE.Vector3(mhp.min.x - .25, 1, 0), mhp, .5, 1), 1, 'the wall faces sit on the box edge');
    assert.equal(evenRoomAo(ao, new THREE.Vector3(C * -15, C * 3, 0), mhp, .5, 1), ao, 'Holy Place fragments keep their AO');
    assert.equal(evenRoomAo(ao, new THREE.Vector3(C * -30, C * 3, 0), mhp, 0, 1), ao, 'in a lit zone (evenRoom 0) nothing changes');
    assert.equal(evenRoomAo(ao, new THREE.Vector3(C * -30, C * 3, 0), mhp, .5, 0), ao, 'probe off: nothing changes');
  }
});

// The even plane now clamps the baked AO alone. Round 6 also flattened the walls' reflection to one constant there; the ruling of 2026-12-22 put the room's
// own reflection in its place (walk-room-gold.test.ts).
test('even room: the AO clamp is guarded by WALK_EVEN_PLANE in the installed shaders', () => {
  assert.match(AO_EVEN_GLSL, /^#ifdef WALK_EVEN_PLANE/);
  assert.ok(AO.includes('#ifdef WALK_EVEN_PLANE'), 'the installed aomap chunk carries the guard');
  assert.equal(evenRoomAo(0.3, new THREE.Vector3(0, 1, 0), new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 3, 1)), .5, 1, false), 0.3, 'not an even plane: the baked AO stays');
  assert.equal(evenRoomAo(0.3, new THREE.Vector3(0, 1, 0), new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 3, 1)), .5, 1, true), 1);
});
test('even room: wall and ceiling leaf carry WALK_EVEN_PLANE; ark, cherubim, floor and furniture do not (both sanctuaries)', async () => {
  const { buildTabernacle } = await import('../../src/walk/tabernacle.ts');
  const { buildTemple } = await import('../../src/walk/temple.ts');
  const seen = (root: THREE.Object3D) => {
    const m = new Map<string, boolean>();
    root.traverse(o => { const mesh = o as THREE.Mesh; if (!mesh.isMesh) return; for (const mat of ([] as THREE.Material[]).concat(mesh.material)) m.set(mat.name, 'WALK_EVEN_PLANE' in ((mat as THREE.MeshStandardMaterial).defines ?? {})); });
    return m;
  };
  const tab = seen(buildTabernacle(.445).group), tem = seen(buildTemple(.445, { time: () => 0 }).group);
  assert.equal(tab.get('Interior sheet gold'), true, 'tabernacle board walls');
  assert.equal(tem.get('Interior carved gold'), true, 'temple wall linings');
  assert.equal(tem.get('Interior beaten gold'), true, 'temple ceiling leaf');
  for (const [walk, m] of [['tabernacle', tab], ['temple', tem]] as const)
    for (const [name, flat] of m) if (/Ark gold|furnishing gold|gold floor|Interior gold$/.test(name)) assert.equal(flat, false, `${walk}: ${name} keeps its form`);
  assert.ok([...tab.keys()].some(n => /Ark gold/.test(n)) && [...tem.keys()].some(n => /Ark gold/.test(n)), 'the ark materials were found');
});
test('even room: the batched clone keeps WALK_EVEN_PLANE (Material.copy resets defines; lightmap.ts keeps a whitelist, and the define was lost there once)', async () => {
  const { readFileSync } = await import('node:fs');
  const keep = readFileSync(new URL('../../src/walk/render/lightmap.ts', import.meta.url), 'utf8');
  for (const d of ['AUTHORED_ENV', 'EVEN_PLANE', 'HAM', 'HAM_C', 'HAM_F', 'HAM_M', 'HAM_S', 'SHEET_TILT', 'SHEET_ROUGH', 'CAVITY', 'SCATTER', 'SCATTER_OWN', 'GROUND', 'UPFLOOR', 'ONE_PIECE']) assert.match(keep, new RegExp(`WALK_\\([A-Z_|]*\\b${d}\\b[A-Z_|]*\\)`), `WALK_${d} survives the batched clone`);
});

// Round 6 A2b (F1): hammering per finish, each sheet's tilt, and what the even room keeps of them.
test('A2b: the hammer scale is per finish (walls beaten, statue and chest at phase A\'s 0.035 / 0.012), and only wall leaf tilts by the sheet', async () => {
  const { sanctuaryGold, applyArkGold } = await import('../../src/walk/render/illumination.ts');
  const def = (f: string) => sanctuaryGold('t', null, .28, THREE.FrontSide, f as never).defines as Record<string, string>;
  for (const f of ['leaf', 'carved']) { assert.ok(+def(f).WALK_HAM! >= 1, `${f} is beaten as hard as A2 or harder`); assert.equal(+def(f).WALK_SHEET_TILT!, 1); assert.ok(Math.abs(+def(f).WALK_SHEET_ROUGH! - 0.20) < 1e-9, 'per-sheet roughness +-0.10'); }
  for (const f of ['statue', 'ark']) { assert.ok(Math.abs(+def(f).WALK_HAM! * 0.15 - 0.035) < 1e-3, `${f}: tilt 0.035`); assert.ok(!('WALK_SHEET_TILT' in def(f))); }
  for (const f of ['furniture', 'floor']) assert.ok(!('WALK_SHEET_TILT' in def(f)), `${f}: no per-sheet tilt`);
  const root = new THREE.Group();
  for (const tag of ['crown', 'body', 'recess', 'pole']) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); m.userData.arkPart = tag; root.add(m); }
  applyArkGold(root);
  for (const m of root.children as THREE.Mesh[]) {
    const d = (m.material as THREE.MeshStandardMaterial).defines as Record<string, string>;
    assert.ok(Math.abs(+d.WALK_HAM! * 0.15 - 0.035) < 1e-3, `chest ${m.userData.arkPart}: phase A's hammer scale, whatever finish lends its tone`);
    assert.ok(!('WALK_SHEET_TILT' in d), 'no sheet tilt on the chest');
    assert.equal('WALK_CAVITY' in d, m.userData.arkPart === 'recess', 'only the recessed panels carry the cavity term');
  }
  const NFM = (THREE.ShaderChunk as Record<string, string>).normal_fragment_maps!;
  assert.match(NFM, /float hamSwell = WALK_HAM \* /); assert.match(NFM, /float hamH = hamSwell \+ WALK_HAM \* \(/);
  assert.match(NFM, /vec2 sheetD = vec2\( dot\( dFdx\( vWalkWorld \), sheetT \), dot\( dFdy\( vWalkWorld \), sheetT \) \);/, 'the tilt is a plane: its derivative is analytic, no step at a seam');
  const tilt = /vec3 sheetT = WALK_SHEET_TILT \* ([\d.]+) \*/.exec(NFM);
  // D33 halved the tilt when the wall started reflecting its room. Check the
  // angle in the installed shader, allowing for its four-decimal slope.
  assert.ok(tilt, 'sheet tilt is present');
  const degrees = Math.atan(+tilt[1]! * Math.hypot(.5, 1, .5)) * 180 / Math.PI;
  assert.ok(Math.abs(degrees - 0.6) < 0.01, `expected a 0.6 degree sheet tilt, got ${degrees}`);
});

// Round 6 A2c (F13): the hammering's scale. Wall leaf is carried by the 2 cm octave; the 9 cm one is a trace; the robe and the chest are untouched.
test('A2c F13: wall leaf is beaten at 1 to 3 cm (the fine octave carries it, the 9 cm one is a trace); statue, ark, furniture and the chest keep A2b\'s octaves', async () => {
  const { sanctuaryGold, applyArkGold, FINISH } = await import('../../src/walk/render/illumination.ts');
  const { HAM_DEFAULT } = await import('../../src/walk/render/chunks.ts');
  assert.deepEqual({ ...HAM_DEFAULT }, { coarse: 0.15, fine: 0.05, mid: 0, swell: 0.06 }, 'a finish that names no octave gets A2b\'s');
  const def = (f: string) => sanctuaryGold('t', null, .28, THREE.FrontSide, f as never).defines as Record<string, string>;
  for (const f of ['leaf', 'carved'] as const) {
    const d = def(f), ham = +d.WALK_HAM!, c = +d.WALK_HAM_C! * ham, fine = +d.WALK_HAM_F! * ham, mid = +d.WALK_HAM_M! * ham;
    assert.ok(c <= 0.10 && c >= 0.03, `${f}: the 9 cm octave is a trace, not gone (${c.toFixed(3)}; A2b 0.21)`);
    assert.ok(fine >= 0.12 && fine <= 0.20, `${f}: the 2 cm octave carries the surface (${fine.toFixed(3)}; A2b 0.07)`);
    assert.ok(fine >= 1.8 * c, 'fine over coarse');
    assert.ok(mid > c && mid <= fine, `${f}: the 4 cm stand-in sits between them (${mid.toFixed(3)})`);
    assert.ok(Math.hypot(c, fine) >= 0.6 * Math.hypot(0.21, 0.07) && Math.hypot(c, fine) <= 1.1 * Math.hypot(0.21, 0.07), 'the amount is kept, the scale is changed');
    assert.equal(FINISH[f].hamS, undefined, 'the swell (kept out of the even room already) is as it was');
  }
  for (const f of ['statue', 'ark', 'furniture']) for (const k of ['WALK_HAM_C', 'WALK_HAM_F', 'WALK_HAM_M', 'WALK_HAM_S']) assert.ok(!(k in def(f)), `${f} names no ${k}: untouched`);
  assert.ok(+def('floor').WALK_HAM_C! <= 0.05 && +def('floor').WALK_HAM_S! <= 0.03, 'the floor\'s slabs are polished: no 9 cm clouds, hardly a swell');
  const root = new THREE.Group();
  for (const tag of ['crown', 'body', 'recess', 'pole']) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); m.userData.arkPart = tag; root.add(m); }
  applyArkGold(root);
  for (const m of root.children as THREE.Mesh[]) for (const k of ['WALK_HAM_C', 'WALK_HAM_F', 'WALK_HAM_M', 'WALK_HAM_S'])
    assert.ok(!(k in ((m.material as THREE.MeshStandardMaterial).defines ?? {})), `chest ${m.userData.arkPart}: the body borrows the carved tone, not the wall's hammering (${k})`);
  const NFM = (THREE.ShaderChunk as Record<string, string>).normal_fragment_maps!;
  assert.match(NFM,/vec3 hammerPoint = vWalkWorld;\s*#ifdef WALK_SOCKET/);
  assert.match(NFM, /WALK_HAM_C \* 0\.09 \/ 6\.2832 \* 2\.0 \* walkNoise3\( hammerPoint \/ 0\.09 \)/);
  assert.match(NFM, /hamFineFade \* WALK_HAM_F \* 0\.02 \/ 6\.2832 \* 2\.0 \* walkNoise3\( hammerPoint \/ 0\.02 \+ 5\.0 \)/);
  assert.match(NFM, /\( 1\.0 - hamFineFade \) \* \( 1\.0 - smoothstep\( 0\.014, 0\.04, hamFp \) \) \* WALK_HAM_M \* 0\.04/, 'the 4 cm octave only stands in as the 2 cm one fades: zero where that one is whole');
  assert.match(NFM, /float hamFineFade = 1\.0 - smoothstep\( 0\.007, 0\.02, hamFp \);/);
  assert.match(NFM, /WALK_HAM_S \* 0\.32/);
});

// Round 6 A2c (F10): the gold floor takes the room's flat level of baked light, so the door's baked sun patch cannot lie on a metal floor.
test('A2c F10: the temple\'s gold floor reads the room\'s flat baked level, not the lightmap texel; nothing else does', () => {
  const LFM = (THREE.ShaderChunk as Record<string, string>).lights_fragment_maps!;
  const at = LFM.indexOf('#if defined( WALK_GROUND ) && defined( WALK_LEAF )');
  assert.ok(at > 0);
  const block = LFM.slice(at, LFM.indexOf('// A whole-room irradiance', at));
  assert.match(block, /lightMapIrradiance = vec3\( WALK_INTERIOR_FILL \);/);
  assert.doesNotMatch(block, /\+=|lamp|viewMatrix|geometryNormal|texture2D|max\(/, 'a level: no source, no direction, no texel, nothing added');
  assert.ok(at > LFM.indexOf('lightMapIrradiance = max(lightMapIrradiance, vec3(WALK_INDIRECT_FLOOR));'), 'after the fills it replaces');
  assert.ok(at < LFM.indexOf('if (evenInside.x * evenInside.y * evenInside.z > .5) lightMapIrradiance = vec3(walkEnv.evenRoom);'), 'the oracle\'s own even level still rules there');
  assert.ok(at < LFM.indexOf('lightMapIrradiance *= walkContact * walkShade;'), 'tables and stands keep their seats');
  for (const [walk, build] of [['tabernacle', buildTab], ['temple', buildTem]] as const) {
    const both = new Set<string>();
    build().group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && !Array.isArray(m) && m.defines && 'WALK_GROUND' in m.defines && 'WALK_LEAF' in m.defines) both.add(m.name); });
    assert.deepEqual([...both], walk === 'temple' ? ['Interior gold floor'] : [], `${walk}: only the temple's gold floor`);
  }
});

// D33 replaced the old wall #ifdef / #else with a direct #ifndef. Nested
// material guards have their own #else, so check the enclosing branch.
function nonWallBranch(shader: string, at: number) {
  const start = shader.lastIndexOf('#ifndef WALK_EVEN_PLANE', at);
  assert.ok(start >= 0, 'reflection floor needs the non-wall guard');
  const prefix = shader.slice(start, at);
  let depth = 0;
  for (const [, directive] of prefix.matchAll(/^\s*#(if|ifdef|ifndef|else|elif|endif)\b/gm)) {
    if (directive === 'endif') depth--;
    else if (directive === 'else' || directive === 'elif') assert.ok(depth > 1, 'floor crossed into the wall branch');
    else depth++;
    assert.ok(depth > 0, 'floor follows the end of the non-wall guard');
  }
  return prefix;
}

test('nested material branches cannot hide a reflection floor outside the non-wall guard', () => {
  const start = '#ifndef WALK_EVEN_PLANE\n#ifdef WALK_GROUND\n#else\n#endif\n';
  assert.equal(nonWallBranch(start, start.length), start);
  for (const end of ['#else', '#elif OTHER', '#endif']) {
    const shader = start + end;
    assert.throws(() => nonWallBranch(shader, shader.length), /wall/);
  }
});

// Round 6 A2c (F12): the furniture finish keeps a floor on its up-facing faces in the lamp rooms; the ark and the statues are untouched.
test('A2c F12: the furniture up-face floor is a floor on a reflection outside the even box, zero-effect on the ark, the chest and the statues', async () => {
  const { sanctuaryGold, applyArkGold } = await import('../../src/walk/render/illumination.ts');
  const { FURNITURE_UPFLOOR, OBJECT_FLOOR, objectFloor, OBJECT_FLOOR_UP } = await import('../../src/walk/render/ark-term.ts');
  assert.ok(FURNITURE_UPFLOOR > 0.5 && FURNITURE_UPFLOOR < OBJECT_FLOOR && FURNITURE_UPFLOOR < 1, `lower than the inner room's, and never above the level a wall is seen at (${FURNITURE_UPFLOOR})`);
  const def = (f: string) => sanctuaryGold('t', null, .28, THREE.FrontSide, f as never).defines as Record<string, string>;
  assert.equal(+def('furniture').WALK_UPFLOOR!, FURNITURE_UPFLOOR);
  for (const f of ['leaf', 'carved', 'floor', 'ark', 'statue']) assert.ok(!('WALK_UPFLOOR' in def(f)), `${f} carries no furniture floor`);
  const root = new THREE.Group();
  for (const tag of ['crown', 'body', 'recess', 'pole']) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); m.userData.arkPart = tag; root.add(m); }
  applyArkGold(root);
  for (const m of root.children as THREE.Mesh[]) assert.ok(!('WALK_UPFLOOR' in ((m.material as THREE.MeshStandardMaterial).defines ?? {})), `chest ${m.userData.arkPart} (the poles borrow the furniture tone only)`);
  for (const [walk, build] of [['tabernacle', buildTab], ['temple', buildTem]] as const) build().group.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && !Array.isArray(m) && /Ark gold/.test(m.name)) assert.ok(!('WALK_UPFLOOR' in (m.defines ?? {})), `${walk}: ${m.name}`);
  });
  const LFM = (THREE.ShaderChunk as Record<string, string>).lights_fragment_maps!;
  const at = LFM.indexOf('#ifdef WALK_UPFLOOR'), end = LFM.indexOf('#endif', at), block = LFM.slice(at, end);
  assert.ok(at > LFM.indexOf('walkObEven = true;'), 'after the even-room rule');
  assert.match(block, /if \( ! walkObEven \) \{/, 'an object that took the inner room\'s rule takes nothing here: never floored twice');
  assert.match(block, /vec3 walkUpF = WALK_UPFLOOR \* getIBLRadiance\( walkHzU, walkHzU, material\.roughness \);/, 'a share of the horizon\'s own level');
  assert.match(block, /walkIblR = mix\( walkIblR, max\( walkIblR, walkUpF \* \(/, 'a max(): a floor, never a darkening and never above the floor value');
  assert.match(block, new RegExp(`float walkUpUp = smoothstep\\( ${OBJECT_FLOOR_UP[0].toFixed(2)}, ${OBJECT_FLOOR_UP[1].toFixed(2)}, normalize\\( \\( vec4\\( geometryNormal, 0\\.0 \\) \\* viewMatrix \\)\\.xyz \\)\\.y \\);`), 'by how far the face looks up');
  assert.doesNotMatch(block, /lampW|lampN|walkEnv\.lamps|lampColor|\+=|sunDir/, 'no lamp weight, no direction, nothing added');
  nonWallBranch(LFM, at);
  for (const lv of [0.05, 0.3, 0.6, 0.9]) {
    const out = objectFloor(lv, 1, 1, FURNITURE_UPFLOOR);
    assert.ok(out >= lv && out <= Math.max(lv, FURNITURE_UPFLOOR) + 1e-12, 'never darkens, never lifts above the floor value');
    assert.equal(objectFloor(lv, 1, 0, FURNITURE_UPFLOOR), lv, 'a stem or an apron (upright) is untouched');
    assert.ok(objectFloor(lv, 1, 1, FURNITURE_UPFLOOR) <= objectFloor(lv, 1, 1) + 1e-12, 'never more than the inner room\'s rule gives');
  }
});

// Round 6 A2b (F4, F5, F6): the chest in the inner rooms. Three terms; each a floor on a reflection or a darkening, none a light.
const { arkTermOf, arkContactFactor, arkCavityFactor, objectFloor, ARK_CONTACT, ARK_CONTACT_REACH, ARK_CAVITY, ARK_CAVITY_BAND, OBJECT_FLOOR, GROUND_FLOOR, OBJECT_FLOOR_FORM, OBJECT_FLOOR_UP } = await import('../../src/walk/render/ark-term.ts');
const { ARK_GLSL, LAMP_GLSL } = await import('../../src/walk/render/chunks.ts');
test('A2b: the object floor is a floor on the reflection, never above the horizon\'s own level', () => {
  assert.ok(OBJECT_FLOOR >= 0.72 && OBJECT_FLOOR <= 1, `objects keep at least the review's 0.72 of the horizon level and never more than the level itself (${OBJECT_FLOOR})`);
  assert.ok(GROUND_FLOOR >= 0.5 && GROUND_FLOOR <= OBJECT_FLOOR, 'the floor keeps less than an object does');
  assert.ok(OBJECT_FLOOR_FORM > 0 && OBJECT_FLOOR_FORM <= 0.3);
  for (const hz of [0.2, 0.56, 1]) for (const lv of [0, 0.05, 0.22, 0.4, 0.56, 0.9, 2]) {
    const out = objectFloor(lv * hz, hz);
    assert.ok(out >= lv * hz - 1e-12, 'never darkens');
    assert.ok(out <= Math.max(lv * hz, OBJECT_FLOOR * hz) + 1e-12, 'never lifts anything above the floor, so never above the horizon level');
    assert.ok(out >= OBJECT_FLOOR * hz * (1 - OBJECT_FLOOR_FORM) - 1e-12, 'the floor holds');
    if (lv >= OBJECT_FLOOR) assert.equal(out, lv * hz, 'a level above the floor is untouched');
  }
  assert.ok(objectFloor(0.05, 1) < objectFloor(0.5, 1), 'form still shows under the floor');
  const LFM = (THREE.ShaderChunk as Record<string, string>).lights_fragment_maps!;
  const at = LFM.indexOf('walkIblR = mix( walkIblR, max( walkIblR, walkObF * (');
  assert.ok(at > 0, 'the floor is a max() on the reflection, mixed in by how far the face looks up');
  assert.match(LFM.slice(at - 1200, at + 260), new RegExp(`float walkObUp = smoothstep\\( ${OBJECT_FLOOR_UP[0].toFixed(2)}, ${OBJECT_FLOOR_UP[1].toFixed(2)}, normalize\\( \\( vec4\\( geometryNormal, 0\\.0 \\) \\* viewMatrix \\)\\.xyz \\)\\.y \\);[\\s\\S]*\\), walkObUp \\);`));
  for (const lv of [0.02, 0.2, 0.5]) { assert.equal(objectFloor(lv, 1, 0), lv, 'a vertical face keeps its own level'); assert.equal(objectFloor(lv, 1, -1), lv, 'so does an underside'); assert.ok(objectFloor(lv, 1, 0.6) < objectFloor(lv, 1, 1)); }
  assert.ok(OBJECT_FLOOR_UP[0] >= 0.2 && OBJECT_FLOOR_UP[1] <= 0.95 && OBJECT_FLOOR_UP[0] < OBJECT_FLOOR_UP[1]);
  const elevation = Math.sin(35*Math.PI/180);
  assert.ok(objectFloor(.22,1,0,OBJECT_FLOOR,elevation)>=.90);
  assert.equal(objectFloor(.22,1,-1,OBJECT_FLOOR,elevation),.22);
  assert.match(LFM,/reflect\(-geometryViewDir, geometryNormal\)/);
  assert.match(LFM,/walkObUp = max\(walkObUp, walkObRefl\)/);
  assert.match(THREE.ShaderChunk.lights_fragment_end,/float walkCeil = WALK_OBJ_CEIL;[\s\S]*walkEvenLevel \* walkCeil/);   // the body's ceiling; wings take 1.0 (B5 K8)
  const branch = nonWallBranch(LFM, at);
  assert.match(branch, /if \( walkEnv\.evenRoom > 0\.0 && walkEnv\.probeOn > 0\.5 \)/, 'only with the camera in the even room');
  assert.match(branch, /walkObIn = step\( walkEnv\.probeMin - 0\.3, vWalkWorld \) \* step\( vWalkWorld, walkEnv\.probeMax \+ 0\.3 \)/, 'and only inside its box');
  assert.match(branch, new RegExp(`float walkObK = ${OBJECT_FLOOR.toFixed(4)};`));
  assert.match(branch, new RegExp(`float walkObK = ${GROUND_FLOOR.toFixed(4)};`));
});
for (const [walk, build] of [['tabernacle', buildTab], ['temple', buildTem]] as const) {
  test(`A2b ${walk}: the chest's contact and cavity are darkenings, bounded, with no lamp weight in them`, async () => {
    const { lampBoxes } = await import('../../src/walk/render/lamp-term.ts');
    const C = .445, term = arkTermOf(build().group, C)!;
    assert.ok(term, 'the chest was found');
    const { even } = lampBoxes(walk, C);
    assert.ok(even.containsPoint(new THREE.Vector3(term.foot.x, 1, term.foot.y)), 'the chest stands in the inner room');
    assert.deepEqual([term.foot.z, term.foot.w].sort().map((v) => +(v / C).toFixed(3)), [0.75, 1.25], 'footprint 2.5 x 1.5 cubits, square to the room');
    assert.ok(ARK_CONTACT > 0 && ARK_CONTACT <= 0.3 && ARK_CONTACT_REACH <= 0.5 * C + 1e-9, 'gone by half a cubit');
    const floorTop = walk === 'tabernacle' ? 0.08 : C * 0.15 + 0.05, y = floorTop - 0.01;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const edge = new THREE.Vector3(term.foot.x + dx * (term.foot.z + 0.001), y, term.foot.y + dz * (term.foot.w + 0.001));
      assert.ok(Math.abs(arkContactFactor(edge, term, floorTop) - (1 - ARK_CONTACT)) < 1e-3, 'the same on all four sides');
      const away = new THREE.Vector3(term.foot.x + dx * (term.foot.z + ARK_CONTACT_REACH + 0.001), y, term.foot.y + dz * (term.foot.w + ARK_CONTACT_REACH + 0.001));
      assert.equal(arkContactFactor(away, term, floorTop), 1, 'exactly 1 beyond the reach');
    }
    for (let i = 0; i < 400; i++) {
      const p = new THREE.Vector3(term.foot.x + (i % 20 - 10) * 0.12, (i % 7) * 0.2, term.foot.y + (Math.floor(i / 20) - 10) * 0.12);
      const f = arkContactFactor(p, term, floorTop); assert.ok(f <= 1 && f >= 1 - ARK_CONTACT - 1e-12, `contact in [1 - depth, 1]: ${f}`);
      if (p.y >= floorTop) assert.equal(f, 1, 'only the floor');
      for (const faceX of [true, false]) { const c = arkCavityFactor(p, faceX, term); assert.ok(c <= 1 && c >= 1 - ARK_CAVITY - 1e-12, `cavity in [1 - depth, 1]: ${c}`); }
    }
    assert.equal(arkContactFactor(new THREE.Vector3(term.foot.x, y, term.foot.y), { foot: new THREE.Vector4(0, 0, 0, 0) }, floorTop), 1, 'no chest (every other walk): untouched');
    // the cavity: full at a panel's frame, gone one band inside it, on a long face and on an end
    assert.ok(ARK_CAVITY > 0 && ARK_CAVITY <= 0.35 && ARK_CAVITY_BAND >= 0.015 && ARK_CAVITY_BAND <= 0.03, 'a band 1.5 to 3 cm wide');
    for (const faceX of [true, false]) {
      const half = faceX ? term.foot.w : term.foot.z, open = half - term.panel.z;
      const at = (u: number, v: number) => arkCavityFactor(faceX ? new THREE.Vector3(term.foot.x, term.panel.x + v, term.foot.y + u) : new THREE.Vector3(term.foot.x + u, term.panel.x + v, term.foot.y), faceX, term);
      assert.ok(Math.abs(at(open - 1e-4, 0) - (1 - ARK_CAVITY)) < 0.01, 'full depth at the frame');
      assert.equal(at(open - ARK_CAVITY_BAND - 1e-4, 0), 1, 'the panel beyond the band is untouched');
      assert.equal(at(0, 0), 1); assert.ok(at(0, term.panel.y - 1e-4) < 1 - ARK_CAVITY + 0.01, 'and along the top and bottom rails');
    }
  });
}
test('A2b: the installed shaders hold the chest terms to the same rule', () => {
  const LFB = (THREE.ShaderChunk as Record<string, string>).lights_fragment_begin!, LFM = (THREE.ShaderChunk as Record<string, string>).lights_fragment_maps!;
  assert.ok(LFB.indexOf(ARK_GLSL) > LFB.indexOf(LAMP_GLSL) + LAMP_GLSL.length - 1, 'the contact follows the lamp block, outside its weight branch');
  assert.doesNotMatch(ARK_GLSL, /lampW|lampN|walkEnv\.lamps|lampColor|evenRoom/, 'no lamp weight and no room switch in the contact');
  assert.match(ARK_GLSL, new RegExp(`walkContact \\*= 1\\.0 - ${ARK_CONTACT.toFixed(4)} \\* \\( 1\\.0 - smoothstep\\( 0\\.0, ${ARK_CONTACT_REACH.toFixed(3)}, length\\( arkQ \\) \\) \\);`));
  assert.doesNotMatch(ARK_GLSL, /\+=|reflectedLight|emissive|directLight/, 'it adds no light');
  const cav = LFM.indexOf('#ifdef WALK_CAVITY'), end = LFM.indexOf('#endif', cav);
  assert.ok(cav > 0);
  assert.match(LFM.slice(cav, end), new RegExp(`walkIblR \\*= 1\\.0 - ${ARK_CAVITY.toFixed(4)} \\* \\( 1\\.0 - smoothstep\\( 0\\.0, walkEnv\\.arkPanel\\.w, cavD \\) \\);`));
  assert.doesNotMatch(LFM.slice(cav, end), /\+=|lampW|viewMatrix|geometryViewDir/, 'the cavity adds nothing and has no direction');
});

test('only the inner figures and chest cap outgoing specular at 110 percent of the horizon', async () => {
  const { sanctuaryGold, FINISH, applyArkGold } = await import('../../src/walk/render/illumination.ts');
  const statue = sanctuaryGold('figure', null, .28, THREE.FrontSide, 'statue');
  assert.deepEqual([statue.roughness, statue.envMapIntensity, FINISH.statue.sheetRough], [.52, 1, .10]);
  assert.equal(+statue.defines!.WALK_OBJ_CEIL, 1.1);
  assert.ok(!('WALK_OBJ_CEIL' in sanctuaryGold('wall').defines!));
  const chest = new THREE.Group();
  for (const part of ['body', 'crown', 'recess', 'pole']) {
    const mesh = new THREE.Mesh(); mesh.userData.arkPart = part; chest.add(mesh);
  }
  applyArkGold(chest);
  chest.children.forEach(mesh => assert.equal(+(mesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.defines!.WALK_OBJ_CEIL, 1.1));
  assert.match(THREE.ShaderChunk.lights_fragment_end, /if \( walkObEven \)\s*\{\s*float walkCeil = WALK_OBJ_CEIL;[\s\S]*?reflectedLight.indirectSpecular = min/);
});

test('sanctuary finishes keep their prescribed roughness and soot belongs to wall leaf only', async () => {
  const {sanctuaryGold} = await import('../../src/walk/render/illumination.ts');
  const {unbakedSurface} = await import('../../src/walk/render/lightmap.ts');
  for(const [finish,lo,hi] of [['leaf',.30,.52],['carved',.30,.52],['floor',.40,.55],['statue',.45,.58],['furniture',.16,.34]] as const){
    const mat=unbakedSurface(sanctuaryGold('test',null,.28,THREE.FrontSide,finish));
    assert.equal(+mat.defines!.WALK_FINISH_MIN,lo);
    assert.equal(+mat.defines!.WALK_FINISH_MAX,hi);
    assert.equal('WALK_WALL_WEAR' in mat.defines!,finish==='leaf'||finish==='carved');
  }
  assert.match(THREE.ShaderChunk.color_fragment,/walkEnv.evenRoom == 0.0 && vWalkWorld.x > walkEnv.keepMax.x/);
});

test('temple door leaves and frames share the leaf conductor and keep the door double sided', async () => {
  const {buildTemple} = await import('../../src/walk/temple.ts');
  const {sanctuaryGold} = await import('../../src/walk/render/illumination.ts');
  const leaf = sanctuaryGold('wall');
  const seen = new Set<string>();
  buildTemple(.445).group.traverse(node=>{
    if (!(node instanceof THREE.Mesh)) return;
    const m = node.material;
    if (!['Door olive','Olive wood'].includes(m.name)) return;
    seen.add(m.name);
    assert.equal(m.metalness,1);
    assert.equal(m.color.getHex(),leaf.color.getHex());
    assert.ok('WALK_LEAF' in m.defines);
    assert.equal(m.side,m.name==='Door olive' ? THREE.DoubleSide : THREE.FrontSide);
  });
  assert.equal(seen.size,2);
});
