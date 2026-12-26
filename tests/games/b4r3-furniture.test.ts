import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box, GameDef } from '../../src/games/core/contracts.ts';
import { arkBoxes, tableBoxes, incenseBoxes, lampstandBoxes, LAMP_X, LAMP_TOP } from '../../src/games/games/tabernacle/furniture.ts';
import { furnishingBoxes } from '../../src/games/games/tabernacle/parts.ts';
import { templeWorld, nearOf, NAVE_FLOOR } from '../../src/games/games/temple/world.ts';
import { carving } from '../../src/games/games/temple/masonry.ts';
import { transformPart } from '../../src/games/games/temple/parts.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
import { render } from './soft-render.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const ext = (bs: Box[], i: number) => [Math.min(...bs.map(b => b[i] as number)), Math.max(...bs.map(b => (b[i] as number) + (b[i + 3] as number)))] as [number, number];
const game = JSON.parse(read('src/games/data/temple.json')) as GameDef;
const upTo = (id: string) => { const all = quests(game); return all.slice(0, all.findIndex(q => q.id === id) + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) })); };

test('B4R3 item 11 (R2-P2-4): the gold furniture is plain boxes in three flat steps of one gold, and keeps the measures the text gives', () => {
    for (const [name, boxes] of [['ark', arkBoxes()], ['table', tableBoxes()], ['incense', incenseBoxes()], ['lampstand', lampstandBoxes()]] as const) {
        assert.ok(boxes.length <= 30, `${name}: ${boxes.length} boxes (the voxel shell had hundreds)`);
        for (const b of boxes) assert.ok(/^gold@c(-1|0|1)$/.test(b[6]) || (name === 'table' && b[6] === 'wool'), `${name}: ${b[6]} is a cast gold step (flat tone, no edge line, no dithered shade)`);
        assert.ok(new Set(boxes.filter(b => b[6].startsWith('gold')).map(b => b[6])).size === 3, `${name}: three steps`);
        assert.ok(boxes.every(b => b[1] >= 0), `${name} stands on the floor`);
    }
    // ark: 2.5 x 1.5 x 1.5 (Exod 25:10); its cover 2.5 x 1.5 (25:17)
    const chest = arkBoxes().filter(b => b[1] + b[4] <= 1.5 + 1e-9 && b[3] >= 2.5 && b[5] >= 1.5 && b[6] !== 'gold@c1');
    assert.deepEqual([ext(chest, 0), ext(chest, 1), ext(chest, 2)], [[-1.25, 1.25], [0, 1.38], [-.75, .75]]);
    const ark = arkBoxes(), cover = ark.find(b => Math.abs(b[1] - 1.5) < 1e-9 && b[3] === 2.5)!; assert.deepEqual([cover[3], cover[5]], [2.5, 1.5]);
    assert.ok(Math.abs(Math.max(...ark.filter(b => b !== cover && b[3] >= 2.5 && b[5] >= 1.5).map(b => b[1] + b[4])) - 1.5) < 1e-9, 'the chest, with its moulding, is a cubit and a half high; the cover lies on it');
    // table: 2 x 1 x 1.5 (Exod 25:23): the top's surface is at 1.5
    const top = tableBoxes().find(b => b[3] === 2 && b[5] === 1)!; assert.ok(Math.abs(top[1] + top[4] - 1.5) < 1e-9); assert.deepEqual([top[0], top[2]], [-1, -.5]);
    assert.equal(tableBoxes().filter(b => b[6] === 'wool').length, 2, 'the bread in two rows (Lev 24:6)');
    // incense altar: 1 x 1 x 2 with four horns (Exod 30:2)
    const body = incenseBoxes().filter(b => b[3] === 1 && b[5] === 1); assert.deepEqual([ext(body, 0), ext(body, 1), ext(body, 2)], [[-.5, .5], [0, 2], [-.5, .5]]);
    assert.equal(incenseBoxes().filter(b => b[1] === 2).length, 4, 'four horns');
    // the pieces the scene, the temple and the dioramas use are these
    assert.deepEqual(furnishingBoxes('ark'), arkBoxes()); assert.deepEqual(furnishingBoxes('table'), tableBoxes()); assert.deepEqual(furnishingBoxes('incense'), incenseBoxes()); assert.deepEqual(furnishingBoxes('lampstand'), lampstandBoxes());
    assert.doesNotMatch(read('src/games/games/tabernacle/parts.ts'), /buildMenorah|buildArkChest|buildShowbreadTable|buildIncenseAltar/, 'no voxel shell of a gold piece is left');
});

