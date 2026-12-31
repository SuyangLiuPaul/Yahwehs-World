import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box } from '../../src/games/core/contracts.ts';
import { cherubBoxes, cherubWingBoxes, templePart, transformPart, CHERUB, OX, OX_SCALE, OX_SPACING, oxPlace, placedOx, SEA_BASE } from '../../src/games/games/temple/parts.ts';
import { templeWorld, nearOf, OX_SHADE, SEA_LIFT } from '../../src/games/games/temple/world.ts';
import type { ReplayEntry } from '../../src/games/core/contracts.ts';
import { rampFor, boxData, outlineId, OUTLINE_GOLD } from '../../src/games/engine/mesh.ts';
import { render, project, castOutline } from './soft-render.ts';
import { authoredScene, CHERUB_VIEW_YAW } from '../../src/games/engine/diorama-scenes.ts';
import { fitZoom } from '../../src/games/engine/camera.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const ext = (bs: Box[], i: number) => [Math.min(...bs.map(x => x[i] as number)), Math.max(...bs.map(x => (x[i] as number) + (x[i + 3] as number)))] as [number, number];
const gold = (bs: Box[]) => bs.map(b => [b[0], b[1], b[2], b[3], b[4], b[5], b[6].replace('wicker', 'gold')] as Box);

// ───────────────────────────── item 3: cherubim (R3-P1-1) ─────────────────────────────
test('B4R4 item 3: the wings are vertical planes behind the head: thin, deep at the body, level on top, nothing lower than 4.4', () => {
    const b = cherubBoxes(), wings = cherubWingBoxes(), C = CHERUB;
    assert.ok(Math.abs(ext(b, 1)[1] - 10) < 1e-9, 'ten cubits high (1 Kgs 6:26)');
    assert.ok(wings.every(w => w[3] <= .6), 'wing thickness front to back at most .6');
    assert.ok(wings.every(w => w[1] >= 4.4 - 1e-9), 'no wing box below 4.4');
    assert.ok(Math.abs(ext(wings, 1)[1] - 9.6) < 1e-9, 'the top edge is at 9.6');
    for (const side of [-1, 1]) {
        const wing = wings.filter(w => side > 0 ? w[2] >= 0 : w[2] + w[5] <= 1e-9);
        // chord per one-cubit step, body outward
        const chords = [0, 1, 2, 3, 4].map(i => { const at = wing.filter(w => { const z0 = side > 0 ? w[2] : -w[2] - w[5]; return z0 <= i + .1 && z0 + w[5] > i + .1; }); return +(ext(at, 1)[1] - ext(at, 1)[0]).toFixed(2); });
        assert.deepEqual(chords, [5, 4.4, 3.6, 2.6, 1.4]);
        assert.ok(chords[0]! >= 4.8, 'the chord at the body');
        // the top edge is level for the whole length
        for (let i = 0; i < 5; i++) assert.ok(wing.some(w => Math.abs(w[1] + w[4] - 9.6) < 1e-9 && (side > 0 ? w[2] : -w[2] - w[5]) === i && w[5] === 1));
        // area seen from the front: the plane's own face, notches taken out (the B4R3 wing showed about 7)
        let area = 0; for (const w of wing) area += w[4] * w[5];
        assert.ok(area >= 16, `wing area ${area.toFixed(2)} square cubits`);
        // each step's lower edge ends in a .4 notch: its last .4 is only .6 wide
        for (let i = 0; i < 5; i++) { const low = 9.6 - C.chords[i]!, foot = wing.filter(w => Math.abs(w[1] - low) < 1e-9); assert.equal(foot.length, 1); assert.ok(Math.abs(foot[0]![4] - .4) < 1e-9 && Math.abs(foot[0]![5] - .6) < 1e-9); }
    }
    // feather bands: under the .3 strip (one step up) the face is level bands one cubit high, two light steps by turns, so the wings stand off the dark cedar and the head stands dark before them
    const strip = wings.filter(w => Math.abs(w[1] + w[4] - 9.6) < 1e-9); assert.ok(strip.every(w => Math.abs(w[4] - .3) < 1e-9 && w[6] === 'wicker@c2'));
    const col = wings.filter(w => w[2] === 0 && w[5] === 1).sort((p, q) => q[1] - p[1]);
    assert.deepEqual(col.map(w => w[6]), ['wicker@c2', 'wicker@c2', 'wicker@c1', 'wicker@c2', 'wicker@c1', 'wicker@c2']);
    assert.ok(col.slice(1, 5).every(w => Math.abs(w[4] - 1) < 1e-9), 'bands one cubit high');
    assert.deepEqual([...new Set(wings.map(w => w[6]))].sort(), ['wicker@c1', 'wicker@c2'], 'solid ramp steps only');
});

