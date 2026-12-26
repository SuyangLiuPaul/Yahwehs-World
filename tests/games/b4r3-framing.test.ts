import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box, GameDef } from '../../src/games/core/contracts.ts';
import { fitZoom, pixelSize } from '../../src/games/engine/camera.ts';
import { TABERNACLE_SUBJECTS, EXACT_FIT as TAB_EXACT, MOST_HOLY, HOLY_MID, BEFORE_VEIL, ENTRANCE, tabernacleWorld, type Subject } from '../../src/games/games/tabernacle/world.ts';
import { TEMPLE_SUBJECTS, EXACT_FIT as TEMPLE_EXACT, HOLY_PLACE, INNER_CUBE, DRESSING, templeWorld } from '../../src/games/games/temple/world.ts';
import { arkWorld, WAITING } from '../../src/games/games/ark/world.ts';
import { furnishingBoxes } from '../../src/games/games/tabernacle/parts.ts';
import { animalBoxes, turn } from '../../src/games/engine/figures.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const scene = read('src/games/scene.ts');
/** CSS px to the cubit for a subject in a safe rectangle (the scene's own fit). */
function pxPerCubit(sub: Subject, exact: boolean, W: number, H: number, dpr: number, safe: { left: number; right: number; top: number; bottom: number }) {
    const p = pixelSize(W, H, dpr, Math.min(W, H) < 768), f = dpr / p.k, rise = sub[4] - (sub[5] ?? 0);
    return fitZoom([sub[0], sub[1], sub[2], sub[3]], rise, Math.PI / 4, (W - safe.left - safe.right) * f, (H - safe.top - safe.bottom) * f, .9, .84, exact) / f;
}
const DESK = { left: 429, right: 320, top: 76, bottom: 110 }, PHONE = (card: number) => ({ left: 0, right: 0, top: 66 + card + 34, bottom: 84 });
/** Height on the screen of a piece standing on the ground, in cubits: its own height seen at 30 degrees plus the depth of its footprint. */
const screenHigh = (bs: Box[]) => { const e = (i: number) => Math.max(...bs.map(b => (b[i] as number) + (b[i + 3] as number))) - Math.min(...bs.map(b => b[i] as number)); return e(1) * Math.sqrt(3) / 2 + (e(0) + e(2)) * Math.SQRT1_2 / 2; };

test('B4R3 item 12 (R2-P2-5): the tabernacle\'s interior quests frame the room the quest names; the piece being placed is 64 px high at 1440 and 48 px on a phone', () => {
    assert.equal(TABERNACLE_SUBJECTS['t4.2'], MOST_HOLY); assert.equal(TABERNACLE_SUBJECTS['t4.3'], HOLY_MID); assert.equal(TABERNACLE_SUBJECTS['t4.4'], BEFORE_VEIL); assert.equal(TABERNACLE_SUBJECTS['t4.5'], ENTRANCE);
    for (const id of ['t4.2', 't4.3', 't4.4', 't4.5']) { const s = TABERNACLE_SUBJECTS[id]!; assert.ok(s[2] - s[0] <= 12.5 && s[0] >= -30 && s[2] <= 1 && TAB_EXACT.has(id), `${id} frames one room of the tent, not its thirty cubits`); }
    // where the pieces stand is inside the frame of their quest
    const game = JSON.parse(read('src/games/data/tabernacle.json')) as GameDef, all = quests(game), replay = all.map(q => ({ quest: q.id, choice: correctChoice(q, game) })), w = tabernacleWorld(replay.slice(0, all.findIndex(q => q.id === 't4.5') + 1));
    const at = (kind: string) => w.pieces.find(p => p.kind === kind)!, inside = (p: { x: number; z: number }, s: Subject) => p.x > s[0] && p.x < s[2] && p.z > s[1] && p.z < s[3];
    assert.ok(inside(at('ark'), MOST_HOLY) && inside(at('table'), HOLY_MID) && inside(at('lampstand'), HOLY_MID) && inside(at('incense'), BEFORE_VEIL));
    const pieces: [string, string][] = [['t4.2', 'ark'], ['t4.3', 'table'], ['t4.3', 'lampstand'], ['t4.4', 'incense']];
    for (const [id, kind] of pieces) {
        const high = screenHigh(furnishingBoxes(kind as 'ark'));
        for (const dpr of [1, 2]) { const px = high * pxPerCubit(TABERNACLE_SUBJECTS[id]!, true, 1440, 900, dpr, DESK); assert.ok(px >= 64, `${id} ${kind} at 1440 (dpr ${dpr}): ${px.toFixed(0)} px`); }
        for (const dpr of [2, 3]) for (const card of [237, 300]) { const px = high * pxPerCubit(TABERNACLE_SUBJECTS[id]!, true, 375, 812, dpr, PHONE(card)); assert.ok(px >= 48, `${id} ${kind} at 375 (dpr ${dpr}, card ${card}): ${px.toFixed(0)} px`); }
    }
    // the screen of t4.5 is ten cubits high and whole in its frame
    assert.ok(ENTRANCE[4] >= 10 && ENTRANCE[0] < 0 && ENTRANCE[2] > 0);
    assert.match(scene, /\(this\.game\.id === 'temple' \? TEMPLE_EXACT_FIT : this\.game\.id === 'tabernacle' \? TABERNACLE_EXACT_FIT : ARK_EXACT_FIT\)\.has\(target\.quest\)/);
});

