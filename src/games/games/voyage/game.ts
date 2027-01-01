import { t } from '../../../locale.ts';
import type { Box, Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Own, Ref, Run, StageDef, Tag } from '../../field/kit.ts';
import type { Folk } from '../../field/people.ts';
import type { P3, Subject } from '../../field/scene.ts';
import { hold, lead, pull, Road, rub, Told, type Part } from '../../field/steps.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
import { D } from './world.ts';

const ref = (v: number, c = 27): Ref => ({ b: 44, c, v });
const up = ([x, y, z]: P3, h: number): P3 => [x, y + h, z];
const deck = (x: number, z: number): P3 => [x, D, z];
const tag = (id: string, at: P3, w: Words, strong = false): Tag => ({ id, at, text: t(w.en, w.zh, w.ru), strong });
const four = [0, 1, 2, 3];
type Sea = keyof typeof V.water;
type Draw = () => void;
type Shape = () => Box[];
const PAUL = 'paul', BOAT: P3 = [7, .1, 10], STOW = deck(7, -3.2), HATCH = deck(-4.2, 0);
const yard: P3 = [2.3, 16.9, 0], fore: P3 = [17.5, 11.8, 0];
const bound = [-6, -1, 4];
const lashings = (n: number) => bound.slice(0, n).flatMap(V.lash);
const lines = (left: number[]) => left.flatMap(i => V.cord([-16 + i * 1.5, 5.5, 3.5 + i * .55], [-21 + i * 2.6, .1, 7 + i], 'tent', .24));
const lashBoat = (left: number[]) => left.flatMap(i => V.cord([5 + i * 4, 4.5, 6.1], [5 + i * 4, 1.2, 9], 'tent', .26));
const shore = (i: number): P3 => [31 + i, .66, 6 - i * 4];

function company(kit: Kit) {
    const sc = kit.scene;
    const person = (id: string, who: Folk, [x, y, z]: P3, q = 0) => sc.person(id, who, [x, z], q, y);
    const paul = (p: P3, pose: Folk['pose'] = 'stand') => person(PAUL, { ...V.PAUL, pose }, p, 3);
    const man = (i: number, p: P3, pose: Folk['pose'] = 'stand') => person('man' + i, { ...V.MEN[i % V.MEN.length]!, pose }, p, i % 2 ? 3 : 0);
    const named = (): Tag[] => [tag(PAUL, up(sc.at(PAUL)!, 4.9), S.paul)];
    const thing = (id: string, make: Shape, p: P3, key = id) => sc.thing(id, key, make, p);
    const sail = (small: boolean, f: number) => {
        const n = Math.round(f * 16), id = small ? 'fore' : 'main';
        thing(id, () => V.sail(n / 16, small), small ? fore : yard, id + n);
    };
    // Rebuild each part from the saved stage. Only the stern breaks away.
    function aboard(sea: Sea, opts: { ropes?: number; boat?: boolean; main?: number; anchors?: number[]; broken?: boolean; extra?: Box[] } = {}) {
        sc.clear(); sc.setGround(V.SAND); sc.setWays([]); sc.setSea(V.water[sea]); sc.sway = sea === 'storm' ? .25 : .06;
        const night = sea === 'night', broken = opts.broken ?? false;
        sc.setDim(night);
        sc.setStatics([...V.ship(broken), ...lashings(opts.ropes ?? (sea === 'crete' ? 0 : 3)), ...lines(opts.anchors ?? []), ...(opts.extra ?? [])]);
        const land = sea === 'crete' ? V.havens() : sea === 'bay' ? V.bay(broken) : [];
        sc.setCountry([...V.sea(sea !== 'crete'), ...land]);
        if (opts.main !== undefined) sail(false, opts.main);
        sail(true, +broken);
        if (opts.boat) thing('boat', V.boat, STOW);
        if (!broken) person('watch', V.MEN[1]!, [-13.8, 7.2, 1.45], 3);
        if (night) {
            const lamps = [-12, -3, 6, 12].map((x, i) => ({ x, y: D + 1.6, z: i === 0 ? 4.1 : -4.6, bare: true }));
            lamps.forEach(({ x, y, z }, i) => thing('light' + i, () => [[-.4, 0, -.4, .8, .4, .8, 'bronze'], [-.22, .4, -.22, .44, .6, .44, 'flame']], [x, y - 1, z], 'lamp'));
            sc.setFlames(lamps);
        }
    }
    function island(fire: boolean) {
        sc.clear(); sc.setGround(V.SAND); sc.setWays([]); sc.setRain(true); sc.setCountry([]); sc.setStatics(V.beach());
        if (fire) sc.setFlames([{ x: 0, y: .6, z: 0 }]);
        paul([-3, 0, 1], 'give');
        [[-6.4, 0, 2], [-4, 0, -5], [0, 0, -6], [4, 0, -4], [6, 0, .5], [2, 0, 5]].forEach((p, i) => man(i, p as P3, i % 2 ? 'sit' : 'stand'));
    }
    return { sc, person, man, paul, named, thing, sail, aboard, island };
}

