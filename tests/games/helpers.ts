import { readFileSync } from 'node:fs';
import type { GameDef, Quest, State } from '../../src/games/core/contracts.ts';
import { initial, reduce, quests, correctChoice } from '../../src/games/core/state.ts';
export const read = (file: string) => JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
export const ark = read('src/games/data/ark.json') as GameDef;
export function perfect(g = ark): State { let s = reduce(g, initial(g), { type: 'start' }).state; let guard = 0; while (s.phase !== 'finished') {
    if (++guard > 200)
        throw new Error(`Run did not finish: ${s.at}/${quests(g)[s.at]?.id}, misses=${s.misses}`);
    if (s.phase === 'reveal') {
        s = reduce(g, s, { type: 'next' }).state;
        continue;
    }
    const q = quests(g)[s.at]!;
    s = reduce(g, s, { type: 'choose', choice: correctChoice(q, g) }).state;
    s = reduce(g, s, { type: 'check' }).state;
} return s; }
export function fixture(): GameDef {
    const base = structuredClone(ark);
    base.stages = [{ id: 'test', title: { en: 'Test', zh: '测试', ru: 'Тест' }, quests: [] }];
    const add = (id: string, mech: Quest['mech'], expect: Quest['expect']) => { const q = structuredClone(ark.stages[0]!.quests[0]!); Object.assign(q, { id, mech, part: 'timber', expect, interp: [] }); if (mech === 'watch')
        q.watch = { ms: 100, stills: 4 }; base.stages[0]!.quests.push(q); };
    base.zones.test = { rect: [0, 0, 20, 20], label: { en: 'Test', zh: '测试', ru: 'Тест' } };
    add('measure', 'measure', { dims: { l: 10, w: 5, h: 3 } });
    add('place', 'place', { zone: 'test' });
    add('count', 'count', { count: 3 });
    add('order', 'order', { order: ['a', 'b', 'c'] });
    add('gather', 'gather', { set: ['a', 'b'] });
    add('orient', 'orient', { facing: 90 });
    add('choose', 'choose', { pick: 'wood' });
    add('watch', 'watch', {});
    return base;
}
/** Every style rule of a sheet with the media query it sits in ('' at the top level). Comments are dropped first. */
export function cssRules(css: string) {
    const out: { media: string; selector: string; body: string }[] = [], src = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const walk = (text: string, media: string) => {
        let i = 0;
        while (i < text.length) {
            const open = text.indexOf('{', i); if (open < 0) break;
            let depth = 1, j = open + 1; while (j < text.length && depth) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
            const head = text.slice(i, open).trim(), body = text.slice(open + 1, j - 1);
            if (head.startsWith('@media')) walk(body, head); else if (!head.startsWith('@')) for (const selector of head.split(',')) out.push({ media, selector: selector.trim(), body });
            i = j;
        }
    };
    walk(src, '');
    return out;
}
