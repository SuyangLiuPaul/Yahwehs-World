// Copy exactly; no normalisation, translation, punctuation edits, or authored verse text.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WALKER_VERSES } from '../src/walk/walkers-data.ts';
const root = new URL('../', import.meta.url);
export const EDITIONS = { 'zh-Hans': 'cuvs-yhwh', 'zh-Hant': 'cuvs-yhwh-tr', en: 'bsb-yhwh', ru: 'rst-yhwh' };
export function copyLines() {
  const catalogue = JSON.parse(readFileSync(new URL('public/data/reader/catalogue.json', root), 'utf8'));
  // rst is stored under the English numbers; what a Russian reader is shown is the printed Synodal number (Псалом 84 is 83 there).
  const synodal = JSON.parse(readFileSync(new URL('data/text/versification-ru.json', root), 'utf8')).enToRu;
  const lines = {};
  for (const [id, [book, chapter, verse]] of Object.entries(WALKER_VERSES)) {
    lines[id] = {};
    for (const [lang, edition] of Object.entries(EDITIONS)) {
      const chapters = JSON.parse(readFileSync(new URL(`public/data/reader/text/${edition}/${book}.json`, root), 'utf8'));
      const text = chapters[chapter - 1]?.[verse - 1];
      if (typeof text !== 'string' || !text) throw Error(`${id}: missing ${edition} ${book}:${chapter}:${verse}`);
      const name = catalogue.books.find(b => b.n === book)[lang];
      const at = lang === 'ru' ? synodal[[book, chapter, verse].map((n) => String(n).padStart(3, '0')).join('')] : undefined;
      const place = at?.length ? at.length > 1 ? `${at[0]}–${at.at(-1).split(':')[1]}` : at[0] : `${chapter}:${verse}`;
      lines[id][lang] = { text, ref: `${name} ${place}` };
    }
  }
  return lines;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lines = copyLines();
  writeFileSync(new URL('public/data/walker-lines.json', root), JSON.stringify(lines) + '\n');
  const findings = [];
  for (const [id, langs] of Object.entries(lines)) for (const [lang, line] of Object.entries(langs)) {
    if (/LORD|Господ[ььяюе]|耶和[华華]/u.test(line.text)) findings.push(`${id} ${lang} ${line.ref}`);
  }
  console.log(`[walker-lines] ${Object.keys(lines).length} verses × 4 editions copied; divine-name findings: ${findings.length}`);
  for (const finding of findings) console.log(finding);
}
