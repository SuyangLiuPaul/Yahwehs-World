# World 1.0.0 walks, round 6: design-lead review of phase A2

Written 2026-12-02 from `shots/walks-r6/phaseA2/` (branch `walks/r6`, tip d720798) against ROUND6-SPEC, ROUND6-PHASEA-REVIEW and ROUND6-PHASEA2-REPORT. Doc only: no code changed, no capture, bake or browser run.

What I looked at: the 8 Chrome sheets (plain and vs-phase-A) for tabernacle 7 to 11 and temple 6 to 10; at full resolution `cr-desk` and `cr-phone` tabernacle 7 to 11 and temple 6 to 10 (20 PNGs), `cr-desk-ark-00/05/11/12/13/14`, `cr-phone-ark-00`, `cr-phone-nehemiah-10`. WebKit I read from the sheets only; the report gives it within 0.1 on every gate number. Numbers below are my own (PIL/numpy, median colour of a named patch, Rec. 709 luma 0 to 255, patch given as fractions of width and height) unless marked "report". World is paused by the owner (11-30); nothing in this doc starts work, it only says what the work is when World resumes.

## 1. Verdict

**Phase A2 is not accepted as the end of phase A. Do phase A2b (section 4: shader, exposure and one test script; no bake, no geometry) before phase B.**

A2 did what it was asked on six of its checks and the rooms are clearly better than phase A: the phone lampstand shot is a lampstand again, the last failing gate line is gone (268 shots, both gates clean), the pale cream is gone from the tabernacle, white outlines are gone, the lamp pool sits at the lampstand and falls off smoothly, nothing from the lamps reaches either veil or either inner room, and the ark and the temple wings have form without any pool, glow or rim.

What still fails the owner's bar, in order of weight:

1. Gold walls still read as ochre paint on panels. They have the right saturation now, but a wall is one flat tone (tab 8 wall: 140 to 145 luma over 75 % of the frame width and the full height; tab 11: 146 to 147 across the whole room). Flat colour with hairlines is paint, not metal.
2. Temple furniture is still cream. Lampstand arm #dbb470 (sat 49 %), stem #d7ae66 (53 %), incense altar #d1a75e (55 %), table apron #cba056 (58 %), all at luma 162 to 182. The scan passed it on one patch at 64 %.
3. A milky veil still hangs over the temple lampstands (temple 6, both sizes): wall behind the stands #bb9151 sat 57 % against #b88638 sat 70 % on the clear wall, and the stands themselves are washed by it.
4. Furniture has no shade side. A table leg is 150 to 165 across its whole width with the same value on both edges; the tabernacle incense altar's two visible faces differ by 8 % (157.7 / 145.4). Legs read as painted dowels.
5. The Most Holy Place objects are over-corrected in one place and under-corrected in two: the mercy-seat top is now dark brown (#7e4800, 34 % under the sides, blue channel at zero) and reads as a wooden lid; the chest panels are drawn by hairlines, not relief; the chest has no seat on the floor (floor beside it 89.3, open floor 92.0: 3 %).
6. The temple's unlit floor is near-black brown (#603e0d luma 65 at stop 7, #593d17 at 8, #4b2500 luma 42 at 10; range is #6E4E1C to #8A6424, luma 82 to 104) and the oracle wall is dark and over-saturated (#9f6c1a, sat 84 %, luma 111).

None of this needs a bake. All of it is in `chunks.ts`, `interior-env.ts`, `illumination.ts`, `lamp-term.ts` and the two `*-main.ts` exposure tables.

## 2. A2 items

| Item | Ruling | Reason |
|---|---|---|
| **R1** gold | **REOPEN (P1), in part** | Saturation, white edges and the albedo cap are done. Walls still read as paint; temple furniture still cream; hue leans orange. Detail below. |
| **R2** lamps | **REOPEN (P1), in part** | Contrast, fall-off, zero-on-veil, zero-in-inner-rooms pass. Shade side and the temple haze fail. Detail below. |
| **R3** phone tabernacle 8 | **PASS** | std 0.107 (mine), gate line gone. Table, veil at the right, floor and sockets at the foot. (I had the veil on the left in my target; the right is correct for this side of the room.) |
| **N1** phone tabernacle 7 out of the door cloth | **PASS** | Lampstand whole, about 30 % of frame height, std 0.104; occlusion test added and mutation-checked. The lampstand is smaller than my 45 to 60 %, accepted: the wall pool and the floor carry the frame. The new pose shows a black saw-tooth at the top-left corner (0.65 % of the top 40 % under luma 20): that is N3, not N1. |
| **N2** ark, mercy seat, cherubim have form | **REOPEN (P2), in part** | Wings, objects line and evenness pass. Top face over-dark, panels and floor contact not done. Detail below. |

### R1, line by line

| Check | Ruling | Reason and target from here on |
|---|---|---|
| Wall saturation ≥ 68 %: tab 7 (56), temple 6 (60) | **ACCEPT, target restated** | Both scan patches sit inside a lamp pool. Outside the pool I read tab 7 #c28f46 64 % (still within lamp reach), temple 6 #b88638 70 %, tab 8 67 to 68 %, tab 11 70 %. The 68 % floor applies to wall with no lamp on it; lit wall is governed by the pool rule under R2. Move the two scan patches off the pool (`scripts/walk-gold-scan.py`), keep the old ones as `wall-lit`. |
| Temple 9 wall at 89 % (above the 77 top) | **REOPEN (P2)** | Not a pass by excess. Temple 9 wall #aa7728 76 % is fine on my patch; the oracle is not: temple 10 wall #9f6c1a 84 %, luma 111. Target for both inner rooms and the hekhal: saturation 66 to 80 %, wall luma 125 to 160. |
| Furniture saturation ≥ 64 % | **PASS tabernacle, REOPEN temple (P1)** | Tabernacle: table 69 to 70, altar 63 to 71, lampstand arm 61, base 63: accepted (base and arm within 3 points, lit by their own flames). Temple: 49 to 58 on four pieces (numbers in section 1). The scan needs temple patches for lampstand stem, altar front and table apron, not one table top. |
| Mid-tone hex inside the spec ranges | **TARGET CHANGED** | A hex box cannot hold under AgX and a lamp. Replace by three numbers per patch: hue 38 to 43°, saturation as above, luma wall 125 to 160 and furniture 140 to 175. Against that: luma passes at the tabernacle; **hue fails everywhere (34 to 38°; the spec golds are 40°)**, which is the orange cast of tab 11 and the mustard of temple 10. P2, A2b item 5. |
| Brightest 1 % saturation ≥ 40 % | **PASS** | 46 to 75 at 10 of 11; tab 7 wall 20 % is the flame's own glare inside the patch. No toon edge anywhere I looked. |
| Wall patch luma std ≥ 6 (3.8 to 5.8 at four patches; tilt 0.22 made the robes blocky) | **TARGET CHANGED; the wall stays REOPEN (P1)** | My target was the wrong measure and the builder was right to stop: std on a 200 px patch rewards noise, and one global tilt cannot suit a wall and a robe. But the picture is not accepted: the wall is flat. New targets, all with the ±4 % albedo cap kept: (a) **hammer tilt is per finish**, a uniform, not one constant: `leaf` and `carved` as now or higher, `statue` and `ark` at 0.035 / 0.012 (the phase-A value), so robes and chest never go blocky; (b) **sheet-to-sheet**: the mean luma of neighbouring sheets differs, std of sheet means 2 to 4 % of the wall mean, coming from the per-sheet roughness offset (raise ±0.06 to ±0.10 for `leaf`) and a per-sheet normal tilt of up to 1.2°, not from albedo; (c) **a slow sheen across the wall** in the Holy Place and hekhal only: along any 1000 px horizontal run of unlit wall at 2880 width the luma moves 8 to 15 % monotonically or in one broad arc (now 3 %), from the view-angle dependence of the reflection (Fresnel and the plateau slope), never from an azimuth term in the environment; (d) inside one sheet, luma std ≥ 2.5 at 2880 width (now 2.2). In the two inner rooms only (a), (b) at half strength and (d) apply, and the evenness gate rules. |

### R2, line by line

| Check | Ruling | Reason and target from here on |
|---|---|---|
| Contrast std ≥ 0.10 | **PASS** | Mine: desk tab 8 0.104, temple 7 0.156; phone tab 7 0.104, temple 7 0.148. |
| Wall fall-off from the lamp | **PASS** | One smooth peak at the lampstand (188), 28 % under on the left, 19 % on the right. The 19 % is accepted: the right is closer in world space than it looks. No ripple, no detached cloud. |
| Lit wall saturation within 5 points of unlit | **TARGET CHANGED, ACCEPT** | The target ignored the tone mapper: AgX takes saturation out of anything it brightens, by design. New target: at the pool's peak, hue within ±4° of the unlit wall, saturation ≥ 45 %, luma ≤ 200, nothing clipped. Measured: #e5b77a, hue 34° against 35°, 47 %, 188. Pass. A deeper lamp colour (toward #FFC878) to bring the peak to the spec's #E9C56A (55 %) is P3. |
| Table, altar, lampstand base lit / shade 1.4 to 1.8 | **REOPEN (P1), target scaled by distance** | 1.6 was written for a piece beside the lamp; the table is across the room. But 1.07 is no form at all, and the leg profile is symmetric, so the wrap term is not reading the lamp's side. New target: pieces within 3 cubits of a flame (lampstand base and shaft, temple tables and stands in the lamp rows) 1.4 to 1.8; pieces 3 to 8 cubits away (tabernacle table and incense altar, temple altar) 1.2 to 1.45; and on every round leg or shaft the darker edge strip is ≤ 0.80 of the brightest strip, with the bright strip on the lamp side. |
| Contact shadow 15 to 30 % at the foot | **PASS lampstand; ACCEPT table, P3 tweak** | The report's 2 % was taken beside the foot. Under the table the floor is 102.3 against 132.6 beside it (23 % darker) and 115.2 at the front foot (13 %). The table sits. On phone the front feet still look light: raise the foot term so each foot reads 15 to 20 % (P3). |
| Lamp term exactly zero on the veil | **PASS** | Lamp on / off, same frame: ratio 1.0000 to 1.0018, max 1/255 except temple 9. |
| Veil after / base ratio uniform within ±1.5 % (not met: 1.11 to 1.49) | **METHOD CHANGE ACCEPTED** | My measure was only valid while the grade did not move. Once saturation and exposure change, a blue, a red and a purple block move by different amounts and the ratio to base says nothing about the lamp. The lamp-off A/B on the same frame is the direct test of the rule and stricter than mine. Conditions: (1) the script goes into the repo (`scripts/walk-lamp-off.mjs`; the scratchpad copy is gone with the session) and its numbers into every later exit report; (2) pass is max 1/255 over the veil and over the whole image at tab 11 and temple 10, both engines; (3) the 8/255 pixel set at temple 9 is shown to be the incense by masking it and re-reading ≤ 1/255 outside the mask; if it is not the incense it is a P1. The after / base ratio is withdrawn. |
| Most Holy Place: lamp term zero | **PASS** | 1/255 over the whole image. Brightest pixel in the frame: tab 11 163 desk, 162 phone; temple 10 142 / 141. No glow, no pool. |
| (not in the report) haze round the temple lampstands | **REOPEN (P1)** | My phase-A R2 named it; it is still there. Section 3, F2. |

### N2, line by line

| Check | Ruling | Reason and target from here on |
|---|---|---|
| Ark top against sides 15 to 30 % (report 34 %) | **REOPEN (P2)** | 34 % is outside the band and it shows: top #7e4800 (luma 88.8, sat 100 %, blue 0) against sides #bd832e. A crushed brown lid on a gold chest reads as two materials (Ex 25:17: the cover is pure gold). Target: top 15 to 25 % under the sides, hue within ±3° of the sides, saturation ≤ 85 %, no channel under 16. |
| Two vertical faces alike (0.4 %) | **ACCEPT AS IS, target withdrawn** | The environment is a function of elevation only, by rule; two upright faces must meet the same level. The only way to part them is a directional term, which is the first step to a light on the ark. They are parted by the corner posts, the moulding and (after A2b) the panel relief. No further work. |
| Cherub wings ≥ 8 % from the wall | **PASS** | 90.8 against 110.8: 18 %. Feather rows read at both sizes. |
| Cherub robes at wall tone (0 %) | **CARRIED to step 15, no A2b work** | True (robes #9d6c1a, wall #9f6c1a) and visible: a robe is a tapered slab with sponge blotches, an egg for a head, seen from behind. These are the placeholder figures that step 15 replaces. Tuning a shader on a body that is about to be re-sculpted is waste. The 8 % rule stays and is judged on the new figures, where folds give it. With per-finish tilt (R1 a) the blotch goes now. |
| Objects line ≤ wall max + 12 | **PASS** | Report +8.7 / +1.3 desk. Consistent with my frame maxima. |
| Evenness gate | **PASS** | 0.96 / 1.01 std; my wall profile at tab 11 is 146 to 147 across the room. |
| Chest panels part by relief (not measured) | **REOPEN (P2)** | By eye at full size: thin dark hairlines on a flat face, like a line drawing. Target: a non-directional cavity term on the `carved` and `ark` finishes: a band 1.5 to 3 cm wide along every recess edge and moulding step, 10 to 18 % darker, both rooms. Darkening only; it can never brighten. |
| Ark contact darkening 10 to 18 % (not measured) | **REOPEN (P2)** | Measured 3 % (89.3 against 92.0). The chest is pasted on the floor at tab 11 and temple 10. Target as written: 10 to 18 % under and round the chest, even on all four sides, gone by 0.5 cubit. |

## 3. Findings by eye

Format: **file / what / target / code / check**. F = new in this review. Carried items keep their old names.

### P1

**F1. Holy Place and hekhal walls read as painted panels (R1).**
- Files: `cr-desk-tabernacle-08`, `-09`, `-11`; `cr-phone-tabernacle-08`, `-11`; `cr-desk-temple-07`, `-09`.
- What: one flat ochre with a grid of hairlines. Tab 8 wall rows 140 to 145 top to bottom, columns 140 to 145 over x .05 to .60; one sheet std 2.2.
- Target: R1 (a) to (d) in section 2.
- Code: `src/walk/render/chunks.ts` `WALK_LEAF` blocks at about lines 216 to 226 (hammer tilt: make it a per-material uniform set from the finish), 625 to 650 (albedo: leave), 715 (roughness: per-sheet ±0.10 for `leaf`; add the per-sheet normal tilt here or with the hammer); `src/walk/render/illumination.ts` `FINISH` (add `hammer` per finish); `src/walk/render/interior-env.ts` `interiorLevel` (the slope 0.30 to 0.82 is already steep: do not steepen it, use it).
- Check: `scripts/walk-gold-scan.py` gains `sheet-means` (std of the means of 6 neighbouring sheets, as % of mean), `run` (max minus min over a 1000 px row, as %) and `in-sheet std`; evenness gate within ±0.5 of A2; full-size look at tab 8 desk and phone.

**F2. Temple furniture is cream and veiled in haze (R1, R2).**
- Files: `cr-desk-temple-06`, `-07`, `-08`, `-09`; `cr-phone-temple-06`, `-07`, `-08`.
- What: colours in section 1. At temple 6 the lampstands look like frosted glass and the wall behind them is washed (57 % against 70 %); on phone the haze covers the right half of the frame. Tabernacle furniture with the same finish is #ca994a to #c08d38, so this is the room, not the finish: either the hekhal exposure and the 1.3 `env` on `furniture` under 70 flames, or an additive glow drawn over the stands.
- Target: every temple gold piece: saturation ≥ 64 %, luma 140 to 175, hue 38 to 43°. Wall within 2 cubits of a lampstand: saturation within 10 points of the clear wall and no lower than 60 %. No additive veil over geometry: a lampstand arm in front of a flame of another stand keeps its own mid-tone.
- Code: `src/walk/render/lamp-term.ts` and `LAMP_GLSL` in `chunks.ts` (sum of up to 10 lamps on one fragment: clamp the summed scatter, or weight by the nearest two); `src/walk/temple.ts` (any flame halo or glow sprite: shrink to the flame, 1.5 flame heights at most, and depth-test it); `src/walk/temple-main.ts` hekhal `ev` and saturation (the tabernacle got 1.13; check what the temple has); `FINISH.furniture.env`.
- Check: scan patches `temple-06 stem`, `temple-06 wall-near`, `temple-08 altar`, `temple-07 apron`, `temple-07 arm`; brightness gate (temple 6 and 7 means must stay ≤ 0.55); contrast std ≥ 0.10 kept.

**F3. No shade side on furniture (R2).**
- Files: `cr-desk-tabernacle-08` (crop x .36 to .64, y .33 to .72), `-09`, `cr-phone-tabernacle-08`, `cr-desk-temple-07`, `-08`.
- What and target: R2 row "lit / shade" in section 2.
- Code: `chunks.ts` `LAMP_GLSL`, the rough-scatter line (about line 111: "wrapped cosine squared"): the wrap is too wide and the term too small beside the environment at 4 cubits and beyond. Narrow the wrap (0.5 to 0.25), and take the environment's share down on the side facing away from the nearest lamp by up to 25 % inside the lamp zone only (same zone and keep-out weights; exactly 1.0 in the inner rooms and on cloth). `lamp-term.ts` `SCATTER_D0`.
- Check: a named leg profile in `walk-gold-scan.py` (tab 8 front leg, x .435 to .47, y .58 to .64: edge / peak); altar face ratio at tab 9; `walk-lamp-term.test.ts` zero conditions unchanged and re-run; lamp-off A/B.

**Carried P1, not A2b work (all confirmed still open on the A2 shots):**
- **N3** black ceiling patches. Now in three frames: `cr-phone-tabernacle-10` 5.95 % of the top 40 % under luma 20 (2.38 % of the frame; phase A 2.12 %), `cr-phone-tabernacle-07` 0.65 %, `cr-desk-tabernacle-10` 0.17 % (top right). Phase B step 14.
- **R4** ark timber. Ark 5 wall #504033 (under #5A4632), still a brick bond of panels; floor hue 24° at ark 3 and 5 (#7e604c, #7c5e4a; target 28 to 34°); grey side bays; cargo still cream and salmon voxels at 11 and 13; posts still stacked blocks. Step 14b.
- **N4** `cr-phone-ark-00`: 22.99 % over luma 240, mean 0.749; roof white. `cr-desk-ark-14`: 7.09 % clipped. Phase C step 18.
- **R3 remainder** `cr-phone-nehemiah-10`: sky is the top 45 % (45.7 % of pixels), sand the bottom third, the crowd a thin band, the slab still alone on the sand, an office-block massing at the right edge. Steps 12, 13.
- (spec P1-10) temple cherubim: egg heads, slab robes; `cr-phone-temple-10` shows wings and two robe edges, no figure. Step 15.

### P2

**F4. Mercy-seat top is a brown lid (N2).** `cr-desk-tabernacle-11` (.40,.48,.50,.56), `cr-phone-tabernacle-11`. Target in section 2. Code: `chunks.ts` about line 540 (the block that exempts non-`WALK_EVEN_PLANE` materials from the 0.85 mix): for objects inside the even box, floor the environment level they sample at 0.72 of the horizon level (so an upward face meets the ceiling's 0.22 no darker than that), instead of the raw gradient. Check: top / side ratio 0.75 to 0.85; objects line; evenness.

**F5. Chest panels are hairlines, not relief (N2).** `cr-desk-tabernacle-11` crop x .30 to .70, y .28 to .84; `cr-desk-temple-10` chest. Target in section 2. Code: `illumination.ts` `applyArkGold` (body and recess are both `carved` now; keep) and a cavity factor in `chunks.ts` keyed on `fwidth(normal)` or the recess material's define. Check: profile across one panel edge shows a 10 to 18 % dip 6 to 12 px wide at 2880 width; nothing brighter than before.

**F6. The ark does not sit on the floor (N2).** `cr-desk-tabernacle-11`, `cr-desk-temple-10`. Target in section 2. Code: the contact footprints already exist (`lamp-term.ts` `CONTACT_*`, `chunks.ts` lines 89 to 97) but are multiplied by `lampW`, which is zero in the inner rooms. Add the chest's footprint with its own weight that does not depend on the lamp, 0.14 deep, non-directional. Check: floor ring at 0.1 cubit 10 to 18 % under the open floor, 1.0 beyond 0.5 cubit; evenness gate (the floor is not a gate region; confirm no wall block moves).

**F7. Temple floor is too dark and too red where the lamps do not reach (N6, was R1's floor target).** `cr-desk-temple-07` (.15,.65,.35,.85) #603e0d luma 65.5; `-08` #593d17; `-09` #5e3b0a; `-10` #4b2500 luma 42.4, blue 0. Lit floor at temple 6 is #6e4f26: in range. Target: unlit floor #6E4E1C to #8A6424 (luma 82 to 104, saturation ≤ 78 %), in the oracle too; slab joints as hairlines, no creases. Code: `illumination.ts` `FINISH.floor` (0x7a561e, env 1: raise env or colour), the floor level 0.05 in `interior-env.ts` as seen by a floor (a floor reflects the wall band at grazing angles; check roughness .47 is not sending it to the 0.22 ceiling only). Check: scan patches; brightness gate; temple 10 frame std stays ≥ 0.045.

**F8. Oracle wall dark and over-saturated.** `cr-desk-temple-10` wall #9f6c1a, 84 %, luma 111; frame mean 0.367. The room is one mustard tone with a black-brown floor: sombre, not golden. Target: wall luma 125 to 160, saturation 66 to 80 %, frame mean 0.40 to 0.48, evenness numbers within ±0.5. Code: `src/walk/temple-main.ts` oracle `ev` and grade. Check: both gates; objects line.

**F9. Gold leans orange.** Every gold mid-tone I measured is at hue 34 to 38°; the spec golds are 40° (#B8892E, #C99A3A, #C8962E). Tab 11 reads orange, temple 10 mustard. Target: 38 to 43° on wall and furniture mid-tones at tab 7 to 11 and temple 6 to 10. Code: `FINISH` colours (0xc9992f is 41°, so the shift is after the albedo: the warm tint of `interior-env.ts` line ~30 "walls leaning amber" and the saturation grade); move the environment's warm 3 to 4° toward yellow. Check: hue printed by `walk-gold-scan.py`.

**F10. A hard-edged pale quadrilateral on the temple floor.** `cr-desk-temple-07`, top left (x 0 to .30, y .37 to .44): floor 99 to 100 inside, 66 outside, the step taken in under 1 % of the frame height; a second straight diagonal edge crosses toward the first table. It reads as a sheet of paper on the floor. Target: no straight tone step over 8 % on the floor anywhere in the hekhal. Code: first suspect the lamp term's hard zone test on the floor (`LAMP_GLSL` zone and keep-out: feather the outer edge over 1 cubit, keeping the veil-side edge exact zero); second the hekhal lightmap chart. If it is the lightmap, it is **not** A2b: record it and I will rule on a temple bake. Check: column profile at x .04 to .08, y .36 to .50; lamp-off A/B says which it is (if the patch survives lamp-off, it is the lightmap).

**F11. Ark exterior ground and horizon.** `cr-desk-ark-00`, `-14`: the ground is smeared green and brown blotches with soft concentric rings (reads as a camouflage decal), and the far ridge is stair-stepped (P2-5's fault, here too). Target: grass and bare earth with a ground texture at walking scale; smooth ridge. Code: the ark terrain material, `render/farcards.ts`. Phase C step 18.

**Carried P2:** P2-17 post grain (step 14b); N5 flames are white diamonds, cups faceted (confirmed at temple 6 and 7 full size; step 17); N7 wall-only `above` box at temple 10 (step 15; A2's -9.0 desk margin is wing, as before); N8 `cr-desk-ark-13` roof openings solid white (step 18). Spec P2-1 (sockets) and P2-8 (salmon door frames, #a75e28 at temple 8) are unchanged and stay in their steps.

### P3

1. Lamp pool peak 47 % saturated: tint the lamp toward #FFC878 so the peak reaches ≥ 50 % (A2b, with F3).
2. Table front feet 13 % contact: raise to 15 to 20 % (A2b, with F6).
3. `cr-desk-tabernacle-07`: pale ring on the floor round the lampstand base (ring luma std 18.1 against 5.4 on open floor). Carried from phase A; the lit pool should be widest at the base and fade outward with no brighter annulus (A2b, with F3).
4. Tab 11 sockets are dark concrete (#605e5a, sat 6 %) while the Holy Place ones are pale: fold into step 14 (P2-1), silver per the spec in both rooms.
5. `capture.log` holds one line with page errors (wk-phone tabernacle 0, first run). Accepted for A2 as documented; in later runs a re-shot replaces the line, and the first attempt is logged beside it.

## 4. Phase A2b work list

Shader, exposure, grade and scripts only. No bake, no geometry, no new assets, no pose changes. One commit per item, before and after numbers from the same scan in each message, previous item's check re-run. The rules bind every item: nothing here may add a light, a glow, a rim, a beam or any brightening to the ark, the mercy seat, the cherubim or either inner room; sheen is normal and roughness only; every new term in items 3, 6 and 7 is a darkening or is zero inside the keep-out box.

1. **Scripts first.** `scripts/walk-lamp-off.mjs` into the repo (lamp-off A/B, veil blocks, whole image at tab 11 and temple 10, optional incense mask). `scripts/walk-gold-scan.py`: add hue to every row; add the patches and the three wall measures named in F1, F2, F3, F7; move the tab 7 and temple 6 wall patches off the pool. Run on the existing A2 shots and record the "before" table. No picture change.
2. **F1 walls.** Per-finish hammer tilt; per-sheet roughness ±0.10 and normal tilt ≤ 1.2° on `leaf`; statue and ark back to 0.035 / 0.012. Targets: sheet-means std 2 to 4 %; 1000 px run 8 to 15 % in the Holy Place and hekhal; in-sheet std ≥ 2.5; albedo still within ±4 %; saturation ≥ 68 % kept. Check: evenness gate within ±0.5; `ark-gold.test.ts`.
3. **F3 shade side, with P3-1 and P3-3.** Targets: 1.4 to 1.8 within 3 cubits, 1.2 to 1.45 at 3 to 8 cubits; leg edge ≤ 0.80 of peak, bright strip on the lamp side; pool peak saturation ≥ 50 %; no annulus at the lampstand base. Check: `walk-lamp-term.test.ts`; lamp-off A/B ≤ 1/255; contrast std ≥ 0.10 at the four R2 stops.
4. **F2 temple furniture and haze.** Targets as F2. Check: scan patches; brightness gate; `cr-phone-temple-06` wall-near saturation ≥ 60 %.
5. **F9 hue and F8 oracle.** Gold mid-tones 38 to 43° at all ten stops; oracle wall luma 125 to 160, sat 66 to 80 %, temple 10 mean 0.40 to 0.48. Check: both gates; objects line ≤ +12; tab walls stay ≥ 68 %.
6. **F7 temple floor.** Unlit floor luma 82 to 104, saturation ≤ 78 %, no channel under 16. Check: brightness gate; temple 10 std ≥ 0.045.
7. **F4, F5, F6 the ark in both inner rooms, with P3-2.** Top 15 to 25 % under the sides and the same hue; cavity band 10 to 18 %; floor contact 10 to 18 %, gone by 0.5 cubit; table feet 15 to 20 %. Check: evenness gate within ±0.5; objects line; `walk-even-room.test.ts` extended (the object floor of 0.72, the cavity term ≤ 1, the chest contact independent of the lamp weight; mutation-checked); lamp-off A/B.
8. **F10 floor patch.** Find the cause with lamp-off. If the lamp zone: feather, target no step over 8 %. If the lightmap: stop, write it down, no bake.
9. **Exit.** When the machine is free and no bake runs: capture tabernacle and temple only (25 stops, 4 engines, 100 PNGs) into `walks-r6/phaseA2b/`, `VITE_SURFACE=gallery`, `--gate 0`, plus lamp-off frames; palace, nehemiah and ark are untouched by A2b and are not re-shot (prove it with a mean-abs-diff under 2/255 on three stops of each from a spot capture of 9 shots). Both gates on the merged set, `npx tsc --noEmit`, `npm run test:gallery`, `npm run test:games` (the two freeze gates only). Sheets as A2. `ROUND6-PHASEA2B-REPORT.md` with the section 2 table re-filled. Then a design-lead look before step 14.

Not in A2b on purpose: cherub robes and figures (step 15), N3 (step 14), sockets (step 14), flames (step 17), door frames (step 17), anything in the ark, palace or nehemiah.

## 5. Phase B and C order

**Phase B: confirmed as in the phase-A review, no reorder.**

1. **Step 14**: tabernacle sockets (both rooms, P3-4 here), ceiling curtain N3 (target now: 0.0 % under luma 20 in the top 40 % at phone tab 7 and 10 and desk tab 10), re-bake tabernacle, check P2-2.
2. **Step 15**: cherubim (temple and mercy seat), phone temple 10 pose, N7 wall-only box; the N2 robe rule (≥ 8 % from the wall on the shaded side) is judged here. One face, two wings, robed, no halo, no light on or round them.
3. **Step 16**: oxen.
4. **Step 14b**: ark timber R4, posts P2-17, cargo, re-bake ark and ark storm, storm URL hook and capture.
5. **Steps 10, 11**: palace materials, pillar charts, re-bake palace.
6. **Steps 12, 13**: nehemiah crowds, massing, stop 10 phone pose, slab; re-bake nehemiah and dedication.

Reason to keep 14 first: A2b lands in the tabernacle, and the black ceiling is the one P1 left in that walk that a user meets in the first minute on a phone.

**Phase C: confirmed.** Step 18 first (N4, N8, F11, horizon, far cards), then 17 (N5, door frames, relief, bread), 19, 20, 21.

Bakes still needed: tabernacle, ark, ark storm, palace, nehemiah, nehemiah dedication. Temple: none, unless F10 turns out to be the lightmap.

## 6. Counts

- **P1: 8.** For A2b: F1, F2, F3. Carried to phases B and C: N3, R4, N4, the nehemiah 10 phone pose, the cherub figures.
- **P2: 12.** For A2b: F4, F5, F6, F7, F8, F9, F10. Phase C: F11. Carried: P2-17, N5, N7, N8.
- **P3: 5.**
- Closed by A2: R3, N1, the gate line, the white edges, the albedo mottle, the detached lamp cloud in the tabernacle, the flat ark and wings.
- Targets changed in this review: gold patch std (replaced by per-finish tilt, sheet-means, run and in-sheet std); mid-tone hex boxes (replaced by hue, saturation, luma); lit-wall saturation (replaced by hue, ≥ 45 %, no clip); lit / shade ratio (scaled by distance); ark vertical faces (withdrawn); veil after / base ratio (withdrawn for the lamp-off A/B).
