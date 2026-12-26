import test from 'node:test';
import assert from 'node:assert/strict';
import { SceneDissolve, CUT_MS, FADE_MS, covered, cutSample } from '../../src/games/engine/dissolve.ts';

test('checkerboard sweeps in/out in <=600ms and reduced motion is a plain 120ms cross-fade', () => {
    assert.ok(CUT_MS <= 600); assert.equal(FADE_MS, 120);
    assert.equal(covered(0, 0, 8, 8, .5), true);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { assert.equal(covered(x, y, 8, 8, .5), true); assert.equal(covered(x, y, 8, 8, 1), false); }
    assert.notEqual(covered(1, 0, 8, 8, .08), covered(0, 0, 8, 8, .08));
    assert.equal(cutSample(60, true).oldOpacity, .5); assert.equal(cutSample(120, true).done, true); assert.equal(cutSample(600).done, true);
});
test('real dissolve lifecycle stays pointer-transparent, cleans up without RAF, and interrupts without orphan overlays', async () => {
    const original = { document: globalThis.document, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame };
    const layers: any[] = [], fills: unknown[] = [];
    const source: any = { width: 64, height: 48, getBoundingClientRect: () => ({ left: 0, top: 0, width: 128, height: 96 }) };
    Object.assign(globalThis, { requestAnimationFrame: () => 1, cancelAnimationFrame: () => {}, document: {
        createElement: () => ({ style: {}, setAttribute() {}, remove() { layers.splice(layers.indexOf(this), 1); }, getContext: () => ({ drawImage() {}, clearRect() {}, fillRect: (...args: unknown[]) => fills.push(args) }) }),
        body: { append: (layer: unknown) => layers.push(layer) }
    } });
    const dissolve = new SceneDissolve();
    try {
        dissolve.play(source, false, 8); assert.equal(layers.length, 1); assert.equal(layers[0].style.pointerEvents, 'none');
        const count = fills.length; dissolve.play(source, true, 8); assert.equal(layers.length, 1);
        assert.equal(fills.length, count, 'reduced fade does not draw checker squares');
        await new Promise(r => setTimeout(r, FADE_MS + 30)); assert.equal(layers.length, 0, 'timeout removes overlay with suspended RAF');
        dissolve.play(source, false, 8); await new Promise(r => setTimeout(r, CUT_MS + 30)); assert.equal(layers.length, 0);
        dissolve.play(source, false, 8); dissolve.cancel(); assert.equal(layers.length, 0);
    } finally { dissolve.cancel(); Object.assign(globalThis, original); }
});
