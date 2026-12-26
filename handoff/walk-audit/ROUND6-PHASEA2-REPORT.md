# World 1.0.0 walks, round 6, phase A2 exit

Branch `walks/r6`. A2 commits: 11ba933 (N1), 5f56d4a (N2), 8619973 (R1), ab86e4c (tsc), 33081ca (R2), 0b8aa18 (R3), 483aee9 (gate flag), and in this exit 564e054 (R1: tabernacle interior saturation 1.09 to 1.13) plus this report and the contact-sheet options of `scripts/walk-contact.py`. Nothing pushed, no bake.

Shots: `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseA2/` (268 PNGs; `capture.log`, `run.out`, `gate-evenness.txt`, `gate-brightness.txt`, `gold-scan.txt`, `n2-patches.txt`, `lamp-off-veil.txt`, `lamp-off/`, `test-gallery.txt`, `test-games.txt`). Earlier partial run (157 files, pre-restart): `phaseA2-partial-prerestart/`. Sheets: `phaseA2/sheets/` (below).

## Capture

- 4 engines (wk-phone, cr-phone, wk-desk, cr-desk), all five walks, `--gate 0`, one suite at a time, Chrome `channel: 'chrome'` headless, WebKit headless, port 8793, started when the 1-minute load average was under 8.
- **First full run was discarded** (kept in `phaseA2-wrong-surface-footer/`): I had started vite without `VITE_SURFACE=gallery`, so the page's "Place data ..." credit footer was in every frame (a dark bar, mean luma about -0.015 and false brightness failures at ark and palace stops). Phase A and base were captured with `VITE_SURFACE=gallery`. The second run is that surface and matches phase A to the pixel on untouched stops (palace and nehemiah, mean abs diff under 2/255 for every stop).
- Result: 268 PNGs, 268 lines `ready`, 0 `mismatch`, 0 not-settled. Two glitches, both re-shot alone and logged in `capture.log`: (1) wk-phone tabernacle 0 logged page errors (blob and manifest fetches, first page of the first WebKit session); the re-run is clean and the kept PNG is the same picture (mean abs diff 0.09/255), so strictly the log has 1 line with page errors, not 0. (2) wk-phone nehemiah 3 rendered wrongly once (mean 0.527, std 0.079; base, phase A and cr-phone 0.445 / 0.132); re-shot, identical to phase A; the glitch PNG is in `phaseA2-replaced/`.
- After commit 564e054 (a one-line grade change, tabernacle only) the 48 tabernacle shots were re-captured (48/48 ready, 0 page errors) and replace the earlier ones (those are in `phaseA2-replaced/tabernacle-sat109/`). The other 220 are from HEAD 483aee9's shaders; no code that affects them changed since. `capture.log` says which.

## Gates (original thresholds, nothing loosened)

| Gate | Phase A | A2 (all 268) |
|---|---|---|
| `measure-mhp-evenness.py`, 8 files | all pass | **all pass**: tab 11 desk std 0.96 / dev 7.4 (limits 6 / 12), phone 1.30 / 4.3; temple 10 desk 1.01 / 2.7, phone 0.88 / 1.7; WebKit within 0.1 |
| above-ark margin | +0.3 / +2.4 desk | tab 11 +0.2 desk, -0.5 phone; temple 10 -9.0 desk, +0.8 phone (limit 6) |
| objects line (nothing on ark or figures above wall max + 12) | failed on phase A (+24.9) | +8.7 / +1.3 desk, +0.4 / +1.0 phone (all four, both engines); pass |
| `measure-brightness.py` | 2 lines (phone tab 8, 0.056) | **0 lines**, "all stops pass"; luma std min 0.086, median 0.132 |
| `npx tsc --noEmit` | clean | clean (exit 0, re-run after the last commit) |
| `npm run test:gallery` | 254 pass | 263 tests, 262 pass, 0 fail, 1 skip (the dist-shell check, absent build) |
| `npm run test:games` (WORDS_ROOT=/Volumes/androidbuild/cl-world-rc-words) | 124 pass, 2 fail | 127 tests, 124 pass, 2 fail: the two freeze gates in `builders-unchanged.test.ts` (allowed); nothing else |

## Checks, as numbers (cr-desk unless noted; phase A to A2)

### R1 gold (`walk-gold-scan.py`, fixed patches)

