import { t } from '../../../locale.ts';
import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Own, Ref, Run, StageDef, Tag } from '../../field/kit.ts';
import type { P3, Subject } from '../../field/scene.ts';
import { spin } from '../../field/wild.ts';
import { gather, hold, lead, pull, Road, rub, Told, type Part } from '../../field/steps.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
import { HOURS, type Hour, type P2 } from './world.ts';

const ref = (v: number): Ref => ({ b: 40, c: 13, v }), READ = 2400;
const tag = (id: string, at: P3, w: Words | string, strong = false): Tag => ({ id, at, text: typeof w === 'string' ? w : t(w.en, w.zh, w.ru), strong });
const g = ([x, z]: P2, y = 0): P3 => [x, y, z], mix = (a: number, b: number, f: number) => a + (b - a) * f;
const facing = (dx: number, dz: number) => dx - dz < 0 ? 0 : 2;   // a bird looks to the side of the screen it flies to
const MAN = 'sower';
/** The line while the part is being done, and what is seen when it is over. */
const then = (T: Told, doing: Words, seen: Words, of = 1) => () => T.n >= of ? seen : doing;

function set(kit: Kit, hour: Hour, ground: () => ReturnType<typeof V.country>, ways: number[][][] = []) {
    const sc = kit.scene; sc.clear(); light(kit, hour); sc.setWays(ways); sc.setRain(false); sc.setCountry(V.country()); sc.setStatics(ground());
}
function light(kit: Kit, [ground, look, shade]: Hour) { kit.scene.setGround(ground, look); kit.scene.setShade(shade); }
/** The wind, and the birds' hopping: drawn a few times a second while this stage is open, and not at all where motion is reduced. */
function breeze(kit: Kit, draw: (beat: number) => void) {
    draw(0); if (typeof document === 'undefined') return; let n = 0, on = true;
    const beat = setInterval(() => { if (!on || !kit.alive()) { clearInterval(beat); return; } if (document.hidden || kit.scene.still || kit.scene.hooks.reduced()) return; draw(++n); }, 430);
    return () => { on = false; clearInterval(beat); };
}
const WIND = [0, 1, 2, 1, 0, 3];
/** Seed leaves the hand, opens out as it flies and lies where it fell. */
async function cast(kit: Kit, id: string, from: P3, to: P3, seed: number, wide = 6) {
    const sc = kit.scene; kit.sound('cloth', 1.5); sc.thing(id, `seed${seed}.0`, () => V.seeds(0, seed), from, 10);
    await sc.tween(680, f => { const k = Math.min(wide, Math.round(f * wide)); sc.thing(id, `seed${seed}.${k}`, () => V.seeds(k, seed), [mix(from[0], to[0], f), mix(from[1], to[1], f) + Math.sin(f * Math.PI) * 2.6, mix(from[2], to[2], f)], 10 * (1 - f)); });
    if (kit.alive()) sc.thing(id, `lie${seed}.${wide}`, () => V.seeds(wide, seed, true), to);
}
/** A bird flies: wings beat on the way, and it stands when it has landed (or is gone, if it does not land). */
async function wing(kit: Kit, id: string, kind: number, to: P3, o: { ms?: number; up?: number; land?: boolean } = {}) {
    const sc = kit.scene, from = sc.at(id); if (!from) return; const q = facing(to[0] - from[0], to[2] - from[2]); let was = -1;
    await sc.tween(o.ms ?? 900, f => { const e = f * f * (3 - 2 * f), p = 1 + Math.floor(f * (o.ms ?? 900) / 105) % 2, at: P3 = [mix(from[0], to[0], e), mix(from[1], to[1], e) + Math.sin(f * Math.PI) * (o.up ?? 2), mix(from[2], to[2], e)]; if (p !== was) { was = p; sc.thing(id, `bird${kind}.${p}.${q}`, () => V.birdAt(p, kind, q), at, 14); } else sc.move(id, at, 14); });
    if (!kit.alive()) return; if (o.land === false) sc.drop(id); else sc.thing(id, `bird${kind}.0.${q}`, () => V.birdAt(0, kind, q), to, 3);
}
/** Cord wound round a sheaf: the finger goes round it, either way, twice and a half. */
function winding(id: string, at: P3, done: () => void, step: (f: number) => void): () => Own | undefined {
    let full = 0, over = false; const add = (v: number) => { if (over) return; full = Math.min(1, full + v); step(full); if (full >= 1) { over = true; done(); } };
    return () => over ? undefined : { id, kind: 'pull', name: S.sheaf, at, r: 2.1, full, move: s => add(Math.min(.2, Math.abs(s.turned) / (Math.PI * 5))), once: () => add(.34),
        trace: () => Array.from({ length: 45 }, (_, i): P3 => { const a = i / 44 * Math.PI * 5.4; return [at[0] + Math.cos(a) * 1.75, at[1], at[2] + Math.sin(a) * 1.75]; }) };
}
/** The team goes along a row under the finger, at its own pace, and never back. */
function drive(kit: Kit, o: { z: number; dir: 1 | -1; drag?: boolean; row(x: number): void; done(): void }) {
    const sc = kit.scene, far = 6.5, end = far * o.dir, ahead = 4.1 * o.dir, q = o.dir > 0 ? 2 : 0; let x = -end, goal = x, going = false, over = false, step = 0;
    const draw = () => { const k = going ? 1 + Math.floor(Math.abs(x) * 1.1) % 2 : 0; if (k !== step || !sc.has('team')) { step = k; sc.thing('team', `team${q}.${k}.${!!o.drag}`, () => V.turned(V.team(k, o.drag), q), [x, 0, o.z]); } else sc.move('team', [x, 0, o.z]); };
    const go = async () => { if (going || over) return; going = true; while (kit.alive() && (goal - x) * o.dir > .04) { const from = x, to = o.dir * Math.min(goal * o.dir, x * o.dir + 1.3); await sc.tween(Math.abs(to - from) * 190, f => { x = mix(from, to, f); draw(); }); if (kit.alive()) { o.row(x); if (Math.abs(to) % 3 < 1.3) kit.sound('stone', .6); } } going = false; if (!kit.alive()) return; draw(); if ((end - x) * o.dir < .1 && !over) { over = true; o.done(); } };
    const send = (to: number) => { const w = o.dir * Math.max(goal * o.dir, Math.min(far, to * o.dir)); if ((end - w) * o.dir < 1) goal = end; else goal = w; void go(); };
    sc.drop('team'); draw(); o.row(x);
    return (): Own | undefined => over ? undefined : { id: 'team', kind: 'lead', name: S.oxen, at: [x + ahead, 1.4, o.z], r: 3.6, goal: [end + ahead, .2, o.z], move: s => send(s.ground[0] + 1.7 - ahead), once: () => send(end), trace: () => Array.from({ length: 9 }, (_, i): P3 => [mix(x, end, i / 8) + ahead, 1.4, o.z]) };
}

