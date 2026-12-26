// Generated content only: labels and edition excerpts copied exactly from CONTENT.md.
// The full shipped reader corpus is absent in this offload clone; no text is authored here.
import { readFileSync, writeFileSync } from 'node:fs';
import { EDITIONS } from '../../../../scripts/build-game-cards.mjs';
const source = readFileSync('handoff/games/CONTENT.md', 'utf8').split('## Readings for the temple')[1];
const groups = [...source.matchAll(/### \d\. ([^\n]+)\n\n\*\*Label\*\* — en: \*([^*]+)\* · zh: \*([^*]+)\* · ru: \*([^*]+)\*/g)];
if (groups.length !== 3) throw new Error('Expected three reviewed Readings labels');
const refs = [[[11,6,3],[14,3,4]], [[11,7,15],[14,3,15]], [[11,7,20],[14,3,16]]];
const readings = groups.map((m, i) => {
    const section = source.slice(m.index, groups[i + 1]?.index ?? source.indexOf('## The final cards'));
    return { label: { en: m[2], zh: m[3], ru: m[4] }, cards: Object.fromEntries(EDITIONS.map(ed => {
        const lines = [...section.matchAll(new RegExp('- `' + ed + '` ([^\\n]+)', 'g'))];
        if (lines.length !== 2) throw new Error(`Expected two reviewed verses: ${i}/${ed}`);
        return [ed, refs[i].map(([b,c,v], j) => ({ref:{b,c,v:[v,v],role:'card'},text:lines[j][1],takes:[]}))];
    })) };
});
writeFileSync('src/games/games/temple/readings.json', JSON.stringify(readings, null, 2) + '\n');
