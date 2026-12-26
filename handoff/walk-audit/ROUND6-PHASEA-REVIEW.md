# World 1.0.0 walks, round 6: design-lead review of phase A (steps 0 to 9)

Written 2026-11-30 from `shots/walks-r6/phaseA/` against `base/`, ROUND6-SPEC, ROUND6-PHASEA-REPORT and commits ceb4c19..91d765f. Doc only: no code changed, nothing committed.

What I looked at: the before/after contact sheets for tabernacle, temple and ark (cr-desk), and the after shots for tabernacle 7 to 11, temple 6 to 10 and ark 0, 3, 5, 11 to 14 on desk and phone. WebKit and Chrome differ by under 2.3 of 255 mean per channel on every one of those stops, so I read Chrome and treat WebKit as the same picture. All numbers below are my own measurements on the phase-A PNGs unless marked "report". I did not review the palace or nehemiah sheets beyond nehemiah 10 phone and a base-to-after difference check (palace under 0.2 luma, nehemiah under 0.3 except stop 10).

## 1. Verdict

**Phase A is not accepted. Do a short phase A2 (section 4, no bakes) before phase B starts.**

What is right: the Most Holy Place and the oracle are even (all 8 gate files pass, the corner strip is gone), no lamp light reaches the veil or the rooms behind it, the checkerboard is gone, the ark is no longer salmon or plaid, the ceiling planks are one scale with no white streaks, the three dark stops are bright enough, and the gates were not loosened (regions were only added).

What is wrong, in order of weight:

1. `phone-tabernacle-07` is a frame full of blurred door cloth: the new pose puts the camera in the plane of the door screen. It "passes" the contrast gate because cloth has contrast.
2. The evenness fix flattened the objects as well as the walls. The ark of the covenant, the mercy seat and the temple cherubim are now pale shadeless ghosts in a flat orange room. It reads as unlit.
3. Gold still does not read as metal. Furniture is cream plastic with white outlines; walls are sponge-painted tan. The surface variation was done by albedo (up to about ±17 %), which the spec ruled out.
4. The lamp term gives a detached milky cloud on the wall, not a lit room: no shade side on furniture, no contact shadow, and the lit gold loses saturation.
5. One gate line still fails (phone tabernacle 8), and nehemiah 10 phone is still half sky, half sand.
6. The ark walls are still square tiles with one repeated knot and a repeated squiggle; cargo is still cream voxels.

## 2. Phase-A items