// ── 1 along the path ───────────────────────────────────────────────────────
function path(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [2, 3, 3, 1]), sc = kit.scene; let walk: ReturnType<typeof lead>, feel: ReturnType<typeof rub>;
    const open = () => set(kit, HOURS.early, V.wayside, V.PATH_WAY), lie = (i: number, left = 99) => sc.thing(`lie${i}`, `lie${i + 1}.6.${left}`, () => V.seeds(6, i + 1, true, left), g(V.THROWS[i]!));
    const hand = () => { const i = T.n; if (i < 3) sc.thing('seed', 'handful', V.handful, [V.STANDS[i]![0] + .2, 1.9, V.STANDS[i]![1] + .9], 4); }, perch = (i: number): P3 => [V.THROWS[i]![0] - .2, .1, V.THROWS[i]![1] + .5];
    return T.run([
        { ref: ref(3), view: V.PATH_VIEW, of: 2, task: S.doCome, begin() { open(); walk = lead(T, MAN, S.sower, new Road(V.COMES), { speed: 8 }); sc.person(MAN, V.MAN, walk.start(), 3); }, own: () => walk.own() },
        { ref: ref(4), view: V.PATH_VIEW, of: 3, task: () => T.busy && T.n ? S.didThrow : S.doThrow, begin() { open(); for (const i of T.done) lie(i); sc.person(MAN, V.MAN, [...V.STANDS[Math.min(2, T.n)]!], 3); hand(); },
            pieces: () => T.n < 3 && !T.busy && sc.has('seed') ? [{ id: 'seed', at: [V.STANDS[T.n]![0] + .2, 2.3, V.STANDS[T.n]![1] + .9], r: 1.9, name: S.seed }] : [], targets: () => [{ id: 'edge', at: g(V.THROWS[T.n] ?? V.THROWS[2]!, .2), r: 2.5, name: S.edge }], mark: () => ({ piece: 'seed', target: 'edge' }),
            drop() { const i = T.n, from = sc.at('seed') ?? g(V.STANDS[i]!, 2); T.did(i, async () => { sc.drop('seed'); sc.act(MAN, { pose: 'give' }, 2); await cast(kit, `lie${i}`, [V.STANDS[i]![0] + .6, 2.4, V.STANDS[i]![1] - .7], g(V.THROWS[i]!), i + 1); void from; if (!kit.alive()) return; lie(i); await kit.wait(700); sc.act(MAN, { pose: 'stand' }, 3); if (i < 2) { await sc.walk(MAN, [[...V.STANDS[i + 1]!]], 5); hand(); } else await kit.wait(900); }); } },
        { ref: ref(4), view: V.PATH_VIEW, of: 3, task: () => T.busy && T.n ? S.didBird : S.doBird, begin() {
            open(); sc.person(MAN, V.MAN, [.6, -5], 3); for (const i of T.left(3)) { lie(i); sc.thing(`bird${i}`, `bird${i % 2}.2.0`, () => V.birdAt(2, i % 2, 0), [V.THROWS[i]![0] + 9, 7, V.THROWS[i]![1] - 9], 14); void wing(kit, `bird${i}`, i % 2, perch(i), { ms: 1100 + i * 260, up: 1 }); }
            breeze(kit, n => { for (const i of T.left(3)) { const b = `bird${i}`, p = sc.at(b); if (!p || p[1] > .2 || T.busy) continue; const k = (n + i * 2) % 4 < 2 ? 3 : 0; sc.thing(b, `bird${i % 2}.${k}.0`, () => V.birdAt(k, i % 2, 0), p, 3); } }); },
            pieces: () => T.left(3).map(i => ({ id: `bird${i}`, at: [perch(i)[0], .7, perch(i)[2]] as P3, r: 1.8, name: S.bird, tap: true })),
            tap(id) { const i = Number(id.at(-1)), home = perch(i); T.did(i, async () => {
                kit.sound('dove', 1.3); sc.puff(home); await wing(kit, id, i % 2, [home[0] + 4, 4.6, home[2] - 4], { ms: 620, up: .6 }); await wing(kit, id, i % 2, [home[0] - 3, 4, home[2] - 2.4], { ms: 620, up: 1 }); await wing(kit, id, i % 2, home, { ms: 620, up: .2 });
                for (const left of [12, 7, 3, 0]) { if (!kit.alive()) return; sc.thing(id, `bird${i % 2}.3.0`, () => V.birdAt(3, i % 2, 0), home, 3); lie(i, left); kit.sound('take', 1.5); await kit.wait(230); if (!kit.alive()) return; sc.thing(id, `bird${i % 2}.0.0`, () => V.birdAt(0, i % 2, 0), home, 3); await kit.wait(150); }
                sc.drop(`lie${i}`); await wing(kit, id, i % 2, [home[0] + 11, 9, home[2] - 11], { ms: 1000, up: 1, land: false });
            }); } },
        { ref: ref(4), view: V.PATH_CLOSE, of: 1, task: then(T, S.doFeel, S.didFeel), begin() { open(); sc.person(MAN, { ...V.MAN, pose: 'stand' }, [2.9, -1.3], 1); sc.thing('dust', 'dust4', () => V.crumbs(4), [-.2, .1, 2.8]); feel = rub({ id: 'path', name: S.path, at: [-.2, .2, 2.8], r: 2.4, need: 10, step(f) { const n = 4 - Math.floor(f * 4); sc.thing('dust', `dust${n}`, () => V.crumbs(n), [-.2, .1, 2.8]); sc.puff([-.2, .2, 2.8]); }, done: () => T.did(0, async () => { kit.sound('stone'); sc.act(MAN, { pose: 'bend' }, 1); await kit.wait(READ + 400); }) }); }, own: () => feel() },
    ], saved);
}

