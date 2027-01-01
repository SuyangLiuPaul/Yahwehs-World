import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Own, Ref, Run, StageDef, Tag } from '../../field/kit.ts';
import type { P3 } from '../../field/scene.ts';
import { t as tr } from '../../../locale.ts';
import { hold, Told, type Part } from '../../field/steps.ts';
import { uv } from '../../field/wild.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
import { pos, up } from './world.ts';

const mark = (v: number): Ref => ({ b: 41, c: 6, v }), john = (v: number): Ref => ({ b: 43, c: 6, v });
const mix = (a: number, b: number, f: number) => a + (b - a) * f, unit = (x: number) => Math.max(0, Math.min(1, x));
const glass = ([x, y, z]: P3) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2 / 2 - y * Math.sqrt(3) / 2] as const;
const name = (id: string, w: Words, p: P3, h = 4.5): Tag => ({ id, at: up(p, h), text: tr(w.en, w.zh, w.ru) });
const stride = (d: number) => 1 + Math.floor(d) % 2;

interface Way { id: string; kind: 'lead' | 'pull'; name: Words; point(f: number): P3; r: number; from?: number; /** how near the line the finger must stay, in cubits on the glass */ near?: number; /** how far ahead it may reach at once */ ahead?: number;
    goal?(f: number): P3; /** where a touch alone brings it */ stop?(f: number): number; show(f: number, moving: boolean): void; done?(): void }
/** A thing that goes with the finger along its own line and stays where the finger leaves it. */
function follow(kit: Kit, o: Way) {
    let f = o.from ?? 0, auto = false, over = false;
    const to = (t: number) => { if (over || t <= f) return; f = t >= .97 ? 1 : t; if (f === 1) over = true; o.show(f, f < 1); if (over) o.done?.(); };
    return (): Own | undefined => over || auto ? undefined : {
        id: o.id, kind: o.kind, name: o.name, at: o.point(f), r: o.r, full: f, goal: o.goal?.(f), trace: () => Array.from({ length: 22 }, (_, i) => o.point(mix(f, 1, i / 21))),
        move(s) {
            const [u, v] = uv(...s.ground); let best = f, d0 = o.near ?? 1.9;
            for (let t = f; t <= Math.min(1, f + (o.ahead ?? .3)) + .001; t += .01) { const [x, y] = glass(o.point(Math.min(1, t))), d = Math.hypot(u - x, v / 2 - y); if (d < d0) { d0 = d; best = Math.min(1, t); } }
            to(best);
        },
        end: () => { if (!over) o.show(f, false); },
        once() { const a = f, b = o.stop?.(f) ?? 1; auto = true; kit.changed(); void kit.scene.tween(Math.max(700, 2600 * (b - a)), t => o.show(mix(a, b, t), t < 1)).then(() => { auto = false; if (kit.alive()) { to(b); kit.changed(); } }); },
    };
}

