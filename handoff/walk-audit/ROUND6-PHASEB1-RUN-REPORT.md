# Round 6, phase B1: the held verification run (A2c and steps 14-16)

Run 2026-12-06 on branch walks/r6 (tip 4200c85 plus the commits listed at the end). Output: `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB1/` (outside git). Look is unchanged; no blocking error was met, so no code fix was made. "Before" rows are phase A2b, re-scanned with the current scan script on `phaseA2b/` (`phaseB1/scan-before/`), so the new `bands` and `sheets` readers compare like for like.

## 1. Tests
- `npx tsc --noEmit`: clean.
- `npm run test:gallery`: 294 tests, 293 pass, 0 fail, 1 skipped.
- `node scripts/walk-glsl-check.mjs`: 80 / 80 shaders compile.
- `WORDS_ROOT=/Volumes/androidbuild/cl-world-rc-words npm run test:games`: 127 tests, 124 pass, 2 fail (the known builders-unchanged pair), 1 skipped.
- Console, temple and tabernacle stop 9 in WebKit and Chrome: no shader or page errors. WebKit tabernacle, before the bake, logged GLTFLoader texture errors with the mismatched lightmap (gone after the bake); the manifest warning is old.

## 2. Bake and lightmap state
- Before the bake: tabernacle `data-lightmap` = `mismatch` (32 meshes against 31 in the bake), temple `ready`.
- Bake 1, tabernacle: 10.9 min in Blender (11 m 44 s total), 32 meshes, 2237 charts, interior set 3736 charts, written to `public/walks/bake/tabernacle`. After: tabernacle `ready` in WebKit and Chrome. Temple `ready` in both with no bake (the ghost held; no ruling needed). Bake committed separately (f915e0c).