// ── 2 rocky ground ─────────────────────────────────────────────────────────
const [SX, SZ] = V.at(-7.2, 2), SUN_A: P3 = [SX, 0, SZ];
function rock(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [1, 1, 1, 3]), sc = kit.scene, L = V.LEDGE; let own: () => Own | undefined, pulled: ReturnType<typeof pull>;
    const open = (h: Hour = HOURS.morning) => { set(kit, h, V.ledge); sc.person(MAN, V.MAN, [-3.4, -3.4], 0, L); }, glass = ([x, z]: P2): P2 => [x - L * 1.2247, z - L * 1.2247];
    const sprouts = (up: number, dry: number, without: readonly number[] = []) => { const u = Math.round(up * 8), d = Math.round(dry * 6); sc.thing('sprouts', `sprouts${u}.${d}.${without.join()}`, () => V.SPROUTS.flatMap(([x, z], i) => without.includes(i) ? [] : spin(V.seedling(u / 8, d / 6), x, z)), [0, L, 0]); };
    const sunAt = (f: number): P3 => [SUN_A[0] + f * .6, SUN_A[1] + f * 8.4, SUN_A[2] - f * .6], show = (f: number) => sc.thing('sun', `sun${f > .7 ? 2 : f > .35 ? 1 : 0}`, () => V.sun(f > .7 ? 1 : f > .35 ? .5 : 0), sunAt(f), 26);
    function pluck() { const k = V.PLUCK.find((_, j) => !T.has(j)); if (k === undefined) return; const j = V.PLUCK.indexOf(k), [x, z] = V.SPROUTS[k]!; const gone = V.PLUCK.filter((_, n) => T.has(n)); sprouts(1, 1, [...gone, k]); sc.thing('one', 'rooted', () => V.seedling(1, 1, true), [x, L, z]);
        pulled = pull({ id: `dry${j}`, name: S.dry, at: () => { const p = sc.at('one') ?? [x, L, z]; return [p[0], p[1] + .6, p[2]]; }, r: 1.7, dir: [-1, -1], far: 6, step: f => sc.move('one', [x, L + f * 2.2, z], 12), done: () => T.did(j, async () => { kit.sound('take'); await kit.wait(READ - 700); if (!kit.alive()) return; await sc.fly('one', [-5.4 + j * .8, L, -2.6], 520, 1); sc.thing(`heap${j}`, 'heap', () => V.seedling(1, 1, true), [-5.4 + j * .8, L + .36, -2.6]); sc.drop('one'); pluck(); }) }); }
    return T.run([
        { ref: ref(5), view: V.ROCK_VIEW, of: 1, task: then(T, S.doBrush, S.didBrush), begin() { open(); sc.act(MAN, { pose: 'bend' }, 3); const spot: P3 = [V.BARE[0], L - .3, V.BARE[1]], show = (n: number) => sc.thing('crumbs', `crumbs${n}`, () => V.crumbs(n), spot); show(4); own = rub({ id: 'soil', name: S.ground, at: spot, r: 2.1, need: 9, step(f) { show(4 - Math.floor(f * 4)); sc.puff(spot); kit.sound('stone', 1.3); }, done: () => T.did(0, async () => { kit.sound('knock', .8); await kit.wait(READ); }) }); }, own: () => own() },
        { ref: ref(5), view: V.ROCK_VIEW, of: 1, task: then(T, S.doSow2, S.didSow2), begin() { open(); let far = 0; const spots = V.SPROUTS.map(glass), show = (left: boolean[]) => sc.thing('sown', `sown${left.map(Number).join('')}`, () => V.SPROUTS.flatMap(([x, z], i) => left[i] ? [] : spin(V.seeds(2, i + 2, true, 9), x, z)).concat([[0, -.3, 0, .01, .01, .01, 'hay']]), [0, L - .06, 0]);
            own = gather({ id: 'sow', name: S.ground, spots, enough: 1, far: 2.1, at([x]) { const to = Math.max(-6, Math.min(6, x + L * 1.2247)); if (Math.abs(to - far) > 1.4) { far = to; sc.act(MAN, { pose: 'give' }, 0); void sc.walk(MAN, [[to, -3.4]], 9); } }, step(left) { show(left); kit.sound('cloth', 1.6); }, done: () => T.did(0, async () => { await kit.wait(500); if (!kit.alive()) return; sc.act(MAN, { pose: 'stand' }, 0); await sc.tween(1300, f => sprouts(f, 0)); kit.sound('chime', 1.3); await kit.wait(READ); }) }); }, own: () => own() },
        { ref: ref(6), view: V.ROCK_VIEW, of: 1, task: then(T, S.doSun, S.didSun), begin() { open(HOURS.early); sprouts(1, 0); show(0); let was = -1; own = pull({ id: 'sun', name: S.sun, at: () => sc.at('sun') ?? SUN_A, r: 2.7, dir: [-1, -1], far: 14, step(f) { show(f); sprouts(1, Math.max(0, f - .35) / .65); const n = f < .3 ? 0 : f < .65 ? 1 : 2; if (n !== was) { was = n; light(kit, [HOURS.early, HOURS.morning, HOURS.noon][n] as Hour); } }, done: () => T.did(0, async () => { sc.act(MAN, { pose: 'raise' }, 0); await kit.wait(READ + 300); }) }); }, own: () => own() },
        { ref: ref(6), view: V.ROCK_VIEW, of: 3, task: () => T.busy && T.n ? S.didPluck : S.doPluck, begin() { open(HOURS.noon); show(1); T.done.forEach(j => sc.thing(`heap${j}`, 'heap', () => V.seedling(1, 1, true), [-5.4 + j * .8, L + .36, -2.6])); pluck(); }, own: () => pulled() },
    ], saved);
}

