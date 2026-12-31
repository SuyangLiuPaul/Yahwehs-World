import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const css = read('src/games/game.css');

test('P1-1: game pages never re-parent #game-home', () => {
    for (const g of ['ark', 'tabernacle', 'temple']) {
        const html = read(`game-${g}.html`);
        const keep = html.slice(html.indexOf('const keepReachable'), html.indexOf('new MutationObserver(keepReachable)'));
        assert.match(keep, /if \(!homeNav\) return;/, g);
        assert.doesNotMatch(keep, /prepend\(home\)|append\(home\)/, g);
    }
});

test('P1-2: the sheet wrapper is border-box and owns the safe-area vars its padding calc needs', () => {
    assert.match(css, /\.g-scrim,\.g-scrim \*\{box-sizing:border-box\}/);
    assert.match(css, /\.g-scrim\{--sat:[^}]*--sab:env\(safe-area-inset-bottom,0px\)/);
});

test('P1-3: Russian phone action bar is 56px icon undo + two columns', () => {
    assert.match(css, /html\[lang=ru\] \.g-actions\.n3\{grid-template-columns:56px 1fr 1fr\}/);
    assert.match(css, /html\[lang=ru\] \.g-actions \[data-k=undo\] span\{position:absolute/);
});

test('P1-4: no reader-visible game string ends in or contains a table pipe', () => {
    for (const g of ['ark', 'tabernacle', 'temple']) {
        const walk = (v: unknown, path: string): void => {
            if (typeof v === 'string') { assert.ok(!/\|\s*$/.test(v) && !/ \| /.test(v), `${g} ${path}: ${v.slice(-40)}`); }
            else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
            else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
        };
        walk(JSON.parse(read(`src/games/data/${g}.json`)), g);
    }
});

test('P1-6: the --g-* palette is scoped to the shelf and its dialog too, and collection.css imports it', () => {
    const tok = read('src/games/g-tokens.css');
    assert.match(tok, /^[\s\S]*\.game-page,\.g-collection,\.g-collection-dialog\{/m);
    assert.match(tok, /html\[data-surf=dark\] \.g-collection,html\[data-surf=dark\] \.g-collection-dialog/);
    assert.match(read('src/games/ui/collection.css'), /@import '\.\.\/g-tokens\.css'/);
});

const lum = (hex: string) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0]! + .7152 * c[1]! + .0722 * c[2]!; };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + .05) / (y! + .05); };
test('P2-1: the green button label is >= 4.5:1 at both gradient stops', () => {
    const m = css.match(/\.g-btn--go\{--hi:(#\w+);--bg:(#\w+)/g)!.at(-1)!.match(/#\w+/g)!;
    for (const stop of m) assert.ok(contrast('#ffffff', stop) >= 4.5, `${stop} ${contrast('#ffffff', stop)}`);
});
test('P3-1: no gold stripe on the current quest row', () => {
    assert.doesNotMatch(css, /\.g-q\.now\{[^}]*inset 4px/);
    assert.doesNotMatch(css, /button\.g-q\.now\{[^}]*inset 4px/);
    assert.match(css, /\.g-q\.now \.g-box\{border-color:var\(--gold-dim\);background:radial-gradient\(circle,var\(--gold\) 0 3px/);
});

test('P2-5 / P3-2 / P3-3 / P3-6: quest row height, text-wrap pretty, no synthesised CJK bold', () => {
    assert.match(css, /\.g-sheet \.g-q,button\.g-q\{min-height:48px;height:auto;padding:8px 10px;line-height:1\.3;-webkit-appearance:none;appearance:none\}/);
    assert.match(css, /\.g-verse,\.g-sheet p[^{]*\{text-wrap:pretty\}/);
    assert.doesNotMatch(css + read('src/games/ui/collection.css'), /text-wrap:\s*balance/);
    assert.match(css, /font-weight:500;font-synthesis:none/);
});

test('P1-5: the phone card measures itself against 42% of the height and only then drops title and prompt', () => {
    const main = read('src/games/main.ts');
    assert.match(main, /const FITS = \.42;/);
    assert.match(main, /card\.classList\.toggle\('tight', tight\)/);
    assert.match(css, /\.g-card--taps\.tight:not\(\.rolled\) :is\(\.g-stage,\.g-prompt/);
    assert.doesNotMatch(css, /\.g-card--taps:not\(\.rolled\) :is\(\.g-stage/);
});

test('P1-7: the finish card holds no shelf; the shelf opens as a sheet whose grid does not scroll', () => {
    const main = read('src/games/main.ts'), col = read('src/games/ui/collection.css');
    const finish = main.slice(main.indexOf('function finishCard'), main.indexOf('function openShelf') + 1);
    assert.doesNotMatch(finish, /collectionShelf\(/);
    assert.match(finish, /g-collection-open/);
    assert.doesNotMatch(col, /(^|\n)\.g-collection-grid\{[^}]*(max-height|overflow:auto)/);
    assert.match(col, /repeat\(auto-fill,minmax\(208px,1fr\)\)/);
});

test('P2-7: collection dialog uses the sheet close icon and one stage-style status line', () => {
    const ts = read('src/games/ui/collection.ts'), col = read('src/games/ui/collection.css');
    assert.match(ts, /ibtn\('close', label\('close'\), \(\) => dialog\.close\(\), 'g-collection-close'\)/);
    assert.match(ts, /'g-collection-stage'/);
    assert.doesNotMatch(ts, /el\('p', '', status\(item\.built\)\)/);
    assert.match(col, /\.g-collection-dialog \.g-collection-close\{position:absolute;right:10px;top:10px;[^}]*width:44px;height:44px/);
});

test('P1-9: the king\'s house stands on the temple site in no stage', async () => {
    const { templeSite } = await import('../../src/games/games/temple/site.ts'), { Dress, rng } = await import('../../src/games/engine/props.ts');
    for (let stage = 1; stage <= 6; stage++) {
        const d = new Dress(); templeSite(d, [], stage, `s${stage}.1`, '', stage >= 4, rng(1));
        const hall = d.boxes.filter(b => b[0] <= -30 && b[0] + b[3] >= 5 && b[2] >= 50 && b[3] >= 40 && b[5] >= 20);
        assert.deepEqual(hall.map(b => b.slice(0, 7)), [], `stage ${stage}: a 44 x 22 hall stands at the site's south-west`);
        assert.ok(!d.boxes.some(b => b[3] === 44 && b[5] === 22), `stage ${stage}`);
    }
});

test('P1-10: temple subjects follow LOOK-SPEC 4.2 and the court slabs never bury the house floor', async () => {
    const { TEMPLE_SUBJECTS } = await import('../../src/games/games/temple/world.ts');
    // B4R3 items 4 and 12: the quests of one room frame that room (s3.2 and s3.3 the inner room, s6.1 the Holy Place); see b4r3-framing.test.ts
    for (const id of ['s3.1', 's6.2']) assert.deepEqual(TEMPLE_SUBJECTS[id], [-30, -10, 30, 10, 30], id);
    assert.deepEqual(TEMPLE_SUBJECTS['s1.2'], [-80, 30, -20, 70, 10]);
    const w = read('src/games/games/temple/world.ts');
    assert.match(w, /cedarBoards\(hall\(x\) \? N : S, x, -W \/ 2, span, W, \.3, \.15/);
});

test('P1-11: one bronze ramp everywhere; pillar shafts are flat with one lit column, the Sea has no weave', async () => {
    const { EXPLICIT_RAMPS } = await import('../../src/games/engine/look.ts');
    const hex = (c: number[]) => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
    assert.deepEqual(EXPLICIT_RAMPS.bronze!.map(hex), ['#6e3f1c', '#8f5526', '#b0732f', '#d99a48', '#f0c878']);
    const before = globalThis.document, ctx = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) }, { get: (t, k) => Reflect.get(t, k) ?? (() => {}) });
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) } as unknown as Document;
    try {
        const { templePart } = await import('../../src/games/games/temple/parts.ts');
        const shaft = new Set(templePart('pillar').filter(b => b[1] + b[4] <= 18).map(b => b[6]));
        assert.deepEqual([...shaft], ['bronze@f0'], `shaft keys ${[...shaft]}`);   /* B4R4 item 8: the shaft is cast metal like its capital (no edge lines, so no dotted flutes) */
        const sea = new Set(templePart('sea').map(b => b[6]));
        assert.ok([...sea].every(k => ['bronze@f-1', 'bronze@f0', 'bronze@f1', 'bronze@f3', 'bronze@-2'].includes(k)), `sea keys ${[...sea]}`);
        const bands = templePart('sea').filter(b => b[6] === 'bronze@f-1').map(b => Math.floor(b[1] * 100)); assert.ok(Math.max(...bands) - Math.min(...bands) <= 160, 'one low band (the lowest 1.5 cubits)');
    } finally { globalThis.document = before; }
});

test('P2-8 / P2-9: the Kidron is a 4-cubit brook (mid and light water, 1% sparkle, 2-cubit banks); shadows on sand and paving are warm', () => {
    const px = read('src/games/engine/pixel.ts'), scene = read('src/games/scene.ts');
    assert.match(px, /ds<\(brook>\.5\?2\.:5\.5\)/);
    assert.match(px, /band=brook>\.5\?\(ds<1\.\?1\.:2\.\)/);
    assert.match(px, /sp>\(brook>\.5\?\.99:\.965\)/);
    assert.match(px, /ds<\(brook>\.5\?4\.:7\.\)\)c=bank/);
    assert.match(scene, /u\.brook!\.value = brook && !this\.hasStream \? 1 : 0/);
    assert.match(px, /rgb\*=\(matType>\.5\?vec3\(\.62,\.55,\.62\):SHADOW\)/);
});

test('P1-12: a6.2 has a leaf-bearing dove at 3x or more, a zoom cap of 2 and wet, trodden ground; a6.3 is dry', async () => {
    const { arkWorld } = await import('../../src/games/games/ark/world.ts'), { animalBoxes } = await import('../../src/games/engine/figures.ts');
    const w = arkWorld([], { quest: 'a6.2', choice: {} });
    const dove = w.figs.find(f => f.kind === 'doveleaf')!;
    assert.ok(dove && (dove.scale ?? 1) >= 3);
    const boxes = animalBoxes('doveleaf', 1);
    assert.ok(boxes.some(b => b[6] === 'leaf'), 'the leaf is in her beak');
    const width = Math.max(...boxes.map(b => b[2] + b[5])) - Math.min(...boxes.map(b => b[2]));
    assert.ok(width * (dove.scale ?? 1) * 2 >= 6, 'at least 6 texels wide at zoom 2');
    const scene = read('src/games/scene.ts');
    assert.match(scene, /target\.quest === 'a6\.2'\) zoom = Math\.min\(zoom, 2\)/);
    assert.match(scene, /wet!\.value = this\.game\.id === 'ark' && current\?\.quest === 'a6\.2' \? 1 : 0/);
    assert.ok(!arkWorld([], { quest: 'a6.3', choice: {} }).figs.some(f => f.kind === 'doveleaf'));
});

test('P1-14: the tabernacle outer covering is hide brown with red eaves, joins every 4 cubits and cords to pegs; the camp is stepped and jittered', async () => {
    const { tabernacleWorld } = await import('../../src/games/games/tabernacle/world.ts');
    const game = JSON.parse(read('src/games/data/tabernacle.json'));
    const { quests, correctChoice } = await import('../../src/games/core/state.ts');
    const replay = quests(game).filter((q: { id: string }) => /^t[1-3]\./.test(q.id)).map((q: any) => ({ quest: q.id, choice: correctChoice(q, game) }));
    const before = globalThis.document, ctx = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) }, { get: (t, k) => Reflect.get(t, k) ?? (() => {}) });
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) } as unknown as Document;
    try {
        const w = tabernacleWorld(replay, { quest: 't4.1', choice: {} });
        const all = [...w.structure, ...w.near], keys = new Set(all.map(b => b[6]));
        assert.ok(keys.has('hide'), 'outer covering in hide brown');
        assert.ok(all.some(b => b[6] === 'scarlet@-1' && b[3] >= 29), 'ram-skin red eave band');
        // B4R3 item 10: the roof joins are gone (R2-P3-8: .08-cubit strips drew as dotted lines) and the cords are one-texel lines of the post pass,
        // each ending in a peg (R2-P2-3 a: the stepped boxes could not be seen at the finish zoom); see b4r3-tabernacle.test.ts
        assert.equal(all.filter(b => b[6] === 'hide@-2').length, 0, 'no strip thinner than a texel on the roof or the walls');
        assert.equal(w.lines.filter(l => l.kind === 'cord').length, 6, 'cords: three to each long side, every ten cubits');
        const doors = w.props.filter(b => b[6] === 'gap' && (b[3] === .2 && b[5] === 1.4 || b[3] === 1.4 && b[5] === .2));
        assert.ok(doors.length >= 18, 'camp tents with doors');
        assert.ok(!w.props.some(b => b[6] === 'tent' && b[4] === 1.5), 'no white-dashed stepped tent');
    } finally { globalThis.document = before; }
});

