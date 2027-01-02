import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Ref, Run, StageDef, Tag } from '../../field/kit.ts';
import type { P3, Subject } from '../../field/scene.ts';
import { t as tr } from '../../../locale.ts';
import { Told, follow, gather, hold, rub, type Part } from '../../field/steps.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
import { pos, up } from './world.ts';

const mat = (v: number): Ref => ({ b: 40, c: 7, v }), luke = (v: number): Ref => ({ b: 42, c: 6, v });
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const word = (w: Words) => tr(w.en, w.zh, w.ru);

/** To the rock: three places tried, two layers dug away, and the house measured out. */
function down(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [3, 1, 1, 1]), names = [S.soft1, S.soft2, S.hard];
    const layer = (n: number) => { let was = 0; return gather({ id: 'dig' + n, name: n ? S.gravel : S.soil, spots: V.clods(n).map(c => c.spot), far: 1.75, enough: 1,
        step(left, f) { V.layers(sc, n, left); const q = Math.floor(f * 10); if (q !== was) { was = q; kit.sound(n ? 'stone' : 'cloth', .8 + q * .05); } kit.changed(); },
        done: () => T.did(0, async () => { V.layers(sc, n + 1, n ? [] : Array(30).fill(true)); if (n) { kit.sound('stone', 1.3); kit.say(S.bare, 'ok'); } await kit.wait(n ? 1900 : 500); }) }); };
    const line = follow(kit, { id: 'cord', kind: 'pull', name: S.cord, r: 1.7, near: 1.9, ahead: .2, point: V.cordAt, show: f => V.cord(sc, f), done: () => T.did(0, () => { kit.sound('take', 1); return kit.wait(1100); }) });
    const dig = (n: number): Part => ({ view: V.DIG, ref: luke(48), of: 1, task: n ? S.deeper : S.dig, begin: () => V.dig(sc, n), own: layer(n) });
    return T.run([
        { view: V.FIND, ref: mat(24), of: 3, task: S.probe, begin: () => V.search(sc, T.done),
            pieces: () => T.left(3).map(i => ({ id: 'spot' + i, tap: true, at: up(V.TRY[i]!, 1.1), r: 1.9, name: S.place })), hint: () => ({ piece: 'spot' + T.left(3)[0] }),
            tags: () => T.done.map(i => ({ id: 'g' + i, at: up(V.TRY[i]!, 2.2), text: word(i === 2 ? S.onRock : S.sand) })),
            tap(id) { const i = Number(id.slice(4)); T.did(i, async () => {
                const [u, v] = V.STOOD[i]!; sc.move('rod', pos(0, 60)); await sc.walk('wise', [V.at(u, v)], 9); if (!kit.alive()) return;
                sc.move('rod', up(V.TRY[i]!, 2.4)); await sc.fly('rod', up(V.TRY[i]!, i === 2 ? .1 : -1.5), 420, .9); if (!kit.alive()) return;
                kit.sound(i === 2 ? 'stone' : 'cloth', i === 2 ? 1.5 : .8); sc.puff(V.TRY[i]!); sc.drop('flag' + i); sc.thing('try' + i, i === 2 ? 'hard' : 'soft', () => V.tried(i === 2), V.TRY[i]!); kit.say(names[i]!, i === 2 ? 'ok' : undefined); await kit.wait(1700);
            }); } },
        dig(0), dig(1),
        { view: V.DIG, ref: mat(24), of: 1, task: S.measure, begin() { V.dig(sc, 2, []); V.cord(sc, 0); }, own: line },
    ], saved);
}