test('B4R4 item 3: the head stands forward of the wings; robe to 8.2; two forearms crossed on the chest; every box a cast figure', () => {
    const b = cherubBoxes(), wings = cherubWingBoxes(), C = CHERUB;
    const head = b.filter(x => x[1] + x[4] > 9.6 + 1e-9); assert.equal(head.length, 1);
    assert.deepEqual(head[0]!.slice(3, 6).map(n => +(n as number).toFixed(2)), [1.4, 1.4, 1.4]);
    assert.ok(Math.abs(head[0]![0] + .7 - .3) < 1e-9, 'the head is set .3 forward of the body');
    assert.ok(wings.every(w => w[0] + w[3] <= head[0]![0] - .3 + 1e-9), 'head back face .3 or more in front of every wing box');
    assert.ok(wings.every(w => head[0]![0] + head[0]![3] > w[0] + w[3]), 'head front face forward of every wing box');
    assert.ok(b.every(x => x[1] + x[4] <= 10 + 1e-9), 'nothing above the head: no crest, no halo');
    const body = b.find(x => x[3] === 1.5 && x[5] === 2)!; assert.equal(body[1], 0); assert.equal(body[4], 8.2);
    const skirts = b.filter(x => x[6] === 'wicker@co0'); assert.deepEqual(skirts.map(x => +x[5].toFixed(1)), [2.6, 2.4, 2.2], 'hem 2.6 in three steps');
    const arms = b.filter(x => Math.abs(x[4] - .5) < 1e-9 && Math.abs(x[3] - .5) < 1e-9 && Math.abs(x[5] - 1.2) < 1e-9);
    assert.equal(arms.length, 2); assert.ok(arms.every(a => a[6] === 'wicker@c-1' && a[0] + a[3] > .75 && a[1] > 6 && a[1] < 8));
    assert.ok(arms[0]![2] < 0 && arms[0]![2] + arms[0]![5] > 0 && arms[1]![2] < 0 && arms[1]![2] + arms[1]![5] > 0 && arms[0]![1] !== arms[1]![1] && arms[0]![2] !== arms[1]![2], 'each passes the middle, one above the other');
    // every key is a cast figure: the post pass draws no edge line on it
    for (const x of b) { const r = rampFor(x[6]); assert.ok(r.flat && r.plain, x[6]); }
    assert.equal(C.height, 10);
});

