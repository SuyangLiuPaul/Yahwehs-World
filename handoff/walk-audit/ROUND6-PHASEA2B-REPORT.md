# World 1.0.0 walks, round 6, phase A2b exit

Branch `walks/r6`, on top of dce3290 (the A2 review). Commits: 9945d8a (item 1), 151e05f (2), 5c30931 (3), d50565a (4), 6267b7a (5), f334afd (6), 9344aa2 (7), and this report (items 8 and 9). Shader, grade, exposure and scripts only: no bake, no geometry, no camera pose. Nothing pushed.

Shots: `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseA2b/` (100 PNGs: tabernacle and temple, four engines; `capture.log`, `run.out`, `run2.out`, `gold-scan.txt`, `gold-scan-wk-desk.txt`, `gold-scan-before-A2.txt`, `gate-evenness.txt`, `gate-brightness.txt`, `lamp-off/`, `lamp-off-before-A2/`, `spot/`, `spot-diff.txt`, `merged/`, `items/item2` to `item6`, `test-gallery.txt`, `test-games.txt`). Sheets: `phaseA2b/sheets/` (16 files, below).

Numbers are `scripts/walk-gold-scan.py` on `cr-desk` unless marked (median colour of a named patch, Rec. 709 luma 0 to 255). WebKit agrees with Chrome to 0.1 on every row I compared.

## What I would look at first

1. **Not met, and not small:** the temple's furniture still has no shade side (F3), the slow sheen across a wall is 6 % where 8 to 15 was asked (F1 c), and F10 is the lightmap, so it is recorded and not fixed.
2. **For the design lead's eye, not a number:** the temple now reads yellow (furniture hue 42.2 to 42.4, the top of the 38 to 43 band; the furniture albedo #c9992f is itself 41.3 degrees), and the fine hammering kept on the Most Holy Place walls reads as mottling at thumbnail size at tabernacle 11. Both pass their targets; I would not call either settled without a look.
3. **Changed from what the review named, with the reason:** the object floor is 0.95 on up-facing faces, not 0.72 on everything; the pool's saturation came from the grade, not from a lamp tint; the cream on the temple furniture was the furniture's own reflection, not the lamps.

## Item by item

### 1. Scripts (9945d8a): done

`scripts/walk-lamp-off.mjs` + `walk-lamp-off.py` and the new `scripts/walk-gold-scan.py`. No picture change. The "before" table is `gold-scan-before-A2.txt` and `lamp-off-before-A2/lamp-off.txt`. Veil boxes are on the cloth only: my first boxes took in the incense altar and its poles (gold in the lit room, which the lamps do light) and read 15 to 58 / 255; the cloth itself was clean.

### 2. F1 walls (151e05f): partly

| Check | Target | A2 | A2b | Result |
|---|---|---|---|---|
| Hammer per finish | walls as A2 or higher; statue and ark 0.035 / 0.012 | one constant | walls 1.4 x, statue and ark 0.233 x (= 0.035 / 0.012); the chest takes the ark's scale on every part | PASS |
| Sheet means std, tab 8 | 2 to 4 % | 0.92 | 2.70 | PASS (1.40 from item 2 alone; the rest is item 3's lobe answering each sheet's tilt) |
| In-sheet std, tab 8 | >= 2.5 | 2.11 | 2.55 | PASS |
| 1000 px run, tab 8 | 8 to 15 % | 4.9 (toward the veil 10.4) | 6.0 (toward the veil 14.4) | **not met** on the wall facing the lamp |
| 1000 px run, temple 7 | 8 to 15 % | 6.4 | 5.6 | **not met** |
| Tab 11: sheet means std / in-sheet std | half strength (1 to 2 %) / >= 2.5, evenness rules | 0.45 / 1.33 | 0.50 / 2.89 | in-sheet PASS; sheet means **not met** (held by the evenness check) |
| Albedo within +-4 %, wall saturation >= 68 | | | albedo untouched; 73.0 to 79.8 at the five tabernacle stops | PASS |
| Evenness gate within +-0.5 | | tab 11 0.96, temple 10 1.01 | 1.31, 1.48 (limit 6) | PASS at the exit. At commit 151e05f alone tab 11 read 1.63 (0.17 over the check) |
| `ark-gold.test.ts` | | | passes | PASS |

