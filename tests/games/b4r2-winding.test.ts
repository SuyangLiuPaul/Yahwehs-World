import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R2 item 1: a box face that looks toward -x or -z is wound to face the camera, so a turned view keeps its walls (and the Sea its flank)', async () => {
    const { boxData } = await import('../../src/games/engine/mesh.ts');
    for (let turn = 0; turn < 4; turn++) {
        const yaw = Math.PI / 4 + turn * Math.PI / 2, d = boxData([[0, 0, 0, 2, 3, 4, 'bronze']], yaw), view = [Math.sin(yaw), .577, Math.cos(yaw)];   // toward the camera
        assert.equal(d.pos.length, 3 * 6 * 3);
        for (let t = 0; t < d.pos.length; t += 9) {
            const a = d.pos.slice(t, t + 3), b = d.pos.slice(t + 3, t + 6), c = d.pos.slice(t + 6, t + 9), u = b.map((v, i) => v - a[i]!), w = c.map((v, i) => v - a[i]!);
            const n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
            assert.ok(n[0]! * view[0]! + n[1]! * view[1]! + n[2]! * view[2]! > 0, `turn ${turn}: triangle ${t / 9} faces the camera`);
        }
    }
});
