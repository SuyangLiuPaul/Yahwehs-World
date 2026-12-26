// Owner's ruling, 2026-11-26: in the app's OWN English and Russian text the canon is "Hebrew Bible" / "Greek Bible"
// (Еврейская / Греческая Библия), never "Old Testament" / "New Testament" (Ветхий / Новый Завет), and never the
// abbreviations OT / NT (ВЗ / НЗ) or "OT only" / "NT only". Chinese is covered here too and by tests/gallery/church-wording.test.ts.
//
// This guard reads the string text in src/ (comments skipped; code identifiers such as isOldTestament have no space
// and are not matched) and the shipped data under public/data (scripture paths skipped). A hit is allowed only when
// it sits inside a published title or proper name listed in ALLOW. "новый завет" with a small з is the covenant
// (Jer 31:31, Luke 22:20) and stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
// @ts-ignore: plain .mjs
import { ROOT, SCRIPTURE } from '../../scripts/audit-church-wording.mjs';

const TERMS: Array<[string, RegExp]> = [
  ['Old Testament', /\bOld Testament/g],
  ['New Testament', /\bNew Testament/g],
  ['OT only', /\bOT[- ]only/g],
  ['NT only', /\bNT[- ]only/g],
  ['OT', /\bOT\b/g],
  ['NT', /\bNT\b/g],
  ['Ветхий Завет', /(?<![а-яёА-ЯЁ])[Вв]етх(?:ий|ого|ому|им|ом)\s+[Зз]авет/g],
  ['Новый Завет', /(?<![а-яёА-ЯЁ])Нов(?:ый|ого|ому|ым|ом)\s+Завет/g],
  ['ВЗ', /(?<![А-ЯЁа-яё])ВЗ(?![А-ЯЁа-яё])/g],
  ['НЗ', /(?<![А-ЯЁа-яё])НЗ(?![А-ЯЁа-яё])/g],
  // Chinese, Simplified and Traditional. 新约 / 新約 is allowed only where scripts/lib/church-wording-allow.json lists it
  // (the covenant in a quoted verse: Jer 31:31, Luke 22:20, 2 Cor 3:6, Heb 8:8, 9:15, 12:24).
  ['旧约', /旧约|舊約/g],
  ['新约', /新约|新約/g],
];
/** The only places 旧约 / 新约 / 舊約 / 新約 may stand in shipped text: a verbatim fragment of a verse, with its reference.
 *  Our own words for the covenant are 新的约 / 旧的约 (新的约的执事, never 新约的执事). */
const VERBATIM_VERSE: Array<{ match: string; ref: string }> = [
  { match: '另立新约', ref: 'Jer 31:31 / Heb 8:8' },
  { match: '另立新約', ref: 'Jer 31:31 / Heb 8:8 (Traditional)' },
  { match: '所立的新约', ref: 'Luke 22:20 / 1 Cor 11:25' },
  { match: '所立的新約', ref: 'Luke 22:20 / 1 Cor 11:25 (Traditional)' },
  { match: '新约的中保', ref: 'Heb 9:15 / 12:24' },
  { match: '新約的中保', ref: 'Heb 9:15 / 12:24 (Traditional)' },
];

/** Edition proper names and published titles: the only places the old words may stand. */
const ALLOW = [
  'SBL Greek New Testament',
  'Greek New Testament: SBL Edition',
  'New Testament in the Original Greek',
  'Windows NT', // user-agent strings
  'AU-NT', // Northern Territory
];

function* walk(dir: string): Generator<string> {
  for (const n of readdirSync(dir).sort()) {
    if (n === 'node_modules') continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

function hits(file: string, text: string, useAllow = false): string[] {
  const out: string[] = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (/\.ts$/.test(file) && /^\s*(?:\/\/|\/\*|\*)/.test(line)) return;
    let l = line;
    for (const a of ALLOW) l = l.split(a).join('');
    for (const [id, re] of TERMS) {
      re.lastIndex = 0;
      if (useAllow && (id === '旧约' || id === '新约') && VERBATIM_VERSE.some((a) => l.includes(a.match))) continue;
      for (const m of l.matchAll(re)) out.push(`${file}:${i + 1} [${id}] ${l.slice(Math.max(0, m.index! - 30), m.index! + 40).trim()}`);
    }
  });
  return out;
}

test('the app\'s own English and Russian text never says Old / New Testament, OT / NT, Ветхий / Новый Завет, ВЗ / НЗ', () => {
  const found: string[] = [];
  let scanned = 0;
  for (const root of ['src', 'public/data']) {
    if (!existsSync(join(ROOT, root))) continue;
    for (const p of walk(join(ROOT, root))) {
      const rel = relative(ROOT, p).split('\\').join('/');
      if (!/\.(ts|json|html)$/.test(rel)) continue;
      if (SCRIPTURE.some((re: RegExp) => re.test(rel))) continue;
      if (/^public\/data\/bible\/split\/text\//.test(rel)) continue;
      scanned++;
      found.push(...hits(rel, readFileSync(p, 'utf8'), true));
    }
  }
  assert.ok(scanned > 50, 'the guard scanned the sources and the shipped data');
  assert.deepEqual(found, []);
});

test('the guard itself catches each forbidden form and lets the allow-list through', () => {
  const bad = ['the Old Testament', 'New Testament verses', 'OT only', 'NT-only', 'the NT', 'в Ветхом Завете', 'Новый Завет', 'из ВЗ', 'в НЗ', '旧约的先知', '舊約的先知', '新约称耶稣', '新約經卷'];
  for (const s of bad) assert.ok(hits('x.json', `"${s}"`).length > 0, s);
  assert.ok(VERBATIM_VERSE.every((a) => a.ref.length > 3), 'every allowed fragment names its reference');
  for (const s of ['新约的执事', '新約的執事', '旧约的先知']) assert.ok(hits('x.json', `"${s}"`, true).length > 0, s);
  assert.deepEqual(hits('x.json', '"并新约的中保耶稣"', true), [], 'a verbatim verse fragment passes');
  const fine = ['SBL Greek New Testament', 'Hebrew Bible only', 'Еврейская Библия', 'это кровь его нового завета', 'Ветхий днями', 'Windows NT 10.0', '希伯来圣经', '希腊圣经', '希臘聖經'];
  for (const s of fine) assert.deepEqual(hits('x.json', `"${s}"`), [], s);
});
