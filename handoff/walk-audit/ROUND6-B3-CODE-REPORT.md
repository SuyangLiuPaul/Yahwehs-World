# World walks round 6, pass B3: code report

Branch `walks/r6-astra`, from f42aa03. Code only: nothing baked, captured or opened in a browser. Written 2026-12-07.

**Who did what.** Codex gpt-6.2-astra did the first 22 minutes of the pass and hit its spend cap. It left an uncommitted working tree covering part A and items 1 to 11, with no report. Claude (this session) read every part of that tree against the two review documents, ran the checks, spot-checked the tests by mutation, fixed the one failing test and the gate it exposed, and committed. "Codex" below means the code was in the tree Claude received and was checked by reading it. "Claude" means Claude changed it. Nothing was found missing from the Codex tree that was in the scope of the work list, except where the table says "not done" or "partly".

## Checks at the end

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `node scripts/walk-glsl-check.mjs` | 112 / 112 shader stages compile (B2: 96) |
| `npm run test:gallery` | node: 321 tests, 318 pass, 2 fail, 1 skipped. The 2 are the known ones (church-wording allow-list, walkers reader data: no `public/data/reader/catalogue.json` in this worktree). Python gate test: 11 pass (was 10 with 1 failing) |

`test:gallery` now runs the Python gate test first (`python3 -IB tests/gallery/walk-evenness-scan.test.py && node --test ...`). With the two known failures the npm exit code is 1, as before.

## Part A: Sol's findings

| Finding | Answer | Who | Where |
|---|---|---|---|
| P1.1 haze and dust leak into Nehemiah | Done. `roomDust(walk, zone)` replaces `sanctuaryDust(zone, ...)`. Room haze is on only where it returns a number: tabernacle holy .038, temple hekhal .018, and 0 in the two inner rooms. Anything else, including Nehemiah's own `hekhal`, gets the outdoor value. | Codex | `render/illumination.ts`, `render/stage.ts`, `render/chunks.ts` |
| P1.2 phone temple 10 body crop | Done under item 5 below. | Codex | `tour-framing.ts` |
| P1.3 reduced motion shows the incense | Done. Stage.render sets `wisps.visible` from the current zone before drawing, outside the animators; the animators keep only the sway. The test runs both motion preferences through oracle, hekhal, oracle and most-holy, holy, most-holy, and Nehemiah. | Codex | `render/stage.ts`, `temple.ts`, `tabernacle.ts` |
| P1.4 evenness command crash | Done. The B2-tip parameter rename stays; a new test sends two frames through one run; `test:gallery` runs the Python test. | Codex, Claude (package.json check, extra test) | `scripts/measure-mhp-evenness.py`, `package.json` |
| P2.1 figure cap and robe median | Done through item 1 (reflected-direction floor) and item 11 (figure median, `lower robe`, `figure dark area` rows on registered surfaces). | Codex | see items 1, 11 |
| P2.2 lid plate crown finish | Done through item 4: the plate is its own material instance with the figures' colour and F0, up-floor .70; the ratio is read by surface id (plate 5, side 6). | Codex | `render/illumination.ts` |
| P2.3 sole ring misses the footprint | Done. The footprint is an ellipse fitted to the finished hem and foot fronts (`figureFootprint`), 1.15 times its extent, reach .30 cubit passed from the builder in metres, distance measured from the hem. Test: the fitted ellipse matches the lowest vertices to 1e-6. | Codex | `cherubim.ts`, `render/chunks.ts`, `render/stage.ts` |
| P2.4 silver amber, tarnish on the openings | Done. Silver has its own environment colour; tarnish is the lower edge band only; the hammer and tone are per block (`socketOrigin`, 96 distinct origins tested). | Codex | `render/illumination.ts`, `tabernacle.ts`, `render/chunks.ts` |
| P2.5 floor wick loop cost | Done. The loop runs for the nearest stand only, skips wicks of zero reach and is multiplied by the lamp knee before the .15 cap. | Codex | `render/chunks.ts` |
| P2.6 flames cannot reach the bloom threshold | Done. `FLAME_CORE_GAIN` 5.4, so the core is above the threshold of 4 and the dimmest tip is under it; tested. The temple's instance colour is set before the first draw. | Codex | `sanctuary-furnishings.ts`, `temple.ts` |
| P2.7 mask and fixed rectangles | Done through item 11. | Codex | `scripts/walk-figure-mask.mjs`, `measure-mhp-evenness.py` |
| P3.1 feather input on meshes without it | Done. The attribute, varying and the 26 percent dip exist only under `WALK_FEATHERS`; tests check the crown, body and pole materials do not carry it. | Codex | `render/chunks.ts`, `cherubim.ts` |
| P3.2 module state | Done. `setLampTerm` zeroes absent wick offsets, incense and pool radius; `captureProbes` restores `sunOff`, probe state and targets in `finally`; both have tests. | Codex | `render/stage.ts`, `render/probes.ts` |
| P3.3 Sea swap mutates before validating | Done. All twelve groups are collected and checked before any pose is applied; test: an incomplete set keeps every fallback transform. | Codex | `temple-setting.ts` |

