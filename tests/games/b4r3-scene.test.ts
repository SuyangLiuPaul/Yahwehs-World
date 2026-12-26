import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box } from '../../src/games/core/contracts.ts';
import { cherubBoxes, templePart, transformPart, CHERUB } from '../../src/games/games/temple/parts.ts';
import { TEMPLE_SUBJECTS, INNER, EXACT_FIT } from '../../src/games/games/temple/world.ts';
import { authoredScene } from '../../src/games/engine/diorama-scenes.ts';
import { fitZoom, pixelSize } from '../../src/games/engine/camera.ts';
import { render, project, castOutline } from './soft-render.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const ext = (bs: Box[], i: number) => [Math.min(...bs.map(x => x[i] as number)), Math.max(...bs.map(x => (x[i] as number) + (x[i + 3] as number)))] as [number, number];
const covers = (b: Box, x: number, y: number, z: number) => x > b[0] && x < b[0] + b[3] && y > b[1] && y < b[1] + b[4] && z > b[2] && z < b[2] + b[5];

// ───────────────────────────── item 4: cherubim (R2-P1-1) ─────────────────────────────
// B4R4 item 3 (R3-P1-1) withdrew the B4R3 form (a level wing slab at the shoulder read as an arm). The figure's form is tested in b4r4-scene.test.ts.

test('B4R3 item 4: a pair spans the twenty cubits and the tips meet; in the picture it is two winged figures, not one bar through two posts', () => {
    const pair = [...transformPart(templePart('cherub'), -23, .15, -5, [1, 1, 1], 0, 'gold'), ...transformPart(templePart('cherub'), -23, .15, 5, [1, 1, 1], 0, 'gold')];
    const z = ext(pair, 2); assert.ok(Math.abs(z[1] - z[0] - 20) <= .25, `span ${z[1] - z[0]}`);
    assert.ok(pair.some(b => Math.abs(b[2] + b[5]) < 1e-9 && b[1] > 8) && pair.some(b => Math.abs(b[2]) < 1e-9 && b[1] > 8), 'the inner tips meet on the centre line');
    assert.ok(pair.every(b => b[6].startsWith('gold')), 'the caller sets the metal; every tone is its ramp');
    // software render at 6 texels to the cubit (the s3.3 frame): column heights of the figure along the wing line
    for (const yaw of [Math.PI / 4, -Math.PI / 4, Math.PI * 3 / 4, -Math.PI * 3 / 4]) {
        const s = render(pair, { zoom: 6, yaw }), col = (wz: number) => { const [sx] = project(-23, 0, wz, yaw, 6), x = Math.round(sx - s.x0); let n = 0; for (let y = 0; y < s.h; y++) if (s.owner[y * s.w + x]! >= 0) n++; return n; };
        // near a body the wing is far taller on screen than at its tip: a tapering plane. A rod is the same height all along.
        const root = col(5 + 1.6), mid = col(5 + 3.4), tip = col(5 + 4.7);
        assert.ok(root >= mid + 4 && mid >= tip + 3, `yaw ${yaw.toFixed(2)}: wing columns ${root}, ${mid}, ${tip} texels`);
        // each figure is at least 50 texels high at this zoom (150 px at 1440, where a texel is 3 px)
        assert.ok(s.h >= 50);
    }
});