Why the run is not met: the environment is a function of elevation only and three's prefilter at roughness 0.39 halves what the plateau's slope gives across a frame; the lamp's lobe is nearly constant over a wall the lamp and the camera both face. The run that does exist (14.4 %) is the lamp's own fall-off toward the veil. More would need either a narrower lobe (the detached lamp cloud that A2 closed) or an azimuth term (ruled out). I stopped there.

Why the inner-room sheets are at 0.5 %: each sheet does move the level it is flattened to (its own pitch, at the reflection's full swing), but a sheet is about one block of the evenness gate, and 1 % would take the block std past +0.5.

### 3. F3 shade side, P3-1, P3-3 (5c30931, values in d50565a): tabernacle met, temple not

| Check | Target | A2 | A2b | Result |
|---|---|---|---|---|
| Tab 8 table legs, darker edge / peak | <= 0.80, bright strip on the lamp side | 0.94 and 0.83 | 0.81 and 0.79, bright strip on the lamp side | one leg PASS, one 0.01 over |
| Tab 9 altar faces (3 to 8 cubits) | 1.2 to 1.45 | 1.08 | 1.26 | PASS |
| Temple 7 table legs | <= 0.80 | 0.97, 0.99 | 0.88, 0.95 | **not met** |
| Temple 8 altar faces | 1.2 to 1.45 | 0.98 | 0.96 | **not met** |
| Pool peak (tab 7), P3-1 | sat >= 50, luma <= 200, hue within +-4 of the unlit wall | 49.8 %, 181.4 | 56.8 %, 184.6, hue 37.4 against 39.0 | PASS |
| Table foot contact, P3-2 | 15 to 20 % | 16.5 % at my box (the review read 13) | 17.2 % | PASS, no change made |
| Lampstand floor, P3-3 | no annulus | at the foot / peak 0.90 | 0.93, no rise after the peak | partly: the contact footprint is now the foot (0.30 -> 0.20 half extent) and the pool is flat to within 2 % from 2 foot radii out, but the brightest sample is still where the contact ends |
| `walk-lamp-term.test.ts` zero conditions | unchanged | | unchanged, 3 tests added | PASS |
| Contrast std >= 0.10 at the four R2 stops | | 0.102 / 0.154 / 0.103 / 0.147 | desk tab 8 0.104, desk temple 7 0.100, phone tab 7 0.110, **phone temple 7 0.092** | **not kept** at phone temple 7 (item 6: the floor came up from luma 65 to 102); the gate's own floor is 0.085 |
| Lamp-off A/B | <= 1/255 | | see below | PASS |

Why the temple is not met: the two rows of lampstands stand either side of the altar, and the tables are lit from the aisle the camera stands in, so the shade sides face the walls. With the environment's shade capped at 25 % and a frontal lamp, an edge cannot fall to 0.80. Raising the lamps further washed the wall behind the stands under 60 % saturation. This wants a ruling, or a camera a step to one side at step 17.

The lamp-base patch at tab 7 (the foot under its own seven flames) is now 54.8 % at luma 136 (A2 63.0 % at 127.5): under the 64 % furniture floor. The shaft is 78.0 %.

### 4. F2 temple furniture and haze (d50565a): met

The lamp-off A/B settled the cause: with the lamp term off the stem was still #cb9f54 (59 %). It was the furniture finish's reflection at 1.3 x the environment, tone-mapped pale. No flame sprite or glow is drawn over geometry (bloom adds 1 to 2 luma).

| Patch | Target | A2 | A2b |
|---|---|---|---|
| temple 6 stem | sat >= 64, luma 140 to 175, hue 38 to 43 | 57.4 %, 158.1, 37.2 | 69.0 %, 155.7, 40.6 |
| temple 7 apron | | 54.3 %, 170.5, 38.2 | 67.6 %, 164.7, 42.2 |
| temple 7 arm | | 50.0 %, 182.2, 38.5 | 71.7 %, 157.7, 42.3 |
| temple 8 altar | | 55.6 %, 168.7, 38.1 | 71.8 %, 155.6, 42.4 |
| temple 6 wall within 2 cubits of the stands | within 10 points of the clear wall, >= 60 | 55.2 % against 77.5 | 66.8 % against 73.7 |
| `cr-phone-temple-06` wall near the stands | >= 60 | 55 % | 67 % (WebKit 67) |
| temple 6 / 7 frame mean | <= 0.55 | 0.465 / 0.432 | 0.515 / 0.504 |

All PASS. Tabernacle furniture with the same finish: tab 9 altar 66.5 % at 147.5, tab 10 altar 63.2 % at 152.7 (0.8 under 64).

### 5. F9 hue and F8 oracle (6267b7a, trimmed in f334afd): met

Hue at the ten stops, walls: 39.0, 38.7, 38.7, 38.3, 40.6 (tabernacle 7 to 11); 40.0, 41.4, 38.8 (unlit 39.7), 39.7 (temple 6, 7, 9, 10). Furniture: 40.4 to 42.4. Ark 38.3 (top) to 39.9. Outside 38 to 43: the tab 8 table-top patch (35.6: it holds the bread and the top's reflection of the ceiling) and the tab 7 lamp base (37.2).

Oracle (temple 10): wall luma 110.9 -> 132.1 (125 to 160), sat 84.7 -> 73.8 % (66 to 80), frame mean 0.372 -> 0.478 desk, 0.468 phone (0.40 to 0.48). Objects line +0.0 desk, +0.2 phone (<= +12). Tabernacle walls 73.0 to 79.8 % (>= 68). Exposure only: nothing is added to the room.

### 6. F7 temple floor (f334afd): met at two of four stops, close at the others

| Stop | Target | A2 luma / sat / lowest channel | A2b |
|---|---|---|---|
| temple 7 | luma 82 to 104, sat <= 78, no channel under 16 | 65.7 / 86.5 / 13 | 101.7 / 74.6 / 34 PASS |
| temple 8 | | 63.4 / 72.7 / 24 | 81.4 / 74.8 / 28 (**0.6 luma under**) |
| temple 9 | | 65.0 / 86.5 / 13 | 101.7 / 74.6 / 34 PASS |
| temple 10 | | 42.4 / 100 / 0 | 99.9 / 79.1 / 28 (**sat 1.1 over**) |

Floor hue 36.1 to 39.1 (the spec's floor hexes are 36.6 to 37.6). My first floor colour landed at 41 and read olive; the finish is redder now. Lit floor at temple 6: #8e6b36, luma 110.6. Temple 10 frame std 0.063 desk, 0.071 phone (>= 0.045). Brightness gate passes. Slab joints were not measured.

### 7. F4, F5, F6 the ark, P3-2 (9344aa2): met, with one reading over

| Check | Target | A2 | A2b | Result |
|---|---|---|---|---|
| Tab 11 top / sides | 0.75 to 0.85 | 0.570 | 0.793 | PASS |
| Top: hue against the sides, sat, lowest channel | +-3, <= 85, >= 16 | 34.3 against 35.7, 100 %, 0 | 38.3 against 39.8, 81.9 %, 28 | PASS |
| Panel frame dip | 10 to 18 %, 6 to 12 px | 0.8 % | 10.2 % | PASS at the low end (the temple chest is too small in frame to measure) |
| Floor at the chest, tab 11 | 10 to 18 % under, gone by 0.5 cubit | 17.9 % at 0.1 to 0.25 cubit (the bake's own occlusion; the review's 3 % was further out) | 22.7 % | **over the band** at that box; the term itself is 0.10 and exactly 1 beyond 0.5 cubit |
| Floor at the chest, temple 10 | | 17.4 % (on a floor of luma 45) | 13.5 % | PASS |
| Cherub wings against the wall (A2 PASS, re-run) | >= 8 % | 18 / 15 % | 18 / 16 % | PASS |
| Evenness, objects line | | +8.4 / +1.3 | +4.7 / +0.0 desk, -0.7 / +0.2 phone | PASS |
| `walk-even-room.test.ts` extended, mutation-checked | | | 11 tests in the file; eleven mutations caught | PASS |
| Lamp-off A/B | | | below | PASS |

Two changes from the review's wording. (1) The object floor is 0.95, not 0.72: through AgX 0.72 left the top 33 % under the sides, 0.85 left it 27 %, 0.95 gives 21 %. (2) It applies by how far a face looks up. My first version took it on every face and the temple cherubim's wings went from 18 % under the wall to 5 %; I caught that on the exit frames, not in a test, and re-shot. Wings, robes and undersides now keep the whole gradient.

Church rule: the three terms are a floor on a reflection (never above the level the wall itself is seen at) and two darkenings in [1 - depth, 1]. None is a light, none has a direction, none takes the lamp weight.

### 8. F10 floor patch: it is the lightmap. Stopped, no bake.

The pale quadrilateral on the hekhal floor at temple 7 survives lamp-off (step 44 -> 45 %), the sun switched off for the zone, every light at zero intensity, the room probe off, and the floor's own environment at zero (the floor round it falls to luma 26, the patch stays at 125). With the gold floor hidden, the surface below shows the same shape with the tables' legs' shadows in it: it is the door's sun patch in the bake. It reaches a metal floor through the multiple-scattering term of three's indirect specular, which is fed by the lightmap's irradiance.

The step reads 17.8 % now (A2 44.2 %) only because the floor round the patch is lighter; the patch is untouched. Target was no step over 8 %.

Not done, for a ruling: either a temple bake, or a shader-only change that keeps the lightmap out of the multiple-scattering term on the gold floor. I added and then removed a sun-share term before I had the cause; it changed nothing and is not in the branch.

### 9. Exit

- **Capture:** `VITE_SURFACE=gallery`, `--gate 0`, port 8793, tabernacle and temple on wk-phone, cr-phone, wk-desk, cr-desk: 100 PNGs, 0 `mismatch`, 0 page errors, 0 not-settled. The temple (52) and tabernacle 11 (4) were re-shot after the two late value changes (floor colour, object floor by up-facing); `capture.log` holds the first attempt's lines above the `re-shot` line.
- **Untouched walks:** 9 spot shots (palace, nehemiah, ark at stops 2, 6, 10) against phase A2: mean abs diff 0.23 to 0.51 / 255 (limit 2). `spot-diff.txt`.
- **Lamp-off A/B** (cr-desk and wk-desk, `lamp-off/lamp-off.txt`): veils at tab 9, tab 10, temple 8: 1/255. Tab 11 and temple 10 whole image: 1/255 (brightest pixel 167 / 156). Temple 9: 7/255 in the incense column only; with the wisps hidden in both shots 1/255 on both engines (`lamp-off-masked.txt`). So the A2 pixel set was the incense, as the review asked to have shown.
- **Gates, original thresholds, merged set of 268:** `measure-mhp-evenness.py`: "most holy place: even" (8 files). `measure-brightness.py`: "all stops pass", luma std min 0.063, median 0.130.
- **Tests:** `npx tsc --noEmit` clean. `npm run test:gallery`: 271 tests, 270 pass, 0 fail, 1 skip. `npm run test:games`: 127 tests, 124 pass, 2 fail (the two freeze gates in `builders-unchanged.test.ts`), 1 skip.

## Section 2 of the review, re-filled

| Item | A2b |
|---|---|
| **R1** wall saturation >= 68 off the pool | 73.0 to 79.8 (tabernacle), 73.7 to 74.8 (temple). PASS |
| **R1** furniture saturation >= 64 | temple 67.6 to 71.8 PASS; tabernacle 63.2 to 78.0 except the lamp base 54.8 |
| **R1** hue 38 to 43, luma wall 125 to 160, furniture 140 to 175 | hue PASS (two patches out, item 5). Wall luma 125.0 to 150.1 except temple 9's end wall 117.3 (unlit 140.3). Furniture 147.5 to 164.7 except the tab 7 shaft 131.8 and base 136.3 |
| **R1** walls read as metal (a to d) | a, b, d PASS in the lit rooms; c not met; inner rooms b not met |
| **R2** contrast >= 0.10 | 0.104 / 0.100 / 0.110 / 0.092: phone temple 7 not kept |
| **R2** lit / shade | tabernacle PASS (one leg 0.81); temple not met |
| **R2** pool peak | 56.8 %, luma 184.6, hue 1.6 from the wall. PASS |
| **R2** lamp term zero on the veil and in the inner rooms | 1/255, both engines. PASS |
| **R2** temple haze | PASS |
| **N2** top, panels, contact | PASS; tab 11 contact reads over the band at 0.1 to 0.25 cubit |
| **N2** wings, objects line, evenness | 18 / 16 %, +4.7 / +0.0, 1.31 / 1.48. PASS |

## Not met, in one place

1. F1 c: wall run 6.0 % (tab 8), 5.6 % (temple 7); target 8 to 15.
2. F1 b in the inner rooms: sheet means 0.50 %; half strength would be 1 to 2.
3. F3 in the temple: legs 0.88 / 0.95, altar faces 0.96. One tabernacle leg 0.81.
4. Contrast at phone temple 7: 0.092 (>= 0.10 asked; gate 0.085).
5. F7: temple 8 floor 81.4 (82 asked); oracle floor saturation 79.1 (78 asked).
6. Furniture saturation: tab 7 lamp base 54.8, tab 10 altar 63.2 (64 asked).
7. F6 at tab 11: 22.7 % at 0.1 to 0.25 cubit (10 to 18 asked), on top of the bake's 17.9.
8. P3-3: flat pool, but its brightest sample is still at the contact's edge.
9. F10: the lightmap. Recorded, not fixed.

Carried and untouched, as the review lists them: N3, R4, N4, nehemiah 10 phone, the cherub figures, P2-17, N5, N7, N8, F11, sockets, door frames.

## Sheets (`phaseA2b/sheets/`)

Tabernacle 7 to 11 and temple 6 to 10: `contact-{cr,wk}-{desk,phone}-{tabernacle,temple}.jpg` (8) and the same with `-vs-phaseA2.jpg` (phase A2 on the left, A2b on the right; the tool names these `-vs-base`, I renamed them). Made with `python3 -I scripts/walk-contact.py <dir> [<phaseA2 dir>] --sheets <out> --pick tabernacle:7-11,temple:6-10`.

## Method notes

- Lamp-off: `node scripts/walk-lamp-off.mjs <out> --port 8793 [--engines cr-desk,wk-desk] [--mask-incense]`; it exits 1 on the plain temple 9 run by the incense alone, so run it masked as well.
- Scan: `python3 -I scripts/walk-gold-scan.py <dir> [--prefix wk-desk] [--overlay <dir>]`; `--overlay` draws every box on the frames. The boxes are fixed fractions of the desk frame: a pose change invalidates them.
- Each of items 2 to 6 was captured on its own (`items/itemN`, cr-desk, the ten stops, with the lamp-off A/B) and the numbers in each commit message are from that capture against the one before. Commits 151e05f to f334afd were written from those states after the tuning was finished, so each is the tree that was captured, not the order I found things in.
- A grade mechanism was added: `interiorSaturationHi` (post.ts, looks.ts). It acts only in a look that sets it (tabernacle, temple) and only inside their rooms. The spot check above is the proof that the other walks did not move.
- The other World agent held the GPU lock for long stretches; every capture here was taken under the lock, with swap free >= 1 GB and load < 8 checked before and after taking it. One aborted run left my lock behind for under two minutes; I released it by hand.
- Scratch captures (1.7 GB) are deleted. Kept: the exit set, `items/`, `lamp-off/`, `spot/`, the sheets.