/** One of the things lying ready is carried to the place where it belongs; any of them will do. */
function bring(kit: Kit, T: Told, o: { id: string; n: number; view: Subject; task: Words; name: Words; to: Words; lies: readonly P3[]; goes(i: number): P3; lift: number; begin(): void; set(i: number): unknown }): Part {
    return { view: o.view, ref: mat(24), of: o.n, task: o.task, begin: o.begin,
        pieces: () => T.left(o.n).map(i => ({ id: o.id + i, at: up(o.lies[i]!, .4), name: o.name, r: 1.6 })), targets: piece => [{ id: 'to', at: o.goes(Number(piece.slice(o.id.length))), name: o.to, r: 1.9 }],
        mark: () => ({ piece: o.id + T.left(o.n)[0], target: 'to' }),
        drop(piece) { const i = Number(piece.slice(o.id.length)); if (T.has(i)) return; T.did(i, async () => { await sc().fly(piece, up(o.goes(i), -o.lift), 460, 1.2); if (!kit.alive()) return; kit.sound('stone', .9 + i * .08); await o.set(i); }); } };
    function sc() { return kit.scene; }
}

function build(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [4, 3, 3, 1, 1]);
    const passes = [0, 1, 2].map(p => { let heard = 0; const way = (f: number) => V.wallAt(V.floor, p % 2 ? 1 - f : f, p); return follow(kit, { id: 'wall' + p, kind: 'pull', name: S.wall, r: 1.8, near: 2.3, ahead: .24, point: way,
        show: f => { V.rising(sc, V.floor, (p + f) * 3, p * 3, p % 2 === 1); const q = Math.floor(f * 6); if (q > heard) { heard = q; kit.sound('stone', .85 + p * .1 + q * .03); } },
        done: () => T.did(p, async () => { await kit.wait(260); if (!kit.alive()) return; V.site(sc, { stones: 4, rock: { courses: (p + 1) * 3 } }); if (p === 2) { logs(0); await kit.wait(400); } }) }); });
    const logs = (n: number) => { for (let i = n; i < 3; i++) sc.thing('log' + i, 'log', () => V.log, V.LOGS[i]!); };
    const roll = rub({ id: 'roof', name: S.roof, at: V.roofAt, r: 2.6, need: 11, step: f => { V.roofing(sc, V.floor, f); kit.sound('cloth', .8 + f * .3); }, done: () => T.did(0, () => kit.wait(700)) });
    return T.run([
        bring(kit, T, { id: 'stone', n: 4, view: V.SITE, task: S.found, name: S.stone, to: S.corner, lies: V.LIES, goes: i => V.CORNERS[i]!, lift: 0, begin: () => { V.site(sc, { stones: 0 }); for (const i of T.done) sc.move('stone' + i, V.CORNERS[i]!); }, set: () => T.n === 4 ? kit.wait(500) : undefined }),
        { view: V.SITE, ref: mat(24), of: 3, task: () => T.n ? S.higher : S.walls, begin() { V.site(sc, { stones: 4, rock: { courses: T.n * 3 } }); }, own: () => passes[T.n]?.() },
        bring(kit, T, { id: 'log', n: 3, view: V.SITE, task: S.beams, name: S.beam, to: S.top, lies: V.LOGS, goes: V.slotAt, lift: .2,
            begin() { V.site(sc, { stones: 4, rock: {} }); logs(0); for (const i of T.done) sc.move('log' + i, up(V.slotAt(i), -.2)); }, set: () => T.n === 3 ? kit.wait(500) : undefined }),
        { view: V.SITE, ref: mat(24), of: 1, task: S.roll, begin() { V.site(sc, { stones: 4, rock: { beams: 3 } }); V.roofing(sc, V.floor, 0); }, own: roll },
        { view: V.SITE, ref: mat(24), of: 1, task: () => T.n ? S.ready : S.hang, begin() { V.site(sc, { stones: 4, rock: { beams: 3, roof: 1 } }); sc.thing('door', 'leaf', () => V.leaf, V.leafLies); },
            pieces: () => [{ id: 'door', at: up(V.leafLies, 1.8), name: S.door, r: 1.7 }], targets: () => [{ id: 'way', at: V.doorAt, name: S.doorway, r: 2.1 }], mark: () => ({ piece: 'door', target: 'way' }),
            drop() { T.did(0, async () => { await sc.fly('door', up(V.doorAt, -1.9), 520, .8); if (!kit.alive()) return; kit.sound('knock', .9); await kit.wait(500); if (!kit.alive()) return; V.valley(sc, { hour: 'summer', rock: V.BLUE, home: [true, false] }); V.home(sc); kit.sound('take', 1.1); await kit.wait(3000); }); } },
    ], saved);
}

