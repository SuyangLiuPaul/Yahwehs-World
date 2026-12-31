import type { Box, Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Ref, Run, StageDef, Tag } from '../../field/kit.ts';
import type { Folk } from '../../field/people.ts';
import type { P3, Subject } from '../../field/scene.ts';
import { Road, Told, hold, lead, rub, type Part } from '../../field/steps.ts';
import { sized } from '../../field/wild.ts';
import { t } from '../../../locale.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
const words = (w: Words) => t(w.en, w.zh, w.ru), ref = (c: number, v: number): Ref => ({ b: 32, c, v }), P = (p: readonly [number, number], y = 0): P3 => [p[0], y, p[1]];
const names = (kit: Kit, who: [string, Words, number?][]): Tag[] => who.flatMap(([id, w, h]) => { const p = kit.scene.at(id); return p ? [{ id: `n.${id}`, at: [p[0], p[1] + (h ?? 4.7), p[2]] as P3, text: words(w) }] : []; });
const drop = (kit: Kit, ...ids: string[]) => ids.forEach(id => kit.scene.drop(id));
const land = (kit: Kit, g = V.SAND) => { const sc = kit.scene; sc.setSea(); sc.sway = 0; sc.setGround(g, V.LOOK); sc.setCountry([]); };
/** A part in which only the story moves: what God appointed is seen to happen, and nothing is asked of the hand. */
const seen = (T: Told, r: Ref, view: Subject, task: Words, begin: () => void, act: () => Promise<unknown>, tags?: () => Tag[]): Part => ({ ref: r, view, of: 1, task, tags, begin() { begin(); T.did(0, act); } });

// ── on the ship ──
const crew = (kit: Kit, o: number, pose?: Folk['pose']) => V.MEN_AT.forEach((p, i) => kit.scene.person(`m${i}`, { ...V.CREW[i]!, pose }, p, 0, V.DECK + o));
const afloat = (kit: Kit, o: number, storm: boolean, hold_ = false, jop = false) => { const sc = kit.scene; sc.setGround(V.SAND, V.LOOK); sc.setWays([]); sc.setSea(storm ? V.STORM : V.CALM); sc.sway = storm ? .3 : .08; sc.setStatics([...V.ship(o, hold_), ...V.foam(storm ? 5 : 2)]); sc.setCountry(jop ? V.joppa() : V.waves(storm ? 3 : 8, storm ? 1 : .3)); };

