import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box, GameDef } from '../../src/games/core/contracts.ts';
import { templeLampstand, templeFurnishing, placedFurnishing, TEMPLE_LAMP, TEMPLE_LAMP_TOP, TEMPLE_FURNISH_SCALE } from '../../src/games/games/temple/parts.ts';
import { templeWorld, nearOf, lampPlace, placeLine, LAMP_PLACE, LAMP_Z, TABLE_Z, LAMP_XS, TABLE_XS, NAVE_FLOOR, ARK_WAY, LAMP_OUTLINE } from '../../src/games/games/temple/world.ts';
import { rampFor, boxData, outlineId, OUTLINE_GOLD } from '../../src/games/engine/mesh.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
import { authoredScene } from '../../src/games/engine/diorama-scenes.ts';
import { render, castOutline, project } from './soft-render.ts';
// B4R4 item 6 (R3-P1-5): the ten lampstands were a thicket. Lead ruling: the ten tables of 2 Chr 4:8 stay; the room is made readable by placement.
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const hex = (c: number[]) => c.slice(0, 3).map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const ext = (bs: Box[], i: number) => [Math.min(...bs.map(b => b[i] as number)), Math.max(...bs.map(b => (b[i] as number) + (b[i + 3] as number)))] as [number, number];
const game = JSON.parse(read('src/games/data/temple.json')) as GameDef;
const upTo = (id: string) => { const all = quests(game); return all.slice(0, all.findIndex(q => q.id === id) + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) })); };
const QUARTERS = [1, 3, 5, 7].map(k => k * Math.PI / 4);

test('B4R4 item 6: the temple lampstand is a solid stand: base 1.4 x 1.4 x .4, shaft .5 x .5 x 5, head bar 2.2 x .5 x .4, seven lamps', () => {
    assert.deepEqual(TEMPLE_LAMP, { base: [1.4, .4], shaft: [.5, 5], bar: [2.2, .5, .4], lamps: 7 }); assert.ok(Math.abs(TEMPLE_LAMP_TOP - 5.8) < 1e-9);
    const close = templeLampstand(1 / 16), gold = close.filter(b => b[6].startsWith('gold'));
    assert.deepEqual(gold.map(b => [b[3], b[4], b[5]]), [[1.4, .4, 1.4], [.5, 5, .5], [2.2, .4, .5]]);
    assert.ok(gold.every(b => b[6] === 'gold@c0'), 'plain cast gold: top, sun side, other side in three steps, no edge line, no dithered shade');
    const ramp = rampFor('gold').ramp.map(hex), d = boxData([gold[1]!], Math.PI / 4), tones = new Set<string>(); for (let v = 0; v < d.col.length / 3; v++) tones.add(hex(d.col.slice(v * 3, v * 3 + 3)));
    assert.deepEqual([...tones].sort(), [ramp[1], ramp[2], ramp[3]].sort());
    // no wire: nothing of the stand is thinner than .4 of a cubit
    assert.ok(gold.every(b => Math.min(b[3], b[4], b[5]) >= .4));
    // seven flames apart where there is room for them, each an orange foot under a yellow tip; one row of flame where there is not
    const tips = (bs: Box[]) => bs.filter(b => b[6].startsWith('flame')), feet = (bs: Box[]) => bs.filter(b => b[6].startsWith('fire'));
    assert.equal(tips(close).length, 7); assert.equal(feet(close).length, 7);
    for (const texel of [1 / 3.5, 1 / 5.5, 1 / 8]) { const far = templeLampstand(texel); assert.equal(tips(far).length, 1); assert.ok(tips(far)[0]![3] > 1.8 && tips(far)[0]![4] >= texel - 1e-9 && feet(far)[0]![4] >= texel - 1e-9, 'a row of flame a texel high or more over a texel of fire'); }
    for (const b of [...tips(close), ...feet(close)]) assert.ok(b[1] >= TEMPLE_LAMP_TOP - 1e-9 && b[0] >= -1.1 && b[0] + b[3] <= 1.1, 'on the bar');
    assert.deepEqual(TEMPLE_FURNISH_SCALE, { ark: 1, lampstand: 1, table: 1.25, incense: 1.5, altar: 1 });
    assert.equal(templeFurnishing('lampstand', 1 / 5).filter(b => b[6].startsWith('gold')).length, 3);
});

