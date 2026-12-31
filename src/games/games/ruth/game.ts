import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Hint, Kit, Piece, Run, StageDef, Tag, Target } from '../../field/kit.ts';
import { sheafBoxes } from '../../field/people.ts';
import type { P3, Subject } from '../../field/scene.ts';
import { S } from './strings.ts';
import * as R from './rules.ts';
import * as V from './world.ts';
import { t } from '../../../locale.ts';
const words = (w: Words) => t(w.en, w.zh, w.ru);
const ground = (kit: Kit, ways: number[][][], evening = false, town = true, near = 0) => { kit.scene.setGround(evening ? V.EVENING : V.DAY, V.LOOK); kit.scene.setWays(ways); kit.scene.setCountry(V.country(near, town)); };
const PATH = [[V.at(-60, 34), V.at(-24, 26), V.at(2, 27), V.at(24, 22), V.at(40, -10), V.at(30, -38), V.at(14, -44)]];
const names = (kit: Kit, who: [string, Words, number?][]): Tag[] => who.flatMap(([id, w, h]) => { const p = kit.scene.at(id); return p ? [{ id: `n.${id}`, at: [p[0], h ?? 4.9, p[2]] as P3, text: words(w) }] : []; });
/** What Ruth does one thing after another, however fast the finger is. */
const inTurn = (kit: Kit) => { let last = Promise.resolve(); return (f: () => Promise<unknown>) => { last = last.then(async () => { if (kit.alive()) await f(); }); return last; }; };

/** Stage 1, 2:3. */
function one(kit: Kit, saved?: unknown): Run {
    const s = R.readGlean(saved), sc = kit.scene, turn = inTurn(kit), id = (i: number) => `e${s.round}.${i}`; let going = false;
    const lay = () => { for (const i of s.left) sc.thing(id(i), 'ears', () => V.earBoxes(1.15), V.earAt(s.round, i)); };
    const bound = () => { for (let n = 0; n <= s.round; n++) sc.thing(`b${n}`, 'bound', () => sheafBoxes('scarlet', 1.15), V.boundAt(n)); };
    return {
        begin() {
            ground(kit, PATH); sc.setStatics(V.harvest(s.round)); bound(); lay();
            for (let i = 0; i < 3; i++) sc.person(`r${i}`, { ...V.REAPERS[i]!, pose: 'bend', tool: 'sickle' }, V.reaperAt(s.round, i), 1);
            sc.person('ruth', { ...V.RUTH, load: R.picked(s) ? 'ears' : undefined }, [V.FRONT[s.round]! + .6, 15.6], 0);
        },
        subject: () => V.HARVEST,
        pieces: () => {
            const out: Piece[] = going ? [] : s.left.map(i => { const p = V.earAt(s.round, i); return { id: id(i), at: [p[0], .3, p[2]], r: 1.5, name: S.ear, tap: true }; });
            for (let n = 0; n <= s.round; n++) { const p = V.boundAt(n); out.push({ id: `b${n}`, at: [p[0], 1.6, p[2]], r: 1.2, name: S.sheaf, tap: true }); }
            out.push({ id: 'crop', at: [V.FRONT[s.round]! / 2 - 2, 1.8, V.DEPTH / 2], r: 2.6, name: S.crop, tap: true }); return out;
        },
        targets: () => [], tags: () => names(kit, [['ruth', S.ruth]]),
        refuse: p => p[0] === 'b' ? S.noSheaf : p === 'crop' ? S.noCrop : undefined,
        drop() { /* nothing is carried here */ },
        tap(piece) {
            if (going || piece[0] !== 'e') return; const i = Number(piece.split('.')[1]), [x, , z] = V.earAt(s.round, i), got = R.pick(s, i); if (got === 'no') return;
            if (got !== 'ok') going = true; kit.changed();
            void turn(async () => {
                await sc.walk('ruth', [[x + 1.2, z + .2]], 10); if (!kit.alive()) return; sc.act('ruth', { pose: 'bend', load: undefined }, 1); await kit.wait(260); if (!kit.alive()) return;
                sc.drop(piece); kit.sound('cloth'); sc.act('ruth', { pose: 'stand', load: 'ears' }, 0);
                if (got === 'ok') return;
                await kit.wait(got === 'done' ? 500 : 250); if (!kit.alive()) return; if (got === 'done') { kit.done(); return; }
                kit.say(S.on1, 'ok'); for (let k = 0; k < 3; k++) sc.act(`r${k}`, { pose: 'strike' });
                sc.setStatics(V.harvest(s.round), false); await Promise.all([0, 1, 2].map(k => sc.walk(`r${k}`, [V.reaperAt(s.round, k)], 5))); if (!kit.alive()) return;
                for (let k = 0; k < 3; k++) sc.act(`r${k}`, { pose: 'bend' }, 1); bound(); lay(); going = false; kit.changed();
            });
        },
        task: () => S.do1, count: () => ({ n: going && s.left.length === 4 ? s.round * 4 : R.picked(s), of: R.ROUNDS * R.EARS }),
        hint: (): Hint | undefined => going || !s.left.length ? undefined : { piece: id(s.left[0]!) },
        state: () => s,
    };
}