/** Stage 1, 1:3-6. */
function one(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [1, 3, 7, 4]), Y = V.DECK, road = new Road(V.JOPPA_ROAD), up = () => -1.4 + T.n * .2;
    const port = (at: [number, number]) => { afloat(kit, 0, false, false, true); crew(kit, 0); sc.person('captain', V.CAPTAIN, V.IN_PORT, 0, Y); sc.person('jonah', V.JONAH, at, 0, Y); sc.thing('hatch', 'hatch', V.hatchBoxes, P(V.HATCH, Y)); V.CARGO.forEach((c, i) => sc.thing(`c${i}`, c.kind, () => V.cargoBoxes(c.kind), P(c.at, Y))); };
    const go = lead(T, 'jonah', S.jonah, road, { y: Y, speed: 7, async came(n) { if (n < 3) return; sc.drop('jonah'); kit.sound('knock', .8); await kit.wait(500); } });
    const cargo = () => V.CARGO.forEach((c, i) => T.has(i) ? sc.drop(`c${i}`) : sc.thing(`c${i}`, c.kind, () => V.cargoBoxes(c.kind), P(c.at, Y + up())));
    const level = () => { afloat(kit, up(), true); crew(kit, up(), 'raise'); sc.person('captain', V.CAPTAIN, V.MASTER, 0, Y + up()); sc.thing('hatch', 'hatch', V.hatchBoxes, P(V.HATCH, Y + up())); cargo(); };
    const side = (id: string) => V.CARGO[Number(id[1])]!.at[0] < 0 ? 0 : 1, BED: P3 = [-2.6, .56, 1.2];
    return T.run([
        { ref: ref(1, 3), view: V.JOPPA_VIEW, of: 1, task: S.doFare, begin() { port(V.JOPPA_ROAD[0]!); sc.thing('fare', 'fare', V.purseBoxes, [V.JOPPA_ROAD[0]![0] - 1.8, Y, V.JOPPA_ROAD[0]![1] + 1.6]); }, tags: () => names(kit, [['jonah', S.jonah], ['captain', S.captain]]),
            pieces: () => { const p = sc.at('fare'); return p ? [{ id: 'fare', at: [p[0], Y + .6, p[2]], r: 1.7, name: S.fare }] : []; }, targets: () => [{ id: 'captain', at: P(V.IN_PORT, Y + 2), r: 2.4, name: S.captain }],
            drop() { T.did(0, async () => { await sc.fly('fare', [V.IN_PORT[0] + 1.4, Y + 1.6, V.IN_PORT[1] + 1.4], 520); if (!kit.alive()) return; sc.drop('fare'); kit.sound('take'); sc.act('captain', { pose: 'give' }); await kit.wait(500); }); } },
        { ref: ref(1, 3), view: V.JOPPA_VIEW, of: 3, task: S.doBoard, begin() { port(go.start()); drop(kit, 'fare'); }, own: go.own, tags: () => names(kit, [['jonah', S.jonah], ['captain', S.captain]]) },
        { ref: ref(1, 5), view: V.SHIP_VIEW, of: 7, task: S.doCargo, begin() { drop(kit, 'jonah', 'fare'); level(); }, tags: () => names(kit, [['captain', S.captain]]),
            pieces: () => T.left(7).map(i => ({ id: `c${i}`, at: P(V.CARGO[i]!.at, Y + up() + 1), r: 1.5, name: S.cargo })), targets: id => [{ id: 'sea', at: P(V.SEA_NEAR[side(id)]!, .2), r: 2.8, name: S.sea }],
            drop(id) { const i = Number(id[1]), to = V.SEA_NEAR[side(id)]!; T.did(i, async () => { await sc.fly(id, [to[0], -1.6, to[1]], 520, 2.6); if (!kit.alive()) return; sc.drop(id); sc.puff([to[0], .3, to[1]]); kit.sound('water'); level(); if (i % 3 === 0) kit.say(S.lighter, 'ok'); await kit.wait(160); }); } },
        { ref: ref(1, 6), view: V.SHIP_VIEW, of: 4, task: () => T.has(0) ? S.doWake : S.doBelow, begin() {
            afloat(kit, 0, true, true); crew(kit, 0, 'raise'); V.CARGO.forEach((_, i) => sc.drop(`c${i}`)); sc.drop('hatch'); sc.person('captain', V.CAPTAIN, T.has(0) ? [3.4, .8] : [2.6, -2.2], 0, T.has(0) ? .54 : Y); if (T.n < 4) sc.thing('sleeper', 'asleep', V.asleep, BED);
        }, tags: () => [...names(kit, [['captain', S.captain]]), ...(T.has(0) ? [{ id: 'n.jonah', at: [BED[0] - 1.4, 2.7, BED[2] + 1.4] as P3, text: words(S.jonah) }] : [])],
            pieces: () => T.has(0) ? [{ id: 'sleeper', at: [BED[0], 1.2, BED[2]], r: 2.4, name: S.jonah, tap: true }] : [{ id: 'captain', at: [2.6, Y + 1.4, -2.2], r: 2.4, name: S.hatch, tap: true }],
            tap() { const n = T.n; T.did(n, async () => {
                if (n === 0) { await sc.fly('captain', [3.4, .54, .8], 700, 1.4); kit.sound('knock', .8); return; }
                sc.act('captain', { pose: 'strike' }, 1); kit.sound('knock', .7 + n * .15); await kit.wait(300); if (!kit.alive()) return; sc.act('captain', { pose: 'stand' }); if (n < 3) { kit.say(S.notYet); await kit.wait(300); return; }
                sc.drop('sleeper'); sc.person('jonah', { ...V.JONAH, pose: 'sit' }, [BED[0], BED[2]], 3, BED[1]); await kit.wait(700); if (kit.alive()) sc.act('jonah', { pose: 'stand' }, 3); await kit.wait(900);
            }); } },
    ], saved);
}