test('P2-3: the dark plain is the light plain x (.34,.42,.62) per game; sand and paving use (.38,.48,.82) at night; the path follows the plain', async () => {
    const { LOOKS, darkPlain, NIGHT_WARM_GROUND } = await import('../../src/games/engine/look.ts');
    assert.equal(LOOKS.ark!.plainN[0], '#495f66');
    for (const g of ['ark', 'tabernacle', 'temple']) assert.deepEqual(LOOKS[g]!.plainN, darkPlain(LOOKS[g]!.plain), g);
    assert.deepEqual(NIGHT_WARM_GROUND, [.38, .48, .82]);
    const px = read('src/games/engine/pixel.ts');
    /* The sand and paving keep their warm night multiply; living things take a lighter one of their own since 2026-12-27, so that people and
       animals can still be made out in the dark theme (Paul: in dark everything went muddy). */
    assert.match(px, /\(c==1\.&&matType>\.5\)\?vec3\(\.38,\.48,\.82\):\(c==3\.\?NIGHTFIG:NIGHT\)/);
    assert.match(px, /NIGHTFIG=vec3\(\.70,\.74,\.92\)/);
    assert.doesNotMatch(px, /if\(night>\.5\)c\*=vec3\(\.74,\.81,\.79\)/); /* B4R1 step 16 replaced this with the plain's own multiply */
});