// The same controls serve an unhurried drag, a succession of taps, or the keyboard.
// Feedback stays in the picture. The instruction line always belongs to the next action.
function hands(T: Told) {
    const { kit } = T, sc = kit.scene;
    function touch(r: Ref, view: Subject, task: Words, begin: Draw, id: string, name: Words, act: () => Promise<void>, tags?: Part['tags']): Part {
        return { ref: r, view, of: 1, task, begin, tags, pieces: () => [{ id, at: up(sc.at(id)!, 1.9), r: 2.5, name, tap: true }], tap: () => T.did(0, act) };
    }
    function gesture(r: Ref, view: Subject, task: Words, begin: Draw, make: (done: Draw) => () => Own | undefined, after?: () => Promise<void>, tags?: Part['tags']): Part {
        let own: () => Own | undefined;
        return { ref: r, view, of: 1, task, tags, begin() { begin(); own = make(() => T.did(0, after ?? (() => kit.wait(950)))); }, own: () => own() };
    }
    function carry(r: Ref, view: Subject, task: Words, begin: Draw, from: P3[], shapes: Shape[], name: Words,
        to: P3, goal: Words, arrive: (i: number, id: string) => Promise<void>, tags?: Part['tags']): Part {
        const id = (i: number) => 'load' + i;
        return { ref: r, view, task, of: from.length, tags, begin() {
            begin();
            for (const i of T.left(from.length)) sc.thing(id(i), r.c + '.' + r.v + '.' + i, shapes[i % shapes.length]!, from[i]!);
        }, pieces: () => T.left(from.length).map(i => ({ id: id(i), at: up(from[i]!, .9), r: 1.8, name })),
        targets: () => [{ id: 'goal', at: to, r: 2.8, name: goal }],
        mark: () => ({ piece: id(T.left(from.length)[0]!), target: 'goal' }),
        drop(piece) { const i = Number(piece.slice(4)); T.did(i, () => arrive(i, piece)); } };
    }
    const over = (to: P3) => async (_i: number, id: string) => {
        await sc.fly(id, to, 660, 2);
        if (!kit.alive()) return;
        sc.drop(id); kit.sound('water'); sc.puff(to); await kit.wait(420);
    };
    return { touch, gesture, carry, over };
}
const move = (a: P3, b: P3, f: number): P3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const haul = (id: string, name: Words, at: () => P3, step: (f: number) => void, done: Draw, down = false, far = 11) =>
    pull({ id, name, at, r: 2.3, dir: down ? [1, 1] : [-1, -1], far, step, done });
const cargo = [deck(-8.6, -3.1), deck(-4.8, -3.8), deck(2.7, -3.8), deck(9.2, -2.4)];
const rail = [deck(-8, 3.7), deck(-3, 4.3), deck(2, 4.1), deck(7.6, 3.5)];
const sea: P3 = [3, .2, 10];