// ── 3 among thorns ─────────────────────────────────────────────────────────
function thorns(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [3, 1, 3]), sc = kit.scene; let own: () => Own | undefined;
    const right = V.at(1, 0) as [number, number], stand: P2 = V.at(-1.4, -3.6);
    const open = (size: number, hour: Hour) => { set(kit, hour, V.thornland); sc.person(MAN, V.MAN, [...stand], 0); grown(size); }, grown = (s: number) => { const n = Math.round(s * 12); sc.thing('brake', `brake${n}`, () => V.brake(n / 12), [0, 0, 0]); };
    const front = (i: number, size: number, lean: number) => { const n = Math.round(lean * 8), s = Math.round(size * 12); sc.thing(`front${i}`, `front${i}.${s}.${n}`, () => V.thistle(s / 12 * .92, n * .36, i + 40), g(V.FRONTS[i]!)); };
    const grain = (i: number, f: number) => { const n = Math.round(f * 14); sc.thing(`grain${i}`, `choked${n}`, () => V.choked(n / 14), g(V.GAPS[i]!)); };
    /** One bush after another is drawn aside, and springs back. */
    function aside(size: number, act: (i: number) => Promise<void>) { const i = T.n; if (i >= 3) return; const [x, z] = V.FRONTS[i]!; let now = 0;
        own = pull({ id: `bush${i}`, name: S.thorns, at: () => [x + right[0] * now * 1.9, 2.1 * size, z + right[1] * now * 1.9], r: 2.1, dir: right, far: 4.6, step(f) { now = f; front(i, size, f); }, done: () => T.did(i, async () => { kit.sound('cloth', .8); await act(i); if (!kit.alive()) return; await sc.tween(420, f => front(i, size, 1 - f)); aside(size, act); }) }); }
    return T.run([
        { ref: ref(7), view: V.THORN_VIEW, of: 3, task: () => T.busy && T.n ? S.didPart : S.doPart, begin() { open(.5, HOURS.morning); for (const i of [0, 1, 2]) front(i, .5, 0); for (const i of T.done) sc.thing(`in${i}`, `lie${i + 7}.2`, () => V.seeds(2, i + 7, true), g(V.GAPS[i]!)); aside(.5, async i => { sc.act(MAN, { pose: 'give' }, 0); await cast(kit, `in${i}`, [stand[0] + .4, 2.3, stand[1] + .8], g(V.GAPS[i]!), i + 7, 2); await kit.wait(1100); if (kit.alive()) sc.act(MAN, { pose: 'stand' }, 0); }); }, own: () => own() },
        { ref: ref(7), view: V.THORN_VIEW, of: 1, task: then(T, S.doGrow, S.didGrow), begin() { open(.5, HOURS.green); const draw = (f: number) => { grown(.5 + f * .5); for (const i of [0, 1, 2]) { front(i, .5 + f * .5, 0); grain(i, Math.min(1, .46 + f * .6)); } }; draw(0); own = hold({ id: 'young', name: S.young, at: () => g(V.GAPS[1]!, 1), r: 2.4, ms: 5200, step: draw, done: () => T.did(0, () => kit.wait(READ + 300)) }); }, own: () => own() },
        { ref: ref(7), view: V.THORN_VIEW, of: 3, task: () => T.busy && T.n ? S.didSeek : S.doSeek, begin() { open(1, HOURS.noon); for (const i of [0, 1, 2]) { front(i, 1, 0); grain(i, 1); } aside(1, async i => { void i; await kit.wait(READ - 500); }); }, own: () => own() },
    ], saved);
}

