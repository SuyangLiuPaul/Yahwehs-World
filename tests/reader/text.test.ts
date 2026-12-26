// The divine-name rule and the verse-markup rules, ported from Words' divine_name_false_hits_test.dart and
// sanitize_collapse_test.dart; same expectations, over this site's six editions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { allVerses } from './_data.ts';
import { displayPlain, englishDivineName, normalizeDivineNames, sanitizeForCopy, tokenize, tokensToHtml } from '../../src/reader/text.ts';

const key = (b: number, c: number, v: number) => `${b}:${c}:${v}`;
const shown = new Map<string, Map<string, string>>();
const raw = new Map<string, Map<string, string>>();
for (const id of ['bsb-yhwh', 'web-yhwh']) {
  const s = new Map<string, string>(), r = new Map<string, string>();
  for (const [b, c, v, t] of allVerses(id)) { const plain = t.replace(/<[^>]*>/g, ''); r.set(key(b, c, v), plain); s.set(key(b, c, v), sanitizeForCopy(plain)); }
  shown.set(id, s); raw.set(id, r);
}
const at = (ed: string, b: number, c: number, v: number) => shown.get(ed)!.get(key(b, c, v)) ?? '';

test('Revelation 19:16 keeps LORD OF LORDS (the title of Jesus) in every edition that prints it', () => {
  let n = 0;
  for (const ed of shown.keys()) {
    const t = at(ed, 66, 19, 16);
    assert.ok(!t.includes('Yahweh'), ed);
    if ((raw.get(ed)!.get(key(66, 19, 16)) ?? '').includes('LORD OF LORDS')) { n++; assert.ok(t.includes('LORD OF LORDS'), ed); }
  }
  assert.ok(n >= 2);
});

test('New Testament: the divine-name rule adds the name nowhere (the KJV’s four Psalm 110:1 quotations went with it)', () => {
  // When the KJV was served this map held its four quotations of Psalm 110:1. Neither English edition left
  // prints small-capital LORD in the New Testament, so the rule must now add the name in no verse at all;
  // Revelation 19:16's LORD OF LORDS, which is kyrios said of Jesus, is covered by the case above.
  const NT = {} as Record<string, Set<string>>;
  const count = (s: string) => (s.match(/\bYahweh\b|\bYAHWEH\b/g) ?? []).length;
  for (const ed of shown.keys()) {
    const hits = new Set<string>();
    for (const [k, v] of shown.get(ed)!) {
      if (Number(k.split(':')[0]) >= 40 && count(v) > count(raw.get(ed)!.get(k)!)) hits.add(k);
    }
    assert.deepEqual([...hits].sort(), [...(NT[ed] ?? [])].sort(), ed);
  }
});

test('a line in capitals never reads "THE Yahweh"', () => {
  const bad = /\b[A-Z]{2,}[,:;]? Yahweh\b|\bYahweh[,:;]? (?!GOD\b)[A-Z]{2,}\b/;
  for (const ed of shown.keys()) {
    const hits = [...shown.get(ed)!].filter(([, v]) => bad.test(v)).map(([k]) => k);
    assert.deepEqual(hits, [], ed);
  }
});

test('the BSB’s 110 unrestored verses: the display rule reads them as the name, and kyrios stays Lord', () => {
  // The ministry's restoration of BSB (Yahweh) is incomplete in the data: 110 verses still print the
  // small-capital "the LORD" (docs/store-listing/world-editions-decision-2026-11-20.md §3). Nothing on screen
  // may show it, which is what src/reader/text.ts is for. This case used to run on the KJV's 5,551 such verses;
  // the KJV was cut on 2026-11-20 and the BSB's residue is now the only real data exercising the rule.
  const residue = [...raw.get('bsb-yhwh')!].filter(([, t]) => /\bLORD\b/.test(t)).map(([k]) => k);
  assert.equal(residue.length, 110, 'the number of BSB verses still printing small-capital LORD');
  for (const k of residue) {
    const t = shown.get('bsb-yhwh')!.get(k)!;
    if (k === '66:19:16') continue; // kyrios in capitals, kept as printed
    assert.ok(!/\bLORD\b/.test(t), `bsb-yhwh ${k} still says LORD: ${t.slice(0, 60)}`);
    assert.match(t, /Yahweh/, `bsb-yhwh ${k} lost the name`);
  }
  const b = (bk: number, c: number, v: number) => at('bsb-yhwh', bk, c, v);
  assert.match(b(1, 3, 11), /asked Yahweh God/);
  assert.match(b(1, 4, 10), /replied Yahweh/);
  // kyrios and Adonai are never the name
  assert.match(b(43, 20, 28), /My Lord and my God/);
  assert.match(b(44, 22, 10), /What should I do, Lord/);
  assert.match(b(23, 6, 1), /I saw the Lord seated/);
  // the inscriptions in capitals, which the BSB prints restored already
  assert.match(b(2, 28, 36), /HOLY TO YAHWEH\.$/);
  assert.match(b(24, 23, 6), /Yahweh Our Righteousness/);
});

