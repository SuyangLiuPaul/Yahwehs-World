import { t } from '../../../locale.ts';
import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Own, Ref, Run, StageDef, Tag } from '../../field/kit.ts';
import type { P3, Subject } from '../../field/scene.ts';
import { hold, pull, Road, Told } from '../../field/steps.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
import { HOURS, type Hour, type P2 } from './world.ts';

const ref = (v: number): Ref => ({ b: 42, c: 10, v }), READ = 2400, RISE = 1.2247;
const tag = (id: string, at: P3, w: Words): Tag => ({ id, at, text: t(w.en, w.zh, w.ru), strong: true });
const g = ([x, z]: P2, y = 0): P3 => [x, y, z], mix = (a: number, b: number, f: number) => a + (b - a) * f, mut = ([x, z]: P2): [number, number] => [x, z];
const MAN = 'man', SAM = 'samaritan', ASS = 'animal', KEEPER = 'innkeeper';
const then = (T: Told, doing: Words, seen: Words) => () => T.n && T.busy ? seen : doing;
function light(kit: Kit, [ground, look, shade]: Hour) { kit.scene.setGround(ground, look); kit.scene.setShade(shade); }
function set(kit: Kit, hour: Hour, ground: () => ReturnType<typeof V.pass>, wide = true) { const sc = kit.scene; sc.clear(); light(kit, hour); sc.setWays([]); sc.setRain(false); sc.setCountry(wide ? V.country() : []); sc.setStatics(ground()); }
const lies = (kit: Kit, at: P3 = V.LIES, bound: readonly number[] = [0, 0], cloak = false, lift = 0) => { const b = bound.map(f => Math.round(f * 6) / 6); kit.scene.thing(MAN, `lying${b.map(f => f.toFixed(2)).join()}.${cloak}`, () => V.lying(b, cloak), at, lift); };