/** Stage 2, 2:14. */
function two(kit: Kit, saved?: unknown): Run {
    const n = R.readCounts(saved, [R.MEAL.length]), sc = kit.scene, M = V.MEAL_AT; let busy = false;
    const step = () => R.MEAL[n[0]!], loaves = () => 3 - R.MEAL.slice(0, n[0]).filter(k => k === 'dip').length, P = (p: readonly [number, number], y = .2): P3 => [p[0], y, p[1]];
    const seat = () => sc.person('ruth', n[0]! > 0 ? { ...V.RUTH, pose: 'sit' } : V.RUTH, n[0]! > 0 ? M.seat : M.stand, n[0]! > 0 ? 0 : 1);
    const table = () => {
        for (let i = 0; i < 3; i++) if (i < loaves()) sc.thing(`l${i}`, 'loaf', () => V.breadBoxes(), P(M.bread[i]!)); else sc.drop(`l${i}`);
        if (step() === 'eat') sc.thing('wet', 'wet', () => V.breadBoxes(true), P(M.bowl, 1)); else sc.drop('wet');
        if (step() === 'hand') sc.thing('dish', 'dish', () => V.dishBoxes(1), P(M.dish)); else if (step() !== 'keep') sc.thing('dish', 'dish', () => V.dishBoxes(1), P(M.dish));
        if (step() === 'keep') sc.thing('dish', 'rest', () => V.dishBoxes(.5), P([M.seat[0] + 1.2, M.seat[1] + 1.9]));
        sc.thing('bowl', 'bowl', V.bowlBoxes, P(M.bowl)); sc.thing('cloth', 'cloth0', () => V.clothBoxes(false), P(M.cloth, .05));
    };
    const piece = (): Piece | undefined => { switch (step()) {
        case 'sit': { const p = sc.at('ruth') ?? P(M.stand); return { id: 'ruth', at: [p[0], 2, p[2]], r: 2, name: S.ruth }; }
        case 'dip': { const i = loaves() - 1; return { id: `l${i}`, at: P(M.bread[i]!, .4), r: 1.4, name: S.bread }; }
        case 'eat': return { id: 'wet', at: P(M.bowl, 1.3), r: 1.5, name: S.dipped };
        case 'hand': return { id: 'dish', at: P(M.dish, .6), r: 1.5, name: S.more };
        case 'keep': return { id: 'dish', at: [M.seat[0] + 1.2, .6, M.seat[1] + 1.9], r: 1.5, name: S.rest };
        default: return undefined;
    } };
    const target = (): Target => { switch (step()) {
        case 'sit': return { id: 'seat', at: P(M.seat, .3), r: 2.2, name: S.seat }; case 'dip': return { id: 'bowl', at: P(M.bowl, .6), r: 1.9, name: S.bowl };
        case 'keep': return { id: 'cloth', at: P(M.cloth, .2), r: 1.7, name: S.cloth }; default: return { id: 'ruth', at: P(M.seat, 1.6), r: 2.3, name: S.ruth };
    } };
    return {
        begin() { ground(kit, PATH); sc.setStatics(V.shade()); for (const p of V.MEAL_FOLK) sc.person(p.id, { ...p.who, pose: 'sit' }, p.at, p.q); seat(); table(); },
        subject: () => V.MEAL_VIEW,
        // every loaf may be taken for the dipping; the rest waits for its turn
        pieces: () => { if (busy) return []; if (step() !== 'dip') { const p = piece(); return p ? [p] : []; } return Array.from({ length: loaves() }, (_, i) => ({ id: `l${i}`, at: P(M.bread[i]!, .4), r: 1.4, name: S.bread })); },
        targets: () => [target()], mark: () => !busy && step() === 'sit' ? { piece: 'ruth', target: 'seat' } : undefined, tags: () => names(kit, [['ruth', S.ruth, n[0] ? 3.9 : 4.9], ['boaz', S.boaz, 3.9]]),
        drop(id) {
            const was = step(); if (!was) return; busy = true; n[0]!++; const g = was === 'sit' ? P(M.seat, 0) : was === 'dip' ? P(M.bowl, 1) : was === 'keep' ? P(M.cloth, .3) : [M.seat[0] + .8, 1.4, M.seat[1] + .8] as P3; kit.sound('cloth');
            kit.changed();
            void sc.fly(id, g, 300, was === 'sit' ? 0 : 1).then(async () => {
                if (!kit.alive()) return;
                if (was === 'sit') { seat(); kit.sound('knock', 1.1); }
                if (was === 'dip') { kit.sound('water', 1.2); sc.drop(id); }
                if (was === 'eat' || was === 'hand') { sc.drop(id); sc.act('ruth', { pose: 'eat', load: undefined, glad: true }); sc.act('ruth', { pose: 'sit' }); sc.puff([M.seat[0] + .8, 2, M.seat[1] + .8]); }
                if (was === 'keep') { sc.drop(id); sc.thing('cloth', 'cloth1', () => V.clothBoxes(true), P(M.cloth, .05)); kit.say(S.kept, 'ok'); await kit.wait(900); if (kit.alive()) kit.done(); return; }
                table(); busy = false; kit.changed();
            });
        },
        task: () => ({ sit: S.sit, dip: S.dip, eat: S.eat, hand: S.hand, keep: S.keep })[step() ?? 'keep'], count: () => ({ n: n[0]!, of: R.MEAL.length }),
        hint: () => { const p = busy ? undefined : piece(); return p && { piece: p.id, target: target().id }; },
        state: () => ({ n }),
    };
}

