import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Hint, Kit, Piece, Run, StageDef, Tag, Target } from '../../field/kit.ts';
import { basketBoxes, sheafBoxes } from '../../field/people.ts';
import type { Subject } from '../../field/scene.ts';
import { S } from './strings.ts';
import * as R from './rules.ts';
import * as V from './world.ts';
import { t } from '../../../locale.ts';
const words = (w: Words) => t(w.en, w.zh, w.ru);
const CITY = [S.cityBlue, S.cityRed, S.cityGreen];
const named = (kit: Kit, h = 4.9): Tag[] => { const p = kit.scene.at('joseph') ?? kit.scene.at('p0'); return p ? [{ id: 'joseph', at: [p[0], h, p[2]], text: words(S.joseph) }] : []; };
const ground = (kit: Kit, dry: boolean, far = 0) => { kit.scene.setGround(dry ? V.DRY : V.GOOD, V.LOOK); kit.scene.setWays([[V.at(-60, 30), V.at(-22, 24), V.at(-13, 16)], [V.at(20, 34), V.at(60, 44)]], V.river()); kit.scene.setCountry(V.country(dry, far)); };

/** Stage 1, 41:34. */
function one(kit: Kit, saved?: unknown): Run {
    const s = R.readPlan(saved), sc = kit.scene, id = (r: number, i: number) => `s.${r}.${i}`;
    const draw = () => sc.setStatics(V.planField(s.stored.filter(v => v >= 0).length));
    const kept = (r: number, i: number) => { let n = 0; for (let a = 0; a < r; a++) if (s.stored[a]! >= 0) n += 4; return n + (i > s.stored[r]! ? i - 1 : i); };
    let order = 0;
    return {
        begin() {
            ground(kit, false, 6); draw();
            for (let r = 0; r < R.ROWS; r++) for (let i = 0; i < R.ROW; i++) { if (s.stored[r] === i) continue; const home = s.stored[r]! < 0; sc.thing(id(r, i), home ? 'sheaf' : 'sheaf.kept', () => sheafBoxes('hide', home ? 1 : .8), home ? V.rowSpot(r, i) : V.keptSpot(kept(r, i))); }
            order = s.stored.filter(v => v >= 0).length * 4;
            sc.person('joseph', V.JOSEPH, V.at(8.2, 4.8), 0); sc.person('scribe', V.SCRIBE, V.at(8.8, 13.6), 0);
            sc.person('f0', { ...V.FARMERS[0]!, tool: 'sickle' }, V.at(7.2, 20), 0); sc.person('f1', V.FARMERS[2]!, V.at(-9.2, 1), 3); sc.person('f2', { ...V.FARMERS[1]!, tool: 'staff' }, V.at(-6.2, 1.4), 0); sc.beast('ass', { kind: 'ass' }, V.at(7.4, 27), 0);
        },
        subject: () => V.PLAN,
        pieces: () => { const out: Piece[] = []; for (let r = 0; r < R.ROWS; r++) if (s.stored[r]! < 0) for (let i = 0; i < R.ROW; i++) { const p = V.rowSpot(r, i); out.push({ id: id(r, i), at: [p[0], 1.3, p[2]], r: 1.35, name: S.sheaf }); } return out; },
        targets: () => [{ id: 'store', at: V.PLAN_STORE, r: 4, name: S.store }],
        tags: () => named(kit),
        drop(piece) {
            const { row, i } = R.sheafOf(piece); if (!R.storeFifth(s, row, i)) return;
            const all = R.planDone(s), base = order; order += 4;
            kit.sound('cloth'); void sc.fly(piece, [V.PLAN_STORE[0], 2, V.PLAN_STORE[2]], 260).then(() => { if (!kit.alive()) return; sc.drop(piece); draw(); sc.puff([V.PLAN_STORE[0], 2.6, V.PLAN_STORE[2]]); kit.sound('knock', 1.2); });
            kit.changed(); kit.say(S.ok1, 'ok');
            void kit.wait(420).then(() => Promise.all([0, 1, 2, 3, 4].filter(n => n !== i).map((n, k) => sc.fly(id(row, n), V.keptSpot(base + k), 620 + k * 90, 3).then(() => { if (kit.alive() && sc.has(id(row, n))) sc.thing(id(row, n), 'sheaf.kept', () => sheafBoxes('hide', .8), V.keptSpot(base + k)); })))).then(() => { if (all && kit.alive()) kit.done(); });
        },
        task: () => S.do1, count: () => ({ n: s.stored.filter(v => v >= 0).length, of: R.ROWS }),
        hint(): Hint | undefined { const r = s.stored.findIndex(v => v < 0); return r < 0 ? undefined : { piece: id(r, 4), target: 'store' }; },
        state: () => s,
    };
}
function folk(kit: Kit, list = V.VALLEY_FOLK) { list.forEach((p, i) => kit.scene.person(`p${i}`, p.who, p.at, p.q)); }