function havens(kit: Kit, saved?: unknown): Run {
    let walk: ReturnType<typeof lead>;
    const T = new Told(kit, [4, 2, 1, 1, 1, 1, 1]), { touch, carry, gesture } = hands(T);
    const { sc, paul, person, man, named, aboard, sail, thing } = company(kit);
    const talk = () => { aboard('crete', { main: 0 }); person('officer', V.OFFICER, deck(8.2, .6)); man(2, deck(1.6, -3.75)); man(3, deck(10.6, -.7)); };
    const walking = () => lead(T, PAUL, S.paul, new Road([[-9, 3.2], [-2, 3.2], [5, 3.2]]), { y: D, speed: 4 });
    const ready = () => { talk(); paul(deck(5, 3.2)); };
    const both = () => [...named(), tag('officer', up(sc.at('officer')!, 4.9), S.officer)];
    const anchor: P3 = [-10, .2, 9];
    return T.run([
        carry(ref(8), V.DECK, S.load, () => { aboard('crete', { main: 0 }); paul(deck(-8.6, 3.8)); man(2, deck(8, 2)); },
            cargo, V.cargo, S.cargo, up(HATCH, .45), S.hatch, async (_, id) => {
                await sc.fly(id, up(HATCH, .4), 650, 1.1); if (!kit.alive()) return;
                sc.drop(id); kit.sound('knock'); await kit.wait(600);
            }, named),
        { ref: ref(9), view: V.DECK, of: 2, task: S.warn, begin() { talk(); walk = walking(); paul(deck(...walk.start())); }, own: () => walk.own(), tags: named },
        touch(ref(10), V.MEAL, S.listen, ready, PAUL, S.paul, async () => { sc.act(PAUL, { pose: 'give' }); kit.sound('take'); await kit.wait(4000); }, both),
        touch(ref(11), V.MEAL, S.decide, ready, 'officer', S.officer, async () => { sc.act('officer', { pose: 'give' }, 2); sc.act('man3', { pose: 'give' }); await kit.wait(3400); }, both),
        touch(ref(12), V.MEAL, S.winter, ready, 'man2', S.pilot, async () => {
            sc.act('man2', { pose: 'raise' }); sc.act('man3', { pose: 'give' }); await kit.wait(2600);
        }, () => [tag('pilot', up(sc.at('man2')!, 4.6), S.pilot)]),
        gesture(ref(13), V.AFT, S.weigh, () => { aboard('crete', { main: 0 }); man(0, deck(-6, 3)); thing('hook', V.anchor, anchor); },
            done => haul('hook', S.anchor, () => up(sc.at('hook')!, 1.4), f => sc.move('hook', move(anchor, deck(-10, 3.5), f)), done)),
        gesture(ref(13), V.WHOLE, S.sail, ready, done => haul('main', S.sailName, () => up(yard, -1), f => sail(false, f), done, true, 18),
            async () => { kit.sound('cloth'); sc.setCountry(V.sea(false)); thing('crete', V.havens, [0, 0, 0]);
                await sc.tween(3100, f => sc.move('crete', [-26 * f, 0, -24 * f])); }),
    ], saved);
}

function storm(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [1, 3, 4, 1, 1]), { gesture, carry, over } = hands(T);
    const { sc, man, aboard, thing } = company(kit);
    const work = (ropes: number, boat = true, main = 0) => {
        aboard('storm', { ropes, boat, main }); man(0, deck(-8, -3)); man(1, deck(-4.6, -3)); man(2, deck(10, .4));
    };
    let tie: ReturnType<typeof pull>;
    function rope() {
        const i = T.n;
        if (i >= bound.length) return;
        const x = bound[i]!, from = deck(x, 3.6);
        thing('coil', V.coil, from);
        tie = pull({ id: 'coil', name: S.rope, at: () => up(sc.at('coil')!, .4), r: 2, dir: [0, 1], far: 6,
            step(f) { sc.move('coil', move(from, [x, 4.5 - 3.6 * f, 7.2], f)); },
            done() { T.did(i, async () => { sc.drop('coil'); thing('wrap' + i, () => V.lash(x), [0, 0, 0]); kit.sound('knock'); await kit.wait(950); if (kit.alive()) rope(); }); } });
    }
    const side = V.view(-13, 13, -11, 11);
    return T.run([
        gesture(ref(16), side, S.hoist, () => { work(0, false); thing('boat', V.boat, BOAT); },
            done => haul('boat', S.boat, () => up(sc.at('boat')!, .7), f => { const p = move(BOAT, deck(7, 3), f); p[1] += 2.6 * Math.sin(f * Math.PI); sc.move('boat', p); }, done, false, 14),
            async () => { kit.sound('knock'); await sc.fly('boat', STOW, 1400, 1); }),
        { ref: ref(17), view: side, task: S.tie, of: 3, begin() { work(T.n); rope(); }, own: () => tie() },
        carry(ref(18), side, S.throwCargo, () => work(3), rail, V.cargo, S.cargo, sea, S.sea, over(sea)),
        carry(ref(19), side, S.throwGear, () => { work(3); sc.drop('main'); }, [deck(-1, 3.3)], [V.tackle], S.gear, sea, S.sea, over(sea)),
        gesture(ref(20), V.WHOLE, S.days, () => { work(3); sc.drop('main'); },
            done => hold({ id: 'mast', name: S.mast, at: () => [2.3, 9, 0], r: 3, ms: 8200, step(f) { sc.sway = .35 + .35 * f; const dark = (f * 4) % 1 > .46 || f === 1; if (sc.dim !== dark) sc.setDim(dark); }, done })),
    ], saved);
}