/** Stage 3, 2:15-16. */
function three(kit: Kit, saved?: unknown): Run {
    const n = R.readCounts(saved, Array(R.BUNDLES).fill(R.SOME)), sc = kit.scene, turn = inTurn(kit), total = () => n.reduce((a, b) => a + b, 0); const all = R.BUNDLES * R.SOME;
    const id = (b: number, k: number) => `s${b}.${k}`, taken = (b: number, k: number) => k < n[b]!;
    // laid in the order the player lays them: along the ground from left to right
    let laid = total(); const spot = (i: number) => V.laidAt(i % 4, Math.floor(i / 4));
    return {
        begin() {
            ground(kit, PATH); sc.setStatics(V.bundles());
            for (let b = 0; b < R.BUNDLES; b++) { sc.thing(`b${b}`, 'bundle', () => sheafBoxes('scarlet', 1.35), V.bundleAt(b)); sc.person(`m${b}`, b === 2 ? V.MAID : V.REAPERS[b % 3]!, V.menAt(b), 0); for (let k = 0; k < 3; k++) if (!taken(b, k)) stalk(b, k); }
            sc.person('ruth', { ...V.RUTH, load: laid ? 'ears' : undefined }, V.at(-7.6, 20.6), 3); sc.person('boaz', V.BOAZ, V.at(8.6, 22.4), 0);
        },
        subject: () => V.BUNDLE_VIEW,
        pieces: () => { if (total() >= all) return []; const out: Piece[] = []; for (let b = 0; b < R.BUNDLES; b++) { const k = n[b]!, p = V.stalkAt(b, k % 2); out.push({ id: id(b, k), at: [p[0], 2.4, p[2]], r: 1.5, name: S.stalks }); } return out; },
        targets: () => [{ id: 'ground', at: spot(laid), r: 2.6, name: S.onGround }], tags: () => names(kit, [['ruth', S.ruth], ['boaz', S.boaz]]),
        refuse: p => n[Number(p[1])]! >= R.SOME ? S.some3 : undefined,
        drop(piece) {
            const b = Number(piece[1]); if (!R.pull(n, b)) return; const i = laid++, to = spot(i), end = total() >= all; kit.sound('cloth'); kit.changed();
            void sc.fly(piece, to, 260, .8).then(() => { if (!kit.alive()) return; sc.drop(piece); sc.thing(`g${i}`, 'ears', () => V.earBoxes(1.15), to);
                void turn(async () => {
                    await kit.wait(300); await sc.walk('ruth', [[to[0] + .9, to[2] + .9]], 9); if (!kit.alive()) return; sc.act('ruth', { pose: 'bend', load: undefined }, 1); await kit.wait(260); if (!kit.alive()) return;
                    sc.drop(`g${i}`); kit.sound('cloth'); sc.act('ruth', { pose: 'stand', load: 'ears', glad: true }, 0); if (i === 0) kit.say(S.ok3, 'ok');
                    if (end) { await kit.wait(700); if (kit.alive()) kit.done(); }
                }); });
        },
        task: () => S.do3, count: () => ({ n: total(), of: all }),
        hint: () => { const b = n.findIndex(v => v < R.SOME); return b < 0 ? undefined : { piece: id(b, n[b]!), target: 'ground' }; },
        state: () => ({ n }),
    };
    function stalk(b: number, k: number) { sc.thing(id(b, k), 'stalk', () => V.earBoxes(.95), V.stalkAt(b, k % 2)); if (k === 2) sc.drop(id(b, 2)); }
}