test('B4R4 item 3: an open skirt (`@co`) draws no top face, so a hem step leaves no ledge; the robe is one tone a side in the picture', () => {
    assert.equal(boxData([[0, 0, 0, 1, 1, 1, 'gold@c0']]).pos.length, 3 * 18); assert.equal(boxData([[0, 0, 0, 1, 1, 1, 'gold@co0']]).pos.length, 2 * 18);
    assert.equal(rampFor('gold@co-1').shift, -1); assert.equal(rampFor('gold@co-1').open, true); assert.equal(rampFor('gold@c-1').open, false);
    // software picture of the robe alone, four quarters, three zooms: under the girdle only the two side tones of the base step are seen
    const robe = gold(cherubBoxes().filter(x => x[1] < 4.01 && (x[6] === 'wicker@c0' || x[6] === 'wicker@co0')).map(x => [x[0], x[1], x[2], x[3], Math.min(x[4], 4 - x[1]), x[5], x[6]] as Box));
    const side = [rampFor('gold').ramp[1]!, rampFor('gold').ramp[2]!].map(c => c.map(v => Math.round(v * 255)).join(','));
    for (const yaw of [1, 3, 5, 7].map(n => n * Math.PI / 4)) for (const zoom of [4, 5.5, 8]) {
        const s = render(robe, { yaw, zoom }); const [, yTop] = project(0, 4, 0, yaw, zoom); let other = 0;
        for (let y = Math.ceil(yTop - s.y0) + Math.ceil(zoom); y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = y * s.w + x; if (s.owner[i]! >= 0 && !side.includes(`${s.rgb[i * 3]},${s.rgb[i * 3 + 1]},${s.rgb[i * 3 + 2]}`)) other++; }
        assert.equal(other, 0, `yaw ${yaw.toFixed(2)} zoom ${zoom}: ${other} texels of a third tone on the robe (a ledge)`);
    }
});

test('B4R4 item 3: in the picture a pair is two figures with wings, from all four quarters: the wing is as tall as half the figure at the body, and the head is clear above it', () => {
    const pair = [...transformPart(templePart('cherub'), -23, .15, -5, [1, 1, 1], 0, 'gold'), ...transformPart(templePart('cherub'), -23, .15, 5, [1, 1, 1], 0, 'gold')];
    const z = ext(pair, 2); assert.ok(Math.abs(z[1] - z[0] - 20) <= .25, `span ${z[1] - z[0]}`);
    const wingOf = pair.map(b => b[3] <= .6 && b[5] <= 1 + 1e-9 && b[1] >= 4.4 ? 1 : 0), headOf = pair.map(b => b[1] + b[4] > 9.75 + .15 ? 2 : 0);
    for (const yaw of [1, 3, 5, 7].map(n => n * Math.PI / 4)) {
        const s = render(pair, { zoom: 6, yaw, groups: pair.map((_, i) => headOf[i] || wingOf[i]!) });
        let wing = 0, head = 0, all = 0; for (let i = 0; i < s.w * s.h; i++) { if (s.owner[i]! < 0) continue; all++; if (s.owner[i] === 1) wing++; if (s.owner[i] === 2) head++; }
        // the wings are a real share of what is seen (a rail was a few per cent), and both heads show
        assert.ok(wing / all >= .3, `yaw ${yaw.toFixed(2)}: wings are ${(wing / all * 100).toFixed(0)} % of the figure`);
        assert.ok(head >= 2 * 30, `yaw ${yaw.toFixed(2)}: ${head} texels of head`);
        // a column one cubit and a half from a body's axis holds at least 18 texels of wing (3 cubits of chord seen at 30 degrees); at the tip a quarter of that
        const colWing = (wz: number) => { const [sx] = project(-23.95, 0, wz, yaw, 6), x = Math.round(sx - s.x0); let n = 0; for (let y = 0; y < s.h; y++) if (s.owner[y * s.w + x] === 1) n++; return n; };
        // (measured on whichever side of the body the robe does not stand before the wing)
        const near = Math.max(colWing(5 + 1.5), colWing(5 - 1.5)), tip = Math.min(colWing(5 + 4.6), colWing(-5 - 4.6));
        assert.ok(near >= 18 && tip <= near / 2 && tip >= 4, `yaw ${yaw.toFixed(2)}: wing columns ${near}, ${tip}`);
    }
});

