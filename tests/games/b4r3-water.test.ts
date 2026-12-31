import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { floodTone, rainAt, h2, SWELL, RAIN, WATERLINE, WATER_GLSL } from '../../src/games/engine/water.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const W = 484, H = 304;   // the internal frame of a 1440 x 900 screen

test('B4R3 item 8 (R2-P2-1): the flood is swell: bands 2 texels high and 12 to 40 long in the darker tone on the base tone; mean run of a tone 8 texels or more', () => {
    for (const time of [0, 7, 240, 1000]) {
        let runs = 0, total = 0, dark = 0, white = 0;
        const bands: number[] = [], crests: number[] = [];
        for (let y = 0; y < H; y++) {
            let prev = -1, len = 0;
            for (let x = 0; x <= W; x++) {
                const t = x < W ? floodTone(x, y, time) : -2;
                if (t === prev) len++; else { if (prev >= 0) { runs++; total += len; if (prev === 0 && x - len > 0 && x < W) bands.push(len); if (prev === 3 && x - len > 0 && x < W) crests.push(len); } prev = t; len = 1; }
                if (t === 0) dark++; if (t === 3) white++;
            }
        }
        const mean = total / runs, whiteShare = white / (W * H);
        assert.ok(mean >= 8, `time ${time}: mean run ${mean.toFixed(1)} texels`);
        assert.ok(whiteShare <= .01, `time ${time}: white is ${(whiteShare * 100).toFixed(2)} % of the water`);
        assert.ok(white > 0 && dark / (W * H) > .1 && dark / (W * H) < .35, `time ${time}: ${(dark / (W * H) * 100).toFixed(0)} % of the water is band`);
        // a band cut by a crest shows as two shorter runs on that texel row; whole bands are 12 to 40
        assert.ok(Math.max(...bands) <= 40 && bands.filter(n => n >= 12).length / bands.length > .7, `band lengths ${Math.min(...bands)}..${Math.max(...bands)}`);
        assert.ok(crests.every(n => n >= 3 && n <= 6), `crest runs ${Math.min(...crests)}..${Math.max(...crests)}`);
    }
    // a band is exactly 2 texels high: both texel rows of a band row carry it (the lower one may carry the crest of the band beneath instead)
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 3) { const a = floodTone(x, y, 0), b = floodTone(x, y + 1, 0); if (a === 0) assert.ok(b === 0 || b === 3, `band height at ${x},${y}`); else assert.notEqual(b, 0, `band height at ${x},${y}`); }
    // crests are only on the upper edge of a band: the texel under a crest is band
    let n = 0; for (let y = 1; y < H; y += 2) for (let x = 0; x < W; x++) if (floodTone(x, y, 0) === 3) { n++; assert.equal(floodTone(x, y + 1, 0), 0, `crest at ${x},${y} rides a band`); }
    assert.ok(n > 100);
    // rows are staggered, and the swell drifts slowly: one texel in 6 ticks
    const row = (y: number, time: number) => Array.from({ length: W }, (_, x) => floodTone(x, y, time)).join('');
    const withBands = Array.from({ length: H / 2 }, (_, r) => r).filter(r => row(r * 2, 0).includes('0'));
    assert.ok(withBands.length > H / 2 * .4 && withBands.length < H / 2 * .7); assert.ok(new Set(withBands.slice(0, 12).map(r => row(r * 2, 0).indexOf('10'))).size >= 8, 'staggered: the first band starts at a different place in most rows');
    assert.equal(row(withBands[0]! * 2, 0), row(withBands[0]! * 2, 5)); assert.notEqual(row(withBands[0]! * 2, 0), row(withBands[0]! * 2, 6));
    assert.equal(row(withBands[0]! * 2, 6).slice(0, W - 1), row(withBands[0]! * 2, 0).slice(1), 'it moves one texel');
});

