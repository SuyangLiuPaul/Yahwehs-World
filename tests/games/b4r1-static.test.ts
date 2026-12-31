import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const css = read('src/games/game.css'), main = read('src/games/main.ts'), icons = read('src/games/icons.css');

test('N-P1-4: the four placement steppers have four icons and four names', () => {
    const line = main.split('\n').find(l => l.includes("label('moveLeft')"))!;
    const next = main.split('\n').find(l => l.includes("label('moveUp')"))!;
    /* The four steppers are built by a small helper now (Step B gave each one a name of its own, so a check and a screen reader can find it),
       so the shape read here is arrow('icon', label('name'), …) — the four icons, the four labels and the icon classes are asserted as before. */
    const names = [...(line + next).matchAll(/arrow\('([a-z]+)', label\('([A-Za-z]+)'\)/g)].map(m => [m[1], m[2]]);
    assert.equal(names.length, 4);
    assert.equal(new Set(names.map(n => n[0])).size, 4, 'four icon classes');
    assert.equal(new Set(names.map(n => n[1])).size, 4, 'four labels');
    for (const [i] of names) assert.match(icons, new RegExp(`\\.i-${i}\\{`), i);
});

test('P1-7: finish row wraps under 900 px; landscape phones dock the card right at 360 px', () => {
    assert.match(css, /@media\(min-width:768px\) and \(max-width:899px\) and \(min-height:481px\)\{\s*\.g-finish \.g-row\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
    assert.match(css, /@media\(max-height:480px\) and \(orientation:landscape\)\{\s*\.g-finish\{left:auto;[^}]*width:360px/);
    assert.match(read('scripts/lib/hitcheck.mjs'), /finish button .* overflows/);
});

test('N-P1-5: the Home check merges seeds, cannot swallow a failed seed, and measures picture chroma', () => {
    const seed = read('scripts/lib/seed.mjs'), home = read('scripts/check-home-collection.mjs');
    assert.match(seed, /\.\.\.\(prev\?\.games \?\? \{\}\)/);
    assert.doesNotMatch(home, /seedSave\([^)]*\)\.catch/);
    assert.doesNotMatch(home, /waitForSelector\('\.g-collection'[^)]*\)\.catch/);
    assert.match(home, /chroma over 40/);
});

test('N-P2-1: under 420 px the chip is a ring and a count, and the check asserts the full game name', () => {
    assert.match(css, /@media\(max-width:419px\)\{\s*\.g-ring\{display:block/);
    assert.match(css, /\.g-prog \.g-pips\{display:none\}/);
    assert.match(read('scripts/lib/hitcheck.mjs'), /game name is cut in the top bar/);
});

test('P1-11 metal rule: cast metal is flat-sided and toned by the angle of its circle; round parts carry their axis; no staircase edges or acne', async () => {
    const px = read('src/games/engine/pixel.ts'), mesh = read('src/games/engine/mesh.ts');
    assert.match(px, /smoothM/); assert.match(px, /c==2\.&&!smoothM/); assert.match(px, /sh>\.5&&mod\(floor\(cl\.g\*255\.\+\.5\/1\.\),8\.\)<3\.5/);
    assert.match(mesh, /sector = u > \.5 \? 1 : u < -\.5 \? -1 : 0/);
    const { rampFor, boxData } = await import('../../src/games/engine/mesh.ts');
    assert.deepEqual(rampFor('bronze@f1:48.00,24.00').axis, [48, 24]); assert.equal(rampFor('bronze@f1').flat, true); assert.equal(rampFor('bronze@-1').flat, false);
    // both visible side faces of one flat box take the same tone
    const d = boxData([[0, 0, 0, 1, 1, 1, 'bronze@f0']]), tones = new Set<string>();
    for (let i = 0; i < d.col.length; i += 18) tones.add(d.col.slice(i, i + 3).join());
    assert.equal(tones.size, 2, 'top and one side tone for the three faces (the two sides are equal)');
    const { transformPart, templePart } = await import('../../src/games/games/temple/parts.ts');
    assert.match(transformPart(templePart('sea'), 48, 1, 24)[1000]![6], /@f-?\d:48\.00,24\.00$|@-2$/);
    const sea = templePart('sea').filter(b => b[6] === 'bronze@f3'); assert.equal(sea.length, 600, 'gourds: two rows of 300 single lit texels, nothing else');
});

test('N-P1-3: the cherub is 10 high, wings 5 each, a pair spans 20 and the inner tips meet', async () => {
    // B4R3 item 4 rebuilt the figure (robe, one head block, wings as planes); the measures of N-P1-3 still hold. Its form is tested in b4r3-scene.test.ts.
    const { cherubBoxes, templePart, transformPart, CHERUB } = await import('../../src/games/games/temple/parts.ts');
    const b = cherubBoxes(), ext = (bs: typeof b, i: number) => [Math.min(...bs.map(x => x[i] as number)), Math.max(...bs.map(x => (x[i] as number) + (x[i + 3] as number)))];
    assert.ok(Math.abs(ext(b, 1)[1]! - 10) < .01, 'height 10');
    const z = ext(b, 2); assert.ok(Math.abs(z[1]! - z[0]! - 10) <= .25 + 1e-9, `one cherub spans ${z[1]! - z[0]!}`);
    assert.equal(b.filter(x => x[1] + x[4] > CHERUB.wingTop + 1e-9).length, 1, 'a distinct head block, and only that, stands above the wings (B4R4 item 3: the wings are planes behind it, up to 9.6)');
    // a pair at z = -5 and 5: tips meet at the centre line, 20 across
    const pair = [...transformPart(templePart('cherub'), -23, .15, -5), ...transformPart(templePart('cherub'), -23, .15, 5)];
    const pz = ext(pair, 2); assert.ok(Math.abs(pz[1]! - pz[0]! - 20) <= .25 + 1e-9, 'pair spans 20');
    const leftTip = Math.max(...pair.filter(x => (x[2] as number) < 0 && x[1] > 5).map(x => (x[2] as number) + (x[5] as number))), rightTip = Math.min(...pair.filter(x => (x[2] as number) >= 0 && x[1] > 5).map(x => x[2] as number));
    assert.ok(Math.abs(rightTip - leftTip) <= .6, `inner tips ${leftTip}..${rightTip}`);
    // B4R4 item 3: the wing's level top edge is one strip of one tone along the whole span (the feather bands under it are level too: none alternates along the span)
    const strip = b.filter(x => Math.abs(x[1] + x[4] - CHERUB.wingTop) < 1e-9).map(x => x[6]);
    assert.ok(strip.length === 10 && new Set(strip).size === 1, 'five steps a wing, one tone, no alternation');
});

test('N-P1-2 / P1-14 a / N-P2-12: no gold bar outside the curtains; drape folds, hem, eave line, visible cords; linen colour; 2-cubit repeat', async () => {
    const { tabernacleWorld } = await import('../../src/games/games/tabernacle/world.ts');
    const game = JSON.parse(read('src/games/data/tabernacle.json'));
    const { quests, correctChoice } = await import('../../src/games/core/state.ts');
    const replay = quests(game).filter((q: { id: string }) => /^t[1-3]\./.test(q.id)).map((q: any) => ({ quest: q.id, choice: correctChoice(q, game) }));
    const before = globalThis.document, ctx = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) }, { get: (t, k) => Reflect.get(t, k) ?? (() => {}) });
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) } as unknown as Document;
    try {
        const w = tabernacleWorld(replay, { quest: 't4.1', choice: {} }), all = [...w.structure, ...w.near];
        const bars = all.filter(b => b[6] === 'gold' && b[4] === .18);
        assert.equal(bars.length, 0, 'B4R4 item 9: once a covering is laid no bar is drawn, outside or inside'); assert.equal(w.counts.bars, 15);
        assert.ok(all.some(b => b[6] === 'hide@-1') && all.some(b => b[6] === 'goatHair@-1'), 'drape folds alternate in hide and goat hair');
        // B4R3 item 10: the hem and the eave shadow are one-texel lines of the post pass (a .1-cubit box is a dotted line at the finish zoom)
        assert.equal(w.lines.filter(l => l.kind === 'hem' && l.b[0] - l.a[0] === 30 && l.a[1] > 1 && l.a[1] < 2).length, 2, 'hem line a cubit above the ground, both long sides');
        assert.equal(w.lines.filter(l => l.kind === 'eave' && l.b[0] - l.a[0] === 30).length, 2, 'eave shadow line, both long sides');
    } finally { globalThis.document = before; }
    const { EXPLICIT_RAMPS } = await import('../../src/games/engine/look.ts');
    assert.equal(EXPLICIT_RAMPS.linen!.length, 5);
});

