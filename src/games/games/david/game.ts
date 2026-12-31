import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Piece, Ref, Run, StageDef, Tag } from '../../field/kit.ts';
import type { P3, Subject } from '../../field/scene.ts';
import { Road, Told, hold, lead, rub, swing } from '../../field/steps.ts';
import { spin } from '../../field/wild.ts';
import { t } from '../../../locale.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
const words = (w: Words) => t(w.en, w.zh, w.ru), ref = (v: number): Ref => ({ b: 9, c: 17, v }), P = (p: readonly [number, number], y = 0): P3 => [p[0], y, p[1]];
const names = (kit: Kit, who: [string, Words, number?][]): Tag[] => who.flatMap(([id, w, h]) => { const p = kit.scene.at(id); return p ? [{ id: `n.${id}`, at: [p[0], h ?? 4.7, p[2]] as P3, text: words(w) }] : []; });
const valley = (kit: Kit) => { const sc = kit.scene; sc.setGround(V.VALE, V.LOOK); sc.setWays(V.VALLEY_WAY, V.BROOK, true); sc.setCountry([]); sc.setStatics(V.valley()); };
const lines = (kit: Kit) => { V.ISRAEL.forEach((p, i) => kit.scene.person(`i${i}`, V.MEN[i]!, p, 2)); V.PHILISTIA.forEach((p, i) => kit.scene.person(`f${i}`, V.FOE, p, 0)); };
const gone = (kit: Kit, ...ids: string[]) => ids.forEach(id => kit.scene.drop(id));

