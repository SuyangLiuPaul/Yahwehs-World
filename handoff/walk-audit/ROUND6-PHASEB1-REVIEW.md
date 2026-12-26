# World 1.0.0 walks, round 6: design-lead review of phase B1

Written 2026-12-06 from `shots/walks-r6/phaseB1/` (branch `walks/r6`, tip 1fde55e) against ROUND6-SPEC, ROUND6-PHASEA2B-REVIEW, ROUND6-A2C-PHASEB-CODE-REPORT, ROUND6-PHASEB1-RUN-REPORT and models-r4 PLAN (`/Volumes/androidbuild/api-workers/models-r4/PLAN.md`, sections 1 to 3). Doc only: no product code changed, no browser, server, bake or build run.

`B1/` below means `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB1/`.

What I opened. At full size (2880 px, and 1:1 crops of the parts named): `B1/wk-desk-temple-10.png`, `B1/cr-desk-temple-10.png` (torso, feet, ark), `B1/wk-desk-tabernacle-11.png`, `B1/cr-desk-tabernacle-11.png` (cover, sockets), `B1/cr-phone-temple-10.png`, `B1/cr-phone-tabernacle-10.png` (ceiling), `B1/cr-desk-temple-04.png` (oxen), `B1/cr-desk-temple-07.png` (floor). At half size: `cr-desk` tabernacle 7, 8 and temple 6, 8. As sheets: `B1/look/temple-desk.png`, `tab-desk.png`, `phone.png` (24 frames), the nine `B1/spot/` frames, the four `B1/layers/strip-*.png` and the temple 7 panels 1, 2, 4, 5 at 1440 px. Everything else is from the builder's scan. Numbers marked "mine" are PIL/numpy on a named box (fractions of width, height), Rec. 709 luma 0 to 255.

## 1. Verdict

**Phase B1 is not accepted. Steps 14, 15 and 16 stay open; A2c is half closed. A fix pass (B2, section 8) comes before step 14b.**

Three things decide it:

1. **The cherubim are wrong in form and in material (P1).** The oracle pair is a polished gold mannequin of a modern man: cropped hair, a short-sleeved belted tunic, bare forearms, sandals with toes, arms held out from the body, feet hanging above the floor with a shadow under them, and an under-robe that reads as lit from inside. Its highlights clip (max 254, 0.5 to 1.3 % of figure pixels over 240) in the one room where nothing may shine. The cover pair reads as two feather fans with a doll hung under each. The wings' feather tracts are the one good part.
2. **The picture is two layers deep (P1, the owner's new bar).** In the layer strips, baked light, AO, detail maps, lamp term and haze together move the inner rooms by less than 5 / 255 and the detail maps by 0.3 to 0.65, which is under the capture's own noise (0.4 to 0.5). The image is albedo under one environment, then a grade. That is why tabernacle 11 reads as yellow paint on plaster: the stains of F13 are gone and nothing took their place.
3. **F10 was never the lightmap (new diagnosis).** The pale quadrilateral is in panel 1 of the temple 7 strip (lightmap, AO, maps and lamps all off) at the same level as in the final frame. It is the live sun coming through the house door: the temple's `hekhal` and `oracle` zones are not `sunless` (the tabernacle's are). That is also an open church-rule risk in the oracle.

What is right and stays: lamp-off holds at 1 / 255 on both veils and both inner rooms; floor mottle met; temple wall and furniture hue in band; lampstand bases are gold again (F12 temple); the chest's contact (22 %, 14 %); the mercy seat has no seam by eye; the wings' three tracts; the oxen are cattle with legs, horns and a dewlap; the spot check on the untouched walks.

## 2. A2c and phase B items