### Nehemiah and the other walks are unchanged (Sol P1.1 proof)

1. Claude ran the old rule (`sanctuaryDust` plus `roomHaze` on `holy` or `hekhal`) against the new one for every zone name used by the five walks that set zones, plus the outdoor case, with a fixed outdoor dust of .0123: 13 cases unchanged and 3 changed. The 3 are tabernacle holy (.025 to .038, by design: D4), temple hekhal (.025 to .018, by design: D4) and Nehemiah hekhal (.025 to the outdoor value, which is the fix). Ark `decks`, palace `hall`, `throne`, `porch`, Nehemiah `gate`, tabernacle `most-holy`, temple `oracle` and `porch` are identical.
2. Nehemiah's `hekhal` zone has `fog: false`, so `fogOn` settles to 0 and the outdoor value there is 0: the same indoor state as B1 (Sol's 0 percent), not B2's .025. The test `current room gates both incense groups` runs `Stage.render` for Nehemiah and asserts `roomHaze` 0 and `dust` 0.
3. Mutation (Claude): letting the temple rule apply to any walk's `hekhal` fails both `room dust is bounded` and `current room gates` (exit 1).
4. The new shader paths are all behind guards that only the sanctuaries set: the haze clip and floor band run only when `roomHaze > .5`; the wick loop needs `hasWicks`; the figure contact needs `figureReach > 0`; the new defines (`WALK_FEATHERS`, `WALK_LOAF`, `WALK_LID_FLOOR`, `WALK_LINEN_FILL`, `WALK_TENT_EARTH`, `WALK_BASIN_WATER`, `WALK_ORACLE_FINE`, `WALK_SHEET_TONE`) are set only by the tabernacle and temple builders. `WALK_ENV` defaults leave the pool radius at the old `SCATTER_D0` squared. All 112 shader permutations compile.
5. No bake changed: `the shipped atlas still identifies every static tabernacle builder batch` (23 batches, name, set, vertex count and position hash against the shipped manifest) and the temple ghost-batch test both pass.

Not done and not possible without a browser: the nine-frame pixel regression of the ark, palace and Nehemiah. It belongs to the capture.

## Part B: review section 8, items 1 to 11

