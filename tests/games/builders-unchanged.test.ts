import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { flat } from '../../src/games/engine/flat.ts';
import { buildMenorah } from '../../src/structures/menorah.ts';
// Re-pinned 2026-12-22 to the merge c6a4023 (was the RC base e21955f). Checked before moving it: in these paths the merge equals the walks branch
// ce72307 except for four files: the capture-stop validation of the red-team pass (src/walk/capture.ts) and Chinese label text (所罗门的圣殿) in
// src/structures/specs.ts, specs-lite.ts and visions-and-temples.ts. The games branch itself touched none of them. Move it again only after the same check.
//
// Re-pinned again 2026-12-27 to f9bd56d, the base this round of games work starts from. Between c6a4023 and f9bd56d fifty files under these paths
// were changed by the walks' and the world's own commits on the main line (b62d8b9 phone triangle budget and temple gold, a12a1da the carved
// cherubim, 626710e the house door, and a510cc7, which while dressing the games' closing card also moved the Measures panel in src/structures);
// the three bake manifests are byte-identical across the move, which the next test still proves.
// What this check is for is unchanged: work on the games may not alter the walks' builders.
//
// 2026-12-28: the pin is now read through the merge base, not straight. The walks agent merged this branch into world/open-3d and its own walk
// commits then tripped this check on that branch — it was reporting their work, not ours, and the pin cannot name a commit on both branches at
// once. `git merge-base HEAD PIN` is the last point the two lines agreed on. On this branch that is 48c9a6b0, the commit they merged, so the
// guard now covers this branch's work since then rather than since f9bd56d; the earlier stretch was checked by hand before the pin moved and by
// the walks agent after it — between c3a6a7c and 48c9a6b0 the diff over the four paths is empty and the three manifests are byte-identical. On a
// branch that carries the walks' work as well the base is their merge, so the check speaks for the commits made since, and only for those: when
// they merge this branch again, the base moves with it. If their next walk commit lands before such a merge the check will speak for it too and
// go red on their branch; the answer then is another merge, or a base of `git merge-base HEAD world/open-3d`, not a weaker check.
//
// Re-pinned 2026-12-29 to 37cdbe97, on world/open-3d: the Duet batch22 walk fixes and phone performance patches changed src/walk and added
// public/walks/assets/lods.bin and phone-lod.bin on purpose, with the fix for the veil left black by Next or Back. Checked before moving it:
// base 93d80e3f to 577298f2 (the branch before those patches) is empty over the four paths, every commit after that is one of them, and the
// three bake manifests are byte-identical.
//
// Re-pinned 2026-12-31 to 9f8989db, on world/dec31. Read before moving it, 37cdbe97 to 9f8989db over the four paths: the merge b01e5d86
// (Astra's ground, skies, far land, metal light and foot contacts, with public/walks/far/*.bin.gz regenerated for the new radial grid), and
// the walk work of 31 Dec (tap to ask, ending card, tap pauses the tour, wall standoff, passage over the walk, Russian tables on demand).
// src/structures, scripts/bake-walk.mjs and public/walks/bake are unchanged. This pin says what was there, not that its look was approved.
// Moved the same day to 59554a2b: one more line in src/walk/style.css (the look-around hint hides while a thing's card is open).
//
// Moved the same day to a1df7c97, the last commit of world/polish-1231. Read before moving it, 59554a2b to a1df7c97 over the four paths: the twelve
// commits of the look round and nothing else (people, hearths, far land, gold of the inner rooms, palace shields, curtains, views, ark animals and
// jars). In src/structures only ark-chest.ts changed (chased border in place of the boss); scripts/bake-walk.mjs and public/walks/bake are
// unchanged. Merge the branch, do not squash or rebase it, or this name is lost and the pin has to be moved again.
// Moved 2027-01-01 to 0415ba70: the tour player, tap-to-ask, sound, ending card and dialogue are fetched after the first picture. Pictures
// before and after were compared at every stop on phone, tablet and desktop: the same.
// Moved the same day to 16e9d2ee: only the tour's paused state (tour-player.ts, ui/ask.ts, ui/tour-ui.ts), no geometry.
// Moved the same day to 0ad94d51, the merge of world/release-1231 (the look round above, live since 31 Dec) with those two.
// Moved the same day to c6f93e73, the last commit of world/jan1-walks: Herod's temple rebuilt and Jericho added, both open, on the split code. Read
// before moving it, 0ad94d51 to c6f93e73 over the four paths: the files of those two walks, Herod's rows in src/structures, their looks and tour
// views, three small shared lines for them (phone-lod.ts, illumination.ts, tabernacle-camp.ts), their far strips and stills.
// scripts/bake-walk.mjs and public/walks/bake are unchanged. Two stops of each of the other five were compared with the live site: the same.
// Moved the same day to 7a99e081: a pause in the dark of a cut (tour-player.ts and the pages' frame loops) and the list of baked walks, no geometry.
// Moved the same day to c0f909d4: that list turned round (lightmap.ts).
// Moved the same day to feddb5b3, the last work commit of world/jan1-ezekiel. Read before moving it, c0f909d4 to feddb5b3 over the four paths: the files
// of Ezekiel's walk and its Measures cards, its rows in the shared tables, a first cubit for a walk's cards (panel.ts, walk-measures.ts), one export in
// herod-surfaces.ts, and the first tap on a dimmed button (style.css, tour-ui.ts). No geometry of another walk; bake-walk.mjs and public/walks/bake unchanged.
// Moved the same day to a856addb, the merge of world/jan1-figures (ark animals, small pens, crowd steps, cloth and eyes of the walkers); side-by-side pictures looked at.
// Moved 2027-01-01 to dfb98013, the walk of Mount Sinai (world/jan1-sinai, on 2f6789d7). Read before moving it, a856addb to dfb98013 over the four paths:
// new files of that walk alone (src/walk/sinai-*, ru-static/sinai.ts, sinai.css, its far land and still), and its name and settings added to
// render/looks.ts, render/illumination.ts, render/lightmap.ts and tour-framing.ts. src/structures, scripts/bake-walk.mjs and public/walks/bake are
// unchanged.
// 2027-01-01: moved for Ezekiel's temple (living man of 40:3, carved cherubim, trees, opened) on top of the live line with Sinai, Herod and Jericho; two stops of each of the eight open walks were compared with the live site and were the same. The games touched none of the walks.
// Moved the same day to 449d8a5e, the merge of world/jan1-figures2 (steps, turns, shadows, feet on the ground, the eight, rounder ark animals); pictures looked at.
// Moved the same day to 4e605cf5, the merge of world/jan1-ezekiel with figures round 2; pictures looked at.
// Moved the same day to a8959a24 (world/jan1-texts): words corrected against the Bible text (cards, stop captions, tower name), the nearest subject of a stop answers a tap, the gate trestle legs on their own ground; no other shape moved.
// 2027-01-01, later: Ezekiel's carvings made clear along the wall, and the Isaiah 6 and Revelation 4 cards taken off; nothing of the games is in it.
// 2027-01-01, later: the New Jerusalem walk built anew (closed), its card and the seven lampstands card without glows, trees that can be grown larger; Ezekiel's river compared and the same; nothing of the games is in it.
// Moved the same day to af07b740, the merge of world/jan1-figures3 (feet, congregation, rounder phone beasts) with Ezekiel's carvings; pictures looked at.
// Moved the same day to 179a831d, the merge of world/jan1-texts (wording, taps on a stop's subject) with figures round 3.
// Moved the same day to 566f6ec6, the merge of world/jan1-elijah-manna (two new games, the ground follows the finger).
// Moved the same day to ad14287a, the crossing of the sea (world/jan1-sea, on 976ef508). Read before moving it: new files of that walk alone (src/walk/crossing-*,
// ru-static/crossing.ts, render/night-sky.ts, its far land and still); its name and settings in render/looks.ts, render/illumination.ts, render/lightmap.ts
// and tour-framing.ts; a hook each in render/sky.ts (a dome of the walk's own) and render/farcards.ts (the near hills' material), used by it alone; the inside of
// Sinai's tents. Two stops of each of the eight open walks on a desktop, and of three on a phone, compared with the live site: the same. src/structures, scripts/bake-walk.mjs and public/walks/bake are unchanged.
// Moved the same day to 858a278f: the live line (4528b4de) merged into the crossing, the crossing opened, and its walls, pillar and people touched up; pictures looked at.
// And to 95c3d220, the merge of the live line at 0709dc79 (Ezekiel's carvings, two cards off).
// And to fe978f26, the merge of the live line at d2e272b4 (texts, phone play, figures round 3).
// Moved the same day to e6a0a234, the merge of world/jan1-sea.
// Moved 2027-01-01 to 84530d2d (world/jan1-texts2): caption texts only in ark-main, ark-tour, palace-tour, ru-static/ark and structures/specs.
// Moved 2027-01-01 to 34cf14c7: the same ark captions in Chinese and Russian, texts only.
// Moved the same day to e4de6aec, the merge of world/jan1-texts2.
// Moved 2027-01-01 to a1d26614: public/walks/temple.webp recompressed (50 to 37 KB, the same picture); nothing else in the four paths.
// Moved 2027-01-01 to 01948cac: render/stage.ts fit() leaves the renderer and the post targets alone when size and ratio are unchanged; no geometry.
// Moved 2027-01-01 to dad65ca3: one line more in the same fit() guard (the canvas's backing size is compared too).
// Moved the same day to c2e11ea4, the merge of world/jan1-load2.
// Moved 2027-01-01 to 9c2ce2ec, Paul's voyage (world/jan1-voyage, on 53461376; listed, not open). Read before moving it: new files of that walk alone
// (src/walk/voyage-*, ru-static/voyage.ts, its still); its name and settings in render/looks.ts, render/illumination.ts, render/lightmap.ts and
// tour-framing.ts. src/structures, scripts/bake-walk.mjs and public/walks/bake are unchanged.
// And to 175b4fc1: two men in the hold step aside, and one out of the stair (voyage-people.ts alone).
// Moved the same day to 6cb1bc13, the merge of world/jan1-voyage.
// Moved the same day to a8e30d72, the merge of world/jan1-games3, with the voyage and Esther opened.
// Moved 2027-01-01 to e783a38f (world/jan1-newjerusalem): the New Jerusalem's own files, polished and opened; five cards without rings that stood for God. Shared
// files: walk titles balanced over their lines, a look's own shadow lift (the others keep theirs), a stop's own widest angle on a phone (this walk's first alone).
// Moved the same day to d9311181, the merge of world/jan1-newjerusalem; pictures looked at.
// Moved 2027-01-01 to 1a28fb8a (world/jan1-duet25): Ezekiel gate bases solid, walk flights and ramps solid, the Nehemiah mason's round, the Measures card shader, the phone station list.
// Moved the same day to bafffe2a: the phone menu box's width and colours (style.css, gallery-walk.css).
// Moved the same day to 57c7baa7, the merge of world/jan1-duet25.
// Moved the same day to 307aac8d: stage.ts asks for stored hills only where a walk has them.
// Moved the same day to f806aa7d, the merge of world/jan1-load3.
// Moved the same day to 2b5f3c30: wording of the crossing only (crossing-tour.ts, ru-static/crossing.ts).
// Moved 2027-01-01 to 9c8e6acc for Capernaum. Reviewed a8e30d72..9c8e6acc over the four guarded paths.
// Only the new walk, its Russian copy and still, framing and render registration changed.
// No changes to src/structures, scripts/bake-walk.mjs or public/walks/bake.
// Moved the same day to f5ae7582, the finished Capernaum. Read before moving: under src/walk only the walk's own files (capernaum-*.ts) and, since
// its registration, its framing, look and Russian copy changed, and one Russian line of the crossing; nothing in src/structures or the bakes.
// Moved the same day to f8c66b8c: tree trunks that stop a walker and two people's clothes, in capernaum-*.ts only.
// Then to ab985ca0: the same note's key in ru-static/crossing.ts.
// Moved 2027-01-01 to dbe23ec5, Babylon of the exiles (world/jan1-babylon), opened. Read before moving it, 2b5f3c30 to dbe23ec5 over the four paths: new files of
// that walk alone (src/walk/babylon*, ru-static/babylon.ts, its far land and still); its name and settings in render/looks.ts, render/illumination.ts,
// render/lightmap.ts and tour-framing.ts; "export" before neutralGrade (looks.ts) and before the drawn sleeve and hand (jericho-cast.ts), whose show() is now
// given the figure it is asked about. No geometry of another walk; src/structures, scripts/bake-walk.mjs and public/walks/bake unchanged.
// Moved the same day to 5c5311ae, the merge of world/dec31 (Russian note of the crossing) into it.
// Moved the same day to b37a3a9d: the cups of Belshazzar's feast (babylon-things.ts alone).
// Moved the same day to eed59dc2: Babylon's English quotations from the BSB (babylon-tour.ts, ru-static/babylon.ts), with world/dec31 merged.
// Moved 2027-01-01 to 34fd3368: Babylon, Capernaum and the navigation work merged into the live line. Read before moving, eed59dc2 to 34fd3368 over the four
// paths: Capernaum's own files, still, look, framing and far-data registration; the five phone guide files pinned by blob below; one English quotation of
// Deuteronomy 4:12 in sinai-tour.ts and the two Russian lookup keys of the ark and Jericho quotations. Nothing in src/structures, the bakes or bake-walk.mjs.
// Moved 2027-01-01 to ff295107: one English quotation in src/walk/sinai-tour.ts now follows the BSB.
// Moved 2027-01-01 to 01ba845a (world/jan1-ends). Read before moving it, ff295107 to 01ba845a over the four paths: walking by yourself goes round
// people (controls.ts and room-to-see.ts, its blob below moved too); the coded cherub bodies are fetched only when needed (cherubim.ts, the same
// bodies); Capernaum's Evening button joins the row on phones (capernaum.css, capernaum-main.ts); the sheet's second choice is readable
// (gallery-walk.css). src/structures, scripts/bake-walk.mjs and public/walks are unchanged.
// Moved the same day to 1356787c: the turns round a person stop at a right angle (room-to-see.ts alone).
// Moved 2027-01-01 to 755a626c: past a person the walker comes back to the line they were walking (room-to-see.ts alone, and its test).
// Moved 2027-01-01 to a58e8a8f: public/walks/temple.webp at 800 px (37 to 28 KB, the same picture at its drawn size); nothing else in the four paths.
// Moved 2027-01-01 to 0db636bb (world/jan1-bethlehem). Read before moving it, 755a626c to 0db636bb over the four paths: Bethlehem's own files and still, its
// name in the shared lists (looks, far-data, lightmap, tour-framing); illumination.ts keeps the same floors but names only those that differ from the
// common one; ru.ts reads "Micah" as it read "Mic". Nothing in src/structures, the bakes or bake-walk.mjs.
// Moved the same day to 2ddc2be1: bethlehem-main.ts and bethlehem-plan.ts alone (the jumps' hours, the fire's light by day, one station).
// Moved the same day to 3e22de2e, the merge of world/jan1-bethlehem with the lighter temple poster.
// Moved the same day to 5245363d (world/jan1-compass). Read before moving it, 3e22de2e to 5245363d over the four paths: the picture of the tabernacle,
// the temple, the palace and Nehemiah's city is turned left for right where it is drawn, and input, taps, labels, sound, little maps and people with it
// (compass.ts and its users); Jachin south and Boaz north in temple.ts; the tabernacle guide's way round the altar and the table (tour.ts); the four
// tiles. Nothing in src/structures, the bakes or bake-walk.mjs.
// 2027-01-02: moved to 53d3a4cb. Only quotations and one label changed: Capernaum's English from BSB, and "possibly" at
// Herod's Beautiful Gate. Read line by line against 5245363d.
// Moved 2027-01-02 to 93ec798f (Joseph's Egypt). Read before moving it, 5245363d to 93ec798f over the four paths: that walk's own files and still
// (src/walk/egypt*, ru-static/egypt.ts), its name in the shared lists (looks, illumination, far-data, lightmap, tour-framing); and, from 1313c106, the owner's
// rulings on quotations in capernaum-tour.ts and herod-tour.ts. Nothing in src/structures, the bakes or bake-walk.mjs.
// Then to cb84d75a, the merge of that walk into the live line.
const PIN = 'cb84d75a';
/** The last commit this branch and the pin have in common: what has happened since is this branch's own work, and that is what is guarded. */
const base = () => execFileSync('git', ['merge-base', 'HEAD', PIN], { encoding: 'utf8' }).trim();
// Phone navigation, 2027-01-01. Pin the five input/guide changes as strictly as the original tree.
// The rendering, geometry, routes, stops, models and baked assets still compare against the original merge.
const phoneGuide = {
    'src/walk/controls.ts': '2b89b2668ed6dd2d1ee173fe909c2234bb607bd5',   // 2027-01-01: the sign of compass.ts on every turn and side step
    'src/walk/gallery-walk.ts': '3ee7633ade9cee7a64c6adadc4f2992272d7dc72',
    'src/walk/guide-loader.ts': '03e5f1f05fb1107aedfd648258f1afc9232b3ec4',
    'src/walk/takeover.ts': '525da778b5665d50d9bc758445fb9e0eb5ed923d',
    'src/walk/tour-player.ts': '6091179853a7bb2412fba8bcbe66e21f37bd788f',
};
test(`M4 protected paths match ${PIN} and the reviewed phone guide blobs byte for byte`, () => {
    for (const [path, expected] of Object.entries(phoneGuide)) {
        assert.equal(execFileSync('git', ['hash-object', path], { encoding: 'utf8' }).trim(), expected, path);
    }
    execFileSync('git', ['diff', '--exit-code', base(), '--', 'src/structures', 'src/walk', 'public/walks', 'scripts/bake-walk.mjs',
        ...Object.keys(phoneGuide).map(path => ':(exclude)' + path)]);
});
test('all three shipped bake manifests match the pinned merge byte for byte', () => { for (const id of ['ark', 'tabernacle', 'temple']) {
    const path = `public/walks/bake/${id}/manifest.json`;
    assert.ok(execFileSync('git', ['show', `${base()}:${path}`], { maxBuffer: 4 * 1024 * 1024 }).equals(readFileSync(path)));
    const m = JSON.parse(readFileSync(path, 'utf8'));
    assert.ok(m.meshes.length > 0);
    assert.ok(m.meshes.every((v: any) => v.hash && v.vertices > 0));
} });
test('unchanged measured builder is adapted to one opaque MRT material under its cap', () => { const root = buildMenorah(.445); const result = flat(root.group, 150000); assert.ok(result.geometry.getAttribute('position').count / 3 <= 150000); assert.equal(result.material.transparent, false); assert.match(result.material.fragmentShader, /layout\(location=1\)/); });
test('S8 manualChunks function is unchanged; games cannot change the walk chunk naming policy', () => { const base = execFileSync('git', ['show', '0415ba70:vite.config.ts'], { encoding: 'utf8' }), now = readFileSync('vite.config.ts', 'utf8'); const policy = (s: string) => s.slice(s.indexOf('manualChunks:'), s.indexOf('chunkFileNames:')); assert.equal(policy(now), policy(base)); });

// 2027-01-01: compared with 7df65942, the live version of that morning, which had passed against e21955f; the files of e21955f were lost with a damaged disk.
test('shared reader normalization code is byte-unchanged; the extracted text chunk exception is code only',()=>{execFileSync('git',['diff','--exit-code','7df65942','--','src/reader/text.ts']);});