/** Stage 1, 17:17-23: the load, the road, the keeper of the supplies, the three brothers. */
function one(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [11, 3, 1, 2, 3, 1]), LOAD = { ...V.DAVID, load: 'bundle' as const };
    const pack = () => sc.thing('pack', `pack${T.n}`, () => V.packBoxes(T.n), P(V.HOME.pack));
    const lay = () => { if (!T.has(0)) sc.thing('sack', 'sack1', () => V.packBoxes(1).slice(2), P(V.HOME.sack)); for (let i = 0; i < 5; i++) { if (!T.has(1 + i)) sc.thing(`l${i}`, 'loaf', () => [...V.loafBoxes(), ...spin(V.loafBoxes(), 1.5, -.5)], P(V.HOME.loaves[i]!, .1)); if (T.n >= 6 && !T.has(6 + i)) sc.thing(`c${i}`, 'cheese', () => [...V.cheeseBoxes(), ...spin(V.cheeseBoxes(), 1.5, -.5)], P(V.HOME.cheese[i]!, .1)); } };
    const put = (i: number, id: string) => T.did(i, async () => { kit.sound('cloth'); await sc.fly(id, P(V.HOME.pack, .6), 380, 2.6); if (!kit.alive()) return; sc.drop(id); pack(); if (T.n === 6) lay(); }, true);
    const camp = new Road(V.CAMP_ROAD), front = new Road(V.LINE_ROAD), go = lead(T, 'david', S.david, camp), run = lead(T, 'david', S.david, front, { speed: 11 });
    const inCamp = (at: [number, number], load: boolean) => { gone(kit, 'jesse', 'pack', 'sack'); valley(kit); lines(kit); V.BROTHER_AT.forEach((p, i) => sc.person(`b${i}`, V.BROTHERS[i]!, p, 2)); V.ISRAEL.forEach((_, i) => sc.drop(`i${i}`)); sc.person('keeper', V.KEEPER, V.KEEPER_AT, 0); sc.beast('ass', { kind: 'ass', load: 2 }, V.at(8.4, 57), 2); sc.person('m0', V.MEN[1]!, V.at(8.6, 48.6), 1); sc.person('david', load ? LOAD : V.DAVID, at, 2); };
    const people = () => names(kit, [['david', S.david], ['keeper', S.keeper]]);
    return T.run([
        { ref: ref(17), view: V.HOME_VIEW, of: 11, task: () => !T.has(0) ? S.doSack : T.n < 6 ? S.doLoaves : S.doCheese,
            begin() { sc.setGround(V.VALE, V.LOOK); sc.setWays(V.HOME_WAY); sc.setCountry([]); sc.setStatics(V.home()); sc.person('jesse', V.JESSE, V.HOME.jesse, 0); sc.person('david', V.DAVID, V.HOME.david, 3); pack(); lay(); },
            pieces: () => { const out: Piece[] = []; if (!T.has(0)) return [{ id: 'sack', at: P(V.HOME.sack, 1), r: 1.7, name: S.sack }]; for (let i = 0; i < 5; i++) if (T.n < 6 ? !T.has(1 + i) : !T.has(6 + i) && sc.has(`c${i}`)) { const p = T.n < 6 ? V.HOME.loaves[i]! : V.HOME.cheese[i]!; out.push({ id: `${T.n < 6 ? 'l' : 'c'}${i}`, at: [p[0] + .8, .5, p[1] - .2], r: 1.7, name: T.n < 6 ? S.loaves : S.cheeses, tap: true }); } return out; },
            targets: () => [{ id: 'pack', at: P(V.HOME.pack, .4), r: 2.6, name: S.pack }], tap: id => put((id[0] === 'l' ? 1 : 6) + Number(id[1]), id), drop: id => put(0, id),
            tags: () => [...names(kit, [['jesse', S.jesse], ['david', S.david]]), ...(T.n ? [{ id: 'n.count', at: P(V.HOME.pack, 4), text: T.n < 6 || T.n === 6 && !sc.has('c0') ? `${words(S.nLoaf)} ${(T.n - 1) * 2} / 10` : `${words(S.nCheese)} ${(T.n - 6) * 2} / 10`, strong: true }] : [])] },
        { ref: ref(20), view: V.CAMP_VIEW, of: 3, task: S.doRoad, begin() { inCamp(go.start(), true); }, own: go.own, tags: people },
        { ref: ref(22), view: V.CAMP_VIEW, of: 1, task: S.doKeep, begin() { inCamp(V.CAMP_ROAD.at(-1)!, false); sc.act('david', { pose: 'give' }, 1); const [x, z] = V.CAMP_ROAD.at(-1)!; sc.thing('load', 'load', V.bundleBoxes, [x + 1.5, .2, z + 1.9]); },
            pieces: () => { const p = sc.at('load'); return p ? [{ id: 'load', at: [p[0], 1, p[2]], r: 1.8, name: S.load }] : []; }, targets: () => [{ id: 'keeper', at: P(V.KEEPER_AT, 1.8), r: 2.4, name: S.keeper }], tags: people,
            drop() { T.did(0, async () => { kit.sound('stone'); await sc.fly('load', [V.KEEPER_AT[0] + 1.8, .1, V.KEEPER_AT[1] + .4], 420); if (kit.alive()) { sc.act('keeper', { pose: 'give' }); sc.act('david', { pose: 'stand' }); await kit.wait(500); } }); } },
        { ref: ref(22), view: V.LINE_VIEW, of: 2, task: S.doLine, begin() { inCamp(run.start(), false); }, own: run.own, tags: () => names(kit, [['david', S.david], ...S.brothers.map((w, i): [string, Words] => [`b${i}`, w])]) },
        { ref: ref(22), view: V.LINE_VIEW, of: 3, task: S.doGreet, begin() { inCamp(V.LINE_ROAD.at(-1)!, false); for (const i of T.done) sc.act(`b${i}`, { pose: 'raise' }, 0); },
            pieces: () => T.left(3).map(i => ({ id: `b${i}`, at: P(V.BROTHER_AT[i]!, 2.2), r: 2, name: S.brothers[i]!, tap: true })), tags: () => names(kit, [['david', S.david], ...S.brothers.map((w, i): [string, Words] => [`b${i}`, w])]),
            tap: id => { const i = Number(id[1]), [x, z] = V.BROTHER_AT[i]!; T.did(i, async () => { await sc.walk('david', [[x + 1.9, z + 1.7]], 10); if (!kit.alive()) return; kit.sound('take'); kit.say(S.greeted, 'ok'); sc.act('david', { pose: 'raise' }, 2); sc.act(`b${i}`, { pose: 'raise' }, 0); await kit.wait(700); if (kit.alive()) sc.act('david', { pose: 'stand' }); }); } },
        { ref: ref(23), view: V.VALLEY_VIEW, of: 1, task: S.doGiant, begin() { inCamp(V.at(0, 24.6), false); sc.person('goliath', V.GOLIATH, V.GOLIATH_FAR, 0); void sc.walk('goliath', [V.GOLIATH_COME], 3.4); }, pieces: () => { const p = sc.at('goliath'); return p ? [{ id: 'goliath', at: [p[0], 3.6, p[2]], r: 3, name: S.goliath, tap: true }] : []; },
            tags: () => T.n ? names(kit, [['goliath', S.goliath, 7.6]]) : [], tap() { T.did(0, async () => { kit.sound('stone', .6); sc.act('goliath', { pose: 'raise' }, 0); kit.say(S.giant); await kit.wait(2600); }); } },
    ], saved);
}