/** Somebody is led along a road under the finger, ring by ring, at his own pace and never back. The road may climb and fall, and an animal may come after him on a cord. */
function trail(T: Told, who: string, name: Words, pts: readonly P2[], o: { speed?: number; ys?: readonly number[]; height?(x: number, z: number): number; tail?: { id: string; lag: number }; came?(n: number): unknown } = {}) {
    const { kit } = T, sc = kit.scene, road = new Road(pts), ys = o.ys ?? pts.map(() => 0), glass = new Road(pts.map(([x, z], i) => [x - ys[i]! * RISE, z - ys[i]! * RISE])), last = pts.length - 1, mark = (n: number) => road.far[Math.min(n, last)]!;
    let pos = mark(T.n), goal = pos, going = false;
    const behind = (s: number): [number, number] => { const lag = o.tail!.lag, q = s - lag; if (q >= 0) return road.at(q); const [a, b] = pts as [P2, P2], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) / l * q, a[1] + (b[1] - a[1]) / l * q]; };
    const place = () => { const p = sc.at(who); if (!p) return; if (o.height) sc.move(who, [p[0], o.height(p[0], p[2]), p[2]]); const a = o.tail && sc.at(o.tail.id); if (a) { const f = Math.hypot(p[0] - a[0], p[2] - a[2]) || 1, dx = Math.round((p[0] - a[0]) * (1 - 2 / f) * 4) / 4, dz = Math.round((p[2] - a[2]) * (1 - 2 / f) * 4) / 4; sc.thing('cord', `cord${dx},${dz}`, () => V.cord(-dx, -dz), [p[0], 0, p[2]], 1); } };
    const walk = async (from: number, to: number) => {
        let on = true; const speed = o.speed ?? 8, a = o.tail ? Math.max(0, from - o.tail.lag) : 0, b = o.tail ? to - o.tail.lag : 0;
        const all = Promise.all([sc.walk(who, road.way(from, to), speed), o.tail ? sc.walk(o.tail.id, b > 0 ? road.way(a, b) : [behind(to)], speed) : undefined]).then(() => { on = false; });
        while (on && kit.alive()) await sc.tween(150, place); await all; if (kit.alive()) place();
    };
    const go = async () => {
        if (going) return; going = true;
        while (kit.alive() && goal > pos + .01 && T.n < last) {
            const next = mark(T.n + 1), to = Math.min(goal, next); await walk(pos, to); pos = to; if (!kit.alive()) return;
            if (to >= next - .01) { const n = T.n; kit.sound('take', .8); T.did(n, () => o.came?.(n + 1), !o.came); if (n + 1 >= last) break; while (kit.alive() && T.busy) await kit.wait(60); }
        }
        going = false;
    };
    const send = (s: number) => { const top = mark(T.n + 1); let to = Math.max(goal, Math.min(s, mark(T.n + 2))); for (const m of [top, mark(T.n + 2)]) if (Math.abs(to - m) < 1.4) to = m; if (to > goal + .8 || to === top && goal < top) { goal = to; void go(); } };
    /** From a place on the glass to the distance along the real road. */
    const real = (s: number) => { const i = Math.max(1, glass.far.findIndex(f => f >= s - .001)), a = glass.far[i - 1]!, b = glass.far[i]!; return mix(road.far[i - 1]!, road.far[i]!, Math.max(0, Math.min(1, (s - a) / (b - a)))); }, seen = (s: number) => { const i = Math.max(1, road.far.findIndex(f => f >= s - .001)), a = road.far[i - 1]!, b = road.far[i]!; return mix(glass.far[i - 1]!, glass.far[i]!, Math.max(0, Math.min(1, (s - a) / (b - a)))); };
    return {
        start: () => mut(road.at(mark(T.n))), tail: () => behind(mark(T.n)), place,
        own: (): Own | undefined => { const p = sc.at(who); if (!p || T.n >= last) return undefined; const [x, z] = pts[T.n + 1]!; return {
            id: `lead.${who}`, kind: 'lead', name, at: [p[0], p[1] + 2, p[2]], r: 2.7, goal: [x, ys[T.n + 1]! + .3, z],
            move: s => send(real(glass.near(s.ground, seen(pos), Math.min(seen(mark(T.n + 1)) + 5, glass.length)))), once: () => send(mark(T.n + 1)),
            trace: () => [[p[0], p[1] + 1, p[2]] as P3, ...Array.from({ length: 10 }, (_, i): P3 => { const s = mix(pos, mark(T.n + 1), (i + 1) / 10), [a, b] = road.at(s); return [a, (o.height?.(a, b) ?? 0) + .3, b]; })],
        }; },
    };
}
/** Here the player only looks. The passer-by goes his own way as long as the eye goes with him, and stands for a moment where he sees the man. */
function watch(T: Told, who: string, name: Words, pts: readonly P2[], done: () => unknown) {
    const { kit } = T, sc = kit.scene, road = new Road(pts), sees = road.far[V.SEES]!; let pos = 0, goal = 0, going = false, over = false, saw = false;
    const look = () => { const p = sc.at(who); if (p) sc.thing('eye', 'eye', V.eye, [p[0], 5.3, p[2]], 20); };
    const go = async () => {
        if (going || over) return; going = true;
        while (kit.alive() && goal > pos + .2) {
            const to = Math.min(goal, pos + 2, pos < sees ? sees : road.length); let on = true; const w = sc.walk(who, road.way(pos, to), 5.4).then(() => { on = false; }); while (on && kit.alive()) await sc.tween(150, look); await w; if (!kit.alive()) return; pos = to; look();
            if (!saw && pos >= sees - .01) { saw = true; sc.act(who, { pose: 'stand' }, 0); kit.changed(); await kit.wait(1500); if (!kit.alive()) return; kit.sound('knock', .6); }
        }
        going = false; if (pos >= road.length - .1 && !over) { over = true; sc.drop('eye'); T.did(0, done); }
    };
    const send = (s: number) => { const to = s > road.length - 2 ? road.length : s; if (to > goal + .3) { goal = to; void go(); } };
    look();
    return { saw: () => saw, own: (): Own | undefined => { const p = sc.at(who); return over || !p ? undefined : { id: `eye.${who}`, kind: 'pull', name, at: [p[0], 2.2, p[2]], r: 2.8, full: pos / road.length, move: s => send(road.near([s.ground[0] + 2 * RISE, s.ground[1] + 2 * RISE], pos, pos + 7)), once: () => send(road.length),
        trace: () => Array.from({ length: 16 }, (_, i): P3 => { const [x, z] = road.at(mix(pos, road.length, i / 15)); return [x, 2.2, z]; }) }; } };
}

