import test from 'node:test';
import assert from 'node:assert/strict';
import { lead } from '../../src/games/field/steps.ts';

test('a led person who stopped just short of the ring can still be led into it', async () => {
    let walked = 0;
    const told = {
        n: 0, busy: false,
        kit: { alive: () => true, sound() {}, wait: async () => {}, scene: { at: () => [walked, 0, 0], walk: async () => {} } },
        did() { this.n++; },
    };
    const road = { pts: [[0, 0], [10, 0], [20, 0]], far: [0, 10, 20], way: (_a: number, b: number) => { walked = b; return [[b, 0]]; }, at: () => [0, 0, 0], near: () => 0 };
    const part = lead(told as never, 'q0', {} as never, road as never);
    const drag = async (s: number) => { road.near = () => s; part.own()!.move!({ ground: [0, 0] } as never); await new Promise(r => setTimeout(r, 0)); };
    await drag(19.85); // one long drag: past the first ring, stopping just short of the second
    assert.equal(told.n, 1);
    await drag(20);    // the finger reaches the ring
    assert.equal(told.n, 2);
});
