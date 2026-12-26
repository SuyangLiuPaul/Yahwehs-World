# Round 6, phase B3: capture and verification of the B3 code pass (review B2, section 8 item 12)

Run 2026-12-07 on branch walks/r6-astra, tip 368751e (B3 code: Codex, finished by Claude). Output: `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB3/` (outside git, as B1 and B2). Same method, engines, port 8793 and layout as B2. No product code changed. New debug script: `scripts/walk-ls9.mjs` (LS-9 frames through the `yaw` / `midpoint` hooks).

**Result: B3 does not pass its gates.** Large gains over B2 on the oracle (figure median -24 to -12, wall deviation 14.3 to 3.9, floor step 13.7 to 1.2 %, sole ratio, phone navy ground, lamp-off now clean with no mask). New or remaining failures: the tabernacle 11 figures are now too bright (p99 +22, lower robe +21), the phone frames fail the figure-dark-area and phone temple 10 block rows, desk ceiling-dark at tabernacle 10 is up, wing recesses and edges, tabernacle 7 socket ratio, tabernacle 10 phone ceiling-dark, lamp delta at temple 7. Details below. "B2" numbers are from the B2 run report.

## 1. Tests
- `npx tsc --noEmit`: clean.
- `npm run test:gallery`: node 321 tests, 318 pass, 2 fail (the known pair: church-wording allow-list, walkers `catalogue.json`), 1 skipped; Python gate test 11 / 11 OK.
- `node scripts/walk-glsl-check.mjs`: 112 / 112 compile.

## 2. Bake state
- **Tabernacle: not baked.** `data-lightmap` = `ready` in WebKit and Chrome after the change (probe at tabernacle 9 and temple 9 on both desk engines, then 100 of 100 `ready` in the full capture). The manifest tests (23 static tabernacle batches, temple ghost batch) pass inside the gallery run, so no geometry change was found. Temple: no bake, `ready`.

## 3. Capture
- `zz-audit.mjs <phaseB3> --walks tabernacle,temple --gate 6`: **100 PNGs** (4 engines x tabernacle 0-11, temple 0-12), 100 `ready`, 0 mismatch, 0 page errors.
- Spot check, 9 frames cr-desk (`spot/`), mean abs diff against B1 / B2 (pass < 2/255): ark 02 1.065 / 0.130, 06 0.252 / 0.294, 10 0.376 / 0.465; nehemiah 02 0.498 / 0.558, 06 0.423 / 0.694, 10 0.290 / 0.439; palace 02 0.388 / 0.454, 06 0.383 / 0.225, 10 0.475 / 0.225. **All pass: the other walks are unchanged** (ark 02 against B1 is the same 1.0 B2 had; against B2 it is 0.13).
- Merged set `merged/`: 268 symlinks.
- LS-9: `ls9/`, wk-desk and wk-phone, tabernacle 7, 11 and temple 7, 10, yaw -30, +30 and midpoint, 24 PNGs, all settled. **Not analysed or opened**; they are for the lead.
- Phone frame time (`fps-tabernacle.json`, `fps-temple.json`, `walk-perf.mjs --tier phone --cpu 4`, headless Chrome): median 16.7 ms and p95 16.8 ms on both (the 60 Hz cap), 1 % low 22.9 fps tabernacle / 43.4 temple, min 10 / 12 fps. **No 1.10 x B1 comparison is possible: there is no B1 frame-time file** (nothing in phaseB1/), so `--baseline` was not run. The median sits at the frame cap, so it would not separate the two in any case.
- Not done: prop-kind counts, locale / viewport referee set.

## 4. Lamp-off A/B (`lamp-off/`, cr-desk and wk-desk, pass is max 1/255)
- **Plain run with the incense phase pinned: every row PASS, 1/255, both engines** (tabernacle 9, 10, 11; temple 8, 9, 10). B2's plain failures at tabernacle 10 and temple 9 are gone.
- `--mask-incense`: 12 of 12 PASS (1/255). Frame max luma lamp-on: tabernacle 11 174, temple 10 169-170.
- Files: `lamp-off.out`, `lamp-off-mask.out`, `lamp-off/lamp-off.txt`, `lamp-off-masked.txt`.

