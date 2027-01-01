import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { S } from '../../src/games/games/samaritan/strings.ts';
import * as V from '../../src/games/games/samaritan/world.ts';
import { samaritan } from '../../src/games/games/samaritan/game.ts';
import type { Words } from '../../src/games/core/contracts.ts';

const all = Object.entries(S) as [string, Words][];
const drawn = ['game', 'world'].map(f => readFileSync(new URL(`../../src/games/games/samaritan/${f}.ts`, import.meta.url), 'utf8')).join('\n');

test('he who tells the story, and he who asked, are only in the words', () => {
    for (const [k, w] of all) if (/Jesus|耶稣|Иисус|expert|律法师|аконник/.test(w.en + w.zh + w.ru)) assert.ok(['intro', 'says1', 'says5', 'likely5'].includes(k), k);
    assert.doesNotMatch(drawn, /Jesus|耶稣|Иисус|lawyer|expert/i);
});
test('the robbers are never drawn, and the wounded man shows no blood', () => {
    assert.doesNotMatch(drawn, /robber|thief|sword|club/i);
    for (const bound of [[0, 0], [1, 0], [1, 1]]) for (const cloak of [false, true]) for (const b of V.lying(bound, cloak)) assert.doesNotMatch(b[6], /scarlet|robeRed|purple/);
});
test('no reason is given for the two who passed by: the note says that the text has none', () => {
    assert.match(S.ours2.en, /gives no reason/); assert.match(S.ours2.zh, /没有说/); assert.match(S.ours2.ru, /не объясняет/);
    for (const [k, w] of all) assert.doesNotMatch(w.en, /unclean|defil|purity|afraid|coward|heartless|hypocrit/i, k);
});
test('both pass on the other side of the road; the Levite first comes nearer, to that spot', () => {
    const priest = V.passing(.8), levite = V.passing(2.6), d = (p: V.P2) => Math.abs(p[1] - V.LIES[2]);
    for (const way of [priest, levite]) for (const p of way.slice(V.SEES + 1)) assert.ok(d(p) > 9, String(p));
    assert.ok(d(levite[V.SEES]!) < d(priest[V.SEES]!));
});
test('the road goes down at every bend', () => { for (let i = 1; i < V.DOWN_Y.length; i++) assert.ok(V.DOWN_Y[i]! < V.DOWN_Y[i - 1]!); });
test('the stages follow the story verse by verse, and it ends with "Go and do likewise"', () => {
    assert.deepEqual(samaritan.stages.map(s => s.ref.v), [30, 33, 34, 34, 36]); assert.equal(samaritan.finish.ref.v, 37);
});
test('the sign goes back from the one who passed by, with a word, and nothing is counted; the one who stopped takes it', async () => {
    const any: any = new Proxy(() => any, { get: (_, k) => k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 1 : any, apply: () => any }), said: string[] = [];
    const scene = new Proxy({ fly: async () => {}, has: () => true }, { get: (t: any, k) => t[k] ?? (() => undefined) });
    const kit = { scene, say: (w: Words) => said.push(w.en), sound() {}, wait: async () => {}, alive: () => true, tween: async (_: number, f: (x: number) => void) => f(1), changed() {}, still: false } as any;
    const run = samaritan.stages[4]!.make(new Proxy(kit, { get: (t, k) => t[k] ?? (() => undefined) }), { at: 2, done: [] }); run.begin?.();
    for (const who of run.targets!().map(t => t.id).slice(0, 2)) { run.drop!('sign', who); assert.equal(said.pop(), S.notHe.en); assert.equal(run.count().n, 4); }
    run.drop!('sign', run.targets!()[2]!.id); await new Promise(r => setTimeout(r, 20)); assert.equal(run.count().n, 5);
});