const hooks = [deck(-11, 3.9), deck(-7.2, 3.6), deck(-9.2, -2.7), deck(-6, -3.5)];
const stern: P3 = [-17, .4, 7];
function night(kit: Kit, saved?: unknown): Run {
    let walk: ReturnType<typeof lead>;
    const T = new Told(kit, [1, 5, 2, 4, 1, 1, 2]), { gesture, touch, carry } = hands(T);
    const { sc, person, man, paul, named, aboard, thing } = company(kit);
    const road = new Road([[-9, 3.4], [-5.5, 3.4], [-1.8, 3.4], [2.2, 3.4], [6.2, 3.4], [10, 3.4]]);
    const group = () => {
        aboard('night', { boat: true });
        [-8, -4.5, -.5, 4.6, 7.5, 10.5].forEach((x, i) => man(i, deck(x, i < 2 ? -3.5 : .1), i > 0 && i <= T.n ? 'stand' : 'sit'));
    };
    const walking = () => lead(T, PAUL, S.paul, road, { speed: 3.4, y: D, async came(n) {
        sc.act(PAUL, { pose: 'give' }, 2); sc.act('man' + n, { pose: 'stand' }, 0);
        await kit.wait(3200); if (kit.alive()) sc.act(PAUL, { pose: 'stand' }, 3);
    } });
    let sound: ReturnType<typeof pull>, reading: Words | undefined;
    const soundAt: P3 = [5, 5.4, 6], weight = () => [[-.4, -.7, -.4, .8, 1.3, .8, 'silver'], [-.54, -.2, -.54, 1.08, .32, 1.08, 'bronze']] as Box[];
    function cast() {
        const i = T.n;
        if (i > 1) return;
        const end: P3 = [5, .2, i ? 9.6 : 12];
        thing('lead', weight, soundAt);
        sound = haul('lead', S.lead, () => sc.at('lead')!, f => {
            const n = Math.round(f * 20), p = move(soundAt, end, n / 20);
            sc.move('lead', p);
            thing('line', () => V.cord([5, 5.5, 4.6], p, 'linen', .2), [0, 0, 0], 'line' + i + '.' + n);
        }, () => T.did(i, async () => {
            reading = i ? S.fifteen : S.twenty; kit.sound('water'); kit.changed();
            await kit.wait(2800); if (!kit.alive()) return;
            sc.drop('line'); sc.drop('lead'); cast();
        }), true, i ? 10 : 14);
    }
    const lowered = (cut: number[]) => {
        aboard('night', { anchors: four, extra: lashBoat(cut) });
        thing('boat', V.boat, BOAT); paul(deck(-1.6, 3.5)); person('officer', V.OFFICER, deck(3, 2.5)); man(0, deck(9, 3));
    };
    let cut: ReturnType<typeof rub>;
    function knife() {
        const i = T.n;
        if (i > 1) return;
        cut = rub({ id: 'cut' + i, name: S.rope, at: [5 + i * 4, 3.2, 7.4], r: 2.1, need: 7,
            done() { T.did(i, async () => {
                kit.sound('saw'); sc.setStatics([...V.ship(), ...lashings(3), ...lines(four), ...lashBoat(T.left(2))]);
                if (i === 0) { knife(); await kit.wait(600); }
                else await sc.tween(3300, f => sc.move('boat', move(BOAT, [9, .1, 32], f)));
            }); } });
    }
    return T.run([
        touch(ref(21), V.DECK, S.stand, () => { group(); paul(deck(-9, 3.4), 'sit'); }, PAUL, S.paul,
            async () => { sc.act(PAUL, { pose: 'stand' }); kit.sound('take'); await kit.wait(2400); }, named),
        { get ref() { return ref(22 + Math.min(T.n, 4)); }, view: V.DECK, of: 5, task: () => S.speak[Math.min(4, T.n)]!,
            begin() { group(); walk = walking(); paul(deck(...walk.start())); }, own: () => walk.own(), tags: named },
        { ref: ref(28), view: V.SIDE, of: 2, task: () => T.n ? S.again : S.sound,
            begin() { aboard('night', { boat: true }); man(0, deck(5, 4)); man(1, deck(-2, 3)); if (T.n) reading = S.twenty; cast(); },
            own: () => sound(), tags: () => reading ? [tag('depth', [-1, 5, 7], reading, true)] : [] },
        carry(ref(29), V.AFT, S.drop, () => { aboard('night', { boat: true, anchors: T.done }); man(2, deck(-2, 3)); },
            hooks, [V.anchor], S.anchor, stern, S.stern, async (i, id) => {
                await sc.fly(id, stern, 860, 2); if (!kit.alive()) return;
                sc.drop(id); kit.sound('water'); thing('rode' + i, () => lines([i]), [0, 0, 0]); await kit.wait(720);
            }),
        gesture(ref(30), V.SIDE, S.lower, () => { aboard('night', { boat: true, anchors: four }); man(0, deck(9, 3)); },
            done => haul('boat', S.boat, () => up(sc.at('boat')!, .6), f => {
                const p = move(STOW, BOAT, f); p[1] += 3.4 * Math.sin(f * Math.PI); sc.move('boat', p);
            }, done, true, 15)),
        touch(ref(31), V.SIDE, S.stay, () => lowered([0, 1]), PAUL, S.paul, async () => {
            sc.act(PAUL, { pose: 'give' }); sc.act('officer', {}, 1); await kit.wait(3400);
        }, named),
        { ref: ref(32), view: V.SIDE, of: 2, task: S.cut, begin() { lowered(T.left(2)); knife(); }, own: () => cut() },
    ], saved);
}

