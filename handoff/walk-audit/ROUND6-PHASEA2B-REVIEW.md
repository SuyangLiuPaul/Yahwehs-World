# World 1.0.0 walks, round 6: design-lead review of phase A2b

Written 2026-12-02 from `shots/walks-r6/phaseA2b/` (branch `walks/r6`, tip c015a82) against ROUND6-PHASEA2-REVIEW and ROUND6-PHASEA2B-REPORT. Doc only: no code changed, no capture, bake, browser or dev server run. The machine is reserved; captures and bakes are held.

What I looked at: the four Chrome `-vs-phaseA2` sheets; at full resolution `cr-desk` tabernacle 7, 8, 11 and temple 6, 7, 10 beside their phase A2 frames; `cr-phone` temple 7, 10 and tabernacle 7, 11; `gold-scan.txt`, `gate-evenness.txt`, `gate-brightness.txt`, `lamp-off/`. WebKit from the report's numbers (frame std and mean agree with Chrome to 0.001 on the one pair I read, phone temple 7). Numbers marked "mine" are PIL/numpy medians of a named patch (fractions of width and height), Rec. 709 luma 0 to 255; the rest are the builder's scan.

## 1. Verdict

**Phase A is closed. Phase B can start.** A2b did the work it was given: the cream is gone from the temple, the haze is down to a trace, the mercy seat is gold again, the chest has panels and sits on the floor, the temple floor is no longer black, the oracle is a lit room, and nothing from the lamps reaches a veil or an inner room (1/255, both engines, incense shown to be incense). Both gates pass on 268 shots.

It is not finished. Three things I can see are wrong, one of them a P1, and all are shader or grade edits that need no bake and no pose:

1. **The hammering is at the wrong scale (P1, F13).** At tabernacle 11 the wall reads as water-stained plaster, not beaten gold, at full size as well as at thumbnail. The builder's flag is right.
2. **The temple is one yellow (P2, F14).** Wall, furniture and floor sit within 3 degrees of hue; the floor reads olive and the furniture lemon. The builder's other flag is right too.
3. **Up-facing furniture gold is grey (P2, F12).** The temple lampstand bases still read as frosted glass discs; the tabernacle lamp base's 54.8 % is the same fault.

These go into a short **A2c** list (section 5). A2c is code only, lands first on `walks/r6`, and is judged on the first capture phase B takes; it does not get a capture round of its own and does not hold phase B's code.

## 2. Rulings on the not-met list

