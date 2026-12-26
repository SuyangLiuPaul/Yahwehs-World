import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box, GameDef } from '../../src/games/core/contracts.ts';
import { tabernacleWorld, CORD_AT, CORD_REACH } from '../../src/games/games/tabernacle/world.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
import { boxData, rampFor } from '../../src/games/engine/mesh.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const game = JSON.parse(read('src/games/data/tabernacle.json')) as GameDef, all = quests(game);
const upTo = (id: string) => all.slice(0, all.findIndex(q => q.id === id) + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) }));
const hex = (c: number[]) => '#' + c.map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('');
const rgbOf = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// B4R3 item 10 (R2-P2-3 b), the inner linen's tone: replaced by B4R4 item 9 (two tones, #d9d2c2 and #c4bdae; tests/games/b4r4-tabernacle.test.ts).

test('the three inner walls are boards overlaid with gold (Exod 26:29) from the sockets to the roof, in every view; the linen hangs outside them', () => {
    // 2026-12-22: the linen of the far walls used to hang inside, and the cutaway showed a white room with coloured marks and no gold.
    for (const near of [{ x: 1, z: 1 }, { x: 1, z: -1 }, { x: -1, z: 1 }] as const) {
        const w = tabernacleWorld(upTo('t4.5'), undefined, undefined, { near });
        const boards = w.structure.filter(b => b[6].startsWith('gold') && b[4] > 9 && b[1] < .3);
        assert.ok(boards.filter(b => near.z > 0 ? b[2] < -5 : b[2] > 4.9).length >= 20, 'the far long side');
        if (near.x > 0) assert.ok(boards.filter(b => b[0] < -30).length >= 6, 'the west side');
        const before = w.structure.filter(b => b[4] > 2 && b[0] > -29.99 && b[0] < -1 && Math.abs(b[2]) < 5 && Math.abs(b[2]) > 4.6 && /linen|blue|purple|scarlet/.test(b[6]) && b[3] > .5);
        assert.deepEqual(before, [], 'no cloth hangs before the gold');
    }
});

