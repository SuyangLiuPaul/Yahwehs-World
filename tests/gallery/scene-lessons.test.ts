// The one-line lesson under a scene's passage (public/data/gallery/lessons.json, scripts/import-scene-lessons.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
// @ts-ignore: plain .mjs
import { scanFile } from '../../scripts/audit-church-wording.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const index = read('public/data/gallery/index.json') as { ev: [string, number][] };
const lessons = read('public/data/gallery/lessons.json') as Record<string, Record<string, string> | null>;
const LANGS = ['en', 'zh-Hans', 'zh-Hant', 'ru'];
// the second half of the old genesis-1-14: written ahead of the split of that scene
const AHEAD = ['genesis-1-20'];

test('every Genesis and Matthew scene has a lesson in four languages, or is marked to show nothing', () => {
  const scenes = index.ev.filter((r) => r[1] === 1 || r[1] === 40).map((r) => r[0]);
  assert.ok(scenes.length >= 193);
  const bad = scenes.filter((id) => !(id in lessons) || (lessons[id] !== null && !LANGS.every((l) => lessons[id]![l]?.trim())));
  assert.deepEqual(bad, []);
  assert.deepEqual(Object.keys(lessons).filter((id) => !scenes.includes(id) && !AHEAD.includes(id)), []);
  for (const l of Object.values(lessons)) if (l) assert.deepEqual(Object.keys(l), LANGS, 'nothing but the four readings is shipped');
});

test('the lessons keep the church wording', () => {
  const hits = scanFile('public/data/gallery/lessons.json') as { cls: string; key: string; term: string; ctx: string }[];
  assert.deepEqual(hits.filter((h) => h.cls === 'prose' || h.cls === 'unsure'), []);
  const never: Record<string, RegExp> = {
    en: /\bLORD\b|Jehovah|Trinity|Jesus (is|was) (our )?God\b|God the Son|God Jesus/,
    'zh-Hans': /祂|耶和华|上帝|雅偉|三位一体|位格|耶稣(就)?是(真)?神(?![的之]|所)|神子耶稣是神/,
    'zh-Hant': /祂|耶和華|上帝|雅伟|三位一體|位格|耶穌(就)?是(真)?神(?![的之]|所)/,
    ru: /Иегов|Троиц|Иисус\s*(—\s*)?(есть\s+)?Бог(?!\p{L})|Бог[- ]Сын|Господь Бог Иисус/u,
  };
  const bad: string[] = [];
  for (const [id, l] of Object.entries(lessons)) if (l) for (const k of LANGS) if (never[k]!.test(l[k]!)) bad.push(`${id} ${k}: ${l[k]}`);
  assert.deepEqual(bad, []);
});
