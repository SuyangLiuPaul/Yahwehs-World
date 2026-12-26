# Round 6, phase B4a: capture and verification of the B4a code pass (modelled cherubim, commit 50fb1a8)

Run 2026-12-07 on branch walks/r6-astra, tip 50fb1a8. Output: `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB4a/` (outside git, as B1 to B3). Same method, engines, port 8793 and layout as the B3 run (`ROUND6-PHASEB3-RUN-REPORT.md`), same file names. No product code changed. New script: `scripts/walk-look-b4a.py` (look sheets). "B3" numbers are from the B3 run report or recomputed from the B3 folder.

**Result: B4a does not pass its gates.** The modelled bodies are in, load without errors and fix several B3 rows (tabernacle 11 objects-brightest, median and lower robe on desk; temple 10 figure median closer). They introduce new failures: tabernacle 11 frame max 216 (was 174), a very bright wing-edge peak (+64) at tabernacle 11 desk, temple 10 sole contact ring now too dark (0.62), temple 10 figure dark area on desk up to 4.6-4.9 % (was 2.2). Details below.

## 1. Tests
Not re-run here (no code change; the B4a code report has them: tsc clean, 16 cherubim tests pass, gallery Node suite 323 pass / 2 known failures, glsl check 112/112). Not re-run in this pass: nothing failed to run, but nothing was re-verified either.

## 2. Bake state
No bake ran. `data-lightmap` = `ready` for 100 of 100 captures.

## 3. Capture
- `zz-audit.mjs <phaseB4a> --walks tabernacle,temple --gate 6`: **100 PNGs** (4 engines x tabernacle 0-11, temple 0-12), 100 `ready`, 0 mismatch, 0 page errors, exit 0 (`capture.out`, `capture.log`).
- Spot check (`spot/`, `zz-audit.mjs <phaseB4a>/spot --walks ark,palace,nehemiah --engines cr-desk --stops 2,6,10`; pass < 2/255 mean abs diff), B4a against B1 / B2 / B3:

| Frame | vs B1 | vs B2 | vs B3 |
|---|---|---|---|
| ark 02 | 1.019 | 0.288 | 0.277 |
| ark 06 | 0.227 | 0.343 | 0.363 |
| ark 10 | 0.484 | 0.504 | 0.274 |
| palace 02 | 0.401 | 0.462 | 0.028 |
| palace 06 | 0.383 | 0.225 | 0.000 |
| palace 10 | 0.226 | 0.475 | 0.499 |
| nehemiah 02 | 0.500 | 0.492 | 0.275 |
| nehemiah 06 | 0.384 | 0.519 | 0.446 |
| nehemiah 10 | 0.112 | 0.168 | 0.353 |

**Regression check: all 9 pass; the ark, palace and Nehemiah walks are unchanged** (ark 02 against B1 is the same ~1.0 B2 and B3 showed). Differences of 0.2-0.5 are render noise between runs (the same level as B3 against B1/B2).
- Merged set `merged/`: 268 symlinks (168 from phaseA2 as in B3, 100 from B4a).
- LS-9: `ls9/`, 24 PNGs (wk-desk and wk-phone, tabernacle 7, 11, temple 7, 10, yaw -30, +30, midpoint), all settled. Not analysed.
- Frame time (`fps-tabernacle.json`, `fps-temple.json`, `walk-perf.mjs --tier phone --cpu 4`, headless Chrome; run against `http://localhost:8793`, `127.0.0.1` did not connect):

| | B3 | B4a |
|---|---|---|
| tabernacle median / p95 ms | 16.7 / 16.8 | 16.7 / 16.8 |
| tabernacle 1 % low fps / min fps | 22.9 / 10 | 45.8 / 7.5 |
| temple median / p95 ms | 16.7 / 16.8 | 16.7 / 16.7 |
| temple 1 % low fps / min fps | 43.4 / 12 | 46.2 / 10 |
| triangles at tabernacle 11 stop (list index 12) | 1,983,055 | 2,050,641 (+68k, +3.4 %) |
| triangles at temple 10 stop (index 11) | 2,554,974 | 2,679,704 |

