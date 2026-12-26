# B4R3 fix report

Look builder, branch `games/b4`, 2026-12-02. Input: `REVIEW-B4R2.md` (5 P1, 17 P2, 8 P3; the fix list of 18). Nothing was pushed.

**Read this first.** The machine was held for other builds for the whole round: no browser, no Playwright, no dev server, no capture, no `npm run build`. So **nothing in this round has been seen in the game.** Every item below is code plus node tests; the browser checks were extended but not run. What I could look at, I looked at through a software rasteriser written for this round (`tests/games/soft-render.ts`): it draws the box models with the game's own camera and the game's own face tones (`boxData`), without the post pass (no ground, no cast shadows, no night). I used it to judge the cherubim, the oxen, the furniture, the cutaways and the dioramas by eye, and the tests use it to measure. It is not the game. Section 4 lists every shot that is still owed.

## 1. Checks at the branch tip

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `WORDS_ROOT=... npm run test:games` | 246 tests, 243 pass, 1 skipped, 2 fail: the two known freeze gates in `builders-unchanged.test.ts`. No other failure |
| `python3 -I scripts/check-game-sound.py` | SOUND RULES OK |
| post-pass shaders | compiled with `glslc` in `b4r3-shader.test.ts` (as ES 3.10; the validator refuses 3.00 for SPIR-V). Both compile |
| `check-game-layout.mjs`, `-collection`, `-metal`, `check-home-collection.mjs`, `check-card-prompt.mjs` | **not run (hold).** Layout, collection, metal and home were extended this round; `node --check` passes on each |
| `npm run build` | **not run (hold)** |

New test files: `b4r3-layout`, `b4r3-scene`, `b4r3-water`, `b4r3-edges`, `b4r3-tabernacle`, `b4r3-furniture`, `b4r3-framing`, `b4r3-static`, `b4r3-shader` (57 tests). Older tests that pinned a replaced detail were updated in the same commit as the change, each with a comment.

## 2. Per item

