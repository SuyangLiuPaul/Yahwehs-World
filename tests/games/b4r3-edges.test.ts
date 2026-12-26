import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box } from '../../src/games/core/contracts.ts';
import { ashlarWall } from '../../src/games/games/temple/masonry.ts';
import { cherubBoxes } from '../../src/games/games/temple/parts.ts';
import { render, edges, oldEdges } from './soft-render.ts';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const pixel = read('src/games/engine/pixel.ts');
const EDGE_T = Number(/export const EDGE_T = ([\d.]+);/.exec(pixel)![1]), JOINT_T = Number(/export const JOINT_T = ([\d.]+);/.exec(pixel)![1]);

test('B4R3 item 9 (R2-P2-2 b): a crease can no longer draw an edge: the threshold is above the most a crease reaches', () => {
    // depth change per texel along the upper-left diagonal: on a top face cot(30 deg); on the side face turned toward that diagonal, the same with the other sign
    const crease = 2 / Math.tan(Math.PI / 6);
    assert.ok(Math.abs(crease - 3.4641) < 1e-3); assert.ok(EDGE_T > crease && EDGE_T < 4.5, `EDGE_T ${EDGE_T}`);
    // measured: one box on a wide slab, at many sub-texel positions, zooms and quarters. With the old rule (3 texels, no continuity) creases draw
    // broken lines; with the new rule not one edge texel lies on a crease.
    let oldOnCrease = 0, newOnCrease = 0, checked = 0, worst = 0;
    for (const zoom of [3, 4, 6, 8]) for (const yaw of [Math.PI / 4, Math.PI * 3 / 4]) for (const off of [0, .13, .31, .52, .77]) {
        const box: Box = [off, 0, off * .7, 6, 4, 5, 'ashlar'], slab: Box = [-30, -1, -30, 70, 1, 70, 'ashlar@-1'];
        const s = render([slab, box], { zoom, yaw }), oldE = oldEdges(s), newE = edges(s, EDGE_T, false);
        // texels well inside the box's own picture (every texel within 2 is the box): no silhouette, no step in depth, only its three faces and their creases
        for (let y = 3; y < s.h - 3; y++) for (let x = 3; x < s.w - 3; x++) {
            let inside = true; for (let dy = -2; dy <= 2 && inside; dy++) for (let dx = -2; dx <= 2; dx++) if (s.owner[(y + dy) * s.w + x + dx] !== 1) { inside = false; break; }
            if (!inside) continue;
            const i = y * s.w + x, d = s.depth[i]!; checked++; if (oldE[i]) oldOnCrease++; if (newE[i]) newOnCrease++;
            worst = Math.max(worst, (2 * d - s.depth[(y - 1) * s.w + x - 1]! - s.depth[(y + 1) * s.w + x + 1]!) * zoom);
        }
    }
    assert.ok(checked > 20000); assert.ok(oldOnCrease > 100, `the old rule drew ${oldOnCrease} edge texels along creases (broken lines)`);
    assert.ok(worst > 3.2 && worst < crease + 1e-6, `the most a crease reached: ${worst.toFixed(2)} texels of depth`);
    assert.equal(newOnCrease, 0, 'no edge texel on a crease, even before the continuity rule');
});