/** Stage 2, 41:47-48. */
function two(kit: Kit, saved?: unknown): Run {
    const s = R.readGood(saved), sc = kit.scene, id = (i: number) => `y${s.year}.${i}`; let turning = false;
    const spot = (i: number) => V.sheafSpot(R.HARVEST[s.year]![i]!, i, s.year);
    const sheaves = () => { for (const i of s.left) { const c = R.HARVEST[s.year]![i]!; sc.thing(id(i), `tie.${c}`, () => sheafBoxes(V.CLOTH[c]!, 1.12), spot(i)); } };
    const idx = (piece: string) => Number(piece.split('.')[1]);
    return {
        begin() { ground(kit, false); sc.setStatics(V.valley(s.stores, 'cut')); folk(kit); sc.beast('ass', { kind: 'ass' }, V.VALLEY_ASS, 0); sheaves(); },
        subject: () => V.VALLEY,
        pieces: () => turning ? [] : s.left.map(i => { const p = spot(i); return { id: id(i), at: [p[0], 1.4, p[2]], r: 1.7, name: S.from[R.HARVEST[s.year]![i]!]! }; }),
        targets: () => [0, 1, 2].map((c): Target => ({ id: `c${c}`, at: V.storeAt(c), r: 3.4, name: CITY[c]! })),
        tags: () => named(kit).concat([0, 1, 2].map((c): Tag => ({ id: `c${c}`, at: V.storeTop(c), text: `${s.stores[c]}`, colour: V.DOT[c]!, strong: true }))),
        lift(p) { kit.say(S.from[R.HARVEST[s.year]![idx(p)]!]!); },
        drop(piece, target) {
            const i = idx(piece), c = Number(target.slice(1)), mine = R.HARVEST[s.year]![i]!, home = spot(i), got = R.lay(s, i, c);
            if (got === 'no') { kit.sound('knock', .8); kit.say(S.no2[mine]!, 'no'); void sc.fly(piece, home, 420, 3); return; }
            const p = V.storeAt(c); kit.sound('cloth');
            void sc.fly(piece, [p[0], 2.4, p[2]], 280).then(async () => {
                if (!kit.alive()) return; sc.drop(piece); sc.setStatics(V.valley(s.stores, 'cut'), false); sc.puff([p[0], 3, p[2]]); kit.sound('knock', 1.2);
                if (got === 'done') { await kit.wait(500); if (kit.alive()) kit.done(); return; }
                if (got !== 'year') return;
                turning = true; kit.say(S.year2, 'ok'); await kit.wait(350); if (!kit.alive()) return;
                sc.setStatics(V.valley(s.stores, 'ripe'), false); await kit.wait(950); if (!kit.alive()) return;
                sc.setStatics(V.valley(s.stores, 'cut'), false); turning = false; sheaves(); kit.changed();
            });
            if (got === 'year') turning = true;
            kit.changed();
        },
        task: () => S.do2[s.year]!, count: () => ({ n: s.stores.reduce((a, b) => a + b, 0), of: R.YEARS * R.SHARE }),
        hint: () => turning || !s.left.length ? undefined : { piece: id(s.left[0]!), target: `c${R.HARVEST[s.year]![s.left[0]!]!}` },
        state: () => s,
    };
}