function bread(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [1, 1, 1, 1, 4, 1, 4]), { gesture, touch, carry, over } = hands(T);
    const { sc, man, paul, named, aboard, thing } = company(kit);
    const spot = deck(3.8, 3), hand = up(deck(4.9, 3), 2.35), loaf = deck(7.1, 4.6);
    const eaters = [deck(2.5, -2.9), deck(6.4, -2.5), deck(10.6, -.7), deck(10.3, 3.3)];
    function gather(pose: Folk['pose'] = 'stand', ate = false) {
        aboard('dawn', { anchors: four }); paul(spot, pose);
        eaters.forEach((p, i) => man(i, p, ate || T.at === 4 && T.has(i) ? 'eat' : 'sit'));
        if (ate) { man(4, deck(-3, 3), 'eat'); man(5, deck(-7, -3), 'eat'); }
    }
    function thanks() { gather('give'); thing('loaf', V.bread, hand); }
    return T.run([
        touch(ref(33), V.MEAL, S.urge, () => { gather(); thing('loaf', V.bread, loaf); }, PAUL, S.paul,
            async () => { sc.act(PAUL, { pose: 'give' }); await kit.wait(3100); }, named),
        carry(ref(35), V.MEAL, S.takeBread, () => gather('give'), [loaf], [V.bread], S.bread, hand, S.paul,
            async (_, id) => { await sc.fly(id, hand, 640, .8); kit.sound('take'); await kit.wait(1000); }, named),
        gesture(ref(35), V.MEAL, S.thanks, thanks, done => hold({ id: PAUL, name: S.paul, at: () => up(spot, 2.5), r: 2.5, ms: 4300, done }), undefined, named),
        gesture(ref(35), V.MEAL, S.break, thanks, done => pull({ id: 'loaf', name: S.bread, at: () => hand, r: 2,
            dir: [1, -1], far: 4.5, step(f) { const n = Math.round(f * 12); thing('loaf', () => V.bread(n / 10), hand, 'split' + n); }, done }),
            async () => { sc.act(PAUL, { pose: 'eat' }); sc.drop('loaf'); kit.sound('knock'); await kit.wait(2200); }, named),
        { ref: ref(36), view: V.MEAL, task: S.eat, of: 4, begin() { gather('eat'); },
            pieces: () => T.left(4).map(i => ({ id: 'man' + i, name: S.passenger, tap: true, r: 1.9, at: up(eaters[i]!, 1.5) })),
            tap(id) { T.did(Number(id.at(-1)), async () => { sc.act(id, { pose: 'eat', glad: true }); kit.sound('take', .9 + T.n * .1); await kit.wait(900); }); } },
        gesture(ref(37), V.DECK, S.count, () => gather('eat', true), done => hold({ id: PAUL, name: S.paul, at: () => up(spot, 2), r: 2.3, ms: 4100,
            step(f) { for (const i of four) if (f > i / 4) sc.act('man' + i, { pose: 'raise', glad: true }); }, done }), undefined, named),
        carry(ref(38), V.view(-13, 13, -10, 11), S.lighten, () => { aboard('dawn', { anchors: four }); man(1, deck(-8, -3)); man(2, deck(9, -2)); },
            rail, [V.grain], S.grain, sea, S.sea, over(sea)),
    ], saved);
}