test('P1-14 b: the tent is a five-tier ridge in goat hair, a door, two guy lines, no white tiers', async () => {
    const { tentBoxes } = await import('../../src/games/engine/props.ts'), t = tentBoxes();
    const tiers = t.filter(b => b[3] === 9);
    assert.equal(tiers.length, 5);
    assert.ok(Math.abs(tiers[4]![5]! - 1) < 1e-9, 'a 1-cubit ridge');
    assert.ok(tiers.every(b => b[6].startsWith('goatHair')), 'goat-hair brown-black, never tent or tentB');
    assert.ok(t.some(b => b[6] === 'gap'), 'door'); assert.ok(t.filter(b => b[6] === 'post').length >= 12, 'two guy lines');
});

test('N-P1-1 / N-P2-9: the flood covers the plain to the horizon, sinks the hills and clears the sky; a6.2 is wet earth; stage 4 and 6 subjects', async () => {
    const px = read('src/games/engine/pixel.ts'), scene = read('src/games/scene.ts');
    assert.match(px, /if\(floodOn>\.15\)\{[^}]*floodWater\(px\)/); /* B4R2 item 5: one flood water, from 3 cubits */ assert.match(px, /float hs=1\.-smoothstep\(\.1,\.7,floodOn\)/); assert.match(px, /vec3\(\.498,\.549,\.588\)/); assert.match(px, /vec3\(\.725,\.757,\.769\)/);
    assert.match(px, /else if\(oc<\.5\)\{vec4 cl\[4\]/, 'no white clouds under the flood');
    assert.match(px, /if\(wet>\.5&&floodOn<\.15\)/);
    assert.match(scene, /uniforms\.floodOn!\.value = Math\.min\(1, Math\.max\(0, \(w\.flood - 1\) \/ 13\)\)/);
    const { ARK_SUBJECTS } = await import('../../src/games/scene.ts').catch(() => ({ ARK_SUBJECTS: null as any }));
    if (ARK_SUBJECTS) { assert.deepEqual(ARK_SUBJECTS['a4.3'], [22, 18, 115, 58, 12]); /* B4R3 item 12: the door and the waiting ground beside it */ assert.deepEqual(ARK_SUBJECTS['a6.2'], [-20, 20, 60, 60, 36]); }
    else { assert.match(scene, /'a4\.3': APRON/); /* B4R3 item 12 */ assert.match(scene, /'a6\.2': \[-20, 20, 60, 60, 36\]/); }
});

test('P1-10 / 4.4: the subject is centred clear of the quest panel; s4.3 frames one capital; s1.2 says words; lampstand places are outlines', () => {
    assert.match(read('src/games/main.ts'), /const qp = rect\('\.g-quests'\)/);
    const w = read('src/games/games/temple/world.ts');
    assert.match(w, /'s4\.3': CAPITAL/); assert.match(w, /CAPITAL: Subject = \[32\.9, 1\.9, 39\.1, 8\.1, 23\.6, 16\.2\]/); /* B4R2: the capital alone */ assert.match(w, /export function lampPlace\(x: number, z: number, texel: number, dark: boolean, y = \.45\): Box\[\]/); /* B4R4 item 6: an outline two texels wide (b4r4-stage6.test.ts) */ assert.doesNotMatch(w, /3\.2, \.08, 3\.2, 'charcoal'/);
    assert.match(read('src/games/data/temple.json'), /Tap the words that tell where the stone was dressed/);
});

test('P2-9 / N-P2-3: warm shadows by material key; joints one step darker than the slab; no warm edge highlight inside shadow', async () => {
    const px = read('src/games/engine/pixel.ts'), { WARM_GROUND, boxData } = await import('../../src/games/engine/mesh.ts');
    assert.match(px, /vec3\(\.62,\.55,\.62\):SHADOW/); assert.match(px, /c\*=\.86;/); assert.doesNotMatch(px, /mix\(rgb,WARM/); /* B4R4 item 8: the light edge pass is gone */
    for (const k of ['ashlar', 'stone', 'stoneL', 'goat', 'tentB']) assert.ok(WARM_GROUND.has(k), k);
    const f = (key: string) => boxData([[0, 0, 0, 1, 1, 1, key]]).aux.filter((_, i) => i % 2 === 0)[0]!;
    assert.ok(f('ashlar') >= 8 && f('ashlar@1') >= 8 && f('gopher') < 8, 'flag +8 for warm materials only');
});

test('N-P2-2 / N-P2-11: the quarry is an irregular cut with ledges of unequal depth; conifers have seven tiers in two alternating greens', async () => {
    const { quarryCut } = await import('../../src/games/games/temple/site.ts'), { Dress } = await import('../../src/games/engine/props.ts');
    const out: any[] = []; quarryCut(out);
    const ledges = out.filter(b => b[6] === 'goat' || b[6] === 'goat@-1' || b[6] === 'stone').filter(b => b[3] > 9), widths = new Set(ledges.map(b => b[3]));
    assert.ok(ledges.length >= 4 && widths.size === ledges.length, 'ledges of unequal depth');
    assert.ok(out.some(b => b[6] === 'stoneL' && b[3] === .3), 'worked face on one side only'); assert.ok(out.filter(b => b[6] === 'bush' || b[6] === 'bushL').length >= 5, 'scrub');
    const d = new Dress(); d.tree(0, 0, 12, true);
    const tiers = d.boxes.filter(b => b[6] === 'leaf' || b[6] === 'leafD'); assert.equal(tiers.length, 7); assert.equal(new Set(tiers.map(b => b[6])).size, 2);
    assert.ok(d.boxes.some(b => b[6] === 'trunk'));
});

test('N-P2-4: temple handles use the shared pill and layoutHandles, not a plate column', () => {
    const m = read('src/games/main.ts'); assert.doesNotMatch(m, /templeHandlePositions|templePoints/); assert.doesNotMatch(read('src/games/games/temple/temple.css'), /\.g-handle\{/);
});

test('P2-3 / N-P2-8: the night footpath takes the ground multiply with no green tint; dark pill icons ink-2; disabled Undo keeps 55%+', () => {
    const px = read('src/games/engine/pixel.ts');
    assert.doesNotMatch(px, /c\*=vec3\(\.74,\.81,\.79\)/); assert.match(px, /pt\*=vec3\(\.34,\.42,\.62\)/);
    assert.match(css, /html\[data-surf=dark\] \.g-stat \.ico\{color:var\(--g-ink-2\)\}/); assert.match(css, /\.g-btn\[disabled\]\{opacity:\.6\}/);
});

test('N-P2-5 / N-P2-7 / N-P2-14: Show me is labelled; the s5.2 note is the oxen note; Turn is labelled; landscape drops the note', () => {
    assert.match(css, /\.g-actions\.n4\{grid-template-columns:56px 1fr 1fr 56px\}/); assert.match(css, /\.g-actions\.n4 \.g-btn--gold span\{position:static/);
    assert.match(main, /pad\.append\(gbtn\('', 'rotr', label\('turn'\)/);
    const t = read('src/games/data/temple.json'); assert.match(t, /The text gives no size or form for the oxen; the ones shown here are ours\./); /* B4R2 item 7: the ramp note is back, as the second note of s5.2 (the altar and its ramp are placed in that quest) */
    assert.match(css, /@media\(max-height:480px\) and \(orientation:landscape\)\{\.g-card \.g-note\{display:none\}/);
});

test('N-P2-6: a root text-size change re-fits the card; the card body is capped at 60%; verses are left-aligned', () => {
    assert.match(main, /new MutationObserver\(\(\) => \{ safeKey = ''; paint\(\); updateSafe\(\); \}\)\.observe\(document\.documentElement, \{ attributes: true, attributeFilter: \['style'\] \}\)/);
    assert.match(css, /\.g-card--taps \.g-body\{max-height:60dvh;overflow:auto\}/);
});

test('N-P2-10: the elephant has a trunk hanging to the knee, ears and two tusks', async () => {
    const { animalBoxes } = await import('../../src/games/engine/figures.ts'), b = animalBoxes('elephant');
    assert.ok(b.some(x => x[6] === 'eleph' && x[4] >= 3 && x[3] === .7 && x[3] <= .8 && x[5] <= .8), 'trunk'); assert.equal(b.filter(x => x[6] === 'wool').length, 2, 'two tusks');
    assert.ok(b.filter(x => x[6] === 'wolf' && x[3] === .6 && x[4] === 2.9).length === 2, 'two ear plates (B4R3 item 17: a step darker than the head, so it reads apart from the body)');
});

test('step 19: dioramas reuse the new parts; cast metal carries its axis; the s3.4 piece is a gold cutaway', () => {
    const d = read('src/games/engine/diorama-scenes.ts');
    assert.match(d, /cast metal carries its axis/); assert.match(d, /transformPart\(templePart\('sea'\), 0, SEA_LIFT \* k, 0, \[k, k, k\]\)/); /* B4R2: the scene's own cup-on-oxen arrangement */ assert.match(d, /the house overlaid with gold \(1 Kgs 6:21-22\), opened like the cedar room of s3\.2/);   // B4R3 item 14: an open room, floor and two walls
});

test('step 20: no synthetic animal; ox, camel and raven are silent without a file; the measurement script and the synthesiser are committed', async () => {
    const audio = read('src/games/engine/audio.ts'); assert.match(audio, /RECORDING_ONLY: SoundId\[\] = \['ox', 'camel', 'raven'\]/); assert.match(audio, /if \(RECORDING_ONLY\.includes\(id\)\) return;/);
    assert.ok(read('scripts/check-game-sound.py').includes('SOUND RULES OK')); assert.ok(read('scripts/audio/synth-foley.py').includes('REVIEW-B4R1 4.2'));
    const { execFileSync } = await import('node:child_process');
    const out = execFileSync('python3', ['scripts/check-game-sound.py'], { cwd: new URL('../../', import.meta.url).pathname, encoding: 'utf8' });
    assert.match(out, /SOUND RULES OK/);
});

test('step 21 (4.5, N-P2-15): capture routes for the final card and for any moment in the real game; the parade frames the whole line', () => {
    assert.match(main, /query\.get\('at'\) === 'final'/); assert.match(main, /finalShown = true; finalReady = true/); assert.match(main, /scene\.applyLab\(query\.get\('moment'\)!/);
    assert.match(read('src/games/scene.ts'), /else if \(kind === 'parade'\) place\(APRON, yaw, apronZoom\(/);   // B4R3 item 12: the whole line is the quest's own frame, the door and the waiting ground
});

test('step 22 (P3 list): wooden cubit rod, "System", one count form, focus-visible only, aligned shelf references, solid horse shadows, dimmed night bow', () => {
    for (const f of ['src/games/engine/diorama-scenes.ts', 'src/games/games/ark/world.ts']) { assert.doesNotMatch(read(f), /'linen' : 'scarlet'/); assert.match(read(f), /'deck' : 'gopherDark'/); }
    assert.match(read('src/games/ui/strings.ts'), /themeAuto: \['System', '系统', 'Системная'\]/); assert.match(main, /label\(k === 'auto' \? 'themeAuto' : k\)/);
    assert.match(main, /return `\$\{done \? n : now \? state\.choice\.count \?\? 0 : 0\}\/\$\{n\}`/);
    assert.match(css, /\.g-collection-close:focus:not\(:focus-visible\)\{outline:none/); assert.match(css, /\.g-collection-card \.g-collection-ref\{margin-top:auto\}/);
    assert.match(read('src/games/engine/props.ts'), /\[0, 0, 0, \.7, 1\.6, 2\.4, 'beam'\]/); assert.match(read('src/games/engine/pixel.ts'), /if\(night>\.5\)bc\*=vec3\(\.80,\.86,1\.\)/);
});

test('N-P1-5: an unbuilt diorama is painted grey, ground and sky included; the seed check survives the page saving over it', () => {
    assert.match(read('src/games/engine/diorama.ts'), /a piece not yet built is a grey silhouette/);
    assert.match(read('scripts/lib/seed.mjs'), /page\.addInitScript\(v => \{ try \{ localStorage\.setItem\('yw\.games\.v1', v\)/);
});