// ── 1 the road down ────────────────────────────────────────────────────────
function down(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [4, 3]), sc = kit.scene; let way: ReturnType<typeof trail>, tale = 0;
    return T.run([
        { ref: ref(30), view: V.DOWN_VIEW, of: 4, task: S.doDown, begin() { set(kit, HOURS.noon, V.hillside); way = trail(T, MAN, S.traveller, V.DOWN, { speed: 9, ys: V.DOWN_Y, height: V.downHeight }); sc.person(MAN, V.TRAVELLER, way.start(), 3); way.place(); }, own: () => way.own(), tags: () => T.n ? [] : [tag('from', [V.DOWN[0]![0] + 4.2, V.DOWN_Y[0]! + 2.6, V.DOWN[0]![1] - 4.2], S.from)] },
        { ref: ref(30), view: V.PASS_VIEW, of: 3, task: () => tale === 2 ? S.didLeave : tale === 1 ? S.didFall : S.doOn, begin() { set(kit, HOURS.late, V.pass); tale = 0;
            way = trail(T, MAN, S.traveller, V.PASS_IN, { speed: 7, came: async n => { if (n < 3) return; tale = 1; kit.changed(); await kit.wait(500); if (!kit.alive()) return; sc.setDim(true); kit.sound('knock', .5); sc.drop(MAN); await kit.wait(READ); if (!kit.alive()) return; lies(kit); light(kit, HOURS.evening); sc.setDim(false); tale = 2; kit.changed(); await kit.wait(READ + 1200); } }); sc.person(MAN, V.TRAVELLER, way.start(), 3); }, own: () => way.own() },
    ], saved);
}

// ── 2 two pass by, and one does not ────────────────────────────────────────
function passers(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [1, 1, 2, 1]), sc = kit.scene; let eyes: ReturnType<typeof watch>, way: ReturnType<typeof trail>;
    const open = () => { set(kit, HOURS.evening, V.pass); lies(kit); }, by = (id: string, who: typeof V.PRIEST, name: Words, near: number) => { open(); const pts = V.passing(near); sc.person(id, who, mut(pts[0]!), 3); eyes = watch(T, id, name, pts, async () => { sc.drop(id); await kit.wait(READ - 200); }); };
    const head = (id: string, w: Words): Tag[] => { const p = sc.at(id); return p ? [tag(id, [p[0], 4.6, p[2]], w)] : []; }, arrive = V.PASS_IN.slice(0, 3);
    const beast = (at: [number, number]) => sc.beast(ASS, { kind: 'saddled' }, at, 2);
    return T.run([
        { ref: ref(31), view: V.PASS_VIEW, of: 1, task: () => T.n ? S.didPass : eyes?.saw() ? S.seen : S.doPriest, begin: () => by('priest', V.PRIEST, S.priest, .8), own: () => eyes.own(), tags: () => T.n ? [] : head('priest', S.priest).map(x => ({ ...x, at: [x.at[0], 6.3, x.at[2]] as P3 })) },
        { ref: ref(32), view: V.PASS_VIEW, of: 1, task: () => T.n ? S.didPass2 : eyes?.saw() ? S.seen : S.doLevite, begin: () => by('levite', V.LEVITE, S.levite, 2.6), own: () => eyes.own(), tags: () => T.n ? [] : head('levite', S.levite).map(x => ({ ...x, at: [x.at[0], 6.3, x.at[2]] as P3 })) },
        { ref: ref(33), view: V.PASS_VIEW, of: 2, task: S.doCome, begin() { open(); way = trail(T, SAM, S.samaritan, arrive, { speed: 6, tail: { id: ASS, lag: 3.9 } }); sc.person(SAM, V.SAMARITAN, way.start(), 3); beast(way.tail()); way.place(); }, own: () => way.own(), tags: () => head(SAM, S.samaritan) },
        { ref: ref(33), view: V.PASS_VIEW, of: 1, task: then(T, S.doTurn, S.didTurn), begin() { open(); const p = mut(arrive.at(-1)!); sc.person(SAM, V.SAMARITAN, p, 0); beast([p[0] - 3.9, p[1] - .3]); },
            pieces: () => [{ id: SAM, at: [V.PASS_IN[2]![0], 2, V.PASS_IN[2]![1]], r: 2.1, name: S.samaritan }], targets: () => [{ id: 'to', at: g(V.BESIDE, .2), r: 2.5, name: S.hurt }, { id: 'on', at: g(V.ON, .2), r: 2.5, name: S.onward }], hint: () => ({ piece: SAM, target: 'to' }), tags: () => T.n ? [] : [tag('on', [V.ON[0] + 1.6, 0, V.ON[1] + 1.6], S.onward)],
            drop(_, to) { const from = V.PASS_IN[2]!; if (to !== 'to') { kit.say(S.notPast, 'no'); kit.sound('knock', .8); void sc.fly(SAM, g(from), 420, .4); return; }
                T.did(0, async () => { const p = sc.at(SAM)!; await sc.walk(SAM, [mut(V.BESIDE)], 8); void p; if (!kit.alive()) return; sc.move(SAM, g(V.BESIDE), 0); sc.act(SAM, { pose: 'kneel' }, 0); kit.sound('chime'); await sc.walk(ASS, [[-1.6, 1.8]], 6); await kit.wait(READ); }); } },
    ], saved);
}