/** Stage 3, 41:49. */
function three(kit: Kit, saved?: unknown): Run {
    const n = R.readCount(saved, 1, R.BASKETS), sc = kit.scene, place = (i: number): [number, number] => V.guest(i % 3), done = () => n[0]!; let given = false; const out = new Set<number>();
    // three carriers stand at the store at a time; the next three wait behind them
    const waiting = () => { const list: number[] = []; const from = Math.floor(done() / 3) * 3; for (let i = from; i < Math.min(R.BASKETS, from + 3); i++) if (!out.has(i)) list.push(i); return list; };
    const seat = (i: number) => { const [x, z] = place(i); return [x + 1.9, 0, z + .5] as [number, number, number]; };
    const carriers = (from: number, walk: boolean) => { for (let i = from; i < Math.min(R.BASKETS, from + 3); i++) { const [x, z] = place(i); sc.person(`k${i}`, V.HOUSEHOLDS[i]!, walk ? [x - 14, z + 9] : [x, z], 3); sc.thing(`b${i}`, 'basket', () => basketBoxes(true), seat(i)); if (walk) { sc.move(`b${i}`, [x - 13, 0, z + 10]); void sc.walk(`k${i}`, [[x, z]], 13); void sc.tween(1150, u => { const e = seat(i); sc.move(`b${i}`, [e[0] - 14 * (1 - u), 0, e[2] + 9 * (1 - u)]); }); } } };
    return {
        begin() { for (let i = Math.floor(done() / 3) * 3; i < done(); i++) out.add(i); ground(kit, false); sc.setStatics(V.greatStore(.12 + done() * .145)); sc.person('joseph', V.JOSEPH, V.at(7.8, 21.6), 0); sc.person('scribe', V.SCRIBE, V.at(9.8, 13), 0); carriers(Math.floor(done() / 3) * 3, false); for (const i of out) sc.drop(`b${i}`); },
        subject: () => V.GREAT_VIEW,
        pieces: () => waiting().map((i): Piece => { const p = seat(i); return { id: `b${i}`, at: [p[0], .7, p[2]], r: 1.6, name: S.basket }; }),
        targets: () => [{ id: 'store', at: V.GREAT, r: 6, name: S.store }],
        tags: () => done() || given ? [...named(kit), { id: 'n', at: [V.at(9.2, 13)[0], 5.4, V.at(9.2, 13)[1]], text: given || done() >= R.BASKETS ? words(S.uncounted) : R.COUNTS[done()]!, strong: true }] : named(kit),
        drop(piece) {
            const i = Number(piece.slice(1)); if (out.has(i)) return; out.add(i); n[0]!++; const now = done(); kit.sound('cloth');
            void sc.fly(piece, [5.4, 5, 5.4], 380, 3).then(async () => {
                if (!kit.alive()) return; sc.drop(piece); sc.setStatics(V.greatStore(.12 + now * .145), false); sc.puff([5.4, 5, 5.4]); kit.sound('water', .7); sc.act(`k${i}`, { glad: true });
                if (now === R.BASKETS) { given = true; sc.act('scribe', { tool: undefined }); kit.say(S.end3, 'ok'); kit.changed(); await kit.wait(2300); if (kit.alive()) kit.done(); }
                else if (now % 3 === 0) { for (let k = now - 3; k < now; k++) void sc.walk(`k${k}`, [[place(k)[0] - 16, place(k)[1] + 6]], 12).then(() => { if (kit.alive()) sc.drop(`k${k}`); }); await kit.wait(500); if (!kit.alive()) return; carriers(now, true); kit.changed(); }
            });
            kit.changed();
        },
        task: () => S.do3, count: () => ({ n: done(), of: R.BASKETS }),
        hint: () => { const w = waiting()[0]; return w === undefined ? undefined : { piece: `b${w}`, target: 'store' }; },
        state: () => ({ n }),
    };
}