test('B4R4 item 3: dioramas temple 08 and 17 use the cherubim of the scene, seen within 30 degrees of square on, each at least 20 texels (60 px in the dialog) high', () => {
    for (const [quest, key] of [['s3.3', 'wicker'], ['s6.2', 'gold']] as const) {
        const scene = authoredScene('temple', quest)!, ch = scene.boxes.filter(b => b[6].startsWith(key + '@c'));
        const z = ext(ch, 2), y = ext(ch, 1);
        assert.ok(z[1] - z[0] > 17.9 && z[1] - z[0] <= 18.01, `${quest}: the pair spans ${(z[1] - z[0]).toFixed(1)} of the 18-cubit tile`);
        assert.equal(ch.filter(b => Math.abs(b[3] - b[4]) < 1e-9 && Math.abs(b[3] - b[5]) < 1e-9 && b[1] + b[4] > y[1] - 1e-9).length, 2, `${quest}: two heads, one each`);
        assert.ok(!scene.flames?.length && !scene.smoke && scene.loop !== 'flames', `${quest}: no light`);
        // the camera: the wing plane's normal is the x axis; the view direction on the ground is (sin yaw, cos yaw)
        const v = scene.view!; assert.equal(v.yaw, CHERUB_VIEW_YAW);
        const off = Math.acos(Math.abs(Math.sin(v.yaw))) * 180 / Math.PI; assert.ok(off <= 30 + 1e-6, `${quest}: wing plane ${off.toFixed(1)} degrees from the picture plane`);
        // from that side the face toward the camera (+x) is the lit one (the sun stands at (-cos yaw, sin yaw))
        assert.ok(Math.sin(v.yaw) > 0 && -Math.cos(v.yaw) > 0);
        const zoom = fitZoom(v.bound, v.height + .6, v.yaw, 96, 72, .9, .9), high = (y[1] - y[0]) * Math.sqrt(3) / 2 * zoom;
        assert.ok(high >= 20, `${quest}: a cherub is ${high.toFixed(1)} texels high (${(high * 3).toFixed(0)} px in the dialog; it was 15 texels)`);
        // and the whole pair lies inside the 96-texel picture
        assert.ok(((z[1] - z[0]) * Math.abs(Math.sin(v.yaw)) + 2.6 * Math.abs(Math.cos(v.yaw))) * zoom <= 96);
    }
    const src = read('src/games/engine/diorama.ts');
    assert.match(src, /const yaw = m\.view\?\.yaw \?\? Math\.PI \/ 4;/); assert.match(src, /boxGeometry\(bs, false, yaw\)/); assert.match(src, /fitZoom\(bound, height, yaw, 96, 72, \.9, \.9\)/);
});

// ───────────────────────────── item 4: oxen (R3-P1-2) ─────────────────────────────
const seaOnly: ReplayEntry[] = [{ quest: 's5.1', choice: { dims: { width: 10, height: 5, girth: 30 } } }];
const withOxen: ReplayEntry[] = [...seaOnly, { quest: 's5.2', choice: { count: 12, set: ['n', 'w', 's', 'e'] } }];
const hex = (c: number[]) => '#' + c.map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('');