test('B4R3 item 4: s3.3 frames the inner room; a cherub is at least 150 px high at 1440 x 900 and 100 px at 375 x 812', () => {
    assert.equal(TEMPLE_SUBJECTS['s3.3'], INNER); assert.deepEqual(INNER.slice(0, 4), [-30, -10, -10, 10]); assert.ok(INNER[4] >= 10.15 && INNER[4] <= 20, 'the ten-cubit figures on their floor fit the box');
    assert.match(read('src/games/scene.ts'), /fitZoom\(box, rise, yaw, st\.sw, st\.sh, wide, tall, !target\.box && !!target\.quest && \(this\.game\.id === 'temple' \? TEMPLE_EXACT_FIT : /);
    const px = (W: number, H: number, dpr: number, safe: { left: number; right: number; top: number; bottom: number }) => {
        const p = pixelSize(W, H, dpr, Math.min(W, H) < 768), f = dpr / p.k, zoom = fitZoom([INNER[0], INNER[1], INNER[2], INNER[3]], INNER[4], Math.PI / 4, (W - safe.left - safe.right) * f, (H - safe.top - safe.bottom) * f, .9, .84, EXACT_FIT.has('s3.3'));
        return 10 * Math.sqrt(3) / 2 * zoom / f;   // a ten-cubit figure, in CSS px
    };
    // desktop: the card (380 wide at 29) on the left, the quest panel (about 300) on the right, the action bar below
    for (const dpr of [1, 2]) assert.ok(px(1440, 900, dpr, { left: 429, right: 320, top: 76, bottom: 110 }) >= 150, `1440: ${px(1440, 900, dpr, { left: 429, right: 320, top: 76, bottom: 110 }).toFixed(0)} px`);
    // phone: the card starts at 66 px and the scene's clear space 34 px under it; the action bar is 56 px above a 16 px margin with 12 px of air.
    // A card of up to 300 px (the capped card is 237 px; the second verse of s3.3 is the long one) leaves the cherubim their 100 px.
    for (const dpr of [2, 3]) for (const card of [237, 300]) assert.ok(px(375, 812, dpr, { left: 0, right: 0, top: 66 + card + 34, bottom: 84 }) >= 100, `375, card ${card}: ${px(375, 812, dpr, { left: 0, right: 0, top: 66 + card + 34, bottom: 84 }).toFixed(0)} px`);
});

// (the diorama test of B4R3 item 4 is replaced by B4R4 item 3 in b4r4-scene.test.ts: the same pair, its own camera)

// ───────────────────────────── item 5: oxen (R2-P1-2) ─────────────────────────────
import { templeWorld, nearOf, SEA } from '../../src/games/games/temple/world.ts';
import { rampFor, boxData } from '../../src/games/engine/mesh.ts';
import type { ReplayEntry } from '../../src/games/core/contracts.ts';
const seaOnly: ReplayEntry[] = [{ quest: 's5.1', choice: { dims: { width: 10, height: 5, girth: 30 } } }];
const withOxen: ReplayEntry[] = [...seaOnly, { quest: 's5.2', choice: { count: 12, set: ['n', 'w', 's', 'e'] } }];
/** The box of the south group's three bodies (x 48 -+ 2.9, z 24 + 2.9..5.5, belly 1 to back 2.2): the crop of the `ox-flank` metal check. */
const OX_FLANK = [[45.1, 2.2, 26.9], [50.9, 2.2, 26.9], [45.1, 1, 29.5], [50.9, 1, 29.5], [45.1, 2.2, 29.5], [50.9, 1, 26.9]];
const hex = (c: number[]) => '#' + c.map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('');

// B4R4 item 4 (R3-P1-2) replaced the B4R3 ox (new proportions, spacing, tones and a per-ox outline): its form and the count in the picture are
// tested in b4r4-scene.test.ts.

test('B4R3 item 5: the metal rule on the oxen: over the three bodies of a near group no tone alternates (mean horizontal run 4 texels or more)', () => {
    const before = templeWorld(seaOnly), world = templeWorld(withOxen), boxes = world.structure.slice(before.structure.length);
    const s = castOutline(render(boxes, { zoom: 9 }), boxes).painted;   // the lab zoom of check-game-metal.mjs, with the per-ox outline of B4R4 item 4
    // the +z group (B4R4 item 4): bodies between x 45.1..50.9, z 26.9..29.5, y 1..2.2
    const pts = OX_FLANK.map(p => project(p[0]!, p[1]!, p[2]!, Math.PI / 4, 9));
    const x0 = Math.floor(Math.min(...pts.map(p => p[0])) - s.x0), x1 = Math.ceil(Math.max(...pts.map(p => p[0])) - s.x0), y0 = Math.floor(Math.min(...pts.map(p => p[1])) - s.y0), y1 = Math.ceil(Math.max(...pts.map(p => p[1])) - s.y0);
    let runs = 0, total = 0, single = 0;
    for (let y = y0; y < y1; y++) { let prev = -1, len = 0; for (let x = x0; x < x1; x++) { const i = y * s.w + x, k = s.rgb[i * 3]! << 16 | s.rgb[i * 3 + 1]! << 8 | s.rgb[i * 3 + 2]!; if (k === prev) len++; else { if (prev >= 0) { runs++; total += len; if (len === 1) single++; } prev = k; len = 1; } } runs++; total += len; }
    assert.ok(total / runs >= 4, `mean run ${(total / runs).toFixed(2)} texels over ${x1 - x0} x ${y1 - y0}`);
    assert.ok(single / runs < .3, `${single} one-texel runs of ${runs}: no speckle (an outline crossed by a row is one texel by design, and so is a horn)`);
    const check = read('scripts/check-game-metal.mjs'); assert.match(check, /\['ox-flank',/); assert.ok(check.includes(`project: ${JSON.stringify(OX_FLANK).replaceAll(',', ', ').replaceAll('], [', '], [')}`), 'the browser check crops the same box');
});

test('B4R3 items 5 and 7: the scene rebuilds the temple and tabernacle worlds for the quarter the camera looks from', () => {
    const scene = read('src/games/scene.ts');
    assert.match(scene, /const near = nearOf\(this\.rig\.yaw\); this\.nearKey = `\$\{near\.x\},\$\{near\.z\}`;/);
    assert.match(scene, /templeWorld\(this\.replay, this\.current, this\.mo, \{ dark: this\.hooks\.dark\(\), near \}\)/);
    assert.match(scene, /if \(this\.world && this\.game\.id !== 'ark' && `\$\{near\.x\},\$\{near\.z\}` !== this\.nearKey\) \{ this\.buildWorld\(\); this\.lastKey = ''; \}/);
    for (const [yaw, want] of [[Math.PI / 4, [1, 1]], [Math.PI * 3 / 4, [1, -1]], [Math.PI * 5 / 4, [-1, -1]], [-Math.PI / 4, [-1, 1]], [Math.PI * 9 / 4, [1, 1]]] as const) assert.deepEqual([nearOf(yaw).x, nearOf(yaw).z], want);
});

// ───────────────────────────── item 6: s5.2 opens with the oxen; the stage-5 end frames the Sea (R2-P2-11, R2-P2-6) ─────────────────────────────
import { OX_HANDLE, OX_SIDES } from '../../src/games/games/temple/world.ts';
import { UI } from '../../src/games/ui/strings.ts';
test('B4R3 item 6: when s5.2 opens the twelve stand under the cup, all facing east, with the shade; the verse still decides the count', () => {
    const open = templeWorld(seaOnly, { quest: 's5.2', choice: {} });
    assert.equal(open.counts.oxen, 12); assert.deepEqual(open.oxFacings, Array(12).fill('e'));
    assert.ok(open.structure.some(b => b[6] === 'bronze@c-3'));
    // every ox faces east: its head is east of its body
    const per = templePart('ox').length, start = templeWorld(seaOnly).structure.length;
    for (let i = 0; i < 12; i++) { const mine = open.structure.slice(start + i * per, start + (i + 1) * per), body = mine[0]!, head = mine[3]!; assert.ok(head[0] > body[0] + body[3] - 1e-9, `ox ${i} faces east`); }
    // before s5.2 is reached there are no oxen; a count the player has taken is shown as taken
    assert.equal(templeWorld(seaOnly).counts.oxen, 0);
    assert.equal(templeWorld(seaOnly, { quest: 's5.2', choice: { count: 6, set: ['n'] } }).counts.oxen, 6);
    // one group turned: only its three face their way
    assert.deepEqual(templeWorld(seaOnly, { quest: 's5.2', choice: { set: ['s'] } }).oxFacings, ['e', 'e', 'e', 'e', 'e', 'e', 's', 's', 's', 'e', 'e', 'e']);
    const game = JSON.parse(read('src/games/data/temple.json')), q = game.stages.flatMap((s: any) => s.quests).find((q: any) => q.id === 's5.2');
    assert.equal(q.expect.count, 12, 'the answer still needs the twelve from the verse');
});

test('B4R3 item 6: each group of three has a pill handle beyond its muzzles; Turn acts on the selected group', () => {
    assert.deepEqual([...OX_SIDES], ['n', 'w', 's', 'e']);
    for (const side of OX_SIDES) { const [x, y, z] = OX_HANDLE[side]!, r = Math.hypot(x - 48, z - 24); assert.ok(r >= 7.5 + 1 && r <= 10, `${side}: handle at radius ${r}`); assert.ok(y > 1 && y < 2.8); }
    assert.deepEqual([OX_HANDLE.n![2] < 24, OX_HANDLE.w![0] < 48, OX_HANDLE.s![2] > 24, OX_HANDLE.e![0] > 48], [true, true, true, true], 'each handle on its own side');
    const scene = read('src/games/scene.ts'), main = read('src/games/main.ts');
    assert.match(scene, /groupSides\(questId: string\): string\[\] \{ return this\.game\.id === 'temple' && questId === 's5\.2' && !!this\.temple\?\.counts\.oxen \? \[\.\.\.TEMPLE_OX_SIDES\] : \[\]; \}/);
    assert.match(scene, /for \(const side of this\.groupSides\(questId\)\) out\[side\] = TEMPLE_OX_HANDLE\[side\]!;/, 'the pills are placed by handlePoints, so layoutHandles keeps them clear of the controls and of each other');
    const pills = main.slice(main.indexOf('function handlePills('), main.indexOf('function actionBar('));
    assert.match(pills, /for \(const side of groupSides\(current\)\) \{/); assert.ok(pills.includes("`g-handle g-handle--group${done ? ' full' : ''}${side === slot ? ' aim' : ''}`"));
    assert.match(pills, /b\.addEventListener\('click', \(\) => \{ slot = side; paint\(\); \}\);/); assert.match(pills, /aria-pressed/); assert.match(pills, /aria-label/);
    const turn = main.slice(main.indexOf('function turnGroup('), main.indexOf('function handlePills('));
    assert.match(turn, /side = sides\.includes\(slot\) \? slot : sides\.find\(s => !set\.includes\(s\)\) \?\? sides\[0\]/, 'the selected group, or the first one still facing east');
    assert.match(turn, /const next = set\.includes\(side\) \? set\.filter\(s => s !== side\) : \[\.\.\.set, side\];/);
    assert.match(main, /groups \? turnGroup\(current\) : send\(\{ type: 'choose', choice: \{ \.\.\.c, facing:/, 's3.3 keeps its quarter turn');
    for (const k of ['north', 'west', 'south', 'east', 'turned', 'notTurned'] as const) assert.equal(UI[k].length, 3);
    assert.match(read('src/games/game.css'), /\.g-handle--group\{height:32px;min-height:32px/);
});

test('B4R3 item 6: the stage-5 end card frames the Sea, in the game and in a captured stage end', () => {
    const main = read('src/games/main.ts');
    assert.match(main, /if \(id === 'temple' && stillMoment && stillMoment !== 'stage'\) \{ scene\.applyLab\(stillMoment, \.999\); return; \}/);
    assert.match(main, /if \(capture && state\.phase === 'reveal'\) enterMoment\(quests\(game\)\[state\.at - 1\]\?\.moment \?\? 'stage'\);/);
    // the moment of s5.2 is 'oxen' and its subject is the Sea; the fallback (no moment) is the stage's last quest, also the Sea
    const game = JSON.parse(read('src/games/data/temple.json')), q = game.stages.flatMap((s: any) => s.quests).find((q: any) => q.id === 's5.2');
    assert.equal(q.moment, 'oxen'); assert.equal(TEMPLE_SUBJECTS['s5.2'], SEA);
    assert.match(read('src/games/games/temple/presentation.ts'), /if \(kind === 'oxen'\) return SEA;/);
    assert.equal(game.stages[4].quests.at(-1).id, 's5.2');
});

// ───────────────────────────── item 7: the cutaway follows the camera (R2-P2-7) ─────────────────────────────
import { tabernacleWorld } from '../../src/games/games/tabernacle/world.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
import type { GameDef } from '../../src/games/core/contracts.ts';
const QUARTERS = [Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4, Math.PI * 7 / 4];
/** Does the sight line from `p` to the camera at `yaw` meet a box? Returns the first box hit beyond `skip` cubits. */
function blocked(boxes: Box[], p: [number, number, number], yaw: number, skip = .6): Box | undefined {
    const d = [Math.sin(yaw) * Math.sqrt(3) / 2, .5, Math.cos(yaw) * Math.sqrt(3) / 2];
    let best: Box | undefined, bt = Infinity;
    for (const b of boxes) {
        let t0 = skip, t1 = 400;
        for (let k = 0; k < 3; k++) { const lo = (b[k] as number), hi = lo + (b[k + 3] as number), a = (lo - p[k]!) / d[k]!, c = (hi - p[k]!) / d[k]!; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); }
        if (t0 < t1 && t0 < bt) { bt = t0; best = b; }
    }
    return best;
}
const upTo = (file: string, id: string) => { const game = JSON.parse(read(file)) as GameDef, all = quests(game), i = all.findIndex(q => q.id === id); return all.slice(0, i + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) })); };

test('B4R3 item 7: temple: at every quarter turn the cutaway removes the two walls nearest the camera, and only those', () => {
    const replay = upTo('src/games/data/temple.json', 's3.3');
    for (const yaw of QUARTERS) {
        const w = templeWorld(replay, undefined, undefined, { near: nearOf(yaw) }); assert.ok(w.forceCut, 'stage 3 is shown cut away');
        // sight lines from the heads of both cherubim and, for a camera on the east, from three points of the nave floor (from the west the inner
        // room's own east wall, the partition, is the far wall of that room and rightly stands between the camera and the nave)
        for (const p of ([[-23, 9.6, -5], [-23, 9.6, 5], [-20, 2, 0], ...(nearOf(yaw).x > 0 ? [[10, 2, 0], [20, 2, -6], [-5, 2, 6]] : [])]) as [number, number, number][]) {
            const hit = blocked(w.structure.filter(b => !/^(wicker|gold)/.test(b[6]) || b[4] > 12), p, yaw);
            assert.equal(hit, undefined, `yaw ${yaw.toFixed(2)}: ${p} is hidden by ${hit}`);
            assert.ok(blocked(w.near, p, yaw), `yaw ${yaw.toFixed(2)}: without the cutaway a near wall or the roof stands before ${p}`);
        }
        // the far walls stay: something of the structure stands behind the room on the far side
        const n = nearOf(yaw), back = (b: Box) => (n.z > 0 ? b[2] + b[5] <= -10 + 1e-6 : b[2] >= 10 - 1e-6) && b[4] > 10, side = (b: Box) => (n.x > 0 ? b[0] + b[3] <= -30 + 1e-6 : b[0] >= 30 - 1e-6) && b[4] > 10;
        assert.ok(w.structure.some(back) && w.structure.some(side), `yaw ${yaw.toFixed(2)}: both far walls stand`);
        assert.ok(!w.structure.some(b => (n.z > 0 ? b[2] >= 10 - 1e-6 : b[2] + b[5] <= -10 + 1e-6) && b[4] > 10 && b[3] > 20), `yaw ${yaw.toFixed(2)}: the near long wall is not left standing`);
        // the far long wall shows its lined inside (cedar boards and carving) to the camera
        const lined = w.structure.filter(b => b[6].startsWith('cedar') && b[4] > 20 && Math.abs(b[5] - .12) < 1e-9);
        assert.ok(lined.length > 20 && lined.every(b => n.z > 0 ? b[2] < -9 : b[2] > 9), `yaw ${yaw.toFixed(2)}: the panelling is on the far wall's inside`);
    }
    // stage 6: the inner room is not shown from any quarter (its walls, floor, cherubim and the ark are never in the cut scene)
    const late = upTo('src/games/data/temple.json', 's6.2');
    for (const yaw of QUARTERS) {
        const w = templeWorld(late, undefined, undefined, { near: nearOf(yaw) });
        assert.ok(!w.structure.some(b => /^(wicker|gold)/.test(b[6]) && b[0] < -20 && b[0] > -26 && b[4] > 3 && b[4] < 9), 'no cherub in the cut scene');
        assert.ok(w.furnishings.filter(f => f.kind === 'ark').every(f => f.hidden || f.x > -10), 'the ark is on its way through the nave or behind the closed doors, never shown in the inner room');
        // B4R4 item 6: from the west the shut wall stands between the camera and the nave and goes with the near walls; the room behind it is still not drawn
        assert.ok((nearOf(yaw).x > 0 ? w.structure : w.near).some(b => b[6] === 'gold' && b[0] === -10 && b[4] === 20), 'the doors of the inner room are shut');
    }
});

test('B4R3 item 7: tabernacle: the cutaway follows the camera too; the far side shows its inner linen', () => {
    const replay = upTo('src/games/data/tabernacle.json', 't4.5');
    for (const yaw of QUARTERS) {
        const n = nearOf(yaw), w = tabernacleWorld(replay, undefined, undefined, { near: n }); assert.ok(w.forceCut);
        // from the east the Holy Place lies open; from the west the veil (it stays closed) is that room's far wall, and the room this side of it lies open
        for (const p of (n.x > 0 ? [[-10, 2, 0], [-10, 2, -3], [-12, 2, 3], [-5, 1.5, 0]] : [[-25, 2, 0], [-24, 2, -3], [-26, 2, 3]]) as [number, number, number][]) {
            const hit = blocked(w.structure, p, yaw);
            assert.equal(hit, undefined, `yaw ${yaw.toFixed(2)}: ${p} is hidden by ${hit}`);
            assert.ok(blocked(w.near, p, yaw), `yaw ${yaw.toFixed(2)}: without the cutaway something stands before ${p}`);
        }
        const boards = (list: Box[], sz: number) => list.filter(b => b[6].startsWith('gold') && b[4] > 9 && b[3] > 1 && Math.abs(b[5] - .3) < .05 && (sz > 0 ? b[2] > 4 : b[2] < -4)).length;
        assert.ok(boards(w.structure, -n.z) >= 20 && boards(w.near, n.z) >= 20 && boards(w.structure, n.z) === 0, `yaw ${yaw.toFixed(2)}: far boards stand, near boards go`);
        const west = (list: Box[]) => list.filter(b => b[6].startsWith('gold') && b[4] > 9 && Math.abs(b[3] - .3) < 1e-9 && b[0] < -30).length;
        assert.ok(n.x > 0 ? west(w.structure) >= 8 && !west(w.near) : west(w.near) >= 8 && !west(w.structure), `yaw ${yaw.toFixed(2)}: the west boards`);
        assert.ok(w.structure.some(b => b[0] > -20.2 && b[0] < -19.8 && b[6] === 'purple'), 'the veil stays closed in every view');
    }
    // the default quarter is what every test and capture before B4R3 saw
    assert.deepEqual(tabernacleWorld(replay).structure, tabernacleWorld(replay, undefined, undefined, { near: { x: 1, z: 1 } }).structure);
    assert.deepEqual(templeWorld(upTo('src/games/data/temple.json', 's3.3')).near.length, templeWorld(upTo('src/games/data/temple.json', 's3.3'), undefined, undefined, { near: { x: 1, z: 1 } }).near.length);
    assert.match(read('src/games/scene.ts'), /tabernacleWorld\(this\.replay, this\.current, this\.mo, \{ near \}\)/);
});

// ───────────────────────────── item 14: dioramas temple 09, 12, 16 and ark 15 (R2-P2-12) ─────────────────────────────
import { TEXEL } from '../../src/games/engine/diorama-scenes.ts';
test('B4R3 item 14: temple 09 is an open gold room (floor and two walls), temple 12 the scene\'s round capital with its two rows, temple 16 ten clean stands', () => {
    const s9 = authoredScene('temple', 's3.4')!, walls = s9.boxes.filter(b => b[4] === 9);
    assert.equal(walls.length, 2, 'two walls'); assert.ok(walls.some(b => b[3] === 12 && b[5] === .6) && walls.some(b => b[3] === .6));
    assert.ok(walls.every(b => b[0] <= -6 + 1e-9 && b[2] <= -6 + 1e-9), 'both stand behind the floor: the room is open toward the eye');
    assert.ok(!s9.boxes.some(b => b[4] > 2 && (b[0] > 4 || b[2] > 4)), 'nothing stands in front (it read as a solid gold box)');
    const floor = s9.boxes.filter(b => b[1] === 0 && b[4] === .5); assert.equal(floor.length, 8); assert.deepEqual([...new Set(floor.map(b => b[6]))].sort(), ['gold', 'gold@-1'], 'floor boards one step apart');
    assert.ok(s9.boxes.filter(b => b[5] === .16 || b[3] === .16).length >= 40, 'the carving of the scene on both walls');
    assert.ok(s9.boxes.every(b => b[6].startsWith('gold')), 'gold throughout');

    const s12 = authoredScene('temple', 's4.3')!, cast = s12.boxes.filter(b => /^bronze@f/.test(b[6])), beads = s12.boxes.filter(b => /^bronze@c/.test(b[6]));
    assert.ok(cast.length > 100 && cast.every(b => b[6].endsWith(':0.00,0.00')), 'the scene\'s round capital, toned about its own axis');
    assert.ok(s12.boxes.every(b => b[6].startsWith('bronze')), 'bronze only: no scarlet beads, no chequered top');
    assert.equal(beads.length, 52); assert.equal(new Set(beads.map(b => b[1].toFixed(2))).size, 2, 'two rows of pomegranates');
    const belly = Math.max(...cast.filter(b => b[1] > 6 && b[1] < 9).map(b => Math.hypot(b[0] + b[3] / 2, b[2] + b[5] / 2)));
    for (const b of beads) assert.ok(Math.hypot(b[0] + b[3] / 2, b[2] + b[5] / 2) > belly - .5, 'the rows stand proud of the belly');
    // the same capital as the scene's: its profile is the part's own, scaled
    const top = Math.max(...cast.map(b => b[1] + b[4])); assert.ok(Math.abs(top - (23 - 14) * 14 / 9) < 1e-6, 'the five-cubit capital on the head of its shaft');

    // temple 16: B4R4 item 6 (tests/games/b4r4-stage6.test.ts): ten solid stands
});

test('B4R3 item 14: ark 15 shows the scene\'s own dove with the leaf, at twice the scene\'s texel size (it was a white block as big as a cabin)', () => {
    const s = authoredScene('ark', 'a6.2')!, dove = s.boxes.filter(b => ['wool', 'leaf', 'leafL'].includes(b[6]) && b[1] > 6);
    assert.equal(dove.length, 6, 'body, head, two wings and the leaf in two tones');
    assert.ok(dove.some(b => b[6] === 'leaf') && dove.some(b => b[6] === 'leafL'), 'the olive leaf (Gen 8:11)');
    const wide = Math.max(ext(dove, 0)[1] - ext(dove, 0)[0], ext(dove, 2)[1] - ext(dove, 2)[0]);
    assert.ok(wide / TEXEL >= 6 && wide / TEXEL <= 9, `the dove is ${(wide / TEXEL).toFixed(1)} texels across`);
    // twice the scene's texel size: the a6.2 frame is capped at 2 texels to the cubit; a dove's 1.8-cubit wingspan is 3.6 texels there
    assert.match(read('src/games/scene.ts'), /if \(this\.game\.id === 'ark' && target\.quest === 'a6\.2'\) zoom = Math\.min\(zoom, 2\);/);
    assert.ok(Math.abs(wide / TEXEL - 2 * 1.8 * 2) < .4);
    const hullTop = Math.max(...s.boxes.filter(b => b[6].startsWith('roof')).map(b => b[1] + b[4])); assert.ok(ext(dove, 1)[0] > hullTop, 'she flies over the roof');
});

// ───────────────────────────── item 17: P3 (R2-P3-2, -3, -4, -5) ─────────────────────────────
import { animalBoxes } from '../../src/games/engine/figures.ts';
test('B4R3 item 17 (R2-P3-3): no lit texel shows through the Sea\'s flank: its cells lie on one grid and stacked boxes of one footprint are one box', () => {
    const sea = templePart('sea'), wall = sea.filter(b => /^bronze@f(-1|0|1)$/.test(b[6]));
    assert.ok(wall.length > 500 && wall.length < 4000, `${wall.length} wall boxes`);
    // one 1/8-cubit grid for every row; a run never crosses a three-cell boundary
    for (const b of wall) { for (const v of [b[0], b[2], b[3], b[5]]) assert.ok(Math.abs(v * 8 - Math.round(v * 8)) < 1e-9, 'on the grid'); const c0 = Math.round(b[0] * 8), n = Math.round(b[3] * 8); assert.ok(n >= 1 && n <= 3 && Math.floor(c0 / 3) === Math.floor((c0 + n - 1) / 3), 'a run lies inside one three-cell step'); }
    // no box stands on another of the same footprint and key (they are merged): no top face is left inside the wall
    const seen = new Map<string, number[]>(); for (const b of wall) { const k = `${b[0]},${b[2]},${b[3]},${b[5]},${b[6]}`; if (!seen.has(k)) seen.set(k, []); seen.get(k)!.push(b[1], b[1] + b[4]); }
    for (const ys of seen.values()) for (let i = 2; i < ys.length; i += 2) for (let j = 1; j < i; j += 2) assert.ok(Math.abs(ys[j]! - ys[i]!) > 1e-9, 'stacked boxes of one footprint are merged');
    // in the picture: under the lip band, on the camera's side, not one texel of a top face (they were scattered single texels in the lit tone)
    const placed = transformPart(sea, 48, 1, 24);
    for (const [yaw, zoom] of [[Math.PI / 4, 8], [Math.PI * 3 / 4, 8], [Math.PI / 4, 6], [-Math.PI / 4, 9]] as const) {
        const s = render(placed, { yaw, zoom }); let leaks = 0, flank = 0;
        for (let i = 0; i < s.w * s.h; i++) { const o = s.owner[i]!; if (o < 0) continue; const b = placed[o]!, toward = (b[0] + b[3] / 2 - 48) * Math.sin(yaw) + (b[2] + b[5] / 2 - 24) * Math.cos(yaw); if (toward <= 0 || b[1] + b[4] > 1 + 1.75 + 4.2 || !/^bronze@f(-1|0)/.test(b[6])) continue; flank++; if ((s.flag[i]! - 16 & 3) === 1) leaks++; }
        assert.ok(flank > 400, `${flank} texels of flank`); assert.equal(leaks, 0, `yaw ${yaw.toFixed(2)} zoom ${zoom}: ${leaks} texels of a top face show on the flank`);
    }
    // the gourds are two rows under the lip and nothing else
    const gourds = sea.filter(b => b[6] === 'bronze@f3'); assert.equal(new Set(gourds.map(b => b[1].toFixed(2))).size, 2); assert.ok(gourds.every(b => b[1] > 1.75 + 4.2));
    assert.ok(sea.every(b => /^bronze@(f(-1|0|1|3)|-2)$/.test(b[6])), 'nothing else is on the bowl');
});

test('B4R3 item 17 (R2-P3-4, -5, -2): the elephant\'s ears, the conifers before the Sea, the collection dialog\'s opening focus', () => {
    // ears: two plates, darker than the head, standing out from each side of it
    const e = animalBoxes('elephant', 0), head = e.find(b => b[3] === 2.4 && b[4] === 3.2)!, ears = e.filter(b => b[6] === 'wolf');
    assert.equal(ears.length, 2); for (const ear of ears) { assert.ok(ear[4] >= 2.5 && ear[5] >= 1.4, 'a plate'); assert.ok(ear[2] < head[2] - 1.3 || ear[2] + ear[5] > head[2] + head[5] + 1.3, 'it stands 1.4 out from the side of the head'); assert.ok(ear[0] > head[0] && ear[0] < head[0] + head[3], 'at the head'); }
    // conifers: in stage 5 none of the tall ones stands in the garden strip between the Sea and the camera
    const s5 = templeWorld(withOxen), s4 = templeWorld(seaOnly.map(e2 => ({ ...e2 })), undefined), tall = (w: { props: Box[] }) => w.props.filter(b => b[6] === 'trunk' && b[4] >= 3 && b[0] > 40 && b[0] < 100 && b[2] > 44);
    assert.equal(s5.stage, 5); assert.equal(tall(s5).length, 0, 'no conifer (a trunk of three cubits and more) before the Sea');
    assert.ok(s5.props.some(b => b[6] === 'trunk' && b[4] >= 3), 'the conifers elsewhere stay'); assert.ok(s5.props.some(b => b[6] === 'trunk' && b[0] > 40 && b[0] < 100 && b[4] < 3), 'the low olive trees stay');
    void s4;
    // the collection dialog opens with its heading focused, not Close; Close shows a ring for the keyboard only
    const c = read('src/games/ui/collection.ts'), css = read('src/games/ui/collection.css') + read('src/games/game.css');
    assert.match(c, /const heading = el\('h2', '', words\(item\.quest\.title\)\); heading\.tabIndex = -1;/); assert.match(c, /dialog\.showModal\(\);[\s\S]{0,400}heading\.focus\(\{ preventScroll: true \}\);/);
    assert.doesNotMatch(c, /close\.focus\(\)/);
    assert.match(css, /\.g-collection-dialog h2:focus\{outline:none\}/); assert.match(css, /\.g-collection-close:focus:not\(:focus-visible\)\{outline:none;box-shadow:none\}/); assert.match(css, /\.g-collection-card:focus-visible,\.g-collection-close:focus-visible\{outline:3px solid/);
});