The temple 10 stop is +125k, +4.9 %. The median sits on the 60 Hz cap in both, so it cannot separate them. The 1 % low is not worse; min fps dips to 7.5 (tabernacle) and 10 (temple), single spikes, the same kind as B3 (10 / 12). The only fair statement: no visible slowdown from the added triangles on this headless run. No B1 frame-time file exists, so no 1.10 x B1 comparison.
- Not done (as in B3): prop-kind counts, the locale / viewport referee set. **The code report's 768 x 1024 and 1440 x 900 captures in both locales were not taken**: the capture protocol has only the phone (440 x 956 at DSF 3) and desk (1440 x 900 at DSF 2) sets and no locale switch; the 375 x 812 and 768 x 1024 sizes need a new script.

## 4. Lamp-off A/B (`lamp-off/`, `lamp-off.out`, `lamp-off-mask.out`; pass is max 1/255)
Plain and `--mask-incense`: **every row PASS, 1/255, both engines** (tabernacle 9, 10, 11; temple 8, 9, 10), 12 of 12 each. Frame max luma lamp-on: tabernacle 11 **216** (B3 174), temple 10 157-158 (B3 169-170).

## 5. Gates on the merged 268 (`gate-brightness.txt`, `gate-evenness.txt`; overlays in `overlay/`)
- `measure-brightness.py`: **FAIL on the same 2 rows as B3**: `cr-phone-tabernacle-05` std 0.076 and `wk-phone-tabernacle-05` 0.078 (< 0.085; B3 0.076 / 0.078, identical). Min luma std 0.069 (B3 0.066), median 0.128. Tabernacle 5 has no cherubim; the failure predates B4a.
- `measure-mhp-evenness.py`: **FAIL** (exit 1). Rows below, B3 then B4a (desk shown as WebKit/Chrome pair where they differ; wall reference 134.2 temple, 151.8 tabernacle; the two figures are listed as fig 1 / fig 2).

| Row (target) | temple 10 desk | tab 11 desk | temple 10 phone | tab 11 phone |
|---|---|---|---|---|
| frame max <= 200 | 170.4 -> 157.7 PASS | 174.2 -> **216.2 FAIL (1 px over 200)** | 156.8 -> 151.1 PASS | 174.2 -> 173.2 PASS |
| figure p99 <= wall + 20 | 140.1 -> 141.0 PASS | 174.2 (+22.4 FAIL) -> **173.3 (+21.5) FAIL** | 138.0 -> 140.1 PASS | 173.5 (+21.9 FAIL) -> 169.3 PASS |
| figure median within 5 of wall | 122.2 / 121.4 (-12/-13) -> **125.2 / 124.2 (-9 / -10) FAIL** | 158.6 / 157.1 (+6.8 / +5.3 FAIL) -> **155.8 / 154.8 (+4.0 / +3.0) PASS** | 121.9 / 126.9 -> **127.2 / 128.4 (-7 / -6) FAIL** | 151.8 / 152.8 -> 150.6 / 152.7 PASS |
| lower robe within 5 | 130.0 / 130.4 PASS -> 134.7 / 135.0 PASS | 172.8 / 171.3 (+21 / +19 FAIL) -> 153.2 (+1.4) PASS / **145.7 (-6.1) FAIL** | 124.9 / 125.7 -> 130.4 PASS / **128.5 (-5.7) FAIL** | 157.9 / 142.9 -> **136.3 / 117.8 FAIL** |
| figure dark area <= 3 % | 2.20 / 2.29 PASS -> **4.89 / 4.60 FAIL** | 2.27 / 0.83 -> **3.13 FAIL** / 2.07 PASS | 5.40 / 5.88 -> **7.29 / 5.58 FAIL** | 9.26 / 4.61 -> **8.97 / 4.95 FAIL** |
| objects brightest <= wall max + 12 | +2.1 -> +2.7 PASS | +15.3 FAIL -> **+7.5 PASS** | +0.6 -> +2.7 PASS | +3.4 -> +2.7 PASS |
| wall block std (<= 6) / max dev (<= 12) | 1.39 / 3.9 -> 1.40 / 3.9 PASS | 0.95 / 2.4 PASS (same) | 8.03 / 27.2 -> **7.52 / 22.8 FAIL** | 1.60 / 5.0 PASS (same) |
| above ark, same-height wall (+0.5) | +0.12 PASS (same) | n/a | -0.79 -> -0.77 PASS | n/a |

