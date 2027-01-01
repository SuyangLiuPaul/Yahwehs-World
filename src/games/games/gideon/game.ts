import { fullLocale, t } from '../../../locale.ts';
import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Own, Ref, Run, StageDef, Tag } from '../../field/kit.ts';
import { folkBoxes } from '../../field/people.ts';
import type { P3 } from '../../field/scene.ts';
import { hold, Told, type Part } from '../../field/steps.ts';
import { sized, uv } from '../../field/wild.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
import { at, pos, raised, type Point } from './world.ts';

const ref = (v: number): Ref => ({ b: 7, c: 7, v });
const label = (id: string, at: P3, w: Words | string): Tag => ({
    id, at, text: typeof w === 'string' ? w : t(w.en, w.zh, w.ru), strong: true,
});
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const between = (a: Point, b: Point, f: number): Point => [mix(a[0], b[0], f), mix(a[1], b[1], f)];
const three = [0, 1, 2];

/** Where a raised ring actually lands on the plane seen by the touch handler. */
function guide(id: string, name: Words, start: P3, goal: P3, arrive: () => void): Own {
    const [u, v] = uv(goal[0], goal[2]);
    return {
        id, kind: 'lead', name, at: start, r: 2.5, goal, once: arrive,
        move(s) {
            const [a, b] = uv(...s.ground);
            if (Math.hypot(a - u, (b - v) / 2 + goal[1] * Math.sqrt(3) / 2) < 2.1) arrive();
        },
        trace: () => [start, goal],
    };
}

/** Five groups, eleven of the sixteen men: two thousand for each, 22,000 in all (7:3). */
export const LEAVE = [2, 2, 2, 2, 3];
function harod(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [LEAVE.length * 2]), sc = kit.scene, path = (n: number) => V.ascent[n]!;
    const gone = (i: number) => LEAVE.slice(0, i).reduce((a, b) => a + b, 0), who = (i: number) => three.slice(0, LEAVE[i]).map(j => V.WAITING.length - 1 - gone(i) - j);
    const off = (i: number, j: number): Point => [(j - (LEAVE[i]! - 1) / 2) * 1.9, j === 1 ? 1.1 : 0];
    function group(i: number, [u, v]: Point, stride = 0) {
        who(i).forEach((k, j) => {
            const [a, b] = off(i, j), y = V.height(v + b);
            sc.thing('going' + j, 'up' + k + '.' + stride, () => folkBoxes(V.man(k), stride || T.n % 2 ? 1 : 0, stride), pos(u + a, v + b, y + .05));
        });
    }
    return T.run([{
        get ref() { return ref(T.n ? 3 : 2); }, view: V.SLOPE, of: LEAVE.length * 2,
        task: () => T.n === LEAVE.length * 2 ? S.ten : T.n ? S.climb : S.first,
        begin() {
            V.spring(sc, true);
            sc.person('gideon', V.GIDEON, at(3.4, 4.6));
            const i = Math.floor(T.n / 2);
            V.WAITING.forEach((p, k) => { if (k < V.WAITING.length - gone(i + 1)) sc.person('wait' + k, V.man(k), at(...p), k % 3 ? 2 : 1); });
            group(i, path(T.n % 2));
        },
        tags() {
            const n = 32000 - gone(Math.floor(T.n / 2)) * 2000;
            return [label('number', pos(8, -8.6, 3.6), n.toLocaleString(fullLocale())),
                ...(T.n < LEAVE.length * 2 ? [label('home', pos(-8, -9.5, 4.4), S.up)] : [])];
        },
        own() {
            const n = T.n, i = Math.floor(n / 2), a = path(n % 2), b = path(n % 2 + 1);
            return guide('up' + n, S.group, pos(...a, V.height(a[1]) + 1.5), pos(...b, V.height(b[1]) + .2), () => {
                T.did(n, async () => {
                    kit.sound('take', .8);
                    await sc.tween(1500, f => group(i, between(a, b, f), f === 1 ? 0 : 1 + Math.floor(f * 8) % 2));
                    if (!kit.alive() || !(n % 2)) return;
                    three.forEach(j => sc.drop('going' + j)); kit.sound('cloth');
                    if (i + 1 === LEAVE.length) { await kit.wait(2400); return; }
                    // The next ones come out of the crowd to the foot of the path.
                    await Promise.all(who(i + 1).map((k, j) => { const [u, v] = off(i + 1, j); return sc.walk('wait' + k, [at(path(0)[0] + u, path(0)[1] + v)], 9); }));
                    if (!kit.alive()) return;
                    who(i + 1).forEach(k => sc.drop('wait' + k)); group(i + 1, path(0));
                });
            });
        },
    }], saved);
}