## 5. Gates on the merged 268 (`gate-brightness.txt`, `gate-evenness.txt`)
- `measure-brightness.py`: **FAIL on 2 rows**: `cr-phone-tabernacle-05` contrast std 0.076 and `wk-phone-tabernacle-05` 0.078, both under 0.085. Min luma std 0.066, median 0.128 (B2 failed phone temple 6 at 0.083; B1 passed all). Tabernacle 5 was not part of B3's changes I know of; not investigated.
- `measure-mhp-evenness.py`: **FAIL** (exit 1). Rows below (temple 10 / tabernacle 11, desk then phone; wall reference 134.2 / 151.8; B2 in brackets).

| Row (target) | temple 10 desk | tab 11 desk | temple 10 phone | tab 11 phone |
|---|---|---|---|---|
| frame max <= 200 | 170.4 PASS | 174.2 PASS | 156.8 PASS | 174.2 PASS |
| figure p99 <= wall + 20 | 140.1 PASS | **174.2 FAIL (+22.4)** | 138.0 / 136.4 PASS | **173.5 FAIL (+21.9)** |
| figure median within 5 of wall | **122.2 / 121.4 FAIL (-12, -13; B2 -24)** | **158.6 / 157.1 FAIL (+6.8 / +5.3; B2 -22 / -9)** | **121.9 / 126.9 FAIL (-12 / -7)** | 151.8 / 152.8 PASS |
| lower robe within 5 | 130.0 / 130.4 PASS (B2 -8) | **172.8 / 171.3 FAIL (+21 / +19)** | **124.9 / 125.7 FAIL (-9)** | **157.9 / 142.9 FAIL (+6 / -9)** |
| figure dark area <= 3 % | 2.20 / 2.29 PASS | 2.27 / 0.83 PASS | **5.40 / 5.88 FAIL** | **9.26 / 4.61 FAIL** |
| objects brightest <= wall max + 12 | +2.1 PASS | **+15.3 FAIL** (170.3 vs 155.0) | +0.6 PASS | +3.4 PASS |
| wall block std (<= 6) / max dev (<= 12) | 1.39 / 3.9 PASS (B2 14.3) | 0.95 / 2.4 PASS | **8.03 / 27.2 FAIL** | 1.60 / 5.0 PASS |
| above ark, same-height wall (+0.5) | +0.12 PASS | n/a | -0.79 PASS | n/a |

Notes. WebKit and Chrome agree to within 0.1 on every row. The phone temple 10 wall rows fail on a frame whose wall mean is 129.1 (std 8.0) with 9 large blocks dropped; the phone pose moved (camera 4.5 cubits, fov 96) and I did not check whether a figure, shadow or sky/ceiling edge sits in a wall box; the overlay `overlay/*-phone-temple-10-evenness.png` is the place to look. The tabernacle 11 figures at 174 equal the frame maximum, so they are the brightest thing in the frame.