test('B4R3 item 9: an edge line is solid or absent: no lone edge texel, and a true silhouette keeps its line', () => {
    const neighbours = (e: Uint8Array, w: number, h: number, x: number, y: number) => { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && y + dy >= 0 && x + dx < w && y + dy < h && e[(y + dy) * w + x + dx] === e[y * w + x]) n++; return n; };
    // the cherub's robe steps out .1 and .05 of a cubit at each hem step: under a texel. Those ledges drew dotted highlights (closeup-cherubim-turn0).
    for (const zoom of [4, 6, 8]) {
        const s = render(cherubBoxes().map(b => [b[0], b[1], b[2], b[3], b[4], b[5], b[6].replace('wicker', 'gold').replace(/@co?/, '@')] as Box)   /* B4R4 item 3 made every cherub box a cast figure (no edge at all); the rule is tested on the same form with plain keys */, { zoom }), raw = oldEdges(s), now = edges(s, EDGE_T);
        let lone = 0, loneNow = 0, kept = 0;
        for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = y * s.w + x; if (raw[i] && neighbours(raw, s.w, s.h, x, y) < 1) lone++; if (now[i]) { kept++; if (neighbours(now, s.w, s.h, x, y) < 1) loneNow++; } }
        // (a run of exactly three leaves its middle texel: a single dot, never a dotted line)
        assert.ok(loneNow <= 3 && loneNow <= kept * .02, `zoom ${zoom}: ${loneNow} lone edge texels of ${kept}`);
        assert.ok(kept > 30, `zoom ${zoom}: the figure keeps ${kept} texels of outline`);
        if (zoom === 8) assert.ok(lone > loneNow, `the old rule left ${lone} lone texels on the hem steps`);
    }
    // a 10-cubit wall on the ground: the lower-right shade of its silhouette is a continuous line
    // a wall on the ground, at three zooms and two quarters: every texel of its silhouette that has the sky straight under it (or straight over it)
    // carries the shade (or the highlight). Before, along an edge that falls to the right only every other texel did: a dotted line.
    let missedBefore = 0;
    for (const zoom of [3, 4, 6]) for (const yaw of [Math.PI / 4, Math.PI * 3 / 4]) {
        const s = render([[0, 0, 0, 12, 10, 2, 'ashlar']], { zoom, yaw, pad: 4 }), old = oldEdges(s), now = edges(s, EDGE_T);
        let under = 0, shade = 0, oldShade = 0, over = 0, light = 0;
        for (let y = 1; y < s.h - 1; y++) for (let x = 1; x < s.w - 1; x++) { const i = y * s.w + x; if (s.owner[i]! < 0) continue;
            if (s.owner[i + s.w]! < 0) { under++; if (now[i] === 1) shade++; if (old[i] === 1) oldShade++; }
            if (s.owner[i - s.w]! < 0) { over++; if (now[i] === 2) light++; } }
        assert.ok(shade >= under - 4, `zoom ${zoom} yaw ${yaw.toFixed(2)}: lower outline ${shade} of ${under} texels shaded`);
        assert.ok(light >= over - 4, `zoom ${zoom} yaw ${yaw.toFixed(2)}: upper outline ${light} of ${over} texels lit`);
        missedBefore += under - oldShade;
    }
    assert.ok(missedBefore > 20, `the old rule left ${missedBefore} texels of lower outline unshaded over these six views`);
});

