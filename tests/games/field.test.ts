import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FIELD_GAMES, fieldCards } from '../../scripts/build-field-cards.mjs';
import { plaqueFoot } from '../../src/games/field/kit.ts';
import { joseph } from '../../src/games/games/joseph/game.ts';
import { ruth } from '../../src/games/games/ruth/game.ts';
import { david } from '../../src/games/games/david/game.ts';
import { jonah } from '../../src/games/games/jonah/game.ts';
import { nehemiah } from '../../src/games/games/nehemiah/game.ts';
import { daniel } from '../../src/games/games/daniel/game.ts';
import { elijah } from '../../src/games/games/elijah/game.ts';
import { manna } from '../../src/games/games/manna/game.ts';
import { voyage } from '../../src/games/games/voyage/game.ts';
import { sower } from '../../src/games/games/sower/game.ts';
import { samaritan } from '../../src/games/games/samaritan/game.ts';
import { gideon } from '../../src/games/games/gideon/game.ts';
import { lost } from '../../src/games/games/lost/game.ts';
import { rebekah } from '../../src/games/games/rebekah/game.ts';
import { loaves } from '../../src/games/games/loaves/game.ts';
import { passover } from '../../src/games/games/passover/game.ts';
import { builder } from '../../src/games/games/builder/game.ts';
import { esther } from '../../src/games/games/esther/game.ts';
import * as J from '../../src/games/games/joseph/rules.ts';
import * as R from '../../src/games/games/ruth/rules.ts';
import { FIELD_STAGES, decode, encode, fieldKey, fresh, standing } from '../../src/games/field/save.ts';
import type { GameSpec, Kit, Run } from '../../src/games/field/kit.ts';
import { OPEN_GAMES } from '../../src/gallery/games.ts';
import { transformGalleryHtml } from '../../scripts/lib/vite-gallery-surface.mjs';
import * as JW from '../../src/games/games/joseph/world.ts';
import * as RW from '../../src/games/games/ruth/world.ts';
import { folkBoxes } from '../../src/games/field/people.ts';
/** Made and registered, not yet open to visitors. */ const WAITING: GameSpec[] = [];
const GAMES: GameSpec[] = [joseph, ruth, david, jonah, nehemiah, daniel, elijah, manna, esther, voyage, sower, samaritan, gideon, lost, rebekah, loaves, passover, builder], read = (p: string) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
/** A stand-in for the picture: it remembers where things are, and every walk and flight ends at once. */
function stand() {
    const at = new Map<string, unknown>(), calls: string[] = []; let live = true, finished = 0; const said: string[] = [];
    const scene = new Proxy({} as Record<string, unknown>, { get: (_, k) => {
        if (k === 'at') return (id: string) => at.get(id); if (k === 'has') return (id: string) => at.has(id);
        if (k === 'thing') return (id: string, _s: string, make: () => unknown[], p: unknown) => { assert.ok(make().length); at.set(id, p); };
        if (k === 'person' || k === 'beast') return (id: string, _w: unknown, p: [number, number]) => { assert.ok(p.every(Number.isFinite), id); at.set(id, [p[0], 0, p[1]]); };
        if (k === 'move') return (id: string, p: unknown) => { if (at.has(id)) at.set(id, p); }; if (k === 'drop') return (id: string) => at.delete(id);
        if (k === 'fly') return (id: string, p: unknown) => { assert.ok(at.has(id), `${id} flies but is not there`); at.set(id, p); return Promise.resolve(); };
        if (k === 'walk') return (id: string, path: [number, number][]) => { const e = path.at(-1)!; at.set(id, [e[0], 0, e[1]]); return Promise.resolve(); };
        if (k === 'tween') return (_ms: number, f: (t: number) => void) => { f(1); return Promise.resolve(); }; if (k === 'facing') return () => 0;
        return (...a: unknown[]) => { calls.push(String(k)); void a; };
    } });
    const kit = { scene, say: (w: { en: string }) => said.push(w.en), sound() {}, changed() {}, done() { finished++; }, wait: () => Promise.resolve(), alive: () => live } as unknown as Kit;
    return { kit, at, said, end: () => { live = false; }, get finished() { return finished; } };
}
/** What a finger can take hold of, and where it is to go, must be inside the picture the part is composed for. */
const outside = (run: Run) => { const s = run.subject(), out: string[] = [], see = (id: string, p: readonly number[]) => { const u = (p[0]! - p[2]!) * Math.SQRT1_2, y = p[1]! * .866 - (p[0]! + p[2]!) * Math.SQRT1_2 / 2; if (u < s.u[0] + .6 || u > s.u[1] - .6 || y < s.y[0] || y > s.y[1]) out.push(`${id} u${u.toFixed(1)} of ${s.u} y${y.toFixed(1)} of ${s.y}`); };
    for (const p of run.pieces()) { see(p.id, p.at); if (!p.tap) for (const t of run.targets(p.id)) see(`${p.id}>${t.id}`, t.at); } const o = run.own?.(); if (o) { see(o.id, o.at); if (o.goal) see(`${o.id} goal`, o.goal); } return out; };