| # | Item | Commit | What changed | Tests | Needs the eye |
|---|---|---|---|---|---|
| 1 | R2-P1-3 Russian Walk button | f0ef7f8 | The label span lost `overflow:hidden`, `text-overflow:ellipsis` and `nowrap`; a finish label now wraps (line-height 1.2) and is never clipped. Under 480 px the gold button is a 64 px two-line block (56 px on a 667-high phone, to keep the card under 46 %). The Russian string is the shorter one the review allows, «Войти в постройку» (also in `CONTENT.md`). `finishReport` reads the **label span**: cut, ellipsis, nowrap-and-clipped, text outside its button, button outside the screen | CSS rules parsed; a fake-DOM run of `finishReport` fails the B4R2 state and passes the fixed one | yes |
| 2 | R2-P1-4 stage-end card, landscape | 7c36cb2 | Height under 480 px in landscape: the card docks right (min(360px, 100% − 24px)), from under the top bar to 8 px above the safe area; quest rows and the piece row are one list that scrolls inside; Replay and Next are pinned; the piece row is hidden first. The scene frames left of the card. New `momentReport` (card and each button inside the viewport minus safe areas, docked, not under the bar) | CSS rules; fake-DOM runs fail the two B4R2 layouts (812 and 667) and pass the docked one | yes |
| 3 | R2-P1-5 final cards | f22fb94 | Rebuilt: a wrapper centres the card on both axes above Next (equal room above and below); width min(560px, 100% − 32px); it grows to its text, and when taller than the room its body scrolls with a bottom fade (class `more`, set from the real scroll state); verse 19 px, 22 px from 768; footnote markers stripped at the token level (`plainTokens`), no control inside the verse; Home only in the bar; light and paper on cream, dark on navy; Next centred, max 320 px from 768. New `finalReport` | the eight final cards of both games rendered with and without markers (text otherwise byte-identical); CSS; fake-DOM runs fail the three B4R2 faults | yes |
| 4 | R2-P1-1 cherubim | e1c2f7c | New figure to the review's numbers: robe 2 x 1.5 widening to 2.6 at the hem in three steps, no legs; one 1.2 head block and nothing above it; each wing 5 long, 1.6 deep and 1.2 high at the shoulder tapering in three steps to .5 x .3, level on top, with a hanging plane whose lower edge drops one cubit per step. s3.3 frames the inner room (`INNER`, exact fit). Dioramas 08 and 17: the pair now stands wing to wing along the room (it stood side by side) | measures; wing area from above 4.2 and from the front over 7 square cubits (the rod was 2); in the software picture the wing is taller near the body than at the tip from all four quarters; cherub height in px from the fit | **yes: the stranger test is the acceptance** |
| 5 | R2-P1-2 oxen | 09af892 | The ox is ten plain boxes: body with a dark belly band, neck (.6 long, lower than the back), a 1.1 head cube carried lower than the back, two horns, four legs. No tail, ear, dewlap, eye. New key form `@c<n>` ("cast figure"): the three plain tones of a box plus the cast flag, so the post pass draws no edge line and no dithered shadow edge on it. A flat dark disc (the shade under the cup, radius 5.9) lies on the paving, so the dark shows between and under the oxen. The two legs away from the camera are two steps down, the two toward it one step up. `ox-flank` added to `check-game-metal.mjs` (crop taken from the lab's own projection) | geometry; in the software picture, at turns 0, 1, 3 and at 6 and 8 texels: head, both horns and back of all six near oxen are visible and neighbours are parted by 2 texels or more that are not a lit back; run rule on the group | **yes** |
| 6 | R2-P2-11, R2-P2-6 | 66405c7 | s5.2 opens with the twelve under the cup, all facing east. Each group has a pill (turn icon and North / West / South / East) placed through `handlePoints` and `layoutHandles`; tapping selects, the card's Turn turns the selected group (or the first still facing east) and moves the selection on. The verse takes still work and still decide the count. Stage-5 end: see note A | world states; pill and Turn wiring; strings in three languages | yes |
| 7 | R2-P2-7 cutaway | aa112d8 | Both worlds are built for the quarter the camera looks from (`near`); of each pair of opposite walls the one toward the camera is removed. Every stone wall is dressed on the face the camera sees. The far long wall (and in the temple the far east wall) carries its lining. The scene rebuilds the world when the camera turns a quarter | sight lines from the cherubim's heads and the nave (temple) and from both rooms (tabernacle) are clear in all four quarters and blocked without the cutaway; far walls stand; inner room shut at stage 6 from every quarter | yes |
| 8 | R2-P2-1 flood | ef7df49 | Flood water is swell (`engine/water.ts`): bands 2 texels high and 12 to 40 long in the darker tone, one to a 64-texel cell in about half the rows, staggered, drifting 1 texel in 6 ticks; white only as 3 to 6 texel crests on the upper edge of some bands. A 2-texel waterline two steps down round anything that stands in the flood. Rain is drawn by the post pass (slanted, 1 x 3 texels) from t = 0 to the peak, under reduced motion and in a still too | the pattern in TypeScript, line for line the shader's: mean run 8 texels or more, white under 1 %, band and crest lengths, drift; the GLSL is generated from the same numbers | yes |
| 9 | R2-P2-2 joints and edges | b8aaab1 | (a) Stone blocks, the court's slabs and the porch slabs meet: the .1 gaps were under a texel and drew as dotted lines (light in shadow, dark in light). Ground joints are 1.45 texels of ground wide, the least that is solid on screen. (b) The edge rule: threshold 3.6 texels of depth (a crease reaches 3.46, which is what drew dotted highlights at 3); a second test straight up and down completes lines that fall to the right; a texel keeps its edge only if two of its eight neighbours carry the same edge | measured in the software depth buffer: the old rule put over 100 edge texels on creases, the new one none; outlines of a wall are complete where the old rule left gaps; shader text | **yes: the masonry of the whole temple now has no mortar lines** |
| 10 | R2-P2-3, R2-P3-8 | e8206a0 | Cords, pegs, hem and eave shadow are lines the post pass draws exactly one texel wide at any zoom, hidden behind what stands in front (up to 16 world segments). Cords: three to each long side, every ten cubits, eave to a peg 5 cubits out. Inner linen is `linen@1`: #e8e0cf lit, #bbb5a7 in the tent's shade. The west wall carries the same inner linen from the same line with the same repeat. Roof seams removed | colours computed from the ramp and the shader's shade rule; three walls; line data; a TypeScript copy of the line rule gives exactly one texel per column or row for 200 random segments | yes |
| 11 | R2-P2-4, R2-P2-17, R2-P3-7 | 57a2e18 | Ark, table, incense altar and lampstand are authored boxes in three flat gold steps (`tabernacle/furniture.ts`); text measures kept (2.5 x 1.5 x 1.5; 2 x 1 x 1.5; 1 x 1 x 2). The lampstand's shaft and six branches are one texel thick at the scene's zoom; far away it shows five, then three lamps rather than a lump. Temple: stands at 1.8 scale with branches across the house, tables moved in to z ±3.2; lampstand places are the stand's footprint with a .3 outline. Gold walls: one ground, carving one tone a step above it. The "open flower" was two crossed bars; it is now a square of petals. The palm no longer has a bar across a stem with a tip above it | measures; branch thickness and separation at seven zooms, also counted in the software picture; no piece meets another; no carving figure has four arms | yes |
| 12 | R2-P2-5, -9, -10, -15 | f67c91f | Tabernacle t4.2 to t4.5 and temple s3.2, s6.1 frame their room at the exact fit. Ark stage 4: new subject `APRON` (door and waiting ground), the waiting pairs moved beside the door, exact fit. Bow: its crown is 24 px or more under the top bar; on a wide screen the horizon row is lowered while the bow shows. Landscape finish: the docked card is recognised at 667 px too. s1.2 frames the quarry face with the yard; no tree in the yard in stage 1. See note B (the door) | px sizes from the scene's own fit for the stated safe areas; positions inside the frames; bow arithmetic at eight sizes | yes |
| 13 | R2-P2-8 | 8126ea1 | Top faces of round cast parts are one lit tone. Altar top: bronze one step under the flanks inside a lit rim, a grate at a 2-cubit pitch both ways (bars .45), three embers; the flame post and its night pool are gone; flanks are one plate to a face | tones at four quarters; altar boxes | yes |
| 14 | R2-P2-12 | 9fcd443 | Temple 09 is an open gold room (floor, two walls, the scene's carving); 12 is the scene's round capital with two rows of pomegranates; 16 is ten clean stands, five and five, each with its flames; ark 15 is the scene's dove with the leaf at about seven texels | scene contents | yes |
| 15 | R2-P2-13, R2-P3-6, R2-P3-1 | 23f7e14 | a4.3 and the A3 Learn note speak of their own card in each language; so does the tabernacle's covering note (found by the same test). s6.2 has its note in three languages (wording from each edition's 1 Kgs 8:8). Traditional Settings is 設定. `CONTENT.md` and the JSON changed together; `public/data/zh-hant.json` rebuilt with `node scripts/build-zh-hant.mjs` (node only) | no note in any language names another edition; exact strings; table conversion; no card file changed since 352ea5e | wording: owner's read |
| 16 | R2-P2-14 Home | 7696504 | No product change. See note C | static | yes, from the right server |
| 17 | R2-P3-2, -3, -4, -5 | 3348060 | The collection dialog opens on its heading (no ring on Close). The Sea's wall cells lie on one grid with aligned runs, and stacked boxes of one footprint are merged: see note D. Elephant ears are plates in the darker grey. No conifer in the garden strip before the Sea in stage 5 | software picture: no top-face texel on the Sea's flank at four views (was scattered); others static | yes |
| 18 | R2-P2-16 | 6243ee3 (with f0ef7f8) | The layout check has a narrow pass (finish at four phone sizes, stage end at three landscape sizes, final card at five sizes, light and dark, four languages) and prints `MEASURED: n states; n controls hit-tested; n label spans; ...`; a full run that measured too little fails | static; counter unit run | run it |
| + | shader compile | 6c10644 | both post-pass shaders compiled in the tests when `glslc` is installed | | |

## 3. Notes: causes found, choices made, and what is not met

**A. The stage-5 end frame (R2-P2-6) was the capture route.** In the game the stage-5 card already framed the Sea (the moment `oxen`). The capture route `?quest=s5.2&end=1` entered a moment called `stage`, which is no moment, and the temple framed its default subject, the house. Fixed in the route (it now enters the stage's own moment) and guarded in `frameEnd`.

**B. The ark's door stood 30 cubits from where the animals walked.** The door is placed in the middle of its zone, which was x 0; the paths, the household, the parade and every stage-3 to stage-5 subject assume x 30 (`doorX || 30` read a door at 0 as "no door"). In the B4R2 parade shots the animals walk to the wall right of the door. The zone is now x −85 to 145 (middle 30) in `ark.json` and in `scripts/import-game-content.mjs`; the figures go to the door the player set. A save with the door at 0 stays valid.

**C. Home's missing gutter was the capture server.** `--gutter` and the picture plates are defined in `src/gallery/chrome.css`, which is injected only under `VITE_SURFACE=gallery`. The B4R2 Home shots came from a plain `vite`: every padding built on the gutter was dropped, the game stills drew at 960 x 540 over each other, and the page scrolled sideways (see `chromium-home-light-full-1440x900.png`). Home ships as the gallery surface. `check-home-collection.mjs` now refuses any other server, measures gutter, sideways scroll and 16:9 tiles at 390 and 1440, and with `--shots=` shoots each shelf whole. Run it against `npm run dev:gallery`.

**D. The Sea's "glints" were T-junctions.** Each row of the wall started its 3-cell runs at its own first cell, and each row's cells were offset by that row's radius, so no two rows shared a box edge; single texels of the lower row's lit top face showed through. This is what the software picture showed too. The gourds are untouched: two rows under the lip.

**Choices that are mine, for the reviewer to accept or overrule**

1. **Oxen legs.** The review wants two legs clear on every ox. Three oxen 2.1 apart under a 10-cubit cup hide the legs of the middle and far one behind the near one; in the software picture two of the six near oxen show two legs. Spacing them wider takes the outer oxen out from under the cup. Head, horns and back read on all six.
2. **"Gap between neighbours bronze@-2".** Between two backs the eye meets the far ox's flank, not the ground; I did not paint a false dark there. The dark is the shade disc under and between the legs.
3. **Pegs are bronze, not acacia** (Exod 27:19); the palette's `acacia` is a leaf green.
4. **The curtain line inside the tent is one cubit above the ground on all three walls**: the curtains' own line (28 cubits over 10 + 10 + 10), not a new number.
5. **Phone sizes depend on the card.** s3.3: a cherub is 103 px at 375 with a card up to 300 px high; with a taller card it is smaller. t4.3: the frame is the middle of the Holy Place (12 x 10), not all 20 x 10, because the table cannot reach 48 px in the whole room on a 375 px screen; "high" is measured as the piece's height on the screen (its own height plus the depth of its footprint).
6. **Temple furniture scale** (stands 1.8, tables and gold altar 1.5) and the places of stands and tables are ours; the text gives none.
7. **From the west at stage 6** the shut doors of the inner room stand between the camera and the nave. That is the rule (the room stays shut), not a miss.
8. **The altar has no flame now**, so no light pool at night; the embers take the evening tone.
9. **The 667-high phone's Walk button is 56 px**, not 64, to keep the finish card under 46 %.
10. **Three cords a side**, at x −5, −15, −25 ("every 10 cubits"); B4R2 had a fourth beyond the tent's west end.

**Not done**

- No listening test (the release gate on P1-13 stands).
- The crops owed under ruling 4 (raven, a small bird, the ox) and the Show me bar (N-P2-5) are shots; see section 4.

## 4. Shots still owed (the hold)

Both browsers unless noted. First run, against a dev server: `check-game-layout.mjs` (prints MEASURED), `check-game-collection.mjs`, `check-game-metal.mjs` (three targets), `check-card-prompt.mjs`; against `npm run dev:gallery`: `check-home-collection.mjs --shots=...`. Then `npm run build`.

From REVIEW-B4R2 section 6, unchanged:

- **Finish**, 360 x 740, 375 x 667, 375 x 812, 390 x 844: three games, four languages, light; ru and zh-Hant dark at 375 x 812.
- **Stage end**, 812 x 375, 667 x 375, 844 x 390: three games, four languages.
- **Final cards**, 375 x 812, 1440 x 900, 812 x 375, 667 x 375, 768 x 1024: two games, four languages, light and dark.
- **Cherubim**: s3.3 quest, drafted, end at 375 x 812 and 1440 x 900; 3x close-ups from all four turns; dioramas 08 and 17 at dialog size, light and dark.
- **Oxen**: s5.2 on opening, each group turned, all turned, moment, end, at 375 x 812, 768 x 1024, 1440 x 900; 3x close-ups from turns 0, 1, 3.
- **Flood**: rise, peak, fall at both sizes, light and dark, plus a 3x crop of the hull's waterline.
- **Tabernacle**: finish at both sizes with a 3x crop of one long side (cords and pegs); t4.1 to t4.5 cutaway at both sizes; a 3x crop of the lampstand.
- **Temple**: s6.1 ten placed and s6.2 carried at both sizes; s4.3 last row; a frame with the altar top; s1.2 at 1440.
- **Ark**: a4.2 and a4.3 parade at 1440 (three frames each); a6.4 at 1440; finish at 812 x 375 and 667 x 375; close-ups of the ox, the raven and a small bird.
- **Home**: the page scrolled so that each of the three shelves is whole, 390 x 844 and 1440 x 900, light, paper, dark, full and empty save (from the gallery surface).
- **States**: the bar with the Show me button visible, 375 x 812, en and ru.
- **Dark, zh-Hant and ru**, 375 x 812: finish, final card, Learn, stage end.
- **Dioramas**: the two dialog sheets again, light and dark.
- **INDEX.md** lists anything not shot, with the reason.

New in this round:

- **s5.2 pills**: on opening, one pill selected, after Turn on it, all four turned; 375 x 812 and 1440 x 900; four languages at 375 (the pill labels).
- **Cutaway at four turns**: temple s3.3, s3.4 (gold walls) and s6.1; tabernacle t4.5; 1440 x 900, with one 375 x 812 each.
- **Masonry without mortar lines**: s2.1, s2.3, s4.1 and the temple finish at both sizes, and 3x crops of a long wall in light and in shadow and of the court paving in shadow (the `oxen-turn0` paving crop of R2-P2-2).
- **Edges**: 3x crops of the cherubim, the capital's shaft and the a4.2 elephant, turn 0: no dotted highlight; and one wide frame per game to judge the loss or gain of outline.
- **Ark door**: a3.1, a5.1 and the parade at t .5 and .92, both sizes: the door is in the middle of its frame and the animals reach it.
- **Rain in a still**: flood at t .12 with reduced motion, both sizes, light and dark.
- **Bow**: a6.4 and the ark finish at 1440 x 900, 1024 x 768, 812 x 375, 375 x 667: crown clear of the bar; the lowered horizon on wide screens.
- **Altar**: its top at 1440, day and dark; the temple finish in dark (no pool at the altar).
- **Rooms**: t4.2, t4.3, t4.4, t4.5, s3.2, s6.1 quest frames at both sizes; measure the piece (64 px and 48 px).
- **Final card**: the scroll-with-fade state (ru at 667 x 375) scrolled to its end; the Home sign alone in the bar.
- **Notes**: a4.3, the A3 Learn sheet, the tabernacle stage-3 Learn sheet and s6.2's card, four languages, 375 x 812.
- **Settings title** in zh-Hant.
- **Collection dialog** on opening (no ring on Close), opened by tap and by keyboard, light and dark.
- **Night**: one frame per game with the new lines and the new furniture (tabernacle finish with cords, temple s6.1) in dark.

## 5. Where things are

- Software pictures made while building are in the session scratchpad and are not part of the branch; `tests/games/soft-render.ts` can redraw any of them (`render`, `withEdges`, `png`).
- No file outside the worktree was changed. No symlink was staged. One commit per item, in the order of the fix list.
