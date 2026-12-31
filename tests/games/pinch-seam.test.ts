import test from 'node:test';
import assert from 'node:assert/strict';
import { bindInput } from '../../src/games/engine/input.ts';
import { CameraRig } from '../../src/games/engine/camera.ts';

/** Two fingers on the canvas; each step gives both places. Returns the quarter turns and the zoom it left. */
function pinch(start: number[], ...steps: number[][]) {
    const on: Record<string, (e: unknown) => void> = {}, had = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { value: { addEventListener() { }, removeEventListener() { } }, configurable: true });
    try {
        const canvas = { addEventListener: (k: string, f: (e: unknown) => void) => { on[k] = f; }, removeEventListener() { }, setPointerCapture() { } }, rig = new CameraRig([-200, -90, 200, 110]), yaw = rig.yaw;
        bindInput(canvas as unknown as HTMLCanvasElement, rig, () => { }, () => { });
        const send = (type: string, p: number[]) => { for (const i of [0, 1]) on[type]!({ pointerId: i + 1, clientX: p[i * 2], clientY: p[i * 2 + 1], buttons: 1 }); };
        send('pointerdown', start); for (const p of steps) send('pointermove', p);
        return { quarters: (rig.yaw - yaw) / (Math.PI / 2), zoom: rig.zoom };
    } finally { if (had) Object.defineProperty(globalThis, 'document', had); else delete (globalThis as { document?: unknown }).document; }
}
test('W5: two level fingers that wobble by a pixel do not turn the view, whichever finger came down first', () => {
    for (const wobble of [1, -1, 3]) for (const [a, b] of [[100, 260], [260, 100]] as const)
        assert.equal(pinch([a, 400, b, 400], [a, 400 + wobble, b, 400], [a, 400 - wobble, b, 400], [a, 400, b, 400 + wobble]).quarters, 0, `${a} ${b} ${wobble}`);
    const wide = pinch([140, 400, 220, 400], [115, 401, 245, 400], [90, 399, 270, 400]);
    assert.equal(wide.quarters, 0); assert.ok(wide.zoom > 1, 'the pinch still zooms');
});
test('W5: a real two-finger turn still turns one quarter, to its own side, also across the seam', () => {
    const at = (deg: number) => { const c = 80 * Math.cos(deg * Math.PI / 180), s = 80 * Math.sin(deg * Math.PI / 180); return [180 + c, 400 + s, 180 - c, 400 - s]; };
    assert.equal(pinch(at(80), at(95), at(115)).quarters, 1); assert.equal(pinch(at(80), at(65), at(45)).quarters, -1);
    assert.equal(pinch(at(170), at(185), at(205)).quarters, 1); assert.equal(pinch(at(-170), at(-185), at(-205)).quarters, -1);
});