| Item | Result | Shot | Note |
|---|---|---|---|
| F13 hammer scale | **Stains closed by eye; item reopened as LS-3 / LS-4** | `B1/cr-desk-tabernacle-11.png`, `B1/cr-desk-tabernacle-08.png` | No clouds at full size. 8-32 px 0.74 and 0.55 met. What is left is a regular orange-peel on flat yellow: not stains, not metal. Thresholds restated in section 3, Q6. Tab 8 in-sheet std 2.21 (< 2.5): not met, folded into LS-4. |
| Floor mottle | **MET** | `B1/cr-desk-temple-07.png` | 8-32 px 0.71. |
| F14 temple hue | **Walls and furniture MET; floor not met at 6 and 8** | `B1/cr-desk-temple-06.png`, `-08.png` | Apron 41.7 and altar 41.8: accepted, furniture band restated 38.5 to 42.0 and within 1.5 of its wall (both are). Floor: Q3. Tabernacle furniture moved +0.9 to +2.0 (table 37.6, altars 41.4, 41.8): caused by F12's own-gold scatter, expected; the +-0.5 clause is withdrawn for furniture, band 37.5 to 42.0 in the tabernacle. Walls held. |
| F10 floor patch | **NOT MET (22.4 %); cause found, section 5 G5** | `B1/cr-desk-temple-07.png` x .0 to .45, y .33 to .48; `B1/layers/wk-desk-temple-07-p1.png` | Mine, strip panels 1 to 7, patch box (.04,.40,.12,.46): 127.7, 127.4, 127.4, 127.6, 127.2, 127.2, 126.3 against 103.7 below it. Unchanged with the lightmap off. The table legs cast live shadows across it. Commit a4e190a is harmless and stays. |
| F12 up-faces | **Temple MET; tabernacle 7 accepted at 0.918** | `B1/cr-desk-temple-06.png`, `B1/cr-desk-tabernacle-07.png` | By eye the tab 7 base is gold and sits under its arms; ratio band restated 0.72 to 0.92. Phone `base` boxes catch the lit rim: re-seat (P3). |
| F15 cover seams | **MET by eye; scan row wrong** | `B1/cr-desk-tabernacle-11.png` x .40 to .72, y .38 to .62 | No hairline cross. The 11.5 % across y is the profile crossing the raised bead and the figures. Re-seat `seam` to the plate inside the bead, clear of both figures; the 1.5 % limit stays. |
| Step 14 sockets | **NOT MET (P1, G6)** | `B1/cr-desk-tabernacle-11.png` x .0 to .36, y .46 to .66; `B1/cr-desk-tabernacle-07.png`, `-08.png` | Flat blue-grey bevelled blocks (mine, strip #73634e mixed with shade, faces about #8f979d): painted skirting, not cast silver. Gold shows through every 8 mm joint as a bright slot. |
| Step 14 N3 ceiling | **Desk MET; phone NOT MET by eye (P1, G7)** | `B1/cr-phone-tabernacle-10.png` top half | Ragged dark navy saw-teeth at both ceiling edges (x .0 to .18 and .82 to 1, y .17 to .27) and a dark quadrilateral at top centre (x .40 to .58, y .03 to .06). The `black` row passes at 0.2 % only because the patches sit above luma 20. |
| P2-2 hem tint | **NOT MET at tab 9 (+17.6 %)** | `B1/cr-desk-tabernacle-09.png` | No red is visible by eye; the floor near the veil goes orange-brown in panel 7 only (grade). P2, H2. |
| F6 contact | **MET** | `B1/cr-desk-tabernacle-11.png`, `B1/cr-desk-temple-10.png` | 22 % and 14 %. `ARK_CONTACT` stays 0.10. |
| Step 15 oracle pair | **NOT ACCEPTED (P1, G1 to G3)** | `B1/cr-desk-temple-10.png`, `B1/cr-phone-temple-10.png` | Section 4 and 5. |
| Step 15 cover pair | **NOT ACCEPTED (P1, G4)** | `B1/cr-desk-tabernacle-11.png` x .30 to .70, y .26 to .58 | Section 5. |
| Step 15 N7, phone pose | **Regions ruled, pose rejected (P1, G8)** | `B1/cr-phone-temple-10.png` | Section 4. |
| Step 16 oxen | **PARTLY MET (P2, H1)** | `B1/cr-desk-temple-04.png` x .30 to .75, y .55 to .85 | Reads as cattle. Three to a side cannot be counted, the bronze is mottled foil, the bowl is faceted. |
| Tests, spot check, lamp-off | **PASS** | `B1/spot/`, `B1/lamp-off/` | 0.04 to 0.57 / 255 on nine untouched frames. |

## 3. Answers to the six questions (code report, section 7)

1. **Grey lamp scatter on the walls: fix it.** Wall leaf, carved leaf and the gold floor take the same `WALK_SCATTER_OWN` rule as furniture: scatter colour is the metal's own F0 times the lamp colour at the same luminance the grey gave, so no level, pool radius or shade ratio moves. Holy Place and hekhal only (it is inside the lamp term, which is zero in the inner rooms). Then re-read A2b's pool rows: pool luma within +-4 of 184.6, saturation 56.8 % may rise to at most 72 %, hue 38.5 to 41.0, lamp-off 1 / 255 unchanged.
2. **Silver: neither. The cool environment is the mistake.** Silver in a room of gold is warm: it mirrors gold walls and an earth floor. Drop `SILVER_ENV` for the sockets; they take the room's own environment (the one the gold takes) with silver's F0 (0.97, 0.96, 0.91), roughness 0.38 to 0.55 varied per socket. On-screen: Holy Place lit top #B4AC98 to #C2B9A2, sides #8C8470 to #9A917C, recess #5E5848; hue 40 to 55, saturation 10 to 22 %. Most Holy Place: top within -10 to +0 luma of the wall behind it, never above (the objects line holds). The spec's #B9BDC2 stays for silver in daylight (court hooks) and is withdrawn indoors.
3. **Temple 8 floor: no new lever.** The floor is darker there because it mirrors the veil and the lower wall, which is true. Band at stop 8 restated: luma 75 to 97, hue 31.5 to 37. Temple 6 floor-lit (hue 32.9, luma 107.6, sat 58.6) is the lamp pool on the floor under grey scatter: it is re-read after Q1; target there hue 34 to 38, luma <= 110, sat >= 64. The real floor fault is H3 (no ground response), not its level.
4. **The ghost: accepted until the next temple bake**, which nothing in this review asks for. The test stays. When a temple bake is next run for any reason the placeholders are deleted and the test with them.
5. **Yes: the plate takes the `ark` tone.** One piece, one tone (Ex 25:17-19). F4 top / sides restated 0.79 to 0.86.
6. **The builder's `bands` reader is the reader of record** (it is in the repo and runs on any folder). My A2b numbers are retired. Thresholds in its units, desk, inner rooms (tab 11, temple 10 wall L): 2-8 px >= 1.2 (LS-4 raises this), 8-32 px <= 0.80, 32-96 px <= 0.75, low-pass range <= 6.5 %. Holy Place (tab 8, temple 7): 8-32 px <= 1.1. Tab 11 meets these now (1.25 / 0.74 / 0.72 / 6.0); temple 10 misses 2-8 px (0.83). Phone tab 11 range 15.3 %: the box crosses a board joint; re-seat it inside one board (P3).

## 4. Rulings: gate regions and the cherubim's brightness

**4.1 Desk tabernacle 11, "max block deviation 14.9".** Not a wall block. The corner-strip box (.46,.10,.50,.35) now holds the far cover-cherub's wing from y .305 down (mine, row means: 148 to 150 down to y .30, then 131 to 138). Ruling: the strip is split, nothing is dropped: wall box (.46,.10,.50,.30); the rest of it, y .30 to .35, is already inside `objects` (.30,.28,.72,.80). When G4 shortens the wings the builder restores (.46,.10,.50,.35) if the overlay shows it clear, and says so. Expect block std back near 1.3; the F13 evenness target (within +-0.5 of 1.31) is read after that.

**4.2 Desk temple 10, `above_wall` +1.1.** Two causes, neither a glow. (a) The box's top edge (.40) clips the inner wing tips (max 253 in the box). Re-seat to (.42,.43,.58,.58): max 144. (b) It is compared with a wall mean that is two-fifths side wall seen at a grazing angle (mine: side walls 132.4, back wall 133.6 high, 135.0 low: the room's own floor-to-ceiling slope, 1.3). Ruling: `above_wall` is compared with the **back wall at its own height**: reference boxes (.38,.60,.45,.67), (.55,.60,.62,.67), (.37,.46,.41,.60), (.59,.46,.63,.60). Limit stays +0.5. On this frame: 134.8 against about 134.6. The old comparison keeps printing as a watch row. `ABOVE_MARGIN` 6 and its box are untouched.

