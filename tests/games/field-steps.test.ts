import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gather, hold, lead, pull, Road, rub, swing, Told, type Part } from '../../src/games/field/steps.ts';
import type { Kit, Stroke } from '../../src/games/field/kit.ts';

const W = { en: 'x', zh: '某', ru: 'я' }, settle = async () => { for (let i = 0; i < 80; i++) await Promise.resolve(); };
const stroke = (x: Partial<Stroke>): Stroke => ({ ground: [0, 0], path: 0, turned: 0, angle: 0, ms: 0, ...x }) as Stroke;
function bench() {
    const at = new Map<string, number[]>(), said: string[] = []; let ends = 0;
    const scene = { at: (id: string) => at.get(id), walk: (id: string, w: [number, number][]) => { const e = w.at(-1)!; at.set(id, [e[0], 0, e[1]]); return Promise.resolve(); }, frame: () => Promise.resolve(), tween: (_: number, f: (u: number) => void) => { f(1); return Promise.resolve(); } };
    const kit = { scene, say() {}, sound: (s: string) => said.push(s), changed() {}, done() { ends++; }, wait: () => Promise.resolve(), alive: () => true } as unknown as Kit;
    return { kit, at, said, ends: () => ends };
}
const part = (of: number, more: Partial<Part> = {}): Part => ({ of, view: { u: [-1, 1], y: [-1, 1] }, task: W, begin() {}, ...more });