## 6. Scan rows (`gold-scan-{cr-desk,wk-desk,cr-phone,wk-phone}.txt`; desk rows cr-desk, WebKit within rounding)
**Passing**
- Temple 7 floor step 1.2 % (<= 8; B2 13.7, B1 22.4); floor 8-32 px band 0.66 (<= 0.7).
- Temple 8 floor luma 81.4, hue 31.7 (31.5-37, B2 31.4 fail); far floor 77.8 / 33.4.
- Temple 6 floor-lit luma 108.5 (<= 110), saturation 66.7 (>= 64); base / stem 0.862.
- Temple 10 plate / sides (`ark top / sides`) 0.86 (.79-.86); sole / open floor 0.87 (.76-.88; B2 0.932).
- Tabernacle 11 wall hue 40.5 (B2 39.5), seam 0.2 / 0.2 % (<= 1.5); bands 2-8 1.31, 8-32 0.77, 32-96 0.47, range 5.9 %.
- Tabernacle 11 sockets: upper/lower 1.21 and 1.20 PASS, hue 41-45, saturation 13-15 (Q2 40-55, 10-22).
- Navy ground (55-75): phone tabernacle 7 62.7, phone tabernacle 10 61.8, desk tabernacle 10 64.6. `black` row 0.00 % on phone tabernacle 7 and 10 (target <= 0.1; B2 phone 10 was 1.67 %); desk 0.03 / 0.02 %.
- Phone ceiling-dark at tabernacle 7: 0.00 % (B2 4.55 %).
- Tabernacle 9 hem `rg` +6.7 % (B2 +18.2 %; the B3 target is within 10), tabernacle 7 +0.2 %. Lamp base / shaft 0.919 (<= 0.92).
- Temple wall / furniture hue 38.8-41.9 (apron 41.6, altar 41.9, <= 42).
- Strips (desk): lamp 4b to 5 delta: tabernacle 11 0.26 and temple 10 0.49 (inner rooms, <= 0.6 PASS); temple 6 10.2, tabernacle 7 21.7, tabernacle 9 5.6; haze 5 to 6: temple 7 1.05 (1-3 PASS; phone 1.98), tabernacle 7 phone 1.73; grade 6 to 7 <= 7.2 (<= 8).

**Failing or unmet**
- **Tabernacle 10 ceiling-dark, phone: 4.52 % / 4.53 % (limit 0.5 %; B2 5.03).** Desk tabernacle 10 ceiling-dark **0.68 % FAIL** (B2 0.00 %).
- **Wing recess (10-18 %):** tabernacle 11 desk 10.81 PASS and 3.49 FAIL; temple 10 4.35 and 0.58 FAIL; phone tabernacle 11 -1.33 and 0.42 FAIL. **Wing edge (<= wall + 12):** tabernacle 11 peak 19.35 FAIL (phone 19.2 / 17.4); temple 10 7.8 PASS.
- **Tabernacle 11 plate / sides 0.88 FAIL** (.79-.86; B2 0.990), phone 0.88.
- **Floor at chest / at 0.8 cubit 0.73 FAIL** at tabernacle 11 and temple 10 (B2 0.784 passed; phone tabernacle 11 0.83 PASS).
- **Tabernacle 7 socket upper / lower 1.18 FAIL** (single sample; phone 0.95 FAIL). Tabernacle 7 ledge / faces hue 40.7-40.9, saturation 17-19 (colour inside the Q2 bands).
- **Temple 6 floor-lit hue 33.1 FAIL** (34-38; B2 32.2).
- **Tabernacle hue against A2b (+-0.5):** tab 10 wall 36.7 (A2b 38.3, -1.6 FAIL), tab 9 altar 39.7 (A2b 40.5, -0.8 FAIL), tab 8 table 36.2 (+0.6, borderline), tab 7 wall 39.3 (+0.3 PASS), tab 10 altar 40.3 PASS.
- **Tabernacle 7 floor from the lamp's foot:** 112, 108, 105, 101, then 166 at sample 4 (foot / peak 0.67; B2 0.90). The floor round the lamp's foot is now a dark disc; not in a target row, but new.
- **Tabernacle 11 in-sheet std 2.42 (>= 2.5) FAIL by 0.08.** Temple 10 wall L 2-8 px band 1.05 (>= 1.3) FAIL.
- **Temple 7 lamp delta 4.35 desk (>= 6) FAIL** (phone 8.22 PASS). Tabernacle 7 / 9 haze delta 0.58 / 0.48 (lamp rooms, 1-3) FAIL on desk.
- Not read: temple 6 / 9 sun shapes by eye; the top-centre quadrilateral at tabernacle 11 (`ceiling-dark` desk is the row in its place); LS-2 / LS-3/4 / H2 / P3 strip thresholds.

