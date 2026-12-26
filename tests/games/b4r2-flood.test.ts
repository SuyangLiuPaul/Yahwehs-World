import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('B4R2 item 5: above three cubits of flood the backdrop, the water plane and the drowned ground are one water, and it takes the night multiply', () => {
    const px = read('src/games/engine/pixel.ts');
    assert.match(px + read('src/games/engine/water.ts'), /vec3 floodWater\(ivec2 px\)/);   // B4R3 item 8: the pattern itself now lives in engine/water.ts (swell, not per-cell noise)
    assert.match(px, /if\(floodOn>\.15\)\{[^}]*return floodWater\(px\)\*nightK;\}/);
    assert.match(px, /bool fl=floodOn>\.15&&\(c==1\.\|\|c==4\.\);/);
    assert.match(px, /if\(fl\)\{rgb=floodWater\(px\);/);
    assert.match(px, /if\(!fl&&\(c==1\.\|\|c==4\.\)\)\{float dd=/, 'no coast dissolve under the flood');
    assert.match(px, /vec3 nightK=night>\.5\?NIGHT:vec3\(1\.\);/);
    assert.match(px, /pathTones\[int\(h\*2\.99\)\]\*\.92\)\*nightK;/, 'the wet plain of a6.2 takes the night multiply too');
});