test('P2-2: the title card says "Watch it built" with the eye icon, has one derived reference line, and frames the stage-1 subject', () => {
    const main = read('src/games/main.ts');
    assert.match(main, /t\('Watch it built', '观看建造', 'Смотреть постройку'\)/);
    assert.doesNotMatch(main, /Watch\. Skip if you like/);
    assert.match(main, /gbtn\('quiet', 'look', watchLabel\(\)/);
    assert.match(main, /g-startref', referenceLine\(\)/);
    assert.match(main, /state\.phase === 'title' && quests\(game\)\[0\]\) \{ scene\.setFinished\(false\); scene\.frame\(\{ quest: quests\(game\)\[0\]!\.id/);
});

test('P2-4 / P2-6 / P2-10 / P2-12: iPad portrait has no quest panel; Learn order and Credits in Settings; one "More verses"/"Reading" style; stage end fills the safe rectangle', () => {
    assert.match(css, /@media\(min-width:768px\) and \(max-width:1099px\) and \(orientation:portrait\)\{\.g-quests\{display:none\}\}/);
    const main = read('src/games/main.ts'), learn = main.slice(main.indexOf('async function openLearn'), main.indexOf('function openSettings'));
    assert.ok(learn.indexOf("el('div', 'g-readings-slot')") < learn.indexOf("row('walk'"), 'readings come before Walk / Read / Measures');
    assert.doesNotMatch(learn, /pixel-plays/);
    assert.match(main.slice(main.indexOf('function openSettings')), /label\('credits'\)[\s\S]*pixel-plays · pixelfx · MIT/);
    assert.match(css, /\.g-more summary,\.g-reading-all\{font:600 12\.5px\/1 var\(--ui\);color:var\(--g-wood\);min-height:44px;text-decoration:none/);
    assert.match(main, /fill: true/);
    assert.match(read('src/games/scene.ts'), /target\.fill \|\| /);
});

test('P1-13 (B4R1 4.2): eleven m4a files (ox, camel and raven only when a recording is supplied), at most 120 KiB together, every one logged in SOURCES.json and MANIFEST-assets.md; the oscillator table is only the fallback', async () => {
    const { readdirSync, statSync } = await import('node:fs');
    const dir = new URL('../../public/games/sound/', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.m4a')).sort();
    const { SOUND_IDS } = await import('../../src/games/engine/audio.ts');
    const required = SOUND_IDS.filter(i => !['ox', 'camel', 'raven'].includes(i)).map(i => `${i}.m4a`).sort();
    assert.deepEqual(files.filter(f => !['ox.m4a', 'camel.m4a', 'raven.m4a'].includes(f)), required);
    assert.ok(files.reduce((n, f) => n + statSync(new URL(f, dir)).size, 0) <= 120 * 1024);
    const log = JSON.parse(read('public/games/sound/SOURCES.json')), manifest = read('handoff/MANIFEST-assets.md');
    for (const id of SOUND_IDS) {
        const row = log.sounds.find((s: { id: string }) => s.id === id);
        const optional = ['ox', 'camel', 'raven'].includes(id), present = files.includes(`${id}.m4a`);
        assert.ok(row && row.source, id);
        if (!optional || present) assert.ok(row.author && row.licence && row.status === 'shipped', id); else assert.equal(row.status, 'awaiting-recording', id);
        assert.ok(manifest.includes(`public/games/sound/${id}.m4a`), `${id} in MANIFEST-assets.md`);
    }
    const audio = read('src/games/engine/audio.ts');
    assert.match(audio, /\/games\/sound\/\$\{id\}\.m4a/);
    assert.match(audio, /oscillator fallback/);
});

test('P3-4 / P3-5 / P3-9: segmented Motion and Theme, a Language list row, handles never touch, the empty socket dash', async () => {
    const main = read('src/games/main.ts'), settings = main.slice(main.indexOf('function openSettings'), main.indexOf('function openRestart'));
    assert.doesNotMatch(settings, /createElement\('select'\)|el\('select'\)/);
    assert.match(settings, /segmented\(label\('motion'\)/); assert.match(settings, /segmented\(label\('theme'\)/);
    assert.match(settings, /g-set g-set--link/);
    const { layoutHandles } = await import('../../src/games/engine/handle-layout.ts');
    const everything = { left: 0, top: 0, right: 400, bottom: 300 };
    const out = layoutHandles([{ x: 200, y: 150, w: 68, h: 36 }, { x: 200, y: 150, w: 68, h: 36 }, { x: 205, y: 152, w: 68, h: 36 }], [everything], { width: 400, height: 300 });
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        const dx = Math.abs(out[i]!.x - out[j]!.x), dy = Math.abs(out[i]!.y - out[j]!.y);
        assert.ok(dx >= 68 || dy >= 36, `handles ${i} and ${j} touch even with no free place`);
    }
    assert.match(css, /\.g-socket span\{color:var\(--g-ink-3\);font-size:15\.5px\}/);
});

test('final checks: landscape actions clear the camera button, ru labels fit at 768, the small-phone finish card stays under 46%', () => {
    assert.match(css, /@media\(max-height:540px\) and \(orientation:landscape\)\{\.g-actions\{left:calc\(var\(--sal\) \+ 336px\);right:calc\(var\(--sar\) \+ 76px\)/);
    assert.match(css, /html\[lang=ru\] \.g-actions \.g-btn\{font-size:14px;padding:0 4px/);
    assert.match(css, /max-height:700px\)\{\n\.g-finish\{padding:10px 16px/);
});
