import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { S } from '../../src/games/games/sower/strings.ts';
import * as V from '../../src/games/games/sower/world.ts';
import { sower } from '../../src/games/games/sower/game.ts';
import type { Words } from '../../src/games/core/contracts.ts';

const all = (): [string, Words][] => Object.entries(S).flatMap(([k, v]) => Array.isArray(v) ? v.map((w, i): [string, Words] => [`${k}${i}`, w]) : [[k, v as Words]]);
const drawn = ['game', 'world'].map(f => readFileSync(new URL(`../../src/games/games/sower/${f}.ts`, import.meta.url), 'utf8')).join('\n');

test('Jesus tells the parable in words and is never a figure in the sower', () => {
    for (const [k, w] of all()) if (/Jesus|耶稣|Иисус/.test(w.en + w.zh + w.ru)) assert.ok(['intro', 'says1', 'likely1'].includes(k), k);
    assert.doesNotMatch(drawn, /Jesus|耶稣|Иисус|evil|satan|devil/i);
});
test('the evil one is named only in the words about Matthew 13:19 and the note that he is not drawn', () => {
    for (const [k, w] of all()) if (/evil one|恶者|лукав/.test(w.en + w.zh + w.ru)) assert.ok(['says5', 'ours5'].includes(k), k);
});
test('a hundred, sixty and thirty are really laid out, in rows of ten', () => {
    const cloth = V.counted(0).length;
    for (const n of V.COUNTS) assert.equal(V.counted(n).length - cloth, n);
    assert.equal(new Set(V.counted(100).slice(cloth).map(b => b[2])).size, 10);
});
test('the five stages follow the parable verse by verse', () => {
    assert.deepEqual(sower.stages.map(s => s.ref.v), [4, 6, 7, 8, 23]);
    assert.equal(V.reaped(V.CLUMPS.map(() => false), 0).length, V.standing(4, 0, () => false).length + V.CLUMPS.flatMap((_, i) => V.swath(i)).length);
});