test('B4R3 item 10 (R2-P2-3 a, R2-P3-8): cords, pegs, the hem and the eave shadow are one-texel lines; no strip thinner than a texel is left on the tent', () => {
    const w = tabernacleWorld(upTo('t5.5')), boxes = [...w.structure, ...w.near];
    const cords = w.lines.filter(l => l.kind === 'cord');
    assert.equal(cords.length, 6); assert.deepEqual([...CORD_AT], [-5, -15, -25], 'every ten cubits along the thirty');
    for (const sz of [-1, 1]) {
        const side = cords.filter(l => Math.sign(l.a[2]) === sz); assert.deepEqual(side.map(l => l.a[0]).sort((a, b) => a - b), [-25, -15, -5]);
        for (const l of side) { assert.ok(l.a[1] > 9 && l.a[1] <= 10.5, 'from the eave'); assert.equal(l.b[1], 0, 'to the sand'); assert.ok(Math.abs(Math.abs(l.b[2]) - Math.abs(l.a[2]) - CORD_REACH) < .1, 'five cubits out'); assert.equal(l.a[0], l.b[0]); assert.equal(l.near, sz === 1); }
    }
    assert.equal(w.lines.filter(l => l.kind === 'hem').length, 2); assert.equal(w.lines.filter(l => l.kind === 'eave').length, 2); assert.ok(w.lines.length <= 16);
    // the boxes they replace are gone: the stepped cord cubes, the box pegs, the .08 roof seams, the .1 hem and the .08 eave strip
    assert.equal(boxes.filter(b => b[6] === 'post' && b[3] === .15 && b[4] === .15).length, 0);
    assert.equal(boxes.filter(b => b[6] === 'hide@-2').length, 0, 'no roof seam, no box hem');
    assert.equal(boxes.filter(b => b[6] === 'post' && b[4] === .08).length, 0);
    // before any covering is laid there is nothing to tie down
    assert.equal(tabernacleWorld(upTo('t2.2')).lines.length, 0);
    // the scene hands them to the post pass; in the cutaway the near side's lines go with the near wall
    const scene = read('src/games/scene.ts');
    assert.match(scene, /this\.pipeline\.setLines\(this\.tabernacle \? this\.tabernacle\.lines\.filter\(l => !\(cut && l\.near\)\)\.sort\([^\n]*?\.map\(l => \(\{ a: l\.a, b: l\.b, colour: LINE_COLOUR\[l\.kind\], peg: l\.kind === 'cord' \}\)\) : \[\], LINE_COLOUR\.peg\);/);
    assert.match(scene, /cord: \[0x7d \/ 255, 0x6a \/ 255, 0x52 \/ 255\]/, 'the third ink, #7d6a52');
    assert.match(scene, /peg: rgb\(rampFor\('bronze'\)\.ramp\[1\]!\)/, 'the pegs are bronze (Exod 27:19), one step down');
});

test('B4R3 item 10: the post pass draws a world line one texel wide and solid: one texel in every column (or row) it crosses', () => {
    const pixel = read('src/games/engine/pixel.ts');
    assert.match(pixel, /if\(abs\(dl\.x\)>=abs\(dl\.y\)\)\{if\(abs\(dl\.x\)>\.01\)\{float tt=\(fc\.x\+\.5-sa\.x\)\/dl\.x;if\(tt>=0\.&&tt<=1\.&&floor\(sa\.y\+dl\.y\*tt\)==fc\.y\)t=tt;\}\}/);
    assert.match(pixel, /else\{float tt=\(fc\.y\+\.5-sa\.y\)\/dl\.y;if\(tt>=0\.&&tt<=1\.&&floor\(sa\.x\+dl\.x\*tt\)==fc\.x\)t=tt;\}/);
    assert.match(pixel, /if\(t>=0\.&&mix\(ca\.z,cb\.z,t\)\*\.5\+\.5<=d\+\.00008\)rgb=segC\[k\]\.rgb;/, 'hidden behind whatever stands in front');
    assert.match(pixel, /vec2 pe=floor\(sb\);if\(fc==pe\)rgb=pegC;else if\(fc==pe\+vec2\(1\.,0\.\)\)rgb\*=vec3\(\.62,\.55,\.62\);/, 'a one-texel peg and its one-texel shade');
    assert.match(pixel, /uniform mat4 viewProj;uniform vec3 segA\[16\];uniform vec3 segB\[16\];uniform vec4 segC\[16\];uniform float segN;uniform vec3 pegC;/);
    assert.equal(pixel.split('uniform vec3 lineC;').length - 1, 1, 'the horizon line colour keeps its own uniform name');
    assert.match(pixel, /this\.shader\.uniforms\.viewProj!\.value\.copy\(vp\);/);
    // the same rule in TypeScript: for any segment, exactly one texel per column when it runs mostly across, one per row when mostly up
    const on = (fx: number, fy: number, sa: number[], sb: number[]) => { const dx = sb[0]! - sa[0]!, dy = sb[1]! - sa[1]!; if (Math.abs(dx) >= Math.abs(dy)) { if (Math.abs(dx) <= .01) return false; const t = (fx + .5 - sa[0]!) / dx; return t >= 0 && t <= 1 && Math.floor(sa[1]! + dy * t) === fy; } const t = (fy + .5 - sa[1]!) / dy; return t >= 0 && t <= 1 && Math.floor(sa[0]! + dx * t) === fx; };
    let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let n = 0; n < 200; n++) {
        const sa = [rnd() * 200, rnd() * 120], sb = [rnd() * 200, rnd() * 120], across = Math.abs(sb[0]! - sa[0]!) >= Math.abs(sb[1]! - sa[1]!), k = across ? 0 : 1;
        if (Math.abs(sb[k]! - sa[k]!) < 3) continue;
        for (let c = Math.ceil(Math.min(sa[k]!, sb[k]!) - .5) + 1; c < Math.floor(Math.max(sa[k]!, sb[k]!) - .5); c++) { let hits = 0; for (let o = 0; o < 130 + 80; o++) if (across ? on(c, o, sa, sb) : on(o, c, sa, sb)) hits++; assert.equal(hits, 1, `segment ${n}, ${across ? 'column' : 'row'} ${c}`); }
    }
});