**4.3 Phone temple 10.** The old boxes were fixed fractions of a camera that no longer exists; they measure figures now and are retired with that pose. This is not a loosening: the thresholds (std 6, dev 12, above 6, above_wall 0.5, objects 12) do not move and every figure pixel goes under `objects`. Rules for the new boxes, whatever the final pose (G8 changes it again): wall boxes cover at least 12 % of the frame in at least three boxes, one above the wings, one between the figures below the wings, one on a side wall; `above` and `above_wall` sit on the wall directly over the chest; `objects` boxes cover both figures whole and the chest. The builder draws them with `--overlay`, and the gate result does not count until I have seen the overlay. For the present pose, provisional (mine): wall (.25,.21,.70,.31) 133.8, (.33,.47,.72,.60) 134.2, (.80,.12,.98,.30) 133.3; `above_wall` (.44,.48,.70,.59) 134.1; objects (.0,.20,.50,.78), (.50,.33,1.0,.70), (.40,.60,.72,.74). Wall is even on the phone: 133.3 to 134.2.

**4.4 Are the cherubim too bright because of the material? Yes. It is a specular error, not a level error.**
- Mine, `cr-desk-temple-10`: left torso median 137.4, right 135.2, wing 140.1, against side wall 132.1 and back wall 134.4. The figures' level is right (+3 to +6).
- The fault is the tail: p99 228 to 242, max 254, 0.55 to 1.26 % of pixels over 240 (phone 1.33 %). `FINISH.statue` is roughness 0.30 on a dense, high-curvature mesh; the PLAN asked 0.5 and envMapIntensity 0.35. Every fold turns the wall band of the environment into a mirror streak. The spec forbids any gold pixel over 240, and in this room a streak is light on a cherub.
- The grade and bloom panel then lifts them further (run report, section 8). A pixel at 254 feeds bloom: that is a halo by another name.
- The under-robe is a second fault: mine, boxes (.285,.68,.355,.77) and (.63,.68,.70,.77): 143 and 141 mean, flat, against a wall of 132 to 135, with the legs showing through it. It reads as cloth lit from inside.

Fix, in this order (all in section 8, item 2):
1. `FINISH.statue`: roughness 0.52, `sheetRough` 0.10, env set so the figure's median is the wall's +-5 (start 0.80); no other finish moves.
2. A ceiling on a reflection inside the even box, the mirror of the up-floor: for objects (`walkObEven`), outgoing specular is `min(spec, evenLevel * 1.10)`. A level, no direction, no lamp weight. Define `WALK_OBJ_CEIL`; it applies to `statue` and `ark` (chest, cover, cover pair).
3. Bloom strength exactly 0 while the camera is in `most-holy` or `oracle`; unit test beside the lamp-term test.
4. The body mesh: weld, recompute normals with a 60 degree crease, two Laplacian passes on the robe; the blotched chest (`B1/cr-desk-temple-10.png` x .29 to .36, y .30 to .40) must go.
5. The under-robe is an opaque part of the same robe (G1), same finish, same level.

Accept (added to `measure-mhp-evenness.py` as rows, nothing removed): objects brightest 64 px block <= wall max + 12 (unchanged); figure p99 <= wall median + 20; no pixel over 200 anywhere in a temple 10 or tabernacle 11 frame, any engine; figure median within +-5 of the wall behind; under-robe box within +-5 of the wall. Lamp-off stays 1 / 255.

## 5. Findings

Format: **file / what / target / code / check**.

### P1