test('B4R4 item 6: five stands and five a side at z = 7, every 3.5 cubits from 2 before the inner doors; the ten tables of 2 Chr 4:8 stay, in the same rows', () => {
    assert.deepEqual([...LAMP_XS], [-8, -4.5, -1, 2.5, 6]); assert.equal(LAMP_Z, 7); assert.equal(TABLE_Z, 7); assert.deepEqual([...TABLE_XS], [11, 15, 19, 23, 27]);
    for (const yaw of QUARTERS) {
        const w = templeWorld(upTo('s6.1'), undefined, undefined, { near: nearOf(yaw) });
        assert.equal(w.counts.lampstands, 10); assert.equal(w.counts.tables, 10, 'this app builds what the text counts (lead ruling on R3-P1-5 fix 3)');
        const of = (kind: string) => w.furnishings.filter(f => f.kind === kind), stands = of('lampstand'), tables = of('table');
        assert.deepEqual(stands.map(f => [f.x, f.z]), [...LAMP_XS.map(x => [x, 7]), ...LAMP_XS.map(x => [x, -7])]);
        assert.deepEqual(tables.map(f => [f.x, f.z]), [...TABLE_XS.map(x => [x, -7]), ...TABLE_XS.map(x => [x, 7])]);
        assert.ok(w.furnishings.every(f => !f.hidden && f.y === .45), 'on the floor (its top is at .45), not sunk in it');
        const placed = w.furnishings.map(f => placedFurnishing(f, 1 / 5.5));
        // every piece has its own outline id in the gold ink; no two neighbours share one
        const ids = w.furnishings.map(f => f.id!); assert.ok(ids.every(i => i >= OUTLINE_GOLD && i <= 31)); assert.equal(new Set(stands.map(f => f.id)).size, 10);
        for (const side of [-7, 7]) assert.equal(new Set(w.furnishings.filter(f => f.z === side).map(f => f.id)).size, 10, 'ten ids in a row of ten');
        placed.forEach((bs, i) => assert.ok(bs.every(b => outlineId(b[6]) === ids[i])));
        // nothing meets anything
        const hit = (a: Box, b: Box) => a[0] < b[0] + b[3] && a[0] + a[3] > b[0] && a[1] < b[1] + b[4] && a[1] + a[4] > b[1] && a[2] < b[2] + b[5] && a[2] + a[5] > b[2];
        for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) for (const a of placed[i]!) for (const b of placed[j]!) assert.ok(!hit(a, b), `piece ${i} meets piece ${j}`);
        // the head bars lie across the house; everything is inside the walls and inside the nave
        for (const [i, f] of w.furnishings.entries()) { const x = ext(placed[i]!, 0), z = ext(placed[i]!, 2); assert.ok(x[0] > -10 && x[1] < 30 && z[0] > -10 && z[1] < 10, `${f.kind} inside the nave`); if (f.kind === 'lampstand') assert.ok(Math.abs(z[1] - z[0] - 2.2) < 1e-9 && x[1] - x[0] <= 1.4 + 1e-9); }
        // the way of the ark: 12 cubits clear down the middle, but for the gold altar before the inner doors
        assert.ok(placed.flat().every(b => Math.abs(b[2] + b[5] / 2) > 5.5 || b[0] < -5), 'the way down the middle of the house is clear');
        assert.deepEqual(of('incense').map(f => [f.x, f.z]), [[-7, 0]]);
    }
});