test('B4R3 item 12: the temple\'s room quests frame their room: s3.2 the inner room, s6.1 the Holy Place with its ten lampstands', () => {
    assert.equal(TEMPLE_SUBJECTS['s3.2'], INNER_CUBE); assert.deepEqual([...INNER_CUBE], [-30, -10, -10, 10, 20]);
    assert.equal(TEMPLE_SUBJECTS['s6.1'], HOLY_PLACE); assert.deepEqual(HOLY_PLACE.slice(0, 4), [-10, -10, 30, 10]); assert.ok(TEMPLE_EXACT.has('s6.1'));
    assert.deepEqual(TEMPLE_SUBJECTS['s6.2'], [-30, -10, 30, 10, 30], 's6.2 keeps the frame the review accepted (the pole ends seen from the Holy Place, 1 Kgs 8:8)');
    const game = JSON.parse(read('src/games/data/temple.json')) as GameDef, all = quests(game), w = templeWorld(all.slice(0, all.findIndex(q => q.id === 's6.1') + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) })));
    for (const f of w.furnishings.filter(f => f.kind === 'lampstand')) assert.ok(f.x > HOLY_PLACE[0] && f.x < HOLY_PLACE[2] && Math.abs(f.z) < 10);
    // a temple lampstand (5.4 cubits) at the 1440 frame of the Holy Place
    for (const dpr of [1, 2]) assert.ok(5.4 * Math.sqrt(3) / 2 * pxPerCubit(HOLY_PLACE, true, 1440, 900, dpr, DESK) >= 64);
});