test('the ox of 2026-12-22: a head carried clear above the back, a muzzle, ears, eyes and horns wider than the skull, on four legs', () => {
    const ox = templePart('ox'), S = OX_SCALE, m = (b: Box, i: number) => +((b[i] as number) * S).toFixed(3);
    const body = ox[0]!; assert.deepEqual([m(body, 3), m(body, 5)], [2.6, 1]); assert.equal(+(m(body, 1) + m(body, 4)).toFixed(3), OX.body[3]);
    const band = ox[1]!; assert.equal(m(band, 1), OX.body[2]);
    const legs = ox.filter(b => b[1] === 0); assert.equal(legs.length, 4);
    for (const l of legs) { assert.deepEqual([m(l, 3), m(l, 4), m(l, 5)], [.3, OX.body[2], .3]); const inFront = m(l, 0) > 0 ? 1.3 - m(l, 0) - .3 : m(l, 0) + 1.3; assert.equal(+inFront.toFixed(3), .2, 'set in .2 from the body ends'); }
    const neck = ox[2]!, head = ox[3]!, muzzle = ox[4]!; assert.ok(m(neck, 1) + m(neck, 4) > OX.body[3], 'the neck rises above the back');
    // what tells an ox from a beam: half the skull or more stands above the back line, the muzzle is narrower and lower than the skull, the horns are the widest thing in front
    const headTop = m(head, 1) + m(head, 4); assert.equal(headTop, OX.headTop); assert.ok((headTop - OX.body[3]) / m(head, 4) >= .5, 'half of the skull stands above the back');
    assert.ok(m(muzzle, 5) < m(head, 5) && m(muzzle, 1) + m(muzzle, 4) < headTop - .3 && m(muzzle, 0) + m(muzzle, 3) > m(head, 0) + m(head, 3), 'the muzzle steps down and forward');
    const horns = ox.filter(b => b[6] === 'bronze@c2'); assert.equal(horns.length, 4, 'two horns, an arm and a tip each');
    assert.ok(horns.every(h => m(h, 1) >= headTop)); assert.ok(Math.max(...horns.map(h => m(h, 1) + m(h, 4))) >= headTop + .6, 'the tips stand well above the crown');
    const span = Math.max(...horns.map(h => m(h, 2) + m(h, 5))) - Math.min(...horns.map(h => m(h, 2))); assert.ok(span >= m(head, 5) + .5 && span < OX_SPACING - .9, `horn span ${span}: wider than the skull, clear of the next ox`);
    // tones: back and head top the lit step; every flank one step under the cup's flank (base step); belly two steps down; horns the brightest
    const bronze = rampFor('bronze').ramp.map(hex);
    for (const yaw of [1, 3, 5, 7].map(n => n * Math.PI / 4)) {
        const d = boxData([body, neck, muzzle], yaw); for (let i = 0; i < d.col.length; i += 9) { const top = d.aux[i / 9 * 6]! & 1; assert.equal(hex(d.col.slice(i, i + 3)), top ? bronze[3] : bronze[1]); assert.ok(d.aux[i / 9 * 6]! & 4, 'cast flag'); }
        const sk = boxData([head], yaw); for (let i = 0; i < sk.col.length; i += 9) if (!(sk.aux[i / 9 * 6]! & 1)) assert.equal(hex(sk.col.slice(i, i + 3)), bronze[2], 'the skull is one step lighter than the neck behind it');
        const cup = boxData([[0, 0, 0, 1, 1, 1, 'bronze@f0']], yaw); assert.equal(hex(cup.col.slice(18, 21)), bronze[2], 'the cup flank is the base step');
        const bd = boxData([band], yaw); for (let i = 0; i < bd.col.length; i += 9) if (!(bd.aux[i / 9 * 6]! & 1)) assert.equal(hex(bd.col.slice(i, i + 3)), bronze[0]);
        const hd = boxData(horns, yaw); for (let i = 0; i < hd.col.length; i += 9) assert.ok([bronze[4], bronze[3]].includes(hex(hd.col.slice(i, i + 3))));
    }
    assert.equal(rampFor('bronze@b-1#7').shift, -1); assert.equal(rampFor('bronze@b-1').axis, undefined); assert.equal(rampFor('bronze@b-1').plain, undefined);
});