test('B4R3 item 11: the lampstand is a shaft and six branches as clean one-texel lines with a lamp at each tip: seven lamps', () => {
    const near = lampstandBoxes(1 / 12), t = .14;   // the tabernacle's Holy Place on a phone: 12 texels to the cubit
    const lamps = near.filter(b => b[6] === 'gold@c1'); assert.equal(lamps.length, 7);
    assert.deepEqual(lamps.map(b => +(b[0] + b[3] / 2).toFixed(2)).sort((a, b) => a - b), [...LAMP_X]);
    assert.ok(lamps.every(b => Math.abs(b[1] + b[4] - LAMP_TOP) < 1e-9), 'the seven lamps stand level (the scene sets its flames on them)');
    const lines = near.filter(b => b[6] === 'gold@c0'); assert.equal(lines.length, 1 + 3 * 3, 'a shaft and three pairs of branches (a bar and two uprights each)');
    for (const b of lines) assert.ok(Math.min(b[3], b[4]) <= t + 1e-9 && b[5] <= t + 1e-9, 'every branch is one line thick');
    assert.ok(t * 12 >= 1.4 && t * 12 <= 2, `a line is ${(t * 12).toFixed(1)} texels at that zoom`);
    // the scene's flames stand on the lamps
    assert.match(read('src/games/games/tabernacle/world.ts'), /w\.flames\.push\(\{ x: lamp\.x \+ \(i - 3\) \* \.47, y: 3,/);
    assert.deepEqual(LAMP_X.map((x, i) => +(x - (i - 3) * .47).toFixed(2)), [0, 0, 0, 0, 0, 0, 0]);
    // far away the lines thicken with the texel and the lamps thin out before they could run together: never a dotted line, never a lump
    for (const zoom of [12, 8, 6, 5, 4, 3, 2]) {
        const texel = 1 / zoom, b = lampstandBoxes(texel), line = Math.min(...b.filter(q => q[6] === 'gold@c0').map(q => q[5]))   /* every branch is a square rod: its depth is its thickness */, xs = b.filter(q => q[6] === 'gold@c1').map(q => q[0] + q[3] / 2).sort((p, q) => p - q);
        assert.ok(line >= Math.min(.5, texel * 1.3) - 1e-9 || line >= .14, `zoom ${zoom}: a line is ${(line * zoom).toFixed(2)} texels`);
        if (zoom >= 3) assert.ok(line * zoom >= 1.25, `zoom ${zoom}: a line is ${(line * zoom).toFixed(2)} texels: solid`);
        for (let i = 1; i < xs.length; i++) assert.ok((xs[i]! - xs[i - 1]! - line) * zoom >= 1 - 1e-9 || zoom < 3, `zoom ${zoom}: a texel or more between neighbouring branches`);
        assert.ok([3, 5, 7].includes(xs.length)); if (zoom >= 8) assert.equal(xs.length, 7);
        // in the picture: the columns between two branches really are empty at lamp height (no lump)
        if (zoom >= 3) { const s = render(b, { zoom, yaw: 0 }), row = Math.floor(-(LAMP_TOP - .075) * Math.sqrt(3) / 2 * zoom - s.y0); let runs = 0, on = false; for (let x = 0; x < s.w; x++) { const hit = s.owner[row * s.w + x]! >= 0; if (hit && !on) runs++; on = hit; } assert.equal(runs, xs.length, `zoom ${zoom}: ${runs} separate lamps in the row of the lamps`); }
    }
});

// B4R3 item 11 (the temple's ten stands and ten tables, their places): replaced by B4R4 item 6, tests/games/b4r4-stage6.test.ts.

test('B4R3 item 11 (R2-P2-17): gold walls and floor are quiet: the wall is one ground, its carving one tone a single step above it; no carving is a cross', () => {
    const w = templeWorld(upTo('s6.1')), wall = w.structure.filter(b => b[6].startsWith('gold') && b[4] > 20 && b[5] === .12);
    assert.ok(wall.length > 15 && wall.every(b => b[6] === 'gold@-1'), 'the overlaid wall is one ground, gold@-1: no board stripes');
    // on the wall that looks away from the sun the keys are a step up, so both far walls show the same ground and the same carving, at every quarter
    // the broad face of each panel (boxData lays a box's faces down as top, the x face, the z face: six vertices each)
    const steps = (bs: Box[], yaw: number) => { const out = new Set<string>(); for (const b of bs) { const d = boxData([b], yaw), i = b[5] === .12 ? 12 : 6; out.add(hex(d.col.slice(i * 3, i * 3 + 3))); } return [...out].sort(); };
    const gold = rampFor('gold').ramp.map(hex), gilded = upTo('s3.4');
    for (const yaw of [Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4, Math.PI * 7 / 4]) {
        const v = templeWorld(gilded, undefined, undefined, { near: nearOf(yaw) }), panels = v.structure.filter(b => b[6].startsWith('gold') && b[4] > 20 && (b[5] === .12 || b[3] === .12));
        assert.ok(panels.length > 20); assert.deepEqual(steps(panels, yaw), [gold[1]], `yaw ${yaw.toFixed(2)}: every gold wall shows the one ground step (none falls to the brown step ${gold[0]})`);
    }
    const out: Box[] = []; carving(out, 'x', 0, 12, 3, 20, 0, true);
    assert.deepEqual([...new Set(out.map(b => b[6]))].sort(), ['gold', 'gold@-1'], 'carving in gold on the gold@-1 wall; a flower\'s heart is the wall\'s own tone');
    assert.ok(out.filter(b => b[6] === 'gold@-1').every(b => b[3] < .4 && b[4] < .4));
    const floor = w.structure.filter(b => b[6].startsWith('gold') && b[4] === .15 && b[1] === .3); assert.ok(floor.length >= 13); assert.deepEqual([...new Set(floor.map(b => b[6]))], [NAVE_FLOOR], 'B4R4 item 6: the gold floor is one flat tone');
    // no figure of the carving is two crossed bars: draw each figure on a grid and look for a row and a column that cross with free arms on all four sides
    const cedar: Box[] = []; carving(cedar, 'x', 0, 12, 3, 20, 0, false); assert.deepEqual([...new Set(cedar.map(b => b[6]))].sort(), ['cedar', 'cedar@1']);
    const figures = new Map<string, Box[]>(); for (const b of out.filter(q => q[6] === 'gold')) { const k = `${Math.round((b[0] + b[3] / 2 - 1.2) / 2.4)},${Math.floor((b[1] - 4.2) / 3.6 + 1e-6)}`; if (!figures.has(k)) figures.set(k, []); figures.get(k)!.push(b); }
    assert.ok(figures.size >= 16);
    for (const [k, fig] of figures) {
        const x0 = ext(fig, 0)[0], y0 = ext(fig, 1)[0], W = Math.round((ext(fig, 0)[1] - x0) * 10), H = Math.round((ext(fig, 1)[1] - y0) * 10), at = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && fig.some(b => (x + .5) / 10 + x0 > b[0] && (x + .5) / 10 + x0 < b[0] + b[3] && (y + .5) / 10 + y0 > b[1] && (y + .5) / 10 + y0 < b[1] + b[4]);
        let cross = false;
        for (let y = 2; y < H - 2 && !cross; y++) for (let x = 2; x < W - 2; x++) {
            if (!at(x, y)) continue;
            // arms: filled to the left, right, above and below, with empty quadrants between them
            const arm = (dx: number, dy: number) => at(x + 3 * dx, y + 3 * dy), gap = (dx: number, dy: number) => !at(x + 3 * dx, y + 3 * dy);
            if (arm(1, 0) && arm(-1, 0) && arm(0, 1) && arm(0, -1) && gap(1, 1) && gap(-1, 1) && gap(1, -1) && gap(-1, -1)) { cross = true; break; }
        }
        assert.ok(!cross, `carving figure ${k} has two crossed bars`);
    }
    assert.doesNotMatch(read('src/games/games/temple/masonry.ts'), /a cross of petals/);
});

// ───────────────────────────── item 13: capital top, altar top (R2-P2-8) ─────────────────────────────
import { boxData, rampFor } from '../../src/games/engine/mesh.ts';
import { templePart } from '../../src/games/games/temple/parts.ts';
import { ALTAR_GRATE, ALTAR_GRATE_KEY, altarGrate } from '../../src/games/games/temple/world.ts';
const hex = (c: number[]) => '#' + c.map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('');
test('B4R3 item 13 (R2-P2-8): any top face of a round part is one tone, the lit step: the capital\'s top is a whole disc at every quarter', () => {
    const bronze = rampFor('bronze').ramp.map(hex), cap = transformPart(templePart('pillar'), 36, 0, 5).filter(b => b[1] + b[4] > 22.9);
    assert.ok(cap.length > 20 && cap.every(b => /^bronze@f-?\d:36\.00,5\.00$/.test(b[6])), 'the crown of the capital, cast metal about its own axis');
    for (const yaw of [Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4, Math.PI * 7 / 4]) {
        const d = boxData(cap, yaw), tops = new Set<string>(), sides = new Set<string>();
        for (let i = 0; i < d.pos.length / 3; i += 6) ((d.aux[i * 2]! & 3) === 1 ? tops : sides).add(hex(d.col.slice(i * 3, i * 3 + 3)));
        assert.deepEqual([...tops], [bronze[3]], `yaw ${yaw.toFixed(2)}: every top face is the lit step (it was three tones by sector: a disc with a wedge cut out)`);
        assert.ok(sides.size >= 2, 'the flank keeps its sectors: that is what makes it read round');
    }
    // the rule holds for every shift of a round part (a laver's base, the Sea's lower bands) and leaves the cast figures (the oxen) alone
    for (const key of ['bronze@f-1:0.00,0.00', 'bronze@f0:0.00,0.00', 'bronze@f1:0.00,0.00']) for (const at of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const d = boxData([[at[0]!, 0, at[1]!, .25, .25, .25, key]], Math.PI / 4); assert.equal(hex(d.col.slice(0, 3)), bronze[3]); }
    assert.equal(hex(boxData([[0, 0, 0, 1, 1, 1, 'bronze@c-2']], Math.PI / 4).col.slice(0, 3)), bronze[1]);
});

test('B4R3 item 13: the bronze altar\'s top is bronze inside a lit rim, with a grate at a 2-cubit pitch and a hearth of three embers; no flame, no pool of light', () => {
    const w = templeWorld(upTo('s5.2')), S = w.structure, onTop = S.filter(b => b[0] >= 53.8 && b[0] + b[3] <= 74.3 && b[2] >= -10.3 && b[2] + b[5] <= 10.3 && b[1] >= 9.3);
    assert.ok(!onTop.some(b => b[6] === 'charcoal' && b[3] > 10 && b[5] > 10), 'the black sheet is gone');
    const top = onTop.find(b => b[6] === 'bronze@-2' && b[3] > 18)!; assert.ok(top, 'the top: bronze, one step under the flanks'); assert.equal(hex(boxData([top], Math.PI / 4).col.slice(0, 3)), rampFor('bronze').ramp.map(hex)[1]);
    const rim = onTop.find(b => b[6] === 'bronze@1' && b[3] > 20)!; assert.ok(rim && top[0] - rim[0] >= .6 && top[0] - rim[0] <= 1.2, 'a rim round it, a texel or two at the court\'s zoom');
    // B4R4 item 16 (R3-P3-2): the bars are .3 wide in bronze@-3 and follow the texel, so the scene lays them (altarGrate)
    assert.ok(w.grate && !onTop.some(b => b[6] === 'charcoal'), 'no near-black bar on the altar');
    for (const texel of [0, 1 / 12, 1 / 3]) {
        const bars = altarGrate(texel), alongZ = bars.filter(b => b[5] > 10).map(b => b[0] + b[3] / 2).sort((a, b) => a - b), alongX = bars.filter(b => b[3] > 10).map(b => b[2] + b[5] / 2).sort((a, b) => a - b);
        assert.equal(alongZ.length, 9); assert.equal(alongX.length, 9);
        for (const list of [alongZ, alongX]) for (let i = 1; i < list.length; i++) assert.ok(Math.abs(list[i]! - list[i - 1]! - 2) < 1e-9, 'a 2-cubit pitch');
        const wide = Math.max(ALTAR_GRATE, 1.1 * texel);
        assert.ok(bars.every(b => Math.abs(Math.min(b[3], b[5]) - wide) < 1e-9 && b[6] === ALTAR_GRATE_KEY), `a bar is ${wide.toFixed(2)} wide at texel ${texel.toFixed(2)}`);
        assert.ok(!texel || wide / texel >= 1.1, 'a solid line at every zoom');
    }
    assert.equal(ALTAR_GRATE, .3); assert.equal(ALTAR_GRATE_KEY, 'bronze@-3');
    assert.ok(2 - ALTAR_GRATE >= 5 * ALTAR_GRATE, 'at the close frame the gaps are over five bars wide: no lattice');
    const embers = onTop.filter(b => b[6] === 'fire'); assert.equal(embers.length, 3); assert.ok(embers.every(b => b[4] <= .15 && b[3] <= .8), 'three ember texels, flat on the grate');
    assert.ok(!w.flames.some(f => f.x > 54 && f.x < 74 && Math.abs(f.z) < 10), 'no flame post on the altar: at night it has no light of its own');
    // the flanks are one plate to a face: no joint under a texel wide
    assert.ok(!S.some(b => b[0] > 53 && b[0] < 75 && Math.abs(b[2]) < 11 && (b[3] === 2.4 || b[5] === 2.4))); assert.equal(S.filter(b => b[6] === 'bronze' && (b[3] === .14 && b[5] === 20 || b[5] === .14 && b[3] === 20)).length, 4);
    // the horns stay, one at each corner (1 Kgs 1:50; 2 Chr 4:1 gives the altar's size)
    assert.equal(S.filter(b => b[6] === 'bronze' && b[1] === 10 && b[4] === 1.4).length, 4);
});