function seek(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [1, 1, 3, 1]); let laid = 0;
    const come = follow(kit, { id: 'run', kind: 'lead', name: S.people, r: 2.1, near: 2.1, ahead: .22,
        point: f => { const [u, v] = V.road.at(V.START + f * V.LEG); return pos(u, v, 1.9); }, goal: () => pos(...V.road.at(V.road.length), .4),
        show: (f, moving) => V.run(sc, f, moving ? stride(f * 26) : 0), done: () => T.did(0, () => kit.wait(900)) });
    const pay = hold({ id: 'pay', name: S.coins, at: () => up(V.heapAt, .9), r: 2.1, ms: 3200, step: f => { laid = Math.round(f * 20) * 10; sc.thing('coins', 'c' + laid, () => V.coins(Math.max(1, laid)), V.heapAt); if (laid % 40 === 0) kit.sound('take', 1.3); }, done: () => T.did(0, async () => { kit.sound('stone', 1.4); await kit.wait(2600); }) });
    const rows = [0, 1, 2].map(j => { const s = j % 2 ? -1 : 1, v = V.LINES[j]!; let open = 0, x0: number | undefined, auto = false;
        const go = (f: number) => { if (auto) return; open = Math.max(open, unit(f)); V.part(sc, j, open); if (open >= 1) { auto = true; pass(); } };
        const pass = () => T.did(j, async () => {
            kit.sound('cloth', .9 + j * .1); const a = V.SEEK[j]!, b = V.SEEK[j + 1]!;
            await sc.tween(1300, t => V.person(sc, 'andrew', V.ANDREW, pos(0, mix(a, b, t)), 2, t < 1 ? stride(t * 7) : 0)); if (!kit.alive()) return;
            if (j === 2) { V.person(sc, 'boy', { ...V.BOY, glad: true, pose: 'raise' }, V.boyAt); V.person(sc, 'andrew', V.ANDREW, pos(0, b), 3); kit.say(S.boy, 'ok'); await kit.wait(2000); } else { kit.say(S.none); await kit.wait(700); }
        });
        return (): Own | undefined => auto ? undefined : { id: 'part' + j, kind: 'pull', name: S.rowOf, at: pos(0, v, 2), r: 2, full: open, begin() { x0 = undefined; },
            move(st) { const [u] = uv(...st.ground); x0 ??= u; go(Math.abs(u - x0) / 3.4); }, once() { const a = open; auto = true; void sc.tween(700, t => V.part(sc, j, mix(a, 1, t))).then(() => { if (kit.alive()) pass(); }); },
            trace: () => Array.from({ length: 12 }, (_, i) => pos(s * i * .42, v, 2)) };
    });
    const lift = follow(kit, { id: 'cloth', kind: 'pull', name: S.clothOver, r: 1.9, near: 2.2, ahead: .5, point: f => up(V.trayAt, .9 + 3.1 * f),
        show: f => sc.thing('cloth', 'lift' + Math.ceil(f * 5), () => V.cloth(Math.ceil(f * 5) / 5), up(V.trayAt, 3.1 * f)),
        done: () => T.did(0, async () => { kit.sound('cloth'); await sc.tween(700, t => sc.move('cloth', up(pos(mix(0, 6, t), mix(2.1, 3.4, t)), 3.1 + t))); if (!kit.alive()) return; V.tray(sc, true); kit.sound('take', 1.1); await kit.wait(3200); }) });
    return T.run([
        { view: V.SHORE, ref: mark(33), of: 1, task: S.run, begin() { V.shore(sc); V.run(sc, T.n); }, own: come },
        { view: V.MONEY, ref: john(7), of: 1, task: () => T.n ? S.notEnough : S.pay, begin() { laid = 0; V.money(sc, 0); }, own: pay, tags: () => [name('philip', S.philip, pos(-3.6, -1.8), 3), ...(laid ? [{ id: 'sum', at: up(V.heapAt, 2.9), strong: true, text: String(laid) }] : [])] },
        { view: V.PRESS, ref: mark(38), of: 3, task: S.part, begin() { V.press(sc, T.n); }, own: () => rows[T.n]!(), tags: () => T.n === 3 ? [] : [name('andrew', S.andrew, sc.at('andrew') ?? pos(0, V.SEEK[T.n]!), 4.3)] },
        { view: V.TRAY, ref: john(9), of: 1, task: () => T.n ? S.five : S.lift, begin() { V.tray(sc, false); }, own: lift },
    ], saved);
}

function sit(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [5, 1]); let n = 0;
    const rings = V.GROUPS.map((g, i) => { const big = g.n === 100, r = big ? 3.3 : 2.7, c = pos(...g.at, 1), [cu, cv] = glass(c); let total = 0, full = 0, auto = false;
        const show = () => { V.crowd(sc, i, full); };
        const done = () => T.did(i, async () => {
            kit.sound('cloth', .85 + i * .06); V.behind(sc, i, true);
            if (i < 4) { await kit.wait(450); return; }
            await kit.wait(1200);
        });
        return (): Own | undefined => auto ? undefined : { id: 'ring' + i, kind: 'pull', name: S.group, at: c, r, full,
            move(s) { total += s.turned; const f = Math.min(1, Math.abs(total) / (Math.PI * 1.84)); if (f <= full) return; full = f; show(); if (full >= 1) { auto = true; done(); } },
            once() { const a = full; auto = true; void sc.tween(1100, t => { full = mix(a, 1, t); show(); }).then(() => { if (kit.alive()) done(); }); },
            trace: () => Array.from({ length: 28 }, (_, k) => { const a = -Math.PI / 2 + k / 27 * Math.PI * 2.1; return pos(cu + Math.cos(a) * r * .84, 2 * (cv + Math.sin(a) * r * .84)); }) };
    });
    const swath = follow(kit, { id: 'count', kind: 'pull', name: S.people, r: 9, near: 15, ahead: .14, point: f => pos(-26 * Math.cos(f * Math.PI * 3), 80 - 180 * f, 1),
        show: f => { const m = Math.round(f * 50) * 100; if (m !== n) { n = m; if (n % 500 === 0) kit.sound('take', .8 + n / 9000); kit.changed(); } }, done: () => T.did(0, () => kit.wait(4200)) });
    return T.run([
        { view: V.SLOPE, get ref() { return mark(T.n ? 40 : 39); }, of: 5, task: S.ring, begin() { V.slope(sc, T.n); }, own: () => rings[T.n]!(),
            tags: () => V.GROUPS.slice(0, T.n).map((g, i) => ({ id: 'g' + i, at: pos(g.at[0], g.at[1] - (g.n === 100 ? 2.5 : 1.25), 2.9), text: String(g.n) })) },
        { view: V.WIDE, ref: john(10), of: 1, task: () => T.n ? S.sat : S.sum, begin() { n = 0; V.all(sc); }, own: swath, tags: () => n ? [{ id: 'sum', at: pos(0, n < 5000 ? 80 - 180 * n / 5000 : 4, 9), strong: true, text: String(n) }] : [] },
    ], saved);
}