test('B4R4 item 4: places: 2.4 apart in a group, hindquarters inward at 2.9, head, neck and shoulder outside the cup rim; the cup rests on the backs', () => {
    assert.equal(OX_SPACING, 2.4); assert.ok(Math.abs(OX_SPACING - OX.body[4] - 1.4) < 1e-9, '1.4 clear between flanks');
    const before = templeWorld(seaOnly), world = templeWorld(withOxen), per = templePart('ox').length;
    const dirs = [[0, -1], [-1, 0], [0, 1], [1, 0]];
    for (let i = 0; i < 12; i++) {
        const [x, z, q] = oxPlace(i), g = Math.floor(i / 3), [dx, dz] = dirs[g]! as [number, number], mine = world.structure.slice(before.structure.length + i * per, before.structure.length + (i + 1) * per);
        assert.equal(q, [3, 2, 1, 0][g]); assert.ok(Math.abs((dx ? z : x) - (i % 3 - 1) * 2.4) < 1e-9);
        const along = (b: Box) => [(b[0] - 48) * dx + (b[2] - 24) * dz, (b[0] + b[3] - 48) * dx + (b[2] + b[5] - 24) * dz];
        const lo = Math.min(...mine.flatMap(along)), hi = Math.max(...mine.flatMap(along)); assert.ok(Math.abs(lo - 2.9) < 1e-6 && Math.abs(hi - 7.1) < 1e-6, `ox ${i}: ${lo}..${hi}`);
        // seen from above, the 1.6 of head and neck and the shoulder lie outside the ten-cubit rim
        for (const b of mine.slice(2, 5)) { const c = [b[0] + b[3] / 2 - 48, b[2] + b[5] / 2 - 24]; assert.ok(Math.hypot(c[0]!, c[1]!) > 5, `ox ${i}: head and neck outside the rim`); }
        assert.ok(mine.every(b => outlineId(b[6]) === i + 1), 'each ox carries its own outline id');
        assert.ok(outlineId(mine[0]![6]) < OUTLINE_GOLD, 'bronze ink');
    }
    assert.ok(Math.abs(SEA_LIFT + SEA_BASE - OX.body[3]) < 1e-9, 'underside of the cup at the back line');
    assert.equal(OX_SHADE, 5, 'the shade is the cup rim: the forequarters stand outside it');
    assert.ok(world.structure.filter(b => b[6] === 'bronze@c-3').every(b => b[4] <= .05 && b[1] === 0), 'the shade is flat on the paving');
    assert.ok(!before.structure.some(b => b[6] === 'bronze@c-3'), 'no shade before the oxen stand');
    // far legs two steps down, whatever the quarter
    for (const near of [{ x: 1, z: 1 }, { x: 1, z: -1 }, { x: -1, z: 1 }, { x: -1, z: -1 }] as const) for (let i = 0; i < 12; i++) {
        const [x, z, q] = oxPlace(i), legs = placedOx(i, x, z, q, near).filter(b => b[1] === 0), g = Math.floor(i / 3), alongX = g % 2 === 0;
        assert.deepEqual(legs.map(b => b[6].split('#')[0]).sort(), ['bronze@b-1', 'bronze@b-1', 'bronze@c-2', 'bronze@c-2']);
        const c = (b: Box) => alongX ? b[0] + b[3] / 2 : b[2] + b[5] / 2, nearLeg = legs.find(b => b[6].startsWith('bronze@b'))!, farLeg = legs.find(b => b[6].startsWith('bronze@c'))!;
        assert.ok((c(nearLeg) - c(farLeg)) * (alongX ? near.x : near.z) > 0, `ox ${i}: the dark legs are on the side away from the camera`);
    }
});