/** Stage 2, 1:7-15. */
function two(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [1, 3, 3, 1]), Y = V.DECK, J: [number, number] = [-1.6, 1.9], M: [number, number][] = [[-5.6, 1], [-3, -1.6], [5.6, 1]]; let work: ReturnType<typeof rub>;
    const deck = (o: { row?: boolean; calm?: boolean; jonah?: boolean } = {}) => {
        afloat(kit, 0, !o.calm); const row = o.row ? [[-6.4, 1.8], [-2.2, 1.8], [4, 1.8]] as [number, number][] : M; row.forEach((p, i) => sc.person(`m${i}`, { ...V.CREW[i]!, pose: o.row ? 'strike' : undefined }, p, o.row ? 0 : i === 2 ? 1 : 3, Y)); sc.person('captain', V.CAPTAIN, [2.6, -2], 0, Y);
        if (o.jonah !== false) sc.person('jonah', V.JONAH, o.row ? [8, .4] : J, 0, Y); for (let i = 0; i < 3; i++) if (o.row) oar(i, 0); else sc.drop(`o${i}`);
    };
    const oar = (i: number, f: number) => sc.thing(`o${i}`, 'oar', V.oarBoxes, [[-5.8, -1.6, 4.6][i]! + Math.sin(f * 24) * .9, Y + 1.4 + Math.cos(f * 24) * .5, 2.9]);
    const tags = () => names(kit, [['jonah', S.jonah], ['captain', S.captain, 6.6]]);   // one above the other: side by side the two names read as one
    const pull = () => { work = rub({ id: `row${T.n}`, name: S.oar, at: [-1.6, Y - .4, 6], r: 3.4, need: 10, step() { kit.sound('water', .8); }, done() { const n = T.n; T.did(n, async () => { if (n < 2) { kit.say(S.cannot); await kit.wait(1100); if (kit.alive()) pull(); } else await kit.wait(500); }); } });
        const own = work; work = () => { const o = own(); return o && { ...o, move: s => { const f = (o.full ?? 0) + (s.path % 1) * .05; [0, 1, 2].forEach(i => oar(i, f)); o.move!(s); }, once: () => { [0, 1, 2].forEach(i => oar(i, .1)); o.once(); } }; }; };
    return T.run([
        { ref: ref(1, 7), view: V.SHIP_VIEW, of: 1, task: S.doLots, tags, begin() {
            deck(); const at: P3 = [1.6, Y, 2.4]; sc.thing('lots', 'lots', V.lotBoxes, at); work = rub({ id: 'lots', name: S.lots, at: [at[0], Y + .4, at[2]], r: 2.4, need: 11, step(f) { sc.move('lots', [at[0] + (f * 8 % 2 < 1 ? .3 : -.3), Y + .2, at[2]]); kit.sound('knock', 1.4); },
                done() { T.did(0, async () => { sc.move('lots', at); sc.thing('lot', 'lot', () => [[-.35, 0, -.35, .7, .4, .7, 'wool'], [-.2, .4, -.2, .4, .06, .4, 'scarlet']] as Box[], [at[0], Y + .8, at[2]]); await sc.fly('lot', [J[0] + .7, Y, J[1] + 1.4], 760, 3.4); if (!kit.alive()) return; kit.sound('stone', 1.3); kit.say(S.fell); [0, 1, 2].forEach(i => sc.act(`m${i}`, { pose: 'give' }, i === 2 ? 1 : 3)); await kit.wait(2000); }); } });
        }, own: () => work() },
        { ref: ref(1, 9), view: V.SHIP_VIEW, of: 3, task: S.doAsk, tags, begin() { deck(); drop(kit, 'lot', 'lots'); }, pieces: () => T.left(3).map(i => ({ id: `m${i}`, at: P(M[i]!, Y + 2.2), r: 2, name: S.sailor, tap: true })),
            tap(id) { const i = Number(id[1]); T.did(i, async () => { kit.sound('take', .8 + i * .1); sc.act(id, { pose: 'give' }); kit.say(S.asks[i]!); await kit.wait(1500); if (!kit.alive()) return; sc.act(id, { pose: 'stand' }); sc.act('jonah', { pose: 'give' }); await kit.wait(500); if (kit.alive()) sc.act('jonah', { pose: 'stand' }); }); } },
        { ref: ref(1, 13), view: V.SHIP_VIEW, of: 3, task: S.doRow, tags, begin() { deck({ row: true }); drop(kit, 'lot', 'lots'); pull(); }, own: () => work() },
        { ref: ref(1, 15), view: V.SHIP_VIEW, of: 1, task: S.doCast, begin() { deck(); }, tags, pieces: () => { const p = sc.at('jonah'); return p ? [{ id: 'jonah', at: [p[0], Y + 2, p[2]], r: 2.2, name: S.jonah }] : []; }, targets: () => [{ id: 'sea', at: [2.2, .2, 9], r: 2.8, name: S.sea }],
            drop() { T.did(0, async () => { await sc.fly('jonah', [2.2, -4.2, 9], 900, 2.4); if (!kit.alive()) return; sc.drop('jonah'); sc.puff([2.2, .3, 9]); kit.sound('water', .7); await kit.wait(700); if (!kit.alive()) return; deck({ calm: true, jonah: false }); kit.say(S.calm, 'ok'); await kit.wait(1500); if (!kit.alive()) return; [0, 1, 2].forEach(i => sc.act(`m${i}`, { pose: 'sit' })); sc.act('captain', { pose: 'raise' }); await kit.wait(1600); }); } },
    ], saved);
}