test('the divine-name rule still covers the forms no shipped edition prints any more', () => {
  // The KJV and the ASV carried "Lord GOD", "LORD JEHOVAH", "THE LORD" and the capitals inscriptions.
  // Both were cut on 2026-11-20, so these branches of englishDivineName have no real data behind them;
  // they are pinned here so the rule cannot rot before an edition that needs it is added back.
  assert.equal(englishDivineName('Lord GOD, what wilt thou give me'), 'Lord Yahweh, what wilt thou give me');
  assert.equal(englishDivineName('for the LORD JEHOVAH is my strength'), 'for Yah Yahweh is my strength');
  assert.equal(englishDivineName('unto GOD the Lord belong'), 'unto Yahweh the Lord belong');
  assert.equal(englishDivineName('whose name alone is JEHOVAH'), 'whose name alone is YAHWEH');
  assert.equal(englishDivineName('HOLINESS TO THE LORD'), 'HOLINESS TO YAHWEH');
  assert.equal(englishDivineName('THE LORD OUR RIGHTEOUSNESS'), 'YAHWEH OUR RIGHTEOUSNESS');
  assert.equal(englishDivineName('blasphemed the name of the LORD'), 'blasphemed the name of Yahweh');
  assert.equal(englishDivineName('And the LORD passed by before him, and proclaimed, The LORD, The LORD God'),
    'And Yahweh passed by before him, and proclaimed, Yahweh, Yahweh God');
});

test('BSB (Yahweh): the capitals inscriptions name Yahweh in capitals', () => {
  assert.match(at('bsb-yhwh', 2, 28, 36), /HOLY TO YAHWEH\.$/);
  assert.match(at('bsb-yhwh', 2, 39, 30), /HOLY TO YAHWEH\.$/);
  assert.match(at('bsb-yhwh', 38, 14, 20), /HOLY TO YAHWEH will be inscribed/);
  assert.match(at('bsb-yhwh', 26, 48, 35), /will be: YAHWEH IS THERE\./);
});

test('mixed-case Lord is never touched; LORD alone is', () => {
  assert.equal(englishDivineName('the Lord of lords'), 'the Lord of lords');
  assert.equal(englishDivineName('O LORD, my strength'), 'O Yahweh, my strength');
  assert.equal(englishDivineName("the LORD'S house"), "Yahweh's house");
  assert.equal(englishDivineName('KING OF KINGS, AND LORD OF LORDS.'), 'KING OF KINGS, AND LORD OF LORDS.');
  assert.equal(normalizeDivineNames('耶和华是我的牧者；耶和華'), '雅伟是我的牧者；雅偉');
});

test('stripping a note leaves one punctuation mark, not two (Revelation 1:8)', () => {
  assert.equal(sanitizeForCopy('我是俄梅戛，<note: 阿拉法，俄梅戛：是希利尼字母首末二字>，是昔在'), '我是俄梅戛，是昔在');
  assert.equal(sanitizeForCopy('亚衲族的始祖。<note: 基列亚巴就是希伯仑>。'), '亚衲族的始祖。');
  assert.equal(sanitizeForCopy('a；；b'), 'a；b');
  assert.equal(sanitizeForCopy('a，，，b'), 'a，b');
  assert.equal(sanitizeForCopy('a。。。。b'), 'a。b');
  assert.equal(sanitizeForCopy('我是阿拉法，我是俄梅戛，是昔在'), '我是阿拉法，我是俄梅戛，是昔在');
  assert.equal(sanitizeForCopy('In the beginning  God\n'), 'In the beginning God');
});

test('supplied words keep their content: {braces} and [square] are markup, not text to throw away', () => {
  assert.equal(sanitizeForCopy('because {they exist no longer}'), 'because they exist no longer');
  assert.equal(sanitizeForCopy('主[雅伟]神说'), '主[雅伟]神说');
  assert.equal(displayPlain('主[雅伟]神说'), '主〔雅伟〕神说');
  assert.equal(displayPlain('the Lord [Yahweh] knows'), 'the Lord Yahweh knows');
  assert.equal(sanitizeForCopy('¶ In the beginning'), 'In the beginning');
});

test('tokens: notes become numbered markers per verse; editor marks keep brackets only in the Chinese editions', () => {
  const t = tokenize('神说：要有光<note: 原文作"天空的表面">。又有<note: 第二>光。', 'cuvs-yhwh');
  assert.deepEqual(t.map((x) => x.k), ['text', 'note', 'text', 'note', 'text']);
  assert.equal((t[1] as { n: number }).n, 1);
  assert.equal((t[3] as { n: number }).n, 2);
  const html = tokensToHtml(tokenize('主[雅伟]的使者', 'cuvs-yhwh'), 'cuvs-yhwh', 'p', (n) => `Note ${n}`);
  assert.match(html, /\[雅伟\]/);
  const en = tokensToHtml(tokenize('the Lord [Yahweh] knows', 'bsb-yhwh'), 'bsb-yhwh', 'p', (n) => `Note ${n}`);
  assert.ok(!en.includes('['));
  assert.match(en, /Yahweh/);
  const withNote = tokenize('a<note: x < y & "z">b', 'web-yhwh');
  const noteHtml = tokensToHtml(withNote, 'web-yhwh', 'p', (n) => `Note ${n}`);
  assert.match(noteHtml, /x &lt; y &amp; &quot;z&quot;/);
  assert.match(noteHtml, /aria-expanded="false" aria-controls="p-1"/);
  assert.match(noteHtml, /<span class="yr-note" id="p-1" role="note" hidden>/);
});

test('markup in the data never reaches the screen as markup: no < or > or { or [ in any rendered verse of the six editions', () => {
  for (const id of ['bsb-yhwh', 'web-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh', 'rst']) {
    for (const [b, c, v, t] of allVerses(id)) {
      const toks = tokenize(t, id);
      for (const tk of toks) if (tk.k === 'text') assert.ok(!/[<>{}\[\]]/.test(tk.s), `${id} ${b}:${c}:${v} -> ${tk.s.slice(0, 40)}`);
    }
  }
});