/** Stage 2, 17:34-37: what David tells Saul of the lion and the bear. */
function two(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [3, 1, 3, 3, 1, 3, 5]), HELD = { ...V.DAVID, tool: undefined, pose: 'give' as const, load: undefined }, FREE = { ...V.DAVID, tool: 'staff' as const };
    const land = () => { sc.setGround(V.PASTURE, V.LOOK); sc.setWays([[V.at(-50, 30), V.at(-14, 24), V.at(10, 22), V.at(50, 32)]]); sc.setCountry([]); sc.setStatics(V.pasture()); };
    const flock = (gone_: number[] = []) => V.FLOCK.forEach((p, i) => { if (!gone_.includes(i)) sc.beast(`s${i}`, { kind: 'sheep', scale: .9 }, p, i % 4); else sc.drop(`s${i}`); });
    const mouth = (beast: string, run: [number, number][], n: number) => { const [x, z] = run[n]!; sc.beast(beast, { kind: beast }, [x, z], 3); hang(x, z); }, hang = (x: number, z: number) => sc.thing('lamb', 'lamb', () => V.lambBoxes(), [x + .4, 1.6, z + 3.4]);
    const flee = (beast: string, to: [number, number]) => { const p = sc.at(beast); if (!p) return Promise.resolve(); hang(p[0], p[2]); sc.drop('lamb'); return sc.walk(beast, [to], 13).then(() => { if (kit.alive()) { sc.beast(beast, { kind: beast }, to, 3); hang(...to); } }); };
    const off = (beast: string) => sc.walk(beast, [V.at(-30, -16)], 14).then(() => { if (kit.alive()) sc.drop(beast); });
    const lionRoad = new Road(V.LION_ROAD), bearRoad = new Road(V.BEAR_ROAD), home1 = new Road(V.BACK), home2 = new Road(V.BEAR_BACK);
    const a = lead(T, 'david', S.david, lionRoad, { speed: 12, came: n => n < 3 ? flee('lion', V.LION_RUN[n]!) : undefined }), b = lead(T, 'david', S.david, home1, { came: arrive }), c = lead(T, 'david', S.david, bearRoad, { speed: 12, came: n => n < 3 ? flee('bear', V.BEAR_RUN[n]!) : undefined }), d = lead(T, 'david', S.david, home2, { came: arrive });
    async function arrive(n: number) { if (n < 3) return; kit.sound('stone'); kit.say(S.safe2, 'ok'); sc.act('david', { wear: ['band', 'sash'] }); const [x, z] = V.SHEPHERD; sc.thing('lamb', 'lamb', () => V.lambBoxes(), [x - 1.6, 0, z + 1]); await kit.wait(900); if (kit.alive()) sc.drop('lamb'); }
    const carry = { ...V.DAVID, wear: ['band', 'sash', 'lamb'], pose: 'give' as const }; let grip: ReturnType<typeof hold>;
    const david = () => names(kit, [['david', S.david]]);
    return T.run([
        { ref: ref(34), view: V.PASTURE_VIEW, of: 3, task: S.doLion, begin() { land(); flock([4]); sc.person('david', FREE, a.start(), 1); mouth('lion', V.LION_RUN, Math.min(2, T.n)); }, own: a.own, tags: () => [...david(), ...names(kit, [['lion', S.lion, 3.8]])] },
        { ref: ref(35), view: V.PASTURE_VIEW, of: 1, task: S.doMouth, begin() { land(); flock([4]); sc.person('david', HELD, V.LION_ROAD.at(-1)!, 1); mouth('lion', V.LION_RUN, 2); },
            pieces: () => { const p = sc.at('lamb'); return p ? [{ id: 'lamb', at: [p[0], p[1] + .6, p[2]], r: 1.7, name: S.lamb }] : []; }, targets: () => [{ id: 'david', at: P(V.LION_ROAD.at(-1)!, 2), r: 2.3, name: S.david }], tags: () => [...david(), ...names(kit, [['lion', S.lion, 3.8]])],
            drop() { T.did(0, async () => { const p = V.LION_ROAD.at(-1)!; kit.sound('cloth'); await sc.fly('lamb', [p[0] + .7, 1.8, p[1] + .7], 380); if (!kit.alive()) return; sc.drop('lamb'); sc.act('david', carry); await off('lion'); }); } },
        { ref: ref(35), view: V.PASTURE_VIEW, of: 3, task: S.doBack, begin() { land(); flock([4]); gone(kit, 'lion'); sc.person('david', carry, b.start(), 0); }, own: b.own, tags: david },
        { ref: ref(34), view: V.PASTURE_VIEW, of: 3, task: S.doBear, begin() { land(); flock([0]); gone(kit, 'lion'); sc.person('david', FREE, c.start(), 1); mouth('bear', V.BEAR_RUN, Math.min(2, T.n)); }, own: c.own, tags: () => [...david(), ...names(kit, [['bear', S.bear, 4.2]])] },
        { ref: ref(35), view: V.PASTURE_VIEW, of: 1, task: S.doGrip, begin() {
            land(); flock([0]); const [x, z] = V.BEAR_RUN[2]!; mouth('bear', V.BEAR_RUN, 2); sc.person('david', { ...V.DAVID, pose: 'strike' }, [x + 3.4, z - 1.4], 1);
            grip = hold({ id: 'grip', name: S.gripTag, at: () => [x + 1.4, 2, z + .6], r: 3.2, ms: 3000, begin() { kit.sound('knock'); }, step(f) { const o = Math.sin(f * 40) * .3; sc.move('bear', [x + o, 0, z - o]); sc.move('david', [x + 3.4 + o, 0, z - 1.4 - o]); },
                done() { T.did(0, async () => { const q = sc.at('david')!; kit.sound('sheep'); await sc.fly('lamb', [q[0] + .7, 1.8, q[2] + .7], 420); if (!kit.alive()) return; sc.drop('lamb'); sc.act('david', carry); await off('bear'); }); } });
        }, own: () => grip(), tags: david },
        { ref: ref(37), view: V.PASTURE_VIEW, of: 3, task: S.doBack, begin() { land(); flock([0]); gone(kit, 'bear', 'lamb'); sc.person('david', carry, d.start(), 0); }, own: d.own, tags: david },
        { ref: ref(37), view: V.PASTURE_VIEW, of: 5, task: S.doCount, begin() { land(); gone(kit, 'bear', 'lamb'); sc.person('david', FREE, V.SHEPHERD, 0); V.FLOCK.forEach((p, i) => sc.beast(`s${i}`, { kind: 'sheep', scale: .9 }, i < 5 && !T.has(i) ? V.STRAY[i]! : p, i % 4)); },
            pieces: () => T.left(5).map(i => ({ id: `s${i}`, at: P(V.STRAY[i]!, 1), r: 1.8, name: S.sheep, tap: true })), tap: id => { const i = Number(id[1]); T.did(i, async () => { kit.sound('take', 1.2); await sc.walk(id, [V.FLOCK[i]!], 11); }, true); }, tags: david },
    ], saved);
}