test('B4R4 item 6: on the picture five and five can be counted at the room and phone zooms; the ark and its four bearers are clear of every stand', () => {
    const yaw = Math.PI / 4, w = templeWorld(upTo('s6.1'), undefined, undefined, { near: nearOf(yaw) });
    for (const zoom of [3.5, 5.5, 8]) {
        const boxes: Box[] = [...w.structure], start: number[] = [];
        for (const f of w.furnishings) { start.push(boxes.length); boxes.push(...placedFurnishing(f, 1 / zoom)); } start.push(boxes.length);
        const s = render(boxes, { yaw, zoom }), { ink } = castOutline(s, boxes);
        w.furnishings.forEach((f, n) => {
            if (f.kind !== 'lampstand') return;
            // the head bar of every stand shows, with its flame; the shaft shows for most of its height; a line parts it from what is behind
            let bar = 0, shaft = 0, flame = 0, line = 0; const rows = new Set<number>();
            for (let i = 0; i < s.w * s.h; i++) { const o = s.owner[i]!; if (ink[i] === f.id) line++; if (o < start[n]! || o >= start[n + 1]!) continue; const k = o - start[n]!; if (k === 2) bar++; else if (k === 1) { shaft++; rows.add(Math.floor(i / s.w)); } else if (k > 2) flame++; }
            const tag = `zoom ${zoom} stand ${n}`;
            assert.ok(bar >= 4 * (zoom / 3.5), `${tag}: ${bar} texels of head bar`); assert.ok(flame >= 3, `${tag}: ${flame} texels of flame`);
            assert.ok(rows.size >= 5 * .866 * zoom * .55, `${tag}: the shaft shows over ${rows.size} rows`); assert.ok(line >= 8, `${tag}: ${line} texels of outline`);
        });
    }
    // s6.2, the hold of the procession: the ark and the four who carry it stand on the axis, before the gold altar, clear of every stand and table
    const c = templeWorld(upTo('s6.1'), { quest: 's6.2', choice: correctChoice(quests(game).find(q => q.id === 's6.2')!, game) }, undefined, { near: nearOf(yaw) });
    const ark = c.furnishings.find(f => f.kind === 'ark')!, bearers = c.figs.filter(f => f.opts?.carry);
    assert.equal(ARK_WAY, 43); assert.equal(ark.x, 4); assert.equal(ark.z, 0); assert.equal(bearers.length, 4);
    const altar = c.furnishings.find(f => f.kind === 'incense')!; assert.ok(ark.x - altar.x >= 4, 'the ark is not carried through the altar');
    // on the screen (30 degrees down, a quarter turn): a point's column goes by x - z, its depth toward the camera by x + z. A piece nearer the
    // camera covers what stands 0.354 cubits of screen lower for each cubit of depth; a stand is 5.8 high (5 cubits of screen), a table under 2.
    for (const f of c.furnishings.filter(f => f.kind === 'lampstand' || f.kind === 'table')) for (const b of [ark, ...bearers]) {
        const column = Math.abs((f.x - f.z) - (b.x - b.z)), half = f.kind === 'lampstand' ? 1.35 : 1.5, depth = (f.x + f.z) - (b.x + b.z), high = (f.kind === 'lampstand' ? 5.8 : 2) * .866;
        if (depth > 0) assert.ok(column > half + .4 || depth * .354 > high, `${f.kind} at ${f.x},${f.z} does not stand before ${b.x},${b.z}`);
        else if (b !== ark) assert.ok(column > half + .4 || -depth * .354 > 3 * .866, `the bearer at ${b.x},${b.z} does not hide the foot of the ${f.kind} at ${f.x},${f.z}`);
    }
});

test('B4R4 item 6: the nave floor is one flat tone; floor, wall, stands and their line are four different steps of the gold', () => {
    const ramp = rampFor('gold').ramp.map(hex), w = templeWorld(upTo('s6.1'));
    const floor = w.structure.filter(b => b[1] === .3 && b[4] === .15 && b[0] >= -10);
    assert.ok(floor.length >= 13); assert.deepEqual([...new Set(floor.map(b => b[6]))], [NAVE_FLOOR]); assert.equal(NAVE_FLOOR, 'gold@-1');
    const top = (key: string) => hex(boxData([[0, 0, 0, 1, 1, 1, key]], Math.PI / 4).col.slice(0, 3));
    assert.equal(top(NAVE_FLOOR), ramp[2]); assert.equal(top('gold@c0'), ramp[3]); assert.equal(top(LAMP_OUTLINE(false)), ramp[1]); assert.equal(top(LAMP_OUTLINE(true)), ramp[0]);
    assert.doesNotMatch(read('src/games/games/temple/world.ts'), /cedarBoards\(hall\(x\) \? N : S, x, -W \/ 2, span, W, \.3, \.15, 'x', goldAt\(x, 0\)\)/, 'no gold boards in two tones');
});