function share(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [1, 6, 2, 4]), L = V.aisle.length, ends = [0, ...V.ENDS].map(e => e / L); let way: (() => Own | undefined) | undefined;
    const reached = (f: number) => {
        while (T.at === 1 && T.n < 6 && f >= ends[T.n + 1]! - .035) { const n = T.n; T.did(n, async () => {
            kit.sound('take', .9 + n * .05); const from = sc.at('bread')!;
            await Promise.all(V.LEGS[n]!.map(async (i, k) => { const id = `gift${n}.${k}`; sc.thing(id, 'gift', V.loaf, from); await sc.fly(id, pos(...V.CLUMPS[i]!, 1.2), 520, 1.6); if (!kit.alive()) return; sc.drop(id); V.clump(sc, i, true); })); if (n === 5) await kit.wait(700); }, true); }
    };
    const hands = [0, 1].map(j => { let got = 0; const show = (f: number) => { sc.thing('fish', 'platter', V.platter, V.handAt(j, f)); const n = Math.min(5, Math.floor(f * 4 * 1.06 + .72)); if (n > got) { got = n; V.neighbours(sc, j, got); kit.sound('take', .9 + n * .06); } };
        return follow(kit, { id: 'hand' + j, kind: 'pull', name: S.fishName, r: 1.5, near: 1.7, ahead: .3, point: f => up(V.handAt(j, f), .2), show, done: () => T.did(j, async () => { V.neighbours(sc, j, 5); if (j) await kit.wait(900); else { await sc.fly('fish', V.handAt(1, 0), 600, .5); } }) }); });
    let spare: number[] = [];
    return T.run([
        { view: V.FEED, ref: john(11), of: 1, task: S.read, begin() { V.meadow(sc, 0); V.bearer(sc, 0); }, pieces: () => [{ id: 'bearer', tap: true, name: S.andrew, at: up(pos(...V.aisle.at(0)), 2.2), r: 2.2 }], tags: () => [name('andrew', S.andrew, sc.at('bearer')!, 4.2)], tap() { T.did(0, () => kit.sound('page')); } },
        { view: V.FEED, ref: mark(41), of: 6, task: S.carry, begin() { V.meadow(sc, T.n); V.bearer(sc, ends[T.n]! * L);
            way = follow(kit, { id: 'bread', kind: 'lead', name: S.andrew, from: ends[T.n]!, r: 2.3, near: 2.3, ahead: .14, point: f => up(pos(...V.aisle.at(f * L)), 2), goal: f => up(pos(...V.aisle.at((ends.find(e => e > f + .036) ?? 1) * L)), .4), stop: f => ends.find(e => e > f + .036) ?? 1,
                show: (f, moving) => { V.bearer(sc, f * L, moving ? stride(f * 44) : 0); reached(f); } }); }, own: () => way?.(), tags: () => [name('andrew', S.andrew, sc.at('bearer')!, 4.2)] },
        { view: V.HANDS, ref: mark(41), of: 2, task: S.pass, begin() { V.rows(sc, T.n); sc.thing('fish', 'platter', V.platter, V.handAt(T.n, 0)); }, own: () => hands[T.n]?.() },
        { view: V.HANDS, get ref() { return T.n === 4 ? mark(42) : { b: 40, c: 14, v: 21 }; }, of: 4, task: () => T.n === 4 ? S.full : S.kids, begin() { V.family(sc, T.done); spare = [0, 1, 2, 3].slice(T.n); for (const i of spare) sc.thing('loaf' + i, 'loaf', () => V.loaf().map(([x, y, z, w, h, d, k]) => [x * 1.3, y * 1.3, z * 1.3, w * 1.3, h * 1.3, d * 1.3, k]), V.loafAt(i)); },
            pieces: () => spare.map(i => ({ id: 'loaf' + i, at: up(V.loafAt(i), .3), name: S.bread, r: 1.1 })), targets: () => T.left(4).map(i => ({ id: 'kid' + i, at: pos(...V.KIDS[i]!, 1.1), name: S.child, r: 1.7 })), mark: () => ({ piece: 'loaf' + spare[0], target: 'kid' + T.left(4)[0] }),
            drop(id, to) { const i = Number(to.slice(3)), l = Number(id.slice(4)); if (!spare.includes(l) || T.has(i)) return; spare = spare.filter(x => x !== l);
                T.did(i, async () => { await sc.fly(id, pos(...V.KIDS[i]!, 1), 320, .6); if (!kit.alive()) return; sc.drop(id); V.child(sc, i, true); kit.sound('take', 1 + T.n * .06); if (T.n === 4) await kit.wait(2800); }); } },
    ], saved);
}

