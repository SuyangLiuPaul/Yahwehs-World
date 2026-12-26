import test from 'node:test';
import assert from 'node:assert/strict';
import { CAPITAL, QUEST_YAW, TEMPLE_SUBJECTS } from '../../src/games/games/temple/world.ts';
import { templePart, CAPITAL_PROFILE } from '../../src/games/games/temple/parts.ts';

test('B4R2 (P1-10 b): s4.3 frames the capital alone, from the north-east; the capital is round, five cubits on the 18-cubit shaft', () => {
    assert.equal(TEMPLE_SUBJECTS['s4.3'], CAPITAL); assert.ok(CAPITAL[5]! >= 16 && CAPITAL[5]! <= 17.5, 'only the head of the shaft'); assert.ok(CAPITAL[4]! >= 23 && CAPITAL[4]! < 24);
    assert.equal(QUEST_YAW['s4.3'], Math.PI * 3 / 4);
    const cap = templePart('pillar').filter(b => b[1] >= 18);
    assert.ok(cap.every(b => /^bronze@f-?1?0?$/.test(b[6])), 'cast-metal tones');
    assert.equal(Math.max(...cap.map(b => b[1] + b[4])), 23); assert.equal(Math.min(...cap.map(b => b[1])), 18);
    for (const [h, r] of CAPITAL_PROFILE) {
        const row = cap.filter(b => b[1] <= 18 + h + .01 && b[1] + b[4] >= 18 + h + .24);
        const far = Math.max(...row.flatMap(b => [[b[0], b[2]], [b[0] + b[3], b[2]], [b[0], b[2] + b[5]], [b[0] + b[3], b[2] + b[5]]].map(([x, z]) => Math.hypot(x!, z!))));
        assert.ok(far <= r + .3 && far >= r - .15, `round at ${h}: farthest corner ${far.toFixed(2)} for radius ${r}`);
        assert.ok(Math.max(...row.map(b => b[0] + b[3])) >= r - .15 && Math.max(...row.map(b => b[2] + b[5])) >= r - .15);
    }
});