test('B4R4 item 6: shadows inside a cut-away room are flat: no dithered edge', () => {
    const px = read('src/games/engine/pixel.ts'), scene = read('src/games/scene.ts');
    assert.match(px, /bool inRoom=wp\.x>room\.x&&wp\.x<room\.z&&wp\.z>room\.y&&wp\.z<room\.w;\n/); assert.match(px, /\nif\(sh>\.5&&!inRoom&&bayerAt\(fragI\)>\.5\)/);
    assert.match(px, /uniform vec4 room;/); assert.match(px, /room: U\(new T\.Vector4\(0, 0, 0, 0\)\)/);
    assert.match(scene, /if \(cut && this\.game\.id === 'temple'\) r\.set\(-31, -11, 31, 11\); else if \(cut && this\.game\.id === 'tabernacle'\) r\.set\(TENT\[0\], TENT\[1\], TENT\[2\], TENT\[3\]\); else r\.set\(0, 0, 0, 0\);/);
});

test('B4R4 item 6: a place is outlined two texels wide at the zoom it is drawn at, and can be seen at 375', () => {
    for (const zoom of [3.5, 4.2, 5.5]) {
        const t = placeLine(1 / zoom); assert.ok(t * zoom * .632 >= 2 - 1e-9 || t === .8, `zoom ${zoom}: a line ${t} cubits wide is ${(t * zoom * .632).toFixed(2)} texels`);
        const boxes: Box[] = [[-12, 0, -12, 24, .45, 24, NAVE_FLOOR], ...lampPlace(0, 0, 1 / zoom, false)], s = render(boxes, { yaw: Math.PI / 4, zoom });
        // every column the outline crosses holds two texels of it or more, top and bottom
        const cols = new Map<number, number>(); for (let i = 0; i < s.w * s.h; i++) if (s.owner[i]! > 0) cols.set(i % s.w, (cols.get(i % s.w) ?? 0) + 1);
        const counts = [...cols.values()]; assert.ok(counts.length >= LAMP_PLACE * zoom * 1.2, `zoom ${zoom}: ${counts.length} columns`); assert.ok(counts.filter(c => c >= 2).length >= counts.length * .75, `zoom ${zoom}: ${counts}`);   /* all but the two tips of the diamond */
    }
    assert.equal(LAMP_PLACE, 2.6); assert.ok(LAMP_PLACE - 2 * placeLine(1 / 3.5) >= 1, 'the place stays an outline: a cubit of floor shows inside it on a phone');
    // the places are the stands' own: one for every stand still to come, round its base and under its bar
    const w = templeWorld(upTo('s5.2'), { quest: 's6.1', choice: { count: 3 } });
    assert.equal(w.places.length, 7); assert.deepEqual(w.places[0], { x: LAMP_XS[3], z: 7 }); assert.equal(w.furnishings.filter(f => f.kind === 'lampstand').length, 3);
    assert.equal(templeWorld(upTo('s6.1')).places.length, 0, 'none once the quest is done');
});