/** Stage 3, 1:17-2:10 and 3:2. */
function three(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [1, 1, 1, 1, 1, 1, 3]), [sx, sz] = V.SUNK; let work: ReturnType<typeof rub>; const pray: ReturnType<typeof hold>[] = [], jonah = () => names(kit, [['jonah', S.jonah]]);
    const deep = (y = 3.2) => { land(kit, V.DEEP); sc.setWays([]); sc.setStatics(V.deep()); drop(kit, 'fish'); [[-7, 5, 4, 'gold'], [6, 7, 5, 'silver'], [7.4, 2, 3, 'silver'], [-6, -5, 6, 'gold']].forEach(([u, v, h, k], i) => sc.thing(`f${i}`, `small${k}`, () => V.smallFish(k as string), P(V.at(u as number, v as number), h as number))); sc.person('jonah', { ...V.JONAH, pose: 'raise' }, [sx, sz], 0, y); };
    const inside = () => { land(kit, V.DEEP); sc.setWays([]); sc.setStatics(V.belly()); drop(kit, 'fish', 'f0', 'f1', 'f2', 'f3'); sc.person('jonah', { ...V.JONAH, pose: 'sit' }, V.KNEEL, 0, .5); };
    const beach = () => { land(kit); sc.setWays([]); sc.setSea(V.CALM); sc.setStatics([]); sc.setCountry(V.shore()); drop(kit, 'f0', 'f1', 'f2', 'f3'); };
    const go = lead(T, 'jonah', S.jonah, new Road(V.SHORE_ROAD), { y: V.SHORE_Y });
    const prayer = (i: 0 | 1 | 2, v: number): Part => ({ ref: ref(2, v), view: V.BELLY_VIEW, of: 1, task: S.doPray[i]!, begin() { inside(); pray[i] = hold({ id: `pray${i}`, name: S.jonah, at: () => P(V.KNEEL, 1.8), r: 3.2, ms: 5600, begin() { sc.act('jonah', { pose: 'raise' }); }, end() { sc.act('jonah', { pose: 'sit' }); }, done() { T.did(0, async () => { kit.sound('chime', .8 + i * .1); await kit.wait(600); }); } }); }, own: () => pray[i]!(), tags: () => [{ id: 'n.day', at: [V.KNEEL[0], 7, V.KNEEL[1]], text: words(S.days[i]!), strong: true }] });
    const FROM: P3 = [sx + 26, .4, sz + 1.4], MOUTH: P3 = [sx + 8.6, 1.4, sz + .4], big = (open: number, at: P3) => sc.thing('fish', `fish${open}`, () => V.fish(open), at);
    return T.run([
        { ref: ref(2, 5), view: V.DEEP_VIEW, of: 1, task: S.doWeeds, tags: jonah, own: () => work(), begin() { deep(); sc.act('jonah', { wear: ['weed'] }); work = rub({ id: 'weeds', name: S.weeds, at: [sx, 6.2, sz], r: 2.7, need: 13, step(f) { if (f > .5) sc.act('jonah', { wear: ['halfweed'] }); kit.sound('cloth', .8); }, done() { T.did(0, async () => { sc.act('jonah', { wear: [] }); await kit.wait(700); }); } }); } },
        seen(T, ref(1, 17), V.DEEP_VIEW, S.comes, () => { deep(); drop(kit, 'f1', 'f2'); big(0, FROM); }, async () => { await kit.wait(700); if (!kit.alive()) return; await sc.tween(3000, u => sc.move('fish', [FROM[0] + (MOUTH[0] + 3 - FROM[0]) * u, FROM[1] + u, FROM[2] + (MOUTH[2] - FROM[2]) * u])); if (!kit.alive()) return; big(1, sc.at('fish')!); await kit.wait(900); if (!kit.alive()) return; const a = sc.at('fish')!; await sc.tween(700, u => sc.move('fish', [a[0] + (MOUTH[0] - 2 - a[0]) * u, a[1], a[2]])); if (!kit.alive()) return; sc.drop('jonah'); big(0, sc.at('fish')!); kit.sound('water', .5); const b = sc.at('fish')!; await kit.wait(700); if (!kit.alive()) return; await sc.tween(1900, u => sc.move('fish', [b[0] - 26 * u, b[1] - u, b[2]])); }, () => [...names(kit, [['jonah', S.jonah]]), ...(sc.has('fish') && sc.at('fish')![0] < sx + 14 ? names(kit, [['fish', S.fish, 9.4]]) : [])]),
        prayer(0, 2), prayer(1, 6), prayer(2, 9),
        seen(T, ref(2, 10), V.SHORE_VIEW, S.toLand, () => { beach(); drop(kit, 'jonah'); big(0, P(V.FISH_SEA, -2.6)); }, async () => { const a = P(V.FISH_SEA, -2.6), b = P(V.FISH_LAND, -2); await sc.tween(2200, u => sc.move('fish', [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u])); if (!kit.alive()) return; big(1, b); await kit.wait(600); if (!kit.alive()) return; sc.person('jonah', { ...V.JONAH, pose: 'sit' }, [b[0] - 7, b[2]], 0, .6); kit.sound('water'); await sc.fly('jonah', P(V.LANDED, V.SHORE_Y), 700, 1.6); if (!kit.alive()) return; big(0, b); await kit.wait(1200); if (!kit.alive()) return; await sc.tween(1600, u => sc.move('fish', [b[0] + 12 * u, b[1] - 6 * u, b[2] + 4 * u])); }, jonah),
        { ref: ref(3, 2), view: V.SHORE_VIEW, of: 3, task: S.doRise, begin() { beach(); drop(kit, 'fish'); sc.person('jonah', V.JONAH, go.start(), 2, V.SHORE_Y); }, own: go.own, tags: jonah },
    ], saved);
}