// These are examples of the two gestures. Only the final count is a census.
export const drinks = [false, true, false, false, true, false, false, true, false, false];
function water(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [drinks.length]), sc = kit.scene, source = pos(0, 1.5);
    const side = (hand: boolean) => hand ? 'hand' : 'knees';
    const place = (hand: boolean) => pos(hand ? -5.1 : 5.1, 1.1);
    let returning = false, held = false, sips = 0, timer: ReturnType<typeof setInterval> | undefined;
    const show = (i: number, sip: boolean) => sc.thing('drink', 'drink' + i + sip, () => V.drink(i, drinks[i]!, sip), source);
    const spot = (i: number): Point => { const hand = drinks[i], k = drinks.slice(0, i).filter(x => x === hand).length; return [(hand ? -1 : 1) * (2.9 + k % 3 * 1.9), -2.7 - Math.floor(k / 3) * 2.5]; };
    const sorted = (i: number) => sc.person('bank' + i, { ...V.man(i), tall: .72 }, at(...spot(i)), 0);
    const run = T.run([{
        get ref() { return ref(T.n === drinks.length ? 7 : T.n < 2 ? 5 : 6); }, view: V.WATER, of: drinks.length,
        task: () => T.n === drinks.length ? S.remain : S.sort,
        begin() {
            V.spring(sc, false);
            // A drinker on each bank demonstrates the two choices, even before the first sort.
            for (const h of [true, false]) sc.thing(side(h), 'example' + h, () => sized(V.drink(h ? 1 : 2, h, true), .9), place(h));
            for (let i = 0; i < T.n; i++) sorted(i);
            show(T.n, true);
            // He goes on drinking until he is sorted: it is the movement that tells the two apart.
            clearInterval(timer);
            if (typeof window !== 'undefined' && !sc.still) timer = setInterval(() => { if (!kit.alive()) clearInterval(timer); else if (!held && !returning && !T.busy && !matchMedia('(prefers-reduced-motion: reduce)').matches) show(T.n, ++sips % 4 !== 0); }, 520);
        },
        lift() { held = true; }, back() { held = false; },
        pieces: () => returning ? [] : [{ id: 'drink', name: S.man, at: raised(source, drinks[T.n] ? 1.95 : .9), r: 1.9 }],
        targets: () => [true, false].map(h => ({ id: side(h), at: place(h), r: 1.75, name: S[side(h)] })),
        tags: () => T.n === drinks.length ? [label('stay', pos(-4.8, -2.7, 4.4), '300')]
            : [true, false].map(h => label(side(h), pos(h ? -5.1 : 5.1, 7.4), S[side(h)])),
        hint: () => returning ? undefined : { piece: 'drink', target: side(drinks[T.n]!) },
        drop(_, to) {
            const i = T.n, hand = drinks[i]!;
            held = false;
            if (returning) return;
            if (to !== side(hand)) {
                returning = true; kit.say(hand ? S.left : S.right, 'no');
                void sc.fly('drink', source, 420, .5).then(() => { returning = false; if (kit.alive()) kit.changed(); });
                return;
            }
            T.did(i, async () => {
                const p = sc.at('drink') ?? source;
                sc.thing('drink', 'upright' + i, () => folkBoxes(V.man(i), hand ? 1 : 2), p);
                await sc.fly('drink', pos(...spot(i)), 520, .4);   // past his like, to those who are sorted already
                if (!kit.alive()) return;
                sc.drop('drink'); sorted(i);
                if (T.n === drinks.length) {
                    sc.drop('knees');
                    for (let k = 0; k < drinks.length; k++) if (!drinks[k]) sc.drop('bank' + k);
                    await kit.wait(2600); return;
                }
                show(i + 1, false); await kit.wait(420);
                if (!kit.alive()) return;
                kit.sound('water'); show(i + 1, true); await kit.wait(380);
            });
        },
    }], saved);
    return { ...run, dispose: () => clearInterval(timer) };
}