const settle = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); };

test('the verses are the editions\' own, and every stage and finish has one in all of them', () => {
    assert.deepEqual(FIELD_GAMES, GAMES.map(g => g.id));
    for (const g of GAMES) {
        const cards = read(`public/data/games/${g.id}-cards.json`);
        if (['rst-yhwh/8.json', 'rst-yhwh/32.json'].every(f => existsSync(new URL(`../../public/data/reader/text/${f}`, import.meta.url)))) assert.deepEqual(cards, fieldCards(g.id));
        for (const r of [...g.stages.map(s => s.ref), g.finish.ref]) { const c = cards[`${r.b}.${r.c}.${r.v}`]; assert.ok(c, `${g.id} ${r.c}:${r.v}`); assert.ok(Object.values(c).length >= 4 && Object.values(c).every(t => (t as string).length > 10)); }
    }
});
test('played by its own hints every stage ends, once, with its count full; saved in the middle it goes on from there', async () => {
    const out = new Set<string>();
    for (const g of GAMES) for (const s of g.stages) {
        const b = stand(); let run = s.make(b.kit); run.begin(); assert.equal(run.count().n, 0, s.id); let moves = 0, last = 0;
        for (; moves < 60 && !b.finished; moves++) {
            if (g !== joseph && g !== ruth) for (const x of outside(run)) out.add(`${s.id} ${x}`);
            const own = run.own?.(); if (own && run.hint()?.own) { own.once(); await settle(); await settle(); if (run.own?.()?.ready) run.own!()!.once(); await settle(); const n = run.count().n; assert.ok(n >= last, `${s.id}: the count never goes back`); last = n; continue; }
            const h = run.hint(); assert.ok(h?.piece, `${s.id}: no hint after ${moves}`); const p = run.pieces().find(x => x.id === h!.piece); assert.ok(p, `${s.id}: hint names ${h!.piece}`); assert.ok(b.at.has(p!.id) || (g !== joseph && g !== ruth && p!.tap && p!.at.every(Number.isFinite)), `${s.id}: ${p!.id} is in the picture`);
            const m = run.mark?.(); if (m) assert.deepEqual(m, { piece: h!.piece, target: h!.target }, `${s.id}: the ring in the picture is the hint's own goal`);
            assert.equal(run.refuse?.(p!.id), undefined); if (p!.tap) run.tap!(p!.id); else { assert.ok(run.targets(p!.id).some(x => x.id === h!.target), s.id); run.lift?.(p!.id); run.drop(p!.id, h!.target!); }
            await settle();
            if (moves === 2 && !b.finished) { const again = s.make(b.kit, JSON.parse(JSON.stringify(run.state()))); assert.deepEqual(again.count(), run.count(), `${s.id}: resumed`); run = again; run.begin(); }
            const n = run.count().n; if (s.id !== 'r4') assert.ok(n >= last, `${s.id}: the count never goes back`); last = n;
        }
        assert.equal(b.finished, 1, `${s.id} ends`); const c = run.count(); assert.equal(c.n, c.of, s.id); b.end();
    }
    assert.deepEqual([...out], []);
});
test('Joseph: a wrong city sends the sheaf back; one fifth of each row; one sack each lasts seven years and more does not', async () => {
    assert.deepEqual(J.storesAt(J.YEARS - 1, []), [7, 7, 7]);
    const g = J.good(); assert.equal(J.lay(g, 0, 1), 'no'); assert.deepEqual(g.stores, [0, 0, 0]);
    const p = J.plan(); assert.ok(J.storeFifth(p, 0, 2)); assert.ok(!J.storeFifth(p, 0, 3));
    const l = J.lean(); J.give(l, 0); J.give(l, 1); assert.equal(J.give(l, 2), 'year'); assert.equal(l.sacks, 18);
    assert.equal(J.give(l, 1), 'ok'); assert.equal(J.give(l, 1), 'ok'); J.give(l, 0); assert.equal(J.give(l, 2), 'short'); J.replayYear(l); assert.deepEqual([l.year, l.sacks], [1, 18]);
    const b = stand(), run = joseph.stages[1]!.make(b.kit); run.begin(); run.drop('y0.0', 'c2'); await settle(); assert.equal(run.count().n, 0); assert.equal(b.said.length, 1);
});
test('Ruth: neither a bound sheaf nor standing barley is taken, and a bundle gives some, not all', () => {
    const b = stand(), one = ruth.stages[0]!.make(b.kit); one.begin(); assert.ok(one.refuse!('b0')); assert.ok(one.refuse!('crop'));
    const t = [0, 0, 0, 0]; assert.ok(R.pull(t, 1) && R.pull(t, 1) && !R.pull(t, 1));
});
test('a broken save is never trusted', () => {
    for (const x of [null, 5, 'a', {}, { n: [99] }, { n: 'x' }, { year: 9, left: [], stores: [] }, { round: -1, left: [9] }, { stored: [0, 0, 0, 0] }]) for (const g of GAMES) for (const s of g.stages) { const b = stand(), run = s.make(b.kit, x); run.begin(); assert.ok(run.hint(), s.id); assert.ok(run.count().n < run.count().of, s.id); }
    assert.equal(decode('{', 5), undefined); assert.equal(decode('{"v":1,"at":99}', 5), undefined); const f = fresh(); assert.equal(encode(decode(encode(f), 5)!), encode(f));
});
test('every sentence is there in English, Chinese and Russian', () => {
    const seen: { en: string; zh: string; ru: string }[] = []; const walk = (x: unknown) => { if (!x || typeof x !== 'object') return; const w = x as { en?: string; zh?: string; ru?: string }; if (typeof w.en === 'string') { seen.push(w as never); return; } for (const v of Object.values(x)) walk(v); }; walk(GAMES);
    assert.ok(seen.length > 60); for (const w of seen) { assert.ok(w.en && /[一-鿿]/.test(w.zh) && /[а-я]/i.test(w.ru), w.en); }
    for (const g of GAMES) { const S = readFileSync(new URL(`../../src/games/games/${g.id}/strings.ts`, import.meta.url), 'utf8'); assert.doesNotMatch(S, /耶和华|Jehovah|Иегов/); }
});
test('the six are open, any others wait; every open page has a picture for a shared link', () => {
    for (const g of WAITING) { assert.ok(!(OPEN_GAMES as readonly string[]).includes(g.id), g.id); assert.ok(existsSync(new URL(`../../public/games/${g.id}.webp`, import.meta.url)), g.id); }
    for (const g of GAMES) if (!WAITING.includes(g)) {
        assert.ok((OPEN_GAMES as readonly string[]).includes(g.id), g.id);
        const html = transformGalleryHtml(readFileSync(new URL(`../../game-${g.id}.html`, import.meta.url), 'utf8'), `game-${g.id}.html`);
        assert.ok(existsSync(new URL(`../../public/games/${g.id}.webp`, import.meta.url)), g.id);
        assert.match(html, new RegExp(`property="og:image" content="https://world\\.yahwehword\\.com/games/${g.id}\\.webp"`)); assert.ok(html.indexOf('og:image') < html.indexOf('</head>'));
    }
});
test('Explore and Home say where a visitor stands from the game\'s own save', () => {
    assert.deepEqual(FIELD_STAGES, Object.fromEntries(GAMES.map(g => [g.id, g.stages.length])));
    const s = fresh(), at = (x: object) => standing(encode({ ...s, ...x }), 'ruth');
    assert.deepEqual(standing(null, 'ruth'), { state: 'new' }); assert.deepEqual(standing('{', 'ruth'), { state: 'new' }); assert.deepEqual(at({}), { state: 'new' });
    assert.deepEqual(at({ run: { n: 1 } }), { state: 'on', stage: 1, of: 5 }); assert.deepEqual(at({ at: 3 }), { state: 'on', stage: 4, of: 5 }); assert.deepEqual(at({ at: 4, finished: true }), { state: 'done' });
    const home = readFileSync(new URL('../../src/gallery/progress.ts', import.meta.url), 'utf8'), shell = readFileSync(new URL('../../src/games/field/shell.ts', import.meta.url), 'utf8');
    assert.match(shell, /const key = fieldKey\(spec\.id\);/); assert.equal(fieldKey('ruth'), 'yw.games.ruth.v1');
    for (const line of ['Stage ${at.stage} of ${at.of}', '第 ${at.stage} 关', 'Этап ${at.stage} из ${at.of}', 'Done', '已完成', 'Завершено']) assert.ok(home.includes(line), line);
    for (const file of ['home','explore']) {
        const host = readFileSync(new URL(`../../src/gallery/${file}.ts`, import.meta.url), 'utf8');
        assert.match(host, /readProgress/);
        assert.match(host, /e\.persisted\) (refresh|update)\(\)/);
    }
});
test('only Joseph wears the bright linen and the gold chain; Ruth\'s covering is not Naomi\'s, and her hair is dark', () => {
    const bright = (r: string) => ['linen', 'wool', 'tent', 'tentB', 'hairWhite'].includes(r.split('@')[0]!);
    assert.deepEqual([JW.JOSEPH.robe, JW.JOSEPH.chain], ['wool', true]);
    for (const f of [JW.SCRIBE, ...JW.FARMERS, ...JW.HOUSEHOLDS, ...JW.TRAVELLER]) assert.ok(!f.chain && !bright(f.robe) && !bright(f.cloth ?? ''), JSON.stringify(f));
    assert.ok(RW.NAOMI.grey && !RW.RUTH.grey && RW.RUTH.cloth === 'scarlet' && RW.NAOMI.cloth === 'robeGrey' && RW.MAID.cloth !== RW.RUTH.cloth);
    assert.ok(folkBoxes(RW.RUTH).filter(b => b[1] >= 2.9 && b[6] === 'charcoal@1').length >= 3);
});