test('B4R4 item 4: in the s5.2 picture three oxen can be counted on each near side: a head with both horns above a back line each, an ink line between neighbours, legs on the nearest', () => {
    const per = templePart('ox').length, ox = templePart('ox'), bronze = rampFor('bronze').ramp.map(hex);
    const hornI = ox.map((b, i) => b[6] === 'bronze@c2' ? i : -1).filter(i => i >= 0), legI = ox.map((b, i) => b[1] === 0 ? i : -1).filter(i => i >= 0);
    // turns 0, 1 and 3 at the zooms of the three sizes (about 5.5 texels to the cubit at 1440, 4 on a phone, 6 on a tablet)
    for (const [yaw, zoom] of [[Math.PI / 4, 5.5], [Math.PI * 3 / 4, 5.5], [-Math.PI / 4, 5.5], [Math.PI / 4, 4], [Math.PI / 4, 6]] as const) {
        const before = templeWorld(seaOnly), world = templeWorld(withOxen, undefined, undefined, { near: nearOf(yaw) }), start = before.structure.length;
        const boxes = world.structure.filter((b, i) => i < start + 12 * per || b[6] === 'bronze@c-3');   // the Sea, its oxen and the shade (the altar of the same quest stands before the north group from the north-east)
        const s = render(boxes, { yaw, zoom }), { ink } = castOutline(s, boxes);
        const seen = new Map<number, number>(); s.owner.forEach((o, i) => { if (o >= start && o < start + 12 * per && !ink[i]) seen.set(o - start, (seen.get(o - start) ?? 0) + 1); });
        const part = (n: number, i: number) => seen.get(n * per + i) ?? 0;
        const cam = [Math.sin(yaw), Math.cos(yaw)], dirs = [[0, -1], [-1, 0], [0, 1], [1, 0]], near = dirs.map((d, g) => d[0]! * cam[0]! + d[1]! * cam[1]! > 0 ? g : -1).filter(g => g >= 0);
        assert.equal(near.length, 2);
        for (const g of near) {
            let legged = 0;
            for (let n = g * 3; n < g * 3 + 3; n++) {
                const tag = `yaw ${yaw.toFixed(2)} zoom ${zoom} ox ${n}`;
                assert.ok(part(n, 3) + part(n, 4) >= 14 * (zoom / 5.5) ** 2, `${tag}: head ${part(n, 3) + part(n, 4)} texels`);
                for (const pair of [hornI.slice(0, 2), hornI.slice(2)]) { const seenHorn = pair.reduce((t, h) => t + part(n, h), 0); assert.ok(seenHorn >= 2, `${tag}: a horn shows ${seenHorn} texels`); }
                // the back line: texels of the body's top face (the lit step)
                let back = 0; s.owner.forEach((o, i) => { if (o === start + n * per && !ink[i] && hex([s.rgb[i * 3]! / 255, s.rgb[i * 3 + 1]! / 255, s.rgb[i * 3 + 2]! / 255]) === bronze[3]) back++; });
                assert.ok(back >= 10 * (zoom / 5.5) ** 2, `${tag}: back line ${back} texels`);
                if (legI.filter(l => part(n, l) >= 2).length >= 2) legged++;
                // an ink line lies between this ox and its neighbour in the group: texels inked by one of them next to texels of the other
                if (n % 3 < 2) { let line = 0; for (let y = 0; y < s.h; y++) for (let x = 1; x < s.w - 1; x++) { const i = y * s.w + x; if (ink[i] === n + 1 || ink[i] === n + 2) { const o = s.owner[i]! - start; if (o >= n * per && o < (n + 2) * per) line++; } } assert.ok(line >= 6 * (zoom / 5.5), `${tag}: ${line} texels of line between it and the next`); }
            }
            assert.ok(legged >= 1, `yaw ${yaw.toFixed(2)} zoom ${zoom} group ${g}: the nearest ox shows two legs (${legged})`);
        }
    }
});

test('B4R4 item 4: the outline is drawn by the post pass per id, in the darkest step of the metal; the id rides in the class channel', () => {
    const px = read('src/games/engine/pixel.ts'), mesh = read('src/games/engine/mesh.ts');
    assert.match(px, /float cls\(sampler2D s,vec2 p\)\{return mod\(floor\(texture\(s,p\)\.r\*255\.\+\.5\),8\.\);\}/);
    assert.match(px, /float oid\(sampler2D s,vec2 p\)\{return floor\(floor\(texture\(s,p\)\.r\*255\.\+\.5\)\/8\.\);\}/);
    assert.match(px, /if\(iq>\.5&&iq!=my&&texture\(depths,q\)\.r<d\+\(my>\.5\?-\.00002:\.00017\)\)\{rgb=iq<\$\{OUTLINE_GOLD\}\.\?CAST_INK_BRONZE:CAST_INK_GOLD;break;\}/);
    assert.doesNotMatch(px.replace(/float cls[^\n]*\n/, ''), /floor\(c[lq]\.r\*255\.\+\.5\)(?!,8\.\))/, 'every reader of the class channel masks the id off');
    assert.match(px, /export const CAST_INK = \{ bronze: rampFor\('bronze'\)\.ramp\[0\]!, gold: rampFor\('gold'\)\.ramp\[0\]! \};/);
    assert.match(mesh, /classification=vec4\(\(kind\+8\.\*id\)\/255\.,\(a-16\.\*id\)\/255\.,vAux\.y,1\.\);/);
    // the face flag keeps its four bits; the id is added above them
    const d = boxData([[0, 0, 0, 1, 1, 1, 'bronze@b-1#12']]); assert.ok(d.aux.filter((_, i) => i % 2 === 0).every(a => Math.floor(a / 16) === 12 && (a & 4) === 4));
    assert.equal(outlineId('gold@c0#16'), 16); assert.equal(outlineId('gold@c0'), 0); assert.equal(outlineId('gold#99'), 31);
    // diorama 15 uses the same oxen and places
    const dio = read('src/games/engine/diorama-scenes.ts'); assert.match(dio, /const \[x, z, q\] = oxPlace\(i\); out\.push\(\.\.\.placedOx\(i, x \* k, z \* k, q, \{ x: 1, z: 1 \}, OX_SCALE \* k\)\);/);
});