/** Stage 4, 2:17. */
function four(kit: Kit, saved?: unknown): Run {
    const n = R.readCounts(saved, [R.BEATS, R.SCOOPS]), sc = kit.scene; if (n[1]! > 0) n[0] = R.BEATS; let busy = false; const beating = () => n[0]! < R.BEATS, F = V.FLOOR, scoop = () => `c${n[1]}`;
    const draw = () => {
        const k = 1 - n[0]! / R.BEATS; if (k > 0) sc.thing('heap', `heap${n[0]}`, () => V.heapBoxes(k), [F[0], .2, F[1]]); else sc.drop('heap');
        const g = beating() ? n[0]! / R.BEATS * .8 : (R.SCOOPS - n[1]!) / R.SCOOPS; if (g > 0) sc.thing('grain', `grain${n[0]}.${n[1]}`, () => V.grainBoxes(g), beating() ? [F[0] + 2.4, .2, F[1] + 1.8] : [F[0], .2, F[1]]); else sc.drop('grain');
        sc.thing('measure', `measure${n[1]}`, () => V.measureBoxes(n[1]! / R.SCOOPS), [V.MEASURE[0], .2, V.MEASURE[1]]);
        if (!beating() && n[1]! < R.SCOOPS) sc.thing(scoop(), 'scoop', V.scoopBoxes, [V.POUR[0], .2, V.POUR[1]]);
    };
    return {
        begin() { ground(kit, PATH, true); sc.setStatics(V.floor()); draw(); sc.person('ruth', beating() ? { ...V.RUTH, tool: 'stick', pose: 'raise' } : V.RUTH, V.BEATER, 0); },
        subject: () => V.FLOOR_VIEW,
        pieces: () => busy ? [] : beating() ? [{ id: 'heap', at: [F[0], 1, F[1]], r: 2.4, name: S.heap, tap: true }] : n[1]! < R.SCOOPS ? [{ id: scoop(), at: [V.POUR[0], .6, V.POUR[1]], r: 1.6, name: S.grain }] : [],
        targets: () => [{ id: 'measure', at: [V.MEASURE[0], 2, V.MEASURE[1]], r: 2.8, name: S.measure }], tags: () => names(kit, [['ruth', S.ruth]]).concat({ id: 'm', at: [V.MEASURE[0], 5, V.MEASURE[1]], text: words(S.measure) }),
        tap() {
            if (!beating() || busy) return; busy = true; n[0]!++; sc.act('ruth', { pose: 'strike' }); kit.sound('knock', .9 + n[0]! % 3 * .08); sc.puff([F[0], 1, F[1]]); draw(); kit.changed();
            void kit.wait(230).then(() => { if (!kit.alive()) return; busy = false; sc.act('ruth', beating() ? { pose: 'raise' } : { pose: 'stand', tool: undefined, glad: true }); if (!beating()) draw(); kit.changed(); });
        },
        drop(id) {
            if (beating() || n[1]! >= R.SCOOPS) return; busy = true; n[1]!++; const end = n[1]! >= R.SCOOPS; kit.sound('cloth'); kit.changed();
            void sc.fly(id, [V.MEASURE[0], 3.4, V.MEASURE[1]], 280, 1).then(async () => { if (!kit.alive()) return; sc.drop(id); draw(); sc.puff([V.MEASURE[0], 3, V.MEASURE[1]]); kit.sound('water', .7); busy = false; if (end) { kit.say(S.full4, 'ok'); await kit.wait(1400); if (kit.alive()) kit.done(); } else kit.changed(); });
        },
        task: () => beating() ? S.beat : S.fill, count: () => beating() ? { n: n[0]!, of: R.BEATS } : { n: n[1]!, of: R.SCOOPS },
        hint: (): Hint | undefined => busy ? undefined : beating() ? { piece: 'heap' } : n[1]! < R.SCOOPS ? { piece: scoop(), target: 'measure' } : undefined,
        state: () => ({ n }),
    };
}

