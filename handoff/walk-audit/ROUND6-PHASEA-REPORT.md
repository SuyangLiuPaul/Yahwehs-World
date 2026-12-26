# World 1.0.0 walks, round 6, phase A (work list steps 0 to 9)

Branch `walks/r6`, one commit per step, nothing pushed. Shots: `/Users/pliu0036/offload-internal/world/shots/walks-r6/` (`base/` untouched 09ba5a0, `phaseA/` after step 9; each 268 PNGs, 4 sets of 67 at 375x812 and 1440x900, WebKit and Chrome, `capture.log` with `data-lightmap` per shot, 0 mismatch and 0 page errors in both). Contact sheets: `phaseA/contact-<set>-<walk>.jpg` and `contact-<set>-<walk>-vs-base.jpg` (before left, after right). No bake was redone.

## Commits

| Step | Commit | Subject |
|---|---|---|
| 0 | ceb4c19 | baseline capture protocol, patch statistics tool |
| 1 | 61ed782 | P1-1 baked AO is 1 inside the even room box |
| 2 | 171e28e | P1-2 corner strip region in the evenness gate, gate reads all four sets |
| 3 | 9e43fb8 | P1-3 beaten gold |
| 4 | f0d477d | P1-11 (chest part) recess takes the carved finish |
| 5 | 7a4a270 | P1-4 Holy Place lamp term, zero in the Most Holy Place, oracle, on the veil |
| 6 | 33e51dc | P1-5 hekhal exposure, tabernacle 10 phone pose |
| 7 | e97b2a8 | P1-6 phone poses, nehemiah black slab removed |
| 8 | bb89342 | P1-7 ark interior |
| 9 | 13e722c | P1-8 ark ceiling planks (P2-17 not done) |

## Gates (same scripts, thresholds untouched)