| Item | Ruling | Reason and target |
|---|---|---|
| Step 0 baseline, protocol | PASS | 4 sets of 67 in both folders, 0 mismatch, 0 not-settled, 0 page errors. See section 6 for `--gate`. |
| P1-1 evenness | PASS on the gate; side effect is new finding N2 | tab 11 std 1.24 / dev 3.6, temple 10 1.46 / 6.6. My wall profiles are flat (tab 11: 146 to 152 across the whole upper wall; temple 10 back wall 113 to 118). |
| P1-1 above-ark margin (+0.3 / +2.4 desk) | PASS for tabernacle; temple is finding N7 | Tab 11 +0.3 is inside block noise (std 1.24). Temple 10 +2.4 is the cherubim's inner wings inside the `above` box at y .30 to .37 (wings read 122 to 125, wall 113 to 118). Wall-only samples at y .45 and .55, x .40 to .58 read 115 to 117 against wall mean 117.2. No pool on the wall. |
| P1-2 corner strip | PASS | Strip region in the gate; corner reads 149 to 152 like the wall. |
| P1-3 gold | **REOPEN (P1)** | Section 3, R1. |
| P1-11 chest recess | PASS on colour (chest front #b48954) | The panels do not "part by relief shadow": that is N2, not the finish. |
| P1-4 lamp term | **REOPEN (P1)**; the zero condition PASSES | Zero check: veil brightness ratio after/base is uniform (tab 9: 1.070 to 1.083; tab 10 veil 1.074 to 1.087; temple 9: 1.546 to 1.572, the exposure change). No gradient toward any lamp. Code holds it three ways (camera flag, keep-out box, cloth define). The look is section 3, R2. |
| P1-5 brightness | PASS | temple 8 0.356 / 0.333, tab 10 phone 0.380; highest temple 7 0.502. But the new tab 10 phone pose exposes black ceiling: N3. |
| P1-6 phone poses | **REOPEN (P1)** | Section 3, R3; plus N1. |
| P1-7 ark interior | **REOPEN (P1)**, in part | Section 3, R4. Colour, plaid and moiré are fixed. |
| P1-8 ceiling planks | PASS | ark 11 #5a493d std 8.7, ark 13 #514439 std 7.0, one scale. Ark 12 std 15.5 on a lit patch: accepted. White openings at 13 are N8. |
| P2-17 post grain | NOT DONE, stays open | Grain still runs across every post and reads as stacked blocks (ark 5, 11). Do it with the ark re-bake in phase B (section 5). |

## 3. Findings

Format: **file / what / target / code / check**.

### Reopened

**R1 (P1). Gold is cream plastic and sponge paint (P1-3).**
- Files: `cr-desk-tabernacle-07/08/09/11`, `cr-desk-temple-06/07/08/09`, all phone equivalents.
- What: on-screen saturation is too low everywhere. Wall #b4854c to #bf9056 (HSV sat 55 to 62 %); lamp arm #b28852 (54 %); table #b3884c; temple table #a88555 (49 %); ark rail #cfaa75 (43 %); altar #c19c65 (48 %). The spec ranges sit at 66 to 77 % saturation. Every rounded gold part has a white outline (Fresnel going to white at grazing angles plus the +6 % wear term), which reads as toon edging. Walls show a cloudy blotch about half a metre across. Temple floor is grey-brown stone at stop 7 (#7f654a, sat 42 %) and near-black-brown leather at stop 8 (#53300b), with crease-like lines at the slab joints.
- Cause in code: `src/walk/render/chunks.ts` `WALK_LEAF`: `leafAmp = 2.8` times `0.12` mottle (about ±17 %) and `leafBlow` ±12 % are albedo terms; the comment says "one and a half times", the code says 2.8. The hammer normal (tilt 0.035 and 0.012) is invisible because the authored environment is flat across the ±22° plateau.
- Target:
  - Albedo variation in lit rooms no more than ±4 % in total (sheet ±2.5 %, mottle ±1.5 %, no `leafBlow`). Surface life comes from roughness and normal only.
  - Mid-tone saturation: wall leaf ≥ 68 %, furniture and ark ≥ 64 %, at tab 7, 8, 9, 11 and temple 6, 7, 9. Mid-tone hex inside the spec ranges (wall #B8892E to #C99A3A, furniture #C8962E to #D9AE4A, floor #6E4E1C to #8A6424).
  - No white edge: the brightest 1 % of gold pixels outside flames must still have saturation ≥ 40 % (highlight toward #E9C56A / #F3D98A, never toward white).
  - Gold patch luma std ≥ 6 at tab 7, 8 and temple 6, 7, 9, reached with the albedo cap above.
- Code: `chunks.ts` `WALK_LEAF` (albedo terms, wear term), the specular F90 for `WALK_LEAF` materials (tint it: `mix(vec3(1), F0, 0.7)`); `src/walk/render/interior-env.ts` (give the plateau a slope, for example 0.48 at -22° to 0.64 at +22°, still elevation only, so a 2° hammer tilt moves the reflection); raise hammer tilt to about 0.08 / 0.03 if still flat; `src/walk/render/illumination.ts` `FINISH` (floor colour and roughness); check what the tone mapper does to saturated warm mid-tones before raising albedo.
- Check: `scripts/walk-patch.py` on fixed patches (add them to the script as named regions, with saturation printed); evenness gate unchanged within ±0.5; `ark-gold.test.ts`; full-res look at tab 7 and temple 7.

**R2 (P1). The lamps make a cloud, not a lit room (P1-4).**
- Files: `cr-desk-tabernacle-07` (bright patch at x .66 to .74, y .10 to .22, #dbb079, sat 45 % against wall 58 %), `cr-desk-temple-06/07/09` and `cr-phone-temple-06` (milky haze round the lampstands), `cr-desk-tabernacle-08/09` (table and altar with no shade side and no shadow under them).
- What: the walls are metal with no diffuse, so the lamp shows only as a broad specular lobe at the mirror point, well away from the lampstand, modulated by the mottle. It reads as a stain. Furniture is uniformly lit. Nothing sits on the floor. Contrast std reached 0.090 (tab 8 desk), 0.096 (temple 7 desk), 0.094 (temple 7 phone) by my scan; the 0.10 target is met nowhere.
- Target (spec P1-4, unchanged, now stated as checks):
  - The brightest wall point is the point of the wall nearest the flames (within 1 cubit), and brightness falls off monotonically from there; at 3 cubits it is 25 to 40 % under the peak.
  - Lit wall keeps its saturation: within 5 points of the unlit wall.
  - Table, incense altar and lampstand base: lit side to shade side luma ratio 1.4 to 1.8.
  - A soft contact shadow under table legs, altar and lampstand base: floor 15 to 30 % darker at the foot, gone by 0.5 cubit.
  - Contrast std ≥ 0.10 at desk tab 8, temple 7 and phone tab 7, temple 7. (Phone tab 8 is R3.)
- Code: `chunks.ts` `LAMP_GLSL`: add a position-anchored rough-scatter term for metals (F0-tinted, N·L over distance squared) so the pool sits behind the lamp; drop the specular clamp from 0.55 to about 0.38 once the hammer normal breaks the highlight up; remove the `2.6` fudge if the scatter term makes it unnecessary. Contact shadow: analytic, in the same shader block, from the furniture anchors in `src/walk/main.ts` and `src/walk/temple-main.ts`; it must use the same zone and keep-out weights as the lamp term.
- Check: `walk-lamp-term.test.ts` extended so the scatter and the contact term are also exactly zero in the keep-out box, on cloth and when the camera is in the even room (mutation-checked); my veil ratio check repeated (after/base ratio on the veil uniform within ±1.5 % at tab 9, 10 and temple 8, 9); evenness gate unchanged.

**R3 (P1). Phone poses (P1-6).**
- `cr-phone-tabernacle-08`: std 0.056, the only failing gate line. Still a table against one wall. My spec asked for the veil edge on the right, which cannot be framed from that side; I withdraw that. New target: camera on the door side of the table looking toward the veil end, about x -10, z +1.2, y 2.2 (cubits), looking at the table centre, vertical field 50 to 60°. The veil fills the left 25 to 35 % of the width behind the table, the north wall the rest, floor and sockets the bottom quarter, table 40 to 50 % of the frame height. The subject envelope may be changed if the framing test needs it; the 35 % rule stays. Check: std ≥ 0.10, gate line gone, `walk-framing.test.ts`.
- `cr-phone-nehemiah-10`: sky is the top 48 % of the height, sand the bottom 45 %, the crowd a band about 8 % high, the temple cut by the right edge, a stone slab alone on the sand. Target unchanged (sky ≤ 25 %, sand ≤ 20 %, temple whole). Do it in phase B step 12/13 with the crowd and the new massing, not before.
- Code: `src/walk/tour-framing.ts` `PORTRAIT`, `SUBJECTS`; `src/walk/nehemiah-tour.ts` stop 10.

**R4 (P1). Ark timber (P1-7).**
- `cr-desk-ark-05` wall (crop x .40 to .95, y .15 to .60): panels about 2 cubits by 1 in a regular brick bond, each with a dark dot at the same place and the same pale squiggle. It is still tile. Mean #4e3f32 is under the range (minimum #5A4632).
- `cr-desk-ark-03/05/11` floor: #7e604b, #755946, #93745e. Hue 24 to 25°: a little rose. Target hue 28 to 34° (take blue down about 7), mean in #7E6244 to #94744E.
- `cr-desk-ark-05` left bay and `ark-11` side bays: grey, saturation 18 %. Target timber, saturation ≥ 30 %.
- `cr-desk-ark-11/12/13` cargo: flat cream blocks (#b29b6e, std 0.3) and salmon lumps. Target as the spec: sacks, bales, straw with texture.
- Target for the wall: planks fore-aft, 1 cubit wide, lengths 6 to 12 cubits with random butt joints, knots from a hashed position per plank (none in most planks), no motif that repeats inside one frame.
- Code: `src/walk/ark.ts` inner skin and stall wall materials (they still sample the library map per panel), `chunks.ts` `WALK_TIMBER`; cargo in `src/walk/ark.ts` / the stall props.
- Check: `walk-patch.py` on the same patches; autocorrelation of the ark 5 wall patch shows no peak over 0.25 at any non-zero offset under 400 px; brightness gate for all ark stops.

### New

**N1 (P1). `cr-phone-tabernacle-07.png` and `wk-phone-tabernacle-07.png`: the camera is in the door screen.**
- What: the whole frame is magnified blue and red cloth. `PORTRAIT.tabernacle[7] = {x:-5, z:-3.2, y:2.1}` and the door is at x = -5 (`DOOR` in `src/walk/tour.ts`). The base shot showed the lampstand.
- Target: camera at x between -7.5 and -9.5, at least 2 cubits inside the door screen; the lampstand whole, 45 to 60 % of the frame height; veil edge at the left.
- Code: `src/walk/tour-framing.ts:62`.
- Check: add an occlusion test to `tests/gallery/walk-framing.test.ts` for every stop at both aspects: a ray from the camera to the subject centre hits nothing (cloth included) in its first 60 %. The current test passed this pose, and the contrast gate rewarded it. Also move `PORTRAIT.tabernacle[10]` (x -5.8, 0.36 m from the same cloth) to at least 1.5 cubits clear if the field allows.

**N2 (P1). `cr-desk-tabernacle-11`, `cr-phone-tabernacle-11`, `cr-desk-temple-10`, `cr-phone-temple-10`: the ark, mercy seat and cherubim are flat ghosts.**
- What: chest front #b48954, side #bc9461, top #ba9262, wall #bf9056: every face of the ark is the wall's tone. The cherubim at temple 10 are #a2763d on a #9e7239 wall with luma std 1.7. Temple 10 whole-frame std is 0.049 against a 0.045 floor. It reads as unshaded.
- Cause: `chunks.ts`, the block after `getIBLRadiance` under `WALK_AUTHORED_ENV`: inside the even box the reflection is mixed 85 % toward the horizon level for **every** fragment, so objects lose 85 % of their form. The AO clamp does the same to every fragment, floor included.
- Target: the walls and ceiling stay one tone (the gate). Objects get their form back from the elevation-only environment, which is not a light: top faces, side faces and undersides of the ark differ by 15 to 30 % in luma; the chest panels part by relief; each cherub is at least 8 % from the wall on its shaded side; the ark sits on the floor with an even, non-directional contact darkening of 10 to 18 % under the chest, gone by 0.5 cubit. Nothing in the room may be brighter than the brightest wall block plus 12 luma, so the fix cannot become a glow.
- Code: restrict the 0.85 mix and `AO_EVEN_GLSL` to wall and ceiling leaf (a define on those materials, for example `WALK_EVEN_PLANE`; not on `furniture`, `ark`, `statue`, `carved` finishes, not on the floor).
- Check: evenness gate numbers within ±0.5 of phase A; `walk-even-room.test.ts` extended (clamp is 1 on wall leaf, untouched on the ark and floor); a new gate line in `measure-mhp-evenness.py` (added, nothing removed): no pixel block on the ark or the figures above wall max + 12; full-res look at both sizes.

**N3 (P1). `cr-phone-tabernacle-10.png`: three black patches on the ceiling.**
- What: saw-tooth black blobs at both upper corners and a black rectangle in the middle of the ceiling curtain; 2.12 % of the frame under luma 20 (desk 0.07 %). The new wide pose shows what P2-3 only hinted at. The owner's rule is no black surface.
- Target: 0.0 % under luma 20 in the top 40 % of the frame, both sizes.
- Code: `src/walk/tabernacle.ts` ceiling curtain (back faces, gaps at the corners and the centre join). Was P2-3; now P1. Phase B step 14.

**N4 (P1). `cr-phone-ark-00.png`: the opening phone frame of the ark walk is blown out.**
- What: 23 % of pixels over luma 240, mean 0.75; the roof is white, the sky is white. Same in base (not a regression). `cr-desk-ark-14` has 7.1 % clipped at the top left.
- Target: under 1 % over luma 240 outside the sun disc; roof reads as timber.
- Code: `src/walk/render/sky.ts` sun bloom, `PORTRAIT.ark[0]` facing. Was part of P2-16; now P1. Phase C step 18, moved up (section 5).

**N5 (P2). `cr-desk-temple-06/07`, `cr-desk-tabernacle-07`: flames are white diamonds and the lamp cups are eight-sided.**
- Target: teardrop flame of at least 12 segments, core #FFF1C8 to tip #FFB347; cups round at 1440x900. Code: lampstand builder in `src/structures/` (tabernacle and temple). Phase C step 17.

**N6 (P2). `cr-desk-temple-07/08`: temple floor** is outside the gold-floor range and creased at the joints. Covered by R1's floor target; listed so it is checked on its own.

**N7 (P2). Evenness `above` box at temple 10 contains the wings.** The +2.4 margin is figure, not wall. At step 15 (new cherubim) add a wall-only `above` box that the figures do not enter, for example (.42,.40,.58,.58), and require its margin ≤ +0.5. Keep the old box. Code: `scripts/measure-mhp-evenness.py`.

**N8 (P2). `cr-desk-ark-13.png`: the roof openings are solid white bars** (at ark 12 the same openings show sky). Target: sky tone, luma ≤ 225. Code: `sky.ts` exposure seen from the upper deck, or the opening material in `src/walk/ark.ts`. Phase C step 18.

**P3.**
- `cr-desk-tabernacle-07`: a pale ring on the floor round the lampstand base.
- `cr-phone-nehemiah-10`: the lone slab on the sand (remove or seat it with the step 12 props).
- The report says the load wait is "off by default"; `scripts/zz-audit.mjs` defaults `--gate` to 6. Make the two agree and print the value used at the top of `capture.log`.
- Ark 5: elephant untextured, a flat orange horse with a grey blanket (P1-14, step 20, unchanged).

## 4. The implementer's open items: when

**Before phase B (phase A2: shader, pose and test work only, no bake).**

| Open item | Ruling |
|---|---|
| Tabernacle 8 phone contrast (0.056) | Fix now: R3. A failing gate line cannot be carried. |
| Gold patch std met only at temple 7 and 9 | Fix now: R1, with the albedo cap. |
| Lampstand base colour off range | Fix now: R1 (saturation, white edges). |
| Lamp contrast 0.079 to 0.093 against 0.10 | Fix now: R2. The 0.10 target stands. |
| Above-ark margin +0.3 to +2.4 | Tabernacle accepted. Temple: no fix to the picture; re-measure after N2, and add the wall-only box at step 15 (N7). |
| (not on their list) phone tabernacle 7 | Fix now: N1. |
| (not on their list) flat ark and cherubim | Fix now: N2. |
| `--gate 0` | Accepted (section 6); tidy the default and the log line now. |

**Fold into phase B.**

| Open item | Where |
|---|---|
| Nehemiah 10 phone sand and sky | Step 12/13, with crowd and massing. |
| P2-17 post grain; ark floor G 95; ark 5 wall R 78; wall tiles, bays, cargo (R4) | New step 14b: ark materials, then **re-bake ark and ark storm**. |
| Ark storm variant not captured | Step 14b: add the URL hook (`&variant=storm`) and capture it into `variants/`. |
| Black ceiling patches (N3) | Step 14. |
| Wall-only `above` box (N7) | Step 15. |

**Fold into phase C.** N4 (step 18, first in phase C), N5 (step 17), N8 (step 18).

Phase A2 exit: a fresh 268-shot capture into `walks-r6/phaseA2/`, both gates with no failing line, the R1/R2/N1/N2 checks above as numbers in the commit messages, and a design-lead look at tab 7 to 11 and temple 6 to 10 on both sizes before step 10.

## 5. Phase B and C order

Phase B, revised:

1. **Step 14 first**: tabernacle sockets, ceiling curtain (N3), then re-bake tabernacle; check P2-2. Reason: the tabernacle is where phase A2 lands, and a black ceiling is a P1.
2. **Step 15**: cherubim and phone poses, with N7. Reason: N2 can only be judged finally on the real figures.
3. **Step 16**: oxen.
4. **Step 14b (new)**: ark timber rework (R4), P2-17 posts, then re-bake ark and ark storm; storm URL hook and capture.
5. Steps 10, 11: palace materials, pillar charts, re-bake palace.
6. Steps 12, 13: nehemiah crowds, massing, stop 10 phone pose, re-bake nehemiah and dedication.

Phase C: step 18 first (N4, N8, horizon, far cards), then 17 (with N5), 19, 20, 21. No other change.

Bakes now needed: tabernacle, ark, ark storm, palace, nehemiah, nehemiah dedication. One at a time, CPU, never with a capture running.

## 6. The `--gate 0` capture flag

Accepted. The flag does not skip the page-load wait. It skips a pre-shot pause that waits for the machine's load average to fall below 10 (up to 6 times 30 s). Every shot still waits for `body[data-capture=settled]` (90 s, then one reload with 240 s), then 2.5 s, and a page that never settles is logged as a failure. Evidence that fidelity held: 268 of 268 lines `ready`, 0 not-settled, and the two engines agree within 2.3 of 255 on every stop I compared. Conditions: one suite at a time and no bake running (already the rule), and the gate value printed in `capture.log`.

## 7. Counts

- P1: 8 (reopened R1, R2, R3, R4; new N1, N2, N3, N4).
- P2: 5 (P2-17 carried; new N5, N6, N7, N8).
- P3: 4.
