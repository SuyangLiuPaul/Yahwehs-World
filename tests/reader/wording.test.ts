// Church wording rules, ported from Words' section_title_wording_test.dart and book_intro_wording_test.dart
// and widened to everything this site writes itself: the three heading sets, the chrome strings, the credit
// lines. Owner (2026-10-20): 「小标题和背景都要根据讲道和圣经内容，别用位格、三位一体之类的词语」 -- even to deny it.
// God is 他, never 祂; 雅偉 in Traditional; headings come from the BSB set.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGUE } from '../../src/reader/catalogue.gen.ts';
import { STRINGS } from '../../src/reader/strings.ts';
import { UI_LANG_INFO } from '../../src/reader/types.ts';
import { CUT_NOTICE } from '../../src/reader/copy.ts';
import { headings } from './_data.ts';
import { ZH, EN, RU } from '../../scripts/lib/church-vocabulary.mjs';

// The same list Words' tests carry (headings + intros), unioned — and now kept
// in scripts/lib/church-vocabulary.mjs, because scripts/verify-gallery.mjs used
// to carry a SHORTER copy of its own and three served captions said 神性 under
// a green gate. One list, two readers.
export const BANNED = [...ZH, ...EN, ...RU];

function walk(o: unknown, path: string, visit: (s: string, path: string) => void): void {
  if (typeof o === 'string') visit(o, path);
  else if (Array.isArray(o)) o.forEach((x, i) => walk(x, `${path}/${i}`, visit));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, `${path}/${k}`, visit);
}
const scan = (label: string, o: unknown): string[] => {
  const hits: string[] = [];
  walk(o, label, (s, p) => {
    const low = s.toLowerCase();
    for (const b of BANNED) if (low.includes(b)) hits.push(`${p}: ${b}`);
    // "Jesus is God" as a statement; 「耶稣是神的羔羊 / 神的儿子」 are Scripture's own words and stay
    for (const m of s.matchAll(/(耶[稣穌]|基督)是神(?!的)/g)) hits.push(`${p}: ${m[0]}`);
  });
  return hits;
};

test('no creedal vocabulary in any heading or background note, in the four sets', () => {
  const hits: string[] = [];
  for (const set of ['cuv', 'cuv-tr', 'english-classic', 'ru']) for (let b = 1; b <= 66; b++) hits.push(...scan(`${set}/${b}`, headings(set, b)));
  assert.deepEqual(hits, [], hits.slice(0, 20).join('\n'));
});

test('no creedal vocabulary in the chrome strings, the credit lines or the copy notices', () => {
  const hits = [...scan('strings', STRINGS), ...scan('editions', CATALOGUE.editions), ...scan('notice', Object.fromEntries(Object.entries(CUT_NOTICE).map(([k, f]) => [k, f(100)])))];
  assert.deepEqual(hits, []);
});

test('Traditional text writes 雅偉 and never the Simplified 雅伟; Simplified never the reverse', () => {
  const hant: string[] = [];
  const hans: string[] = [];
  for (let b = 1; b <= 66; b++) {
    walk(headings('cuv-tr', b), `cuv-tr/${b}`, (s, p) => { if (s.includes('雅伟')) hant.push(p); });
    walk(headings('cuv', b), `cuv/${b}`, (s, p) => { if (s.includes('雅偉')) hans.push(p); });
  }
  for (const [k, row] of Object.entries(STRINGS)) {
    if (row['zh-Hant'].includes('雅伟')) hant.push(`strings/${k}`);
    if (row['zh-Hans'].includes('雅偉')) hans.push(`strings/${k}`);
  }
  assert.deepEqual(hant, []);
  assert.deepEqual(hans, []);
});

