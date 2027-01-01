import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { passover } from '../../src/games/games/passover/game.ts';
import { S } from '../../src/games/games/passover/strings.ts';

const cards = JSON.parse(readFileSync('public/data/games/passover-cards.json', 'utf8'));
const text = JSON.stringify(cards);

test('the passover cards carry every verse the game shows, with the name and never 耶和华', () => {
    assert.doesNotMatch(text, /耶和华|耶和華|Jehovah/);
    assert.match(text, /雅伟/); assert.match(text, /Yahweh/);
    const data = JSON.parse(readFileSync('src/games/data/passover.json', 'utf8'));
    const have = new Set(data.verses.map((v: { c: number; v: number }) => `${v.c}:${v.v}`));
    for (const s of passover.stages) for (const r of [s.ref, ...s.reading ?? []]) assert.ok(have.has(`${r.c}:${r.v}`), `${r.c}:${r.v}`);
    assert.ok(have.has(`${passover.finish.ref.c}:${passover.finish.ref.v}`));
});

test('the night is not shown and the death of the firstborn is not among the verses read on their own', () => {
    for (const s of passover.stages) for (const r of [s.ref, ...s.reading ?? []]) assert.ok(!(r.c === 12 && (r.v === 29 || r.v === 30)), `${r.c}:${r.v}`);
});

test('the game’s own words never speak of killing or of the firstborn', () => {
    for (const w of Object.values(S)) for (const line of [w.en, w.zh, w.ru]) assert.doesNotMatch(line, /firstborn|kill|slaughter|destroyer|长子|宰|杀|灭命|первенц|заколо|губител/i);
});