| Check | Target | Phase A | A2 | Result |
|---|---|---|---|---|
| Wall mid-tone saturation | >= 68 % | tab 7 60, tab 8 62, tab 9 66, temple 6 53, temple 7 43, temple 9 62 | tab 7 56 (#cd9d5a), tab 8 70 (#b88438), tab 9 79 (#b17824), temple 6 60 (#b88b49), temple 7 71 (#b08033), temple 9 89 (#926010) | **partly**: pass at tab 8, 9, temple 7, 9; fail at tab 7 (56, the lamp's pool), temple 6 (60). Temple 9 at 89 % is above the spec's 77 top (not raised on purpose) |
| Furniture saturation | >= 64 % | tab 8 table 52, tab 9 altar 58, temple 7 table 37, tab 7 lamp base 59 | 69, 65, 64, 59 | pass at table, altar, temple table; lamp base 59 fails (it is far from range: #aa8246 against #C8962E to #D9AE4A) |
| Mid-tone hex in spec ranges (wall #B8892E-#C99A3A, furniture #C8962E-#D9AE4A) | in range | #a6773e ... | tab 8 wall #b88438, temple 6 #b88b49 near the low edge; tab 9 #b17824, temple 7 #b08033 slightly dark and red; tab 8 table #ae7e36, altar #c29143 (below #C8962E) | not met except edges: walls 6 to 18 luma darker than the range |
| Brightest 1 % saturation (no white edge) | >= 40 % | 18 to 63 (tab 7 wall 18) | 46 to 75 at 10 of 11 patches; tab 7 wall 20 | **pass** except tab 7 wall (the lamp's own glare); pale-pixel share (sat < 30 %, luma > 170) 0.0 % everywhere except tab 7 wall 0.6 % (phase A: temple 7 table 51.2 %) |
| Gold wall patch luma std | >= 6 | tab 7 19.5 (incl. lamp), tab 8 5.8, tab 9 5.0, temple 6 5.0, temple 7 4.8, temple 9 6.8 | tab 7 13.9, tab 8 3.8, tab 9 4.6, temple 6 5.8, temple 7 4.0, temple 9 10.8 | **not met** at tab 8, 9, temple 6, 7 (met at tab 7 only through the lamp pool, and temple 9). Albedo is capped at +-4 % as the spec asks, so relief and roughness alone give 4 to 6; the elevation-only environment shows only the elevation part of the hammering. I did not push the hammer tilt further (0.22 made the cherub robes blocky). |

### R2 lamps

| Check | Target | A2 | Result |
|---|---|---|---|
| Contrast std desk tab 8 / temple 7, phone tab 7 / temple 7 | >= 0.10 | 0.102 / 0.154, 0.103 / 0.147 (phase A 0.088 / 0.093, 0.120 / 0.093; the phone tab 7 of phase A was door cloth) | **pass**, WebKit 0.102 / 0.154, 0.102 / 0.147 |
| Wall fall-off from the lamp (tab 7, y .20-.24, luma) | peak at the wall nearest the flames, monotone, 25-40 % under at 3 cubits | peak 188 at x .62-.68, 163 at .8, 152 at .9 (19 % under), 135 at .4 (28 % under), 65-73 at the left curtain; one smooth peak, no ripple | **pass** (the peak projects right of the lamp because the camera is oblique; the review's 25-40 % holds on the left, 19 % on the right) |
| Lit wall saturation within 5 points of the unlit wall | <= 5 pts | 45-50 % at the peak against 68 % at the unlit wall | **fail**: a brighter pool is paler in AgX; recorded in R2's commit |
| Lit / shade side of table, altar, lampstand base | 1.4 to 1.8 | tab 8 table leg across its width: 153 to 163 on the front leg (1.07), 145 to 162 on the right-hand leg; edges to centre 105 to 160 (1.5, a rim, not a side) | **fail** (not met): the legs read lit on both sides; the wrap term is too soft at the table's distance from the lamp. Visible in the sheet. |
| Contact shadow, floor 15-30 % darker at the foot, gone by 0.5 cubit | 15-30 % | lampstand foot (tab 7) 16 % (R2 commit); test: contact darkening 15-30 % at the foot of every piece in both sanctuaries and exactly 1.0 beyond 0.5 cubit (passes); the table's feet in tab 8 read 132.4 against 133-135 beside them in the frame (about 2 %) | **partly**: lampstand and temple pieces pass in the test, the tab 8 table foot is barely visible at the camera used |
| Veil: lamp term exactly zero on the veil | uniform within +-1.5 % | Same frame with `WALK_ENV.lampN = 0` against on (lamp-off/): per-block luma ratio on the veil 1.0000 to 1.0001 at tab 9 and 10, 0.9999 to 1.0001 at temple 8, 1.0000 to 1.0018 at temple 9; max per-channel difference 1/255 (temple 9: 8/255 at one pixel set, the incense). | **pass**: nothing from the lamp reaches the veil |
| (the review's measure) veil after / base ratio, 3x3 blocks | +-1.5 % | not uniform: tab 9 1.11-1.18, tab 10 1.12-1.19, temple 8 1.34-1.48, temple 9 1.41-1.49 (phase A had 1.05-1.08, 1.07-1.15, 1.37-1.53, 1.46-1.55) | the review's reading of uniformity as a ratio to base cannot hold, because the interior grade (saturation, exposure) changes luma by pattern colour (blue, red, purple blocks); the lamp-off test above isolates the lamp and passes. Recorded as a method change. |
| Most Holy Place: lamp term zero | exact | lamp on / off, tab 11 and temple 10: max difference 1/255 over the whole image (dither) | **pass** |

### N1 (phone tabernacle 7 out of the door cloth)

Test `interior stops: nothing (cloth included) stands between the camera and the subject centre in the first 60 % of the ray` for tabernacle 7-11 and temple 6-10, three aspects: passes (mutation-checked on the old pose in the commit). The shot: cr-phone tab 7 shows the lampstand whole, door cloth gone, contrast std 0.103, WebKit 0.102. **Pass.**

### N2 (ark, mercy seat and cherubim have form)

| Check | Target | A2 | Result |
|---|---|---|---|
| Ark top / side faces differ | 15 to 30 % in luma | tab 11 desk: top (patch) 90.8, front-left face 138.5, front-right face 138.0, wall 147.0; objects block std 26.8 (phase A 19.4), darkest block 56 | top against sides 34 %: **pass**; the two vertical faces differ by 0.4 %: the side-to-side form is not there (only top and underside) |
| Cherub against wall | >= 8 % on the shaded side | temple 10 desk: wings 91.5 / 94.8 against wall 111.9 (18 % and 15 % darker); robes 112.2 / 111.8 (0 %, still wall toned); objects block std 14.7 (phase A 6.3) | wings **pass**, robes **fail**: the robe bodies are the wall's tone |
| Nothing above wall max + 12 (objects line) | <= +12 | +8.7 tab 11 desk, +0.4 phone; +1.3 / +1.0 temple | **pass** |
| Evenness gate unchanged within +-0.5 | | tab 11 std 0.96 (1.24 in phase A), temple 10 1.01 (1.46) | **pass** |
| Chest panels part by relief | | not separately measured | not checked |
| Ark contact darkening 10-18 % under the chest | | not measured | not checked |

### R3

cr-phone tab 8 luma std 0.056 to **0.106**, WebKit 0.105 (target >= 0.10): **pass**; the gate line is gone.

## Not met, summarized

1. R1: wall saturation at tab 7 (56) and temple 6 (60); lamp base and several mid-tone hexes under the spec ranges; wall patch luma std 3.8 to 5.8 at 5 of 6 patches (target 6).
2. R2: lit-wall saturation not within 5 points; furniture lit/shade ratio about 1.07 where 1.4 to 1.8 was asked; table contact shadow weak at tab 8.
3. N2: cherub robes at the wall's tone; the two vertical faces of the ark read alike.
4. Still open from the review, not part of A2: N3 (black patches on the ceiling at phone tabernacle 10, still visible in the sheet), R4 (ark timber), nehemiah 10 phone, P2-17.

The design-lead look at tab 7-11 and temple 6-10 on both sizes is still to be done on the sheets below.

## Sheets (`/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseA2/sheets/`)

Tabernacle 7-11 and temple 6-10, two columns on desk (480 px wide), five on phone (220 px), labelled:
`contact-{cr,wk}-{desk,phone}-{tabernacle,temple}.jpg` (8 sheets) and the same with `-vs-phaseA.jpg` (phase A on the left, A2 on the right). Made with `python3 -I scripts/walk-contact.py <dir> [<other>] --sheets <out> --pick tabernacle:7-11,temple:6-10`.

## Method notes

- Capture with `VITE_SURFACE=gallery npx vite --port 8793 --strictPort`, then `node scripts/zz-audit.mjs <out> --port 8793 --gate 0`. A vite started without the variable adds the credit footer to every frame.
- The lamp-off comparison uses the dev build's `__stage.WALK_ENV.lampN = 0` after the page settles (script in the session scratchpad, results in `phaseA2/lamp-off/`).
- A stray `rm -rf` was attempted once (on `/dev/null`) by a mistyped command and was refused; nothing was deleted anywhere. Earlier captures were only moved.