// ── 3 care ─────────────────────────────────────────────────────────────────
function care(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [2, 2, 1]), sc = kit.scene, L = V.LIES; let own: () => Own | undefined;
    const open = (bound: readonly number[], pose: 'kneel' | 'give' = 'kneel') => { set(kit, HOURS.evening, V.pass); lies(kit, L, bound); sc.person(SAM, { ...V.SAMARITAN, pose }, mut(V.KNEELS), 0); sc.beast(ASS, { kind: 'saddled' }, [-5.2, 2.4], 2); };
    const stand = (i: number) => sc.thing(`jar${i}`, `jar${i}`, () => V.jar(i), g(V.JARS[i]!)), names = [S.oil, S.wine];
    function bind() {
        const i = T.n; if (i >= 2) return; let full = 0, over = false; const at = V.BOUND[i]!, show = (f: number) => lies(kit, L, [i ? 1 : f, i ? f : 0]);
        const add = (v: number) => { if (over) return; const was = Math.floor(full * 6); full = Math.min(1, full + v); if (Math.floor(full * 6) !== was) { show(full); kit.sound('cloth', 1.3); } if (full >= 1) { over = true; T.did(i, async () => { show(1); kit.sound('chime', 1 + i * .12); await kit.wait(1300); bind(); }); } };
        own = () => over ? undefined : { id: `bind${i}`, kind: 'pull', name: S.bandage, at, r: 2.2, full, move: s => add(Math.min(.2, Math.abs(s.turned) / (Math.PI * 5))), once: () => add(.34), trace: () => Array.from({ length: 45 }, (_, k): P3 => { const a = k / 44 * Math.PI * 5.4; return [at[0] + Math.cos(a) * 1.7, at[1], at[2] + Math.sin(a) * 1.7]; }) };
    }
    return T.run([
        { ref: ref(34), view: V.CARE_VIEW, of: 2, task: () => T.busy && T.n ? S.didPour : S.doPour, begin() { open([0, 0]); for (const i of [0, 1]) stand(i); if (T.n) sc.thing('wet', `wet${T.n}`, () => V.wet(T.n), V.WOUND); },
            pieces: () => T.left(2).map(i => ({ id: `jar${i}`, at: g(V.JARS[i]!, .8), r: 1.8, name: names[i]! })), targets: () => [{ id: 'wound', at: V.WOUND, r: 2.6, name: S.wounds }], tags: () => [0, 1].map(i => tag(`j${i}`, [V.JARS[i]![0] + 1.4, 0, V.JARS[i]![1] + 1.4], names[i]!)),
            drop(id) { const i = Number(id.at(-1)); T.did(i, async () => { await sc.fly(id, [V.WOUND[0] + .8, 2.3, V.WOUND[2]], 380, .6); if (!kit.alive()) return; sc.thing(id, `pour${i}`, () => V.jar(i, true), [V.WOUND[0] + .8, 2, V.WOUND[2]], 6); kit.sound('water', 1.2); await kit.wait(1300); if (!kit.alive()) return; sc.thing('wet', `wet${T.n}`, () => V.wet(T.n), V.WOUND); await kit.wait(500); if (!kit.alive()) return; sc.thing(id, `jar${i}`, () => V.jar(i), [V.WOUND[0] + .8, 2, V.WOUND[2]]); await sc.fly(id, g(V.JARS[i]!), 480, 1); await kit.wait(300); }); } },
        { ref: ref(34), view: V.CARE_VIEW, of: 2, task: () => T.n ? S.doBind2 : S.doBind, begin() { open([T.n ? 1 : 0, 0]); sc.thing('roll', 'roll', V.roll, [3.6, 0, 7.6]); bind(); }, own: () => own() },
        { ref: ref(34), view: V.CARE_VIEW, of: 1, task: then(T, S.doLift, S.didLift), begin() {
            open([1, 1], 'give'); sc.person(SAM, { ...V.SAMARITAN, pose: 'give' }, mut(V.STANDS), 1); sc.beast(ASS, { kind: 'saddled' }, mut(V.BEAST_AT), 0); lies(kit, L, [1, 1], true); const top: P3 = [V.BEAST_AT[0] + .2, 3, V.BEAST_AT[1]];
            const where = (f: number): P3 => { const up = Math.min(1, f / .7), over = Math.max(0, (f - .4) / .6); return [mix(L[0], top[0], over), mix(L[1], top[1] + .3, up), mix(L[2], top[2], over)]; };
            own = pull({ id: 'lift', name: S.hurt, at: () => { const p = sc.at(MAN) ?? L; return [p[0], p[1] + .7, p[2]]; }, r: 2.5, dir: [-1, -1], far: 7.4, step(f) { lies(kit, where(f), [1, 1], true); sc.act(SAM, { pose: f > .45 ? 'raise' : 'give' }); }, done: () => T.did(0, async () => { sc.drop(MAN); sc.beast(ASS, { kind: 'laden' }, mut(V.BEAST_AT), 0); sc.act(SAM, { pose: 'stand' }, 1); kit.sound('chime'); await kit.wait(READ); }) }); }, own: () => own() },
    ], saved);
}