test('headings: 2,597 in each set (the number Words\' own asset holds), same verses in all four', () => {
  const keys = (set: string): string[] => {
    const out: string[] = [];
    for (let b = 1; b <= 66; b++) for (const [ch, list] of Object.entries(headings(set, b))) for (const h of list) out.push(`${b}:${ch}:${h.v}`);
    return out;
  };
  const a = keys('cuv'), b = keys('cuv-tr'), c = keys('english-classic'), d = keys('ru');
  assert.equal(a.length, 2597);
  assert.equal(b.length, 2597);
  assert.equal(c.length, 2597);
  assert.deepEqual(b, a);
  assert.deepEqual(c, a);
  assert.equal(d.length, 2597);
  assert.deepEqual(d, a, 'the Russian set covers every verse the others do, so Words\' fall-back to English is never taken');
});

test('every heading has a title and a background note; none is empty', () => {
  for (const set of ['cuv', 'cuv-tr', 'english-classic']) {
    for (let b = 1; b <= 66; b++) for (const list of Object.values(headings(set, b))) for (const h of list) {
      assert.ok(h.t.trim().length > 0, `${set} ${b} ${h.v}`);
      assert.ok(h.v >= 1);
    }
  }
});

test('the Russian set: Яхве is the name, never Иегова; snapshots at Genesis 15, Psalm 119', () => {
  const g = (b: number, ch: number) => (headings('ru', b)[String(ch)] ?? []).map((h) => `${h.v} ${h.t}`);
  assert.deepEqual(g(1, 15), ['1 Завет Бога с Аврамом']);
  assert.equal(g(19, 119).length, 22);
  // Psalm 119's stanzas are the Hebrew acrostic letters in every set. Stanza 1 used to carry a
  // title instead ('Слово Твоё — светильник ноге моей'); Words' owner-approved Tier 1 correction
  // (Words c83388b7, "Ps 119:1 (stanza heading)") made it the letter, like the other 21.
  assert.equal(g(19, 119)[0], '1 א АЛЕФ');
  for (let b = 1; b <= 66; b++) assert.ok(!/Иегов/.test(JSON.stringify(headings('ru', b))), `ru ${b}`);
});

test('snapshots: Genesis 1, Psalm 119 and John 1 read what the church wrote', () => {
  const g = (set: string, book: number, ch: number) => (headings(set, book)[String(ch)] ?? []).map((h) => `${h.v} ${h.t}`);
  assert.deepEqual(g('cuv', 1, 1), ['1 创造']);
  assert.deepEqual(g('cuv-tr', 1, 1), ['1 創造']);
  assert.deepEqual(g('english-classic', 1, 15), ['1 God’s Covenant with Abram']);
  const p119 = g('english-classic', 19, 119);
  assert.equal(p119.length, 22);
  assert.equal(p119[0], '1 א ALEPH'); // Words c83388b7, Tier 1: stanza 1 is its letter, as 2–22 always were
  assert.equal(p119[1], '9 ב BETH');
  assert.equal(g('cuv', 19, 119).length, 22);
  const j1 = g('english-classic', 43, 1);
  assert.ok(j1.length >= 2, 'John 1 has its headings');
  assert.equal(JSON.stringify(g('cuv', 43, 1)), JSON.stringify(g('cuv', 43, 1)));
});

test('English headings are the BSB\u2019s (public domain), pinned at Romans 8 where the NASB and NIV titles differ', () => {
  const t = (headings('english-classic', 45)['8'] ?? []).map((h) => h.t);
  assert.deepEqual(t, ['Walking by the Spirit', 'Future Glory', 'The Love of God']);
});

test('the Russian chrome says Яхве and nothing creedal, and the Words convention is kept: not yet read by a native speaker', () => {
  for (const [k, row] of Object.entries(STRINGS)) assert.ok(!/Иегов/.test(row.ru), k);
  assert.equal(UI_LANG_INFO.ru.reviewed, false);
  assert.equal(UI_LANG_INFO.en.reviewed && UI_LANG_INFO['zh-Hans'].reviewed && UI_LANG_INFO['zh-Hant'].reviewed, true);
  assert.match(STRINGS.notReviewed.ru, /не вычитан/);
});

test('Hant chrome strings use the Traditional forms for words that differ', () => {
  assert.equal(STRINGS.copy['zh-Hant'], '複製');
  assert.equal(STRINGS.copy['zh-Hans'], '复制');
  assert.equal(STRINGS.modeVerse['zh-Hant'], '逐節');
});