/** Stage 4, chapter 3. */
const PAIRS = [[0, 2], [4, 5], [3, 6], [7, 1], [8, 6], [5, 4]] as const;
const city = (kit: Kit) => { land(kit); kit.scene.setWays(V.NINEVEH_WAY); kit.scene.setStatics(V.nineveh()); };
const pair = (kit: Kit, g: number, at: [number, number], o: Partial<Folk> = {}) => PAIRS[g]!.forEach((c, k) => kit.scene.person(`g${g}.${k}`, { ...V.CITY[c]!, ...o }, [at[0] + (k ? 1.1 : -.6), at[1] + (k ? 1.5 : -.6)], at[0] < 0 ? 3 : 1));
function four(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [2, 3, 2, 3, 3, 6, 1]), into = lead(T, 'jonah', S.jonah, new Road(V.ENTER)), on = lead(T, 'jonah', S.jonah, new Road(V.DEEPER)), HEAR: Partial<Folk> = { pose: 'raise', robe: V.SACK, cloth: V.SACK, tool: undefined };
    const groups = (first: 0 | 3, heard: (i: number) => boolean) => (first ? V.GROUP2 : V.GROUP1).forEach((p, i) => pair(kit, first + i, p, heard(i) ? HEAR : {})), none = () => PAIRS.forEach((_, g) => drop(kit, `g${g}.0`, `g${g}.1`));
    const jonah = () => names(kit, [['jonah', S.jonah]]);
    const call = (first: 0 | 3, view: Subject): Part => ({ ref: ref(3, 4), view, of: 3, task: S.doCall, tags: jonah, begin() { city(kit); groups(first, i => T.has(i)); sc.person('jonah', V.JONAH, first ? V.DEEPER.at(-1)! : V.ENTER.at(-1)!, 0); },
        pieces: () => T.left(3).map(i => ({ id: `g${first + i}.0`, at: P((first ? V.GROUP2 : V.GROUP1)[i]!, 2), r: 2.5, name: S.people, tap: true })), tap(id) { const i = Number(id[1]) - first, p = (first ? V.GROUP2 : V.GROUP1)[i]!; T.did(i, async () => {
            await sc.walk('jonah', [[p[0] < 0 ? -.8 : 1.4, p[1] + 1.4]], 8); if (!kit.alive()) return; sc.act('jonah', { pose: 'raise' }, p[0] < 0 ? 1 : 3); kit.sound('chime', .6 + i * .06); await kit.wait(900); if (!kit.alive()) return; pair(kit, first + i, p, HEAR); kit.say(S.heard, 'ok'); await kit.wait(600); if (kit.alive()) sc.act('jonah', { pose: 'stand' }); }); } });
    const court = (n: number, covered: (i: number) => boolean, sc_ = kit.scene) => { city(kit); none(); drop(kit, 'jonah'); const [tx, tz] = V.THRONE;
        sc_.person('king', n === 0 ? V.KING : n === 1 ? { ...V.KING, wear: ['crown'] } : { ...V.KING, robe: V.SACK, wear: [], cloth: V.SACK, pose: n > 2 ? 'sit' : undefined }, n > 2 ? V.ASH : [tx, tz], 0, n > 2 ? .3 : .56);
        if (n > 0) sc_.thing('robe', 'robe', V.robeBoxes, P(V.ROBE_AT, .56)); else sc_.drop('robe'); if (n < 2) sc_.thing('cloth', 'sack', V.sackBoxes_, P(V.CLOTH_AT)); else sc_.drop('cloth'); sc_.thing('ash', 'ash', V.ashBoxes, P(V.ASH));
        V.COVER.forEach((c, i) => c.folk ? sc_.person(c.id, covered(i) ? { ...c.folk, ...HEAR } : c.folk, c.at, 2) : sc_.beast(c.id, covered(i) ? { ...c.beast!, cloth: V.SACK } : c.beast!, c.at, i === 4 ? 0 : 1)); };
    const king = () => names(kit, [['king', S.king, T.at > 4 || T.n > 2 ? 3.6 : 5.6]]);
    return T.run([
        { ref: ref(3, 3), view: V.GATE_VIEW, of: 2, task: S.doEnter, begin() { city(kit); groups(0, () => false); groups(3, () => false); sc.person('jonah', V.JONAH, into.start(), 2); }, own: into.own, tags: jonah },
        call(0, V.GATE_VIEW),
        { ref: ref(3, 3), view: V.SQUARE_VIEW, of: 2, task: S.doDeeper, begin() { city(kit); groups(0, () => true); groups(3, () => false); const p = T.n ? undefined : sc.at('jonah'), to = on.start(); sc.person('jonah', V.JONAH, p ? [p[0], p[2]] : to, 2); if (p) void sc.walk('jonah', [[1.4, 16], to], 10); }, own: on.own, tags: jonah },
        call(3, V.SQUARE_VIEW),
        { ref: ref(3, 6), view: V.COURT_VIEW, of: 3, task: () => [S.doRobe, S.doSack, S.doAsh][T.n] ?? S.doAsh, begin() { court(T.n, () => false); }, tags: king,
            pieces: () => T.n === 1 ? [{ id: 'cloth', at: P(V.CLOTH_AT, .6), r: 1.8, name: S.sack }] : [{ id: 'king', at: P(V.THRONE, 2.6), r: 2.4, name: T.n ? S.king : S.robe }], targets: () => [T.n === 0 ? { id: 'aside', at: P(V.ROBE_AT, .7), r: 2, name: S.aside } : T.n === 1 ? { id: 'king', at: P(V.THRONE, 2.6), r: 2.4, name: S.king } : { id: 'ash', at: P(V.ASH, .4), r: 2.6, name: S.ashes }],
            lift(id) { if (id === 'king' && T.n === 0) sc.act('king', { pose: 'raise' }); }, back(id) { if (id === 'king') { sc.move('king', P(V.THRONE, .56), 0); sc.act('king', { pose: 'stand' }); } },
            drop(id) { const n = T.n; T.did(n, async () => { kit.sound('cloth');
                if (n === 0) { sc.move('king', P(V.THRONE, .56), 0); sc.act('king', { wear: ['crown'], pose: 'stand' }); sc.thing('robe', 'robe', V.robeBoxes, P(V.ROBE_AT, .56)); }
                else if (n === 1) { await sc.fly(id, P(V.THRONE, 2.6), 380, 1); if (!kit.alive()) return; sc.drop('cloth'); sc.act('king', { robe: V.SACK, wear: [], cloth: V.SACK }); } else { await sc.fly('king', P(V.ASH, .3), 500, 1); if (kit.alive()) sc.act('king', { pose: 'sit' }); }
                await kit.wait(500); }); } },
        { ref: ref(3, 8), view: V.COURT_VIEW, of: 6, task: S.doCover, begin() { court(3, i => T.has(i)); }, tags: king, pieces: () => T.left(6).map(i => ({ id: `k${i}`, at: P(V.COVER[i]!.at, V.COVER[i]!.folk ? 2 : 1.4), r: 1.9, name: V.COVER[i]!.folk ? S.people : S.beast, tap: true })),
            tap(id) { const i = Number(id[1]), c = V.COVER[i]!; T.did(i, async () => { kit.sound(c.id === 'k5' ? 'sheep' : 'cloth'); if (c.folk) sc.act(id, HEAR); else sc.act(id, { cloth: V.SACK }); await kit.wait(200); }, true); } },
        seen(T, ref(3, 10), V.COURT_VIEW, S.doRelent, () => court(3, () => true), async () => { kit.say(S.turned, 'ok'); kit.sound('chime'); await kit.wait(4600); }, king),
    ], saved);
}