## 7. Layer strips, top-down, side profiles
- `layers/`: strips `strip-wk-{desk,phone}-{tabernacle-07,-09,-11,temple-04,-06,-07,-10}.png` (14) and panels `...-p1` to `-p7`.
- `topdown/` (room zone forced, 4 engines): `{wk,cr}-{desk,phone}-topdown-{tabernacle-11,temple-10}.png`; side profiles `*-cover-side-{tabernacle-11,temple-10}.png` and `*-oracle-side-temple-10.png`. 20 PNGs.
- The side-profile pass uses `userData.cherub` to find the pair; it found both kneeling figures and one standing figure on every engine.

## 8. Look contact sheets (B1 | B2 | B3, 1:1 crops of the 2880 px frame)
- **`/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB3/look/oracle-cherubim-1to1-wk.png`** (desk temple 10, box 480,340,1480,1490; `-cr.png` Chromium).
- **`/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB3/look/cover-pair-1to1-wk.png`** (desk tabernacle 11, box 1000,500,1900,1050; `-cr.png`).
- **`/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB3/look/side-profiles-b3.png`**: B3 only (cover-side tabernacle 11, cover-side temple 10, oracle-side temple 10, half size). B1 and B2 had no side-profile capture, so there is nothing to put beside them; the three panels are B3.

## 9. What a reviewer must open (full-size)
- `.../phaseB3/wk-desk-temple-10.png`, `cr-desk-temple-10.png`; `wk-desk-tabernacle-11.png`, `cr-desk-tabernacle-11.png`.
- `.../phaseB3/wk-phone-temple-10.png` (framing and the failing wall boxes), `cr-phone-tabernacle-10.png` and `cr-phone-tabernacle-07.png` (ceiling).
- `.../overlay/wk-desk-temple-10-evenness.png`, `wk-phone-temple-10-evenness.png`, `wk-desk-tabernacle-11-evenness.png`, `cr-phone-tabernacle-11-evenness.png`.
- `.../topdown/wk-desk-oracle-side-temple-10.png`, `wk-desk-cover-side-tabernacle-11.png`, `wk-desk-topdown-tabernacle-11.png`.
- `.../layers/strip-wk-desk-temple-10.png`, `strip-wk-desk-tabernacle-11.png`, `strip-wk-phone-tabernacle-07.png`.
- LS-9: `.../ls9/wk-desk-temple-10-yaw-30.png` and its siblings.

## 10. By eye (look sheets; the church look is the lead's)
- Oracle (right panel): the B2 dark slab is gone. The robe is now an A-line, closer to the wall's level (median -12 instead of -24), with soft folds, a banded headcloth and small pointed feet; the shoulder yoke and the striped sleeves are gone. It now reads pale and sheet-like: the robe and the wing roots are nearly the wall's colour, the sleeves are stiff flat flaps with no hands showing at the wrist, and the face is a dark, featureless wedge under the headcloth. It looks like a draped ghost, not worked gold. Wings are two flat cambered sheets from the shoulders.
- Oracle side (`oracle-side-temple-10`): a tall pale slab, the hand low at the hip, the wing seen edge-on above; the camera is close to the figure, so the hair fall and nape (row 5) can not be judged at this size.
- Cover pair (right panel and `cover-side`): large arched wings meeting at the middle (a small gap), the pair clear against the curtain in the side view. The bodies are lumpy plinth-like stumps at each end of the lid, more like lamp bases than kneeling figures; faces and hands are not visible at this scale. The lid is flatter in tone than B2.

## 11. Lock and processes
GPU lock taken first (`mkdir`), released after the last capture and the frame-time runs (`rmdir`); vite on port 8793 killed, nothing listening, no capture process alive. Swap 3.0 GB of 4 GB at start, load 4-5. No bake ran.

## 12. Commits
This report and `scripts/walk-ls9.mjs`. Shot folders are not committed (as B1 and B2).