## 3. Capture
- `zz-audit.mjs ... --walks tabernacle,temple --gate 6`: 100 PNGs (wk-phone, cr-phone, wk-desk, cr-desk), 0 mismatch, 0 page errors in all four engines.
- Spot check (9 PNGs, `phaseB1/spot/`), cr-desk against `phaseA2b/spot/`, mean abs diff (pass < 2/255): ark 02 0.571, 06 0.037, 10 0.341; nehemiah 02 0.219, 06 0.066, 10 0.080; palace 02 0.354, 06 0.493, 10 0.137. All pass.
- Merged set: `phaseB1/merged/` (268 symlinks: the 100 new ones, the rest as A2b's merged/ pointed).

## 4. Lamp-off A/B (church rule, item 4's lamp term)
cr-desk and wk-desk, `lamp-off/`. Pass is max 1/255.
- Plain run: tabernacle 9, 10, 11 PASS (1/255, both engines); temple 8 PASS; temple 10 PASS (1/255, mean 0.28); temple 9 FAIL (7/255 Chrome, 8/255 WebKit) from the incense, as expected.
- `--mask-incense`: every row PASS, temple 9 masked 1/255 in both engines. Church rule holds. Note: temple 10 frame max luma is now 254 (was 156): the cherubim gold, see section 6.

## 5. Scan against "before", per item (desk rows are cr-desk unless stated; phone rows from `gold-scan-{cr,wk}-phone.txt`)

**F13 (wall bands)** - mostly not met.
- Tab 11 desk: 2-8 px 0.87 -> 1.25 (x1.44, met); 8-32 1.63 -> 0.74 (0.45, met); 32-96 0.83 -> 0.72 (0.87, NOT met, needs <= 0.6); low-pass range 10.5 -> 6.0 (0.57, NOT met, needs < 0.5). In-sheet std 2.89 -> 2.50 (kept, at the limit).
- Temple 10 wall L desk: 2-8 1.06 -> 0.83 (down, NOT met); 8-32 1.09 -> 0.55 (0.50, met); 32-96 0.97 -> 0.52 (0.54, met); range 9.4 -> 5.5 (0.59, NOT met).
- Phone: tab 11 (cr-phone) 2-8 1.33 -> 1.42, 8-32 1.97 -> 1.79 (0.91), 32-96 1.47 -> 0.90 (0.61), range 19.4 -> 15.3: NOT met. Temple 10 phone: the wall region now lands on the cherubim (range 127.5 % against 86.5 %), so the numbers are not a wall reading until the region is redrawn (expected, section 7 of the run list).
- Tab 8 desk: 8-32 1.55 -> 1.04 (0.67, met against 0.8); in-sheet std 2.55 -> 2.21 (NOT kept, < 2.5). Phone tab 8 in-sheet 1.96 -> 1.70.
- Temple 7 wall desk: 2-8 1.22 -> 1.10, 8-32 0.89 -> 0.64 (0.72), 32-96 0.68 -> 0.67, range 14.4 -> 13.9.
- Evenness (gate on merged, block std; target 1.31 / 1.48 +- 0.5): desk tab 11 1.31 -> 2.68 (NOT met); desk temple 10 1.48 -> 1.56 (met); phone tab 11 1.40 -> 1.31 (met); phone temple 10 1.05 -> 3.79 (region, see above).

**Floor mottle, temple 7 `bands floor`**: 8-32 px 1.48 -> 0.71 (0.48, met against 0.7). Phone: 8-32 1.83 -> 1.58 (not the target engine).

**F14 (hue)**
- Temple 6: wall 39.7, stem 39.9, wall-lit 39.0 (met); floor-lit hue 32.9 (below 34), luma 107.6 (above 97), sat 58.6: floor NOT met.
- Temple 7: wall 40.3, table 40.7, arm 40.8 (met); apron 41.7 (above 41.0, NOT met); floor hue 35.7, luma 96.0, sat 72.3, 4.6 redder than the wall (met).
- Temple 8: altar 41.8 (NOT met); floor hue 31.6, luma 78.6 (below 85), far floor 33.5 / 76.6: NOT met.
- Temple 9: wall 38.8, wall-unlit 39.0; floor 35.5 / luma 95.1 / sat 72.1: met. Temple 10: wall 39.2, chest 39.0; floor 34.9 / 93.6 / 75.4: met.
- Frame std (brightness gate): all 268 pass, min 0.079. Phone temple 7 contrast >= 0.092: not read separately (gate passes).
- Tabernacle hue within +-0.5 of A2b: tab 7 wall 39.0 (same); tab 8 table 37.6 against 35.6 (NOT met, +2.0), wall same; tab 9 altar 41.4 against 40.5 (NOT met), wall same; tab 10 altar 41.8 against 40.0 (NOT met), wall 37.8 against 38.3 (met at -0.5); tab 11 wall and ark unchanged (met).

**F10, temple 7 `step floor column`**: 17.8 % -> 22.4 % (worse, NOT met against <= 8 %). Under-table ratio (tab 8) 0.664 -> 0.657 kept.

**F12 (base)**: temple 6 front stand / stem 0.856, third stand sat 71.8, hue 39.4 against stem 39.9 (ratio in 0.72-0.90 and hue within 2: met; sat 72.8 and 71.8 against >= 64: met). Phone temple 6 ratio 0.714 (just under 0.72). Tab 7 lamp base / shaft 0.918 (above 0.90, NOT met) on desk; phone 1.52-1.54 (the phone box catches the lit base). Tab 9 and 10 altar and tab 8 table: see F14 tabernacle hue (NOT met).

**F15, tab 11 / temple 10 `seam`**: tab 11 mercy-seat top dip across x 2.2 %, across y 11.5 % (was 2.1 / 11.3). The across-y dip is over 1.5 %: NOT met, unchanged by this work. No seam row for temple 10.

**Step 14 sockets**: tab 7 socket patch #ae8e6b luma 146.6 (silver range), by eye in the desk shots the base rail reads as a flat blue-grey strip in tab 7, 8, 11 (see 7): NOT convincing as metal. Tab 11 rear socket patch is gold-hued (#80845f desk, #b48a2a phone), luma 128.5 on the wall's 150.

**Step 14 N3 (`black` ceiling)**: tab 7 desk 0.65 -> 0.00 %; tab 10 desk 0.17 -> 0.00 %; phone tab 7 0.00 % (was 0.65/0.66); phone tab 10 0.21 / 0.26 % (was 5.95 / 6.00). Target 0.0 %: met on desk and phone tab 7, NOT met on phone tab 10 (0.2 %).

**P2-2, F6**: tab 9 `rg` +17.6 % (was +6.8 %; within 5 %: NOT met); tab 7 +2.6 % (met); tab 11 not printed. Floor contact at chest, tab 11 desk: 67.1 / 86.2 = 0.778 (22 % dark, within 12-24 %, met); 0.7 cubit / open floor 0.913. Phone tab 11 chest 1.04 / 1.03 (no dark contact, the phone view is above the footprint). Temple 10 floor at chest / open floor 0.863 (14 %, met); phone 1.011.

**Step 15 (cherubim)**: temple 10, all four engines: objects brightest block 206.8 on desk (wall max 142.3, +64.5) and 221.9 phone (+73): NOT met against wall max + 12. Above-ark wall only +1.1 (desk) against +0.5 target. Wing coverage not measured (run list item 9 left open). Look: standing robed one-faced figures with feathered wings, polished gold, much brighter and glossier than the walls. Lamp-off confirms no lamp light reaches them (1/255).

**Step 16 (oxen), temple 4**: by eye: the bowl sits on a ring of bronze oxen whose legs and horns read; hindquarters are tucked under the rim and overlap heavily; I could not confirm three-to-a-side on the visible front. Bronze matches the bowl.

## 6. Gates on the merged 268
- `measure-brightness.py`: pass, min luma std 0.079, median 0.130.
- `measure-mhp-evenness.py`: FAIL (as the run list predicted for the phone temple 10 regions). Desk temple 10: object block +64.5 over the wall max (the cherubim), above-ark wall +1.1; desk tab 11: wall max deviation 14.9 > 12.0; phone temple 10: max dev 14.2 and object +73. Phone tab 11 passes. Regions for phone temple 10 and the above_wall row need re-seating, the lead's to approve; desk tab 11's 14.9 is a real wall block, check by eye.

## 7. Things that looked broken when opened (full-size: wk-desk-temple-10, wk-desk-tabernacle-11, wk-desk-temple-04; contact sheets covering 24 more PNGs, all in `look/`)
- `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB1/wk-desk-tabernacle-11.png`: the base rail of the walls reads as pale blue-grey sheets, not silver or gold; the floor reads as brown earth.
- `.../wk-desk-temple-10.png`: cherubim much brighter and more glossy than the room (the scan's +64); the room's walls are flat and even.
- `.../look/phone.png` (wk-phone-tabernacle-10): dark ragged patches at the ceiling edges (0.2 % under luma 20).
- `.../wk-desk-temple-04.png`: oxen overlap heavily under the rim.
- Opened individually: 3 full-size PNGs, 1 layer strip; opened as montages (4-8 per sheet): `look/tab-desk.png`, `look/temple-desk.png`, `look/phone.png` = 24 PNGs. Fewer than 25 opened one by one; the rest were read through the scan only.

## 8. Layer strips (WebKit desk, 1440x900 at dpr 1, 7 panels, labelled)
`phaseB1/layers/strip-wk-desk-tabernacle-09.png`, `-tabernacle-11.png`, `-temple-07.png`, `-temple-10.png`; panels as `wk-desk-<walk>-<NN>-pK.png`. Script: `scripts/walk-layer-strip.mjs` (and `.py`), a debug script only; no product code or URL flag was added (it works through the existing `__stage` hook, as `walk-lamp-off.mjs` does). Layers, left to right: 1 model + albedo (lightmap, AO, normal/roughness/metalness/bump maps off, lamp 0, haze 0, grade neutral, bloom off); 2 + baked light; 3 + baked AO; 4 + detail maps; 5 + lamp term; 6 + haze; 7 + grade + bloom (the normal frame).
- No toggle: the room probe / IBL (always the only light of panel 1), the AgX tone map (the grade panel only neutralises slope, saturation, tint, vignette), runtime GTAO (the stage turns it off when a lightmap is present, so AO is the baked one), a separate wear / grime texture (it is inside the detail maps), a separate roughness-variation layer (roughnessMap is inside panel 4), rain and wet reflections (not part of these walks).
- Haze: `WALK_ENV.dust` is 0 in all four rooms, so panels 5 and 6 differ only by the lamp term where it applies (temple 7 and 10 lampN 10, tabernacle 1) and panel 6 equals panel 5: the haze layer is absent in these rooms.
- Material counts per stop (lightmapped / AO / normal / roughness maps): tabernacle 135 materials (24 / 24 / 42 / 36); temple 102 (17 / 17 / 28 / 7).
- First reading, temple 10: the flat unlit panel 1 and panel 2 look alike (the gold is almost all albedo and the IBL); AO in panel 3 adds the foot contacts; the detail maps give the feathers and cloth; the grade in panel 7 is the largest single change (it lifts and saturates the gold, which is why the cherubim over-bright). The Fable review judges the rest.

## 9. Not done
- Run list item 9 (top-down debug capture of the chest, wing coverage): not run; no capture mode for it was prepared, the lead decides.
- Later bakes (ark, ark storm, palace, nehemiah, nehemiah dedication): not in scope.

## 10. Lock and commits
GPU lock taken at the start and released (`rmdir`) after the last capture; the server on port 8793 was killed. Commits: f915e0c (tabernacle bake), this report with the layer-strip scripts.

## 11. Pause note (owner request, 2026-12-06) and how to resume
Nothing was running when the pause came: the tabernacle bake had finished (f915e0c), all captures, lamp-off, spot, scan, gates and layer strips were done, no Blender, bake, capture or vite process was alive, the GPU lock was already released.
To resume: nothing in this run list is half-done. Open items are item 9 (top-down chest capture, only if the lead wants it) and the fixes the table above calls for (F13 32-96 band / range, F10 step, F14 floors and apron / altar hue, tabernacle table / altar hue, F15 seam across y, phone tab 10 ceiling black, step 14 socket look, cherubim brightness, evenness regions for phone temple 10). Any fix to baked geometry needs a new tabernacle bake (`node scripts/bake-walk.mjs --walk tabernacle --url http://127.0.0.1:8793`, about 11 minutes, GPU lock first); the temple needs a ruling before any bake. Re-capture with `node scripts/zz-audit.mjs <out> --walks tabernacle,temple --gate 6`.