function glean(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [12, 12, 3, 12]);
    const folds = [0, 1, 2].map(j => { const p = V.LEFT[2]![V.UNDER[j]!]!; return follow(kit, { id: 'fold' + j, kind: 'pull', name: S.clothOver, r: 1.9, near: 2.2, ahead: .5, point: f => pos(...p, .9 + 2.9 * f), show: f => V.fold(sc, j, f),
        done: () => T.did(j, async () => { kit.sound('cloth', .9 + j * .08); await sc.fly('fold' + j, pos(p[0], -13, 3), 620, 1.5); if (kit.alive()) sc.drop('fold' + j); }) }); });
    const under: Part = { view: V.GLEAN, ref: john(12), of: 3, task: S.fold, begin() { V.glean(sc, 2); for (let k = 0; k < 12; k++) V.litter(sc, 2, k); for (const j of T.left(3)) V.fold(sc, j, 0); }, own: () => folds[T.left(3)[0]!]?.() };
    const rounds = [0, 1, 2].map((t): Part => {
        const spots = V.LEFT[t]!, by = spots.map((p, k) => [p[0], k] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]), whose = (k: number) => Math.floor(by.indexOf(k) / 3);
        const held = (i: number) => T.done.filter(k => whose(k) === i).length, filled = [0, 0, 0, 0]; let last: V.Point | undefined;
        const pick = (k: number) => T.did(k, async () => {
            const i = whose(k); kit.sound('take', .85 + T.n * .03); sc.puff(pos(...spots[k]!, .2)); await sc.fly('bit' + k, pos(...V.CARRY[t]![i]!, 1.2), 620, 2.6); if (!kit.alive()) return; sc.drop('bit' + k); V.fill(sc, t, i, ++filled[i]!); if (T.n === 12 && filled.every(n => n === 3)) await kit.wait(1100);
        }, true);
        return { view: V.GLEAN, ref: t === 2 ? mark(43) : john(12), of: 12, task: t === 2 ? S.late : S.gather,
            begin() { V.glean(sc, t); for (const k of T.left(12)) V.litter(sc, t, k); for (let i = 0; i < 4; i++) { filled[i] = held(i); V.fill(sc, t, i, filled[i]!); } },
            own: (): Own | undefined => { const rest = T.left(12); return rest.length ? { id: 'glean' + t, kind: 'pull', name: S.pieces, at: pos(...spots[rest[0]!]!, .3), r: 1.7, about: 26, full: T.n / 12, begin() { last = undefined; },
                move(s) { const [u, v] = uv(...s.ground), p: V.Point = [u, v], a = last ?? p, dx = u - a[0], dy = (v - a[1]) / 2, l = dx * dx + dy * dy; last = p;
                    for (const k of T.left(12)) { const [x, y] = spots[k]!, w = l ? unit(((x - a[0]) * dx + (y - a[1]) / 2 * dy) / l) : 0; if (Math.hypot(a[0] + dx * w - x, a[1] / 2 + dy * w - y / 2) < 1.25) pick(k); } },
                once() { for (const k of rest.slice(0, 4)) pick(k); }, trace: () => rest.map(k => pos(...spots[k]!, .1)) } : undefined; } };
    });
    return T.run([rounds[0]!, rounds[1]!, under, rounds[2]!], saved);
}

