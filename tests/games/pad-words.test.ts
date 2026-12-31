import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UI, HANT } from '../../src/games/ui/strings.ts';
import { cssRules } from './helpers.ts';
const text = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('W17: every arrow of the move pad shows a short word, and the word is part of its accessible name in en, zh and ru', () => {
    const main = text('src/games/main.ts'), pad = main.slice(main.indexOf("if (current.mech === 'place' && current.expect.zone) {"), main.indexOf('function momentCard()'));
    const steps = [...pad.matchAll(/worded\(arrow\('\w+', label\('(\w+)'\), '([xyz])', (-?1), '\w+'\), '(\w+)'\)/g)].map(m => [m[1]!, m[4]!, m[2]! + m[3]!]);
    assert.deepEqual(steps.map(s => s[2]).sort(), ['x-1', 'x1', 'y-1', 'y1', 'z-1', 'z1'], 'all six ways');
    assert.doesNotMatch(pad, /pad\.append\(arrow\(|\), arrow\(/, 'no arrow without its word');
    for (const [name, word] of steps) for (const i of [0, 1, 2]) {
        const full = UI[name as keyof typeof UI][i]!, short = UI[word as keyof typeof UI][i]!;
        assert.ok(short.length > 0 && short.length <= 8, short);
        assert.ok(full.toLowerCase().includes(short.toLowerCase()), `"${short}" is heard in "${full}"`);
    }
    assert.equal(HANT.toBack, '後', 'not the character for a queen');
    assert.match(main, /b\.append\(el\('small', '', label\(word\)\)\)/);
    const rule = cssRules(text('src/games/game.css')).find(r => r.selector === '.g-pad .g-step-btn');
    assert.ok(rule && /min-width:52px/.test(rule.body) && /min-height:48px/.test(rule.body), 'at least 44 px to touch');
});
