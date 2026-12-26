# World 1.0.0 walks, round 6: design-lead review of phase B2

Written 2026-12-07 from `shots/walks-r6/phaseB2/` (branch `walks/r6-astra`, code 694c698, capture ee221af) against ROUND6-PHASEB1-REVIEW (the spec B2 was built to), ROUND6-B2-CODE-REPORT, ROUND6-PHASEB2-RUN-REPORT, the owner's scene-build reference of 2026-12-07 and the church rules. Doc only: no product code changed, no browser, server, bake or build run.

`B2/` below means `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB2/`, `B1/` its `phaseB1/` sibling.

What I opened at full size: `B2/look/oracle-cherubim-1to1.png`, `B2/look/cover-pair-1to1.png`, `B2/wk-desk-temple-10.png` (whole frame at 1440, face and feet at 3x from the 2880 frame), `B2/wk-desk-tabernacle-11.png` (both cover figures at 2x, the sockets at 1:1 beside B1's), both `B2/topdown/wk-desk-topdown-*.png` (the tabernacle head at 10x), `B2/overlay/wk-desk-temple-10-evenness.png`, `B2/overlay/wk-phone-temple-10-evenness.png`, `B2/wk-phone-temple-10.png`, `B2/wk-phone-tabernacle-11.png`, `B2/cr-phone-tabernacle-10.png` and `-07.png` (ceiling, against B1's), `B2/wk-phone-temple-06.png` (against B1's), `B2/wk-desk-temple-07.png` (floor band at 1:1 against B1's), `B2/wk-desk-tabernacle-07.png`, `B2/wk-desk-temple-04.png`. I read all 48 strip panels as numbers (below) and the scan and gate text files. I also read `src/walk/cherubim.ts` (robe, hair, feet, kneeling generator) and the even-room object terms in `src/walk/render/chunks.ts` and `ark-term.ts`, because the main fault is explained there. Numbers marked "mine" are PIL/numpy on the named box (pixels of the 2880 x 1800 frame unless given as fractions), Rec. 709 luma 0 to 255.

## 1. Verdict

**Phase B2 is not accepted. Steps 14 and 15 stay open, and step 16 is partly met. A form pass (B3, section 8) comes before step 14b.**

What decides it:

1. **The oracle cherubim are no longer a modern man in a tunic. They now read as a hooded monk or nun with a stock face (P1, church rule).** The tunic, bare arms and sandals are gone, and the mirror streaks are gone (frame max 145, was 254). But:
   - The head covering is a flat-topped cap with a band and a side fall that stands off the neck. From the front it reads as a veil. From above (phone pose, top-down) it reads as a scalloped disc: a crown or halo shape.
   - The face is still the source model's face, now faceted.
   - The feet are two flattened ellipsoids: slippers.
   - The robe is a corrugated tube with a dark slab from the chest to the waist.

   A dignified cherub must not look like a religious habit, and it must not show a crown or halo from any camera.
2. **The dark slab is a light fault as much as a form fault, and the cause is in the code.** Mine, `wk-desk-temple-10`, left figure:
   - chest 98.5, sleeve 99.6, face 111.2, skirt 123.8, wing 120.6;
   - back wall 134.6, floor 93.5.

   The upper body is seen from below. The reflection off its vertical faces therefore points upward, into the probe's dark cedar ceiling (the F4 comment in `chunks.ts` puts it at 0.22 of the horizon). The even-room object floor (`OBJECT_FLOOR`, `walkObUp`) only lifts faces whose normal looks up (smoothstep 0.35 to 0.85). A vertical robe gets no floor, so the higher the robe, the darker it reads. Lowering `env` to 0.80 made it worse. Roughness 0.52 is right and stays.
3. **The cover pair reads as two bundles under two arches of feathers (P1).** The wings now arch toward each other, which is better. But each kneeling figure is a bell of robe with no thighs, no knees and no lap: from stop 11 it is a column. The top-down frame also shows that both figures stand about 0.55 cubit in from the ends of the cover. Ex 25:19 puts one at each end.

What is right and stays:
- **G2 specular:** every frame under 200; figure p99 under the wall; objects +0.1.
- **G5:** the sun is out of the house; the F10 sheet is gone by eye (`B2/wk-desk-temple-07.png`); bloom is zero in both inner rooms.
- **Lamp-off:** 1 / 255 in temple 10 and tabernacle 11.
- **Sockets:** the joints are dark (no gold slot), and the socket faces are now in the Q2 band. Mine at (420,915,540,940): #79 75 64, hue 47.4, sat 17.6 %.
- **Tabernacle 11 corner strip:** block deviation 2.6, std 1.01.
- **F15 seam:** 0.3 / 0.4 %.
- **Flames:** flame-shaped at tabernacle 7.
- **Oxen:** countable in threes at temple 4.
- **LS-3 / LS-4:** both pass on their panel numbers (section 6).
- **Grade:** at or under 8 in every strip.
- **Spot check:** 0.16 to 1.04 / 255.

## 2. The B1 findings and what B2 did with them