| Gate | Baseline (base/) | After (phaseA/) |
|---|---|---|
| `measure-mhp-evenness.py`, tabernacle 11 desk | std 6.80, dev 17.4, FAIL (with the new corner-strip region: std 18.26, dev 46.9) | std 1.24, dev 3.6, pass |
| same, temple 10 desk | std 4.17, dev 11.4 | std 1.46, dev 6.6 |
| same, phone and WebKit sets (new regions) | tabernacle 11 phone std 21.4, dev 47.9, FAIL; temple 10 phone std 9.0, dev 26.2, FAIL | tabernacle 11 phone 1.64 / 5.5; temple 10 phone 1.66 / 3.3; all 8 files pass |
| above-ark margin | -2.4 / -0.6 | +0.3 / +2.4 desk, -0.4 / +1.7 phone (gate limit 6; the spec's "<= 0" is not met by 0.3 to 2.4 luma) |
| `measure-brightness.py` | 20 failing lines (10 stops, each in both engines) | **2 lines**: phone tabernacle 8, 0.056 in both engines |
| luma std min / median over 268 stops | 0.049 / 0.125 | 0.048 / 0.130 |
| `npx tsc --noEmit -p .` | clean | clean |
| `npm run test:gallery` | 246 (r5 report) | 255 tests, 254 pass, 0 fail (new: walk-even-room 3, walk-lamp-term 5) |
| `npm run test:games` | | 127 tests, 124 pass, 2 fail: the two freeze gates in `builders-unchanged.test.ts` (protected paths and bake manifests), as the brief allows |

## Items: before and after (same scan; cr-desk unless noted)

| Item | Before | After | Status |
|---|---|---|---|
| P1-1 evenness regression | tab 11 std 6.80 dev 17.4 | std 1.24 dev 3.6 (targets 5 / 10); temple 10 4.17 / 11.4 -> 1.46 / 6.6 (targets 4.5 / 9) | done |
| P1-2 corner strip | #895b26 against wall #bb8c52 (22 % darker); region std 18.3 | #bb8c52, 0 % (target 5 %); region added to the gate | done (fixed by P1-1's cause) |
| P1-3 gold | checkerboard sheets; lampstand #9a7040 | no checkerboard; wall patch luma std 5.1 to 6.8 (tab 7 5.1, tab 8 5.7, temple 6 5.2, temple 7 6.8, temple 9 6.1); lampstand mean #a57d4b; no clip | partly: std target >= 6 met at temple 7 and 9 only; lampstand base mid-tone #c8962e to #d9ae4a not reached |
| P1-4 lamps | contrast std tab 8 0.079, temple 7 0.076, phone tab 7 0.077, tab 8 0.058, phone temple 7 0.071 | 0.088, 0.093, 0.079, 0.058, 0.091; wall within 3 cubits of the tabernacle lamp 37 % brighter (luma 182 against 133); zero in the Most Holy Place, oracle and on the veil by construction, test mutation-checked 3 ways | done except the std >= 0.10 target (not reached anywhere; the gate floor 0.085 passes at 4 of the 5) |
| P1-5 brightness | temple 8 mean 0.291 desk / 0.272 phone, tab 10 phone 0.295 | 0.362 / 0.338 / 0.372; no stop below 0.32 among those re-shot (highest temple 7 0.506) | done |
| P1-6 phone poses | tab 8 phone 0.058; nehemiah 10 phone 0.080 and a black slab | nehemiah 10 phone 0.111 (>= 0.10), slab gone; tab 7 phone passes the gate; tab 8 phone 0.056 | partly: tab 8 not met (framing keeps the subject centre and >= 35 % of height, so the veil edge cannot be framed); nehemiah 10 sand is about 36 % and sky 42 % (targets <= 20 % and 25 %) |
| P1-7 ark interior | floor #a66047 plaid, ark 5 wall #624333 pink; ark 5 desk std 0.084 | floor #7d5f4b, wall #4e3e31, no pink, no plaid, no moire; all 30 ark stops pass the gate (min std 0.087); ark 2 mean 0.321 -> 0.316 | mostly: floor in range (G 95 against 98 minimum), wall R 78 against 90 minimum; no re-bake needed |
| P1-8 ceiling | patch #8a6c5a, std 23.4/22.8/25.5 | #59493d, std 10.0/8.5/8.0, no white (ark 12 std 18.5 on a lit patch) | done |
| P1-11 chest recess | panel patch #835b32 | #ad8454 (target >= #a87c2a) | chest done; the Sea's oxen are step 16 |
| P2-17 post grain | across the post | unchanged | not done (below) |

## Not done, and why

- **Re-bakes** (palace, nehemiah x2, tabernacle): not in phase A. The ark bake stayed valid (`ready`), so ark and ark storm were not re-baked. The ark storm variant has no URL hook, so it was not captured (nehemiah's two states follow the stop and are in the plain run).
- **P2-17**: posts share the batched structural-timber material with the beams; a post-only material changed the batches (13 meshes against 12, `mismatch`) and needs an ark and ark-storm re-bake, and the grain across the posts is the library map sampled triplanar, not the plank term. Do it with the next ark bake.
- **Tabernacle 8 phone** (std 0.056) is the only gate line still failing. The next try is a different subject envelope for that stop (the framing test pins the subject centre and the 35 % height) rather than another pose.
- P1-3 lampstand colour, gold patch std at tab 7, 8 and temple 6, P1-4 std 0.10, nehemiah 10 sand and sky shares: stated above as not met.
- P1-1's above-ark margin is positive by a few tenths of a luma; no pool or band is visible (all walls of both Most Holy Places read one tone).
- The `walk-patch.py` regions for gold patches (.05,.05,.19,.27 and .45,.05,.59,.27) were chosen on the wall at the time of step 3; they are not new gate regions.

## Method notes

- `scripts/zz-audit.mjs` (P2-18) is the protocol script; the old one's `waitForSelector('body[data-capture=settled]')` never matched (body is not visible to Playwright), so every shot waited out its timeout. `scripts/walk-dev.sh` captures chosen stops against the dev server; `scripts/walk-patch.py` prints patch means and stds; `scripts/walk-contact.py` makes the sheets.
- Chrome was `channel: 'chrome'` headless (no bundled Chromium); one suite at a time; the load-average wait is off by default (`--gate 0`).
- Shader changes shared across walks (AO clamp, gold, lamp term, planking, interior desaturation) were checked on the full 268-shot set: palace and the other nehemiah stops are within 0.3 mean luma of the baseline except nehemiah 10 (the intended change).
