# B4R2 fix report

Look builder, branch `games/b4`, 2026-12-02. Input: the open items of `B4R1-FIX-REPORT.md`, `REVIEW-B4R1.md` sections 5 and 6, and the "Not shot" list of the previous shot index. Shot set: `/Users/pliu0036/offload-internal/world/shots/games-b4r2/` (read its `INDEX.md` first). Nothing was pushed.

## Checks at the branch tip

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `WORDS_ROOT=... npm run test:games` | 189 tests, 186 pass, 1 skipped, 2 fail: the two known freeze gates in `builders-unchanged.test.ts`. No other failure |
| `check-game-layout.mjs` | 855 ok, NO OVERLAPS, exit 0 |
| `check-game-collection.mjs` | 0 failures, exit 0 |
| `check-home-collection.mjs` | HOME SHELF CONTRAST OK, exit 0 |
| `check-card-prompt.mjs` | PROMPT OK (376 quests), exit 0 |
| `check-game-metal.mjs` (unchanged) | sea-flank 7.34, sea-flank-rot 8.75 texels (min 4), METAL RUNS OK, exit 0 |
| `check-game-sound.py` | SOUND RULES OK, exit 0 |
| `npm run build` | exit 0 |

The browser checks were run on the final code (12544a9), from the dev server on port 8794.

## Per item