Notes. WebKit and Chrome agree to within 0.2 on every row. Figure pixel counts are smaller than B3 on desk (temple 10: 357k / 369k visible pixels against 406k / 404k; tabernacle 11: 89k / 43k against 97k / 48k): the modelled bodies are slimmer than the coded robes. The phone temple 10 wall rows still fail as in B3 (the phone pose is unchanged; the wall box contains the figure edge or the room edge, not B4a related). The tabernacle 11 desk frame max 216 comes from a few very bright pixels on the figure (see the wing-edge row, section 6); the frame had 1 px over 200.

## 6. Scan rows (`gold-scan-{cr-desk,wk-desk,cr-phone,wk-phone}.txt`; desk rows cr-desk, WebKit within rounding)
Every row not named here is unchanged from B3 (a diff of B3 and B4a scan files shows only the rows below changed, apart from sub-point noise). That includes B3's remaining failures (tabernacle 7 socket upper / lower 1.18 and phone 0.95, tabernacle 10 desk ceiling-dark 0.68 % and phone 4.52 %, temple 6 floor-lit hue, tabernacle hue against A2b, the lamp-delta rows, in-sheet std); the B3 passes stay passes.

| Row | B3 | B4a |
|---|---|---|
| tabernacle 11 wing recess (10-18 %), figure 1 / 2, desk | 10.81 PASS / 3.49 FAIL | 12.69 PASS / **3.96 FAIL** |
| tabernacle 11 wing edge (<= wall + 12), desk | 19.35 / 19.35 FAIL | **22.21 FAIL / 64.19 FAIL** (a very bright peak on figure 2) |
| tabernacle 11 wing recess, edge, phone | -1.33 / 0.42; 19.2 / 17.4 FAIL | -0.56 / 0.05 FAIL; 19.2 / 17.4 FAIL |
| temple 10 wing recess, desk | 4.35 / 0.58 FAIL | 3.77 / 0.35 FAIL |
| temple 10 wing edge, desk | 7.8 PASS | 6.85 / 7.57 PASS |
| temple 10 wing recess, phone | 3.52 / 2.44 FAIL | 0.60 / 6.28 FAIL |
| temple 10 wing edge, phone | 6.8 / 5.6 PASS | 6.1 / 5.2 PASS |
| tabernacle 11 plate / sides (.79-.86) | 0.88 FAIL | 0.88 FAIL (same) |
| temple 10 plate / sides (`ark top / sides`), desk | 0.86 PASS | 0.86 PASS (desk); phone 1.17 -> **1.23 FAIL** |
| temple 10 sole / open floor (.76-.88) | 0.87 PASS | **0.62 FAIL** desk (phone 0.99 -> 1.00 FAIL as before) |
| floor at chest / 0.8 cubit, tabernacle 11 and temple 10 desk | 0.73 FAIL | 0.73 FAIL (same); temple 10 phone 0.97 FAIL (new row reading) |
| tabernacle 11 sockets upper / lower, desk | 1.21 / 1.20 PASS | **not measurable** ("no registered pixels" long socket; a figure now covers the sample); rear 1.21 WebKit PASS |
| phone sockets, tabernacle 11 | 1.23 PASS | 1.21 / 1.24 PASS |

## 7. Layer strips, top-down, side profiles
- `layers/`: 14 strips (`strip-{wk-desk,wk-phone}-{tabernacle-07,-09,-11,temple-04,-06,-07,-10}.png`) and panels `-p1` to `-p7`.
- `topdown/`: 20 PNGs (`{wk,cr}-{desk,phone}-{topdown-tabernacle-11,topdown-temple-10,cover-side-tabernacle-11,cover-side-temple-10,oracle-side-temple-10}`). Pair found: n = 2 on all four engines; lid height 1.54, same positions as B3.

