# Games re-review B4R3: the B4R3 fixes against real screenshots

Design lead, 2026-12-06. Doc only; no code changed. Branch `games/b4` at 4f0589f plus the capture scripts.

**Verdict: NOT ACCEPTED.** 6 P1, 9 P2, 8 P3.

Three of the five B4R2 P1 are closed for good (Russian Walk button, landscape stage-end card, final text cards). The two scene P1 (cherubim, oxen) are better and still fail. Four P1 are new or raised: the stage-end card runs off an upright iPad, the temple's stone reads as camouflage, the ten lampstands are a thicket, and the bow cannot be seen in its own quest on three of four sizes.

**What I looked at.** `/Users/pliu0036/offload-internal/world/shots/games-b4r3/`. By eye at full size or enlarged: cherubim (quest, drafted, end at both sizes, 3x from four turns, dioramas 08 and 17 light, 08 dark, the full dialog 17); oxen (3x turns 0, 1, 3; open, moment, end at 1440; end at 768 in both browsers; pills at 1440 en and 375 ru); finish at 360 x 740, 375 x 667, 375 x 812, 390 x 844 (eight shots, ru, en, zh-Hant, light and dark); stage end at 667, 812, 844 landscape (four) and the two 768 x 1024 layout shots; final cards (eleven: both games, four languages, five sizes, light and dark); flood at t .12, .43, .8 (1440 light, .43 dark, three phone, one reduced-motion dark); bow at four sizes plus the landscape finish; tabernacle finish, t4.1 to t4.5 at 1440, t4.2 and t4.3 at 375, an enlarged crop of the cords and of the t4.2 corner; temple finish (enlarged, and against the B4R2 finish), s2.3, s4.1, s3.2, s6.1 quest and ten placed (enlarged), s6.2 carried (enlarged), s4.3, s1.2, altar top light, temple finish dark, both night frames; four cutaway turns; ark a4.2, a4.3, a3.1, a5.1 at both sizes, a6.4; ten 3x close-ups; collection dialog (keyboard and tap, light and dark); notes (eight); Settings zh-Hant; the Show me bar (four); six dark zh-Hant and ru screens; Home at 390 (four) and the Ark shelf at 1440; the dialog diorama sheet (light) and eight dioramas enlarged. Read: `game.css` for the stage-end card rules, `data/ark.json` and `data/temple.json` for the note strings, a grep of `src/games` for the forbidden names (zero hits).

**What I did not open.** Most Chromium files (sampled on four screens: they match WebKit). Most language variants of finish, stage end and final card beyond the samples above. Card-size dioramas, dark dioramas other than temple 08. `_layout-shots` other than two. Most of the 60 Home shelf shots. The 1024 x 768 tablet set other than the bow.

---

## 1. Verdict in one paragraph

The text screens are now right: nothing is cut, the final cards are centred on paper, the landscape stage card is docked with whole buttons. The water is water. The tabernacle has cords and a clean lampstand. What stops acceptance is the temple and two framing faults. The cherubim are robed and winged by the numbers I gave, and they still read as two figures with their arms held out along a rail; at collection size they read as two men each raising one arm. That is my specification failing, not the builder's work, and section 4 replaces it. The oxen are clean blocks now, and still a cog of blocks under the cup. The house of Yahweh is drawn in four stone tones from near black to cream in blotches, which without mortar lines is camouflage. The ten lampstands are gold wire on a striped gold floor against a gold wall. And the bow, the last picture of the ark game, is behind the card on a small phone.

---

## 2. Every B4R2 finding

