import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
const specsUrl = new URL('../../src/structures/specs.ts', import.meta.url).href;
registerHooks({ load(url, context, next) { if (url === specsUrl)
        return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8')).replaceAll('import.meta.env.VITE_SURFACE', JSON.stringify('gallery')), shortCircuit: true }; return next(url, context); } });
const { STRUCTURES } = await import(specsUrl);
import { ark } from './helpers.ts';
import { quests } from '../../src/games/core/state.ts';
test('Ark numeric expectations equal specs.ts and unchanged walk counters', () => { const spec = STRUCTURES.find(s => s.id === 'noah')!; const dims = Object.fromEntries(spec.dims.map(d => [d.key, d.cubits])); const qs = quests(ark), by = (id: string) => qs.find(q => q.id === id)!; assert.equal(by('a1.2').expect.dims!.length, dims.length); assert.equal(by('a1.2').expect.dims!.width, dims.width); assert.equal(by('a1.3').expect.dims!.height, dims.height); const walk = readFileSync('src/walk/ark.ts', 'utf8'); for (const [key, n] of [['lengthCubits', 300], ['widthCubits', 50], ['heightCubits', 30], ['lightCubits', 1]])
    assert.match(walk, new RegExp(`${key}: ${n}`)); assert.equal(by('a2.1').expect.count, 3); assert.match(walk, /const deckY\s*=\s*\[[^\]]+\]/); });
test('runtime games never import the 270 KiB specs.ts array', async () => { const { readdirSync } = await import('node:fs'); const scan = (dir: string): void => { for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory())
        scan(p);
    else if (p.endsWith('.ts'))
        assert.doesNotMatch(readFileSync(p, 'utf8'), /from\s+['"][^'"]*structures\/specs\.ts/);
} }; scan('src/games'); });