test('the sling: two turns, then a wide arc to let go in; a wrong moment only slackens it, and the arc grows', () => {
    let loose = 0, slack = 0; const o = swing(bench().kit, { id: 's', name: W, at: () => [0, 0, 0], r: 3, letGo: () => 0, turn() {}, slack() { slack++; }, loose() { loose++; } });
    const round = (turns: number, stop: number) => { const s = o()!; s.begin!(); for (let i = 0; i < 40; i++) o()!.move!(stroke({ turned: turns * Math.PI * 2 / 40, angle: i === 39 ? stop : 1 })); };
    round(1, 0); assert.equal(o()!.ready, false); o()!.end!(); assert.deepEqual([loose, slack], [0, 1]);                       // one turn is not enough
    const first = o()!.wide!; round(2, Math.PI); assert.equal(o()!.ready, false); o()!.end!(); assert.deepEqual([loose, slack], [0, 2]);   // behind him
    assert.ok(o()!.wide! > first); round(2, .3); assert.equal(o()!.ready, true); o()!.end!(); assert.deepEqual([loose, slack], [1, 2]); assert.equal(o(), undefined);
});
test('the sling turns either way, and by touch alone it goes round by itself and waits for the second touch', async () => {
    let loose = 0; const make = () => swing(bench().kit, { id: 's', name: W, at: () => [0, 0, 0], r: 3, letGo: () => 1, turn() {}, slack() {}, loose() { loose++; } });
    const a = make(); a()!.begin!(); for (let i = 0; i < 40; i++) a()!.move!(stroke({ turned: -.35, angle: 1 })); a()!.end!(); assert.equal(loose, 1);
    const b = make(); b()!.once(); await settle(); assert.equal(loose, 1); b()!.once(); assert.equal(loose, 2);
});
test('rubbing and holding keep what was gained, and three touches do the whole of it', () => {
    for (const make of [(done: () => void) => rub({ id: 'r', name: W, at: [0, 0, 0], r: 1, done }), (done: () => void) => hold({ id: 'h', name: W, at: () => [0, 0, 0], r: 1, ms: 3000, done })]) {
        let n = 0; const own = make(() => { n++; }); own()!.move!(stroke({ path: 1, ms: 300 })); const f = own()!.full!; assert.ok(f > 0); own()!.end?.(); assert.equal(own()!.full, f);
        for (let i = 0; i < 3; i++) own()?.once(); assert.equal(n, 1); assert.equal(own(), undefined);
    }
});
test('what is pulled goes only its own way, stays where it was left, and three touches do the whole of it', () => {
    const make = (done: () => void) => pull({ id: 'p', name: W, at: () => [0, 0, 0], r: 1, dir: [2, 0], far: 10, done }); let n = 0; const a = make(() => { n++; });
    const go = (...xs: number[]) => { a()!.begin!(); for (const x of xs) a()?.move!(stroke({ ground: [x, x * 3] })); };
    go(0, 4); assert.equal(a()!.full!.toFixed(2), '0.40'); go(9, 5, 6); assert.equal(a()!.full!.toFixed(2), '0.50'); assert.equal(n, 0); go(0, 6); assert.deepEqual([n, a()], [1, undefined]);
    const b = make(() => { n++; }); for (let i = 0; i < 3; i++) b()?.once(); assert.equal(n, 2);
});
test('gathering takes what the finger passes, keeps it, takes the last few with it, and three touches do the whole of it', () => {
    const spots = Array.from({ length: 12 }, (_, i) => [i * 3, 0] as const), make = (done: () => void, seen: number[] = []) => gather({ id: 'g', name: W, spots, done, step: (_, f) => seen.push(f) }); let n = 0; const a = make(() => { n++; });
    a()!.begin!(); a()!.move!(stroke({ ground: [0, 40] })); assert.equal(a()!.full, 0); a()!.move!(stroke({ ground: [0, 0] })); a()!.move!(stroke({ ground: [12, 0] })); assert.equal(a()!.full!.toFixed(2), (5 / 12).toFixed(2)); assert.deepEqual(a()!.trace!().length, 7);
    a()!.begin!(); a()!.move!(stroke({ ground: [33, 0] })); assert.equal(n, 0); a()!.move!(stroke({ ground: [15, 0] })); assert.deepEqual([n, a()], [1, undefined]);
    const b = make(() => { n++; }); for (let i = 0; i < 3; i++) b()?.once(); assert.equal(n, 2);
});
test('he who is led stays on the road, one place after another, and comes to the end once', async () => {
    const b = bench(), T = new Told(b.kit, [2]), road = new Road([[0, 0], [10, 0], [10, 10]]); b.at.set('who', [0, 0, 0]);
    const L = lead(T, 'who', W, road), run = T.run([part(2, { own: L.own })], undefined); run.begin();
    run.own!()!.move!(stroke({ ground: [6, 4] })); await settle(); assert.deepEqual(b.at.get('who')!.filter((_, i) => i !== 1).map(Math.round), [6, 0]); assert.equal(run.count().n, 0);
    run.own!()!.once(); await settle(); assert.equal(run.count().n, 1); run.own!()!.once(); await settle(); assert.deepEqual(b.at.get('who'), [10, 0, 10]); assert.equal(b.ends(), 1);
});
test('told in parts: the verse goes with the part, and a saved stage opens where it was left', async () => {
    const b = bench(), make = (saved?: unknown) => { const T = new Told(b.kit, [2, 1]); return T.run([part(2, { ref: { b: 1, c: 1, v: 1 }, pieces: () => T.left(2).map(i => ({ id: `p${i}`, at: [0, 0, 0], r: 1, name: W, tap: true })), tap: id => T.did(Number(id[1])) }), part(1, { ref: { b: 1, c: 1, v: 2 } })], saved); };
    const run = make(); run.begin(); run.tap!('p1'); await settle(); const again = make(JSON.parse(JSON.stringify(run.state()))); assert.deepEqual(again.pieces().map(p => p.id), ['p0']); assert.equal(again.ref!()!.v, 1);
    again.tap!('p0'); await settle(); assert.equal(again.ref!()!.v, 2); assert.deepEqual(again.count(), { n: 2, of: 3 });
    for (const bad of [null, 3, {}, { at: 5, done: [] }, { at: 0, done: [0, 0] }, { at: 0, done: [1, 2, 3] }, { at: 0, done: ['a'] }]) assert.equal(make(bad).count().n, 0);
});
test('the text of the games: "great fish" and never a whale outside the note, no blood, and no figure is said to be God', () => {
    for (const id of ['david', 'jonah', 'nehemiah', 'daniel', 'manna', 'esther', 'voyage']) {
        const S = readFileSync(new URL(`../../src/games/games/${id}/strings.ts`, import.meta.url), 'utf8'), out = S.split('\n').filter(l => !l.includes('likely3')).join('\n');
        assert.doesNotMatch(out, /\bwhale|鲸|\bкит[аеу]?\b/i, id); assert.doesNotMatch(S, /\bblood|behead|流血|砍头|\bкров/i, id); assert.doesNotMatch(S, /Trinity|三位一体|位格|Троиц|Jesus|耶稣|Иисус/i, id);
        assert.doesNotMatch(readFileSync(new URL(`../../src/games/games/${id}/world.ts`, import.meta.url), 'utf8'), /\bGOD\b|YAHWEH/);
    }
});
test('Daniel: of the fourth in the furnace only the king speaks; nothing of ours names, explains or marks him, and nobody is shown burnt', () => {
    const S = readFileSync(new URL('../../src/games/games/daniel/strings.ts', import.meta.url), 'utf8'), G = readFileSync(new URL('../../src/games/games/daniel/game.ts', import.meta.url), 'utf8');
    assert.doesNotMatch(S, /angel|天使|使者|ангел|son of|神子|神的儿子|сын[уа]? Бож/i); assert.doesNotMatch(S, /3:22|6:24/); assert.doesNotMatch(G, /names\(kit, \[\[['"]man/); assert.doesNotMatch(G, /id: 'man'/);
    const cards = JSON.parse(readFileSync(new URL('../../public/data/games/daniel-cards.json', import.meta.url), 'utf8')); assert.ok(cards['27.3.25']); assert.ok(!cards['27.3.22'] && !cards['27.6.24']);
});
test('Elijah: what is not played is said, and not shown; God speaks in words only, and nothing of ours says he is in the fire or in a figure', () => {
    const S = readFileSync(new URL('../../src/games/games/elijah/strings.ts', import.meta.url), 'utf8'), G = readFileSync(new URL('../../src/games/games/elijah/game.ts', import.meta.url), 'utf8'), W_ = readFileSync(new URL('../../src/games/games/elijah/world.ts', import.meta.url), 'utf8');
    assert.doesNotMatch(S, /Trinity|三位一体|位格|Троиц|Jesus|耶稣|Иисус/i); assert.doesNotMatch(G + W_, /[Aa]ngel|\bGOD\b|YAHWEH/); assert.match(S, /ours4:.*18:40/); assert.match(S, /ours4:.*only as|ours4:.*as fire only/);
    const cards = JSON.parse(readFileSync(new URL('../../public/data/games/elijah-cards.json', import.meta.url), 'utf8')); assert.ok(cards['11.18.38']); assert.ok(!cards['11.18.40'] && !cards['11.18.28']);
});
test('Manna: the glory in the cloud and the ark are not drawn, and the notes say so', () => {
    const S = readFileSync(new URL('../../src/games/games/manna/strings.ts', import.meta.url), 'utf8'), W_ = readFileSync(new URL('../../src/games/games/manna/world.ts', import.meta.url), 'utf8');
    assert.match(S, /ours1:.*16:10/); assert.match(S, /ours5:.*closed curtain/); assert.doesNotMatch(W_, /cherub|glory/i);
});
test('Esther: the end of Haman is told in the notes and played nowhere; that the Hebrew book does not name God is said', () => {
    const at = (f: string) => readFileSync(new URL(`../../src/games/games/esther/${f}.ts`, import.meta.url), 'utf8'), S = at('strings'), lines = S.split('\n');
    for (const l of lines) if (/hanged|gallows|木架|повес/i.test(l)) assert.match(l, /^\s*says4:/); assert.match(S, /says4:.*7:3–10/); assert.match(S, /says2:.*does not mention God by name/); assert.match(S, /says5:.*9:1–16/);
    assert.doesNotMatch(at('game') + at('world'), /\bgallows|\bhanged/i); assert.doesNotMatch(S, /耶和华|the LORD/);
    const cards = JSON.parse(readFileSync(new URL('../../public/data/games/esther-cards.json', import.meta.url), 'utf8')); assert.ok(cards['17.5.2'] && cards['17.8.17']); assert.ok(!cards['17.7.10'] && !cards['17.8.11'] && !cards['17.9.5']);
});