| B4R2 item | Verdict | Shot and remainder |
|---|---|---|
| R2-P1-1 cherubim | **NOT MET** | `crops3x/webkit-closeup-cherubim-turn{0..3}.png`, `webkit-cher-temple-s3.3-drafted-{1440x900,375x812}.png`, `dio/dialog-webkit-temple-{08,17}-light.png`, `dio/dialog-webkit-temple-08-dark.png`. See R3-P1-1 |
| R2-P1-2 oxen | **NOT MET** | `crops3x/webkit-closeup-oxen-turn{0,1,3}.png`, `webkit-ox-temple-s5.2-end-1440x900.png`, `strips/ox-temple-s5.2-end-768x1024.png`. No speckle any more. See R3-P1-2 |
| R2-P1-3 Russian Walk button | MET | `webkit-fin-{ark,temple}-finish-{360x740,375x667,375x812,390x844}-ru-light.png`: «Войти в постройку» whole, no ellipsis in any shot seen |
| R2-P1-4 stage-end card, landscape | MET | `webkit-end-{ark,temple,tabernacle}-stageend-{667x375,812x375,844x390}-*.png`: docked right, Replay and Next whole. A different size now fails: R3-P1-3 |
| R2-P1-5 final cards | MET | `webkit-final-{temple,tabernacle}-final-card-*`: whole, centred, cream in light, navy in dark, no footnote control. Two P3 remain (R3-P3-1) |
| R2-P2-1 flood | MET for swell and rain; waterline not proven | `webkit-flood-ark-a6.1-t.{12,43,8}-1440x900-light.png`, `webkit-rain-ark-a6.1-t.12-reduced-375x812-dark.png`. The `--hull-waterline` crops show open water, no hull: re-shoot |
| R2-P2-2 dotted lines | (a) joints MET; (b) edge highlights **NOT MET** | (a) the paving in `crops3x/webkit-closeup-oxen-turn0.png` is clean. (b) R3-P2-1 |
| R2-P2-3 tabernacle | (a) cords MET; (b) linen met by number; (c) walls agree | `webkit-tab-tabernacle-finish-1440x900.png` (three cords and pegs on the near side). Inside: R3-P2-2 |
| R2-P2-4 small gold furniture | Tabernacle MET; temple **NOT MET** | `webkit-tab-tabernacle-t4.5-cutaway-1440x900.png` (lampstand, table, ark are clean). Temple: R3-P1-5 |
| R2-P2-5 interior subjects | MET for t4.2 to t4.5, s3.2, s6.1; piece sizes not measured | `webkit-rooms-*`. t4.1: R3-P2-7 |
| R2-P2-6 stage-5 end | MET | `webkit-ox-temple-s5.2-end-{1440x900,768x1024}.png` |
| R2-P2-7 cutaway follows camera | MET on turns 0 and 2; turns 1 and 3 not shown | `webkit-cut-tabernacle-t4.5-turn2-1440x900.png`, `webkit-cut-temple-s6.1-turn2-1440x900.png`. Re-shoot |
| R2-P2-8 capital top, altar top | MET | `webkit-temple-s4.3-last-row-1440x900.png`, `webkit-altar-temple-top-1440x900-light.png`. R3-P3-2 on the grate |
| R2-P2-9 ark stage 4 at 1440 | **NOT MET** | `webkit-ark-a4.2-parade-t.5-1440x900.png`: the elephant is about 38 px; `a4.3-parade-t.92`: grass and roof. R3-P2-4 |
| R2-P2-10 bow, landscape ark | Crown at 1440 MET; landscape finish MET; bow hidden elsewhere | R3-P1-6 |
| R2-P2-11 s5.2 opens empty | MET | `webkit-pills-temple-s5.2-open-{1440x900-en,375x812-ru}.png`: twelve under the cup, four pills |
| R2-P2-12 dioramas | 09, 12 MET; ark 15 MET; 16 weak; 08, 17 **NOT MET** | R3-P2-6 |
| R2-P2-13 notes per language | MET | zh-Hans seen in `webkit-notes-ark-a4.3-zh-Hans.png`; en and ru read in `ark.json`. The en and ru shots do not reach the note: re-shoot |
| R2-P2-14 Home | MET | `webkit-home-*-390x844.png`: 16 px gutter, pictures in view. R3-P2-8 on the length of the page |
| R2-P2-15 s1.2 at 1440 | MET | `webkit-temple-s1.2-1440x900.png` |
| R2-P2-16 layout check | MET | It printed what it measured and found two real faults |
| R2-P2-17 gold floor and walls | Walls MET; floor **NOT MET** | `webkit-temple-s6.1-ten-placed-1440x900.png`. R3-P1-5 |
| R2-P3-1 設定 | MET | `webkit-settings-zh-Hant-title-375x812.png` |
| R2-P3-2 Close ring | MET | Ruling in section 5 |
| R2-P3-3 Sea glints | MET | The flank is three clean sectors |
| R2-P3-4 elephant ears | MET | `crops3x/webkit-closeup-a4.2-elephant-turn0.png` |
| R2-P3-5 conifers | MET | |
| R2-P3-6 s6.2 note | MET in English | `webkit-temple-s6.2-carried-1440x900.png`. The `notes-temple-s6.2-card-*` shots show s6.3: re-shoot zh-Hans, zh-Hant, ru |
| R2-P3-7 lampstand outlines | **NOT MET** | None can be seen in `webkit-rooms-temple-s6.1-quest-{1440x900,375x812}.png`. With R3-P1-5 |
| R2-P3-8 roof seams | MET | |
| N-P2-5 Show me | MET | `webkit-states-{temple,tabernacle}-show-me-bar-375x812-en.png`: gold lamp button between Undo and Build, as LOOK-SPEC line 448 |
| P1-13 sound | Release gate stands | Nobody has listened |

