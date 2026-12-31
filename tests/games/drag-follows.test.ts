import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { bindInput } from '../../src/games/engine/input.ts';
import { CameraRig } from '../../src/games/engine/camera.ts';

/** One finger from the middle of the canvas by (dx, dy). Returns how far a stone on the ground went across the screen (right and down are +). */
function drag(dx: number, dy: number, yaw: number) {
    const on: Record<string, (e: unknown) => void> = {}, had = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { value: { addEventListener() { }, removeEventListener() { } }, configurable: true });
    try {
        const canvas = { addEventListener: (k: string, f: (e: unknown) => void) => { on[k] = f; }, removeEventListener() { }, setPointerCapture() { } }, rig = new CameraRig([-200, -200, 200, 200]);
        rig.frame([0, 0], 1, yaw);
        const stone = () => { rig.update(300, 300, 1, 1); const v = new Vector3(5, 0, 5).project(rig.camera); return [v.x * 150, -v.y * 150] as const; };
        bindInput(canvas as unknown as HTMLCanvasElement, rig, () => { }, () => { });
        const a = stone(), send = (type: string, x: number, y: number) => on[type]!({ pointerId: 1, clientX: x, clientY: y, buttons: 1, button: 0, type });
        send('pointerdown', 150, 150); for (let i = 1; i <= 10; i++) send('pointermove', 150 + dx * i / 10, 150 + dy * i / 10); send('pointerup', 150 + dx, 150 + dy);
        const b = stone(); return [b[0] - a[0], b[1] - a[1]] as const;
    } finally { if (had) Object.defineProperty(globalThis, 'document', had); else delete (globalThis as { document?: unknown }).document; }
}
test('the ground goes with the finger, right, left, up and down, from all four sides', () => {
    for (let q = 0; q < 4; q++) for (const [dx, dy] of [[60, 0], [-60, 0], [0, 60], [0, -60]] as const) {
        const [x, y] = drag(dx, dy, Math.PI / 4 + q * Math.PI / 2);
        assert.ok(Math.abs(x - dx) <= 12 && Math.abs(y - dy) <= 12, `quarter ${q}: finger ${dx},${dy} but the ground went ${x.toFixed(1)},${y.toFixed(1)}`);
    }
});