function malta(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [1, 4, 1, 1, 1, 1, 3, 1, 1, 3, 1, 1]), { touch, gesture, carry } = hands(T);
    const { sc, person, man, paul, named, aboard, thing, sail, island } = company(kit);
    const ends = four.map(i => [-16 + i * 1.5, 5.5, 3.5 + i * .55] as P3);
    const runIn = () => { aboard('bay'); paul(deck(7, 3)); man(1, deck(9, -3)); };
    const wreck = () => { aboard('bay', { broken: true }); person('officer', V.OFFICER, deck(5, 2)); paul(deck(9, -.8)); };
    const fire: P3 = [0, .65, 0], snake: P3 = [-2, 2.35, 1.55];
    const boards: P3[] = [[-2, .25, 11.9], [5, .25, 12.6], [12, .25, 11.2]];
    const wood: P3[] = [[-2, 0, 6], [3, 0, 8], [7.4, 0, 3.7]];
    const showWood = (i: number) => thing('wood' + i, V.sticks, up(fire, .18 * i));
    let cut: ReturnType<typeof rub>;
    function loose() {
        const i = T.n; if (i >= 4) return;
        cut = rub({ id: 'rope' + i, name: S.rope, at: move(ends[i]!, [-21 + i * 2.6, .1, 7 + i], .47), r: 2.2, need: 6,
            done() { T.did(i, async () => {
                sc.setStatics([...V.ship(), ...lashings(3), ...lines(T.left(4))]); kit.sound('saw'); loose(); await kit.wait(640);
            }); } });
    }
    return T.run([
        { ref: ref(39), view: V.view(-11, 31, -18, 14), task: S.spot, of: 1,
            begin() { aboard('bay', { anchors: four }); man(1, deck(11, 2)); },
            pieces: () => [{ id: 'sand', at: shore(1), r: 5, name: S.beach, tap: true }],
            tap() { T.did(0, async () => { sc.act('man1', { pose: 'give' }, 3); kit.sound('take'); await kit.wait(1800); }); } },
        { ref: ref(40), view: V.view(-23, -3, -4, 14), task: S.letGo, of: 4, begin() { aboard('bay', { anchors: T.left(4) }); loose(); }, own: () => cut() },
        gesture(ref(40), V.AFT, S.rudder, () => { aboard('bay'); man(0, deck(-7, 3)); thing('coil', V.coil, deck(-12, 4)); },
            done => rub({ id: 'coil', name: S.rope, at: up(deck(-12, 4), .5), r: 2.3, done }),
            async () => { sc.drop('coil'); kit.sound('cloth'); await kit.wait(1200); }),
        gesture(ref(40), V.FORE, S.foresail, () => { runIn(); sc.move('fore', up(fore, -5)); },
            done => haul('fore', S.fore, () => sc.at('fore')!, f => { sail(true, f); sc.move('fore', up(fore, -5 * (1 - f))); }, done)),
        gesture(ref(41), V.view(-16, 30, -16, 16), S.steer, () => {
            runIn(); sail(true, 1); sc.setCountry(V.sea(true)); thing('coast', () => V.bay(false), [9, 0, 0]);
        },
            done => hold({ id: 'bow', name: S.bow, at: () => [19, 6, 0], r: 3, ms: 5700,
                step(f) { sc.sway = .12 + .36 * f; sc.move('coast', [9 * (1 - f), 0, 0]); }, done }),
            async () => { kit.sound('knock', .55); wreck(); await kit.wait(2000); }),
        touch(ref(43), V.WRECK, S.order, wreck, 'officer', S.officer,
            async () => { sc.act('officer', { pose: 'give' }, 3); kit.sound('water'); await kit.wait(3200); },
            () => [tag('officer', up(sc.at('officer')!, 5), S.officer)]),
        carry(ref(44), V.WRECK, S.planks, () => { wreck(); T.done.forEach(i => man(i, shore(i))); },
            boards, [V.plank], S.plank, shore(1), S.beach, async (i, id) => {
                const p = shore(i); await sc.fly(id, p, 1450, .14); if (!kit.alive()) return;
                sc.drop(id); man(i, p, 'raise'); kit.sound('water'); await kit.wait(1100);
            }),
        touch(ref(1, 28), V.BEACH, S.land, () => { island(false); sc.act(PAUL, { pose: 'stand' }); }, PAUL, S.paul,
            async () => { sc.act(PAUL, { pose: 'raise', glad: true }); kit.sound('chime'); await kit.wait(2400); }, named),
        gesture(ref(2, 28), V.BEACH, S.light, () => island(false),
            done => rub({ id: 'fire', name: S.fire, at: fire, r: 2.4, need: 16,
                step(f) { sc.puff(fire); if (f >= .5) sc.setFlames([{ x: 0, y: .6, z: 0 }]); }, done }),
            async () => { kit.sound('knock'); await kit.wait(1600); }),
        carry(ref(3, 28), V.BEACH, S.gather, () => { island(true); T.done.forEach(showWood); },
            wood, [V.sticks], S.sticks, fire, S.fire, async (i, id) => {
                await sc.fly(id, fire, 760, 1); if (!kit.alive()) return;
                sc.drop(id); showWood(i); kit.sound('knock'); await kit.wait(520);
            }, named),
        gesture(ref(5, 28), V.view(-8, 6, -5, 7), S.shake, () => { island(true); thing('snake', V.viper, snake); },
            done => rub({ id: 'snake', name: S.snake, at: up(snake, -.8), r: 1.8, need: 8,
                step(f) { sc.move('snake', [snake[0] + .4 * Math.cos(f * Math.PI * 4), snake[1], snake[2]]); }, done }),
            async () => {
                await sc.fly('snake', fire, 580, 1.2); if (!kit.alive()) return;
                sc.drop('snake'); sc.act(PAUL, { pose: 'stand' }); await kit.wait(2300);
            }, named),
        gesture(ref(5, 28), V.BEACH, S.unhurt, () => { island(true); sc.act(PAUL, { pose: 'stand' }); },
            done => hold({ id: PAUL, name: S.paul, at: () => up(sc.at(PAUL)!, 2), r: 2, ms: 4600, done }),
            async () => { sc.act(PAUL, { pose: 'raise', glad: true }); kit.sound('chime'); await kit.wait(1800); }, named),
    ], saved);
}

const stage = (id: string, r: Ref, notes: Pick<StageDef, 'title' | 'lead' | 'says' | 'likely' | 'ours'>, make: StageDef['make']): StageDef =>
    ({ id, ref: r, ...notes, make });
export const voyage: GameSpec = {
    id: 'voyage', book: 'Acts', title: S.title, chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST,
    stages: [stage('v1', ref(13), S.havens, havens), stage('v2', ref(20), S.storm, storm), stage('v3', ref(29), S.night, night),
        stage('v4', ref(37), S.meal, bread), stage('v5', ref(5, 28), S.malta, malta)],
    title_(kit) {
        const { aboard, man, paul } = company(kit);
        aboard('crete', { main: 1 }); paul(deck(6, 3)); man(0, deck(-8, 3)); man(1, deck(-3.7, 4.35)); man(2, deck(10, 1));
        return V.WHOLE;
    },
    finish: { title: S.safe, line: S.end, ref: ref(10, 28), draw(kit) { company(kit).island(true); kit.scene.act(PAUL, { pose: 'stand', glad: true }); return V.BEACH; } },
};