function twelve(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [12, 7, 1]); let way: (() => Own | undefined) | undefined;
    return T.run([
        { view: V.ROW, ref: john(13), of: 12, task: S.count, begin() { V.line(sc, T.n); const n0 = T.n;
            way = follow(kit, { id: 'row', kind: 'pull', name: S.baskets, from: n0 / 12, r: 1.6, near: 2.3, ahead: .2, point: f => pos(mix(-10.3, 10.3, f), 2.6, 1.3), stop: f => Math.min(1, f + .25),
                show: f => { while (T.at === 0 && T.n < 12 && f >= (T.n + .55) / 12.2) { const i = T.n; T.did(i, async () => { V.setDown(sc, i, true); kit.sound('knock', .8 + i * .035); if (i === 11) await kit.wait(1500); }, true); } } }); },
            own: () => way?.(), tags: () => T.n ? [{ id: 'n', at: up(V.slot(T.n - 1), 2.5), strong: true, text: String(T.n) }] : [] },
        { view: V.TALLY, ref: john(9), of: 7, task: () => T.n === 7 ? S.five : S.tally, begin() { V.tally(sc); }, pieces: () => T.left(7).map(i => ({ id: 'had' + i, tap: true, at: up(V.laidAt(i), .4), name: i < 5 ? S.bread : S.fishName, r: 1.4 })),
            tap(id) { const i = Number(id.slice(3)); T.did(i, async () => { kit.sound('take', .9 + T.n * .05); sc.puff(V.laidAt(i)); await sc.fly(id, V.laidAt(i), 380, 1.2); if (T.n === 7) await kit.wait(1800); }, true); },
            tags: () => T.done.map(i => ({ id: 'n' + i, at: up(V.laidAt(i), i < 5 ? 2 : 1.5), strong: true, text: String(T.done.filter(k => k < 5 === i < 5).indexOf(i) + 1) })) },
        { view: V.ROW, get ref() { return john(T.n ? 14 : 13); }, of: 1, task: () => T.n ? S.hear : S.first, begin() { V.line(sc, 12); },
            pieces: () => [{ id: 'first', at: up(V.BRING, .7), name: S.lunch, r: 1.9 }], targets: () => [{ id: 'mat', at: V.SET, name: S.mat, r: 2.2 }], mark: () => ({ piece: 'first', target: 'mat' }),
            drop(id, to) { if (id === 'first' && to === 'mat') T.did(0, async () => { kit.sound('cloth'); await sc.fly('first', V.SET, 600, 1); if (!kit.alive()) return; V.line(sc, 12, true); kit.sound('chime', .8); await kit.wait(6000); }); },
            tags: () => [{ id: 'n', at: up(V.slot(5), 2.5), strong: true, text: '12' }, ...(T.n ? [{ id: 'start', at: up(V.SET, 1.8), strong: true, text: '5 + 2' }] : [])] },
    ], saved);
}

const stage = (n: 1 | 2 | 3 | 4 | 5, ref: Ref, make: StageDef['make']): StageDef => ({ id: 'f' + n, ref, title: S[`t${n}`], lead: S[`lead${n}`], says: S[`says${n}`], likely: S[`likely${n}`], ours: S[`ours${n}`], make });
export const loaves: GameSpec = {
    id: 'loaves', book: 'John', books: { 40: 'Matthew', 41: 'Mark', 43: 'John' }, title: S.title, chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST, title_: kit => V.cover(kit.scene),
    stages: [{ ...stage(1, mark(33), seek), finds: S.finds1 }, stage(2, mark(39), sit), stage(3, john(11), share), stage(4, john(12), glean), { ...stage(5, john(13), twelve), finds: S.finds5 }],
    finish: { title: S.done, line: S.end, ref: john(14), draw: kit => { V.line(kit.scene, 12, true); return V.ROW; } },
};