/** Stage 3, 17:38-40: what he puts on and takes off again, and what he takes. */
const ARMS = ['tunic', 'helmet', 'mail', 'sword'] as const, GEAR = ['staff', 'bag', 'sling'] as const;
const MAKE = { tunic: V.tunicBoxes, helmet: V.helmetBoxes, mail: V.mailBoxes, sword: V.swordBoxes, staff: V.staffBoxes, bag: () => V.bagBoxes(), sling: V.slingBoxes };
function three(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [3, 1, 1, 4, 3, 2]), R = V.ROOM, [dx, dz] = R.david;
    const worn = (n: number) => { const w: string[] = ARMS.slice(0, n); return { ...V.DAVID, wear: w.includes('helmet') ? w : w.length ? ['band', ...w] : ['band', 'sash'] }; };
    const room = () => { sc.setGround(V.VALE, V.LOOK); sc.setWays([[V.at(-3, 16), V.at(-3, 24), V.at(-10, 34), V.at(-34, 48)]]); sc.setCountry([]); sc.setStatics(V.room()); sc.person('saul', V.SAUL, R.saul, 0); sc.person('bearer', V.MEN[2]!, R.bearer, 3); };
    const stand = (from: number) => ARMS.forEach((k, i) => i >= from ? sc.thing(k, k, MAKE[k], P(R.laid[i]!, .06)) : sc.drop(k));
    const gear = (from: number) => GEAR.forEach((k, i) => i >= from ? sc.thing(k, k, MAKE[k], P(R.shep[i]!, .06)) : sc.drop(k));
    const shepherd = (n: number) => ({ ...V.DAVID, wear: n > 1 ? ['band', 'sash', 'bag'] : ['band', 'sash'], tool: n > 0 ? 'staff' as const : undefined });
    const who = () => names(kit, [['david', S.david], ['saul', S.saul, 5.4]]), target = () => [{ id: 'david', at: P(R.david, 2), r: 2.5, name: S.david }];
    const go = lead(T, 'david', S.david, new Road(V.TRY_ROAD), { speed: 2, async came() { kit.sound('stone', .7); kit.say(S.cannot); await kit.wait(1800); } }), out = lead(T, 'david', S.david, new Road(V.OUT_ROAD));
    const dress = (i: number) => T.did(i === 3 ? 0 : i, async () => { const k = ARMS[i]!; await sc.fly(k, [dx, k === 'helmet' ? 3.4 : 1.6, dz], 380, 1.4); if (!kit.alive()) return; sc.drop(k); kit.sound(k === 'tunic' ? 'cloth' : 'stone'); sc.act('david', worn(i + 1)); await kit.wait(260); });
    return T.run([
        { ref: ref(38), view: V.ROOM_VIEW, of: 3, task: () => [S.putTunic, S.putHelmet, S.putMail][T.n] ?? S.putMail, begin() { room(); stand(T.n); sc.person('david', worn(T.n), R.david, 0); }, tags: who, targets: target,
            pieces: () => [0, 1, 2, 3].filter(i => i >= T.n).map(i => ({ id: ARMS[i]!, at: P(R.laid[i]!, .7), r: 1.5, name: S[ARMS[i]!] })), refuse: id => id === ARMS[T.n] ? undefined : [S.putTunic, S.putHelmet, S.putMail][T.n], drop: id => dress(ARMS.indexOf(id as 'tunic')) },
        { ref: ref(39), view: V.ROOM_VIEW, of: 1, task: S.putSword, begin() { room(); stand(3); sc.person('david', worn(3), R.david, 0); }, tags: who, targets: target, pieces: () => [{ id: 'sword', at: P(R.laid[3]!, .6), r: 1.8, name: S.sword }], drop: () => dress(3) },
        { ref: ref(39), view: V.ROOM_VIEW, of: 1, task: S.tryWalk, begin() { room(); stand(4); sc.person('david', worn(4), R.david, 0); }, own: go.own, tags: who },
        { ref: ref(39), view: V.ROOM_VIEW, of: 4, task: S.doOff, begin() { room(); const [x, z] = V.TRY_ROAD[1]!; sc.person('david', worn(4 - T.n), [x, z], 0); for (let i = 3; i > 3 - T.n; i--) sc.thing(ARMS[i]!, ARMS[i]!, MAKE[ARMS[i]!], P(R.back[i]!, .06)); }, tags: who,
            pieces: () => [{ id: 'david', at: P(V.TRY_ROAD[1]!, 2), r: 2.4, name: S.david, tap: true }], tap() { const i = 3 - T.n, k = ARMS[i]!, [x, z] = V.TRY_ROAD[1]!; T.did(3 - i, async () => { sc.act('david', worn(i)); sc.thing(k, k, MAKE[k], [x, 2, z]); await sc.fly(k, P(R.back[i]!, .06), 420, 1.6); if (kit.alive()) kit.sound(k === 'tunic' ? 'cloth' : 'stone', .9); }); } },
        { ref: ref(40), view: V.ROOM_VIEW, of: 3, task: S.doGear, begin() { room(); ARMS.forEach((k, i) => sc.thing(k, k, MAKE[k], P(R.back[i]!, .06))); gear(T.n); sc.person('david', shepherd(T.n), R.david, 0); }, tags: who, targets: target,
            pieces: () => [0, 1, 2].filter(i => i >= T.n).map(i => ({ id: GEAR[i]!, at: P(R.shep[i]!, .5), r: 1.7, name: S[GEAR[i]!] })), refuse: id => id === GEAR[T.n] ? undefined : S.gearFirst[T.n], drop: id => { const i = GEAR.indexOf(id as 'staff'); T.did(i, async () => { await sc.fly(id, [dx, 1.6, dz], 360, 1.4); if (!kit.alive()) return; sc.drop(id); kit.sound('cloth'); sc.act('david', shepherd(i + 1)); }); } },
        { ref: ref(40), view: V.OUT_VIEW, of: 2, task: S.doOut, begin() { room(); gear(3); ARMS.forEach((k, i) => sc.thing(k, k, MAKE[k], P(R.back[i]!, .06))); sc.person('david', V.GEAR, out.start(), 0); }, own: out.own, tags: who },
    ], saved);
}