test('Voyage resumes at every action and each gesture follows the indicated path on the raised deck or shore', async () => {
    const cards = read('public/data/games/voyage-cards.json'), counts: number[] = [], readings: string[] = [];
    for (const s of voyage.stages) {
        const b = stand(), run = s.make(b.kit); run.begin();
        for (let i = 0; i < run.count().of; i++) {
            const again = s.make(stand().kit, JSON.parse(JSON.stringify(run.state()))); again.begin();
            const { b: book, c, v } = run.ref!();
            assert.ok(cards[`${book}.${c}.${v}`], run.task().en);
            assert.deepEqual([again.count(), again.task(), again.ref!(), again.hint(), again.pieces(), again.own?.()?.at],
                [run.count(), run.task(), run.ref!(), run.hint(), run.pieces(), run.own?.()?.at], run.task().en);
            const own = run.own?.();
            if (own) {
                own.begin?.();
                const path = own.trace?.() ?? Array.from({ length: 30 }, () => own.at);
                for (const [x, y, z] of path) {
                    const d = y * Math.sqrt(1.5);
                    own.move!({ ground: [x - d, z - d], angle: 0, turned: 0, path: 1, ms: 300 });
                }
                if (own.id === 'lead') readings.push(run.tags().find(t => t.id === 'depth')!.text);
            } else {
                // Take the cargo and anchors in reverse order to exercise partially filled saves.
                const p = run.pieces().at(-1)!;
                if (p.tap) run.tap!(p.id);
                else run.drop(p.id, run.targets(p.id)[0]!.id);
            }
            await settle();
            assert.equal(run.count().n, i + 1, s.id + ' ' + run.task().en);
        }
        assert.equal(b.finished, 1);
        assert.deepEqual(b.said, []);
        counts.push(run.count().n);
    }
    assert.deepEqual(counts, [11, 10, 16, 13, 19]);
    assert.deepEqual(readings, ['20 fathoms', '15 fathoms']);
    assert.ok(cards['44.27.23'] && cards['44.28.10'] && !cards['44.28.8'] && !cards['44.28.9']);
});

test('a name plaque is never half under the verse card', () => {
    assert.equal(plaqueFoot(300, 22, 200), 300, 'in the open it stands over its person');
    assert.equal(plaqueFoot(210, 22, 200), 229, 'close under the card it is set just below the edge');
    assert.ok(plaqueFoot(210, 27, 200) - 27 >= 200, 'a large one too');
    assert.equal(plaqueFoot(120, 22, 200), 120, 'one whose person is behind the card stays with him');
    assert.match(readFileSync(new URL('../../src/games/field/shell.ts', import.meta.url), 'utf8'), /cls\.startsWith\('f-tag'\) \? plaqueFoot\(p\.y, /);
});
