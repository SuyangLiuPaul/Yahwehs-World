/** Real unchanged Ark builder, with only raster texture/image IO replaced. Geometry/count code runs in Node. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ark } from './helpers.ts';
import { quests } from '../../src/games/core/state.ts';
test('Ark game measures equal the real walk builder counts, including decks, door and opening', async () => {
    const before = { document: globalThis.document, fetch: globalThis.fetch, texture: T.TextureLoader.prototype.loadAsync };
    const context = new Proxy({ getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), createLinearGradient: () => ({ addColorStop() { } }), createRadialGradient: () => ({ addColorStop() { } }) }, { get: (target, key) => Reflect.get(target, key) ?? (() => { }) });
    Object.assign(globalThis, { document: { createElement: () => ({ width: 1, height: 1, getContext: () => context }) }, fetch: async () => { throw new Error('image IO disabled in count test'); } });
    T.TextureLoader.prototype.loadAsync = async () => new T.Texture({ width: 1, height: 1 });
    try {
        const { buildArk } = await import('../../src/walk/ark.ts');
        const walk = buildArk(.445);
        await walk.ready;
        const qs = quests(ark), by = (id: string) => qs.find(q => q.id === id)!;
        assert.equal(walk.counts.lengthCubits, by('a1.2').expect.dims!.length);
        assert.equal(walk.counts.widthCubits, by('a1.2').expect.dims!.width);
        assert.equal(walk.counts.heightCubits, by('a1.3').expect.dims!.height);
        assert.equal(walk.counts.decks, by('a2.1').expect.count);
        assert.equal(walk.counts.doors, 1);
        assert.equal(walk.counts.lightCubits, by('a3.2').expect.dims!.height);
        assert.equal(walk.counts.people, 8);
        walk.group.traverse(o => { if (o instanceof T.Mesh) {
            o.geometry.dispose();
            for (const m of Array.isArray(o.material) ? o.material : [o.material])
                m.dispose();
        } });
    }
    finally {
        globalThis.document = before.document;
        globalThis.fetch = before.fetch;
        T.TextureLoader.prototype.loadAsync = before.texture;
    }
});