const { approach } = V, legs = approach.length - 1;
export const watchAway = (ms: number) => ms % 5900 < 3600;
function night(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [legs, 3]), sc = kit.scene;
    let away = true, fraction = 0, timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => clearInterval(timer);
    const guard = () => sc.thing('guard', 'guard' + away, () => V.guard(away), pos(...V.GUARD));
    const pair = ([u, v]: Point, stride = 0) => {
        for (const j of [0, 1]) {
            const f = j ? V.PURAH : V.GIDEON, a = u - j * 1.9, b = v - j * 1.5;
            sc.thing(j ? 'purah' : 'gideon', 'pair' + j + '.' + stride, () => folkBoxes(f, T.n < 2 ? 0 : 3, stride), pos(a, b));
        }
    };
    // Turning his head repaints the guard and his plaque. It must not reset the nine-second idle hint.
    const startWatch = () => {
        const start = performance.now();
        if (typeof window === 'undefined' || sc.still) return;
        timer = setInterval(() => {
            if (!kit.alive() || T.at || T.n >= legs) { stop(); return; }
            const next = watchAway(performance.now() - start);
            if (next !== away) { away = next; guard(); pair(between(approach[T.n]!, approach[T.n + 1]!, fraction)); }
        }, 100);
    };
    const advance = (by: number) => {
        if (!away || T.busy || T.at || T.n >= legs) return;
        fraction = Math.min(1, fraction + by);
        pair(between(approach[T.n]!, approach[T.n + 1]!, fraction), fraction === 1 ? 0 : 1 + Math.floor(fraction * 8) % 2);
        if (fraction === 1) {
            fraction = 0;
            if (T.n + 1 === legs) stop();
            T.did(T.n, () => kit.wait(340));
        }
    };
    function talk() {
        V.camp(sc, 'talk');
        sc.person('teller', { ...V.man(2), pose: T.n === 1 ? 'give' : 'stand' }, at(-3.2, .4), 3);
        sc.person('friend', { ...V.man(5), pose: T.n === 2 ? 'give' : 'stand' }, at(3.2, .4), 0);
        sc.person('gideon', V.GIDEON, at(1.5, 8.4), 1); sc.person('purah', V.PURAH, at(-1.5, 8.4), 2);
        if (T.n === 1) { sc.thing('cloud', 'cloud', V.cloud, V.CLOUD); tentAt(1); roll(1); }
    }
    const tentAt = (fall: number) => sc.thing('dreamtent', 'dream' + fall, () => V.dreamTent(fall), raised(V.CLOUD, .3));
    const roll = (f: number) => sc.thing('loaf', 'loaf' + Math.floor(f * 7) % 2, () => V.loaf(Math.floor(f * 7)), [V.CLOUD[0] - 1.9 + .6 * f, V.CLOUD[1] + .3 + Math.abs(Math.sin(f * 9)) * .3 * (1 - f), V.CLOUD[2] + 2.2 - .7 * f]);
    async function dream() {
        sc.thing('cloud', 'cloud', V.cloud, V.CLOUD); tentAt(0); roll(0); await kit.wait(700); if (!kit.alive()) return;
        await sc.tween(1500, roll); if (!kit.alive()) return;
        kit.sound('knock'); await sc.tween(620, f => tentAt(Math.round(f * 5) / 5)); await kit.wait(1100);
    }
    const run = T.run([{
        get ref() { return ref(T.n < 2 ? 10 : T.n < 4 ? 11 : 12); }, view: V.WATCH, of: legs,
        task: S.go,
        begin() {
            V.camp(sc, 'watch'); guard(); pair(approach[T.n]!); startWatch();
            sc.person('teller', { ...V.man(2), pose: 'sit' }, at(5.4, 2.6), 3); sc.person('friend', { ...V.man(5), pose: 'sit' }, at(9.8, 2.4), 0);
        },
        tags: () => [{ ...label('guard', pos(...V.GUARD, 6.2), away ? S.away : S.watch), colour: away ? '#9fe3ae' : '#ff916d' }],
        own: () => ({
            id: 'quiet' + T.n, kind: 'hold', at: raised(sc.at('gideon')!, 1.8), r: 2.35, name: S.gideon, full: fraction,
            move: s => advance(Math.min(s.ms, 180) / 1700), once: () => advance(.34),
        }),
        // No hand says “hold” while he looks this way.
        hint: () => away ? { own: true } : undefined,
    }, {
        get ref() { return ref([11, 13, 14, 15][T.n]!); }, view: V.TALK, of: 3, begin: talk,
        task: () => T.busy && T.n ? [S.listen, S.reply, S.return][T.n - 1]! : [S.tell, S.answer, S.bow][T.n]!,
        pieces: () => {
            const id = ['teller', 'friend', 'gideon'][T.n]!;
            return [{ id, at: raised(sc.at(id)!, 2), name: [S.speaker, S.friend, S.gideon][T.n]!, r: 2.2, tap: true }];
        },
        tap(id) {
            if (id !== ['teller', 'friend', 'gideon'][T.n]) return;
            T.did(T.n, async () => {
                if (T.n < 3) {
                    sc.act('teller', { pose: T.n === 1 ? 'give' : 'stand' });
                    sc.act('friend', { pose: T.n === 2 ? 'give' : 'stand' });
                    kit.sound('page');
                    if (T.n === 1) await dream(); else { for (const id of ['cloud', 'dreamtent', 'loaf']) sc.drop(id); await kit.wait(1800); }
                } else {
                    sc.act('gideon', { pose: 'bow' }, 1); await kit.wait(2600);
                    if (!kit.alive()) return;
                    sc.act('gideon', { pose: 'stand' });
                    await Promise.all(['gideon', 'purah'].map((who, i) => sc.walk(who, [at(-7 - i * 2, 11.4 + i)], 5)));
                    await kit.wait(900);
                }
            });
        },
        tags: () => T.n === 2 ? [label('gideon', pos(5.3, 8.4, 2.2), S.gideon)] : [],
    }], saved);
    return { ...run, dispose: stop };
}