## 8. Look sheets
- Fresh 1:1 oracle and cover pair, B1 | B2 | B3 | B4a: `look/oracle-cherubim-1to1-wk.png` (-cr.png), `look/cover-pair-1to1-wk.png` (-cr.png).
- Front | top | side of B4a: `look/oracle-front-top-side-b4a.png`, `look/cover-pair-front-top-side-b4a.png`.
- `look/side-profiles-b4a.png` (cover-side tabernacle 11, cover-side temple 10, oracle-side temple 10, wk-desk, half size).
- B3 against B4a: `look/b3-vs-b4a-{oracle-front,cover-front,cover-top,oracle-top,cover-side-tab,cover-side-temple,oracle-side}-{wk,cr}.png`.
All under `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB4a/`.

## 9. By eye (design-lead and church review remain open)
- Oracle front (wk-desk temple 10): a clothed standing figure with a face, hair fall, hands at the sides and feet, in place of the B3 draped column. The surface is wrong: the sculpt reads as crumpled foil, with dense small facets, noisy highlights and no coherent fold structure, especially on the robe and sleeves; the face is bowed but the mouth and eyes are crude. Wings are still two feather sheets; a hard junction where the sleeves meet the wings is visible. The side view shows an upright slab with the same foil texture; the hand is at the hip.
- Cover pair (front, top, side): kneeling bodies are now irregular knotted forms, the same crumpled surface, with the wings arching to a small gap; at the phone-scale topdown the wing rows and the bodies are visible, the plate is clear. Faces and hands are not readable at this scale.
- Phone temple 10 (`wk-phone-temple-10.png`): both figures show faces, arms and feet; the figures are in the frame and not cut off. The foil-like facets are the dominant visual noise (the figure dark-area and wall-box rows both reflect that).
- The tabernacle 11 +64 wing-edge peak and the 216 frame max point to a specular or over-lit facet on the second cover figure; look at `wk-desk-tabernacle-11.png` and `overlay/*-tabernacle-11-evenness.png`.

## 10. "For the capture" items from the B4a code report
- Temple 10 and tabernacle 11 at 375 x 812, 768 x 1024, 1440 x 900, both locales: **only 440 x 956 (phone) and 1440 x 900 (desk) taken**, no locale switch; not done. Temple cover pair at tabernacle 11 covered at both sizes. Phone HUD, both heads, hands: `wk-phone-temple-10.png`, `cr-phone-tabernacle-11.png` (heads and hands in the frame; temple 10 phone figures complete). Knee profiles: `topdown/*-cover-side-*.png`.
- B3 against B4a, front / side / top: `look/b3-vs-b4a-*.png` (section 8). Shoulder joins, feather tracts, pooled robe at plate ends, cut-hem transitions and the 0.03-cubit tip gap are visible on `cover-pair-front-top-side-b4a.png` and `topdown/*-cover-side-tabernacle-11.png`; no tip gap number was measured.
- Brightness, evenness and feather rows rerun: section 5 and 6 (standing trunk and lower robe: temple 10 median -9 / lower robe +0.5; tabernacle 11 lower robe +1.4 / -6.1; phone dark area 5.6-9.0 %, temple 10 phone 7.29 / 5.58; wing recesses and edges as in section 6).
- Phone frame time with the extra triangles: section 3 (+68k and +125k triangles at the two stops; median 16.7 ms at the cap, 1 % low 45.8 / 46.2 fps, no regression seen).
- Face, hair rows, bow, clothing, exposed hands and feet: for the design lead and church; the sheets in section 8.

## 11. Lock and processes
GPU lock taken first (`mkdir`), vite on port 8793 stopped (nothing listening), no capture process of this run alive, lock released with `rmdir` after the look sheets were built. Other sessions' waiter shells were left alone.

## 12. Commits
This report and `scripts/walk-look-b4a.py`. Shot folders are not committed.