/** Stage 4, 41:53-56. */
function four(kit: Kit, saved?: unknown): Run {
    const s = R.readLean(saved), sc = kit.scene; let busy = false;
    const who = (y: number, i: number) => V.HOUSEHOLDS[(y * 3 + i * 2 + (y > 3 ? 1 : 0)) % 7]!;
    const bowl = (i: number, k: number): [number, number, number] => { const [x, z] = V.guest(i); return [x + 1.9 - k * 1.9, 0, z + .5 + k * 1.6]; };
    const baskets = (i: number) => { for (let k = 0; k < 2; k++) if (k < R.ASKS[s.year]![i]!) sc.thing(`e${i}.${k}`, s.given[i]! > k ? 'full' : 'empty', () => s.given[i]! > k ? basketBoxes(true) : basketBoxes(false), bowl(i, k)); else sc.drop(`e${i}.${k}`); };
    const arrive = async (walk: boolean) => {
        for (let i = 0; i < 3; i++) { const [x, z] = V.guest(i); sc.person(`g${i}`, { ...who(s.year, i), glad: s.given[i]! > 0 }, walk ? [x - 15, z + 8] : [x, z], 3); if (!walk) baskets(i); }
        if (walk) { await Promise.all([0, 1, 2].map(i => sc.walk(`g${i}`, [V.guest(i)], 13))); if (kit.alive()) for (let i = 0; i < 3; i++) baskets(i); }
    };
    const sacks = () => { for (let n = 0; n < R.YEARS * R.SHARE; n++) if (n < s.sacks) sc.thing(`k${n}`, 'sack', V.sack, V.sackSpot(n)); else sc.drop(`k${n}`); };
    const leave = () => Promise.all([0, 1, 2].map(i => { sc.drop(`e${i}.0`); sc.drop(`e${i}.1`); sc.act(`g${i}`, { load: 'sack', glad: true }); const [x, z] = V.guest(i); return sc.walk(`g${i}`, [[x - 15, z + 8]], 12); }));
    return {
        begin() { ground(kit, true); sc.setStatics(V.storeroom()); sacks(); sc.person('joseph', V.JOSEPH, V.JOSEPH_YARD, 0); sc.person('scribe', V.SCRIBE, V.SCRIBE_YARD, 0); void arrive(false); },
        subject: () => V.YARD,
        // the sack taken is always one of the last row, the one nearest the door
        pieces: () => { if (busy) return []; const row = Math.ceil(s.sacks / 3) - 1, out: Piece[] = []; for (let n = s.sacks - 1; n >= Math.max(0, row * 3); n--) { const p = V.sackSpot(n); out.push({ id: `k${n}`, at: [p[0], 1.3, p[2]], r: 1.4, name: S.sack }); } return out; },
        targets: () => [0, 1, 2].map((i): Target => { const [x, z] = V.guest(i); return { id: `g${i}`, at: [x + .5, 1.7, z + .4], r: 2.5, name: S.household }; }),
        tags: () => [...named(kit), { id: 'left', at: [6.6, 6.4, -.6], text: words(S.left(s.sacks)), strong: true }],
        drop(piece, target) {
            const i = Number(target.slice(1)), n = Number(piece.slice(1)), was = V.sackSpot(n), got = R.give(s, i);
            if (got === 'no') { kit.sound('knock', .8); kit.say(S.full4, 'no'); void sc.fly(piece, was, 420, 3); return; }
            // sacks lie in order: when one from the middle of a row is taken, the last one takes its name
            const last = s.sacks; if (n !== last) { const here = sc.at(piece)!; sc.move(piece, was, 0); sc.move(`k${last}`, here); piece = `k${last}`; }
            const to = bowl(i, s.given[i]! ? Math.max(0, s.given[i]! - 1) : R.ASKS[Math.max(0, s.year - 1)]![i]! - 1); if (got !== 'ok') busy = true; kit.sound('cloth');
            const turn = got === 'year', shown = piece;
            void sc.fly(shown, turn ? bowl(i, 0) : to, 260, 1).then(async () => {
                if (!kit.alive()) return; sc.drop(shown); kit.sound('knock', 1.1); sc.act(`g${i}`, { glad: true });
                if (!turn && got !== 'done') baskets(i); else sc.thing(`e${i}.0`, 'full', () => basketBoxes(true), bowl(i, 0));
                if (got === 'ok') return;
                await kit.wait(500); if (!kit.alive()) return;
                if (got === 'short') { kit.say(S.short4, 'no'); await kit.wait(1700); if (!kit.alive()) return; R.replayYear(s); sacks(); for (let k = 0; k < 3; k++) { baskets(k); sc.act(`g${k}`, { glad: false }); } busy = false; kit.changed(); return; }
                kit.say(got === 'done' ? S.end4 : S.year4, 'ok'); await leave(); if (!kit.alive()) return;
                if (got === 'done') { kit.done(); return; }
                await arrive(true); if (!kit.alive()) return; busy = false; kit.changed();
            });
            kit.changed();
        },
        task: () => S.do4[s.year]!, count: () => ({ n: s.year * R.SHARE + s.given.filter(v => v > 0).length, of: R.YEARS * R.SHARE }),
        hint: () => { const i = s.given.findIndex(v => v === 0); return busy || i < 0 ? undefined : { piece: `k${s.sacks - 1}`, target: `g${i}` }; },
        state: () => s,
    };
}

