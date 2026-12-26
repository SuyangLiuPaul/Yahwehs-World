// Parses handoff/games/CONTENT.md (the final content tables) into plain data. Dev tool: the shipped data is src/games/data/*.json.
import { readFileSync } from 'node:fs';
const ED = { bsb: 'bsb-yhwh', cuvs: 'cuvs-yhwh', tr: 'cuvs-yhwh-tr', rst: 'rst-yhwh' };
const words = (en, zh, ru) => ({ en: en.trim(), zh: zh.trim(), ru: ru.trim() });
const MOMENTS = { 'Scale reveal': 'scale', 'Pitch sweep': 'pitch', 'Daylight band': 'daylight', Parade: 'parade', Hush: 'hush', Bow: 'bow', Overflow: 'overflow', 'Bars home': 'bars', 'Colour reveal': 'colour', 'Seven lamps': 'lamps', 'Court rises': 'court', 'Felt silence': 'silence', Offsets: 'offsets', 'Gold sweep': 'gold', 'Pillar scale': 'pillars', 'Oxen turn': 'oxen', Procession: 'procession' };
export function parseContent(path = 'handoff/games/CONTENT.md') {
  const lines = readFileSync(path, 'utf8').split('\n');
  const games = {}; let game, stage;
  for (const line of lines) {
    let m;
    if ((m = line.match(/^## (Noah's Ark|The Tabernacle|Solomon's Temple) · (.+?) · (.+)$/))) {
      const id = { "Noah's Ark": 'ark', 'The Tabernacle': 'tabernacle', "Solomon's Temple": 'temple' }[m[1]];
      game = games[id] = { id, title: words(m[1].replace("Solomon's", 'Solomon’s'), m[2], m[3]), stages: [] }; stage = undefined; continue;
    }
    if (!game) continue;
    if (/^## /.test(line) && !line.startsWith('## Solomon') && !/^## (Noah|The Tab)/.test(line)) { game = undefined; continue; }
    if ((m = line.match(/^### ([ATS]\d) — (.+?) · (.+?) · (.+)$/))) { stage = { id: m[1].toLowerCase(), title: words(m[2], m[3], m[4]), quests: [] }; game.stages.push(stage); continue; }
    if (stage && (m = line.match(/^\*\*Named moment — (.+?) · (.+?) · (.+?)\.\*\*/))) { stage.moment = MOMENTS[m[1]]; if (!stage.moment) throw new Error('moment ' + m[1]); stage.momentTitle = words(m[1], m[2], m[3]); continue; }
    if (stage && (m = line.match(/^- \*\*(en|zh|ru)\*\* (.+)$/)) && stage.learnOpen !== false) { (stage.learnRaw ??= {})[m[1]] = m[2]; if (stage.learnRaw.ru) { stage.learn = words(stage.learnRaw.en, stage.learnRaw.zh, stage.learnRaw.ru); } continue; }
    if (stage && /^\| [a-z]\d\.\d/.test(line)) stage.quests.push(parseRow(line));
  }
  for (const g of Object.values(games)) for (const s of g.stages) { delete s.learnRaw; delete s.learnOpen; }
  return games;
}
function parseRow(line) {
  const c = line.split(' | ');
  if (c.length !== 7) throw new Error('cells ' + c.length + ' ' + line.slice(0, 20));
  const id = c[0].match(/^\| ([a-z]\d\.\d)/)[1];
  const action = c[1].trim();
  const [head, ...rest] = c[2].split('<br>');
  const t = head.match(/^\*\*(.+?)\*\* \/ \*\*(.+?)\*\* \/ \*\*(.+?)\*\*$/);
  const pr = Object.fromEntries(rest.map(r => r.match(/^\*\*(en|zh|ru)\*\* (.*)$/)).filter(Boolean).map(x => [x[1], x[2]]));
  const refs = Function('return ' + c[3].match(/`refs:(\[.*?\])`/)[1])();
  const takes = [];
  if (!c[4].startsWith('— ')) for (const block of c[4].split('<br><br>')) {
    const parts = block.split('<br>');
    const h = parts[0].match(/^\*\*(\w+)\*\* · (.+?):$/);
    if (!h) throw new Error(id + ' take head ' + parts[0]);
    const entry = { slot: h[1], ref: h[2], by: {} };
    for (const p of parts.slice(1)) {
      const x = p.match(/^(bsb|cuvs|tr|rst) `(.+?)` \[(\d+),(\d+)\)(?: \(occurrence (\d+) of (\d+)\))?$/);
      if (!x) throw new Error(id + ' take line ' + p);
      entry.by[ED[x[1]]] = { text: x[2], start: +x[3], end: +x[4], ...(x[5] ? { occurrence: +x[5] - 1 } : {}) };
    }
    takes.push(entry);
  }
  const interpHead = c[6].trim().replace(/\s*\|$/, '');  // the table's closing pipe is not content (B4 P1-4)
  const interp = [];
  if (interpHead.startsWith('`interp: true`')) { const x = interpHead.split('<br>').slice(1).map(s => s.match(/^\*\*(en|zh|ru)\*\* (.*)$/)).filter(Boolean); if (!x.length || x.length % 3) throw new Error(id + ' interp notes must come as en, zh, ru triples'); for (let i = 0; i < x.length; i += 3) { if (x[i][1] !== 'en' || x[i + 1][1] !== 'zh' || x[i + 2][1] !== 'ru') throw new Error(id + ' interp note order'); interp.push(words(x[i][2], x[i + 1][2], x[i + 2][2])); } }   // a quest may carry more than one note (B4R2: s5.2 has the oxen note and the altar-ramp note)
  return { id, action, title: words(t[1], t[2], t[3]), prompt: words(pr.en, pr.zh, pr.ru), refs, takes, interp, numbers: c[5] };
}
if (process.argv[1]?.endsWith('game-content-parse.mjs')) {
  const g = parseContent();
  for (const x of Object.values(g)) for (const s of x.stages) { console.log(s.id, s.moment, !!s.learn); for (const q of s.quests) console.log(' ', q.id, q.action, q.takes.map(t => `${t.slot}@${t.ref}:${t.by['bsb-yhwh'].text}`).join(' ; ')); }
}