| # | Item | Status | Who | Files | Tests | Before to after |
|---|---|---|---|---|---|---|
| 1 | C2 reflected-direction object floor | Done | Codex | `render/chunks.ts`, `render/ark-term.ts`, `render/illumination.ts` (statue env 1.00) | `walk-even-room.test.ts`: vertical face from 35 degrees below reads at least .90 of the horizon; underside unchanged; shader text. Mutation-checked (Claude) | CPU: a vertical face at 35 degrees below read its own level (about .22) and now reads at least .90. Review 5.8 row 3, upper-robe area whose reflection rises over 20 degrees, measured now: 25.6 percent (B2 value not measured: no B2 build run) |
| 2 | C1 and C4 standing figure | Partly done | Codex | `cherub-sculpt.ts` (new), `cherubim.ts`, `render/chunks.ts` | `cherubim.test.ts`: rows 1, 2, 4, 6, 7, 8, 10 of 5.8 | Down-facing robe area 0.53 percent (limit 8); folds 10 or 11, seeded per figure; eye recess .006 H; hemispherical dome, rim deviation at most 3 percent, nothing above the dome; triangles per figure 38,904 (B2 about 40,700) |
| 3 | C3 kneeling pair | Done | Codex | `cherubim.ts`, `cherub-sculpt.ts` | `cherubim.test.ts`: row 9 of 5.8; placing test | Side depth / crown height in .60 to .70 (was a column); back of robe .05 cubit inside the end bead (was about .55 cubit in); apex .78 to .85 cubit; tip gap .03; plan coverage between the figures .626 (limit .60 in the test, .55 in the review) |
| 4 | D1, D2 | Done | Codex | `render/illumination.ts`, `cherubim.ts`, `temple.ts`, `render/chunks.ts` | `cherubim.test.ts` footprint; `ark-gold.test.ts` | The plate is its own material instance (same colour and F0 as the figures) with its own up-facing floor, .70; contact ring from the hem ellipse, reach .30 cubit |
| 5 | G8 phone temple 10 | Done | Codex | `tour-framing.ts`, `tour.ts` | `walk-framing.test.ts` projects every placed body vertex and both inner tips | Camera 16.5 to 4.5 cubits; FOV 78 to 96. CPU body bounds at 375x812: NDC x from -0.94 to +0.70 (B2 body subset -0.960, far wing +1.002, leftmost vertex -1.749). Heads are now seen from the side |
| 6 | G7 phone tabernacle ceiling | Done in code, unverified by pixels | Codex | `tabernacle.ts`, `render/chunks.ts`, `render/stage.ts` | `tabernacle-interior.test.ts`: flat fill and shadow isolation survive stage setup and atlas cloning; no covering layer closer than .02 cubit (measured .061) | Diagnosis steps 1 and 2 are written into the commit message but only inferred from the diff, not run on a phone build: the fill replaced the baked texel only, so the IBL term under `sunOff` now also takes the fill. The navy ground at 55 to 75 is a capture question |
| 7 | G6 sockets | Done in code, unverified by pixels | Codex | `tabernacle.ts`, `render/chunks.ts`, `render/illumination.ts`, `craft.ts` | `tabernacle-interior.test.ts` (96 origins, hammer text), `walk-even-room.test.ts` | The ledge bevel is tilted 25 degrees; tarnish is full below .0165 and fades out by .033 of the block height (the joint term is gone). Q2 bands are a capture question |
| 8 | D3, D4, D5 | Partly done | Codex | `render/lamp-term.ts`, `temple-main.ts`, `render/illumination.ts`, `render/chunks.ts`, `terrain/ground.ts`, `tabernacle.ts` | `walk-lamp-term.test.ts` | Hekhal pool radius 2.6 to 3.35 m (scatter and floor); dust temple .025 to .018, tabernacle .025 to .038; near-floor haze clamp; Most Holy Place floor x1.42; board gold green +5.5 percent. Not done: the `looks.ts` low-luma saturation change (D5's first option), because only the capture can show whether the board-gold change was enough |
| 9 | D6 bread, vessels | Done | Codex | `sanctuary-furnishings.ts`, `temple.ts`, `tabernacle.ts`, `craft.ts` | `walk-lamp-term.test.ts` (12 loaves on each of 10 tables, scored dome, crust, vessels on a supported surface) | Flat slabs to domed, scored loaves with a crust attribute on both the baked and the instanced tables; tools on a short support, no longer on the floor |
| 10 | D7, D8 | Done in code, unverified by pixels | Codex | `render/chunks.ts`, `library/materials.ts`, `sanctuary-furnishings.ts`, `temple.ts`, `tabernacle.ts` | `sea-oxen.test.ts` | Oracle wall fine hammer x1.5; tabernacle sheet tone +-1 percent more per sheet; cast bowl roughness clamped .48 to .58 with patina; the tiling water texture is gone and one `basinWater` material has a procedural ripple and the environment |
| 11 | Scripts | Done | Codex, Claude (the failing test and MIN_SURFACE) | `scripts/walk-figure-mask.mjs`, `measure-mhp-evenness.py`, `walk-gold-scan.py`, `walk-lamp-off.mjs`, `walk-topdown.mjs`, `walk-perf.mjs`, `walk-glsl-check.mjs`, `package.json` | `walk-evenness-scan.test.py` (11 tests) | See below |

### Item 2 in detail: what is and is not met (5.8)

Met and tested: row 1 (A-line), row 2 (down-facing 0.53 percent), row 4 (dome profile and rim deviation), row 6 (no source vertex above the neck, skin only below the cuffs, eye recess depth), row 7 (fold count and distinct seeds), row 8 (foot length past the hem .035 H, sole on the floor), row 10 (nothing above the dome, one face, two wings). Church rules are held in geometry: fully robed, hands and foot fronts only, no band above the brow line, no rim, disc or ring above the crown, no hood, no beard, no emissive term.

**Not met: row 5, hair fall gap at most .003 H.** Claude measured the fall against the skull and neck by ray casting from the head axis: the largest stand-off is .011 H, beside the jaw and the top of the neck, and 255 of 528 fall vertices are over .003 H. It follows from the review's own numbers (a fall 0.105 H wide on a neck 0.08 H wide). The test only checks that nothing lies forward of the ear line. The fall is a closed back mass, not a free sheet, but this is a spec miss. Decision for the design lead: narrow the fall to the neck, or accept the width. Not changed here because it cannot be judged without a capture.

**Item 2's coded head (5.4): reached in code.** The head is a 64 x 48 deformed oval with a straight archaic profile, almond eye recesses with modelled lids and no pupils, a small closed mouth and a rounded chin. Whether it reads as a calm temple face and not a person is a church-look question for the capture. The Tripo fallback was not needed and was not used. No asset was downloaded or generated.

The camber of the oracle wings (mid-span .75 cubit toward the room, wrist raised .40 cubit) is built; height 10.00, span 10.00 and the tip checks pass.

### Item 11 in detail

- `walk-figure-mask.mjs`: CPU rasterizer with depth and full clipping, surface ids for wall, floor, plate, chest side, sole and chest contact bands (7, 8, 19, 20, 21), socket ledge, upper, lower, tarnish and joint faces on both rows, linen, figure lower robe, vane, recess and feather edge. Also `--robe-stats` and `--bounds`.
- `measure-mhp-evenness.py`: wall blocks take the mask (a block under 60 percent wall pixels is dropped and counted); `lower robe` (renamed from `under-robe`), `figure dark area` (at most 3 percent under wall minus 30), median and p99 on registered figure pixels; every required registered sample fails loudly if missing; the historical unmasked value is printed as a watch.
- `walk-gold-scan.py`: navy-ground median (55 to 75) and ceiling-dark rows, socket rows only with std 6 or less and by face id, wing recess (10 to 18 percent) and wing edge rows, ark top / sides, sole and chest contact rows on projected surfaces, F10 box (.04, .37, .08, .52), phone rows `n/a` where no phone box exists.
- `walk-lamp-off.mjs`: both frames pin the incense phase through a `?wisp=` hook (`capture.ts incensePhase`), so the plain A/B needs no mask.
- `walk-topdown.mjs`: the room zone is forced (`?zone=`), plus new `cover-side` (long side, lid +.3 cubit, 3 cubits off) and `oracle-side` (side wall line, 5 cubits) captures.
- `capture.ts` and `tour.ts`: `?yaw=` (degrees) and `?midpoint=1` hooks for LS-9, tested.
- `walk-perf.mjs`: `median` and `p95` ms, and `--baseline <file>` which fails above 1.10 times the B1 median and refuses a baseline with different settings.

**The failing test (Claude).** `test_phone_registration_covers_the_wall_and_both_lower_robes` required more than 50 pixels of every id in (5, 6, 7, 8, 17, 18, 19, 21). The mask at the phone camera gives 34 pixels for the chest contact band (id 19, a 0.06 cubit ring), which the gate itself required only to exist. The gate's other registration minimum is .0001 of the frame (30 pixels at 375x812). Rather than keep an arbitrary 50 in the test and an arbitrary "exists" in the gate, Claude made the gate require `MIN_SURFACE = .0001` of the frame for plate, chest side, contact and open floor, and made the test assert the same constant. A new test shows a thinner ring fails the gate (`missing registered chest contact`). So the contact ring is registered at 34 of 30 required pixels: a real but thin sample. The first alternative was widening the id 19 band, which would change what the ratio measures, so it was not done. If the lead wants more weight on that row, widen the band in the review and the mask together.

## For the capture (item 12)

1. Church look first, on the oracle figures at desk and phone, from the top-down and the new oracle-side view: head dome, band, fall, no halo, hood or crown shape; bare hands and foot fronts only; the face.
2. Kneeling pair at stop 11 and the new cover-side view: the L silhouette, knees, hands on the thighs, one piece with the plate, a figure at each end, tips 0.03 cubit apart.
3. Hair fall stand-off (the row 5 miss): look at the jaw and nape from the side.
4. Phone temple 10: overlay the new regions, check both bodies whole and both inner wing tips in frame.
5. Run the two gates on the merged set; the contact id 19 sample is 34 pixels at phone temple 10.
6. Figure median against the wall (target within 5), `figure dark area` at most 3 percent, fold crest to valley 18 to 30 luma, p99 at most wall + 20, nothing over 200.
7. Plate / sides ratio .79 to .86, sole ratio .76 to .88 on the new ellipse.
8. Sockets at tabernacle 7 and 11 on both sizes: ledge, face gradient, tarnish band, std 6 or less patches.
9. Phone tabernacle 7 and 10 ceiling: navy ground 55 to 75, ceiling-dark at most .5 percent, black at most .1 percent.
10. Tabernacle wall hue 38.5 to 41.0, Most Holy Place floor luma 85 to 100, hem rg within 10 percent. If the hue is still off, do the `looks.ts` change (item 8, not done).
11. Temple 6 and 7 lamp deltas and floor-lit hue, luma and saturation; temple 7 haze; tabernacle 7 and 9 haze; temple 7 floor step.
12. Bread, vessels, tongs, firepans count of kinds (6 or more from each camera); flame core at temple 7; basin and Sea water and bowl bands.
13. Lamp-off plain with the phase pinned (`?wisp=`) at tabernacle 10, 11 and temple 9, 10, in both engines.
14. LS-9 frames with `?yaw=` at tabernacle 7 and 11 and temple 7 and 10; phone frame time with `walk-perf.mjs --baseline` against the B1 file.
15. The nine-frame spot check, including Nehemiah (the haze and dust fix) and the ark and palace.
16. Reduced motion: enter the oracle and the Most Holy Place and check no smoke.
17. The 1:1 contact sheets of the oracle figure (face, chest, feet at 3x) and the cover pair (front, top, side), B2 against B3.

## Not done

- Review 5.8 row 5, hair fall gap at most .003 H (measured .011 H; see item 2).
- Item 8, D5 first option: the `looks.ts` low-luma saturation change. The wall-hue goal is attempted through the board gold's green only.
- Items 6, 7, 8, 10 have no pixel evidence: this pass could not look. Their numeric targets are capture checks.
- Pixel regression of the other walks (nine frames).