| B1 item | B2 result | Shot | Note |
|---|---|---|---|
| G1 oracle form | **NOT MET (reopened as C1, C4)** | `B2/look/oracle-cherubim-1to1.png` right half | Tunic, bare arms, sandals and belt are gone: correct. What is new: a hood or veil, a slab chest, a stock and faceted face, slipper feet. The head is not visibly bowed from stop 10. |
| G2 shine and clip | **MET** | `B2/wk-desk-temple-10.png` | Max 145.3 / 146.1; p99 130.2 against a wall of 134.2; objects +0.1; nothing over 200. It went past the target into dark (C2). |
| G3 float | **Soles MET; contact NOT MET** | `B2/wk-desk-temple-10.png` x 720 to 1100, y 1380 to 1460 | Soles and hem on the floor by eye. Sole ring 0.932 against .76 to .88: too weak (D2). |
| G4 cover pair | **NOT MET (C3)** | `B2/look/cover-pair-1to1.png`, `B2/topdown/wk-desk-topdown-tabernacle-11.png` | Arched wings: better. The figures are bundles with no kneeling silhouette and are set 0.55 cubit in from the ends. Plate / sides 0.990 (D1). |
| G5 sun in the house | **MET** | `B2/wk-desk-temple-07.png` | The sheet is gone. The 13.7 % step row has been re-seated (ruling 3.9). |
| G6 sockets | **PARTLY MET** | `B2/wk-desk-tabernacle-11.png` x 0 to 900, y 700 to 1000 (beside B1's) | Faces are warm and in band, and the joints are dark. Still open: the top ledge is a cool grey line (sat 5.8, luma 102 against a wall of 150); the blocks are smooth and machined, with no cast surface and no visible tarnish; the tabernacle 7 faces read cream. |
| G7 phone ceiling | **NOT MET** | `B2/cr-phone-tabernacle-10.png` top 35 % beside B1's | The saw-teeth and the top-centre quadrilateral are unchanged in shape. The whole ceiling dropped from a median of 74.6 to 39.6 (mine, box .04 to .96, .01 to .26), so the phone `black` row rose to 1.67 %. The flat-fill change did not reach this surface on the phone. |
| G8 phone temple 10 | **NOT MET** | `B2/overlay/wk-phone-temple-10-evenness.png` | The left figure's outer wing and arm leave the frame, and the right figure's wing tip is clipped. The camera looks down on the heads, which is the view that turns the cap into a disc. |
| G9 layers 3 and 4 | **MET on numbers; tabernacle 11 walls still flat by eye** | `B2/layers/` | Panel 4b against 3: tabernacle 7 5.56, tabernacle 9 4.22, temple 7 15.08 (lamp rooms, target 2.0 or more); tabernacle 11 1.76, temple 10 1.52 (inner rooms, target 1.2 or more). Tabernacle 11 in-sheet std 2.47 against 2.5. Temple 10 wall 2-8 px 0.84 against 1.3 (D7). |
| H1 oxen and Sea | **PARTLY MET (D8)** | `B2/wk-desk-temple-04.png` | Four groups of three can be counted. The bowl is smooth but reads as plastic copper with broad mirror bands. The water is a flat blue grid with no sky in it. |
| H2 tabernacle floor | **Holy Place MET; Most Holy Place and hem NOT MET (D5)** | `B2/wk-phone-tabernacle-10.png`, `B2/wk-desk-tabernacle-11.png` | Holy Place floor about 142 (in band 120 to 150). Most Holy Place 72.3 (mine, 500,960,800,1000) against 85 to 100. Hem rg +18.2 %. |
| H3 temple floor response | **NOT MET** | `B2/wk-desk-temple-07.png` | No flame highlight can be seen on the floor. The floor is brown tile. |
| H4 hekhal clutter | **PARTLY MET (D6)** | `B2/wk-desk-temple-07.png` | Loaves are present, but they read as red bricks. The vessels stand on the floor beside the tables, not on them. |
| H5 flames | **MET by eye at tabernacle 7; temple 7 not measured** | `B2/wk-desk-tabernacle-07.png` | The near flame at temple 7 has a white core larger than 6 px: measure it in the B3 capture. |
| H6 door frames | **Not verified** | none | The code changed; nobody has looked. Carried to the capture. |
| H7 grade | **MET** | strips | Panel 6 to 7: at most 7.13 desk, 7.82 phone. The hue move was not measured. |
| H8 own-colour scatter | **Pool rows NOT re-read; temple 6 floor-lit NOT MET** | `gold-scan-*` | Hue 32.2, luma 114.8, sat 63.0 against 34 to 38, 110 or less, 64 or more. Tabernacle wall hue fell (D5). |
| H9 wing relief | **Not measured (P3-6)** | none | The row was confused with the chest's panel dip. |
| P3 1 to 6 | 1, 2, 3, 6 done; 4 (ghost) carried; 5 (temple uses the generator) done | none | none |
| Lamp-off | **PASS masked; tabernacle 10 and temple 9 FAIL plain** | `B2/lamp-off/` | Ruling 3.11. |
| Brightness gate | **FAIL at phone temple 6 (0.083 against 0.085)** | `B2/wk-phone-temple-06.png` beside B1's | Ruling 3.8. |

## 3. Rulings on the failing gate rows

Each row is ruled either a **real fault** (the gate is right and the picture must change) or **re-seat** (the gate measures the wrong pixels; the threshold does not move).

**3.1 Figure median within +-5 of the wall: real fault, all four prefixes.**
- Temple 10 desk: -24 and -25. Phone: -12 and -16.
- Tabernacle 11 desk: -22 and -9.

The figures are dark in their upper half for the reason given in section 1, point 2. The row is right. Fix: C2.

**3.2 Under-robe within +-5: real fault, row renamed.**
The box was drawn for B1's see-through under-skirt, which no longer exists. On the B2 figure it samples the lower robe (126 against 134). Keep the row and the +-5 as `lower robe`. The tabernacle 11 boxes are re-drawn by overlay after C3 changes the pose.

**3.3 Desk temple 10, max block deviation 14.3: re-seat.**
Mine: the four outlying blocks are columns 0 and 5, rows 0 and 1, of wall box (.37,.46,.63,.60): -14.3, -14.0, -12.4, -8.9. They hold the figures' hands and sleeve edges (overlay, x .37 to .39 and .61 to .63). The wall blocks take the figure mask that the `reference` boxes already take. A block with less than 60 % wall pixels is dropped and counted in the printout. Limit 12 unchanged. After re-seating, expect the B1-level reading (about 4).

**3.4 Phone temple 10, above_wall +0.7: not counted.**
The regions belong to a pose that G8 rejects. By 4.3 of the B1 review, no phone temple 10 row counts until the lead has seen the overlay for the new pose. Re-read at B3.

**3.5 Phone temple 10, figures cut by the frame: real fault.** G8 carried (section 4).

**3.6 Phone tabernacle 10, ceiling-dark 5.03 % and black 1.67 %: real fault.**
The saw-teeth and the quadrilateral are still there by eye, unchanged from B1. The ceiling level halved. Both rows stand. Fix: G7.

**3.7 Phone tabernacle 7, ceiling-dark 4.55 %: re-seat.**
The box (.005,.003,.075,.024) is 53 x 34 px of woven pattern: a cherub figure in red and cream on navy. Mine: p5 20, p50 29, p95 75. A 70 %-of-median test fails on any pattern by construction. Both ceiling-dark rows (phone 7 and 10, desk 10) will measure the navy ground only:
- pixels with hue 205 to 240 degrees and saturation of 25 % or more;
- the share under 0.70 of that set's median must be 0.5 % or less;
- the box on tabernacle 7 phone grows to the whole visible ceiling sliver, drawn by overlay.

**3.8 Brightness gate, phone temple 6 contrast 0.083 < 0.085: real fault.**
Against B1's frame, the lamp pool on the hekhal wall is visibly weaker. The sun sheet that used to add contrast is gone, which is correct. The lamp is now the only key, and it is under its LS-5 target (temple 7 panel 5 against 4b: 4.03, target 6.0 or more). Fix the key (D3). The sun stays out, and the gate does not move.

**3.9 F10, temple 7 floor step 13.7 %: re-seat, and F10 is closed.**
Mine, column x .04 to .08:
- luma is 145 down to y .35, then 123.2 at y .36;
- from there it falls smoothly to 111 at y .52, with no step over 2 % per 18 px.

The step is the wall's foot, which now sits inside the top of the box (.04,.33,.08,.52). New box: (.04,.37,.08,.52). The 8 % limit stays. By eye the sun sheet is gone.

**3.10 Temple 6 floor-lit (hue 32.2, luma 114.8, sat 63.0): real fault**, small. The floor under the lamps is still brown (D3).
**Temple 8 floor hue 31.4 against 31.5: met.** It is 0.1 under the edge, inside the hue reader's repeat spread. Not a fault, and no threshold moves.

**3.11 Lamp-off, plain, tabernacle 10 (20 and 22 / 255) and temple 9 (35 / 255) in the veil box: re-seat the method, not the limit.**
Masked, every row passes at 1 / 255. The residual is the incense wisp, which is animated, so the on and off frames catch different phases. B3's capture pins the wisp's phase (the same time seed in both frames, by URL hook) so that the plain A/B passes without a mask. Until then the masked result is accepted for the church rule only if a 4x diff crop of the veil box is saved and shows the wisp alone.

**3.12 Plate / sides 0.990 against 0.79 to 0.86: real fault.**
The code report says "plate, bead and both figures share one material instance". Q5 asked for one tone: one colour, one F0. It did not ask for one roughness. The plate took the statue finish (0.45 to 0.58), and a rough up-facing plate reads pale and flat. Fix: D1.

**3.13 Contact at the sole 0.932 against .76 to .88: real fault** (D2). The phone value of 0.688 does not count, because its box is not registered.

**3.14 Socket rows: three re-seats and one real fault.**
- Re-seat: tabernacle 7 `socket side` (std 18.5), tabernacle 11 `rear row` (std 32.1, hue 56 sat 44.5) and tabernacle 11 `lit top` (std 17.4, top-1 % sat 74). Each straddles gold wall and socket. New rule: a socket patch counts only with std 6 or less and is re-drawn by overlay.
- Real fault: by eye at 1:1, the top ledge is a cool grey line darker than the wall. Q2's top band (wall -10 to wall) is missed by about 48. Fix: G6.

**3.15 `dip` on the chest's long face, 2.2 % against "10 to 18 %": re-seat.**
The 10 to 18 % is H9's under-feather recess on the wings. It was applied to the chest's panel frame by mistake. The panel-frame row goes back to a watch row (it has no B1 target), and a new `wing recess` row is added at temple 10 (P3-5).

**3.16 Tabernacle 11 in-sheet std 2.47 against 2.5, and temple 10 wall 2-8 px 0.84 against 1.3: real faults**, small (D7).

**3.17 LS-5, LS-6 strip rows: real faults.**
- Temple 7 lamp 4.03 (6.0 or more).
- Haze at tabernacle 7 0.69 and tabernacle 9 0.50 (1 to 3).
- Haze at temple 7 3.70 (3 or less). By eye it washes the far floor at the wall's foot (`B2/wk-desk-temple-07.png` y 600 to 640 of the 1400-px crop).

D3 and D4.

**3.18 Tabernacle wall hue against A2b, tabernacle 10 35.7 (-2.6) and tabernacle 7 37.8 (-1.2): real fault.** The gold walls have gone orange-brown since the Holy Place `ev` 0.55 to 0.40 change and the low-luma saturation of 0.96 (D5). For furniture the +-0.5 stays withdrawn (B1); tabernacle 9 altar 39.8 is in the 37.5 to 42.0 band and is met.

## 4. Findings

Format: **file / what / target / code / check.** The cherubim's form direction is in section 5, and C1, C3 and C4 point to it.

### P1

**C1. Oracle cherubim: a hooded figure in a corrugated tube with a stock face (G1 reopened).**
- `B2/look/oracle-cherubim-1to1.png` right half; `B2/wk-desk-temple-10.png` (face x 860 to 1100, y 360 to 600; feet x 680 to 1180, y 1340 to 1490); `B2/topdown/wk-desk-topdown-temple-10.png`.
- What:
  - The hair cap (`robedBody`, the `hair` loop) reaches full radius at t = 0.5 with a drop of only about 0.022 model units, so the crown is a flat disc. The `1+.035*cos(14a)` term scallops its rim.
  - The fall (`fall=1-smooth(.04,.68,cos a)`, radius +0.019) flares off the neck as a sheet: a veil.
  - The torus `fillet` at y .455 is a ring around the crown, not a band on the brow.
  - The face is the source man's face (keep-band y .342 to .452) and shows its triangles.
  - The feet are `SphereGeometry` scaled .066 x .018 x .029: slippers.
  - The robe is `robeLoft` with 16 equal folds, `cos(16a)`, at up to 9 % of radius. Normals are creased at 60 degrees, which makes regular vertical stripes (a tablecloth). The sleeves use the same 16 folds on a radius of .045, which makes corrugated tubes.
  - The width rings narrow from the shoulder ring (.30: rz .124) to the waist (.08: rz .102). The shoulder ring is a shelf, which gives the hard yoke edge.
  - The wings (`arch: 0.075, lean: 6`) are flat sheets: knife-thin from above.
- Target: section 5.1 to 5.5 and 5.7, every number there.
- Code: `src/walk/cherubim.ts` (`robedBody`, `robeLoft`, the hair, fillet and foot blocks; a new `codedHead`; `standingCherubGeometry` wing spec). The source model keeps only the hands (and, if 5.4's coded head is not ready, the skull under the hair for scale; never its face).
- Check:
  - `cherubim.test.ts` gains the geometric rows of 5.8.
  - Full-size look at desk and phone temple 10 and from the top-down.
  - **Church look at the capture before merge.**
  - Fallback as in B1: if the coded head cannot reach 5.4 with dignity, stop and ask. The route is one Tripo generation from a robed clay reference on free credits, geometry only, head and hair only.

**C2. Cherubim: the upper body reads dark because upward reflections meet the dark probe ceiling.**
- `B2/wk-desk-temple-10.png`. Mine: chest 98.5, sleeve 99.6, face 111.2, skirt 123.8, wing 120.6; wall 134.6; floor 93.5. Tabernacle 11 figures -22 / -9.
- What: the even-room object floor (`chunks.ts`, the `walkObUp` smoothstep on the normal's elevation, `OBJECT_FLOOR_UP` [0.35, 0.85]) lifts only up-facing faces. The camera at stop 10 is below the chests, so a vertical face's reflection rises into the probe's ceiling (0.22 of the horizon by the F4 note). It gets no floor, so the robe darkens with height. `FINISH.statue.env` 0.80 then lowered all of it.
- Target: section 5.6. Figure median wall +-5; no contiguous region larger than 3 % of the figure's pixels under wall -30; fold crests to valleys 18 to 30 luma; p99 at or under wall +20; nothing over 200. Church rule unchanged: no lamp, no direction, no glow.
- Code:
  - `chunks.ts`: for `WALK_OBJ_CEIL` objects in the even box, add a floor keyed on the **reflected** direction's world elevation: `walkObRefl = smoothstep(0.10, 0.45, reflect(-V, N).y_world)`. The floor level is `OBJECT_FLOOR` (0.95) times the horizon radiance, with `OBJECT_FLOOR_FORM` kept, so it is a floor on a reflection, never a light.
  - `max(walkObUp, walkObRefl)` replaces `walkObUp` for those materials only. Walls (`WALK_EVEN_PLANE`) are untouched.
  - The `WALK_OBJ_CEIL` 1.10 ceiling stays above it.
  - `illumination.ts` `FINISH.statue.env` goes back to 1.00. Re-tune after capture only within 0.85 to 1.00. Roughness stays 0.45 to 0.58.
- Check:
  - Unit test in `walk-even-room.test.ts`: `objectFloor` for a vertical normal seen from 35 degrees below gives at least 0.90 of the horizon; for a downward normal, unchanged. Mutation-check it.
  - Scan rows 3.1 and 3.2; a new row `figure dark area` (share of figure pixels under wall -30, at or under 3 %).
  - Lamp-off at 1 / 255; `over 200` 0 px.

**C3. Cover pair: bundles, and not at the ends (G4 reopened).**
- `B2/look/cover-pair-1to1.png` right half; `B2/wk-desk-tabernacle-11.png` (near figure x 1100 to 1300, y 600 to 1050; far figure x 1400 to 1620, y 600 to 880); `B2/topdown/wk-desk-topdown-tabernacle-11.png`.
- What:
  - `robedBody(..., true)` gives the kneeling figure a bell of rings (`lower`: rz .100 widening to .211, centre moving back) with no thigh, knee or lap. From behind (the near figure) it is a column with a flared hem; from the front (the far figure) it is a standing column topped by a round disc.
  - `seatCherubim` places the knees at 0.61 cubit from the middle, which leaves both figures about 0.55 cubit in from the cover's ends.
  - From above, each head is a rayed disc (C4).
- Target: section 5.7.
- Code: `kneelingCherubGeometry` (a new lower body: thighs, knees, lap, folded legs, hands); `seatCherubim` placement; the wing spec (`reach`, `arch`, `vane`, `sweep`).
- Check:
  - `cherubim.test.ts`: side-view depth ratio, end placement, wing tip gap 0.03, wing apex height, plan outline, coverage between figures.
  - A new **side-profile capture** of the pair from the cover's long side at lid height. The top-down capture alone cannot show kneeling.
  - Full-size look at desk and phone tabernacle 11, and at temple 10 for the temple's pair.

**C4. Church: the head reads as a veil from the front and as a crown or halo from above.**
- `B2/topdown/wk-desk-topdown-tabernacle-11.png` (head at x 1415 to 1465, y 800 to 860: a ring of rays around a disc); `B2/wk-phone-temple-10.png` (both heads: scalloped discs with a band); `B2/look/oracle-cherubim-1to1.png` (front: flat cap, rim band and a hanging side flap).
- What: the B1 rule is "no crown, no halo". A rayed or scalloped disc over a head is both. A hood or veil over a dignified figure reads as a monastic habit, which is not the form ruled for this project (one being, fully robed, not a modern man, not a cleric).
- Target: 5.2. The top view of every head is a domed mass of hair with a smooth outline (radial deviation 3 % or less of the head radius, no points). Nothing stands above the crown. No rim, disc or ring shape sits above the brow line.
- Code: as C1 (hair, fillet).
- Check: a test that the head's top-view outline has a radial deviation of 3 % or less and that no vertex of the fillet or hair lies above the crown's dome profile. Top-down and phone look. **Church look.**

**G6. Sockets: the faces are in band; the ledge and the casting are not.**
- `B2/wk-desk-tabernacle-11.png` x 0 to 900, y 700 to 1000; `B2/wk-desk-tabernacle-07.png` (sockets along the right wall, read as cream skirting).
- What:
  - The top ledge is a cool grey line (patch sat 5.8, luma 102 against a wall of 150).
  - The faces are uniform, with no cast skin: the half-amplitude hammer and the +-3 % tone cannot be seen at 1:1.
  - The bottom-15 % tarnish cannot be seen.
  - At tabernacle 7 the faces are pale cream.
  - The rear row's patch is not on a socket (3.14).
- Target:
  - Q2 unchanged: Holy Place top #B4AC98 to #C2B9A2, sides #8C8470 to #9A917C, recess #5E5848; hue 40 to 55; sat 10 to 22 %; Most Holy Place top at wall -10 to wall.
  - Add: each face shows a vertical reflection gradient. The upper third mirrors the gold wall (hue 42 to 50, sat 16 to 22 %) and the lower third mirrors the floor (luma 15 to 25 % under the upper third).
  - Cast skin visible at 1:1 desk: 2-8 px band of 0.8 or more on a face patch.
  - Tarnish band visible: bottom 15 % at least 8 % darker than the face mean.
- Code:
  - `illumination.ts` `sanctuarySilver`: the ledge's up-facing reflection takes the same reflected-direction floor as C2 (it is an object in the even room) and is tinted by nothing but the environment.
  - `chunks.ts`: socket hammer at 0.5 of the wall's amplitude, **in object space per socket** so it is not lost to the atlas scale; per-socket tone +-3 % on albedo, not on roughness alone.
  - `tabernacle.ts`: the ledge's bevel normal tilted 25 degrees toward the room so it mirrors the wall.
- Check: re-seated patches (std 6 or less, overlay); the gradient row (upper / lower third ratio 1.18 to 1.33); 1:1 look at tabernacle 7 and 11, both sizes.

**G7. Phone tabernacle ceiling: the saw-teeth and the quadrilateral are unchanged, and the ceiling halved.**
- `B2/cr-phone-tabernacle-10.png` beside `B1/cr-phone-tabernacle-10.png`: the teeth at x .00 to .18 and .82 to 1.0, y .17 to .29; the quadrilateral at x .40 to .58, y .03 to .06. Same shapes. Ceiling patch mean (mine, 100..300 x 100..250 px) #26 2A 46 against B1's #48 4F 75.
- What: the flat-fill change either did not reach the phone tier's ceiling material, or the teeth are not lightmap texels. The level drop comes from the Holy Place `ev` 0.40.
- Target:
  - The ceiling linen is evenly lit cloth to its edges on every engine.
  - The navy ground's luma is 55 to 75 on phone and desk at tabernacle 7 and 10.
  - `ceiling-dark` (navy ground, 3.7) at or under 0.5 %; `black` at 0.1 % or less.
- Code (code-only diagnosis first, and write the answer into the commit message):
  1. List every material the phone tier builds for the ceiling linen (`chunks.ts`, `tabernacle.ts`, the phone variant path) and assert that each one carries the flat-fill define.
  2. If they all do, the teeth are a shadow-map or a coplanar layer. Test that no covering layer (goat hair, ram skins, porpoise skins) lies within 0.02 cubit of the linen plane inside the tent; the B2 ray at (.49,.045) hits the linen and then the coverings. Test that the linen has `receiveShadow = false` in a sunless zone.
  3. Raise the linen's flat level so the navy ground lands at 55 to 75 under `ev` 0.40 (a material term, not the room `ev`).
- Check: unit tests for 1 and 2 (mutation-checked); the scan rows at phone 7 and 10 and desk 10; side-by-side look against B1.

**G8. Phone temple 10: both figures must be whole.**
- `B2/overlay/wk-phone-temple-10-evenness.png`. Target as in B1, plus: the camera at or below 4.5 cubits, so the heads are seen from the side and not from above.
- Code: `PORTRAIT.temple[10]`, `walk-framing.test.ts`. The test projects every vertex of both bodies, crown to sole, and both inner wing tips, and asserts all of them lie within NDC +-0.97. The outer tips may leave the frame.
- Check: the overlay goes to the lead before any phone temple 10 row counts.

**Carried P1 (not re-examined):** R4 ark timber, N4 ark exterior clipping, nehemiah 10 phone pose.

### P2

- **D1. The cover plate takes the `ark` finish again.** One colour and one F0 with the figures, but roughness 0.16 to 0.34 burnished. Target: plate / sides 0.79 to 0.86, and by eye a deep amber lid with an edge highlight under 200. Code: `illumination.ts` (`coverGold`, the shared instance becomes two materials with the same `color` and F0). Check: the `ark top / sides` row; tabernacle 11 1:1.
- **D2. Contact under the oracle figures.** A ring 0.30 cubit wide around the hem outline (not round the origin), 18 to 24 % at the hem and fading to 0 at the ring's edge. Target: sole / open floor 0.76 to 0.88 desk; a phone box registered by overlay. Code: `temple-main.ts` contacts, `lamp-term.ts` contact shape (an ellipse fitted to the hem, 1.15 x the hem's half-width and half-depth). Check: scan row; 1:1 look at the feet.
- **D3. Hekhal key (LS-5).**
  - Target: temple 7 panel 5 against 4b at 6.0 or more; temple 6 phone contrast 0.085 or more; temple 6 floor-lit hue 34 to 38, luma 110 or less, sat 64 or more; the wall within 3 cubits of a stand 25 to 40 % over the far wall.
  - Code: the hekhal lamp term's pool radius and fall-off (not its level at the stand), `lamp-term.ts`. The floor-lit hue comes from H8's own-colour scatter, which is already on the floor finish: check that the floor's scatter colour is the floor F0, not the leaf F0.
  - Check: strips at temple 6 and 7; brightness gate.
- **D4. Haze per room (LS-6).**
  - Target: tabernacle 7 and 9 panel 6 against 5 between 1.0 and 3.0; temple 7 between 1.0 and 3.0; nothing whiter than the wall at the wall's foot.
  - Code: `dust` per zone (`main.ts` holy 0.025 rises to 0.035 to 0.04; `temple-main.ts` hekhal 0.025 falls to 0.018), and the near-floor band of the haze is clamped.
  - Check: strips.
- **D5. Tabernacle colour.**
  - Target:
    - gold wall hue 38.5 to 41.0 at tabernacle 7, 8, 10 (now 37.8, 35.7);
    - Most Holy Place floor luma 85 to 100 (72.3);
    - rg under the hem within 8 % of mid-floor on strip panel 6, and within 10 % on the final frame (+18.2 %).
  - Code: `looks.ts` low-luma saturation 0.96 applies to the floor and veil only, or a hue lock on gold; the Most Holy Place floor's own level.
  - Check: scan rows; strips at tabernacle 9 and 11.
- **D6. Hekhal and Holy Place props (LS-1).**
  - Loaves: domed, scored on top, baked-bread colour (hue 28 to 34, luma 120 to 160, a darker crust edge), not flat red slabs.
  - Dishes, bowls and jars on the tables beside the bread (Ex 25:29), and firepans and snuffers on a stand or the table's lower shelf, not on the floor.
  - Tongs and trays at tabernacle 7 on a tray by the stand.
  - Count kinds from each camera (6 or more outside the inner rooms).
  - Code: `sanctuary-furnishings.ts`. Check: count list in the run report; look.
- **D7. Inner-room wall texture.** Temple 10 wall L: 2-8 px at 1.3 or more (0.84); tabernacle 11 in-sheet std at 2.5 or more (2.47). Hammer fine octave on the temple's `leaf` in the oracle +50 %, inside the evenness gate. Tabernacle sheet tone +-1 % more per sheet. Code: `chunks.ts` (`WALK_HAM_F`), `illumination.ts`. Check: `bands` and evenness rows.
- **D8. Sea and laver.** Bowl: roughness 0.48 to 0.58 really applied (the frame shows mirror bands 40 or more luma wide), patina in the hollows. Water: a sky reflection with a slow ripple, never a visible grid (no tiling period at 1440 px). Code: `castBronze`, the water material in `temple.ts`. Check: temple 4 strip panel 4b against 3 at 2.0 or more; look.
- **D9. Wing relief (H9).** The new `wing recess` row (P3-5): under-feather recesses 10 to 18 % under the feather faces; edges at or under wall +12; temple 10 and tabernacle 11.
- **D10. LS-9 and the run's missing parts.** A capture hook for yaw +-35 degrees and the path midpoint (`capture.ts` URL fields beside `cam` and `fov`). Phone frame-time logging. Prop counts. The locale and viewport referee set. Without these, LS-9 cannot be judged.
- **Carried P2:** F11, P2-17, N8; H6 door frames (look at the capture).

### P3

1. Evenness wall blocks take the figure mask, and a block needs 60 % wall pixels (3.3).
2. F10 step box (.04,.37,.08,.52) (3.9).
3. Ceiling-dark rows measure the navy ground (3.7).
4. Socket patches are re-drawn by overlay and count only with std 6 or less (3.14).
5. `dip` panel-frame row becomes a watch row; a new `wing recess` row (3.15).
6. `under-robe` renamed `lower robe`; tabernacle 11 boxes re-drawn after C3 (3.2).
7. Lamp-off pins the incense phase in both frames (3.11).
8. Phone gold-scan boxes: the rows this review uses get phone boxes drawn by overlay. The desk-camera boxes print as `n/a` on phone, not as readings.
9. Ghost removed at the next temple bake (carried).
10. Top-down capture: `zone=most-holy` / `oracle` forced on, so sun, bloom and haze are those of the room and not of the camera's position.

## 5. The cherubim: form direction for procedural geometry

One being in both rooms: upright, human-formed, fully robed, one face, two wings, standing in the temple and kneeling on the cover, head bowed, face downcast. No crown, no halo, no hood, no beard, no modern face, no bare limb but the hands and the front of the feet. The style is **temple sculpture of the Iron Age Levant**: the carved-ivory cherub and winged-figure panels found at Samaria and Arslan Tash, made in the Phoenician workshops that Hiram's craftsmen came from. Take from them only proportion and surface: idealised, calm, beardless, with smooth planes and hair as carved relief. Take no Egyptian headdress, no uraeus, no sun disc and no animal body.

All measures below are fractions of the standing figure's crown height H (10 cubits in the oracle), unless given in cubits. y is up from the sole, x is toward the face, z is across.

### 5.1 Silhouette: what the robe covers

- **Proportion:** 7.5 heads. Head, crown to chin, 0.133 H (1.33 cubits). Chin at 0.867 H.
- **Front view:**
  - neck base 0.080 H wide;
  - shoulders 0.24 H across the sleeve tops;
  - chest 0.215 H;
  - waist 0.22 H;
  - knee 0.26 H;
  - hem 0.30 H.
- **Side view (x depth):** chest 0.130 H, waist 0.135 H, hem 0.19 H.
- **A-line rule:** below 0.80 H, no ring's half-width or half-depth may be smaller than the ring above it (tolerance 0.001 H). The robe never narrows going down. The front plane leans back 3 to 5 degrees from vertical (hem forward of chest), so its normals look slightly up.
- **Shoulders:** a rounded slope from neck base to shoulder point at 22 to 28 degrees below horizontal, with a radius of 0.02 H or more. No ring step and no shelf. This removes the yoke edge.
- **Ring table** for `robeLoft` (y, half-width z, half-depth x, fold amplitude; all / H):

| y | z | x | fold |
|---|---|---|---|
| 0.862 | .040 | .036 | 0 |
| 0.845 | .075 | .052 | 0 |
| 0.815 | .112 | .064 | .001 |
| 0.760 | .108 | .065 | .002 |
| 0.720 | .108 | .065 | .003 |
| 0.600 | .110 | .068 | .006 |
| 0.450 | .118 | .074 | .009 |
| 0.300 | .128 | .082 | .011 |
| 0.150 | .138 | .090 | .013 |
| 0.030 | .146 | .095 | .014 |
| 0.000 | .150 | .097 | .014 |

  The 0.815 to 0.720 rings are covered at the sides by the sleeves. The hem ring rests 0.002 H into the floor with a 0.004 H thickness.
- **Neckline:** a high round neckline 0.02 H under the chin, with a rolled edge 0.006 H thick. No collar, no yoke and no belt. A soft blouse of cloth at 0.60 H is allowed: a 0.004 H outward swell over 0.04 H, with no cord.
- **Sleeves:** wide-cut, falling from the shoulder. Diameter 0.060 H at the elbow and 0.080 H at the cuff. The cuff's lower edge hangs 0.035 H below the wrist as a drape, longer on the underside, so the forearm is never seen. Arms 8 to 12 degrees off the body (unchanged). The hands are open and emerge 0.01 H from the cuff.

### 5.2 Head and hair: not a hood

- **Crown:** a hemispherical dome. From the crown point to the brow band, the hair surface drops 0.040 H or more and follows `r = R sin(theta)`, `y = top - R(1 - cos(theta))` for theta 0 to 90 degrees over its top 40 %. No flat top. No lobes or scallop anywhere above the band.
- **Hairline:** across the forehead at 0.25 of head height above the brows, in a shallow arc (0.008 H higher at the temples than at the centre).
- **Hair surface:** carved relief, not strands of geometry. Seven to nine horizontal wave bands from hairline to crown, ridge depth 0.0015 H, a phase shift of half a wave per band. Displace the vertices; do not use a normal map alone.
- **Band (the fillet):** a flat band 0.012 H high and 0.002 H proud, level around the head at mid-forehead, lying on the hair. A plain surface with square edges. Not a torus, not a ring at the crown, no points, no studs.
- **Fall:** behind the ears to the nape and the top of the shoulders, as one rounded mass 0.105 H wide (just wider than the face). It hugs the neck and skull with a gap of 0.003 H or less at every vertex. It never stands off as a sheet. No part of it lies forward of the ear line (x greater than -0.010 H from the head's centre) except the band. It ends at the top of the shoulders in a straight cut with a row of 9 to 11 rounded curl ends (radius 0.005 H). The ears are covered.
- **Top view:** a round dome with a smooth outline. Radial deviation is 3 % or less of the head radius (C4).

### 5.3 Garment folds

- **Primary folds:** 9 to 11 on the robe body, not 16. Angular spacing jittered +-25 % around the mean, depth jittered x0.6 to x1.4, seeded per figure (the two oracle figures differ, mirrored).
- **Where they start:** at the two shoulder points and at the chest line (0.72 H), not as straight verticals from the neck. They converge 4 to 8 degrees toward the shoulders.
- **Depth:** zero at the chest line, rising down the robe as in the ring table's fold column (0.006 H at the waist, 0.014 H at the hem).
- **Profile:** a fold is a rounded crest and a narrower valley (crest width : valley width 1.6 : 1), not a cosine.
- **Hem:** three or four short secondary folds break on the floor at the hem, 0.03 to 0.05 H long. The hem lifts 0.012 H over each foot so the foot's front shows.
- **Sleeves:** five or six folds each, deepest on the underside where the cloth hangs, none on the top.
- **Normals:** smooth across folds (crease angle 80 degrees or more, or `computeVertexNormals` on the welded robe). The 60-degree crease is what draws the stripes. Use 128 radial segments or more and rings every 0.02 H or closer.

### 5.4 The face: not the stock face

A coded head replaces the source face (`codedHead`): a deformed sphere of 64 x 48 segments or more, smooth normals, no visible triangle. Measures are in head height h (crown to chin, 0.133 H):

- **Outline:** an oval, width : height 0.72.
- **Feature heights:** brow ridge at 0.45 h, eyes at 0.50 h, nose base at 0.68 h, mouth at 0.78 h, chin at 1.0 h.
- **Profile:** forehead and nose bridge in one straight line (the archaic profile). Long, straight nose projecting 0.07 h. No dip at the bridge.
- **Brows:** one sharp carved arc each, 0.004 H proud.
- **Eyes:** almond, 0.17 h wide, carved as shallow recesses (0.006 H) with modelled lids. **No pupils, no iris.** The upper lid covers 60 % of the eye: downcast.
- **Mouth:** small and closed, 0.22 h wide. Full lips with a crisp edge. Corners level: no smile curve over 2 degrees and no frown.
- **Cheeks and chin:** full cheeks, rounded chin, no beard, no wrinkles, no ear showing (hair covers them).
- **Pose:** the head bowed 12 degrees (standing) at the neck pivot. The face's sight line, combined with the bow, falls 25 to 30 degrees below horizontal, to the floor in front of the ark.

The face must read from stop 10 as calm, ageless and lowered: a carved temple face, not a person. If it reads as a particular man, a woman or a child, it fails.

### 5.5 Feet

- Only the front 35 to 40 % of each foot shows past the hem: about 0.035 H, or 0.35 cubit.
- A bare foot as carved in relief: the instep slopes up into the hem at 18 to 22 degrees; a row of five fused toes, decreasing from the great toe; toe ends rounded, with grooves 0.0015 H deep between them.
- Width at the toes 0.040 H. Feet point straight forward, 0.060 H apart centre to centre.
- The sole is flat on the floor: the lowest vertex within 0.005 cubit, as now. No rim, no sole edge and no upper line: nothing that reads as footwear.

### 5.6 How the light must read on gold (inner rooms, no key light)

The rooms are lit evenly by rule, so form comes only from what each face mirrors (the room's environment by elevation), from relief and from roughness. Targets, with W the back wall at the figure's height (134 at temple 10, 150 at tabernacle 11):

| Surface | Luma | Note |
|---|---|---|
| Up-facing (shoulder slope, hair dome, forearm tops, upturned fold crests) | W+4 to W+15 | p99 at or under W+20; nothing over 200 |
| Vertical robe front, chest to hem | W-8 to W+2 | One smooth gradient. The chest no darker than W-12 |
| Fold valleys, under-sleeve, under the hair fall | W-18 to W-28 | In strips 0.012 H wide or less; no contiguous region over 3 % of the figure under W-30 |
| Face | median W-4 +-6 | Eye recesses and under the brow W-15 to W-25 |
| Wings, feather faces | W-4 to W+8 | Under-feather recesses 10 to 18 % darker (H9) |
| Figure median | W +-5 | Unchanged |

- **Gold colour:** figure hue 38.5 to 40.5, within 1.0 degree of the wall's; saturation within +-4 points of the wall's.
- **Roughness by fold phase:** crests 0.45, valleys 0.58 (a vertex attribute from the fold function), inside LS-4's statue range.
- **Cavity:** albedo 12 to 18 % lower in valleys, as a vertex attribute. Non-directional, a darkening only.
- **How it gets there:** the C2 reflected-direction floor, then `env` 1.00, then geometry (5.1's A-line and 5.3's smooth normals). Never by a lamp, a rim light, or a lift that depends on view direction or position.

### 5.7 The cover pair: kneeling at the two ends

- **Size:** crown height 0.60 cubit (`KNEELING_HEIGHT` unchanged), the same head, hair, face, robe and sleeves at that scale.
- **Pose:** kneeling on both knees, sitting back toward the heels.
  - Hips 0.24 cubit above the plate.
  - Thighs 25 to 35 degrees above horizontal, pointing toward the other figure.
  - Knee front 0.22 cubit forward of the hip.
  - Lower legs folded flat under the robe, heels under the seat.
  - Torso leaning 15 degrees forward. Head bowed 24 degrees at the neck (as now). The sight line meets the plate 0.25 to 0.40 cubit ahead of the knees.
  - Hands resting open, palms down, on the thighs just behind the knees.
- **Robe on the kneeling body:** drawn tight over the thighs, with three or four folds radiating from each knee and a horizontal break fold at the hip crease. It falls from the knees to the plate in front, and pools behind the heels and at the sides. It joins the plate with a 0.01 cubit fillet (one piece, Ex 25:19).
- **Side profile (the test that says "kneeling"):** horizontal extent from the back of the pooled robe to the knee front 0.36 to 0.42 cubit, which is 0.60 to 0.70 of crown height. The silhouette is an L, not a column.
- **Front and back views:** shoulders 0.24 cubit, robe base 0.32 cubit.
- **Placement (Ex 25:18-19, "one cherub on the one end, and the other cherub on the other end"):** the back of each pooled robe lies 0.04 to 0.06 cubit inside the end bead, so the knees sit about 0.85 cubit from the cover's centre. They face each other along the long axis (Ex 25:20).
- **Wings ("spread out on high, covering the mercy seat"):**
  - Roots at the shoulder blades, behind the shoulders.
  - Each wing rises 35 to 45 degrees for its first 45 %, to an apex 0.78 to 0.85 cubit above the plate (0.18 to 0.25 above the crowns: above the heads, never in front of them).
  - It then arches forward and slightly down to a tip 0.70 to 0.76 cubit above the plate. The two figures' tips are 0.03 cubit apart over the centre.
  - From above, each figure's pair opens in a V toward the long edges and stays within the plan outline +0.05.
  - Length along the arch: 1.75 to 2.0 x crown height (about 1.1 to 1.2 cubits). This replaces 1.0 to 1.15. That limit was only met by moving the figures inward, against Ex 25:19. Each pair's wing is set by its own text: the temple's by wall to wall, this one by "covering". The wings do not read as fans because they are held high and narrow.
  - Vane depth at the root 0.32 to 0.38 cubit, tapering to 0.10 at the tip, with three tracts as now.
  - Coverage in plan between the figures is restated to 55 % or more, because the area between them has grown.
- **From stop 11:** both heads, shoulders, the near figure's knee line and both pairs of hands are in view under the wings.

### 5.8 Geometric checks a coder can run without a browser (`cherubim.test.ts`)

1. A-line: for rings below 0.80 H, z and x are non-decreasing downward (tolerance 0.001 H).
2. Down-facing area: over the robe body (wings, hands and feet excluded), the share of triangle area whose normal elevation is under -10 degrees is 8 % or less (report B2's value, which I expect to be about 30 % on the chest band).
3. Reflection at stop 10: with the reader camera, the share of upper-half robe area whose reflected vector rises more than 20 degrees is reported before and after C2 (information row, no limit).
4. Crown: the hair's top 40 % follows the dome profile within 0.002 H; the top-view outline's radial deviation is 3 % or less; no fillet vertex lies above the dome.
5. Hair fall: the largest gap from the fall's inner surface to the skull or neck is 0.003 H or less; no fall vertex lies forward of the ear line.
6. Face: no vertex comes from the source model above the neck (the source mask excludes y .342 to .452); the eye recess depth is 0.006 H +-0.001.
7. Folds: the robe's fold count is 9 to 11 per figure, the two figures' seeds differ, and normals are smooth (no split vertex on the robe body).
8. Feet: visible length past the hem 0.035 H +-0.005; the lowest vertex within 0.005 cubit of the floor; no face of the foot looks down by more than 60 degrees except the sole.
9. Kneeling: side extent / crown height 0.60 to 0.70; the back of the robe within 0.04 to 0.06 cubit of the end bead; wing apex 0.78 to 0.85 cubit; tip gap 0.03 +-0.005; plan outline +0.05; coverage between the figures 55 % or more.
10. Church: no geometry above the dome; one face; two wings; a test that the head's top view has no radial spikes (C4).

## 6. The layer stack at the strip stops (re-scored on B2)

Score as in the B1 review: 0 absent, 1 present but wrong, 2 works, 3 holds at full size. The panel deltas are mine, from the 48 panels (desk, WebKit).

| Stop | 1 | 2 | 3+4 (4b against 3) | 5 (5 against 4b) | 6 (6 against 5) | 7 | 8 | Weakest |
|---|---|---|---|---|---|---|---|---|
| Tabernacle 7 | 1 | 2 | 2 (5.56) | 2 (21.7) | 1 (0.69) | 2 | 1 | **6.** No incense veil in the air; the tongs lie on the floor. |
| Tabernacle 9 | 1 | 2 | 2 (4.22) | 1 (5.50) | 1 (0.50) | 1 | 1 | **5, 6.** The altar has no lit side; the smoke is a thin wisp. |
| Tabernacle 11 | 0 | 2 | 1 (1.76) | rule (0.42) | rule (0.44) | none | 1 | **1.** Bundled figures; flat plate. |
| Temple 4 | 2 | 2 | 1 (0.71) | (0.22) | 0 (0.46) | 0 | 1 | **3, 4.** Plastic bowl; grid water. |
| Temple 7 | 1 | 2 | 2 (15.08) | 1 (4.03) | 1 (3.70) | 2 | 1 | **5.** No key; haze washes the floor. Bricks for bread. |
| Temple 10 | 0 | 2 | 1 (1.52) | rule (0.48) | rule (0.09) | none | 1 | **1.** Hooded slab figures. |

Panel 2 against 1 (baked light) is 15.6 and 14.6 in the Holy Place and 0.5 to 0.9 elsewhere, as it should be. Temple 7's 15.0 for roughness and wear alone is the floor's reflection changing with roughness. That is accepted, but the floor must then show it: H3 is still not met.

## 7. Targets changed here

- **Wing length of the cover pair:** 1.75 to 2.0 x crown height (was 1.0 to 1.15). **Plan coverage between the figures:** 55 % or more (was 60). **Placement at the ends** made explicit (Ex 25:19).
- **Head size:** 7.5 heads (0.133 H).
- **New geometric rows** (5.8) and scan rows: `figure dark area`, `wing recess`, socket face gradient, navy-ground `ceiling-dark`.
- **Re-seated:** the evenness wall blocks (figure mask), the F10 step box, the ceiling-dark rows, the socket patches (std 6 or less), the `dip` row, `under-robe` renamed `lower robe`, and the lamp-off phase pin.
- **No threshold in either gate script moves.**

## 8. Work list B3: for the next code pass, then the capture

B3 is code only (Codex gpt-6.2-astra, no browser, no bake, no capture).
- One commit per item.
- Run `npx tsc --noEmit`, `npm run test:gallery` and `node scripts/walk-glsl-check.mjs` before each.
- Each commit message gives before and after from the same check: a test number, a geometric measure from 5.8, or a shader assertion.
- Pair the dispatch with a follow-up watcher, and verify the diff before saying anything is done.
- Bakes: **none**. The cherubim are dynamic. The socket and ceiling changes are material, so if a manifest comparison shows a geometry change in the tabernacle, stop and report it; do not bake.

1. **C2 first** (small, and it moves every number after it). Add the reflected-direction object floor in `chunks.ts` for `WALK_OBJ_CEIL` materials in the even box; `FINISH.statue.env` back to 1.00. Write the unit test and its mutation. Report 5.8 row 3 before and after.
2. **C1 and C4, the standing figure:**
   - the ring table and A-line (5.1);
   - shoulders without a shelf;
   - the irregular folds and smooth normals (5.3);
   - wide sleeves with drapes;
   - the crown dome, hair relief, flat band and close fall (5.2);
   - `codedHead` (5.4);
   - bare foot fronts (5.5);
   - the fold-phase roughness and cavity attributes (5.6);
   - the oracle wings cambered: mid-span bowed 0.6 to 0.9 cubit toward the room and the wrist at 40 % of span raised 0.4 cubit, keeping height 10.00, span 10.00, and the tips on the walls and meeting.

   Rows 1 to 8 and 10 of 5.8. If the head cannot reach 5.4 in code, stop and ask (Tripo fallback, free credits, head and hair only).
3. **C3, the kneeling pair:** the new lower body (thighs, knees, lap, folded legs, hands), the pose and robe of 5.7, placement at the ends, and the wing arch (apex, tips, length, vane, V in plan). Row 9 of 5.8. The temple's cover pair uses the same generator: check both.
4. **D1, D2:** the plate in the `ark` finish with the figures' colour and F0; contacts as an ellipse fitted to the hem.
5. **G8:** the phone temple 10 pose (camera at or below 4.5 cubits, both bodies whole within NDC +-0.97), its framing test, and the phone regions redrawn by the rules of 4.3 in the B1 review.
6. **G7:**
   - the phone-tier ceiling diagnosis, steps 1 and 2, written into the commit;
   - the fix;
   - the linen's own level so the navy ground lands at 55 to 75;
   - the coplanar-layer and `receiveShadow` tests.
7. **G6:** the socket ledge reflection (the C2 floor and a 25-degree bevel tilt), per-socket object-space hammer and tone, and the tarnish band.
8. **D3, D4, D5:** the hekhal lamp pool radius and fall-off; the floor's own scatter colour; dust per zone with the near-floor clamp; the tabernacle gold hue (low-luma saturation off gold) and the Most Holy Place floor level.
9. **D6:** bread loaves; vessels on the tables; firepans and snuffers off the floor.
10. **D7, D8:** the oracle wall fine hammer and the tabernacle sheet tone; the Sea bowl roughness, patina and water reflection.
11. **Scan, gate and capture scripts (P3 1 to 8, 10; D9, D10):**
    - the evenness wall mask;
    - the F10 box;
    - the navy-ground rows;
    - socket patch std;
    - `wing recess` and `figure dark area` rows;
    - `lower robe`;
    - the lamp-off incense phase pin;
    - phone boxes or `n/a`;
    - the top-down capture with the room zone forced;
    - **a new side-profile capture** of the cover pair (from the long side, camera at lid height +0.3 cubit, 3 cubits off) and of one oracle figure (from the side wall's line, at 5 cubits);
    - the LS-9 yaw and midpoint hook;
    - phone frame-time logging.
12. **Capture B3** (a separate run under the GPU lock, after the code is merged into the branch). Shots go into `shots/walks-r6/phaseB3/`:
    - tabernacle and temple, all stops, on all four engine and size prefixes;
    - lamp-off plain, with the phase pinned;
    - both gates on the merged set, with overlays to `phaseB3/overlay/`;
    - strips at tabernacle 7, 9, 11 and temple 4, 6, 7, 10 on desk and phone;
    - top-down and the two side profiles, on all engines;
    - LS-9 frames at tabernacle 7 and 11 and temple 7 and 10;
    - phone frame time against 1.10 x B1;
    - prop counts;
    - the nine-frame spot check;
    - B2 / B3 1:1 contact sheets of the oracle figure (face, chest, feet at 3x as well as the whole figure) and of the cover pair (front, top, side).

    Then stop for the lead's review and the **church look** (C1, C3, C4) before anything merges. Step 14b's code may be written meanwhile; it is not captured in the same run.

After B3 is accepted, the B1 review's work list continues at 14b (Noah's ark), then the palace, then Nehemiah, unchanged.

## 9. Counts

- **P1: 10.**
  - New or reopened: C1, C2, C3, C4.
  - Still open from B1: G6, G7, G8.
  - Carried: R4, N4, nehemiah 10 phone.
- **P2: 14.**
  - D1 to D10.
  - Carried: F11, P2-17, N8, H6 (look).
- **P3: 10.**
- **Closed in B2:** G2, G5 (and F10, by eye), H7, the tabernacle 11 corner strip, F15 seam, LS-3 / LS-4 panel rows. **Partly closed:** G3 (soles), G6 (faces, joints), G9 (numbers), H1, H2 (Holy Place), H4, H5.
- **Phase B:** steps 14 and 15 open; step 16 partly met (D8).
