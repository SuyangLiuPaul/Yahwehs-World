// Every verse reference the walks can show, in every language, is written in that language (2026-11-25: the
// palace's stops were English-only, "1 Kgs 7:2–3", and the zh-Hans / zh-Hant store shots showed them so).
//
// A walk reference is "<Chinese> · <English>" (`refIn` in src/walk/ru.ts picks the half; Russian rewrites the
// English half the Synodal way). This reads every `ref: '…'` literal in the walks' sources (tours, zones,
// tallies, data tables) and checks what each language gets, plus the walk cards in src/gallery/walks.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { refIn } from '../../src/walk/ru.ts';
import { WALKS } from '../../src/gallery/walks.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const walkDir = join(root, 'src/walk');
// main.ts + tour.ts are the tabernacle walk (TOUR is its stops); the rest are named after their walk.
const FILE = /^(main|tour|tabernacle|temple|ark|palace|nehemiah|herod|jericho|sinai|ezekiel|crossing|babylon|capernaum|bethlehem|egypt|voyage|new-jerusalem)([-\w]*)\.ts$/;
const LATIN = /[A-Za-z]/;
const CJK = /[\u3400-\u9fff]/;
const CYR = /[\u0400-\u04ff]/;

const hantTable = JSON.parse(readFileSync(join(root, 'public/data/zh-hant.json'), 'utf8')) as { chars: Record<string, string> };
const toHant = (s: string) => [...s].map((c) => hantTable.chars[c] ?? c).join('');

function walkRefs(): { file: string; line: number; ref: string }[] {
  const out: { file: string; line: number; ref: string }[] = [];
  for (const file of readdirSync(walkDir).filter((f) => FILE.test(f))) {
    const src = readFileSync(join(walkDir, file), 'utf8');
    for (const m of src.matchAll(/\bref:\s*(['"`])((?:(?!\1).)*)\1/g)) {
      out.push({ file, line: src.slice(0, m.index).split('\n').length, ref: m[2]! });
    }
    // Tabernacle, temple and ark intro stat cards store the ref in tuple slot 4, rather than a `ref:` field.
    for (const m of src.matchAll(/^\s*\[[^,\n]+,\s*'[^']*',\s*'[^']*',\s*'([^']*)',/gm)) {
      if (m[1] === '—') continue; // explicitly unmeasured model/scenery counts, no passage to translate
      out.push({ file, line: src.slice(0, m.index).split('\n').length, ref: m[1]! });
    }
  }
  return out;
}

test('the walks\' sources are found and carry references', () => {
  const refs = walkRefs();
  for (const w of ['main', 'tour', 'temple', 'ark', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'new-jerusalem']) {
    assert.ok(refs.some((r) => r.file.startsWith(w)), `${w}: references found`);
  }
  assert.ok(refs.length > 100, `${refs.length} references`);
});

test('intro stat cards of every walk are scanned and use the HUD reference formatter', () => {
  const counts = { 'main.ts': 6, 'temple-main.ts': 9, 'ark-main.ts': 13, 'palace-main.ts': 6, 'nehemiah-main.ts': 5, 'jericho-main.ts': 4, 'sinai-main.ts': 4, 'crossing-main.ts': 3, 'babylon-main.ts': 4 };
  for (const [file, count] of Object.entries(counts)) {
    const src = readFileSync(join(walkDir, file), 'utf8');
    const start = src.search(/const TALLY:|const tally =|function renderTally/);
    const end = src.indexOf(".join('');", start);
    const refs = walkRefs().filter((r) => r.file === file && r.line >= src.slice(0, start).split('\n').length && r.line <= src.slice(0, end).split('\n').length);
    assert.equal(refs.length, count, `${file}: all intro citations included`);
    assert.match(src.slice(start, end), /\$\{refFor\((?:ref|r\.ref)\)\}/, `${file}: localizes at render, including after locale changes`);
  }
});

test('every walk reference reads in each language: no English book in Chinese or Russian, no Chinese in English', () => {
  const bad: string[] = [];
  for (const { file, line, ref } of walkRefs()) {
    const at = `${file}:${line} "${ref}"`;
    const parts = ref.split(' · ');
    if (parts.length !== 2) { bad.push(`${at}: not "<Chinese> · <English>"`); continue; }
    const en = refIn(ref, 'en');
    const hans = refIn(ref, 'zh-Hans');
    const hant = toHant(refIn(ref, 'zh-Hant'));
    const ru = refIn(ref, 'ru');
    if (!LATIN.test(en) || CJK.test(en) || CYR.test(en)) bad.push(`${at}: en "${en}"`);
    if (LATIN.test(hans) || !CJK.test(hans)) bad.push(`${at}: zh-Hans "${hans}"`);
    if (LATIN.test(hant) || !CJK.test(hant)) bad.push(`${at}: zh-Hant "${hant}"`);
    if (LATIN.test(ru) || CJK.test(ru) || !CYR.test(ru)) bad.push(`${at}: ru "${ru}"`);
  }
  assert.deepEqual(bad, []);
});

test('the walk cards\' references are in their own language', () => {
  for (const w of WALKS) {
    assert.ok(!LATIN.test(w.ref.zh) && CJK.test(w.ref.zh), `${w.id} zh "${w.ref.zh}"`);
    assert.ok(!LATIN.test(w.ref.ru) && CYR.test(w.ref.ru), `${w.id} ru "${w.ref.ru}"`);
    assert.ok(!CJK.test(w.ref.en), `${w.id} en "${w.ref.en}"`);
  }
});