function equip(kit: Kit, T: Told, company: number): Part {
    const sc = kit.scene, from = company ? 2 : 0, item = () => Math.min(2, from + Math.floor(T.n / 3));
    // The first company gets everything from the player's hand; the other two come with horn and jar, and want the torch.
    // Record both ends of each move. A jar taken from the right can go to the man on the left.
    const pairs = () => T.done.filter(k => Math.floor(k / 9) === item()).map(k => k % 9);
    const left = () => three.filter(i => !pairs().some(k => Math.floor(k / 3) === i));
    const waiting = () => three.filter(j => !pairs().some(k => k % 3 === j));
    const who = (j: number) => 3 * company + j;
    function show() {
        const m = item();
        for (const j of three) {
            const n = m + Number(!waiting().includes(j));
            sc.thing('man' + j, 'ready' + who(j) + '.' + n, () => V.soldier(who(j), n), V.station(j));
            if (left().includes(j)) sc.thing('kit' + j, 'tool' + m, V.gear[m]!, V.supply(j));
            else sc.drop('kit' + j);
        }
        sc.setFlames([V.fire(-2.75, -3.2), V.fire(2.75, -3.2), ...(m === 2 ? left().map(j => V.flame(raised(V.supply(j), 2.4), true)) : [])]);
    }
    return {
        ref: ref(16), view: V.SUPPLY, of: company ? 3 : 9, task: () => [S.giveHorn, S.giveJar, S.hide][item()]!,
        begin() { V.stores(sc); show(); },
        tags: () => [label('company', pos(0, 12.2, .4), t(S.company.en, S.company.zh, S.company.ru) + ' ' + (company + 1))],
        pieces: () => left().map(i => ({ id: 'kit' + i, name: [S.horn, S.jar, S.torch][item()]!, at: raised(V.supply(i), 1.1), r: 2 })),
        targets: () => waiting().map(j => ({ id: 'man' + j, name: item() === 2 ? S.jar : S.receiver, at: V.handAt(V.station(j), item() > 0), r: 2.55 })),
        drop(id, to) {
            const m = item(), i = Number(id.at(-1)), j = Number(to.at(-1));
            if (!left().includes(i) || !waiting().includes(j)) return;
            const end = V.handAt(V.station(j), m > 0);
            T.did(m * 9 + i * 3 + j, async () => {
                await sc.fly(id, raised(end, m === 2 ? .7 : -.75), 440, .68);
                if (!kit.alive()) return;
                if (m === 2) await sc.fly(id, raised(end, -.75), 370, 0);
                if (!kit.alive()) return;
                kit.sound(m === 2 ? 'cloth' : 'take'); show();
                await kit.wait(T.n === (company ? 3 : 9) ? 1100 : T.n % 3 ? 160 : 600);
            });
        },
    };
}
const foot = (k: number) => pos(...V.lineUp(Math.floor(k / 3), k % 3));
const rank = (k: number) => 'rank' + k;
function camp(kit: Kit) {
    const sc = kit.scene;
    V.camp(sc, 'valley');
    V.campFolk.forEach((p, i) => sc.person('camp' + i, { ...V.man(i + 3), tall: .86 }, at(...p), i % 2 ? 0 : 3));
}
function companies(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, counts = V.routes.map(r => r.length - 1), T = new Told(kit, [9, 3, 3, ...counts]);
    function party(i: number, p: Point, step = 0, spread = 1) {
        for (const j of three) {
            const k = i * 3 + j, end = V.lineUp(i, j), base = V.routes[i]!.at(-1)!;
            const u = p[0] + (end[0] - base[0]) * spread, v = p[1] + mix((j === 1 ? 1.5 : 0), end[1] - base[1], spread);
            sc.thing(rank(k), 'march' + k + '.' + step, () => V.soldier(k, 3, false, false, step), pos(u, v));
        }
    }
    function march(i: number): Part {
        const route = V.routes[i]!, last = counts[i]!;
        return {
            ref: ref(i === 0 ? 17 : 18), view: V.VALLEY, of: last, task: S.circle,
            begin() {
                // The whole valley must fit even on the first frame after the close view of the jars.
                if (i === 0) void sc.frame(V.VALLEY, true);
                camp(kit);
                for (let a = 0; a < i; a++) party(a, V.routes[a]!.at(-1)!);
                party(i, route[T.n]!, 0, .66);
            },
            own() {
                const n = T.n, a = route[n]!, b = route[n + 1]!;
                return guide('company' + i + '.' + n, S.company, pos(...a, 1.8), pos(...b, 1.35), () => {
                    T.did(n, async () => {
                        await sc.tween(1500, f => party(i, between(a, b, f), f === 1 ? 0 : 1 + Math.floor(f * 10) % 2, n + 1 === last ? mix(.66, 1, f) : .66));
                        if (kit.alive() && n + 1 === last) { kit.sound('cloth'); await kit.wait(800); }
                    });
                });
            },
        };
    }
    return T.run([...three.map(i => equip(kit, T, i)), ...three.map(march)], saved);
}