// ── 4 good soil ────────────────────────────────────────────────────────────
function soil(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [3, 1, 1, 1, 3]), sc = kit.scene; let own: () => Own | undefined, calm: (() => void) | undefined;
    const open = (kind: 'stubble' | 'tilled', hour: Hour) => { calm?.(); set(kit, hour, () => V.goodfield(kind)); };
    const row = (i: number, a: number, b: number, covered = false) => sc.thing(`row${i}${covered ? 'c' : ''}`, `row${i}.${Math.round(a / .74)}.${Math.round(b / .74)}.${covered}`, () => V.furrow(a, b, V.FURROWS[i]!, covered, i + 1), [0, 0, 0]);
    const whole = (covered = false) => { for (const i of [0, 1, 2]) row(i, -9, 9, covered); };
    const crop = (level: number, beat = 0) => { const n = Math.round(level * 6), w = n < 10 ? 0 : WIND[beat % 6]!; sc.thing('crop', `crop${n}.${w}`, () => V.standing(n / 6, w), [0, .1, 0]); };
    function plough() { const i = T.n; if (i >= 3) return; const dir = i % 2 ? -1 : 1; own = drive(kit, { z: V.FURROWS[i]!, dir, row: x => dir > 0 ? row(i, -9, x >= 6.4 ? 9 : x) : row(i, x <= -6.4 ? -9 : x, 9), done: () => T.did(i, async () => { kit.sound('ox'); await kit.wait(450); if (!kit.alive() || i === 2) return; plough(); }) }); }
    const sunAt = (f: number): P3 => { const [x, z] = V.at(-6.9 + 13.8 * f, 0); return [x, 5.2 + Math.sin(f * Math.PI) * 2.2, z]; }, cloudAt = (f: number): P3 => { const [x, z] = V.at(6 - 7 * f, -1); return [x, 5.6, z]; };
    function day() { const i = T.n; if (i >= 3) return; sc.thing('sun', 'sun1', () => V.sun(.5), sunAt(0), 30); let now = 0; const from = i + 1; calm?.(); calm = breeze(kit, n => crop(from + now, n));
        own = pull({ id: 'sun', name: S.sun, at: () => sc.at('sun') ?? sunAt(0), r: 2.5, dir: V.at(1, 0), far: 12.6, step(f) { now = f; sc.move('sun', sunAt(f), 30); crop(from + f); }, done: () => T.did(i, async () => { now = 1; light(kit, [HOURS.green, HOURS.gold, HOURS.gold][i] as Hour); kit.sound('chime', 1 + i * .12); await kit.wait(1500); if (!kit.alive()) return; if (i < 2) { sc.drop('sun'); sc.setDim(true); await kit.wait(1100); if (!kit.alive()) return; sc.setDim(false); day(); } else await kit.wait(1400); }) }); }
    return T.run([
        { ref: ref(8), view: V.SOIL_VIEW, of: 3, task: S.doPlough, begin() { open('stubble', HOURS.morning); for (const i of T.done) row(i, -9, 9); plough(); }, own: () => own() },
        { ref: ref(8), view: V.SOIL_VIEW, of: 1, task: then(T, S.doSow4, S.didSow4), begin() { open('tilled', HOURS.morning); whole(); let far = 0; sc.person(MAN, V.MAN, [0, -6.4], 0); const show = (left: boolean[]) => { const on = left.flatMap((l, i) => l ? [] : [i]); sc.thing('sown', `sown${left.map(Number).join('')}`, () => V.seedRow(on), [0, 0, 0]); };
            own = gather({ id: 'sow', name: S.ground, spots: V.SOWN, enough: 1, far: 1.7, at([x]) { const to = Math.max(-6.4, Math.min(6.4, x)); if (Math.abs(to - far) > 1.4) { far = to; sc.act(MAN, { pose: 'give' }, 0); void sc.walk(MAN, [[to, -6.4]], 10); } }, step(left) { show(left); kit.sound('cloth', 1.6); }, done: () => T.did(0, async () => { sc.act(MAN, { pose: 'stand' }, 0); await kit.wait(READ - 400); }) }); }, own: () => own() },
        { ref: ref(8), view: V.SOIL_VIEW, of: 1, task: S.doCover, begin() { open('tilled', HOURS.morning); whole(); sc.thing('sown', 'sownall', () => V.seedRow(V.SOWN.map((_, i) => i)), [0, 0, 0]); own = drive(kit, { z: -.8, dir: 1, drag: true, row(x) { const b = x >= 6.4 ? 9 : x; for (const i of [0, 1, 2]) { row(i, b, 9); row(i, -9, b, true); } sc.thing('sown', `sownfrom${Math.round(b)}`, () => V.seedRow(V.SOWN.flatMap(([sx], i) => sx > b ? [i] : [])), [0, 0, 0]); }, done: () => T.did(0, () => kit.wait(900)) }); }, own: () => own() },
        { ref: ref(8), view: V.PLOT_VIEW, of: 1, task: then(T, S.doRain, S.didRain), begin() { open('tilled', HOURS.morning); whole(true); sc.thing('cloud', 'cloud', V.cloud, cloudAt(0), 30); own = pull({ id: 'cloud', name: S.cloud, at: () => sc.at('cloud') ?? cloudAt(0), r: 2.8, dir: V.at(-1, 0), far: 6.4, step: f => sc.move('cloud', cloudAt(f), 30), done: () => T.did(0, async () => { light(kit, HOURS.wet); sc.setRain(true); kit.sound('water'); await kit.wait(1700); if (!kit.alive()) return; await sc.tween(1500, f => crop(f)); await kit.wait(900); if (kit.alive()) { sc.setRain(false); sc.drop('cloud'); } await kit.wait(500); }) }); }, own: () => own() },
        { ref: ref(8), view: V.PLOT_VIEW, of: 3, task: () => T.busy && T.n ? S.didDay[Math.min(2, T.n - 1)]! : S.doDay, begin() { open('tilled', [HOURS.green, HOURS.green, HOURS.gold][Math.min(2, T.n)] as Hour); whole(true); day(); }, own: () => own() },
    ], saved);
}

