import test from 'node:test';
import assert from 'node:assert/strict';
import { snap, inside, footprint, overlaps } from '../../src/games/core/validate.ts';
test('half-cubit snap, rotations, full footprints and overlap are deterministic', () => { assert.equal(snap(1.26, .5), 1.5); assert.equal(snap(-1.26, .5), -1.5); assert.equal(snap(3.3, 1), 3); const p = { footprint: [6, 4] as [
        number,
        number
    ] }; assert.deepEqual(footprint(p, 1), [4, 6]); assert.deepEqual(footprint(p, 2), [6, 4]); const z = { rect: [0, 0, 10, 10] as [
        number,
        number,
        number,
        number
    ], y: [0, 2] as [
        number,
        number
    ], label: { en: 'x', zh: 'x', ru: 'x' } }; assert.equal(inside(z, { x: 3, z: 2 }, footprint(p)), true); assert.equal(inside(z, { x: 2, z: 2 }, footprint(p)), false); assert.equal(inside(z, { x: 5, z: 5, y: 3 }, footprint(p)), false); assert.equal(overlaps({ x: 0, z: 0 }, [2, 2], { x: 2, z: 0 }, [2, 2]), false); assert.equal(overlaps({ x: 0, z: 0 }, [2, 2], { x: 1, z: 0 }, [2, 2]), true); });