/** Stage 5, 4:5-11. */
function five(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [4, 1, 1, 1, 1, 3, 1, 6]), into = lead(T, 'jonah', S.jonah, new Road([V.HERE, V.SIT])), seek = lead(T, 'jonah', S.jonah, new Road(V.LOOK_ROAD), { speed: 5, async came(n) { kit.say(S.noShade); sc.act('jonah', { pose: n === 3 ? 'sit' : 'bend' }); await kit.wait(n === 3 ? 1400 : 900); if (kit.alive() && n < 3) sc.act('jonah', { pose: 'stand' }); } });
    let rest: ReturnType<typeof hold>, hear: ReturnType<typeof hold>; const jonah = () => names(kit, [['jonah', S.jonah, T.at < 1 || T.at === 5 || T.at === 1 && !T.n ? 4.7 : 3.8]]), sit = (o: Partial<Folk> = {}) => sc.person('jonah', { ...V.JONAH, pose: 'sit', ...o }, V.SIT, 0);
    const hill = (g: typeof V.SAND, n: number, plant?: number, dry = false) => { land(kit, g); sc.setWays([[V.at(-3, -40), V.at(-3, -18), V.at(4, -6), V.at(9, 6), V.at(12, 40)]], V.TIGRIS, true); sc.setStatics([...V.east(), ...V.shelterBoxes(n, dry)]); if (plant === undefined) sc.drop('plant'); else sc.thing('plant', `plant${plant}${dry ? 'd' : ''}`, () => V.plantBoxes(plant, dry), P(V.PLANT)); };
    const PART = [V.polesBoxes, V.polesBoxes, V.branchBoxes, V.matBoxes], nameOf = (i: number) => i < 2 ? S.poles : i === 2 ? S.branches : S.mat, kids = (o: Partial<Folk>, heard: (i: number) => boolean) => LOOKED.forEach((l, i) => l.folk ? sc.person(l.id, { ...l.folk, ...(heard(i) ? { pose: 'raise', glad: true } : o) }, l.at, 0) : sc.beast(l.id, { ...l.beast! }, l.at, i % 4));
    return T.run([
        { ref: ref(4, 5), view: V.EAST_VIEW, of: 4, task: S.doBuild, begin() { hill(V.SAND, T.n); sc.person('jonah', V.JONAH, V.HERE, 1); PART.forEach((m, i) => !T.has(i) ? sc.thing(`p${i}`, `p${Math.max(1, i)}`, m, P(V.POLES[i]!)) : sc.drop(`p${i}`)); }, tags: jonah,
            pieces: () => PART.flatMap((_, i) => T.has(i) ? [] : [{ id: `p${i}`, at: P(V.POLES[i]!, .5), r: 1.7, name: nameOf(i) }]), refuse: id => id < 'p2' || Number(id[1]) === T.n ? undefined : T.n < 2 ? S.first[0] : S.first[1], targets: () => [{ id: 'hut', at: P(V.SIT, .3), r: 3, name: S.hut }],
            drop(id) { T.did(Number(id[1]), async () => { await sc.fly(id, P(V.SIT, 1), 380, 2); if (!kit.alive()) return; sc.drop(id); hill(V.SAND, T.n); kit.sound(id < 'p2' ? 'knock' : 'cloth'); await kit.wait(260); }); } },
        { ref: ref(4, 5), view: V.EAST_VIEW, of: 1, task: S.doSit, begin() { hill(V.SAND, 4); sc.person('jonah', V.JONAH, V.HERE, 1); }, own: into.own, tags: jonah },
        seen(T, ref(4, 6), V.EAST_VIEW, S.doGrow, () => { hill(V.DUSK, 4, 0); sit(); }, async () => { for (let n = 0; n <= 5; n++) { if (!kit.alive()) return; sc.thing('plant', `plant${n}`, () => V.plantBoxes(n), P(V.PLANT)); kit.sound('cloth', 1 + n * .06); await kit.wait(620); } if (kit.alive()) { sit({ pose: 'raise', glad: true }); await kit.wait(1300); } }, jonah),
        { ref: ref(4, 6), view: V.EAST_VIEW, of: 1, task: S.doRest, begin() { hill(V.DUSK, 4, 5); sit({ glad: true }); rest = hold({ id: 'rest', name: S.jonah, at: () => P(V.SIT, 1.6), r: 3, ms: 4200, done() { T.did(0, () => kit.wait(500)); } }); }, own: () => rest(), tags: jonah },
        seen(T, ref(4, 7), V.EAST_VIEW, S.doWorm, () => { hill(V.SAND, 4, 5); sit(); sc.thing('worm', 'worm0', () => sized(V.wormBoxes(0), 1.3), P(V.at(-9, 5), .1)); }, async () => { const a = V.at(-9, 5), b = [V.PLANT[0] + .6, V.PLANT[1] + 1] as const; await sc.tween(2600, u => { const s = Math.floor(u * 14) % 2; sc.thing('worm', `worm${s}`, () => sized(V.wormBoxes(s), 1.3), [a[0] + (b[0] - a[0]) * u, .1, a[1] + (b[1] - a[1]) * u]); }); for (let i = 0; i < 4; i++) { if (!kit.alive()) return; kit.sound('saw', 1.6); await kit.wait(420); } if (!kit.alive()) return; hill(V.HOT, 4, 5, true); kit.sound('cloth', .7); await kit.wait(1700); }, jonah),
        { ref: ref(4, 8), view: V.EAST_VIEW, of: 3, task: S.doShade, begin() { hill(V.HOT, 3, 5, true); drop(kit, 'worm'); sc.person('jonah', V.JONAH, seek.start(), 0); }, own: seek.own, tags: jonah },
        { ref: ref(4, 10), view: V.EAST_VIEW, of: 1, task: S.doHear, begin() { hill(V.SAND, 3, 5, true); drop(kit, 'worm'); const p = V.LOOK_ROAD.at(-1)!; sc.person('jonah', { ...V.JONAH, pose: 'sit' }, p, 0); hear = hold({ id: 'hear', name: S.jonah, at: () => P(p, 1.6), r: 3, ms: 5600, done() { T.did(0, () => kit.wait(600)); } }); }, own: () => hear(), tags: jonah },
        { ref: ref(4, 11), view: V.SQUARE_VIEW, of: 6, task: S.doLook, begin() { city(kit); drop(kit, 'plant', 'jonah', 'worm'); kids({}, i => T.has(i)); }, pieces: () => T.left(6).map(i => ({ id: LOOKED[i]!.id, at: P(LOOKED[i]!.at, LOOKED[i]!.folk ? 1.8 : 1.4), r: 2, name: LOOKED[i]!.folk ? S.people : S.beast, tap: true })),
            tap(id) { const i = Number(id[1]), l = LOOKED[i]!; T.did(i, async () => { kit.sound(l.beast?.kind === 'sheep' ? 'sheep' : 'take', 1 + i * .05); if (l.folk) sc.act(id, { pose: 'raise', glad: true }); else await sc.fly(id, P(l.at), 420, 1); await kit.wait(700); }, true); } },
    ], saved);
}
const LOOKED: { id: string; at: [number, number]; folk?: Folk; beast?: { kind: string; bare?: boolean } }[] = [{ id: 'y0', at: [-4.6, 6], folk: V.CITY[1]! }, { id: 'y1', at: [-2.6, 7.4], folk: V.CITY[6]! }, { id: 'y2', at: [1.4, 7.8], beast: { kind: 'ox', bare: true } }, { id: 'y3', at: [5.4, .6], beast: { kind: 'sheep' } }, { id: 'y4', at: [-4.6, -3], folk: V.CITY[7]! }, { id: 'y5', at: [2.4, -2.6], folk: V.CITY[2]! }];
const stage = (id: string, title: Words, r: Ref, lead_: Words, says: Words, likely: Words, ours: Words, make: StageDef['make']): StageDef => ({ id, title, ref: r, lead: lead_, says, likely, ours, make });
export const jonah: GameSpec = {
    id: 'jonah', title: S.title, book: 'Jonah', chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST,
    stages: [stage('o1', S.t1, ref(1, 3), S.lead1, S.says1, S.likely1, S.ours1, one), stage('o2', S.t2, ref(1, 7), S.lead2, S.says2, S.likely2, S.ours2, two), stage('o3', S.t3, ref(1, 17), S.lead3, S.says3, S.likely3, S.ours3, three), stage('o4', S.t4, ref(3, 3), S.lead4, S.says4, S.likely4, S.ours4, four), stage('o5', S.t5, ref(4, 5), S.lead5, S.says5, S.likely5, S.ours5, five)],
    title_(kit): Subject { afloat(kit, -.6, true); crew(kit, -.6, 'raise'); kit.scene.person('captain', V.CAPTAIN, V.MASTER, 0, V.DECK - .6); V.CARGO.slice(0, 4).forEach((c, i) => kit.scene.thing(`c${i}`, c.kind, () => V.cargoBoxes(c.kind), P(c.at, V.DECK - .6))); return V.SHIP_VIEW; },
    finish: { title: S.end, line: S.endLine, ref: ref(4, 11), draw(kit): Subject {
        const sc = kit.scene; land(kit, V.SAND); sc.setWays([[V.at(-3, -40), V.at(-3, -18), V.at(4, -6), V.at(9, 6), V.at(12, 40)]], V.TIGRIS, true); sc.setStatics([...V.east(), ...V.shelterBoxes(3, true)]); sc.thing('plant', 'plant5d', () => V.plantBoxes(5, true), P(V.PLANT)); sc.person('jonah', { ...V.JONAH, pose: 'sit' }, V.at(3.6, 5), 1); return V.LAST_VIEW;
    } },
};