---

## 3. Text and church rules

Clean. No LORD, 耶和华, 耶和華, 上帝, Господь, Trinity, 位格 in `src/games` (grep, zero files). Yahweh, 雅伟, 雅偉, Яхве on every card seen. No glow, beam or halo over the ark, the mercy seat or the inner room in any frame, day or night; the night glows are camp fires and the altar hearth only. Cherubim: robed, one head, two wings, no halo. The inner room stays shut at s6.2. One contradiction between a note and its picture: R3-P2-6.

---

## 4. Findings

### P1

**R3-P1-1. The cherubim read as men with their arms out.** (R2-P1-1.)
- Shots: `crops3x/webkit-closeup-cherubim-turn0.png` (two robed T shapes joined by one level rail with a fringe), `-turn1.png` and `-turn2.png` (seen along the wing: one diagonal bar through both), `dio/dialog-webkit-temple-17-light.png` and `-08-dark.png` (two cloaked men each raising one arm).
- What is wrong: the wing is a horizontal slab at shoulder height, as thick as an arm, and the head sits on top of it. A slab at the shoulder is an arm. The hanging plane is one cubit deep, too little to change the outline. This was my specification in B4R2; it is withdrawn.
- Fix (`games/temple/parts.ts` `cherubBoxes()`, `engine/diorama-scenes.ts`): total height 10.
  1. Robe as now (2 x 1.5, hem 2.6, three steps), to the shoulder at 8.2. Head one block 1.4 cube, 8.4 to 9.8, set .3 forward of the body's centre.
  2. Each wing is a **vertical plane**, .5 thick front to back, rooted on the back of the figure (its front face .3 behind the head's back face), so the head stands clear in front of the wings.
  3. Wing length 5 in five steps of 1. Top edge level at 9.6 for the whole length (it meets the wall and the other wing at 9.6). Chord (top edge down) per step from the body outward: 5.0, 4.4, 3.6, 2.6, 1.4. So at the body the wing hangs from above the shoulder to below the waist.
  4. Feathers: on the wing's face, horizontal bands 1 cubit high alternating `gold` and `gold@-1`; the lower edge of each step ends in a .4 notch. Top edge strip .3 high in `gold@1`. Solid tones, no dither, no edge line.
  5. Two forearms, .5 x .5 x 1.2 each, crossed on the chest in `gold@-1`, so that nothing else can be taken for an arm.
  6. Use the cast-figure key (`@c`) on every box: no dotted outline.
  7. Dioramas 08 and 17 use the same boxes at a scale where a cherub is at least 60 px high in the dialog picture (it is about 45 now); the camera faces the wings square on (wing plane within 30 degrees of the picture plane).
- Check: unit test: wing box thickness <= .6, chord at the body >= 4.8, wing area seen from the front >= 16 square cubits each (it is about 7), no wing box below 4.4, head front face forward of every wing box, span 20 ± .25, tips meet. Stranger test on the s3.3 drafted frame at 375 and on diorama 17 at dialog size, light and dark: the answer must be "winged figures"; "cross", "scarecrow", "men with arms out", "men pointing" or "saluting" each fail it.

**R3-P1-2. The oxen cannot be counted.** (R2-P1-2.)
- Shots: `webkit-ox-temple-s5.2-end-1440x900.png` (a toothed ring under the cup), `crops3x/webkit-closeup-oxen-turn0.png` (one ox can be found at 3x; three a side cannot), `strips/ox-temple-s5.2-end-768x1024.png` (same in both browsers), `webkit-pills-temple-s5.2-open-1440x900-en.png` (twelve facing east read as stacked planks).
- What is wrong: every ox is the cup's colour with no line between it and its neighbour; body, head and gap are all about one cube; the oxen are packed inside the cup's shadow. The people beside them read at once because they carry a solid dark outline.
- Fix (`games/temple/parts.ts` `bronzeOx()`, the post pass):
  1. Proportions: body 2.6 long, 1.0 wide, 1.2 high; legs 1.0 high, .3 square, set in .2 from the body's ends; neck .6; head .8 wide, .8 high, 1.0 long, its top .3 below the back line; horns two texels each, rising above the head, in `bronze@2`.
  2. Spacing 2.4 between centres in a group (1.4 clear between flanks). The group stands so that head, neck and shoulder (1.6 of each ox) are outside the cup's rim seen from above; hindquarters inward, as the text says.
  3. Tones: back and head top `bronze@1`, flanks `bronze@-1` (one step under the cup's flank, so ox and cup part), belly and far legs `bronze@-2`.
  4. Outline: the same solid 1-texel figure outline the people have, in `bronze@-3`, round each ox's own silhouette (drawn per ox id, so two oxen that overlap keep a line between them).
  5. Diorama temple 15 uses the same oxen.
- Check: at s5.2 open, moment and end, at 375 x 812, 768 x 1024 and 1440 x 900, both browsers: I count three heads, each with both horns and a back line, on each visible side; legs are required on the nearest ox of each visible group only (ruling 1). `check-game-metal.mjs` `ox-flank` stays.

**R3-P1-3. The stage-end card runs off an upright tablet.** (New; 15 FAIL lines.)
- Shots: `_layout-shots/tabernacle-en-tablet-768x1024-stage-card.png`, `_layout-shots/temple-en-tablet-768x1024-finish-or-final.png`, `strips/ox-temple-s5.2-end-768x1024.png` (both browsers): the card's right 80 px, with the ends of the quest rows and the piece row, are outside the screen.
- Cause: `game.css:247` centres a 520 px card in the space right of the verse card (`left: calc(409px + (100% − 409px)/2)`); at 768 that space is 359 px wide.
- Fix: `@media(min-width:768px) and (max-width:1099px) and (orientation:portrait){.g-moment{left:50%;width:min(520px,calc(100% - 48px))}}` (the verse card is not on screen during the stage card). For landscape in the same band keep the offset and add `width:min(520px,calc(100% - 409px - 24px))`.
- Check: the 15 lines pass; `momentReport` runs at 768 x 1024, 820 x 1180, 1024 x 768 in four languages.

**R3-P1-4. The temple's stone reads as camouflage.** (New. The blotches were there in B4R2 under the mortar lines; I did not call them then. Without the lines they are the first thing seen.)
- Shots: `webkit-mason-temple-s2.3-1440x900.png` (the long wall), `webkit-temple-finish-1440x900.png` (the house reads as a ruin), `crops3x/webkit-closeup-oxen-turn0.png` top left and `crops3x/webkit-closeup-capital-shaft-turn{0,1}.png` (interlocking patches of near black, grey, tan and cream).
- What is wrong: blocks take one of four tones spread over the whole stone ramp, at random. Dressed stone (1 Kgs 6:7) is even.
- Fix (`games/temple/masonry.ts`):
  1. A wall face uses two tones only, one step apart: `stone` and `stone@1` on a lit face, `stone@-1` and `stone` on a shaded face. At most 30 % of blocks take the second tone. No block is more than one step from its face's base tone.
  2. Courses 1.5 cubits high, blocks 3 to 5 cubits long, running bond.
  3. Course lines: one solid texel in the face's tone one step down, drawn only where a course is 6 texels high or more on screen (s2.x, s4.x close frames); at the finish zoom none. No vertical joints under 8 texels of block length.
  4. The same for the court wall and the porch.
- Check: unit test on the tone set per face (two tones, one step). On `mason-temple-s2.3-1440x900` the long wall's lit face holds at most three colours (two block tones and the course line).

**R3-P1-5. The ten lampstands are a thicket.** (R2-P2-4 and R2-P2-17 for the temple, raised.)
- Shots: `webkit-temple-s6.1-ten-placed-1440x900.png`, `webkit-temple-s6.2-carried-{1440x900,375x812}.png`, `webkit-rooms-temple-s6.1-quest-1440x900.png`.
- What is wrong: ten stands of 1-texel wire, each with six branches, overlap one another and ten tables; their shadows are dithered; the floor is striped in two golds two steps apart; the wall behind is gold. Nothing can be counted, and at s6.2 the ark and its bearers are lost in it. A bronze pillar stands in front of the room in the default view.
- Fix:
  1. Temple lampstand form (`games/temple/parts.ts`; the note already says the form is ours): a solid stand, not wire. Base 1.4 x 1.4 x .4; shaft .5 x .5 x 5; head bar 2.2 x .5 x .4 across the house; seven flame texels on the bar in `flame`. Tones `gold@1` top, `gold` lit side, `gold@-1` shade side; cast-figure key; solid 1-texel outline `gold@-3` per stand. `TEMPLE_FURNISH_SCALE.lampstand` becomes 1.
  2. Places: five a side at z ±7, every 3.5 cubits along the nave, starting 2 cubits before the inner room's doors.
  3. Tables: the game's card is 1 Kings 7:48–49. Kings has one table. The ten tables of 2 Chr 4:8 come out of the scene; one gold table stands on the centre line with the gold altar. `counts.tables` and its tests change with it. (A design ruling under the owner's delegation; say so in the fix report so that he can overrule.)
  4. Nave floor: one flat tone `gold@-1`; board lines, if any, one step. No stripes.
  5. Shadows inside a cut-away room are one flat step with a solid edge, no dither.
  6. Lampstand places at the s6.1 quest: footprint outline 2 texels wide in `ink-3` on the floor, visible at 375.
  7. Default camera at s6.1 and s6.2: the quarter from which neither pillar crosses the nave (looking from the south-west or north-west), or the pillars are cut away with the near walls while a stage-6 room quest is open.
- Check: on `s6.1-ten-placed` at both sizes I count five and five. On `s6.2-carried` the ark and four bearers are clear of every stand.

**R3-P1-6. The bow cannot be seen in its own quest.** (R2-P2-10, raised.)
- Shots: `webkit-bow-ark-a6.4-375x667.png` (no bow: the card covers the sky), `webkit-bow-ark-a6.4-1024x768.png` (a short piece of arc between card and panel), `webkit-bow-ark-a6.4-812x375.png` (a quarter of it), `webkit-bow-ark-finish-812x375.png` (cut by the finish card). At 1440 it is whole and right.
- Fix (`games/ark/presentation.ts`, the bow placement in the post pass): in a6.4 and on the ark finish the subject is the union of the ark and the bow. Fit that union into the safe rectangle (the screen minus the top bar, the verse card, the quest panel, the action bar or the finish card). Both feet of the bow and its crown are inside the safe rectangle; the crown is at least 24 px under whatever is above it; the bow's span is at least 60 % of the safe rectangle's width. On a portrait phone in a6.4 the verse card opens at its short height (at most 30 % of the viewport) so that the safe rectangle is at least 300 px high.
- Check: a test on the arithmetic at 375 x 667, 375 x 812, 390 x 844, 812 x 375, 1024 x 768, 1440 x 900; `check-game-layout.mjs` asserts the bow's projected box lies inside the safe rectangle in a6.4 and on the ark finish.

### P2

**R3-P2-1. Dotted lines are still drawn.** (R2-P2-2 b.) `crops3x/webkit-closeup-cherubim-turn0.png` (robe and wing), `crops3x/webkit-closeup-capital-shaft-turn0.png` and `webkit-altar-temple-top-1440x900-light.png` (dotted flutes down both pillars), `crops3x/webkit-closeup-a4.2-elephant-turn0.png` (legs and ear), `crops3x/webkit-closeup-oxen-turn0.png` (a row of light crosses along a shadow's edge on the paving, dotted outlines on the walls), `webkit-rooms-tabernacle-t4.2-quest-1440x900.png` (dotted verticals at the corner). The threshold change did not cure it. Fix: remove the light edge-highlight pass. Keep one edge treatment only: the solid dark 1-texel outline on figures (people, animals, oxen, cherubim are covered by their own keys). Pillar flutes are solid 1-texel lines one step down, or none. Check: on the six crops above, the count of highlight texels with no highlight neighbour up, down, left or right is zero.

**R3-P2-2. Inside the tabernacle the bars lie on top of the linen.** `webkit-rooms-tabernacle-t4.2-quest-1440x900.png`, `webkit-tab-tabernacle-t4.5-cutaway-1440x900.png`. Five gold bars cross each linen wall and stick out past each other at the corner in an X; the one-cubit band at the foot alternates gold and dark brown blocks; both walls are the same flat `#bbb5a7`, which reads grey. Fix: no bar on any inner face (the linen covers them, as the coverings do outside). The foot band is gold boards, all `gold`, with a 1-texel `gold@-1` joint every 1.5 cubits. The two inner faces differ by one step: `#d9d2c2` on the face toward the light, `#c4bdae` on the other. The woven figures stay.

**R3-P2-3. The finish card is 48 % at 360 x 740.** (13 FAIL lines.) `_layout-shots/narrow-ark-en-360x740-finish.png`, `webkit-fin-ark-finish-360x740-ru-light.png`. The 46 % limit stands. Every Walk label now fits on one line, and a 64 px block round one line is too tall. Fix: under 480 px the gold button is 52 px when its label is one line and 64 px only when it wraps (min-height 52 px, padding-block 8 px, let the text set the height). Remove the 56 px special case at `game.css:488` (ruling 9). Check: the 13 lines pass; card height <= 46 % at the four phone sizes in four languages.

**R3-P2-4. Ark stage 4 at 1440.** (R2-P2-9.) `webkit-ark-a4.2-parade-t.5-1440x900.png`, `webkit-ark-a4.3-parade-t.92-1440x900.png`. The elephant is about 38 px; at t .92 the frame is roof and grass. Fix: at widths of 1100 px and over the `APRON` subject is fitted to 70 % of the safe rectangle's width (it is fitted to the whole apron and the roof now); elephant at least 48 px long; the roof takes at most a quarter of the frame.

**R3-P2-5. After the cherubim are set the camera leaves them.** `webkit-cher-temple-s3.3-end-1440x900.png` (the near cherub is behind the verse card), `webkit-cher-temple-s3.3-end-375x812.png` (cut by the left edge). The frame is s3.4's, which opens the moment s3.3 is done. Fix: on finishing s3.3 hold the `INNER` frame for 1.2 s (none under reduced motion: cut straight) before s3.4 frames; s3.4's subject box is the nave and the inner room together, inside the safe rectangle, so both cherubim are clear of the card at every size.

**R3-P2-6. Dioramas.** (a) Temple 08 and 17 after R3-P1-1; temple 15 after R3-P1-2; temple 16 after R3-P1-5 (the stands read as racks). (b) `webkit-dialog-temple-17-light.png`: the picture shows the ark under the cherubim in the open, and the note under the verse says "The inner room is not shown". The note belongs to the s6.2 scene. Fix: the collection dialog for card 17 does not carry that note (the picture is the collection's own view of 1 Kgs 8:6); the s6.2 card keeps it. (c) Dioramas ark 14 and 15 and temple 13 and 15 still use the old speckled water; see R3-P3-3.

**R3-P2-7. t4.1 opens on three handles and no ark.** `webkit-tab-tabernacle-t4.1-cutaway-1440x900.png`: Length, Width and Height pills hang over bare sand in the corner of the room. Fix: until the measures are tapped the ark stands as a drafted outline (the game's draft style, 2.5 x 1.5 x 1.5) and the pills attach to it; the frame is the Most Holy Place, the outline at least 64 px high at 1440 and 48 px at 375.

**R3-P2-8. Home on a phone is 13,285 px long.** `_home-shots/home-390x844-light-full-page.png`. The three collections are laid out in full, 52 cards one under another, on the app's Home. I passed "the phone shelf is a list" in B4R2 without the whole page in front of me; that pass is withdrawn. Fix: under 768 px each game's shelf is one row that scrolls sideways (cards 220 px wide, picture on top, snap to card, 16 px gutter, the last card's edge showing so that the row is seen to scroll), with the heading "Collection · 17 / 17" opening the game's own collection dialog. Page height under 2,600 px with all three full. At 1440 the grid stays; cards in one row take the tallest card's height (card 10 is taller than 6 to 9 in `_home-shots/home-1440x900-light-full-1-shelf.png`).

**R3-P2-9. Learn sheet icons cannot be seen in dark.** `webkit-dtl-ark-learn-ru-dark.png` (rows «Войти в постройку», «Читать», «Размеры»): the three row icons are dark brown on navy. Fix: the row icons take the row's text colour (`currentColor`) in every theme. Check: icon against ground at least 3 : 1 in light, paper and dark.

### P3

- **R3-P3-1. Final card.** At 768 and over Next sits about 240 px under the card (`webkit-final-temple-final-card-1440x900-en-light.png`, `-768x1024-ru-light.png`): card and button are one centred group with a 32 px gap. In landscape the reference line is about 6 px under the rod (`-812x375-ru-light.png`): padding-top at least 14 px at every size.
- **R3-P3-2. Altar grate.** `webkit-altar-temple-top-1440x900-light.png`: the bars are near black and as wide as the gaps, so the top reads as a black lattice. Bars .3 wide in `bronze@-3`.
- **R3-P3-3. Old water.** The Sea's water (`crops3x/webkit-closeup-oxen-turn0.png`) and the diorama water are still the speckle with white crosses. Still water in a vessel: one tone with at most three short crest runs; diorama flood tiles use the swell.
- **R3-P3-4. Credits.** `webkit-settings-zh-Hant-title-375x812.png`: the line "Raven sound: National Park Service" is English on a Traditional Chinese screen, and the credits list sheep, elephant and dove recordings although the standing ruling is that animals are silent. The credits list what ships, in the screen's language.
- **R3-P3-5. Home game tiles** show a 3D still (`webkit-home-light-full-390x844.png`), not the pixel game they open. Check it against the Home spec; if nothing rules it, the tile is the game's own title frame.
- **R3-P3-6. Ark 15.** The leaf cannot be seen at dialog size (`dio/dialog-webkit-ark-15-light.png`): two texels of `leaf` at the dove's beak.
- **R3-P3-7. Cords** kink where they cross the foot band (`webkit-tab-tabernacle-finish-1440x900.png` enlarged): one straight line from eave to peg.
- **R3-P3-8. a4.3 at 1440, t .92** shows no animal near the door for the last seconds; keep the last pair on the ramp until the quest closes.

---

## 5. Rulings on the builder's ten choices, and on the focus ring

1. **Oxen legs.** Accepted. Legs are required on the nearest ox of each visible group; head, both horns and back line on all three. The geometry changes (R3-P1-2).
2. **No painted dark between backs.** Accepted. Separation comes from the per-ox outline, the flank one step under the cup, and 1.4 cubits clear between flanks.
3. **Pegs are bronze.** Accepted (Exod 27:19).
4. **Curtain line one cubit above the ground inside.** The number is accepted. What is drawn on it is not: no bars over the linen, and the foot band is plain gold (R3-P2-2).
5. **Phone sizes depend on the card; t4.3 frames the middle 12 x 10.** Accepted, measured with the verse card at the height it opens at.
6. **Temple furniture scale and places.** Overruled for the lampstands (scale 1, new form, new places) and for the ten tables (one table); the gold altar at 1.5 stays (R3-P1-5).
7. **From the west at stage 6 the shut doors stand in the way.** Accepted; it is the rule.
8. **No flame on the altar, no pool at night.** Accepted.
9. **56 px Walk button on a 667-high phone.** Overruled: one rule for all phones, 52 px for one line, 64 px when wrapped (R3-P2-3).
10. **Three cords a side.** Accepted.

**Focus ring on Close.** LOOK-SPEC (Focus, line 513) gives every focused control a 3 px ring with a halo. A dialog opened from the keyboard that shows the ring on Close is correct, and it tells a keyboard user where they are. Opened by tap or click there is no ring (`webkit-coll-tabernacle-tap-light.png`, `chromium-coll-temple-tap-dark.png`). Accepted as it is; R2-P3-2 is closed. No change.

---

## 6. Fix list, in order

One commit and one test per step; `tsc`, `test:games`, the five check scripts and `npm run build` after each. Nothing in this list is optional and nothing is deferred.

1. Stage-end card at 768 to 1099 portrait and landscape (R3-P1-3).
2. Walk button height by line count; remove the 667 special case (R3-P2-3). After 1 and 2 `check-game-layout.mjs` prints FAILED: 0.
3. Cherubim: vertical wing planes, head forward, forearms, cast key; dioramas 08 and 17 (R3-P1-1).
4. Oxen: proportions, spacing, tones, per-ox outline; diorama 15 (R3-P1-2).
5. Masonry: two tones a face, courses, course lines by zoom (R3-P1-4).
6. Stage 6: solid lampstands, places, one table, flat nave floor, flat interior shadows, place outlines, camera clear of the pillars; diorama 16 (R3-P1-5).
7. Bow: union subject, safe rectangle, short card on phones; layout assertion (R3-P1-6).
8. Remove the light edge pass; solid flutes (R3-P2-1).
9. Tabernacle inside: no bars on linen, gold foot band, two wall tones; straight cords (R3-P2-2, R3-P3-7).
10. Ark stage 4 at 1100 px and over; last pair on the ramp (R3-P2-4, R3-P3-8).
11. s3.3 hold and s3.4 subject (R3-P2-5).
12. t4.1 drafted ark with its pills (R3-P2-7).
13. Diorama 17 without the scene note; diorama water (R3-P2-6, R3-P3-3).
14. Home: sideways shelves under 768, equal card heights at 1440 (R3-P2-8).
15. Learn icons in dark (R3-P2-9).
16. P3: final card spacing, altar grate, Sea water, credits, Home tiles, ark 15 leaf.
17. Re-shoot section 7, then the listening test (release gate).

---

## 7. Capture gaps that must be re-shot

Both browsers. Before the next review, with the fixes in.

Gaps from this round:
- **Cutaway at turns 1 and 3** with the camera re-centred on the room: temple s3.3, s3.4, s6.1; tabernacle t4.5; 1440 x 900.
- **Mis-aimed 3x crops** (each shows something other than its name): hull waterline (shows open water), a4.2 elephant under `edges` (a rock), capital shaft under `edges`, long wall, long wall in shadow, court paving (they show a roof, the lavers, the altar). Aim each from the lab's own projection, as `ox-flank` does.
- **Tabernacle lampstand 3x**, from the t4.5 cutaway.
- **Final card scrolled to its end**: force the state (Russian at 568 x 320, or large text at 667 x 375) and shoot top and end.
- **Notes**: a4.3 in en and ru with the card scrolled to the note; s6.2's card in zh-Hans, zh-Hant and ru (the present files show s6.3).
- **a6.4 at 375 x 812 and 390 x 844** (not in the bow set).
- **Rooms**: the measured height of the piece in px beside each shot (64 at 1440, 48 at 375).

Not needed: the Home sign alone in the bar (the final-card shots cover it); whole-shelf Home in Chromium (the scripted pairs are enough).

For the fixes: cherubim (s3.3 drafted at both sizes, 3x from four turns, dioramas 08 and 17 light and dark); oxen (the B4R2 set); stage end at 768 x 1024, 820 x 1180, 1024 x 768 in four languages; finish at the four phone sizes; masonry (s2.1, s2.3, s4.1, finish, and the three wall crops); s6.1 quest, five placed, ten placed and s6.2 carried and set at both sizes, day and dark; bow at six sizes in a6.4 and on the finish; t4.1 to t4.5 at both sizes; a4.2 and a4.3 at 1440; Learn in dark in four languages; Home page whole at 390 in three themes; the dialog diorama sheets, light and dark.