// ── 5 the harvest ──────────────────────────────────────────────────────────
function harvest(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [1, 3, 3, 1, 1, 1, 1]), sc = kit.scene; let own: () => Own | undefined, calm: (() => void) | undefined, rubbed = 0;
    const open = (hour: Hour, ground = () => V.goodfield('cut')) => { calm?.(); calm = undefined; set(kit, hour, ground); };
    const sheaf = (i: number, f: number) => { const n = Math.round(f * 24); sc.thing(`sheaf${i}`, `bind${n}`, () => V.binding(n / 24), g(V.SHEAVES[i]!)); };
    function bind() { const i = T.n; if (i >= 3) return; const [x, z] = V.SHEAVES[i]!, [dx, dz] = V.at(-2.5, -.6); sc.person(MAN, { ...V.REAPER, pose: 'kneel' }, [x + dx, z + dz], 3); own = winding(`sheaf${i}`, [x, 1.7, z], () => T.did(i, async () => { sheaf(i, 1); kit.sound('knock', 1.2); sc.act(MAN, { pose: 'stand' }); await kit.wait(900); bind(); }), f => sheaf(i, f)); }
    const mat = (i: number, f: number) => { const n = Math.round(f * V.COUNTS[i]!), left = Math.round((1 - f) * 5) / 5, [x, z] = V.MATS[i]!; sc.thing(`mat${i}`, `mat${n}`, () => V.counted(n), [x, .05, z]); const p = V.at(0, -4.6); sc.thing(`ears${i}`, `ears${i}.${left}`, () => V.oneSeed(i, left), [x + p[0], .05, z + p[1]]); };
    const earsAt = (i: number): P3 => { const p = V.at(0, -4.6); return [V.MATS[i]![0] + p[0], 2, V.MATS[i]![1] + p[1]]; };
    function count() { const i = T.n; if (i >= 3) return; rubbed = 0; let over = false; const add = (v: number) => { if (over) return; const was = Math.floor(rubbed * 10); rubbed = Math.min(1, rubbed + v); mat(i, rubbed); if (Math.floor(rubbed * 10) !== was) kit.sound('take', 1 + rubbed * .5); if (rubbed >= 1) { over = true; rubbed = 0; T.did(i, async () => { kit.sound('chime', 1 - i * .1); await kit.wait(READ - 300); count(); }); } }; own = () => over ? undefined : { id: `ears${i}`, kind: 'rub', name: S.ears, at: earsAt(i), r: 2.1, full: rubbed, move: s => add(Math.min(1.2, s.path) / 13), once: () => add(.34) }; }
    const grounds = [S.path, S.rocky, S.thorny, S.good], GROUND = ['g0', 'g1', 'g2', 'g3'], result = (i: number, f = 1) => { const n = Math.round(f * 10); if (i) sc.thing(`out${i}`, `out${i}.${n}`, () => V.outcome(i, n / 10), g(V.PLOTS[i]!)); };
    /** One meaning at a time, from the verse that is shown: the seed is taken to its ground, and the ground shows once more what became of it. */
    const meaning = (i: number, v: number): Part => ({ ref: ref(v), view: V.FOUR_VIEW, of: 1, task: then(T, S.mean[i]!, S.meant[i]!),
        begin() { open(HOURS.evening, V.plots); for (let k = 0; k < i; k++) result(k); sc.thing('token', 'token', V.token, V.TOKEN); },
        pieces: () => T.busy || !sc.has('token') ? [] : [{ id: 'token', at: [V.TOKEN[0], .8, V.TOKEN[2]], r: 2, name: S.word }], targets: () => V.PLOTS.map((p, k) => ({ id: GROUND[k]!, at: g(p, .5), r: 3, name: grounds[k]! })), tags: () => V.PLOTS.map(([x, z], k) => tag(`g${k}`, [x + 3.3, 0, z + 3.3], grounds[k]!, true)), hint: () => ({ piece: 'token', target: GROUND[i]! }),
        drop(_, to) { if (to !== GROUND[i]) { kit.say(S.notThis, 'no'); kit.sound('knock', .8); void sc.fly('token', V.TOKEN, 420, 1); return; }
            const at = g(V.PLOTS[i]!, i === 1 ? .9 : .2); T.did(0, async () => { await sc.fly('token', at, 420, 1); if (!kit.alive()) return; kit.sound('take'); await kit.wait(350); if (!kit.alive()) return;
                if (i) { sc.drop('token'); await sc.tween(1700, f => result(i, f)); if (kit.alive()) kit.sound(i === 3 ? 'chime' : 'cloth'); }
                else { sc.thing('b', 'bird0.2.0', () => V.birdAt(2, 0, 0), [at[0] + 8, 7, at[2] - 8], 14); await wing(kit, 'b', 0, [at[0] + .4, .7, at[2]], { ms: 800, up: 1 }); if (!kit.alive()) return; sc.drop('token'); kit.sound('dove'); await wing(kit, 'b', 0, [at[0] - 9, 9, at[2] - 3], { ms: 1100, up: 1, land: false }); }
                await kit.wait(READ - 200); }); } });
    return T.run([
        { ref: ref(8), view: V.PLOT_VIEW, of: 1, task: then(T, S.doReap, S.didReap), begin() { open(HOURS.gold, () => V.goodfield('cut')); let left = V.CLUMPS.map(() => true), far: P2 = [-9, 3]; const draw = (n = 0) => sc.thing('crop', `reap${left.map(Number).join('')}.${WIND[n % 6]}`, () => V.reaped(left, WIND[n % 6]!), [0, 0, 0]); calm = breeze(kit, draw); sc.person(MAN, { ...V.REAPER, tool: 'sickle' }, [-8.8, 4], 3);
            own = gather({ id: 'reap', name: S.grain, spots: V.CLUMPS, enough: 1, far: 1.8, at([x, z]) { const to: P2 = [Math.max(-9, Math.min(8, x - 2)), Math.max(-5, Math.min(5, z + 1.2))]; if (Math.hypot(to[0] - far[0], to[1] - far[1]) > 1.5) { far = to; sc.act(MAN, { pose: 'strike' }); void sc.walk(MAN, [[...to]], 11); } }, step(l) { left = [...l]; draw(); kit.sound('saw', 1.4); }, done: () => T.did(0, async () => { sc.act(MAN, { pose: 'stand' }); await kit.wait(1500); }) }); }, own: () => own() },
        { ref: ref(8), view: V.BIND_VIEW, of: 3, task: S.doBind, begin() { open(HOURS.gold); for (const i of [0, 1, 2]) sheaf(i, T.has(i) ? 1 : 0); bind(); }, own: () => own() },
        { ref: ref(8), view: V.COUNT_VIEW, of: 3, task: () => T.busy && T.n ? S.didCount[Math.min(2, T.n - 1)]! : S.doCount, begin() { open(HOURS.gold, () => V.goodfield('swept')); for (const i of [0, 1, 2]) mat(i, T.has(i) ? 1 : 0); count(); }, own: () => own(), tags: () => [0, 1, 2].flatMap(i => { const n = i < T.n ? V.COUNTS[i]! : i === T.n ? Math.round(rubbed * V.COUNTS[i]!) : 0; return n ? [tag(`n${i}`, [earsAt(i)[0], 3.4, earsAt(i)[2]], String(n), true)] : []; }) },
        meaning(0, 19), meaning(1, 21), meaning(2, 22), meaning(3, 23),
    ], saved);
}