/** Stage 4, 17:40: the brook. A stone is taken out, rubbed clean, looked at, and kept or put back. */
function four(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [5, 2]); let on: number | undefined, clean = false, wash: ReturnType<typeof rub> | undefined, moving = false; const tried = new Set<number>(), [sx, sz] = V.SLAB, SLAB: P3 = [sx, .9, sz];
    const smooth = V.STONES.flatMap((s, i) => s.smooth ? [i] : []), done = () => T.done.map(n => smooth[n]!), land = () => { sc.setGround(V.VALE, V.LOOK); sc.setWays([[V.at(-34, 34), V.at(-6, 18), V.at(-3, 12), V.at(1, -4), V.at(4, -30)]], V.STREAM_NEAR, true); sc.setCountry([]); sc.setStatics(V.brookside()); };
    const lay = () => V.STONES.forEach((s, i) => { if (!done().includes(i) && i !== on) sc.thing(`w${i}`, tried.has(i) ? `r${i}` : `w${i}`, () => tried.has(i) ? V.stoneBoxes(false, 1) : V.wetBoxes(i), P(s.at, -.1)); });
    const bag = () => sc.thing('bag', `bag${T.n}`, () => V.bagBoxes(T.n), P(V.BAG_AT, .1));
    const take = (i: number) => { if (moving || on !== undefined) { kit.say(S.oneAt); return; } moving = true; kit.changed(); void (async () => {
        const [x, z] = V.STONES[i]!.at; await sc.walk('david', [[x - 1.6, z + .8]], 9); if (!kit.alive()) return; sc.act('david', { pose: 'bend' }, 3); kit.sound('water'); await kit.wait(260); if (!kit.alive()) return;
        sc.act('david', { pose: 'stand' }); await sc.fly(`w${i}`, SLAB, 420); if (!kit.alive()) return; sc.drop(`w${i}`); on = i; clean = false; dirt(0); wash = rub({ id: `rub${i}`, name: S.slab, at: [sx, 1.6, sz], r: 2.2, step(f) { dirt(f); kit.sound('cloth', 1.3); }, done() { clean = true; dirt(1); kit.sound(V.STONES[i]!.smooth ? 'take' : 'knock'); kit.changed(); } });
        void sc.walk('david', [V.DAVID_BROOK], 9).then(() => { if (kit.alive()) sc.act('david', {}, 3); }); moving = false; kit.changed();
    })(); };
    const dirt = (f: number) => sc.thing('stone', `st${V.STONES[on!]!.smooth ? 1 : 0}.${Math.round(f * 4)}`, () => V.stoneBoxes(V.STONES[on!]!.smooth, f), SLAB, 1);
    const put = (target: string) => { const i = on!; if (target === 'bag') { T.did(smooth.indexOf(i), async () => { on = undefined; await sc.fly('stone', P(V.BAG_AT, 1.4), 380); if (!kit.alive()) return; sc.drop('stone'); kit.sound('stone', 1.2); bag(); }); return; }
        moving = true; tried.add(i); on = undefined; kit.changed(); void sc.fly('stone', P(V.STONES[i]!.at, -.1), 420).then(() => { if (!kit.alive()) return; sc.drop('stone'); kit.sound('water'); lay(); moving = false; kit.changed(); }); };
    const over = lead(T, 'david', S.david, new Road(V.OVER_ROAD));
    return T.run([
        { ref: ref(40), view: V.BROOK_VIEW, of: 5, task: () => on === undefined ? S.doPick : !clean ? S.doRub : V.STONES[on]!.smooth ? S.doBag : S.doRough, begin() { land(); lay(); bag(); sc.person('david', { ...V.GEAR, wear: ['band', 'sash'] }, V.DAVID_BROOK, 3); },
            pieces: () => on !== undefined ? clean ? [{ id: 'stone', at: [sx, 1.6, sz], r: 1.7, name: V.STONES[on]!.smooth ? S.smooth : S.rough }] : [] : moving ? [] : V.STONES.flatMap((s, i) => done().includes(i) || tried.has(i) ? [] : [{ id: `w${i}`, at: P(s.at, .4), r: 1.35, name: S.wet, tap: true }]),
            targets: () => on === undefined ? [] : V.STONES[on]!.smooth ? [{ id: 'bag', at: P(V.BAG_AT, .8), r: 1.8, name: S.bag }] : [{ id: 'brook', at: P(V.STONES[on]!.at, .2), r: 2.4, name: S.brook }],
            own: () => on !== undefined && !clean ? wash?.() : undefined, tap: id => take(Number(id.slice(1))), drop: (_, target) => put(target), tags: () => [...names(kit, [['david', S.david]]), { id: 'n.bag', at: P(V.BAG_AT, 2.6), text: `${T.n} / 5`, strong: true }],
            hint: () => moving ? undefined : on === undefined ? { piece: `w${smooth.find(i => !done().includes(i))}` } : !clean ? { own: true } : { piece: 'stone', target: V.STONES[on]!.smooth ? 'bag' : 'brook' } },
        { ref: ref(40), view: V.BROOK_VIEW, of: 2, task: S.doMeet, begin() { land(); lay(); gone(kit, 'bag', 'stone'); sc.person('david', V.GEAR, over.start(), 1); }, own: over.own, tags: () => names(kit, [['david', S.david]]) },
    ], saved);
}