// ── 4 the inn ──────────────────────────────────────────────────────────────
function inn(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [3, 1, 1, 1]), sc = kit.scene; let way: ReturnType<typeof trail>, own: () => Own | undefined;
    const lamps = () => sc.setFlames([{ x: V.DOOR[0] + .2, y: 2, z: V.DOOR[1] + 1, bare: true }, { x: V.WINDOW[0], y: V.WINDOW[1], z: V.WINDOW[2] + 1.5, bare: true }]);
    const room = () => { set(kit, HOURS.evening, V.room, false); sc.setDim(true); sc.thing('flame', 'flame0', () => V.flame(0), [V.LAMP[0], V.LAMP[1] - .1, V.LAMP[2]], 1); sc.setFlames([{ x: V.LAMP[0] - 2, y: 3, z: V.LAMP[2] + 2, bare: true }]); sc.thing('cup', 'cup', V.cup, [V.TABLE[0] - .7, V.TABLE[1], V.TABLE[2] + .2], 1); };
    const moonAt = (f: number): P3 => { const u = -7 + 14 * f, [x, z] = V.at(u, -6); return [x, 4 + Math.sin(f * Math.PI) * 2.8, z]; };
    return T.run([
        { ref: ref(34), view: V.INN_VIEW, of: 3, task: () => T.n > 1 ? S.doLead2 : S.doLead, begin() { set(kit, HOURS.evening, () => V.innyard(true)); const night = () => { lamps(); sc.setDim(true); }; if (T.n) night(); way = trail(T, SAM, S.samaritan, V.TO_INN, { speed: 3.6, tail: { id: ASS, lag: 4 }, came: async n => { if (n === 1) night(); if (n < 3) return; sc.person(KEEPER, V.INNKEEPER, mut(V.DOOR), 0); sc.act(SAM, { pose: 'give' }, 2); kit.sound('knock'); await kit.wait(1500); } }); sc.person(SAM, V.SAMARITAN, way.start(), 3); sc.beast(ASS, { kind: 'laden' }, way.tail(), 2); way.place(); }, own: () => way.own() },
        { ref: ref(34), view: V.ROOM_VIEW, of: 1, task: S.doLay, begin() { room(); lies(kit, V.CARRIED, [1, 1], true); sc.person(SAM, { ...V.SAMARITAN, pose: 'give' }, [V.CARRIED[0], V.CARRIED[2] - 1.5], 0); },
            pieces: () => [{ id: MAN, at: [V.CARRIED[0], V.CARRIED[1] + .6, V.CARRIED[2]], r: 2.3, name: S.hurt }], targets: () => [{ id: 'bed', at: [V.BED[0], .9, V.BED[2]], r: 2.8, name: S.bed }], mark: () => ({ piece: MAN, target: 'bed' }),
            drop() { T.did(0, async () => { await sc.fly(MAN, V.BED, 480, .8); if (!kit.alive()) return; kit.sound('cloth'); await sc.walk(SAM, [[-4, .4], [-3.6, -2.7], mut(V.SITS)], 9); sc.act(SAM, { pose: 'give' }, 0); await kit.wait(700); }); } },
        { ref: ref(34), view: V.ROOM_VIEW, of: 1, task: S.doDrink, begin() { room(); lies(kit, V.BED, [1, 1], true); sc.person(SAM, { ...V.SAMARITAN, pose: 'give' }, mut(V.SITS), 0); },
            pieces: () => [{ id: 'cup', at: [V.TABLE[0] - .7, V.TABLE[1] + .3, V.TABLE[2] + .2], r: 1.9, name: S.cup }], targets: () => [{ id: 'mouth', at: [V.BED[0] + 1.6, 1.5, V.BED[2]], r: 2.3, name: S.hurt }], mark: () => ({ piece: 'cup', target: 'mouth' }),
            drop() { T.did(0, async () => { await sc.fly('cup', [V.BED[0] + 1.3, 2, V.BED[2] - .2], 420, .6); kit.sound('water', 1.4); await kit.wait(1500); if (!kit.alive()) return; await sc.fly('cup', [V.TABLE[0] - .7, V.TABLE[1], V.TABLE[2] + .2], 520, 1); }); } },
        { ref: ref(34), view: V.ROOM_VIEW, of: 1, task: then(T, S.doWatch, S.didWatch), begin() { room(); lies(kit, V.BED, [1, 1], true); sc.person(SAM, { ...V.SAMARITAN, pose: 'sit' }, mut(V.SITS), 0, .5); sc.thing('moon', 'moon', V.moon, moonAt(0), 2); let beat = 0;
            own = hold({ id: 'lamp', name: S.lamp, at: () => [V.LAMP[0], V.LAMP[1] + .2, V.LAMP[2]], r: 2.3, ms: 6400, step(f) { const m = moonAt(f); sc.move('moon', m); beat++; sc.thing('flame', `flame${beat % 3}`, () => V.flame(beat % 3), [V.LAMP[0], V.LAMP[1] - .1, V.LAMP[2]], 1); }, done: () => T.did(0, async () => { sc.drop('moon'); sc.setFlames([]); sc.drop('flame'); light(kit, HOURS.morning); sc.setDim(false); kit.sound('dove', 1.1); sc.act(SAM, { pose: 'give' }); await kit.wait(READ); }) }); }, own: () => own() },
    ], saved);
}

