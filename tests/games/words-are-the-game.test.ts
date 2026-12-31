import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Card, GameDef, Quest } from '../../src/games/core/contracts.ts';
/* setLocale belongs to the page: it writes <html lang>, keeps the reader's choice and fetches the 繁體 table. Here it only has to switch the
   table, so the page's three doors are opened onto this machine: the document, the store, and the file the page would fetch. */
import { registerHooks, stripTypeScriptTypes } from 'node:module';
registerHooks({ load(url, context, next) {
    if (url.endsWith('/src/locale.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }).replaceAll('import.meta.env.BASE_URL', JSON.stringify('/')), shortCircuit: true };
    return next(url, context);
} });
Object.assign(globalThis, { document: { documentElement: {} }, localStorage: { getItem: () => null, setItem() {} },
    fetch: async (u: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public${u}`, 'utf8')) }) });
const { setLocale } = await import('../../src/locale.ts');
const { quests } = await import('../../src/games/core/state.ts');
const { wordsOf, remaining, placeOf, stepOf, fixedThings, DROP } = await import('../../src/games/core/guide.ts');
const { taskLine, cubits, storey } = await import('../../src/games/ui/strings.ts');
import { ark, read } from './helpers.ts';   // helpers reach no page module
const games = [ark, read('src/games/data/tabernacle.json') as GameDef, read('src/games/data/temple.json') as GameDef];
const cardsOf = (g: GameDef, q: Quest, ed: string): Card[] => JSON.parse(readFileSync(`public/data/games/${g.id}-cards.json`, 'utf8'))[q.id]?.[ed] ?? [];
const css = readFileSync('src/games/game.css', 'utf8'), main = readFileSync('src/games/main.ts', 'utf8');
const LOCALES = ['en', 'zh-Hans', 'zh-Hant', 'ru'] as const;

test('a word to be taken is marked from the first look, and taking it moves not one glyph (Paul 2026-12-26: 高三十肘 looked like plain text, and the line re-wrapped)', () => {
    // one box for both states: the chip carries the padding, margin and border, and the two states differ only in colour
    const chip = /\.take \.g-chip\{([^}]*)\}/.exec(css)?.[1] ?? '';
    for (const prop of ['padding', 'margin', 'border']) assert.match(chip, new RegExp(`${prop}:`), `the chip sets its own ${prop}`);
    assert.match(css, /\.take\[aria-pressed=false\] \.g-chip\{[^}]*border-color:var\(--gold-dim\)/, 'untaken: a gold outline');
    assert.match(css, /\.take\[aria-pressed=false\] \.g-chip\{[^}]*box-shadow:0 1\.5px 0/, 'untaken: a little raised');
    assert.match(css, /\.take\[aria-pressed=true\] \.g-chip\{[^}]*background:linear-gradient\(var\(--gold-bright\)/, 'taken: filled gold');
    const taken = [...css.matchAll(/\.take\[aria-pressed=true\]\{([^}]*)\}/g)].map(m => m[1]).join(';');
    assert.match(taken, /padding:0;margin:0/, 'the button itself keeps no padding in either state: that was the re-wrap');
    assert.match(css, /\.take\{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none\}/);
    assert.match(css, /\.take \.g-chip\{[^}]*-webkit-touch-callout:none/, 'on an iPhone a finger resting on a word must not start a selection or the magnifier');
});
test('every word of the verse is a button of its own, and the counter counts them all', () => {
    let n = 0;
    for (const g of games) for (const q of quests(g)) for (const ed of ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh']) {
        const cards = cardsOf(g, q, ed), words = wordsOf(cards);
        assert.equal(words.length, cards.filter(c => c.ref.role !== 'chip').flatMap(c => c.takes).length, `${g.id}/${q.id}/${ed}`);
        assert.equal(new Set(words.map(w => w.key)).size, words.length, `${q.id}/${ed}: every word has its own key`);
        assert.equal(remaining(cards, new Set(words.slice(0, 1).map(w => w.key))).length, Math.max(0, words.length - 1));
        if (q.mech !== 'watch' && ed === 'bsb-yhwh') { assert.ok(words.length > 0, `${q.id} has words to take`); n++; }
    }
    assert.ok(n > 40, `${n} quests with words`);
});
test('a word goes to its own measure, or to the one place on the ground; never to another word’s measure', () => {
    for (const g of games) for (const q of quests(g)) {
        const slots = Object.keys(q.expect.dims ?? {});
        for (const t of q.takes['bsb-yhwh']) {
            const place = placeOf(q, t);
            assert.ok(place === DROP || slots.includes(place), `${q.id}: ${t.slot}`);
            if (typeof t.value === 'number' && slots.includes(t.slot)) assert.equal(place, t.slot, `${q.id}: ${t.slot} keeps its own place`);
        }
        const left = wordsOf(cardsOf(g, q, 'bsb-yhwh'));
        assert.equal(stepOf(q, left, false), q.mech === 'watch' ? 'watch' : left.length ? (placeOf(q, left[0]!.take) === DROP ? 'words' : 'measure') : 'build');
        assert.equal(stepOf(q, [], false), q.mech === 'watch' ? 'watch' : 'build');
    }
});
test('the line above the buttons always says what to do, in all four languages, and keeps the answer back where the quest is a question', async () => {
    const think = ['a4.2', 's3.3', 's4.1', 's5.2', 't3.3', 't4.3'];
    for (const locale of LOCALES) {
        await setLocale(locale, false);
        for (const g of games) for (const q of quests(g)) {
            const left = wordsOf(cardsOf(g, q, locale === 'zh-Hans' ? 'cuvs-yhwh' : locale === 'zh-Hant' ? 'cuvs-yhwh-tr' : locale === 'ru' ? 'rst-yhwh' : 'bsb-yhwh'));
            for (const teach of [false, true]) {
                const line = taskLine(stepOf(q, left, false), q, left[0]?.take.text ?? '', left.length, teach);
                assert.ok(line.trim().length > 4, `${q.id}/${locale}: empty`);
                assert.ok(line.length < 110, `${q.id}/${locale}: ${line.length} characters is a speech, not a line`);
                if (think.includes(q.id) && !teach && left.length) assert.ok(!line.includes(left[0]!.take.text), `${q.id}: the line gives the answer away`);
            }
        }
    }
    await setLocale('en', false);
});
test('a measure is said with its unit and its storey by name, in all four languages', async () => {
    for (const locale of LOCALES) {
        await setLocale(locale, false);
        for (const n of [1, 2.5, 5, 11, 21, 100]) { const s = cubits(n); assert.match(s, new RegExp(String(n).replace('.', '[.,]')), `${locale}/${n}`); assert.ok(s.replace(/[\d., ]/g, '').length > 0, `${locale}/${n}: no unit`); }
        for (const i of [1, 2, 3]) assert.ok(!/\d/.test(storey(i)), `${locale}: a storey is named, not numbered`);
    }
    await setLocale('en', false);
});
test('a thing in the picture that stands for a word really is one of that quest’s words, and stands within the frame of the quest', () => {
    const subjects: Record<string, [number, number, number, number, number]> = {};
    for (const g of games) for (const q of quests(g)) {
        const things = fixedThings(q.id, {});
        if (!things.length) continue;
        const values = new Set(q.takes['bsb-yhwh'].map(t => t.value));
        for (const t of things) assert.ok(values.has(t.value), `${q.id}: the picture offers ${t.value}, which the verse does not`);
        assert.ok(things.every(t => t.reach >= 3), `${q.id}: a reach a finger can hit`);
        void subjects;
    }
    assert.ok(fixedThings('a1.1', {}).length >= 4 && fixedThings('s1.2', {}).length >= 4);
});
test('Build waits, says how many are missing, and the hand is taught once a game', () => {
    assert.match(main, /ready \? send\(\{ type: 'check' \}\) : notYet\(\)/, 'a Build pressed too early answers, it does not sit there');
    assert.match(main, /ready && readyFor !== current\.id \? 'g-ready'/, 'it swells once, when it becomes green');
    assert.match(main, /build\.setAttribute\('aria-disabled', 'true'\)/);
    assert.match(main, /missing\(left\)/, 'it says how many words are still to come');
    assert.match(main, /record\.achievements\[demoKey\(\)\] \|\|= Date\.now\(\)/, 'the lesson is remembered, so it is shown once');
    assert.match(main, /label\('how'\)/, 'How to play can be opened again');
    assert.match(css, /\.g-task\{display:flex/, 'the line is always there, not a toast that fades');
});

test('every creature in the three games can say its name, in all four languages', async () => {
    const { ANIMAL_KINDS } = await import('../../src/games/engine/figures.ts');
    const { beastName } = await import('../../src/games/ui/strings.ts');
    const { setLocale } = await import('../../src/locale.ts');
    for (const lang of ['en', 'zh-Hans', 'zh-Hant', 'ru'] as const) {
        setLocale(lang);
        for (const kind of ANIMAL_KINDS) {
            const n = beastName(kind);
            assert.ok(n && n.length <= 14, `${kind} in ${lang}: ${n}`);
            if (lang.startsWith('zh')) assert.ok(/^[\u3400-\u9fff]+$/.test(n), `${kind} in ${lang} is written in its own script: ${n}`);
            if (lang === 'ru') assert.ok(/^[а-яёА-ЯЁ]+$/.test(n), `${kind} in Russian: ${n}`);
        }
        assert.notEqual(beastName('sheep'), beastName('goat'));
    }
    assert.equal(beastName('nothing'), '');
});