**G1. Oracle cherubim: the form is a modern man in a tunic.**
- `B1/cr-desk-temple-10.png` (x .22 to .52, y .18 to .86), `B1/cr-phone-temple-10.png`.
- What: cropped modern hair; short sleeves and bare forearms; rope belt over a knee-length tunic with a second, see-through skirt under it; open sandals, toes showing; arms out from the body in the model's A-pose; the head is not visibly bowed; the face stares level. PLAN section 2 asks: fully robed, arms down with hands open at the sides, long robe with vertical folds to the floor, hair bound, head bowed 12 degrees, calm and downcast.
- Target: one garment, neck to floor, sleeves to the wrist, vertical folds, no belt cord, no bare limb but hands and the front of the feet under the hem; hair long and bound with a fillet, covering the ears; head bowed 12 degrees so the brow line reads from stop 10; arms down, 8 to 12 degrees off the body. One face, two wings, no crown, no halo. Height 10.00, span 10.00, tips on the walls and meeting: unchanged and asserted.
- Code: `src/walk/cherubim.ts`. `man.glb` gives head, neck and hands only. The robe is built in code over it: a lofted body (shoulder, chest, waist, hem sections) with 14 to 18 fold ridges displaced along the fall, sleeves as lofted cones with folds, hem with a 2 cm thickness resting on the floor. Hair: a coded cap with a fillet band and a shoulder-length fall replaces the model's hair. If the builder cannot get shoulders and a neck that read as a person this way, stop and ask: the fallback is one Tripo generation from a robed clay reference on free credits (owner ruling 11-29), geometry only.
- Check: `cherubim.test.ts` (no vertex of the robe above the wrist line is skin; hem y = floor +-0.01 cubit); full-size look, both sizes; **church look at the capture before merge** (PLAN 2g).

**G2. Oracle cherubim shine and clip.** Section 4.4. Files as G1. This one is a church-rule item, not taste.

