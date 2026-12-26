import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';
import { ZH, EN, RU, NAMES } from '../../scripts/lib/church-vocabulary.mjs';
import { TYPOLOGY } from '../../scripts/lib/game-wording.mjs';
import { read } from './helpers.ts';
const banned = [...ZH, ...EN, ...RU, ...Object.values(NAMES).flat(), '旧约', '舊約', '新约', '新約', '上帝'];
function files(dir: string): string[] { return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]); }
export function gameText(): string[] { const texts: string[] = []; for (const path of files('src/games').filter(f => /\/ui\/.*\.ts$|\/strings\.ts$/.test(f))) {
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const visit = (n: ts.Node) => { if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n))
        texts.push(n.text); ts.forEachChild(n, visit); };
    visit(source);
} for (const id of ['ark', 'tabernacle', 'temple']) {
    const g = read(`src/games/data/${id}.json`);
    const collect = (v: unknown, key = ''): void => {
        if (key === 'takes') return; // The edition's own words are gated separately in cards-wording.
        if (typeof v === 'string') texts.push(v);
        else if (Array.isArray(v)) for (const item of v) collect(item);
        else if (v && typeof v === 'object') for (const [k, item] of Object.entries(v)) collect(item, k);
    };
    collect(g);
    for (const s of g.stages) {
        texts.push(...Object.values(s.title) as string[], ...Object.values(s.learn ?? {}) as string[]);
        for (const q of s.quests) {
            texts.push(...Object.values(q.title) as string[], ...Object.values(q.prompt) as string[], ...q.interp.flatMap((n: any) => Object.values(n)));
            assert.ok(q.refs.every((r: any) => r.b <= 39), 'no NT citations');
        }
    }
} return texts; }
test('all game UI, quest strings and Learn notes follow church wording and S5', () => { const texts = gameText(); assert.ok(texts.length > 100); for (const text of texts) {
    assert.ok(!TYPOLOGY.test(text), text);
    for (const term of banned)
        assert.ok(!text.toLowerCase().includes(term.toLowerCase()), `${term}: ${text}`);
} });
test('S5 catches every forbidden typology spelling, including Russian inflections', () => { for (const text of ['typology', 'foreshadowing', 'type of Christ', 'picture of Christ', '预表', '象征基督', 'прообразом'])
    assert.ok(TYPOLOGY.test(text), text); });