function showRanks(kit: Kit, sounded: (k: number) => boolean, broken: (k: number) => boolean) {
    const sc = kit.scene;
    const fires = [...V.lights];
    for (let k = 0; k < 9; k++) {
        const p = foot(k), open = broken(k), up = sounded(k);
        sc.thing(rank(k), 'watch' + k + up + open, () => V.soldier(k, 3, up, open), p);
        if (!open) continue;
        const hand = V.handAt(p, true);
        sc.thing('clay' + k, 'shard' + k, () => V.shards(k), raised(hand, -1.65));
        // Eight pools fit the field shader. Keep the two outside torches of each company around the valley.
        if (k % 3 !== 1 || !broken(k - 1) || !broken(k + 1)) fires.push(V.flame(raised(hand, 2.3), true));
    }
    sc.setFlames(fires.slice(0, 8));
}

function middleWatch(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [3, 9]), sc = kit.scene;
    let blowing: () => Own | undefined, fled = false;
    const sounded = (k: number) => T.at > 0 || T.has(Math.floor(k / 3));
    const broken = (k: number) => T.at === 1 && T.has(k);
    const ring = () => showRanks(kit, sounded, broken);
    function breathe() {
        const i = T.n;
        if (i === 3) return;
        const k = i === 0 ? 0 : i * 3 + 1;
        let breath = -1;
        blowing = hold({
            id: 'horn' + i, name: S.horn, at: () => V.handAt(foot(k), false), r: 2.55, ms: 3200,
            step(f) {
                const beat = Math.floor(f * 4);
                if (beat === breath || beat === 4) return;
                breath = beat; kit.sound('horn', 1 - i * .025);
                for (const j of three) sc.puff(raised(V.handAt(foot(i * 3 + j), false), 1.6));
                for (const j of three) {
                    const a = i * 3 + j;
                    sc.thing(rank(a), 'watch' + a + 'truefalse', () => V.soldier(a, 3, true), foot(a));
                }
            },
            done: () => T.did(i, async () => { ring(); await kit.wait(780); breathe(); }),
        });
    }
    async function runOut() {
        await kit.wait(1100);
        if (!kit.alive()) return;
        // Everybody runs out between the companies: to the left, to the right and through the gap in front.
        const lanes: Point[][] = [
            [[-9, .4], [-21, -1]], [[-5, -2.4], [-10, -3], [-21, -5]], [[2.6, 7], [.6, 13], [1, 27]],
            [[10, -2.6], [21, -4]], [[-.2, 13], [-1, 27]], [[10, 3.6], [21, 1]], [[-9, 4.6], [-21, 3]], [[8, -3.4], [21, -7]],
        ];
        kit.sound('cloth');
        await Promise.all(lanes.map((r, i) => sc.walk('camp' + i, r.map(p => at(...p)), 7.5 + (i % 3) * .9)));
        if (!kit.alive()) return;
        lanes.forEach((_, i) => sc.drop('camp' + i));
        fled = true; kit.changed(); await kit.wait(3000);
    }
    return T.run([{
        ref: ref(19), view: V.VALLEY, of: 3, task: S.blow,
        begin() { camp(kit); ring(); breathe(); }, own: () => blowing(),
    }, {
        get ref() { return ref(fled ? 22 : T.n === 9 ? 21 : 20); }, view: V.VALLEY, of: 9,
        task: () => fled ? S.read : T.n === 9 ? S.stand : S.break,
        begin() { camp(kit); ring(); },
        pieces: () => T.left(9).map(k => ({ id: 'jar' + k, tap: true, name: S.jar, at: V.handAt(foot(k), true), r: 2.1 })),
        tap(id) {
            const k = Number(id.at(-1));
            if (!T.left(9).includes(k)) return;
            T.did(k, async () => {
                const p = V.handAt(foot(k), true);
                kit.sound('stone', .9 + k % 3 * .14); sc.puff(p); ring();
                const pieces = 'clay' + k, ground = raised(p, -1.65);
                await sc.tween(320, f => sc.move(pieces, raised(ground, 1.65 * (1 - f * f))));
                if (!kit.alive()) return;
                if (T.n === 9) await runOut();
                else await kit.wait(140);
            });
        },
    }], saved);
}
const stage = (n: 1 | 2 | 3 | 4 | 5, v: number, make: StageDef['make']): StageDef => ({
    id: 'g' + n, ref: ref(v), title: S[`t${n}`], lead: S[`lead${n}`],
    says: S[`says${n}`], likely: S[`likely${n}`], ours: S[`ours${n}`], make,
});
export const gideon: GameSpec = {
    id: 'gideon', book: 'Judges', title: S.title, chapter: S.chapter, intro: S.intro, how: S.how,
    look: V.LOOK, coast: V.COAST,
    stages: [stage(1, 2, harod), stage(2, 6, water), stage(3, 13, night), stage(4, 16, companies), stage(5, 22, middleWatch)],
    title_: kit => V.cover(kit.scene),
    finish: {
        title: S.done, line: S.end, ref: ref(2),
        draw(kit) {
            V.camp(kit.scene, 'valley');
            showRanks(kit, () => true, () => true);
            return V.VALLEY;
        },
    },
};