/** Stage 5, 17:45-49. */
function five(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit, [3, 1, 1, 2, 2]), G = V.GOLIATH_COME, at = V.THROW_ROAD[0]!; let gold = false, speak: ReturnType<typeof hold>, sling: ReturnType<typeof swing>;
    const field = (d: [number, number], g: [number, number]) => { valley(kit); lines(kit); sc.person('goliath', V.GOLIATH, g, 0); sc.person('bearer', V.BEARER, [g[0] - 1.6 + (V.BEARER_COME[0] - G[0]), g[1] + (V.BEARER_COME[1] - G[1])], 0); sc.person('david', V.GEAR, d, 2); };
    const both = () => names(kit, [['david', S.david], ['goliath', S.goliath, 7.8]]);
    const arms: [string, Words, Words, P3][] = [['sword', S.sword, S.hasSword, [-1.3, 2.2, 1]], ['spear', S.spear, S.hasSpear, [1.8, 7.4, -1.8]], ['javelin', S.javelin, S.hasJavelin, [-1.3, 5.7, -1.2]]];
    const say = (i: 0 | 1) => hold({ id: `say${i}`, name: S.david, at: () => P(at, 2), r: 3, ms: 5200, begin() { sc.act('david', { pose: 'raise' }, 2); }, end() { sc.act('david', { pose: 'stand' }, 2); }, done() { T.did(0, async () => { kit.sound('chime'); await kit.wait(700); }); } });
    const go = lead(T, 'david', S.david, new Road(V.THROW_ROAD), { speed: 13, async came(n) { await sc.walk('goliath', [n === 1 ? V.GOLIATH_MID : V.GOLIATH_LAST], 6); } });
    const show = (a: number) => { const k = ((Math.round(a / Math.PI * 12) % 24) + 24) % 24; const p = V.slingAt(k / 24 * Math.PI * 2); sc.thing('cord', `cord${k}`, () => V.cordBoxes(k), [V.DAVID_THROW[0], 4.6, V.DAVID_THROW[1]], 2); sc.thing('pouch', 'pouch', () => V.pouchBoxes(true), p, 2); };
    const ready = () => { sc.act('david', { pose: 'raise', tool: undefined }, 2); show(Math.PI * .9); };
    const fall = async () => {
        sc.thing('pouch', 'pouch0', () => V.pouchBoxes(false), V.slingAt(-.8), 2); sc.thing('pebble', 'pebble', V.pebbleBoxes, V.slingAt(-.8), 2); kit.sound('cloth', 2); const [gx, gz] = V.GOLIATH_LAST; await sc.fly('pebble', [gx + .4, 6, gz + .4], 340, .6); if (!kit.alive()) return; gone(kit, 'pebble', 'cord', 'pouch'); sc.act('david', { pose: 'stand' });
        for (let i = 0; i < 4; i++) { gone(kit, 'goliath'); sc.thing('fallen', `fall${i}`, () => V.falling(i), P(V.GOLIATH_LAST)); if (i === 3) { kit.sound('stone', .7); sc.puff([gx, .4, gz + 3]); sc.puff([gx + 2, .4, gz + 5]); } await kit.wait(i === 3 ? 700 : 260); if (!kit.alive()) return; }
        kit.say(S.fell, 'ok'); void sc.walk('bearer', [V.at(-8, -26)], 9); V.PHILISTIA.forEach((_, i) => void sc.walk(`f${i}`, [V.at(-12 + i * 5, -34)], 8)); V.ISRAEL.forEach((_, i) => sc.act(`i${i}`, { pose: 'raise' }, 2)); await kit.wait(2600);
    };
    return T.run([
        { ref: ref(45), view: V.VALLEY_VIEW, of: 3, task: S.doArms, begin() { field(at, G); }, tags: both, pieces: () => T.left(3).map(i => ({ id: `a${i}`, at: [G[0] + arms[i]![3][0], arms[i]![3][1], G[1] + arms[i]![3][2]], r: 1.25, name: arms[i]![1], tap: true })), tap: id => { const i = Number(id[1]); T.did(i, async () => { kit.sound('stone', .8 + i * .1); kit.say(arms[i]![2]); await kit.wait(900); }); } },
        { ref: ref(45), view: V.VALLEY_VIEW, of: 1, task: S.doName, begin() { field(at, G); speak = say(0); }, tags: both, own: () => speak() },
        { ref: ref(47), view: V.VALLEY_VIEW, of: 1, task: S.doBattle, begin() { field(at, G); speak = say(1); }, tags: both, own: () => speak() },
        { ref: ref(48), view: V.THROW_VIEW, of: 2, task: S.doRun, begin() { field(go.start(), T.n ? V.GOLIATH_MID : G); }, tags: both, own: go.own },
        { ref: ref(49), view: V.THROW_VIEW, of: 2, task: () => T.n > 1 ? S.fell : T.n === 0 ? S.doStone : sling?.()?.ready ? S.nowSwing : S.doSwing, begin() {
            field(V.DAVID_THROW, V.GOLIATH_LAST); sling = swing(kit, { id: 'sling', name: S.sling, at: () => [V.DAVID_THROW[0], 4.6, V.DAVID_THROW[1]], r: 3.6, letGo: () => -.8, turn: a => { show(a); const r = !!sling()?.ready; if (r !== gold) { gold = r; kit.changed(); } }, slack() { ready(); kit.sound('knock'); kit.say(S.again5); }, loose() { T.did(1, fall); } }); if (T.n) ready();
        }, tags: () => T.n > 1 ? names(kit, [['david', S.david]]) : names(kit, [['goliath', S.goliath, 7.8]]), pieces: () => T.n ? [] : [{ id: 'david', at: P(V.DAVID_THROW, 2), r: 2.4, name: S.bag, tap: true }], tap() { T.did(0, async () => { kit.sound('take'); ready(); await kit.wait(200); }); }, own: () => T.n === 1 ? sling() : undefined },
    ], saved);
}
const stage = (id: string, title: Words, v: number, lead_: Words, says: Words, likely: Words, ours: Words, make: StageDef['make']): StageDef => ({ id, title, ref: ref(v), lead: lead_, says, likely, ours, make });
export const david: GameSpec = {
    id: 'david', title: S.title, book: '1 Samuel', chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST,
    stages: [stage('d1', S.t1, 17, S.lead1, S.says1, S.likely1, S.ours1, one), stage('d2', S.t2, 34, S.lead2, S.says2, S.likely2, S.ours2, two), stage('d3', S.t3, 38, S.lead3, S.says3, S.likely3, S.ours3, three), stage('d4', S.t4, 40, S.lead4, S.says4, S.likely4, S.ours4, four), stage('d5', S.t5, 45, S.lead5, S.says5, S.likely5, S.ours5, five)],
    title_(kit): Subject { valley(kit); lines(kit); kit.scene.person('goliath', V.GOLIATH, V.GOLIATH_COME, 0); kit.scene.person('bearer', V.BEARER, V.BEARER_COME, 0); kit.scene.person('david', V.GEAR, V.THROW_ROAD[0]!, 2); return V.VALLEY_VIEW; },
    finish: { title: S.end, line: S.endLine, ref: ref(47), draw(kit): Subject {
        const sc = kit.scene; valley(kit); V.ISRAEL.forEach((p, i) => sc.person(`i${i}`, { ...V.MEN[i]!, pose: i % 2 ? 'raise' : 'stand', glad: true }, p, 2)); V.BROTHERS.forEach((b, i) => sc.person(`b${i}`, b, V.at(-8 + i * 3, 19 + (i % 2) * 1.6), 3));
        sc.person('david', { ...V.GEAR, glad: true }, V.at(2.6, 15.4), 0); return V.END_VIEW;
    } },
};