/** Stage 5, 41:57. */
function five(kit: Kit, saved?: unknown): Run {
    const n = R.readCount(saved, R.TRAVELLERS, R.PER_BEAST), sc = kit.scene, names = [S.ass, S.camel, S.ox], total = () => n.reduce((a, b) => a + b, 0), gone = new Set<number>();
    const beast = (i: number) => ({ kind: V.BEASTS[i]!.kind, load: n[i]! }), left = () => Array.from({ length: 6 }, (_, i) => i).filter(i => !gone.has(i));
    const spot = (i: number) => V.sackSpot(15 + i), off = (i: number) => { const [x, z] = V.BEASTS[i]!.at; void sc.walk(`t${i}`, [[x - 26, z + 2.2]], 7); void sc.walk(`b${i}`, [[x - 24, z]], 7); };
    return {
        begin() {
            ground(kit, true); sc.setStatics(V.storeroom()); for (let i = 0; i < 15; i++) sc.thing(`k${i}`, 'sack', V.sack, V.sackSpot(i)); for (let i = 0; i < total(); i++) gone.add(5 - i); for (const i of left()) sc.thing(`s${i}`, 'sack', V.sack, spot(i));
            sc.person('joseph', V.JOSEPH, V.at(9.6, 23), 0); sc.person('scribe', V.SCRIBE, V.SCRIBE_YARD, 0);
            V.BEASTS.forEach((b, i) => { sc.beast(`b${i}`, beast(i), b.at, 0); sc.person(`t${i}`, { ...V.TRAVELLER[i]!, tool: i === 1 ? 'staff' : undefined, glad: n[i] === 2 }, [b.at[0] - 1.6, b.at[1] + 2.2], 0); });
        },
        subject: () => V.CARAVAN,
        pieces: () => left().map((i): Piece => { const p = spot(i); return { id: `s${i}`, at: [p[0], 1.3, p[2]], r: 1.4, name: S.sack }; }),
        targets: () => V.BEASTS.map((b, i): Target => ({ id: `b${i}`, at: [b.at[0], i === 1 ? 3.6 : 2.2, b.at[1]], r: 2.9, name: names[i]! })),
        tags: () => V.BEASTS.map((b, i): Tag => ({ id: `b${i}`, at: [b.at[0], i === 1 ? 8 : 5, b.at[1]], text: `${n[i]} / 2` })).filter((_, i) => n[i]! < 2),
        drop(piece, target) {
            const i = Number(target.slice(1)), k = Number(piece.slice(1)); if (n[i]! >= R.PER_BEAST) { kit.sound('knock', .8); kit.say(S.full5, 'no'); void sc.fly(piece, spot(k), 420, 3); return; }
            n[i]!++; gone.add(k); const b = V.BEASTS[i]!, load = n[i]!, all = total() === 6; kit.sound('cloth');
            void sc.fly(piece, [b.at[0], 3, b.at[1]], 260, 1).then(async () => {
                if (!kit.alive()) return; sc.drop(piece); sc.act(`b${i}`, { load }); kit.sound(b.kind === 'ass' ? 'knock' : b.kind); if (load === 2) sc.act(`t${i}`, { glad: true });
                if (all) { kit.say(S.go5, 'ok'); await kit.wait(700); if (!kit.alive()) return; for (let j = 0; j < 3; j++) off(j); await kit.wait(2200); if (kit.alive()) kit.done(); }
            });
            kit.changed();
        },
        task: () => S.do5, count: () => ({ n: total(), of: 6 }),
        hint: () => { const i = n.findIndex(v => v < 2), k = left()[0]; return i < 0 || k === undefined ? undefined : { piece: `s${left().at(-1)}`, target: `b${i}` }; },
        state: () => ({ n }),
    };
}
const stage = (id: string, title: Words, v: number, lead: Words, says: Words, likely: Words, ours: Words, make: StageDef['make']): StageDef => ({ id, title, ref: { b: 1, c: 41, v }, lead, says, likely, ours, make });
const valleyPicture = (kit: Kit, stores: number[], end: boolean): Subject => {
    const sc = kit.scene; ground(kit, false); sc.setStatics(V.valley(stores, end ? 'cut' : 'ripe')); folk(kit); sc.beast('ass', { kind: 'ass', load: end ? 2 : 0 }, V.VALLEY_ASS, 0);
    if (end) { sc.act('p1', { tool: undefined, glad: true }); sc.beast('ass', { kind: 'ass', load: 2 }, V.at(13, 30.6), 0); ([[V.HOUSEHOLDS[1]!, V.at(9.6, 20.6), 0], [{ ...V.HOUSEHOLDS[3]!, load: 'basket', pose: 'carry' }, V.at(1.2, 32), 0], [{ ...V.FARMERS[0]!, child: true }, V.at(4.4, 32.6), 0], [{ ...V.HOUSEHOLDS[5]!, child: true }, V.at(-1.6, 35), 0], [{ ...V.TRAVELLER[1]!, tool: 'staff' }, V.at(5.4, 37.4), 0], [{ ...V.HOUSEHOLDS[0]!, load: 'sack' }, V.at(12.6, 24), 0]] as const).forEach(([w, at, q], i) => sc.person(`e${i}`, { ...w, glad: true }, [...at] as [number, number], q)); sc.beast('camel', { kind: 'camel', load: 2 }, V.at(10, 38.4), 0); }
    return end ? { ...V.VALLEY, y: [-21.4, 7.4] } : V.VALLEY;
};
export const joseph: GameSpec = {
    id: 'joseph', title: S.title, book: 'Genesis', chapter: S.chapter, intro: S.intro, how: S.how, look: V.LOOK, coast: V.COAST,
    stages: [stage('j1', S.t1, 34, S.lead1, S.says1, S.likely1, S.ours1, one), stage('j2', S.t2, 48, S.lead2, S.says2, S.likely2, S.ours2, two), stage('j3', S.t3, 49, S.lead3, S.says3, S.likely3, S.ours3, three), stage('j4', S.t4, 56, S.lead4, S.says4, S.likely4, S.ours4, four), stage('j5', S.t5, 57, S.lead5, S.says5, S.likely5, S.ours5, five)],
    title_: kit => valleyPicture(kit, [2, 2, 2], false),
    finish: { title: S.end, line: S.endLine, ref: { b: 1, c: 41, v: 54 }, draw: kit => valleyPicture(kit, [6, 6, 6], true) },
};