const stage = (id: string, n: 1 | 2 | 3 | 4 | 5, v: number, make: StageDef['make']): StageDef => ({ id, ref: ref(v), title: S[`t${n}`], lead: S[`lead${n}`], says: S[`says${n}`], likely: S[`likely${n}`], ours: S[`ours${n}`], make });
export const sower: GameSpec = {
    id: 'sower', book: 'Matthew', title: S.title, chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST,
    stages: [stage('w1', 1, 4, path), stage('w2', 2, 6, rock), stage('w3', 3, 7, thorns), stage('w4', 4, 8, soil), stage('w5', 5, 23, harvest)],
    title_(kit): Subject { const sc = kit.scene; set(kit, HOURS.early, V.wayside, V.PATH_WAY); sc.person(MAN, { ...V.MAN, pose: 'give' }, [-1.4, 3.2], 2); sc.thing('air', 'seed2.4', () => V.seeds(4, 2), [1.2, 2.6, .6]); sc.thing('lie', 'lie3.6', () => V.seeds(6, 3, true), [3.4, 0, 1.2]); sc.thing('b0', 'bird0.1.0', () => V.birdAt(1, 0, 0), [7, 4.4, -1], 8); sc.thing('b1', 'bird1.2.0', () => V.birdAt(2, 1, 0), [7.4, 2.6, 2.6], 8); sc.thing('b2', 'bird1.3.2', () => V.birdAt(3, 1, 2), [5, .1, 2.6]); return V.PATH_VIEW; },
    finish: { title: S.done, line: S.end, ref: ref(9), draw(kit) { const sc = kit.scene; set(kit, HOURS.evening, V.shocks); sc.person(MAN, { ...V.REAPER, pose: 'raise', glad: true }, V.at(.2, 1.4) as [number, number], 3); sc.person('h0', { ...V.HELPERS[0]!, pose: 'carry', load: 'basket', glad: true }, V.at(4.2, 3) as [number, number], 0); sc.person('h1', { ...V.HELPERS[1]!, tool: 'sickle', glad: true }, V.at(-3.8, 2.6) as [number, number], 3); sc.thing('mat', 'mat100', () => V.counted(100), [V.at(.4, 7.6)[0], .05, V.at(.4, 7.6)[1]]); return V.END_VIEW; } },
};
