import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { collection } from '../../src/games/core/collection.ts';
import { dioramaModel } from '../../src/games/engine/diorama-model.ts';
import { authoredScene } from '../../src/games/engine/diorama-scenes.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';
import type { GameDef } from '../../src/games/core/contracts.ts';
import { read } from './helpers.ts';

function withCanvasStub<T>(f: () => T): T {
    const before = globalThis.document;
    const context = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) });
    globalThis.document = { createElement: () => ({ getContext: () => context }) } as unknown as Document;
    try { return f(); } finally { globalThis.document = before; }
}
const games = ['ark', 'tabernacle', 'temple'].map(id => read(`src/games/data/${id}.json`) as GameDef);

test('B4 P1-8: every one of the 52 pieces has an authored scene on its own tile, palette-only, with a base that follows the quest', () => withCanvasStub(() => {
    let n = 0; const off: string[] = [];
    for (const game of games) for (const item of collection(game)) {
        const id = item.quest.id, scene = authoredScene(game.id, id);
        assert.ok(scene, `${id} has no authored scene`); n++;
        const want = game.id === 'tabernacle' ? 'sand' : game.id === 'temple' ? 'paving' : ['a6.1', 'a6.2'].includes(id) ? 'water' : 'grass';
        assert.equal(scene!.base, want, `${id} base`);
        for (const b of [...scene!.boxes, ...(scene!.water ?? []), ...(scene!.flames ?? [])]) {
            assert.ok(b.slice(0, 6).every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0, `${id} finite`);
            assert.ok(b[6].split('@')[0]! in PALETTE, `${id}: ${b[6]}`);
            if (!(b[0] >= -9 && b[0] + b[3] <= 9 && b[2] >= -9 && b[2] + b[5] <= 9)) off.push(id);
        }
    }
    assert.deepEqual([...new Set(off)], [], 'boxes leave their 18 x 18 tile');
    assert.equal(n, 52);
}));

test('B4 P1-8: no two pieces of one game are the same picture (geometry hash)', () => {
    withCanvasStub(() => {
        for (const game of games) {
            const seen = new Map<string, string>();
            for (const item of collection(game)) {
                const m = dioramaModel(game, item), h = createHash('sha1').update(JSON.stringify([m.base, m.boxes, m.water, m.flames])).digest('hex');
                assert.ok(!seen.has(h), `${item.quest.id} duplicates ${seen.get(h)}`); seen.set(h, item.quest.id);
            }
        }
    });
});

test('B4 P1-8: water is only under the ark at a6.1 and a6.2; nothing glows or burns on the ark of the covenant, mercy seat or Most Holy Place', () => withCanvasStub(() => {
    for (const game of games) for (const item of collection(game)) {
        const id = item.quest.id, s = authoredScene(game.id, id)!;
        assert.equal(!!s.water && s.base === 'water', ['a6.1', 'a6.2'].includes(id), `${id} water`);
        if (['t4.1', 't4.2', 's3.2', 's3.3', 's6.2'].includes(id)) { assert.ok(!s.flames?.length && !s.smoke && (s.loop ?? 'none') === 'none', `${id} must carry no flame, smoke or glow`); assert.ok(!s.boxes.some(b => ['flame', 'fire'].includes(b[6])), `${id} fire key`); }
    }
}));
