import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { read } from './helpers.ts';
test('no presence effects or mostHoly content exists in the slice; engine has no prohibited pass', () => { for (const id of ['ark', 'tabernacle', 'temple']) {
    const g = read(`src/games/data/${id}.json`);
    for (const p of g.parts)
        assert.ok(!p.zone || p.zone !== 'mostHoly' || ['ark', 'poles', 'cherubim', 'veil'].includes(p.id));
    for (const s of g.stages)
        for (const q of s.quests)
            assert.notEqual(q.zone, 'mostHoly');
} for (const f of readdirSync('src/games/engine').filter(f => f.endsWith('.ts'))) {
    const code = readFileSync(`src/games/engine/${f}`, 'utf8');
    assert.doesNotMatch(code, /export\s+(?:class|function|const)\s+\w*(?:bloom|glow|ray)\w*/i);
} });