// ── 5 the next day ─────────────────────────────────────────────────────────
const IDS = ['priest', 'levite', SAM], WHO = [V.PRIEST, V.LEVITE, V.SAMARITAN];
function morning(kit: Kit) { const sc = kit.scene; set(kit, HOURS.morning, () => V.innyard(false)); sc.thing('board', 'board', V.board, [0, 0, 0]); sc.person(KEEPER, V.INNKEEPER, mut(V.KEEPER), 0); sc.person(MAN, { ...V.CARED, pose: 'sit' }, mut(V.RESTS), 0); }
function nextDay(kit: Kit, saved?: unknown): Run {
    const T = new Told(kit, [2, 2, 1]), sc = kit.scene; let way: ReturnType<typeof trail>;
    const onBoard = (n: number): P3 => [V.BOARD[0] - .7 + n * 1.3, V.BOARD[1], V.BOARD[2]], names = [S.priest, S.levite, S.samaritan];
    return T.run([
        { ref: ref(35), view: V.YARD_VIEW, of: 2, task: S.doPay, begin() { morning(kit); sc.person(SAM, { ...V.SAMARITAN, pose: 'give' }, mut(V.PAYS), 3); sc.beast(ASS, { kind: 'saddled' }, [-3.4, .2], 2); sc.thing('purse', 'purse', V.purse, g(V.PURSE)); V.COINS.forEach(([x, z], i) => { const n = T.done.indexOf(i); sc.thing(`coin${i}`, 'coin', V.coin, n < 0 ? [V.PURSE[0] + x, .14, V.PURSE[1] + z] : onBoard(n)); }); },
            pieces: () => T.left(4).map(i => ({ id: `coin${i}`, at: [V.PURSE[0] + V.COINS[i]![0], .2, V.PURSE[1] + V.COINS[i]![1]] as P3, r: 1.1, name: S.denarius })), targets: () => [{ id: 'board', at: V.BOARD, r: 2.6, name: S.innkeeper }], tags: () => [tag(KEEPER, [V.KEEPER[0], 5.1, V.KEEPER[1]], S.innkeeper)],
            drop(id) { const i = Number(id.at(-1)), n = T.n; T.did(i, async () => { await sc.fly(id, onBoard(n), 360, 1); kit.sound('chime', 1.3 + n * .15); await kit.wait(n ? 1100 : 250); }); } },
        { ref: ref(35), view: V.YARD_VIEW, of: 2, task: S.doGo, begin() { morning(kit); for (const n of [0, 1]) sc.thing(`paid${n}`, 'coin', V.coin, onBoard(n)); way = trail(T, SAM, S.samaritan, V.LEAVES, { speed: 6, came: async n => { if (n === 2) { sc.act(KEEPER, { pose: 'raise' }, 0); sc.act(SAM, { pose: 'raise' }, 3); await kit.wait(READ); } } }); sc.person(SAM, V.SAMARITAN, way.start(), 1); sc.beast(ASS, { kind: 'saddled' }, [-6.4, .4], 0); }, own: () => way.own(), tags: () => [tag(KEEPER, [V.KEEPER[0], 5.1, V.KEEPER[1]], S.innkeeper)] },
        { get ref() { return ref(T.at === 2 && T.n ? 37 : 36); }, view: V.THREE_VIEW, of: 1, task: then(T, S.doAsk, S.didAsk), begin() { set(kit, HOURS.late, V.pass); V.THREE.forEach((p, i) => sc.person(IDS[i]!, WHO[i]!, mut(p), i === 2 ? 0 : 3)); sc.thing('sign', 'sign', V.sign, V.SIGN); },
            pieces: () => [{ id: 'sign', at: [V.SIGN[0], 1.2, V.SIGN[2]], r: 2.1, name: S.neighbour }], targets: () => V.THREE.map((p, i) => ({ id: IDS[i]!, at: g(p, 1.8), r: 2.9, name: names[i]! })), hint: () => ({ piece: 'sign', target: SAM }),
            tags: () => [...V.THREE.map((p, i) => tag(IDS[i]!, [p[0], 4.7, p[1]], names[i]!)), ...(T.n ? [] : [tag('sign', [V.SIGN[0] + 1.2, 0, V.SIGN[2] + 1.2], S.neighbour)])],
            drop(_, to) { if (to !== SAM) { kit.say(S.notHe, 'no'); kit.sound('knock', .8); void sc.fly('sign', V.SIGN, 420, 1); return; }
                const [x, z] = V.THREE[2]!; T.did(0, async () => { await sc.fly('sign', [x + 1.9, 0, z + 1.9], 420, 1); if (!kit.alive()) return; kit.sound('chime'); sc.act(SAM, { glad: true }); sc.person(MAN, V.CARED, [x - 2.1, z + 1.1], 0); await kit.wait(READ + 1400); }); } },
    ], saved);
}