function sand(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [1, 1, 1, 2]); let heard = 0;
    const even = gather({ id: 'level', name: S.sand, spots: V.ripples.map(([x, z]) => [x - .5, z - .5]), far: 1.8, enough: 1, step: left => { V.ripple(sc, left); kit.sound('cloth', 1); kit.changed(); }, done: () => T.did(0, () => kit.wait(500)) });
    const rise = follow(kit, { id: 'rise', kind: 'pull', name: S.wall, r: 1.9, near: 2.6, ahead: .24, point: V.riseAt, show: f => { V.rising(sc, V.SAND, f * 9, 0); const q = Math.floor(f * 9); if (q > heard) { heard = q; kit.sound('stone', .85 + q * .04); } }, done: () => T.did(0, () => kit.wait(700)) });
    const lay = follow(kit, { id: 'lay', kind: 'pull', name: S.roof, r: 1.9, near: 2.8, ahead: .25, point: V.spread, show: f => V.roofing(sc, V.SAND, f, false), done: () => T.did(0, async () => { kit.sound('cloth', .9); await kit.wait(400); if (!kit.alive()) return; V.sandy(sc, { sand: V.OCHRE }); kit.sound('knock', .9); await kit.wait(1400); }) });
    return T.run([
        { view: V.SMOOTH, ref: mat(26), of: 1, task: S.level, begin() { V.sandy(sc, {}); V.ripple(sc, V.ripples.map(() => T.n === 0)); }, own: even },
        { view: V.RAISE, ref: mat(26), of: 1, task: S.swift, begin() { heard = 0; V.sandy(sc, {}); }, own: rise },
        { view: V.RAISE, ref: mat(26), of: 1, task: S.cover, begin() { V.sandy(sc, { sand: { beams: 3 } }); }, own: lay },
        { view: V.BOTH, get ref() { return mat(T.done.at(-1) === 0 ? 24 : 26); }, of: 2, task: S.look, begin() { V.both(sc); },
            pieces: () => T.left(2).map(i => ({ id: 'see' + i, tap: true, at: up(i ? V.SAND : V.floor, 3), r: 4, name: i ? S.houseS : S.houseR })),
            tap(id) { const i = Number(id.slice(3)); T.did(i, async () => { kit.sound(i ? 'cloth' : 'stone', 1); sc.puff(i ? pos(7.6, 9) : pos(-9, 3, 1)); await kit.wait(2400); }); },
            tags: () => T.done.map(i => ({ id: 'on' + i, at: i ? pos(9.5, 12.4) : pos(-9, 7.6), strong: true, text: word(i ? S.onSand : S.onRock) })) },
    ], saved);
}

/** The wind goes over the house with the finger, from left to right. */
const gusts = (kit: Kit, id: string, u0: number, u1: number, v: number, high: number, after: () => void) => follow(kit, { id, kind: 'pull', name: S.wind, r: 2, near: 3.2, ahead: .3, point: f => pos(mix(u0, u1, f), v, high + Math.sin(f * Math.PI) * 1.2), show: (f, on) => V.gust(kit.scene, on ? f : f >= 1 ? 1 : f, (u0 + u1) / 2, v), done: after });