test('B4R4 item 8 (R3-P2-1): the light edge pass is gone; a pillar shaft is cast metal with no flutes', () => {
    const px = read('src/games/engine/pixel.ts');
    assert.doesNotMatch(px, /WARM/, 'no highlight colour is left in the post pass');
    /* The light-edge pass blended a warm colour over everything and had to go. The one blend left in the post pass is the distance
       haze that takes the far country into the backdrop (2026-12-27, Paul: zoom out 外面就是一片地了); it is named here so that no
       other blend can creep back in beside it. */
    assert.deepEqual(px.match(/mix\(rgb,[^;]*/g) ?? [], ['mix(rgb,far2,floor(hz2*8.+bayerAt(fragI))/8.)']);
    /* The country is drawn as boxes, but the plain it stands on past the drawn ground is painted on the backdrop, so a hill or a tree
       out there must give way to the backdrop near the horizon row rather than hang over it. The gate is pinned here with its fourteen
       texels of dither: without it the far props floated (2026-12-28, seen in the ark's own widest framing). */
    assert.match(px, /float hzR=horizon\*size\.y,above=hzR\+14\.-float\(px\.y\);/, 'the horizon takeover keeps its band');
    assert.match(px, /if\(above>0\.&&above\/14\.>bayerAt\(fragI\)\*\.9\)\{outColor=vec4\(rainOn\(backdrop\(px\),px\),1\.\);return;\}/, 'and it is dithered, not a straight cut');
    assert.match(px, /if\(n>=2\.&&ek<1\.5\)\{float cq=cls\(classes,p\+vec2\(pp\.x,-pp\.y\)\);rgb\*=\(cq==1\.\|\|cq==4\.\)\?SIL:LRD;\}\}\}/, 'one edge treatment on architecture: the dark line under a step');
    // the shaft: every box cast (the flag that keeps depth-edge lines off it), toned about the pillar's own axis once placed
    const shaft = templePart('pillar').filter(b => b[1] + b[4] <= 18); assert.ok(shaft.length >= 12 && shaft.every(b => b[6] === 'bronze@f0'));
    const placed = transformPart(templePart('pillar'), 36, 0, 5).filter(b => b[1] + b[4] <= 18); assert.ok(placed.every(b => b[6] === 'bronze@f0:36.00,5.00'));
    const d = boxData(placed, Math.PI / 4), ramp = rampFor('bronze').ramp.map(c => c.map(v => Math.round(v * 255)).join());
    assert.ok(d.aux.filter((_, i) => i % 2 === 0).every(a => (a & 4) === 4), 'the cast flag on every face');
    const side = new Set<string>(); for (let v = 0; v < d.col.length / 3; v++) if ((d.aux[v * 2]! & 1) === 0) side.add(d.col.slice(v * 3, v * 3 + 3).map(c => Math.round(c * 255)).join());
    assert.ok(side.size <= 3 && [...side].every(c => ramp.includes(c)), `the shaft's wall is ${side.size} tones of the bronze`);
});