test('B4R4 item 6: while the Holy Place is open neither pillar stands before the nave; from the west the shut wall of the inner room goes with the near walls', () => {
    const late = upTo('s6.1');
    for (const yaw of QUARTERS) {
        const n = nearOf(yaw), w = templeWorld(late, undefined, undefined, { near: n }); assert.ok(w.forceCut);
        const shaft = (bs: Box[]) => bs.filter(b => /^bronze/.test(b[6]) && b[0] > 32 && b[0] < 40 && Math.abs(b[2]) < 9 && b[1] > 2).length;
        if (n.x > 0) { assert.equal(shaft(w.structure), 0, 'the pillars go with the near walls'); assert.ok(shaft(w.near) > 100); }
        else assert.ok(shaft(w.structure) > 100, 'from the west they stand behind the house');
        const shut = (bs: Box[]) => bs.some(b => b[6] === 'gold' && b[0] === -10 && b[4] === 20 && b[3] === .3);
        assert.equal(shut(w.structure), n.x > 0); assert.equal(shut(w.near), n.x < 0);
        assert.equal(w.counts.pillars, 2);
    }
    // before stage 6 they stand as built
    assert.ok(templeWorld(upTo('s5.2')).structure.some(b => /^bronze/.test(b[6]) && b[0] > 32 && b[0] < 40 && Math.abs(b[2]) < 9 && b[1] > 2));
});

test('B4R4 item 6: diorama 16 is ten solid stands, five and five, each with its outline and its flame', () => {
    const s = authoredScene('temple', 's6.1')!, bars = s.boxes.filter(b => b[6].startsWith('gold') && Math.abs(b[5] - 2.2 * 1.3) < 1e-6);
    assert.equal(bars.length, 10); assert.equal(bars.filter(b => b[2] < 0).length, 5); assert.equal(new Set(bars.map(b => Math.round(b[0] * 10))).size, 5);
    assert.equal(new Set(s.boxes.map(b => outlineId(b[6]))).size, 10); assert.ok(s.boxes.every(b => outlineId(b[6]) >= OUTLINE_GOLD));
    assert.equal(s.boxes.filter(b => b[6].startsWith('gold')).length, 30, 'three boxes a stand: no branches, no wire');
    assert.ok(s.flames!.length >= 10 && s.view);
});

test('B4R4 item 6 (after looking): no hatched or combed shadow in an open room: thin walls are a cubit thick in the height map, small pieces cast none', async () => {
    const { readFileSync } = await import('node:fs');
    const scene = readFileSync(new URL('../../src/games/scene.ts', import.meta.url), 'utf8'), px = readFileSync(new URL('../../src/games/engine/pixel.ts', import.meta.url), 'utf8');
    assert.match(scene, /export const SHADE_MIN = \.5;/); assert.match(scene, /export const WALL_HIGH = 5, WALL_LONG = 4, WALL_THICK = 1\.01;/);
    assert.match(scene, /if \(bh < SHADE_MIN && Math\.min\(bw, bd\) < SHADE_MIN\) continue; if \(bh >= WALL_HIGH && Math\.max\(bw, bd\) >= WALL_LONG\) \{ if \(bw < WALL_THICK\)/);
    // the shadow ray steps one cubit past 14 cubits: .707 of a cubit across a wall, under the thickness a wall now has in the map
    assert.match(px, /for\(float t=\.6;t<115\.;t\+=\(t<14\.\?\.5:1\.\)\)/); assert.ok(Math.SQRT1_2 < 1.01);
    assert.match(px, /if\(inRoom\)\{float ns=0\.;[^\n]*if\(sh>\.5&&ns<=1\.\)sh=0\.;else if\(sh<\.5&&ns>=3\.\)sh=1\.;\}/);
});

test('B4R4 item 8 (after looking): a shadow edge is dithered only along one surface; off the ground the lit neighbour is the same face at the same depth', () => {
    const src = readFileSync(new URL('../../src/games/engine/pixel.ts', import.meta.url), 'utf8');
    assert.match(src, /const float SAME_FACE=\.0004;/);
    assert.match(src, /texture\(shadows,q\)\.r<\.5&&\(g1\|\|\(texture\(classes,q\)\.rg==cl\.rg&&abs\(dq-d\)<SAME_FACE\)\)\)\{sh=0\.;break;\}/);
    // the old rule (any lit neighbour of the same ground-ness) is gone
    assert.doesNotMatch(src, /gq==g1&&texture\(shadows,q\)\.r<\.5\)\{sh=0\.;break;\}/);
});
