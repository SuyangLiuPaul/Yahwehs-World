# Round 6, phase B4b: capture and verification of the B4b code pass (cherub meshes re-simplified, commit 69eef6e)

Run 2026-12-07 on branch walks/r6-astra, tip 69eef6e. Output: `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB4b/` (outside git). Same method, engines, port 8793, scripts and file names as B4a (`ROUND6-PHASEB4A-RUN-REPORT.md`). No product code changed. New script: `scripts/walk-look-b4b.py` (look sheets). B4a numbers are from the B4a run (recomputed from its folder where needed). Tests were not re-run (no code change); see the B4b code commit.

**Result: B4b does not pass its gates, but the foil look is gone and several B4a regressions are fixed.** Fixed or improved against B4a: temple 10 desk figure dark area (4.9 / 4.6 -> 2.8 / 2.8 %, back under 3 %), temple 10 phone dark area (7.3 / 5.6 -> about 4.8 / 5.0), tabernacle 11 desk dark area (3.13 -> 2.6 %) and lower robe on figure 2 (145.7 -> 155.5, now PASS), tabernacle 11 phone lower robe on figure 2 (118 -> 128), wall block std at phone temple 10 (7.5 -> 7.2). Not fixed: tabernacle 11 frame max (216 -> 217) and wing-edge peak on figure 2 (+64), temple 10 sole contact ring (0.62 -> 0.64), figure median at temple 10, wing recesses and edges.

## 1. Capture
- `zz-audit.mjs <phaseB4b> --walks tabernacle,temple --gate 6`: **100 PNGs**, 100 `ready`, 0 mismatch, 0 page errors, exit 0 (`capture.out`, `capture.log`).
- Spot check, 9 frames (`spot/`, pass < 2/255), B4b against B1 / B3 / B4a:

| Frame | vs B1 | vs B3 | vs B4a |
|---|---|---|---|
| ark 02 | 0.396 | 0.946 | 0.774 |
| ark 06 | 0.451 | 0.561 | 0.294 |
| ark 10 | 0.477 | 0.244 | 0.069 |
| palace 02 | 0.475 | 0.219 | 0.198 |
| palace 06 | 0.227 | 0.475 | 0.475 |
| palace 10 | 0.456 | 0.071 | 0.499 |
| nehemiah 02 | 0.457 | 0.056 | 0.231 |
| nehemiah 06 | 0.527 | 0.770 | 0.551 |
| nehemiah 10 | 0.280 | 0.028 | 0.351 |

**Regression check: all 9 pass; the ark, palace and Nehemiah walks are unchanged** (largest 0.95, the usual render noise on ark 02).
- Merged set `merged/`: 268 symlinks (168 phaseA2, 100 B4b). LS-9: `ls9/`, 24 PNGs (not analysed). Layers: `layers/`, 14 strips. Top-down and side profiles: `topdown/`, 20 PNGs. Overlays: `overlay/`.
- Frame time (`fps-*.json`, phone tier, CPU x4, headless Chrome, `localhost`):

| | B4a | B4b |
|---|---|---|
| tabernacle median / p95 ms | 16.7 / 16.8 | 16.7 / 16.7 |
| tabernacle 1 % low / min fps | 45.8 / 7.5 | 47.0 / 8.6 |
| temple median / p95 ms | 16.7 / 16.7 | 16.7 / 16.7 |
| temple 1 % low / min fps | 46.2 / 10 | 47.7 / 12 |
| triangles, tabernacle 11 stop | 2,050,641 | 1,915,024 (-135k) |
| triangles, temple 10 stop | 2,679,704 | 2,675,640 |

No frame-time regression; at the cap as before. Not done (as before): prop-kind counts, the 375 x 812 / 768 x 1024 and locale captures (the capture scripts only have the 440 x 956 phone and 1440 x 900 desk sets and no locale switch).

## 2. Lamp-off A/B
Plain and `--mask-incense`: **24 of 24 rows PASS, 1/255**. Frame max luma on: tabernacle 11 216-217 (B4a 216; B3 174), temple 10 158 (B4a 157-158).

## 3. Gates on the merged 268
- `measure-brightness.py`: **FAIL on the same 2 rows as B3 and B4a**: `cr-phone-tabernacle-05` 0.076 and `wk-phone-tabernacle-05` 0.078 (< 0.085). Min std 0.069, median 0.128. Not a cherub frame.
- `measure-mhp-evenness.py`: **FAIL** (exit 1). Wall reference 134.2 (temple), 151.8 (tabernacle desk), 150.9 (phone). Figure 1 / 2, WebKit (Chrome within 0.3), B4a -> B4b:

| Row (target) | temple 10 desk | tab 11 desk | temple 10 phone | tab 11 phone |
|---|---|---|---|---|
| frame max <= 200 | 157.7 -> 157.8 PASS | 216.2 -> **217.0 FAIL** (1 px) | 152.0 -> 157.1 PASS | 173.4 -> 174.2 PASS |
| figure p99 <= wall + 20 | 141.0 / 141.2 -> same PASS | 173.3 / 173.2 -> **173.5 / 174.2 FAIL** (limit 171.8) | 140.1 / 136.4 -> 140.1 / 136.3 PASS | 169.3 / 167.3 -> 169.3 / 168.1 PASS |
| figure median within 5 | 125.2 / 124.2 -> **124.4 / 124.1 FAIL** (-9.8 / -10.1) | 155.8 / 154.8 -> 156.1 / 155.8 PASS (+4.3 / +4.0) | 127.2 / 128.4 -> **128.3 / 128.3 FAIL** (-5.9) | 150.1 / 152.1 -> 150.1 / 152.0 PASS |
| lower robe within 5 | 134.7 / 135.0 -> 136.7 / 136.6 PASS | 153.2 / 145.7 -> **155.9 (+4.1) / 155.5 (+3.7) PASS both** | 130.1 / 128.2 -> 132.3 PASS / **128.8 (-5.4) FAIL** | 136.0 / 117.7 -> **138.5 / 128.4 FAIL** |
| figure dark area <= 3 % | 4.90 / 4.60 FAIL -> **2.77 / 2.77 PASS** | 3.13 FAIL / 2.08 -> **2.61 / 1.26 PASS** | 7.89 / 6.25 -> **4.76 / 4.99 FAIL** | 9.41 / 5.17 -> **9.63 / 5.23 FAIL** |
| objects brightest <= wall max + 12 | +2.7 -> +3.6 PASS | +7.5 -> +9.0 PASS | +2.7 -> +3.8 PASS | +2.7 PASS |
| wall block std (<= 6) / max dev (<= 12) | 1.40 / 3.9 PASS | 0.95 / 2.4 PASS | 7.52 / 22.8 -> **7.22 / 22.6 FAIL** | 1.60 / 5.0 PASS |

Figure pixel counts: temple 10 desk 367,601 / 366,713 (B4a 356,956 / 369,465; B3 406,385 / 404,357); tabernacle 11 desk 93,132 / 46,206 (B4a 89,099 / 42,660). The tabernacle 11 desk frame max of 217 comes from one pixel on a wing / body; the +64 wing-edge sample below says the same.

## 4. Scan rows (`gold-scan-*.txt`)
Every row not named is unchanged from B4a (diff of the scan files); the B3 and B4a carried failures (tabernacle 7 socket ratio, tabernacle 10 ceiling-dark desk 0.68 % and phone 4.54 %, temple 6 hue, tabernacle hue against A2b, tabernacle 11 plate / sides 0.88, floor at chest / 0.8 cubit 0.73 and phone 0.97) are all still failing.

| Row | B4a | B4b |
|---|---|---|
| tabernacle 11 wing recess 1 / 2, desk | 12.69 PASS / 3.96 FAIL | 13.21 PASS / **2.86 FAIL** |
| tabernacle 11 wing edge 1 / 2, desk | 22.21 / 64.19 FAIL | **19.35 / 64.97 FAIL** (the +64 peak did not go away) |
| tabernacle 11 wing recess / edge, phone | -0.56 / 0.05; 19.2 / 17.4 FAIL | -1.34 / 0.00; 18.4 / 17.4 FAIL |
| temple 10 wing recess 1 / 2, desk | 3.77 / 0.35 FAIL | 4.46 / 0.64 FAIL |
| temple 10 wing edge, desk | 6.85 / 7.57 PASS | PASS |
| temple 10 wing recess 1 / 2, phone | 0.60 / 6.28 FAIL | 1.83 / 7.09 FAIL |
| temple 10 plate / sides, phone | 1.23 FAIL | 1.18 FAIL (desk 0.86 PASS) |
| temple 10 sole / open floor, desk | 0.62 FAIL | **0.64 FAIL** (target .76-.88; B3 0.87) |
| temple 10 sole / open floor, phone | 1.00 FAIL | 1.00 FAIL |
| tabernacle 11 sockets, desk | not measurable | upper face std 8.9 (> 6), still not measurable; rear 1.20 PASS WebKit |

## 5. Look sheets (`look/`)
- Oracle and cover pair with all five passes: `oracle-cherubim-1to1-{wk,cr}.png`, `cover-pair-1to1-{wk,cr}.png` (B1 | B2 | B3 | B4a | B4b).
- B4a against B4b: `b4a-vs-b4b-{oracle-front,cover-front,cover-top,oracle-top,cover-side-tab,cover-side-temple,oracle-side}-{wk,cr}.png`.
- B3 against B4b: `b3-vs-b4b-oracle-front-{wk,cr}.png`, `b3-vs-b4b-cover-side-tab-{wk,cr}.png`.
- B4b front | top | side: `oracle-front-top-side-b4b.png`, `cover-pair-front-top-side-b4b.png`; `side-profiles-b4b.png`.

## 6. By eye (design-lead and church review remain open)
- **The crumpled-foil look is gone.** The oracle robe is now a coherent garment: smooth sleeves with cuffs, a collar band, visible hands, folds that run down the skirt, a face with a brow and nose, a headcloth. Remaining faults: faint vertical scratch marks and scuffs on the lower robe and sleeves, a rough, granular headcloth and hair surface, and black voids between and around the feet (dark ink patches under the soles at phone temple 10 and at the desk oracle). The face is still plain and the wings are still two flat feather sheets.
- Phone temple 10 (`wk-phone-temple-10.png`): both figures complete in the frame, face, collar, cuffs and hands readable; the feet voids are the most noticeable defect.
- Cover pair (`b3-vs-b4b-cover-side-tab-wk.png`): the B3 plinth stumps are replaced by kneeling figures with bowed heads, folded legs and a visible body under the arching wings; the surface is mottled (light blotches) rather than smooth gold, but readable. Faces and hands are small at this distance.
- The +64 peak and the 217 frame max are unchanged from B4a; a single bright feature on figure 2 at tabernacle 11 (check `wk-desk-tabernacle-11.png` and `overlay/*-tabernacle-11-evenness.png`).

## 7. Lock and processes
GPU lock taken first, released with `rmdir` after the look sheets; vite on port 8793 stopped; no capture process of this run alive.

## 8. Commits
This report and `scripts/walk-look-b4b.py`. Shot folders are not committed.