function firm(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [1, 1, 3, 1]), a = V.along(-16.6), b = V.along(-.6); let beat = 0;
    const cloud = follow(kit, { id: 'cloud', kind: 'pull', name: S.cloud, r: 2.4, near: 3.2, ahead: .6, point: f => up(V.cloudAt(f), 1), show: f => sc.move('cloud', V.cloudAt(f), 30),
        done: () => T.did(0, async () => { V.stormR(sc, { rain: true }); kit.sound('water', .8); await kit.wait(1700); }) });
    const river = follow(kit, { id: 'flood', kind: 'pull', name: S.flood, r: 2, near: 2.6, ahead: .2, point: f => pos(...V.flood(mix(a, b, f)), .3), show: f => { V.run(sc, mix(a, b, f), Math.floor(f * 30)); if (++beat % 14 === 0) kit.sound('water', 1); },
        done: () => T.did(0, async () => { await sc.tween(700, t => V.run(sc, mix(b, 1, t), Math.floor(t * 8))); if (!kit.alive()) return; V.water(sc, 1); V.surf(sc, 'rock', 0); kit.sound('water', .7); await kit.wait(900); }) });
    const wind = [0, 1, 2].map(i => gusts(kit, 'wind' + i, -16.4, -1.6, [1, -2, 2][i]!, [6, 7.6, 3.6][i]!, () => T.did(i, async () => { V.surf(sc, 'rock', i + 1); kit.sound('cloth', .7); kit.say(S.stands, 'ok'); await kit.wait(i === 2 ? 1300 : 700); })));
    const shelter = hold({ id: 'wait', name: S.houseR, at: () => up(V.floor, 2.6), r: 3, ms: 7000, step: f => { const n = Math.floor(f * 28); V.surf(sc, 'rock', n); V.trees(sc, (1 - f) * (1.3 + Math.sin(n * .9))); if (n % 9 === 4) kit.sound('water', .8); },
        done: () => T.did(0, async () => { V.valley(sc, { hour: 'after', flood: 1, calm: true, rock: V.BLUE, home: [true, false] }); V.home(sc); kit.sound('dove', 1); await kit.wait(3600); }) });
    return T.run([
        { view: V.STORM_R, ref: mat(25), of: 1, task: S.rain, begin: () => V.stormR(sc, {}), own: cloud },
        { view: V.STORM_R, ref: mat(25), of: 1, task: S.rivers, begin: () => { V.stormR(sc, { rain: true }); V.run(sc, a, 0); }, own: river },
        { view: V.STORM_R, ref: mat(25), of: 3, task: S.winds, begin: () => V.stormR(sc, { rain: true, flood: 1 }), own: () => wind[T.n]?.() },
        { view: V.STORM_R, ref: mat(25), of: 1, task: () => T.n ? S.still : S.wait, begin: () => V.stormR(sc, { rain: true, flood: 1 }), own: shelter },
    ], saved);
}

