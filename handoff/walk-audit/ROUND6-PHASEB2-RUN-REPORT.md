# Round 6, phase B2: capture and verification of the B2 code pass (item 13)

Run 2026-12-07 on branch walks/r6-astra, tip 694c698 (Codex's code pass, items 1-12). Output: `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB2/` (outside git, as B1). Method, scripts, engines, port 8793 and folder layout are B1's. No product code was changed. Two debug-script changes only: a bug fix in `scripts/measure-mhp-evenness.py` and the new `scripts/walk-topdown.mjs`.

**Result: B2 does not pass its gates.** The specular fault is fixed and the cover/oracle frames are now level with the walls, but the oracle figures went the other way (too dark, flat), the phone temple 10 frame cuts a figure off, the ceiling-dark row fails on the phone, and several floor, hue and contact rows are unmet. Details below; "B1" numbers are from the B1 run report.

## 1. Tests
- `npx tsc --noEmit`: clean.
- `npm run test:gallery`: 308 tests, 305 pass, 2 fail, 1 skipped (as expected: the church-wording allow-list, and `walkers.test.ts` which cannot open `public/data/reader/catalogue.json`).
- `node scripts/walk-glsl-check.mjs`: 96 / 96 shaders compile.
- Games suite not run (not asked).

## 2. Bake state
- Temple: no bake. `data-lightmap` = `ready` in both engines.
- Tabernacle: **not baked.** `data-lightmap` = `ready` in WebKit and Chrome after the change (cover pair is dynamic; the socket change did not alter baked geometry). The first probe load showed one WebKit "Fetch API cannot load ... manifest.json" page error: it was the vite dependency re-optimise reload on a cold server and did not recur (see section 3).

## 3. Capture
- `zz-audit.mjs <phaseB2> --walks tabernacle,temple --gate 6`: **100 PNGs** (wk-phone, cr-phone, wk-desk, cr-desk; tabernacle 0-11, temple 0-12 per engine), 100 `ready`, 0 mismatch, 0 page errors. `capture.log` / `capture.out`.
- Spot check, 9 frames (`spot/`, cr-desk ark / palace / nehemiah at 2, 6, 10), mean abs diff against B1's spot (pass < 2/255): ark 02 1.036, 06 0.296, 10 0.202; nehemiah 02 0.277, 06 0.398, 10 0.259; palace 02 0.156, 06 0.225, 10 0.384. All pass.
- Merged set `merged/`: 268 symlinks (the 100 new ones, the other walks as B1's merged pointed).
- Not done: LS-9 turn and midpoint frames (no hook exists and the task list did not include them), locale and viewport referee set, phone frame timing, prop-kind counts (section 7 of the code report's capture list items 7 partly).

## 4. Lamp-off A/B (`lamp-off/`, cr-desk and wk-desk; pass is max 1/255)
- Plain: tabernacle 9 PASS, 11 PASS, temple 8 PASS, **temple 10 PASS (1/255, frame max luma 146; was 254 in B1)** on both engines. Tabernacle 10 FAIL (20/255 Chrome, 22/255 WebKit; passed in B1) and temple 9 FAIL (35/255 both), both in the veil box.
- `--mask-incense`: **every row PASS (1/255) on both engines**, including tabernacle 10 and temple 9. The unmasked tabernacle 10 failure is new against B1 and is cleared by the mask, so it is the incense wisps; I did not look at the frame to confirm it is the same wisp as temple 9. Church rule holds. Files: `lamp-off.out`, `lamp-off-mask.out`, `lamp-off/lamp-off.txt`, `lamp-off-masked.txt`.

## 5. Scan rows against targets
Scans: `gold-scan-{cr-desk,wk-desk,cr-phone,wk-phone}.txt`, overlays in `overlay/*-patches.jpg` and `*-evenness.png`. Desk rows are cr-desk (wk-desk differs by rounding only). Phone gold-scan boxes are fixed to the desk camera, so most phone patch rows are not wall readings; only the rows named "phone" below mean anything.

**New B2 rows (evenness gate, all four prefixes; `gate-evenness.txt`)**
- Frame maximum <= 200: PASS. Temple 10: 145.3 desk, 141.2 phone; tabernacle 11: 161.1 desk, 159.3 phone; no pixel over 200 anywhere. (B1 temple 10 max 254.)
- Figure p99 <= wall median + 20: PASS. Temple 10 130.2 against wall 134.2; tabernacle 11 149.3 against 150.5. (B1 p99 228-242.)
- Objects brightest block <= wall max + 12: PASS. +0.1 temple 10 (desk and phone), -0.5 / +0.2 tabernacle 11. (B1 +64.5 / +73.)
- **Figure median within +-5 of the wall: FAIL, in the dark direction.** Temple 10 desk: 110.2 and 109.4 against 134.2 (-24 to -25); phone 122.2 / 118.4 (-12 to -16). Tabernacle 11 desk: 128.7 / 141.8 against 150.5 (-22 / -9); phone 130.9 / 134.3 against 149.8.
- **Under-robe within +-5 of the wall: FAIL.** Temple 10 desk 126.1 / 126.0 against 134.2 (-8); phone 123.8 / 120.8. Tabernacle 11 desk 131.1 against 150.5 (-19).
- **Ceiling-dark (new row, <= 0.5 % below .70 x linen median):** desk tabernacle 10 0.00 % PASS. **Phone FAIL: tabernacle 7 4.55 %, tabernacle 10 5.03 %** (the scan prints this row for these three stops only). The phone `black` row also rose: tabernacle 10 phone 1.67 % under luma 20 (B1 0.2 %; target 0.0 %); tabernacle 7 phone 0.09 % (B1 0.00). Desk: tabernacle 7 0.04 %, tabernacle 10 0.05 %.

**Historical evenness rows**
- Desk temple 10: max block deviation 14.3 > 12.0 **FAIL** (B1 passed on desk temple 10 for this row; cause not investigated); above_wall (back wall at its own height) +0.2 PASS; block std 2.25.
- Phone temple 10: max dev 10.7 / 8.4 PASS; above_wall **+0.7 > 0.5 FAIL** (both phone engines).
- Desk tabernacle 11: max dev 2.6 (B1 14.9) PASS, block std 1.01 (target 1.31 +-0.5) PASS; phone 5.0 PASS.
- Gate verdict: `measure-mhp-evenness.py` **FAIL** (exit 1). `measure-brightness.py` **FAIL on one row**: `cr-phone-temple-06` and `wk-phone-temple-06` contrast std 0.083 < 0.085; min luma std 0.072, median 0.132 over the 268 (`gate-brightness.txt`). B1 passed all 268 on this gate.
- Bug found and fixed in `measure-mhp-evenness.py`: `main(d, ...)` rebound `d` in a loop (`for a,b,c,d in ...`), so the gate crashed with a TypeError on its second frame. Renamed the parameter to `directory`. Without the fix the gate could not have passed or failed.

**Other rows (desk unless stated)**
- F10 temple 7 floor step: **13.7 % FAIL** (target <= 8; B1 22.4 %). Floor 8-32 px band 0.62 (<= 0.7) PASS; temple 7 mean luma not read.
- Temple 6 floor-lit: **hue 32.2 FAIL (34-38), luma 114.8 FAIL (<= 110), sat 63.0 FAIL (>= 64)** (B1 32.9 / 107.6 / 58.6). Wall 39.7, stem 39.7, wall-lit 39.3 PASS.
- Temple 8 floor luma 81.3 PASS (75-97); hue 31.4 FAIL by 0.1 (31.5-37); far floor 79.7 / hue 33.2 PASS. Altar hue 41.6 PASS (<= 42).
- Temple 7 hue: table 36.3, apron 41.4, arm 41.8, wall 39.2 PASS. Temple 9/10 wall 38.8-39.7 PASS.
- Tabernacle pool rows (A2b-relative +-0.5): tab 8 table 36.1 (B1 37.6, A2b 35.6) +0.5 borderline; tab 9 altar 39.8 (A2b 40.5) -0.7 FAIL; tab 10 altar 40.2 (A2b 40.0) PASS; tab 10 wall 35.7 (A2b 38.3) **-2.6 FAIL**; tab 7 wall 37.8 (A2b 39.0) -1.2 FAIL. The review's tabernacle pool re-read (luma 184.6 +-4) was not found as a scan row; tab 7 wall-lit is 177.5, hue 38.7, sat 69.0.
- Lamp base / shaft tab 7: 0.920 PASS at the limit (0.72-0.92).
- P2-2 rg floor under the hem: tab 9 **+18.2 % FAIL** (within 5; B1 +17.6), tab 7 +0.7 PASS.
- F15 seam (mercy seat top): across x 0.3 %, across y 0.4 % PASS (<= 1.5; B1 11.5 %). Dip on the long face 2.2 % (target 10-18 % for wing/panel recess: **FAIL**, not met).
- **Plate / sides ratio tab 11: 0.990 against 0.79-0.86 FAIL** (flat, the plate is now the same level as the sides; B1 0.79 was on the dark side).
- Contact: tab 11 floor at chest / 0.8 cubit 0.784 (22 % dark, 15-25 % PASS); temple 10 floor at chest / open floor 0.894 and **at the sole 0.932 (target ring .76-.88): FAIL, too weak** desk; phone at the sole 0.688 (phone box not registered to the desk).
- Q2 socket rows tab 7: side hue 29.2 (warm, **not** 40-55) sat 43.6; top hue 39.0 sat 14.8 (hue just under 40); cast side hue 46.2 sat 18.8 PASS; joint 36.7 sat 41.9 (warm, not silver). Tab 11: top hue 50.0 but **sat 5.8 (< 10)**; cast side 50.5 / 14.6 PASS; joint 47.5 / 15.7 PASS; rear-row patch (silver) hue 56.1 sat 44.5 on desk (a saturated yellow-green, not a grey silver) and gold-hued on phone (hue 40.5 sat 71.7).
- Tab 11 wall bands (review patch): 2-8 px 1.32 (>= 1.3) PASS, 8-32 0.78 (<= 0.80) PASS, 32-96 0.59 (<= 0.75) PASS, range 5.8 % (<= 6.5) PASS; in-sheet std 2.47 (>= 2.5) **FAIL by 0.03**. Temple 10 wall L: 2-8 0.84 (>= 1.3) **FAIL**, 8-32 0.56, 32-96 0.60 PASS, range 5.5 PASS. Temple 7 wall 2-8 1.00. Tab 8 8-32 1.19, in-sheet 2.15.
- Not measured (no scan row or no time): temple 6 and 9 sun-shape inspection by eye, tab 11 quadrilateral at the top centre (item 7; the caster is unidentified and I did not look for it), historical black-pixel row on phone temple, hem colour shift, base registration (P3).

## 6. Layer strips (`layers/`, wk-desk and wk-phone, 8 panels)
Strips: `strip-wk-{desk,phone}-{tabernacle-07,-09,-11,temple-04,-07,-10}.png`, panels `...-p1.png` to `-p7.png` (p4a/p4b). Mean abs luma deltas between panels (desk): 
- Lamp (4b to 5): tab 7 21.9, tab 9 5.5, tab 11 **0.42** (inner, target <= 0.6 PASS), temple 4 0.22, **temple 7 4.0 (lamp room, target >= 6: FAIL)**, temple 10 **0.48** (inner PASS). Phone: tab 7 23.6, tab 9 6.1, temple 7 3.8.
- Haze (5 to 6): tab 7 0.69, tab 9 0.50 (lamp rooms, target 1-3: **below 1**); temple 7 3.75 (just over 3); inner rooms 0.44 / 0.09 PASS (<= 0.6).
- Grade (6 to 7, target <= 8): all <= 7.1 (tab 9 7.13, phone 7.82) PASS. Gold hue change not measured.
- LS-2, LS-3/4 texture-contribution and in-sheet std thresholds, H2 floor luma, veil-hem shift and P3 registration were not read from these panels.
- Material counts: tabernacle 144 (24 lightmapped / 24 AO / 42 normal / 36 roughness), temple 103 (17 / 17 / 28 / 7); phone temple 16 lightmapped.

## 7. Top-down capture (run-list item 9; `topdown/`)
`scripts/walk-topdown.mjs` (new, debug only): uses capture.ts's own `cam` / `fov` URL fields, camera straight above the cover pair's centre (tabernacle 4.1 m, temple 8.4 m, vertical fov 100). Files `topdown/{wk,cr}-{desk,phone}-topdown-{tabernacle-11,temple-10}.png`, all four engines.
- Tabernacle 11 (kneeling pair): both wings sit over the lid and overlap at the middle; the pair reads clearly. Wing area share not measured numerically.
- Temple 10 (standing pair, 10 cubits): from above the wings are razor-thin vertical sheets seen edge-on; the heads show as round caps. The oracle wing plane runs in the plane of the wall-to-wall axis, so this view does not read the wing coverage.
- The room zone, sun and bloom were left as the stop's own (camera under the roof); the tabernacle top view shows the tent walls from inside.

## 8. Overlays (`overlay/`)
`*-patches.jpg` (gold scan, 48 files), `{cr,wk}-{desk,phone}-{temple-10,tabernacle-11}-evenness.png` (gate regions plus magenta figure silhouettes).
- Desk temple 10 and tabernacle 11: the magenta silhouette follows both figures and the wings on both engines (registration OK at the stop pose).
- Phone temple 10: silhouettes follow the figures. **But the left figure is cut by the left frame edge** (its left wing and arm leave the frame) and the right figure's left wing tip is clipped by the right edge: both complete bodies are NOT in frame. G8 asked for both complete. The three wall boxes (.25,.21,.70,.31), (.33,.47,.72,.60), (.80,.12,.98,.30) sit on bare wall.
- Phone tabernacle 11: silhouettes follow the figures; the wall sliver under the wing was not separately confirmed.
- Desk temple 10 wall boxes at the far left and right are on wall; the historical boxes do overlap the wings and robes, which is the +14.3 deviation above.

## 9. What a reviewer must open (full-size)
- `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB2/wk-desk-temple-10.png` and `cr-desk-temple-10.png` (oracle).
- `.../wk-desk-tabernacle-11.png`, `cr-desk-tabernacle-11.png` (cover pair).
- `.../wk-phone-temple-10.png` (figure cut off), `.../cr-phone-tabernacle-10.png` and `.../cr-phone-tabernacle-07.png` (ceiling linen, ceiling-dark rows).
- `.../overlay/wk-desk-temple-10-evenness.png`, `wk-phone-temple-10-evenness.png`, `wk-desk-tabernacle-11-evenness.png`.
- Look contact sheets, 1:1 crops of the 2880 px frame, B1 on the left and B2 on the right: **`.../look/oracle-cherubim-1to1.png`** (desk temple 10, box 480,340,1480,1490) and **`.../look/cover-pair-1to1.png`** (desk tabernacle 11, box 1000,500,1900,1050); Chrome versions `*-cr.png`.
- Strips: `.../layers/strip-wk-desk-temple-10.png`, `strip-wk-desk-tabernacle-11.png`, `strip-wk-desk-temple-07.png`.
- Top-down: `.../topdown/wk-desk-topdown-tabernacle-11.png`, `.../wk-desk-topdown-temple-10.png`.

## 10. By eye (look sheets)
- Oracle (right half of the sheet): the glossy mirror streaks and the bloomed 254 pixels are gone, the sleeves reach the wrist, hair/headcloth and shoes are present, the blotched chest is gone. But the whole robe is now a flat, darker matte column with vertical banding and a hard horizontal yoke edge at the shoulders; it reads as a slab, the face is small and expressionless, the head is not clearly bowed, and the wings still stand out as two flat sheets from the shoulders. The figure is about 24 levels under the wall, which the median rows flag; it no longer looks lit from inside, but it looks like cardboard. This is not the "church review" standard.
- Cover pair (right half): kneeling robed figures with large overlapping wings above the plate; the plate is the same tone as the sides (0.990), so the lid has no top-to-side modelling.

## 11. Lock and processes
GPU lock taken first (`mkdir`), released after the last capture (`rmdir`). Vite on port 8793 killed; nothing listening on the port. Swap was 3.1 GB of 4 GB at the start and 2.2 GB after the vite start; load 4-5. No bake ran.

## 12. Commits
This report, `scripts/walk-topdown.mjs`, and the `scripts/measure-mhp-evenness.py` fix. Shot folders are not committed (as B1).
