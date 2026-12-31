// The passage at the head of a Measures card stands in quotation style with its reference, so it has to be the words of our own editions
// (BSB, the church's Union Version, the Synodal with the name restored), not another translation's and not a paraphrase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
const specsUrl = new URL('../../src/structures/specs.ts', import.meta.url).href;
registerHooks({ load(url, context, next) { if (url === specsUrl) return { format: 'module', shortCircuit: true, source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8')).replaceAll('import.meta.env.VITE_SURFACE', "'gallery'") }; return next(url, context); } });
const { STRUCTURES } = await import(specsUrl);
const { CARDS_RU } = await import('../../src/structures/specs-ru.ts');

const BOOK: Record<string, number> = { Genesis: 1, Exodus: 2, Numbers: 4, '1 Kings': 11, '2 Chronicles': 14, Nehemiah: 16 };
const WALKS = ['ark', 'tabernacle', 'temple', 'palace', 'nehemiah'];
// the committed text pack: ids BBBCCCVVV; the Synodal there still prints Господь where our edition reads Яхве, so the two are held equal
const pack = (f: string) => new Map<number, string>(JSON.parse(readFileSync(`data/text/bible/${f}.json`, 'utf8')).map((v: { id: string | number; text: string }) => [Number(v.id), v.text]));
const TEXT: Record<string, Map<number, string>> = { 'bsb-yhwh': pack('bsb-yhwh'), 'cuvs-yhwh': pack('cuvs-yhwh'), rst: pack('rst') };
const NAME = /(?<!\p{L})(?:Господ(?:ь|а|у|ом|е)|Яхве)(?!\p{L})/gu;
const bare = (s: string) => s.replace(/<note[^>]*>/g, '').replace(NAME, 'Яхве').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]/gu, '');

test('the passage on every Measures card of the five walks is word for word our own edition, in English, Chinese and Russian', () => {
  const cards = STRUCTURES.filter((s: { walk?: string }) => WALKS.includes(s.walk ?? ''));
  assert.ok(cards.length >= 16);
  for (const s of cards) {
    const near = (ed: string) => { const [, book, c, v] = /^((?:\d )?[A-Za-z]+) (\d+):(\d+)/.exec((ed === 'rst' && CARDS_RU[s.id]!.ref) || s.ref)!; let t = ''; for (let i = +v!; i < +v! + 4; i++) t += TEXT[ed]!.get(BOOK[book!]! * 1e6 + +c! * 1e3 + i) ?? ''; return bare(t); };
    for (const [ed, quote] of [['bsb-yhwh', s.textEn], ['cuvs-yhwh', s.textZh], ['rst', CARDS_RU[s.id]!.text]] as const)
      assert.ok(near(ed).includes(bare(quote)), `${s.id} ${ed} ${s.ref}: “${quote}”`);
  }
});

test('a Psalm is cited in Russian by the Russian numbering', () => {
  const ru = readFileSync('src/walk/ru-static/temple.ts', 'utf8');
  assert.match(ru, /Пс 23:3, 121:4/);
});