function falls(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [1, 1, 2, 2]), a = V.along(1.6), b = V.along(18); let beat = 0;
    const river = follow(kit, { id: 'flood', kind: 'pull', name: S.flood, r: 2, near: 2.6, ahead: .2, point: f => pos(...V.flood(mix(a, b, f)), .3), show: f => { V.run(sc, mix(a, b, f), Math.floor(f * 30)); V.sands(sc, f * .35); if (++beat % 14 === 0) kit.sound('water', 1); },
        done: () => T.did(0, async () => { V.water(sc, 1); sc.drop('head'); V.surf(sc, 'sand', 0); await kit.wait(600); }) });
    const wash = follow(kit, { id: 'wash', kind: 'pull', name: S.flood, r: 1.9, near: 2.4, ahead: .22, point: f => up(V.wallAt(V.SAND, f, 0), -.8), show: f => { V.sands(sc, .35 + f * .55); V.fallen(sc, 0, Math.max(0, f * 1.4 - .4)); V.surf(sc, 'sand', Math.floor(f * 18)); },
        done: () => T.did(0, async () => { kit.sound('stone', .6); kit.say(S.sinks); await kit.wait(1900); }) });
    const wind = [0, 1].map(i => gusts(kit, 'wind' + i, 2, 17, [3, 1][i]!, [6, 4][i]!, () => T.did(i, async () => {
        if (!i) { V.surf(sc, 'sand', 1); await sc.tween(500, t => V.fallen(sc, .1 * t)); kit.sound('stone', .7); await kit.wait(500); return; }
        kit.sound('stone', .55); let n = 0;
        await sc.tween(3000, t => { V.fallen(sc, mix(.1, 1, t)); V.surf(sc, 'sand', Math.floor(t * 14)); const q = Math.floor(t * 9); if (q > n && q < 8) { n = q; kit.sound('stone', .5 + (q * 3 % 5) * .1); sc.puff([V.SAND[0] + (q % 3 - 1) * 2.5, .6, V.SAND[2] + 2 + q % 2 * 2]); } });
        if (!kit.alive()) return; kit.say(S.fell); [0, 1].forEach(k => { const p = pos(8 + k * 4, 9.4 + k * 1.6); sc.thing('drift' + k, 'drift' + k, () => V.drift(k), p); }); await sc.tween(2600, t => [0, 1].forEach(k => sc.move('drift' + k, pos(8 + k * 4 + t * 16, 9.4 + k * 1.6 + t * 2)))); await kit.wait(600);
    })));
    const houses = [S.houseR, S.houseS];
    return T.run([
        { view: V.STORM_S, ref: mat(27), of: 1, task: S.again, begin: () => { V.stormS(sc, { flood: 0, gone: 0, sag: 0 }); V.run(sc, a, 0); }, own: river },
        { view: V.STORM_S, ref: mat(27), of: 1, task: S.wash, begin: () => V.stormS(sc, { flood: 1, gone: .35, sag: 0 }), own: wash },
        { view: V.STORM_S, ref: mat(27), of: 2, task: S.blow, begin: () => { V.stormS(sc, { flood: 1, gone: .9, sag: 1 }); if (T.n) V.fallen(sc, .1); }, own: () => wind[T.n]?.() },
        { view: V.BOTH, get ref() { return mat(T.has(0) && T.n === 1 ? 26 : 24); }, of: 2, task: () => T.n === 2 ? S.both : S.match, begin() { V.after(sc); for (const i of [0, 1]) sc.thing('board' + i, 'board', () => V.board, T.has(i) ? V.GOES[i]! : V.BOARDS[i]!); },
            pieces: () => T.left(2).map(i => ({ id: 'board' + i, at: up(V.BOARDS[i]!, .3), name: i ? S.not : S.acts, r: 1.9 })), targets: () => [0, 1].map(i => ({ id: 'house' + i, at: V.GOES[i]!, name: houses[i]!, r: 3.4 })), mark: () => { const i = T.left(2)[0]!; return { piece: 'board' + i, target: 'house' + i }; }, hint: () => { const i = T.left(2)[0]!; return { piece: 'board' + i, target: 'house' + i }; },
            tags: (): Tag[] => [0, 1].map(i => ({ id: 'b' + i, at: T.has(i) ? up(V.GOES[i]!, 2) : up(V.BOARDS[i]!, 1.5), strong: true, text: word(i ? S.not : S.acts) })),
            drop(piece, to) { const i = Number(piece.slice(5)); if (to !== 'house' + i) { kit.say(S.other, 'no'); kit.sound('knock', .8); void sc.fly(piece, V.BOARDS[i]!, 420, 1); return; }
                T.did(i, async () => { await sc.fly(piece, V.GOES[i]!, 420, 1); if (!kit.alive()) return; kit.sound('take', 1); await kit.wait(T.n === 2 ? 3200 : 900); }); } },
    ], saved);
}

const stage = (n: 1 | 2 | 3 | 4 | 5, ref: Ref, make: StageDef['make']): StageDef => ({ id: 'h' + n, ref, title: S[`t${n}`], lead: S[`lead${n}`], says: S[`says${n}`], likely: S[`likely${n}`], ours: S[`ours${n}`], make });
export const builder: GameSpec = {
    id: 'builder', book: 'Matthew', books: { 40: 'Matthew', 42: 'Luke' }, title: S.title, chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST, title_: kit => V.cover(kit.scene),
    stages: [stage(1, mat(24), down), { ...stage(2, mat(24), build), finds: S.finds2 }, stage(3, mat(26), sand), stage(4, mat(25), firm), stage(5, mat(27), falls)],
    finish: { title: S.done, line: S.end, ref: mat(24), draw: kit => { V.after(kit.scene); return V.BOTH; } },
};