**G3. The figures float.**
- `B1/cr-desk-temple-10.png` x .25 to .37, y .78 to .86 and x .64 to .76: both feet hang over a dark ellipse with floor showing between sole and shadow.
- Target: soles on the floor (2 Chr 3:13), hem touching it; contact darkening 12 to 24 % in a 0.25 cubit ring, as the chest has.
- Code: `cherubim.ts` placement y (the model's origin is not its sole); add the two figures to `WALK_ENV.contacts` in `temple-main.ts`.
- Check: test: lowest vertex y within 0.005 cubit of the floor; scan row floor at foot / open floor 0.76 to 0.88.

**G4. Cover cherubim read as feather fans.**
- `B1/cr-desk-tabernacle-11.png` (x .30 to .70, y .26 to .58), `B1/cr-desk-temple-10.png` (x .49 to .55, y .64 to .72), `B1/look/phone.png` third frame.
- What: each wing is about three times its figure and spreads sideways past the cover's long edge; the near figure is hidden under its own wing with a pointed tail of robe below; neither reads as kneeling. Nothing here says "figure".
- Target (PLAN 3): kneeling upright, 0.60 cubit, facing each other, heads bowed to the cover. Each wing 1.0 to 1.15 times the figure's height, raised up and forward along the cover's long axis toward the other, arched, tips 0.03 cubit apart over the centre. No part outside the cover's plan outline by more than 0.05 cubit. From stop 11 both heads, shoulders and kneeling robes are in view. Plan coverage restated: wings cover at least 60 % of the cover between the two figures (the 80 % cannot be had with wings this size, and wings this size are the form). The space between and above stays empty.
- Code: `kneelingCherubGeometry` (`lean`, `sweep`, `broad`, wing root to tip length); same robe builder as G1 at small scale; plate and figures one tone (Q5).
- Check: `cherubim.test.ts` (outline, wing / figure ratio, gap 0.03); run-list item 9, the top-down capture, is now wanted, both rooms; full-size look at tab 11 desk and phone.

**G5. The live sun is inside the house (cause of F10; open risk in the oracle).**
- `B1/cr-desk-temple-07.png`, `B1/layers/wk-desk-temple-07-p1.png`.
- What: `src/walk/temple-main.ts` lines 54 and 55: `oracle` and `hekhal` have no `sunless: true` (`src/walk/main.ts` 72, 73 have it). `chunks.ts` 510 therefore lets the directional light in wherever the shadow map says the door is open: a pink-pale sheet on a metal floor, 23 % over the floor beside it, with noise tiles in it. In the oracle the only thing keeping direct sun off the ark is a shadow map.
- Target: hekhal and oracle are lit by their lamps and their room, never by the directional light. Hekhal floor: no straight step over 8 % (F10's target). Oracle: `sunOff` is 1 by construction.
- Code: add `sunless: true` to both zones. Nothing else. No bake.
- Check: unit test "the sun term is off in the oracle and the hekhal" beside the lamp-zero test, mutation-checked; scan `step floor column` <= 8 %; brightness gate at temple 6 to 10 (mean >= 0.33; if temple 7 or 8 drops under, raise hekhal `ev`, not the sun); look along the hekhal walls at temple 6 and 9 for any other sun shape.

**G6. Sockets are painted blocks.**
- Files in section 2. Target and colour: Q2. Also: the 8 mm joints show the gold wall behind as a lit slot: close each joint with a 4 mm dark seam (a recessed quad in the socket material, roughness 0.8), not a gap. Cast, not machined: bevel 6 mm with a soft roll, the same hammer normal at half the wall's amplitude, per-socket tone +-3 %, tarnish (albedo toward #5E5848, roughness +0.2) in the bottom 15 % and at the joints.
- Code: `illumination.ts` `sanctuarySilver`, `SILVER`; `tabernacle.ts` about line 501.
- Check: scan socket patches re-seated with the overlay: hue 40 to 55, saturation 10 to 22 %, top luma as Q2; tab 11 objects line; by eye at tab 7 and 11, both sizes.

**G7. N3: the phone ceiling still carries dark saw-teeth.**
- `B1/cr-phone-tabernacle-10.png`, also `B1/wk-phone-tabernacle-10.png`.
- What: turning AO off removed the black; the same pinch is in the baked light on the linen, in texel steps. Plus one dark quadrilateral at top centre (a shadow with no caster in view).
- Target: the ceiling linen is evenly lit cloth to its edges.
- Code: the linen ceiling takes the zone's flat level in place of the lightmap texel (the F10 pattern, which is right here: `WALK_AO_OFF` material in `tabernacle.ts`, level `WALK_INTERIOR_FILL`); find the top-centre caster (a clasp panel or the ridge) and set `noCast` on it. No bake if this is shader only.
- Check: new scan row `ceiling-dark`: in the ceiling box, share of pixels under 0.70 of the ceiling's median luma <= 0.5 % at phone tab 7, 10 and desk tab 10 (the `black` row stays).

**G8. Phone temple 10 cuts the near figure.**
- `B1/cr-phone-temple-10.png`: the near cherub loses its left third, its outer wing and one foot to the frame edge. Rejected on sight, rule 8.
- Target: both figures whole, foot to crown, the chest between them, the four inner wing tips in frame; the outer tips may leave the frame only if both bodies are whole. If the room cannot give that at field 78, pull to the veil line on the centre axis and tilt up; a frame of two whole figures and the chest beats a diagonal.
- Code: `PORTRAIT.temple[10]`; then the regions by 4.3.
- Check: `walk-framing.test.ts`; overlay to the lead.

**G9. Layers 3 and 4 are missing: the sanctuaries' gold is yellow paint.**
- `B1/cr-desk-tabernacle-11.png` (walls, chest), `B1/cr-desk-tabernacle-08.png`, `B1/cr-desk-temple-10.png` (walls), the four strips.
- What (mine, mean abs difference between neighbouring strip panels, 0 to 255; noise floor 0.4 to 0.5 read from the haze panel, which is empty): detail maps add 0.56 (tab 9), 0.29 (tab 11), 0.65 (temple 7), 0.32 (temple 10). Baked light adds 0.64 and 0.51 in the inner rooms. The grade adds 9 to 13. So the materials say nothing and the grade says everything. Tab 11's wall is #c69228 with p5 to p95 of 145 to 153: one colour.
- Target: sections 6 and 7 (LS-3, LS-4). In the inner rooms this is the whole picture, because LS-5 must stay flat there by rule.
- Code and check: section 7.

**Carried P1 (not re-examined):** R4 ark timber, N4 ark exterior clipping, nehemiah 10 phone pose. (The A2b "cherub figures" P1 is now G1 to G4.)

### P2

- **H1. Oxen and Sea.** `B1/cr-desk-temple-04.png`. Twelve overlap into one mass; the bronze is mirror-mottled; the bowl shows its polygons and hides the animals. Target: each ox's shoulder under the rim and its head and forequarters clear of it; 0.25 cubit of daylight between neighbours at the shoulder so three count as three from stop 4; `Molten bronze` roughness 0.48 to 0.58 with patina in the hollows (value swing <= 12 %); smooth normals on the bowl (no facet edge over 2 % luma). Code: `swapSeaOxen` radius and scale, `castBronze`, the Sea's lathe segments.
- **H2. Tabernacle floor: two floors, and the grade tints it.** Pale washed sand at 7 and 8 (near #d9c4a0), dark brown earth at 11 (#6d563e), orange-brown by the veil at 9 (`rg` +17.6 %). Target: one floor material; Holy Place mid-tone luma 120 to 150, Most Holy Place 85 to 100 under its own exposure; `rg` under the hem within 8 % of mid-floor read on strip panel 6 and within 10 % on the final frame. Code: `looks.ts` tabernacle interior saturation at low luma; `main.ts` zone `ev`.
- **H3. Temple floor has no ground response.** `B1/cr-desk-temple-06.png`, `-08.png`: brown linoleum. Target: LS-8, hekhal.
- **H4. Hekhal is empty** (P2-9 carried, now due): ten bare tables with sunken tops. Target: LS-1.
- **H5. Flames are white diamonds with a bloom ball** (N5 carried). Target: a flame shape 1 : 2.5, core #FFE9B0, edge #FF9A3C, no pixel over 250 outside a 6 px core, bloom radius <= 1.5 flame heights.
- **H6. Door frames are salmon** (P2-8 carried): `B1/cr-desk-temple-08.png`, `-06.png`, `-09.png`. Gold-leaf range.
- **H7. The grade is the largest layer** (9 to 13 against a stack total under 8 before it). Target after LS-3 to LS-6 land: panel 7 against panel 6 <= 8 in every strip, and no hue move over 2 degrees on gold.
- **H8. Wall lamp scatter** (Q1).
- **H9. Wings against the wall.** Wing median 140 on a wall of 132 to 134: 5 %. With G2's roughness they must separate by relief: under-feather recesses 10 to 18 % under the feather faces, no edge brighter than wall + 12.
- **Carried P2:** F11, P2-17, N8.

### P3

1. `seam` row re-seated inside the bead (section 2).
2. Phone `bands` box at tab 11 inside one board; phone `base` boxes at temple 6 and tab 7.
3. Tab 7 base ratio band 0.72 to 0.92; temple furniture hue band to 42.0.
4. Ghost removed at the next temple bake (Q4).
5. The temple's cover pair is the tabernacle's generator: check G4 in both rooms.
6. The layer-strip script: add a phone engine and split panel 4 into 4a (normal and bump) and 4b (roughness and wear), so LS-3 and LS-4 can be read apart.

## 6. The layer stack, stop by stop

The owner's reference (12-06) builds a night alley as eight layers. Ours, mapped: **1** model and clutter, **2** base colour, **3** texture (wear, grime), **4** shading (roughness and specular variation), **5** lighting (one motivated key), **6** volume (haze, shafts), **7** particles and weather (flame, smoke, dust, rain), **8** ground response and grade. Score 0 absent, 1 present but wrong, 2 works, 3 holds at full size. Sanctuary rows from the strips and frames; the other three walks from the spot frames only (first reading, re-scored on their own captures).

| Stop | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Weakest, and why |
|---|---|---|---|---|---|---|---|---|---|
| Tabernacle 7, lampstand | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 1 | **3.** The lamp pool on the wall is the best light we have; it falls on a wall with no wear and a floor with no scuff. No tongs or trays (Ex 25:38). |
| Tabernacle 9, incense altar | 1 | 2 | 1 | 1 | 1 | 0 | 0 | 1 | **7 and 5.** An altar of incense with no smoke and no lit side; the veil's cloth is the only texture. |
| Tabernacle 11, ark | 1 | 1 | 0 | 0 | even by rule | none by rule | none | 1 | **4.** With light held flat, roughness and relief are the only tools, and they add 0.29. Flat yellow, flat chest, fan wings. |
| Temple 6, 7, hekhal | 0 | 2 | 0 | 1 | 1 | 0 | 1 | 0 | **1 and 5.** Bare tables, no vessels; seventy flames change the frame by 4.0. The sun sheet (G5) is a second, wrong key. |
| Temple 10, oracle | 1 | 2 | 0 | 1 | even by rule | none by rule | none | 1 | **4.** Mirror figures against matte walls: the roughness is backwards. Then 1 (form). |
| Temple 4, the Sea | 1 | 2 | 1 | 1 | 2 | 0 | 0 | 1 | **4.** Foil bronze, faceted bowl. The sun and the cast shadow are right. No water seen (layer 8). |
| Ark 6, stalls | 2 | 1 | 1 | 1 | 0 | 0 | 0 | 0 | **5.** Flat ambient, no source: no lamp, no window light. Pale clean planks, wall bays with white dashes. |
| Ark 10, upper deck | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 0 | **1.** Cream voxel cargo in the foreground; white bays down both sides. |
| Palace 6, forest house | 2 | 2 | 1 | 1 | 1 | 0 | 0 | 1 | **5.** The baked light stair-steps down every pillar; the window light has no shaft. |
| Palace 10, throne | 1 | 1 | 0 | 1 | 1 | 0 | 0 | 1 | **2.** Red patterned wallpaper; lump lions; straw gold. |
| Nehemiah 2, the wall works | 1 | 2 | 0 | 1 | 2 | 0 | 0 | 0 | **3.** Clean blocks, smooth sand, flat brown slabs on the ground; no dust under working feet. |
| Nehemiah 6, procession | 1 | 1 | 1 | 1 | 2 | 0 | 0 | 0 | **1.** One body, one robe, in a tight block. |
| Nehemiah 10, the house | 0 | 2 | 0 | 1 | 2 | 0 | 0 | 0 | **1.** A box on a dune. |

Across the set: layer 6 is zero everywhere, layer 7 is flames only, layer 3 is the weakest layer of the product, and layer 5 is right only where the real sun does it.

## 7. Layer-stack acceptance items (added to phase B and C; every step from here is judged on them)

Measured with `scripts/walk-layer-strip.mjs` (P3-6 extends it) at the stops named, WebKit desk and one phone engine, panel-to-panel mean abs difference 0 to 255 over the frame unless a box is given. The church rules outrank every item: in `most-holy` and `oracle` the lamp term is exactly zero, haze is exactly zero, bloom is exactly zero, the sun is off, nothing is added on, over or round the ark, the cover or the cherubim, and the evenness gate decides.

- **LS-1 Model and clutter.** Each stop shows the things the text puts there, and nothing else. Tabernacle Holy Place: tongs and trays by the lampstand (Ex 25:38), dishes, pans, bowls and jars on the table with the bread (Ex 25:29-30), ash and coals on the incense altar. Hekhal: twelve loaves on each table in two rows, basins, snuffers, bowls, ladles and firepans on and beside them (1 Kgs 7:48-50). Both inner rooms: nothing added; the room is the ark and, in the temple, the two cherubim. Ark: straw, feed sacks, water jars, rope coils, pitch buckets, tools, hanging lamps, dung swept to the stall edges. Palace: cups and vessels of gold on a table (1 Kgs 10:21), cushions on the throne. Nehemiah: dressed and undressed blocks, rubble heaps, mortar tubs, baskets, ropes, timber, and a sword or spear by every builder (Neh 4:17-18). Count: at least 6 distinct prop kinds in view at every interior stop outside the inner rooms; every prop textured, grounded and with a contact shadow.
- **LS-2 Base colour.** Every named surface inside its spec hex band on panel 2; no two unlike materials within 6 degrees of hue and 8 luma of each other in the same frame (gold wall against gold floor, cedar against copper).
- **LS-3 Texture: wear on every surface.** No clean CG gold, stone, timber, bronze or cloth. Gold leaf: lifted sheet edges 6 to 10 % darker in a 3 mm band, fine burnish scratches along the hand's stroke, dust dulling the lowest 0.3 cubit (roughness +0.15, value -5 %), soot above each lamp in the Holy Place and hekhal only (a soft 0.6 cubit plume, value -8 % at most). Inner rooms: hammer marks, sheet edges, burnish and floor-edge dust only; no soot, no stain. Timber: pitch seams, rub marks at shoulder height on posts, scuffed walk lines, damp at the ark's door. Stone: chipped arrises, lime streaks, dust in the joints. Earth floors: a walked path, scuffs, pebbles, darker at the walls. Measure: panel 4a + 4b against panel 3 >= 2.0 at Holy Place, hekhal, ark, palace and nehemiah stops, >= 1.2 in the inner rooms with the evenness gate passing; no tiling period visible at 1440 px; band-limited (no moire on the phone).
- **LS-4 Shading: roughness variation.** Every metal and every polished surface carries a roughness range, not a value: gold wall 0.30 to 0.52, furniture 0.16 to 0.34 with burnished edges, statues 0.45 to 0.58, floor 0.40 to 0.55 with worn paths 0.08 smoother, silver 0.38 to 0.55, bronze 0.45 to 0.60. On screen: gold patch (200 x 200 px at 1440) luma std >= 6 at Holy Place and hekhal stops; inner rooms in-sheet std >= 2.5 and `bands` 2-8 px >= 1.3; no gold pixel over 240 outside a flame (over 200 in the inner rooms).
- **LS-5 Lighting: one motivated key per scene, named in the stop's notes.** Holy Place: the lampstand. Hekhal: the ten lampstands. Court scenes: the sun. Ark decks: hanging oil lamps, with the window and the door as the key where they are in view. Forest house: the sun through the three rows of windows (1 Kgs 7:4-5). Throne hall: the porch opening. Nehemiah: the sun. Measure at lamp stops: panel 5 against panel 4 >= 6.0 (now 4.0 at temple 7, 5.5 at tab 9); lit side to shade side of furniture 1.4 to 1.8 where a piece has a shade side; wall within 3 cubits of a stand 25 to 40 % over the far wall. No second key: the directional light is off in every sanctuary room (G5). Inner rooms: panel 5 against panel 4 at the noise floor (<= 0.6) and the unit tests for exact zero; lit evenly, never as a revelation.
- **LS-6 Volume: only where a source earns it.** Holy Place and hekhal: thin incense haze, `dust` 0.02 to 0.05, denser within 2 cubits of the incense altar; panel 6 against panel 5 between 1.0 and 3.0; it must not wash the furniture (A2's cream). The tabernacle's door sliver keeps its shaft. Ark: shafts from the window and the door; storm: none. Forest house: shafts between pillars. Nehemiah: work dust, back-lit. Inner rooms: `dust` exactly 0, by test. No shaft, beam or cone anywhere in view of an ark of the covenant.
- **LS-7 Particles and weather.** Flames flicker (+-6 % level, 0.1 cubit sway) and are flame-shaped (H5); a thin smoke thread from the incense altar; motes only inside a shaft. Ark storm: rain streaks seen through the door and window, drips along the opening's head, splash rings on the ramp and sill. Nehemiah: dust puffs at feet and at the lime pit. Phone tier: 300 particles at most per stop.
- **LS-8 Ground response and grade.** Every object has a contact shadow, 12 to 24 % in a 0.25 cubit ring; none floats (G3). Tabernacle: dust floor, scuffed. Hekhal: each flame leaves a stretched highlight on the gold floor from the lamp term's own specular, peak <= 200, fading within 4 cubits; furniture darkens the floor under it 15 to 25 %. Court: the laver's and the Sea's water mirror the sky with a slow ripple (temple 4 shows none). Ark storm: `wet` 0.6 within 6 cubits of the door and under every drip line, the doorway's light mirrored in the wet planks, puddle rings; dry decks elsewhere. Palace: polished stone carries a dull reflection of the pillars. Nehemiah and all courts: dust, footprints on the walked lines. Grade last and light: panel 7 against panel 6 <= 8, no gold hue move over 2 degrees, nothing clipped.
- **LS-9 It holds while walking, on a phone.** Each read stop is also captured at yaw -35 and +35 degrees and from the midpoint of the path to the next stop, phone tier, through the `__stage` hook. The same items hold on those frames; no light, highlight or reflection may slide onto an inner-room object as the camera turns (objects line and the over-200 rule on all three). Frame time on the phone tier, logged by the capture, no worse than 1.10 of phase B1's per walk.

## 8. Work list for the next builder, in order

One commit per item; `npx tsc --noEmit`, `npm run test:gallery`, `node scripts/walk-glsl-check.mjs` before each; every message states before and after from the same scan. Take the GPU lock for any capture or bake; never a bake and a capture together.

**B2: the B1 fixes (tabernacle and temple).** Bakes: **temple none; tabernacle only if `data-lightmap` says `mismatch`** after items 4 and 6 (the cover pair is dynamic and the socket change is material plus a seam quad: if the seam quads are baked geometry, one tabernacle bake after item 6).

1. **G5** `sunless: true` on `hekhal` and `oracle`, with the test. Bloom zero in both inner-room zones, with the test.
2. **G2** statue roughness and level, `WALK_OBJ_CEIL`, body normals; the four new gate rows.
3. **G1, G3** oracle pair: coded robe, sleeves, hair, bowed head, arms down, soles on the floor, contacts.
4. **G4** cover pair re-proportioned; plate in the `ark` tone (Q5).
5. **G8** phone temple 10 pose; gate regions by 4.1 to 4.3; overlays written to `phaseB2/overlay/` for the lead.
6. **G6** silver (Q2), seams, cast surface.
7. **G7** ceiling linen at the flat level; the stray caster; the `ceiling-dark` row.
8. **H8** wall and floor lamp scatter in the metal's own colour (Q1); re-read the pool rows and temple 6 floor-lit.
9. **G9** LS-3 and LS-4 on sanctuary gold, silver, bronze and the tabernacle floor (H2); strip script P3-6.
10. **H4, H5, H3** hekhal and Holy Place clutter (LS-1), flames (LS-7), incense haze and smoke (LS-6, LS-7), floor highlights and contacts (LS-8).
11. **H1** oxen spacing, bronze, bowl normals; water in the Sea and the laver (LS-8).
12. **H6, H9** door frames; wing relief. P3 items 1 to 3.
13. **Capture B2** into `shots/walks-r6/phaseB2/`: tabernacle and temple, all stops, four engines; lamp-off plain and masked; scan with overlay on all four prefixes; both gates on the merged set; strips at tabernacle 7, 9, 11 and temple 4, 7, 10 on desk and phone; LS-9 frames at tabernacle 7, 11 and temple 7, 10; top-down chest capture in both rooms; nine-frame spot check. Then stop for the lead's review. Step 14b's code may be written meanwhile; it is not captured in the same run.

**14b: Noah's ark.** Bakes: **ark, then ark storm**, after the geometry and lamp work, one at a time.

14. Storm URL hook (small, first).
15. R4 timber, P1-8 ceiling planks, P2-17 post grain, with LS-3 (pitch seams, rub marks, scuffed walk lines) and LS-4 (timber roughness 0.82 to 0.95, no specular streak); the white wall bays never brighter than the floor mean + 15 %.
16. LS-5: hanging oil lamps as the key on each deck (the lamp term, reused; positions in `ark-main.ts`), the window and door as key where in view; LS-6 shafts from them; LS-1 cargo and stall clutter replacing the voxel sacks.
17. N4 exterior clipping; P1-14 animals within 15 m of a stop (or moved out of view).
18. Storm variant: LS-7 rain, drips, splashes; LS-8 wet deck by the door, puddle rings; no shaft.
19. Bakes, then capture ark and ark storm, strips at ark 3, 6, 10 and storm 6, LS-9 frames, gates, spot check. Review.

**10, 11: the palace.** Bake: **palace**, after the pillar charts.

20. Step 10 materials: beaten-gold shields and cups (LS-3, LS-4), ivory and gold throne, lions that read as lions (PLAN 4), throne-hall cedar panelling in place of the wallpaper (P2-14).
21. Step 11 pillar chart density and dilation; P2-13 terrain. LS-5: window light as the key with LS-6 shafts between the pillars; LS-8 dull pillar reflection in the floor; LS-1 vessels and cushions.
22. Palace bake, capture, strips at palace 3, 6, 10, LS-9 frames, gates. Review.

**12, 13: Nehemiah.** Bakes: **nehemiah, then nehemiah dedication.**

23. Step 12 procession and crowds (six robe colours, four bodies, spacing; Neh 12:31-42), stop 6 pose, stop 10 phone pose, the black box removed; LS-1 works clutter with weapons to hand.
24. Step 13 the house's massing (Ezra 6:3-4), no floating slab; P2-12 houses. LS-3 on all stone and sand; LS-6 back-lit work dust; LS-7 dust puffs; LS-8 footprints and dust on the walked lines.
25. Both bakes, capture both variants, strips at nehemiah 2, 6, 10, LS-9 frames, gates. Review.

Then spec steps 17 to 21 as written, each under LS-1 to LS-9.

## 9. Counts

- **P1: 12.** New: G1, G2, G3, G4, G5, G6, G7, G8, G9. Carried: R4, N4, nehemiah 10 phone.
- **P2: 12.** New or brought forward: H1, H2, H3, H4, H5, H6, H7, H8, H9. Carried: F11, P2-17, N8.
- **P3: 6.**
- **A2c:** floor mottle, F12 and F15 closed; F14 closed for walls and furniture, floor restated (Q3); F13 closed as stains and reopened as LS-3 / LS-4; F10 open, re-diagnosed (G5).
- **Phase B:** F6 contact closed. Steps 14, 15, 16 open.
- **Targets changed here:** furniture hue band to 42.0 (temple) and 37.5 to 42.0 (tabernacle); base ratio 0.72 to 0.92; temple 8 floor luma 75 to 97, hue 31.5 to 37; F4 top / sides 0.79 to 0.86; `bands` thresholds in the builder's reader; interior silver hexes; cover wing coverage 60 % between the figures; `above_wall` compared with the back wall at its own height; tabernacle 11 corner strip split at y .30; phone temple 10 regions redrawn under 4.3. No threshold in either gate script was moved.
- **Layer-stack items added:** LS-1 to LS-9.