test('B4R3 item 12 (R2-P2-9): ark stage 4 frames the door and the waiting ground; on a 1440 screen an elephant is 48 px long or more', async () => {
    const { ARK_SUBJECTS, APRON, ARK_EXACT_FIT } = await import('../../src/games/scene.ts').catch(() => ({ ARK_SUBJECTS: undefined, APRON: undefined, ARK_EXACT_FIT: undefined })) as any;
    const apron: Subject = APRON ?? [22, 18, 115, 58, 12];
    assert.match(scene, /export const APRON: Subject = \[22, 18, 115, 58, 12\];/); assert.match(scene, /'a4\.2': APRON, 'a4\.3': APRON,/); assert.match(scene, /ARK_EXACT_FIT: ReadonlySet<string> = new Set\(\['a4\.2', 'a4\.3'\]\)/);
    assert.match(scene, /else if \(kind === 'parade'\) place\(APRON, yaw, apronZoom\(st\.sw, st\.sh, this\.cssW, this\.pipeline\.dpr \/ this\.pipeline\.k\), /, 'the parade is framed as its quests are');
    void ARK_SUBJECTS; void ARK_EXACT_FIT;
    // the door (x 30, z 25) and every waiting pair stand inside the frame
    const game = JSON.parse(read('src/games/data/ark.json')) as GameDef, all = quests(game), replay = all.slice(0, all.findIndex(q => q.id === 'a4.2') + 1).map(q => ({ quest: q.id, choice: correctChoice(q, game) }));
    const w = arkWorld(replay, undefined, undefined), waiting = w.figs.filter(f => f.herd === 'waiting');
    assert.equal(waiting.length, 16); assert.equal(w.doorX, 30, 'the door stands where the paths, the household and the parade expect it');
    assert.ok(w.doorX > apron[0] + 4 && w.doorX < apron[2]);
    // the zone's middle is that door (it was x 0: the door was drawn thirty cubits west of the place the animals walked to)
    assert.deepEqual(game.zones.side!.rect, [-85, 25, 145, 26]); assert.match(read('src/games/games/ark/world.ts'), /const doorX = by\['a3\.1'\]\?\.x !== undefined \? w\.doorX : 30,/);
    // a door a player has stepped elsewhere is still the door the animals go to
    const moved = replay.map(e => e.quest === 'a3.1' ? { quest: e.quest, choice: { ...e.choice, x: -40 } } : e), mw = arkWorld(moved, undefined, { kind: 'parade', t: .95 });
    assert.equal(mw.doorX, -40); assert.ok(mw.figs.filter(f => f.role === 'walk' && f.kind).some(f => Math.abs(f.x + 40) < 1), 'the parade ends at the moved door');
    for (const f of waiting) assert.ok(f.x > apron[0] && f.x < apron[2] && f.z > apron[1] && f.z < apron[3], `${f.kind} waits at ${f.x.toFixed(0)}, ${f.z.toFixed(0)}`);
    assert.deepEqual([...WAITING], [92, 45, 17]);
    // nothing of the yard stands on the waiting ground
    assert.ok(!w.props.some(b => b[0] > 72 && b[0] < 112 && b[2] > 30 && b[2] < 56 && b[4] > .5 && b[4] < 6), 'no basket, jar or bale among the waiting pairs');
    // an elephant, trunk to tail, on the screen
    const e = turn(animalBoxes('elephant', 0), 0), long = Math.max(...e.map(b => b[0] + b[3])) - Math.min(...e.map(b => b[0]));
    assert.ok(long > 10 && long < 11.5, `the elephant is ${long} cubits long`);
    for (const dpr of [1, 2]) { const px = long * Math.SQRT1_2 * pxPerCubit(apron, true, 1440, 900, dpr, DESK); assert.ok(px >= 48, `1440 (dpr ${dpr}): ${px.toFixed(0)} px`); }
    // and the frame is filled: at the ladder step under the fit the same elephant was shorter
    assert.ok(long * Math.SQRT1_2 * pxPerCubit(apron, false, 1440, 900, 1, DESK) <= long * Math.SQRT1_2 * pxPerCubit(apron, true, 1440, 900, 1, DESK));
});

test('B4R3 item 12 (R2-P2-10): the bow\'s crown stands 24 px or more under the top bar at every size; the landscape finish frames the ark left of its card', () => {
    // B4R4 item 7 (R3-P1-6): the bow now stands inside the safe rectangle, 24 px under whatever is above it (tests/games/b4r4-bow.test.ts)
    assert.match(scene, /export const BOW_CLEAR = 52;/); assert.match(scene, /export const BOW_GAP = 24;/);
    assert.match(scene, /if \(!b\) \{ \(u\.bow!\.value as T\.Vector3\)\.set\(0, 0, 0\); if \(this\.game\.id === 'ark'\) this\.pipeline\.horizonOverride = undefined; return; \}/, 'the horizon returns when the bow goes');
    // the landscape finish: the scene's clear space is the rectangle left of the docked card, at 667 px too
    const main = read('src/games/main.ts');
    assert.match(main, /docked\.right > W - 40 && docked\.left > W \* \.3 && docked\.width < W \* \.6 && ui\.querySelector\('\.g-finish, \.g-moment'\)\) return \{ left: 0, right: Math\.max\(0, W - docked\.left \+ 12\), top: 56, bottom: 12 \};/);
    for (const W of [667, 812, 844]) { const left = W - 12 - 360; assert.ok(left > W * .3 && 360 < W * .6, `${W}: a 360 px card docked right is recognised`); }
    assert.ok(!(667 - 12 - 360 > 667 * .45), 'at 667 the old test (left > 45 % of the width) did not see the card: the ark was framed under the top bar');
});

test('B4R3 item 12 (R2-P2-15): s1.2 frames the quarry face with the dressing yard, and no tree stands before it', () => {
    assert.equal(TEMPLE_SUBJECTS['s1.2'], DRESSING); assert.deepEqual([...DRESSING], [-80, 30, -20, 70, 10]);
    const w = templeWorld([{ quest: 's1.1', choice: { set: ['cedar', 'cypress'] } }], { quest: 's1.2', choice: {} });
    // the worked face of the quarry (the stoneL strips on the east of each ledge) lies inside the frame
    const face = w.props.filter(b => b[6] === 'stoneL' && b[3] === .3 && b[5] > 2); assert.equal(face.length, 5, 'the five ledges of the cut');
    for (const b of face) assert.ok(b[0] > DRESSING[0] && b[0] < DRESSING[2], `the cut face at x ${b[0]}`);
    // dressed blocks and sledges too
    assert.ok(w.props.filter(b => b[6] === 'beam' && b[3] === 8 && b[0] > DRESSING[0] && b[0] + b[3] < DRESSING[2] + 2).length >= 3, 'sledges');
    // no tree trunk between the camera and the yard: none stands south or east of it within the frame's columns
    const trunks = w.props.filter(b => b[6] === 'trunk' && b[2] > 40);
    assert.ok(trunks.length > 5, 'the gardens east of the yard are still there'); assert.ok(trunks.every(b => b[0] >= -12), `no trunk west of x -12 (found at ${Math.min(...trunks.map(b => b[0])).toFixed(0)})`);
    // later stages keep their trees
    const later = templeWorld([{ quest: 's1.1', choice: { set: ['cedar', 'cypress'] } }, { quest: 's1.2', choice: { set: ['stone'] } }], { quest: 's2.1', choice: {} });
    assert.ok(later.props.some(b => b[6] === 'trunk' && b[2] > 40 && b[0] < -12));
});