test('B4R3 item 9: the post pass carries the rule: EDGE_T, the eight-neighbour continuity test, highlights only on lit texels', () => {
    assert.match(pixel, /const float EDGE_T=\$\{EDGE_T\.toFixed\(1\)\};/);
    assert.match(pixel, /float edgeK\(vec2 q\)\{float dq=texture\(depths,q\)\.r;if\(dq>=\.99999\)return 0\.;/);
    assert.match(pixel, /if\(a\+b<=EDGE_T\/zoom\)return 0\.;return b>=a\?1\.:2\.;\}/);
    assert.match(pixel, /float a2=\(texture\(depths,q\+vec2\(0\.,pq\.y\)\)\.r-dq\)\*2999\.9,b2=\(texture\(depths,q\+vec2\(0\.,-pq\.y\)\)\.r-dq\)\*2999\.9;if\(a2\+b2>a\+b\)\{a=a2;b=b2;\}/, 'the pair straight up and down completes the line');
    assert.match(pixel, /if\(c==2\.&&!smoothM\)\{float ek=edgeK\(p\);if\(ek>\.5\)\{float n=0\.;for\(int k=0;k<8;k\+\+\)\{vec2 o=vec2\(k==0\|\|k==3\|\|k==5\?-1\.:\(k==1\|\|k==6\?0\.:1\.\),k<3\?1\.:\(k<5\?0\.:-1\.\)\)\*pp;if\(edgeK\(p\+o\)==ek\)n\+=1\.;\}/);
    assert.match(pixel, /if\(n>=2\.&&ek<1\.5\)\{float cq=cls\(classes,p\+vec2\(pp\.x,-pp\.y\)\);rgb\*=\(cq==1\.\|\|cq==4\.\)\?SIL:LRD;\}/);   /* B4R4 item 8: the dark line only; the light edge is gone */
    assert.doesNotMatch(pixel, /if\(a\+b>3\.\/zoom\)/, 'the old threshold is gone');
    // the eight offsets are the eight neighbours, each once
    const offs = Array.from({ length: 8 }, (_, k) => `${k === 0 || k === 3 || k === 5 ? -1 : k === 1 || k === 6 ? 0 : 1},${k < 3 ? 1 : k < 5 ? 0 : -1}`);
    assert.equal(new Set(offs).size, 8); assert.ok(!offs.includes('0,0'));
});

test('B4R3 item 9 (R2-P2-2 a): joints are solid or absent: ground joints are wide enough to be a solid line; stone blocks and paving slabs meet', async () => {
    assert.ok(JOINT_T >= Math.SQRT2, `a ground joint ${JOINT_T} texels wide is ${(JOINT_T * Math.SQRT1_2).toFixed(2)} texels high in every screen column`);
    assert.match(pixel, /if\(matType>1\.5\)\{float t=\$\{JOINT_T\}\/zoom;vec2 m=mod\(xz,4\.\);if\(m\.x<t\|\|m\.y<t\)c\*=\.86;/, 'one step darker than its slab, before the shadow multiply: darker in light and in shadow');
    // a wall of cut stone: in every course the blocks tile the wall with no gap, and the courses tile its height
    for (const back of [false, true]) {
        const out: Box[] = []; ashlarWall(out, 'x', -30, 30, 1.2, 30, 10, 1, { seed: 4, course: 1.5, back });
        const blocks = out.filter(b => b[6].includes('@m')), rows = new Map<number, Box[]>();
        for (const b of blocks) { const k = +b[1].toFixed(3); if (!rows.has(k)) rows.set(k, []); rows.get(k)!.push(b); }
        const ys = [...rows.keys()].sort((a, b) => a - b);
        assert.ok(Math.abs(ys[0]! - 1.2) < 1e-9, 'the first course starts at the wall foot');
        ys.forEach((y, i) => { const row = rows.get(y)!.sort((a, b) => a[0] - b[0]), h = row[0]![4]; assert.ok(Math.abs(row[0]![0] + 30) < 1e-9 && Math.abs(row.at(-1)![0] + row.at(-1)![3] - 30) < 1e-9, 'a course runs the whole wall'); for (let j = 1; j < row.length; j++) assert.ok(Math.abs(row[j - 1]![0] + row[j - 1]![3] - row[j]![0]) < 1e-9, 'blocks meet'); if (i + 1 < ys.length) assert.ok(Math.abs(y + h - ys[i + 1]!) < 1e-9, 'courses meet'); });
        assert.ok(new Set(blocks.map(b => b[6])).size === 2, 'two tones mark the blocks (B4R4 item 5: three read as camouflage)');
        // the dressed face is the one asked for
        assert.ok(blocks.every(b => back ? b[2] < 10 : b[2] > 10.9));
    }
    // the court's great slabs and the porch floor meet too
    const { templeSite } = await import('../../src/games/games/temple/site.ts'), { Dress, rng } = await import('../../src/games/engine/props.ts');
    const d = new Dress(); templeSite(d, [], 4, 's4.1', '', true, rng(113));
    const slabs = d.boxes.filter(b => b[3] === 6 && b[5] === 6 && b[4] === .3);
    assert.equal(slabs.length, Math.ceil(148 / 6) * Math.ceil(80 / 6)); assert.ok(slabs.every(b => Number.isInteger(b[0]) && Number.isInteger(b[2])), 'six by six on a six-cubit pitch: no gap');
    assert.ok(!d.boxes.some(b => b[3] === 5.9));
    assert.match(read('src/games/games/temple/world.ts'), /put\(S, front \+ 1 \+ x, 0, -b \/ 2 \+ z, Math\.min\(2\.5, a - x\), \.15, Math\.min\(2\.5, b - z\),/);
});