| # | Item | Commit | What changed | Numbers | Shots |
|---|---|---|---|---|---|
| 1 | Metal rule in a turned view | 7ccffd9 | The cause was not in the metal shader. `boxData` wound every side face for a +x or +z normal, so in any view but the default one the faces toward -x or -z were back faces and were culled. The Sea showed only the end faces of its cells (a lattice with holes); every wall in all three games lost a side when the camera was turned. Those faces are now wound toward the camera. The check script is unchanged | rot view 1.8 to 2.8 before, 8.75 now; default 7.34 | `*-temple-s5.2-oxen-turned-view-*`, `closeups-*-temple-sheet.png` (oxen row), `crops3x/*-closeup-oxen-turn{0,1,3}.png` |
| 2 | Step 19 dioramas | 9ffa5a7, 1b3c70e | Ark 17: five flat bow bands in the backdrop sky (the scene's own bow), no blocks. Ark 07: pitched wall, no roof, door open on its mouth, the way up laid. Ark 13: the roofed ark, door shut flush, no ramp, no people. Tabernacle 05: two linen curtains with the blue, purple and scarlet repeat, loops of blue and gold clasps at the joint. Tabernacle 14: a round cast basin on a round base. Found while shooting and fixed too: temple 14 and 15 had a square of water sticking out of the round bowl, 14 floated above its tile, 15 hung the bowl over an empty square of oxen; 15 is now the scene's cup on the oxen | test `b4r2-dioramas` | `dioramas-{webkit,chromium}-{card,dialog}-{light,dark}-sheet.png`, `dio/` |
| 3 | Title framing (P2-2) | 88ce3e2, b5ce7c5 | The title picks the largest ladder zoom at which the first-quest subject fits and the island covers at most half of the horizon row; the subject sits low, above the card. On a landscape phone the scene frames into the column left of the card (it used the 80 px strip above it) | 375x812: ark zoom 1.5, subject 60 % of the safe width; tabernacle 58 %; temple 64 %. 1440x900: 31 %, 30 %, 34 % | `*-<game>-title-*` at every size |
| 4 | Lampstand outline dark step | a754b19 | Outlines are `gold@-1` in light and `gold@-2` in dark; the temple world takes the theme and is rebuilt when it changes | test `b4r2-lamp-outline` | `*-temple-s6.1-*-dark`, `*-temple-s6.1-five-placed-*`, `-ten-placed-*` |
| 5 | Island outline at the dark flood peak | 656257d | One screen-space water for the backdrop, the island's water plane and the drowned ground above 3 cubits. At night it takes the island's multiply; before, the backdrop water (and the wet plain of a6.2) stayed at day brightness round a night island, and in light the island's rectangle and a grass rim showed too | test `b4r2-flood` | `*-ark-a6.1-flood-t{.12,.43,.8}-*` light and dark, `*-ark-a6.2-*-dark` |
| 6 | Knock gains | 8754f2f | Upper modes .9/.7/.5 to .7/.45/.25 | peak -7.7 dBFS, RMS -22.0, 37 % above 250 Hz | `sound/spec-knock.png`, `sound/wave-knock.png`, `sound/measurement-table.txt` |
| 7 | s5.2 ramp note | da8154f | Back as the second note of s5.2 (the altar and its ramp are placed there) in en, zh, ru and CONTENT.md; the parser reads note triples. zh-Hant: the Traditional table never scanned `src/games/data/*.json`, so 45 of 187 game readings were half converted (历代志, 这里, 十二只铜牛, 然后). The scan now takes the games' zh readings; table rebuilt (2435 phrases, audit 0 leftovers) | test: all game zh readings convert as OpenCC writes them | `lang4/*-temple-s5.2-*`, e.g. `webkit-temple-s5.2-oxen-group4-turned-1440x900-zh-Hant-light.png` |
| 8 | Shot gaps | 4502b7c (hold hook) | See the index. B in four languages; oxen groups one by one; s6.1 five and ten; s6.2 carried and set; s4.3 first and last row; take held at 40 % of flight; F in WebKit; t3.3 one frame per covering; close-ups | 2986 screen PNGs, each in both browsers; 0 unreached, 0 page errors | whole set |
| + | s4.3 capital (open in the B4R1 report) | 885bf9e, 12544a9 | s4.3 frames the capital alone, from the north-east. The capital is drawn round (it was a stack of square blocks) and the two pomegranate rows stand just proud of its belly (they sat inside it and could not be seen) | by eye from the shots the capital is over 300 px high at 1440 and over 110 px on the phone (targets 160 and 110); test `b4r2-capital` | `*-temple-s4.3-first-row-*`, `-last-row-*` |

## Not met, stated plainly

1. **Title at 1440x900: the subject fills 30 to 34 % of the safe width, not 45 %.** With an orthographic camera, a subject that wide puts the island's far coast over the whole horizon row. On wide screens the horizon was kept. Phones and tablets meet both (45 % and the horizon).
2. **Knock: the 180 Hz mode is at gain .8, not the table's 1.** With 1 and the table's upper gains only 27 % of the energy is above 250 Hz (rule 30 %). The upper three gains are the table's.
3. **Cherubim from two camera turns: only the default turn shows them.** The cutaway removes the same walls whatever the turn, so from the other quarters a wall is in front. The four close-ups are in the set.
4. **Parade close-ups** cover the ten kinds on the ground from two turns; the dove, the raven and the small birds on the roof are not in them.
5. **s6.2 "set beneath the wings"** is the procession moment at t = .8; the inner room stays closed, so the ark itself is not seen under the wings.
6. **Dark shots** are en and zh-Hans; zh-Hant and ru are light only.
7. **Animal recordings** (ox, camel, raven): left silent, nothing downloaded.
8. **Nobody has listened** to the sound cues; that still needs one person.
9. **Sets A to F were not re-shot after the last two code changes** (landscape title, s4.3 view); only the screens they touch were.

## Seen while shooting, not changed

- Temple diorama 12 (the capital piece) is its own authored model and still has the older chequered top; the scene's capital is the new round one.
- The temple and tabernacle final cards show a footnote button ("1") inside the Chinese verse; it is the edition's own note marker.
- In a turned view of the temple with the cutaway on, the walls that are removed are still the south and east ones.

## How the shoot was run

Scripts are in `/Users/pliu0036/offload-internal/world/scratch/`: `capture-b4r2b-grid.mjs` (A), `capture-b4r2b-x.mjs` (B, L, C, C2, E), `capture-b4r2b-df.mjs` (D, F), `crops-b4r2b.mjs` (close-ups), `sound-b4r2b.sh`, `post-b4r2b.py` (strips, four-language strips, sheets). Each run waited for swap free of 1 GB and load under 8, took the GPU lock and released it at the end. The previous set was moved to `_prev-59e2c03/` and deleted after the new set was checked.