const stage = (n: 1 | 2 | 3 | 4 | 5, v: number, make: StageDef['make']): StageDef => ({ id: `p${n}`, ref: ref(v), title: S[`t${n}`], lead: S[`lead${n}`], says: S[`says${n}`], likely: S[`likely${n}`], ours: S[`ours${n}`], make });
export const samaritan: GameSpec = {
    id: 'samaritan', book: 'Luke', title: S.title, chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST,
    stages: [stage(1, 30, down), stage(2, 33, passers), stage(3, 34, care), stage(4, 34, inn), stage(5, 36, nextDay)],
    title_(kit): Subject { const sc = kit.scene; set(kit, HOURS.evening, () => V.innyard(true)); sc.person(SAM, V.SAMARITAN, [.4, 5], 3); sc.beast(ASS, { kind: 'laden' }, [-3.6, 5.2], 2); sc.thing('cord', 'cordt', () => V.cord(-2, .2), [.4, 0, 5], 1); return V.INN_VIEW; },
    finish: { title: S.done, line: S.end, ref: ref(37), draw(kit) { const sc = kit.scene; morning(kit); sc.act(MAN, { glad: true }); sc.act(KEEPER, { glad: true }); for (const n of [0, 1]) sc.thing(`paid${n}`, 'coin', V.coin, [V.BOARD[0] - .7 + n * 1.3, V.BOARD[1], V.BOARD[2]]); sc.person(SAM, { ...V.SAMARITAN, pose: 'raise', glad: true }, [-1.6, 4.4], 3); sc.beast(ASS, { kind: 'saddled' }, [-4.6, 3.2], 0); return V.END_VIEW; } },
};