/** Stage 5, 2:18. */
function five(kit: Kit, saved?: unknown): Run {
    const n = R.readCounts(saved, [R.HOME]), sc = kit.scene, leg = () => n[0]!, end = V.ROAD[R.LEGS]!; let busy = false;
    const gifts = () => { if (leg() < R.LEGS) return; sc.act('ruth', { load: undefined, pose: 'stand', glad: true }, 3); if (leg() === R.LEGS) sc.thing('bundle', 'bundle5', () => V.clothBoxes(true, 'camel').map(([x, y, z, w, h, d, k]) => [x * 1.4, y * 1.5, z * 1.4, w * 1.4, h * 1.5, d * 1.4, k]), bundleAt()); if (leg() < R.HOME) sc.thing('saved', 'saved', () => V.dishBoxes(.5), savedAt()); };
    const bundleAt = (): P3 => [end[0] - .8, .1, end[1] + 2.4], savedAt = (): P3 => { const [x, z] = V.at(4.6, 12); return [x, .1, z]; };
    return {
        begin() { ground(kit, [V.ROAD_LINE], true, false); sc.setStatics(V.townAtHand()); const [x, z] = V.ROAD[Math.min(leg(), R.LEGS)]!; sc.person('ruth', { ...V.RUTH, load: 'bundle', pose: 'carry' }, [x, z], leg() >= R.LEGS ? 3 : 2); sc.person('naomi', { ...V.NAOMI, glad: leg() > R.LEGS }, V.NAOMI_AT, 0); sc.beast('goat', { kind: 'goat', scale: .85 }, V.at(9, 23.8), 0); gifts(); },
        subject: () => V.ROAD_VIEW,
        pieces: () => { if (busy || leg() >= R.HOME) return []; if (leg() < R.LEGS) { const [x, z] = V.ROAD[leg()]!; return [{ id: 'ruth', at: [x, 2.4, z], r: 2.4, name: S.ruth }]; } const p = leg() === R.LEGS ? bundleAt() : savedAt(); return [{ id: leg() === R.LEGS ? 'bundle' : 'saved', at: [p[0], .8, p[2]], r: 1.8, name: leg() === R.LEGS ? S.bundle : S.saved }]; },
        targets: () => { if (leg() < R.LEGS) { const [x, z] = V.ROAD[leg() + 1]!; return [{ id: 'road', at: [x, .3, z], r: 2.2, name: S.place }]; } return [{ id: 'naomi', at: [V.NAOMI_AT[0], 2.2, V.NAOMI_AT[1]], r: 2.6, name: S.naomi }]; },
        mark: () => !busy && leg() < R.LEGS ? { piece: 'ruth', target: 'road' } : undefined,
        tags: () => names(kit, [['ruth', S.ruth, leg() < R.LEGS ? 6.4 : 4.9], ['naomi', S.naomi]]),
        drop(id) {
            busy = true; n[0]!++; const at = leg(); kit.sound('cloth'); kit.changed();
            if (at <= R.LEGS) { const [x, z] = V.ROAD[at]!; void sc.fly('ruth', [x, 0, z], 300, 0).then(async () => { if (!kit.alive()) return; const [a, b] = V.ROAD[Math.min(at + 1, R.LEGS)]!; sc.act('ruth', {}, at < R.LEGS ? sc.facing(a - x, b - z) : 3); if (at === R.LEGS) { sc.act('naomi', { glad: true }); await kit.wait(300); if (!kit.alive()) return; gifts(); } busy = false; kit.changed(); }); return; }
            void sc.fly(id, [V.NAOMI_AT[0] + .9, 1.6, V.NAOMI_AT[1] + .9], 300, 1).then(async () => { if (!kit.alive()) return; if (at === R.HOME) { sc.drop(id); sc.act('naomi', { load: undefined, pose: 'raise', glad: true }); await kit.wait(1000); if (kit.alive()) kit.done(); return; } sc.move(id, [V.NAOMI_AT[0] + 2, .1, V.NAOMI_AT[1] + .2], 0); busy = false; kit.changed(); });
        },
        task: () => leg() < R.LEGS ? S.walk5 : leg() === R.LEGS ? S.give5 : S.rest5, count: () => ({ n: leg(), of: R.HOME }),
        hint: (): Hint | undefined => busy || leg() >= R.HOME ? undefined : leg() < R.LEGS ? { piece: 'ruth', target: 'road' } : { piece: leg() === R.LEGS ? 'bundle' : 'saved', target: 'naomi' },
        state: () => ({ n }),
    };
}
const stage = (id: string, title: Words, v: number, lead: Words, says: Words, likely: Words, ours: Words, make: StageDef['make']): StageDef => ({ id, title, ref: { b: 8, c: 2, v }, lead, says, likely, ours, make });
export const ruth: GameSpec = {
    id: 'ruth', title: S.title, book: 'Ruth', chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST,
    stages: [stage('r1', S.t1, 3, S.lead1, S.says1, S.likely1, S.ours1, one), stage('r2', S.t2, 14, S.lead2, S.says2, S.likely2, S.ours2, two), stage('r3', S.t3, 16, S.lead3, S.says3, S.likely3, S.ours3, three), stage('r4', S.t4, 17, S.lead4, S.says4, S.likely4, S.ours4, four), stage('r5', S.t5, 18, S.lead5, S.says5, S.likely5, S.ours5, five)],
    title_(kit): Subject {
        const sc = kit.scene; ground(kit, PATH); sc.setStatics(V.harvest(1)); for (let i = 0; i < 3; i++) sc.person(`r${i}`, { ...V.REAPERS[i]!, pose: 'bend', tool: 'sickle' }, V.reaperAt(1, i), 1); for (let n = 0; n < 2; n++) sc.thing(`b${n}`, 'bound', () => sheafBoxes('scarlet', 1.15), V.boundAt(n));
        sc.person('ruth', { ...V.RUTH, load: 'ears' }, V.at(4.4, 14), 0); for (const i of [1, 3]) sc.thing(`e${i}`, 'ears', () => V.earBoxes(1.15), V.earAt(1, i)); sc.person('boaz', V.BOAZ, V.at(9.4, 18), 0); return V.HARVEST;
    },
    finish: { title: S.end, line: S.endLine, ref: { b: 8, c: 2, v: 20 }, draw(kit): Subject {
        const sc = kit.scene; ground(kit, [V.ROAD_LINE], true, false); sc.setStatics(V.townAtHand()); sc.person('ruth', { ...V.RUTH, glad: true }, V.at(1, 7.4), 3); sc.person('naomi', { ...V.NAOMI, glad: true, pose: 'raise' }, V.NAOMI_AT, 0);
        sc.thing('measure', 'measure5', () => V.measureBoxes(1), [V.at(4.4, 12.6)[0], 0, V.at(4.4, 12.6)[1]]); sc.thing('saved', 'saved', () => V.dishBoxes(.5), [V.at(1.4, 13)[0], .1, V.at(1.4, 13)[1]]);
        sc.person('n0', { ...V.MAID, load: 'basket', glad: true }, V.at(-5.6, 14), 3); sc.person('n1', { ...V.MAID, child: true, robe: 'robeOchre', cloth: 'linen', glad: true }, V.at(-3.2, 17), 3); sc.person('n2', { ...V.REAPERS[0]!, tool: 'staff', glad: true }, V.at(-4, 25), 0);
        sc.beast('ass', { kind: 'ass', load: 2 }, V.at(1, 26.6), 0); sc.beast('goat', { kind: 'goat' }, V.at(8, 21), 0); sc.beast('goat2', { kind: 'goat', scale: .7 }, V.at(5, 22.4), 2); return V.ROAD_VIEW;
    } },
};