| # | Item | Ruling | Reason and what holds from here |
|---|---|---|---|
| 1 | Wall run 6.0 % (tab 8), 5.6 % (temple 7) against 8 to 15 | **ACCEPT. Target (c) restated to 5 to 15 %. Closed.** | Both routes to more are worse than the shortfall: a narrower lobe brings back the detached lamp cloud A2 closed, and an azimuth term in the environment is a direction, which I ruled out and which is one step from a light. The wall toward the veil already runs 14.4 %, sheets now differ (2.70 %), and by eye the wall is no longer flat. What still makes it read as paint is the mottle scale (F13), not the run. No further work on (c). |
| 1b | Inner-room sheet means 0.50 % against 1 to 2 | **ACCEPT, target withdrawn.** | The evenness gate rules these rooms; a sheet is one gate block. In-sheet 2.89 passes. |
| 2 | Temple furniture shade side: legs 0.88 / 0.95, altar faces 0.96 | **ACCEPT with a restated target. No camera change in phase A or B.** | The builder's geometry is right: the tables are lit from the aisle the viewer stands in, so a frontal piece has no shade side to show, and inventing one needs a direction that is not there. Form in frontal light comes from occlusion, and that is present: floor under table 3 is 86.5 against 104.5 open (mine, 17 % darker; A2 23 % on a floor of luma 64), the table tops read 124 against aprons at 162, the legs show a bright strip. New temple target: front-row leg darker edge / peak <= 0.90 (0.88 met); floor under every table 15 to 25 % under the open floor (met at table 3); altar faces: target withdrawn, same reasoning as the ark's two upright faces in A2 (parted by moulding and edge wear, never by a directional term). One tabernacle leg at 0.81 against 0.80: accepted. Step 17 already touches temple 7 for the flames (N5); if the tables still read flat on those shots I will rule on a pose then, on a picture, not now. |
| 3 | Phone temple 7 contrast 0.092 (mine 0.094 Chrome, 0.094 WebKit) against 0.10 | **ACCEPT at >= 0.092. Do not lift the gate floor (0.085 stays). Do not darken the floor to buy it back.** | The 0.10 was a proxy for "the lamps make contrast"; A2 met it only because the floor was near black (std 0.148 with a floor of luma 65), which was the fault F7 fixed. Getting 0.008 back costs either F7 or the wall wash the builder already hit. The frame is 60 % wall by composition. F14 takes the floor from 101.7 (top of its band) to mid-band and redder, which should return about 0.005; the rest belongs to step 17 (flames, relief). Watch item, not work. |
| 4 | F10: the pale quadrilateral is the door's sun patch in the lightmap | **SHADER CHANGE. No temple bake.** | A baked diffuse sun patch on a floor of metalness 1 is not something gold does: a polished metal has no diffuse term, so the patch is an artefact of feeding per-texel lightmap irradiance into the multiple-scattering compensation, and a re-bake would only move it. Patch 134.5 against 113.2 just above it and 112.2 below (mine): still a sheet of paper on the floor. A2c item 3. Temple still needs no bake. |
| 5 | Tab 7 lamp base 54.8 %, tab 10 altar 63.2 % against 64 | **Altar: ACCEPT (0.8 under, inside patch noise; 66.5 % at tab 9). Lamp base: NOT accepted, P2 (F12).** | The base is the dull part of the piece at tab 7 and the same up-facing surface is what reads as grey glass on every temple stand (mine: `cr-desk-temple-06` front base #94733d 58.8 %, third base #98753d 59.9 %, against stems at 69 %). It fell from 63.0 to 54.8 in A2b. One cause, one fix. |
| 6 | P3-3: pool peak at the contact edge | **ACCEPT. Closed.** | Radial 173 178 182 185 184 185 181 175 169: flat to 2 %, no rise after the peak, foot / peak 0.93. A foot that is darker than the floor two radii out is what a base under its own flames does. At full size there is no ring. |
| 7 | F7: temple 8 floor 81.4 (82), oracle floor saturation 79.1 (78) | **Not ruled as misses; superseded by F14**, which re-tunes the floor. | |
| 8 | F6 at tab 11: 22.7 % at 0.1 to 0.25 cubit against 10 to 18 | **ACCEPT. Band restated to 12 to 24 % total (bake plus term).** | 17.9 % of it is the bake's own occlusion, which step 14 re-bakes. By eye the chest sits and is not heavy. Re-read after the step 14 bake; if the bake alone gives over 18 %, the term drops to 0.06. |

Changes the builder made to my wording, all accepted: the object floor at 0.95 on up-facing faces only (my 0.72 was wrong through AgX, and the catch on the temple wings was the right catch); the pool's saturation from the grade, not a lamp tint; the temple cream traced to the furniture's own reflection by lamp-off. `interiorSaturationHi` is accepted on the spot-check evidence (0.23 to 0.51 / 255 on nine untouched shots).

## 3. A2b items

| Item | Result | Note |
|---|---|---|
| 1 Scripts | **PASS** | `walk-lamp-off.mjs`, `walk-gold-scan.py` in the repo; veil boxes corrected to cloth only. |
| 2 F1 walls | **PASS on a, b, d and (restated) c; new P1 F13** | Variation arrived, at the wrong spatial scale. |
| 3 F3 shade, P3-1, P3-3 | **PASS tabernacle; temple accepted as ruled** | Altar faces 1.26, pool 56.8 % / 184.6. |
| 4 F2 temple furniture, haze | **PASS** | 67.6 to 71.8 %; wall near the stands 66.8 against 73.7. A trace of veil remains on the right of temple 6; accepted. |
| 5 F9 hue, F8 oracle | **PASS on the band as written; band tightened (F14)** | Oracle 132.1 / 73.8 % / mean 0.478. |
| 6 F7 temple floor | **PASS on luma; hue reopened under F14** | No channel under 28. |
| 7 F4, F5, F6, P3-2 | **PASS** | Top / sides 0.793, hue 38.3 against 39.8; frame dip 10.2 % (low end, fine); wings 18 / 16 %. |
| 8 F10 | **Diagnosed, ruled (shader)** | Good diagnosis; the removed sun-share term is the right thing to have removed. |
| 9 Exit | **PASS** | 100 PNGs, 0 errors; gates clean; tsc clean; gallery 270 / 271, games' two freeze gates as expected. |

## 4. Findings

Format: **file / what / target / code / check**.

### P1

**F13. The hammering reads as stains, not as beaten metal.**
- Files: `cr-desk-tabernacle-11` (wall x .05 to .45, y .05 to .30), `cr-phone-tabernacle-11`, `cr-desk-tabernacle-08`, `cr-desk-temple-10`.
- What: soft dark clouds 20 to 60 px across inside every sheet. Mine, luma of the wall patch split into bands by Gaussian blur radius, std per band at 2880 width, A2 -> A2b: tab 11 2-8 px 0.58 -> 1.02, **8-32 px 0.57 -> 1.79**, 32-96 px 0.32 -> 0.89; peak to peak of the 8 px low-pass 1.4 % -> 7.3 % of the mean. Temple 10 the same shape (8-32 px 0.51 -> 1.37, 1.8 % -> 6.1 %). At tab 11 a 52 cm sheet is about 330 px, so 1 cm is about 6 px: the energy sits at 4 to 10 cm, which is the 9 cm octave at tilt 0.15 x 1.4. Hand-beaten leaf dimples at 1 to 3 cm. At 9 cm it is a damp wall. In the Most Holy Place this is the frame the walk ends on.
- Target: keep the amount, change the scale. Wall leaf (`leaf`, `carved`): the fine octave carries the surface, the 9 cm octave is a trace. Inner rooms at tab 11 and temple 10 on my patch: 2-8 px band std >= 1.3, 8-32 px <= 1.0, 32-96 px <= 0.5, low-pass peak to peak <= 4 %. Holy Place and hekhal (tab 8): 8-32 px <= 1.4 (now 1.70), in-sheet std >= 2.5 kept. Sheet-to-sheet means, the evenness gate and the +-4 % albedo cap unchanged. No new term: this is the two existing amplitudes and, if needed, a 4 cm octave between them.
- Code: `src/walk/render/chunks.ts` `normal_fragment_maps`, the `hamH` line (about 281 to 283): `0.15` at `/ 0.09` down to about 0.06, `0.05` at `/ 0.02` up to about 0.10; make the pair a per-finish define beside `WALK_HAM` (`illumination.ts` `FINISH`) so `ark` and `statue` are not touched. Note the fine octave fades at `hamFp` 0.007 to 0.02: check it is still alive on the phone at tab 11; if it has faded there, the 4 cm octave is what the phone sees. The `walkHam` share kept inside `WALK_EVEN_PLANE` (about line 610) takes both octaves: confirm it follows.
- Check: add `bands` to `scripts/walk-gold-scan.py` (the four numbers above, fixed patch, both rooms); evenness gate within +-0.5; full-size look at tab 11 desk and phone.

**Carried P1, phase B and C (not re-examined beyond the sheets):** N3 black ceiling patches (still in `cr-phone-tabernacle-10` and the top-left of `-07`); R4 ark timber; N4 ark exterior clipping; nehemiah 10 phone pose; the cherub figures (temple 10: robes are exactly the wall, #ac812d both, mine).

### P2

**F14. The temple is one yellow.**
- Files: `cr-desk-temple-06`, `-07`, `-10`; `cr-phone-temple-07`, `-10`.
- What: hekhal wall 41.1 to 41.5 degrees (mine, temple 7), furniture 42.2 to 42.4, floor 38.9 to 39.0. Phase A2 was 36.8 / 38 / 35.4: too orange. A2b overshot. At saturation 70 % and luma 150 and up, 42 degrees is lemon; a floor at 39 degrees and luma 100 is olive. With every surface inside 3 degrees the oracle is a single mustard field: frame std 0.066 desk, 0.073 phone (0.115 / 0.124 in A2). The tabernacle, at 38.7 to 40.6, reads as gold: that is the mark.
- Target: band tightened from 38 to 43. Wall and furniture mid-tones 38.5 to 41.0 at all ten stops, temple furniture no more than 1.5 degrees from the temple wall. Temple floor **34.0 to 37.0** at stops 7 to 10 (the spec hexes are 36.6 to 37.6) and at least 3 degrees redder than the wall beside it; luma 85 to 97 (mid-band, not the top); saturation <= 78; no channel under 16. Temple 10 frame std >= 0.075 desk. Tabernacle unchanged within +-0.5 degree.
- Code: the shift is the room, not the albedo (the same `furniture` finish gives 40.0 to 40.5 in the tabernacle): `src/walk/temple-main.ts` hekhal / oracle zone grade and `looks.ts` temple look (`tint`, `highlightTint`, `interiorSaturationHi: 1.33`); `interior-env.ts` line 31 `g = L * 0.98` is shared with the tabernacle, so leave it, or split it per walk. Floor: `illumination.ts` `FINISH.floor.color` 0x89653a is already 33 degrees; the 39 comes from `env: 1.8` reflecting the yellow wall band: lower `env` toward 1.4 and raise the colour to hold luma.
- Check: scan hue on the existing rows; add `temple-08 floor`, `temple-10 floor` hue to the pass list; brightness gate; phone temple 7 contrast (expect >= 0.095).

**F12. Up-facing furniture gold is grey: lampstand bases.**
- Files: `cr-desk-temple-06` (bases at x .70 to .78, y .90 to .94 and x .445 to .475, y .62 to .64), `cr-phone-temple-06`, `cr-desk-tabernacle-07` (scan `lamp-base`).
- What: bases 58.8 and 59.9 % (mine) at luma 118 to 120 against stems at 69 % and 156; tab 7 base 54.8 %. They look like frosted glass discs under gold stems. Cause is the one F4 had: an up-facing gold face reflects the ceiling level and comes back dull and desaturated.
- Target: every lampstand base, both walks: saturation >= 64 %, hue within 2 degrees of its own stem, luma 0.72 to 0.90 of the stem (a base is in its arms' shade; it must stay darker, it must not go grey).
- Code: the up-facing floor from A2b item 7 (`chunks.ts`, the object floor keyed on how far a face looks up) exists only inside the even box. Give `furniture` the same floor in the lamp rooms at a lower value (start 0.80), still a floor on a reflection, never above the level the wall is seen at, no direction, no lamp weight. It is not a light and it must not reach the inner rooms' objects twice: inside the even box the 0.95 rule alone applies.
- Check: scan rows `temple-06 base`, `tabernacle-07 lamp-base`; `walk-even-room.test.ts` (the furniture floor is zero-effect on `ark` and `statue`); lamp-off A/B unchanged.

**F10. Pale quadrilateral on the hekhal floor.** Ruled in section 2. Target as before: no straight tone step over 8 % on the hekhal floor (now 17.8 %). Code: `chunks.ts` about lines 502 to 547: for `WALK_GROUND` with `WALK_LEAF` (the gold floor) inside the temple house, the irradiance that reaches the multiple-scattering term is the zone's flat level (a uniform, set so the open floor at temple 7 and 9 holds within +-3 luma of now), not the texel; `walkContact * walkShade` still multiply it, so tables and stands keep their seats. The lightmap texture, the bake and every non-metal surface are untouched. Check: scan `step floor column x .04-.08` <= 8 %; floor rows inside F14's band; under-table ratio at temple 7 still 15 to 25 %; and on the capture, look along the hekhal walls for the same patch: if a wall shows one, report it, do not extend the change without a ruling.

**Carried P2:** F11, P2-17, N5 (flames still white diamonds at temple 6 and 7), N7 (temple 10 `above` margin -10.6 on WebKit desk is wing, as before), N8, sockets, door frames (still salmon at temple 8 and 9).

### P3

1. **F15. Seams on the mercy seat.** `cr-desk-tabernacle-11` (x .40 to .72, y .38 to .62): a hairline cross divides the cover into four sheets. The chest is overlaid (Ex 25:11) and may show sheets; the cover is one piece of pure gold (Ex 25:17) and may not. Target: no seam line on the cover's top or edge, in both rooms. Code: `illumination.ts` `applyArkGold`, the `crown` material: a define that skips the seam and per-sheet terms of `WALK_LEAF` (roughness seams +0.2 at about line 815, sheet tone at about 744). Check: profile across the top's centre line shows no dip over 1.5 %. A2c item 5.
2. **Temple floor mottle.** The floor's slabs carry the same soft clouds as the walls (temple 7, lower left) and read as suede. Goes with F13: slabs are polished; 8-32 px band <= 1.0 on a floor patch at temple 7.
3. **Phone temple 7 contrast**: watch item, section 2 row 3.
4. **Tab 11 contact** re-read after the step 14 bake, section 2 row 8.
5. **Tab 11 sockets** still concrete grey: step 14, as before.

## 5. Phase A2c: code only, now; shots later

Shader, grade and script edits. No capture, no bake, no dev server, no pose, no geometry. One commit per item. Allowed checks while the machine is held: `npx tsc --noEmit` and the node unit tests named below, and only if the main session says the machine can take them. Each commit message says **"unverified: awaits capture"**; nothing here is marked done until the shots are read. The church rules bind every item: no light, glow, rim, beam or brightening on or above the ark, the mercy seat, the cherubim or either inner room; sheen from normal and roughness only. F12's floor and F10's flat level are levels on a reflection or an irradiance, with no direction and no lamp weight.

1. **F13 hammer scale** (with P3-2 floor mottle). Per-finish coarse and fine amplitudes; `bands` added to `walk-gold-scan.py` and run on the existing A2b PNGs for the "before" row (reading PNGs is allowed).
2. **F14 temple hue and floor.**
3. **F10 floor patch** (shader, as ruled).
4. **F12 furniture up-faces.** Extend `walk-even-room.test.ts`.
5. **F15 mercy-seat seams.** Extend `ark-gold.test.ts` (the crown material carries the no-seam define).

**Shots needed when captures are allowed** (ride with phase B's first capture; no separate round): tabernacle 7, 8, 11 and temple 6, 7, 8, 9, 10 on four engines (32 PNGs), lamp-off pairs as in A2b including the masked temple 9, the scan with `bands`, both gates on the merged set, and the nine-shot spot check on palace, nehemiah and ark. Then I look at tab 11 and temple 7 and 10 at full size, desk and phone, before anything in A2c is called closed.

## 6. Phase B: what can proceed as code while bakes and captures are held

Order unchanged from the A2 review: 14, 15, 16, 14b, 10 and 11, 12 and 13. A2c lands first so phase B's first capture judges both.

| Step | Code-only now | Held until bakes / captures |
|---|---|---|
| **14** tabernacle | Socket material (silver per the spec, both rooms, P3-4); ceiling-curtain geometry for N3 (close the gaps the black shows through); P2-2 reading from existing shots | Tabernacle re-bake; N3 check (0.0 % under luma 20 in the top 40 % at phone tab 7, 10 and desk tab 10); F6 contact re-read |
| **15** cherubim | Figure builders for the temple pair and the mercy-seat pair (one face, two wings, robed, no halo, no light on or round them); N7 wall-only `above` box in `measure-mhp-evenness.py`; the phone temple 10 pose as a value in the tour table | Any judgement of the figures: this is modelling, and it is not accepted blind. First capture decides; expect a second pass |
| **16** oxen | Builder code | Shots |
| **14b** ark | Timber, post grain (P2-17) and cargo materials as shader and palette code; the storm URL hook | Ark and ark-storm bakes; storm capture |
| **10, 11** palace | Material code; pillar chart code | Palace bake |
| **12, 13** nehemiah | Crowd and massing builders; stop 10 phone pose value; slab | Nehemiah and dedication bakes |

Rule for all of it: geometry and figure work written without a look is a draft. Commit it flagged unverified, keep each step in its own commits so a step can be re-done after its first shots, and do not stack step 15's second pass on unseen first-pass figures. Bakes still needed: tabernacle, ark, ark storm, palace, nehemiah, nehemiah dedication. Temple: none.

## 7. Counts

- **P1: 6.** New, A2c: F13. Carried: N3, R4, N4, nehemiah 10 phone, cherub figures.
- **P2: 8.** A2c: F10, F12, F14. Carried: F11, P2-17, N5, N7, N8 (sockets and door frames stay in their steps under the spec's numbers).
- **P3: 5.** A2c: F15, floor mottle. Watch: phone temple 7 contrast, tab 11 contact after the bake. Carried: tab 11 sockets.
- **Closed by A2b:** F2, F3 (tabernacle met, temple ruled), F4, F5, F6, F7 (luma), F8, F9 (band met, then tightened into F14), F1 a, b, d and c as restated, P3-1, P3-2, P3-3, the lamp-off method and its temple 9 proof.
- **Targets changed here:** wall run 8 to 15 % -> 5 to 15 %; inner-room sheet means withdrawn; temple leg <= 0.90 and under-table 15 to 25 % in place of the shade-side ratio; temple altar faces withdrawn; hue band 38 to 43 -> 38.5 to 41.0 with a separate floor band 34 to 37; tab 11 contact 10 to 18 % -> 12 to 24 % total; phone temple 7 contrast >= 0.092.
