// data/checks/questions.mjs + the reader's edition texts -> src/checks/checks.json (committed) and the list the owner reads.
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import questions from '../data/checks/questions.mjs';

export const LANGS = [['en', 'bsb-yhwh'], ['zh-Hans', 'cuvs-yhwh'], ['zh-Hant', 'cuvs-yhwh-tr'], ['ru', 'rst-yhwh']];
const BOOK = { 1: ['Genesis', '创世记', '創世記', 'Бытие'], 2: ['Exodus', '出埃及记', '出埃及記', 'Исход'], 4: ['Numbers', '民数记', '民數記', 'Числа'], 7: ['Judges', '士师记', '士師記', 'Судей'], 8: ['Ruth', '路得记', '路得記', 'Руфь'], 9: ['1 Samuel', '撒母耳记上', '撒母耳記上', '1 Царств'], 11: ['1 Kings', '列王纪上', '列王紀上', '3 Царств'], 16: ['Nehemiah', '尼希米记', '尼希米記', 'Неемия'], 17: ['Esther', '以斯帖记', '以斯帖記', 'Есфирь'], 27: ['Daniel', '但以理书', '但以理書', 'Даниил'], 32: ['Jonah', '约拿书', '約拿書', 'Иона'], 40: ['Matthew', '马太福音', '馬太福音', 'Матфея'], 41: ['Mark', '马可福音', '馬可福音', 'Марка'], 42: ['Luke', '路加福音', '路加福音', 'Луки'], 43: ['John', '约翰福音', '約翰福音', 'Иоанна'], 44: ['Acts', '使徒行传', '使徒行傳', 'Деяния'] };
const byLang = (row) => Object.fromEntries(LANGS.map(([l], i) => [l, row[i]]));
/** An answer of two names is written "A|B": each must be in the verse, and they are shown joined. */
export const parts = (s) => s.split('|');
const JOIN = [' and ', '和', '和', ' и '];

export function build(read = (ed, b) => JSON.parse(readFileSync(new URL(`../public/data/reader/text/${ed}/${b}.json`, import.meta.url), 'utf8'))) {
  return questions.map((x) => {
    if (!x.verses) return x;
    const [right, ...wrong] = x.verses.map(v => LANGS.map(([, ed]) => read(ed, x.b)[x.c - 1][v - 1]));
    return { ...x, right, wrong };
  }).map((x) => ({
    id: x.id, game: x.game, stage: x.stage,
    ref: byLang(BOOK[x.b].map((name) => `${name} ${x.c}:${x.v}`)),
    verse: Object.fromEntries(LANGS.map(([l, ed]) => [l, read(ed, x.b)[x.c - 1][x.v - 1]])),
    ask: byLang(x.ask),
    mark: byLang(x.right.map(parts)),
    choices: [x.right, ...x.wrong].map((row) => byLang(row.map((s, i) => parts(s).join(JOIN[i])))),   // the first is right
  }));
}

if (process.argv[1]?.endsWith('build-checks.mjs')) {
  const out = build();
  writeFileSync(new URL('../src/checks/checks.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
  const list = ['# Check questions, to be read against the text before anything goes live', '', 'The first answer is the right one (the game shuffles). Right answers quote the verse in each edition.', ''];
  for (const q of out) {
    list.push(`## ${q.id}`, '');
    for (const [l] of LANGS) list.push(`- ${l}: ${q.ask[l]}`, `  - answers: **${q.choices[0][l]}** / ${q.choices[1][l]} / ${q.choices[2][l]}`, `  - ${q.ref[l]}: ${q.verse[l]}`);
    list.push('');
  }
  writeFileSync(`${homedir()}/Builds/codex-world/QUESTIONS-2026-12-31.md`, list.join('\n'));
  console.log(`${out.length} questions`);
}
