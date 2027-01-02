// Every stop caption of the walks follows one pattern (owner's ruling D15, 2026-11-25; Fable's store-shot review
// §4.6): "Name — one fact" in en, zh and ru, shown in the stop list as "n / N · Name — one fact". The reference lives on
// its own line (`ref`), never inside the caption; one dash, no "&", no colon, no " · " inside the caption.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const walkDir = fileURLToPath(new URL('../../src/walk/', import.meta.url));
const TOURS: [string, string, string][] = [
  ['tabernacle', 'tour.ts', 'TOUR'], ['temple', 'temple-tour.ts', 'TEMPLE_TOUR'], ['ark', 'ark-tour.ts', 'ARK_TOUR'],
  ['palace', 'palace-tour.ts', 'PALACE_TOUR'], ['nehemiah', 'nehemiah-tour.ts', 'NEHEMIAH_TOUR'],
  ['herod', 'herod-tour.ts', 'HEROD_TOUR'],
  ['jericho', 'jericho-tour.ts', 'JERICHO_TOUR'],
  ['sinai', 'sinai-tour.ts', 'SINAI_TOUR'],
  ['babylon', 'babylon-tour.ts', 'BABYLON_TOUR'],
  ['ezekiel', 'ezekiel-tour.ts', 'EZEKIEL_TOUR'],
  ['crossing', 'crossing-tour.ts', 'CROSSING_TOUR'],
  ['capernaum', 'capernaum-tour.ts', 'CAPERNAUM_TOUR'],
  ['bethlehem', 'bethlehem-tour.ts', 'BETHLEHEM_TOUR'],
  ['egypt', 'egypt-tour.ts', 'EGYPT_TOUR'],
  ['voyage', 'voyage-tour.ts', 'VOYAGE_TOUR'],
  ['new-jerusalem', 'new-jerusalem-tour.ts', 'NEW_JERUSALEM_TOUR'],
];
const MAINS = ['main.ts', 'temple-main.ts', 'ark-main.ts', 'palace-main.ts', 'nehemiah-main.ts', 'herod-main.ts', 'jericho-main.ts', 'sinai-main.ts', 'ezekiel-main.ts', 'crossing-main.ts', 'babylon-main.ts', 'capernaum-main.ts', 'bethlehem-main.ts', 'egypt-main.ts', 'voyage-main.ts', 'new-jerusalem-main.ts'];

// Ezekiel 43:4 and 43:5 are shown as the verse itself, with nothing of ours added (walk-ezekiel.test.ts checks the words).
const read = (p: string) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../public/data/${p}`, import.meta.url)), 'utf8'));
const VERSES = new Set([read('bible/bsb-yhwh.json').books[25][42], read('bible/cuvs-yhwh.json').books[25][42], read('reader/text/rst-yhwh/26.json')[42]].flatMap((ch) => [ch[3], ch[4]]));

function captions(file: string, name: string): Record<'en' | 'zh' | 'ru', string[]> {
  const src = readFileSync(join(walkDir, file), 'utf8');
  const start = src.indexOf(`export const ${name}`);
  assert.ok(start >= 0, `${file}: ${name}`);
  const body = src.slice(start, src.indexOf('\n];', start)).replace(/^ *note: .*$/gm, '').replace(/title: \{[^}]*\}/g, ''); // The cards of Jericho, Sinai and the crossing also say what is written and what is likely
  const out = { en: [] as string[], zh: [] as string[], ru: [] as string[] };
  for (const m of body.matchAll(/\b(en|zh|ru):\s*(['"])((?:(?!\2).)*)\2/g)) out[m[1] as 'en' | 'zh' | 'ru'].push(m[3]!);
  return out;
}

test('every stop caption is "Name — one fact" in en, zh and ru, with no reference inside', () => {
  const bad: string[] = [];
  for (const [walk, file, name] of TOURS) {
    const c = captions(file, name);
    assert.ok(c.en.length >= (walk === 'jericho' || walk === 'crossing' || walk === 'egypt' ? 7 : walk === 'sinai' || walk === 'babylon' || walk === 'new-jerusalem' || walk === 'capernaum' || walk === 'bethlehem' ? 8 : 10), `${walk}: ${c.en.length} stops`);
    assert.equal(c.zh.length, c.en.length, `${walk}: zh count`);
    assert.equal(c.ru.length, c.en.length, `${walk}: ru count`);
    for (const lang of ['en', 'zh', 'ru'] as const) c[lang].forEach((s, i) => {
      const at = `${walk} ${i + 1} ${lang} "${s}"`;
      if (walk === 'ezekiel' && VERSES.has(s)) return;
      if (s.split(' — ').length !== 2) bad.push(`${at}: not one " — "`);
      if (/&|：|: | · |\d+:\d+|[A-Za-z]+ \d+:|[（(][^)）]*\d+[:：]/.test(s)) bad.push(`${at}: "&", colon, " · " or a reference`);
    });
  }
  assert.deepEqual(bad, []);
});

test('every walk lists its stops as "n / N · caption"', () => {
  for (const file of MAINS) {
    const src = readFileSync(join(walkDir, file), 'utf8');
    assert.match(src, /\$\{i ?\+ ?1\} \/ \$\{[A-Z_]*TOUR\.length\} · /, file);
    assert.doesNotMatch(src, /\$\{i ?\+ ?1\}\/\$\{/, file);
  }
});

test('the palace hall is the House of the Forest of Lebanon in every language (D16)', () => {
  const c = captions('palace-tour.ts', 'PALACE_TOUR');
  assert.ok(c.en.some((s) => s.startsWith('House of the Forest of Lebanon — ')));
  assert.ok(c.zh.some((s) => s.startsWith('利巴嫩林宫 — ')));
  assert.ok(c.ru.some((s) => s.startsWith('Дом из ливанского леса — ')));
  for (const s of [...c.en, ...c.ru]) assert.doesNotMatch(s, /Hypostyle|Кедровая колоннада/);
});