test('B4R3 item 8: rain is slanted streaks 1 texel wide and 3 long, in a still and in motion, from the start of the flood to its peak', async () => {
    for (const time of [0, 3]) {
        let lit = 0; const seen = new Set<string>();
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rainAt(x, y, time)) { lit++; seen.add(`${x},${y}`); }
        const share = lit / (W * H); assert.ok(share > .005 && share < .02, `rain covers ${(share * 100).toFixed(2)} % of the frame at time ${time}`);
        // each streak: three texels on one diagonal (down and to the left), no neighbour beside it
        let streaks = 0;
        for (const k of seen) { const [x, y] = k.split(',').map(Number) as [number, number]; if (seen.has(`${x + 1},${y - 1}`)) continue; if (y < 3 || y > H - 4 || x < 3 || x > W - 4) continue; streaks++; assert.ok(seen.has(`${x - 1},${y + 1}`) && seen.has(`${x - 2},${y + 2}`) && !seen.has(`${x - 3},${y + 3}`), `streak at ${k} is 3 long`); assert.ok(!seen.has(`${x + 1},${y}`) && !seen.has(`${x - 1},${y}`), `streak at ${k} is 1 wide`); }
        assert.ok(streaks > 300, `${streaks} whole streaks`);
    }
    assert.ok(rainAt(0, 0, 0) !== undefined && RAIN.long === 3 && RAIN.fall > 0);
    const scene = read('src/games/scene.ts');
    assert.match(scene, /this\.setRain\(kind === 'flood' && t < FLOOD_PEAK\)/, 'from t = 0 (no lower bound), until the peak, with no reduced-motion exception');
    assert.match(scene, /export const FLOOD_PEAK = \.5 \/ 1\.15;/);
    assert.match(read('src/games/games/ark/world.ts'), /lvl = Math\.sin\(Math\.min\(1, t \* 1\.15\) \* Math\.PI\) \* 20/, 'the peak used above is the world\'s own');
    assert.doesNotMatch(scene, /fx\.set\('rain', kind === 'flood'/);
});

test('B4R3 item 8: the shader runs the same pattern from the same numbers, and draws a 2-texel waterline two steps down round the hull', () => {
    const pixel = read('src/games/engine/pixel.ts');
    assert.ok(pixel.includes('${WATER_GLSL}'), 'the post pass takes its flood water and rain from engine/water.ts');
    assert.doesNotMatch(pixel, /vec3 floodWater\(ivec2 px\)\{vec2 cc=floor\(vec2\(px\)\/2\.\)/, 'the per-cell noise is gone');
    for (const piece of [`floor(float(px.y)/${SWELL.rowHigh}.)`, `floor(time/${SWELL.drift}.)`, `h2(vec2(row,7.))<${SWELL.rowsWithBands}`, `*${SWELL.cell}.)`, `${SWELL.lenMin}.+floor(h2(vec2(cell+91.,row))*${SWELL.lenSpan})`, `(px.y&1)==1`, `h2(vec2(cell+17.,r2))>${SWELL.crestShare}`, `${SWELL.crestMin}.+floor(h2(vec2(cell+53.,r2))*${SWELL.crestSpan})`, `wc=waterTones[0]`, `wc=sparkle`, `vec3 wc=waterTones[1]`,
        `floor(u/${RAIN.pitch}.)`, `floor(time)*${RAIN.fall}.`, `ly<${RAIN.long}.`, `h2(vec2(col,cy+40.))<${RAIN.present}`]) assert.ok(WATER_GLSL.includes(piece), piece);
    // the hash is the shader's own
    assert.match(pixel, /uint h=v\.x\*1597334677u\^v\.y\*3812015801u;h\^=h>>15;h\*=2246822519u;h\^=h>>13;h\*=3266489917u;h\^=h>>16;return float\(h&0xffffffu\)\/16777216\.;/);
    assert.ok(h2(0, 0) >= 0 && h2(5, 9) < 1 && h2(5, 9) !== h2(9, 5));
    // waterline: water texels within 2 texels under or beside an architecture texel (the hull, a tree) take the darker tone times WATERLINE
    assert.match(pixel, /for\(int k=1;k<=2;k\+\+\)\{float fk=float\(k\);if\(cls\(classes,p\+vec2\(0\.,fk\*pp\.y\)\)==2\.\|\|cls\(classes,p\+vec2\(fk\*pp\.x,0\.\)\)==2\.\|\|cls\(classes,p-vec2\(fk\*pp\.x,0\.\)\)==2\.\)\{rgb=waterTones\[0\]\*vec3\(\$\{WATERLINE\.join\(','\)\}\);break;\}\}/);
    assert.ok(WATERLINE.every(n => n > .6 && n < .85));
    /* Rain reaches every exit of the pass: sky and plain, the dissolving coast, the far country where it gives way to the backdrop
       above the horizon row (2026-12-27), and the scene. The count rises with the exits; what the check is for — that no exit is left
       without rain — is unchanged. */
    assert.equal(pixel.split('rainOn(backdrop(px),px)').length - 1, 3); assert.match(pixel, /rgb=rainOn\(rgb,px\);\nif\(hasOverlay>\.5\)/);
    assert.match(pixel, /uniform float rain;/); assert.match(pixel, /rain: U\(0\)/);
});
