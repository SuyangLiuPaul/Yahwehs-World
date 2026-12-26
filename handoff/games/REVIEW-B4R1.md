# Games re-review B4R1: the 22-step fix against real screenshots

Fable, design lead, 2026-11-30. Doc only; no code changed, nothing committed.

**What I looked at.** `/Users/pliu0036/offload-internal/world/shots/games-b4r1/` (656 PNGs). By eye: the phone four-language strips for title, playing, later, stage end, finish, quests, learn and settings; desktop playing, title, finish and later at full size; all 52 dioramas (light, and dark for the temple); every `x-` quest shot at 1440 that the findings below cite, plus the phone ones for a4.3, s5.2 and t4.1; the ten lab frames; Home in three themes; landscape, small phone, the state shots, four 768 screens, the shelf and three collection dialogs. Zoomed crops were cut for the Sea and oxen, the tabernacle tent and camp, the steppers, the dove and the parade animals. Shadow colours were sampled from the PNGs. The fourteen sound files were decoded with ffmpeg and measured (length, peak, RMS, spectrum, envelope), and `scratch/audio-build/synth.py` was read line by line.

**What this set still cannot show.** Chromium at 375 x 812 and WebKit at 1440 x 900 (so P2-5, P3-2 and P3-3 are not provable). The animal parade (both lab frames show an empty island). The flood at its peak in game. The scale reveal (first and last lab frames are the same). The two final text cards. A take in flight. A real 130 % text size. I did not open every one of the 656 files: dark was sampled (ark playing and finish, tabernacle playing and finish, temple later, temple dioramas), and zh-Hant and ru were checked on strips only.

**Counts remaining.** 10 P1, 18 P2, 9 P3.

---

## 1. Verdict in one paragraph

The interface work is done well. The Home sign, the sheets, the Russian bar, the phone card, the slim finish card, the shelf sheet, Settings and Learn all pass. The dioramas went from placeholders to 52 small scenes, most of them good. What is not finished is the scene: metal still reads as wicker, the oxen still cannot be counted, the tabernacle is a brown crate with its bars outside its curtains, the camp is still bunkers with white dashes, the cherubim are two straw arches, and the flood is a blue rectangle on a sunny meadow. Sound is half right: the foley can be finished by synthesis with the changes below, the three synthetic animals cannot ship.

---

## 2. Original findings

| Finding | Verdict | Reason and target |
|---|---|---|
| P1-1 Home sign | PASS | In `.g-top` on every screen seen; none in a dialog. |
| P1-2 sheet insets | PASS | Text and controls sit 16 px in on all phone sheets seen. |
| P1-3 Russian bar | PASS | Undo is icon-only; nothing clipped at 375, 667 high or 812 wide. |
| P1-4 stray pipe | PASS | None seen in ru Learn, cards or dialogs; test exists. |
| P1-5 phone card | PASS | Title and prompt show when they fit; otherwise the toast does. See N-P2-6 for 130 %. |
| P1-6 Home shelf palette | PASS | Ink on cream in light and paper, ivory on navy in dark. The shelf's content is a new finding (N-P1-5). |
| P1-7 finish card | **REOPEN** | Phone portrait and 1440 pass (40 % and 245 px; the building is clear). At 768 x 1024 the button row overflows: "Walk inside the one you buil" is cut, its icon and the Collection chevron hang outside their buttons (`webkit-ark-finish-768x1024-en-light.png`). At 812 x 375 in Russian the card is broken: clipped Walk label, icons outside buttons, no Start again, the temple a thumbnail (`x-temple-finish-812x375-ru.png`). Target: the row wraps. At widths under 900 px: Walk full width on its own row, then Replay, Look around and Collection as three equal columns. Landscape phone (height under 480): card docks right, width 360 px, full height minus the top bar, buttons stacked, scene framed in the left safe rectangle. Location: `game.css` `.g-finish` rules; `main.ts` finish paint. Check: `finishReport` gains `scrollWidth <= clientWidth` for every `.g-finish .g-btn` at 768 x 1024, 820 x 1180, 812 x 375 and 667 x 375, four languages. |
| P1-8 dioramas | PASS | Every piece is now a thing, 96 x 72 at whole scales, base per quest, phone shelf is a list. Seven pieces need another pass: N-P2-13. |
| P1-9 king's house | PASS | Gone from title, s1.1, s1.2 and finish. |
| P1-10 temple cameras | **REOPEN** | s6.1 and s6.2 on the phone pass. Open: (a) at 1440 the Holy Place sits in the lower right quarter, half under the pillars and the camera cluster, and the left half of the frame is empty court (`x-temple-s6.1-1440x900-en-light.png`). Target: centre the INTERIOR subject in the rectangle between the card (right edge 416) and the quest panel (left edge 1100), fit rule, no part under the camera cluster. (b) s4.3 shows a masonry corner; the capital is a 60 px object at the top edge and the pomegranates that "fill the rows one by one" cannot be seen (`x-temple-s4.3-1440x900-en-light.png`). Target: subject = the two capitals only, `[8, 3, 22, 17]`-class box at height 18 to 23.5, zoom by the fit rule so one capital is at least 160 px high at 1440 and 110 px on the phone. (c) s1.2 has no handle or marker on the stones. If the quest is a verse tap, change the prompt to say so ("Tap the words that tell where the stone was dressed", through the wording test, four languages); if it is a scene tap, the dressed blocks carry handles. (d) lampstand places: see section 4. Location: `temple/world.ts:15–25`, `temple/presentation.ts`, `temple/handles.ts`, `data/temple.json`. |
| P1-11 bronze and oxen | **REOPEN** | Shafts pass: flat with one lit column. The rest fails. The Sea's upper band is vertical stripes and its lower band a 1-texel checker (`x-lab-temple-oxen-end.png`); lavers and capitals are noisy lumps (`x-temple-s6.1-1440x900-en-light.png`); the same weave is on the cherubim, the lampstands and temple dioramas 08, 14, 16. Oxen: refused again, exact fix in section 4.1. Metal target: on any cast or overlaid part, no two tones alternate at a period of 1 or 2 texels. Round parts are toned by the angle of the true circle, in three sectors (lit on the sun-side third, base, low on the far third), not by which box face is drawn. The gourds of 1 Kgs 7:24 are two rows of single lit texels, one texel apart, directly under the lip, and nothing else on the bowl. Location: `temple/parts.ts` `grain()` and the box compaction above it; `engine/pixel.ts` if the checker is made there. Check: a script crops the Sea flank, a laver, a capital and a cherub from a shot and fails if the mean horizontal run length of a tone is under 4 texels. |
| P1-12 dove | PASS | The dove reads, with the leaf; standing water is in frame; a6.3 is dry. Puddles accepted in place of the plane. Framing and the plain are follow-ups: N-P2-9. Handle: section 4. |
| P1-13 sound | **REOPEN** | Section 4.2. |
| P1-14 tabernacle | **REOPEN** | Bronze altar, laver, gate screen and court hangings pass. Open: (a) The tent is a flat brown crate (`chromium-tabernacle-finish-1440x900-en-light.png`, `webkit-tabernacle-stageend-375x812-*`). Target, colour and 1-texel relief only: the outer covering overhangs each long side by half a cubit and throws a 1-texel shadow line under the eave; the side faces carry drape folds, alternate 2-cubit columns in `hide` and `hide@-1`; a hem line in `hide@-2` one cubit above the ground with the silver sockets showing below it; the cords must be visible at the finish zoom (they are not): 1 texel, `ink-3`, from each eave to a peg 5 cubits out, every 10 cubits, with a 1-texel peg shadow. (b) Camp tents still carry rows of white dashes and still read as stone huts with stairs; the same prop makes Noah's household tents (`x-ark-a4.2-1440x900-en-light.png`). Target for `props.ts:44` `tent()`: no dashes or dots of any kind; a ridge silhouette (five tiers narrowing to a 1-cubit ridge, not four flat steps); body in a goat-hair brown-black (`goatHair` and `goatHair@1` bands), not ashlar grey; door in `gap`; two guy lines. Keep the jitter. (c) New, same object: N-P1-2. Check: the stranger test from B4 on the finish shot, for the tent and for one camp tent. |
| P2-1 green button | PASS | |
| P2-2 title | **REOPEN** (framing only) | Label, icon and reference line pass. Framing: the tabernacle phone title is still sand with eight specks and no horizon; the ark phone title is a strip of earth with no horizon; the temple titles are filled by the quarry (N-P2-2). Target: the first-quest subject fills at least 45 % of the safe rectangle's width and the horizon is inside the frame on the phone (it is at 1440 for none of the three; put it at 8 to 14 % from the top there). Location: `main.ts` title framing. |
| P2-3 dark scene | **REOPEN** (path only) | Plain, sand, paving and lamp pools pass; this is now the same site in the evening. The path on the plain still glows at day brightness on the ark (`chromium-ark-playing-1440x900-en-dark.png`, `webkit-ark-finish-375x812-*-dark.png`), and on the tabernacle it turns into a grey-green band that reads as a stream (`webkit-tabernacle-playing-375x812-*-dark.png`). Target: the path takes exactly the plain's own night multiply and stays in the plain's hue; at night it is at most 6 % lighter than the plain. |
| P2-4 iPad panel | PASS | |
| P2-5 row height | PASS, unproven | 48 px in WebKit. Chromium at 375 not shot; measure in the next round. |
| P2-6 Learn order | PASS | |
| P2-7 collection dialog | PASS | See N-P3-4 for the focus ring. |
| P2-8 Kidron | PASS | A brook now; the house is the subject. |
| P2-9 warm shadows | **REOPEN** | Sand passes (sampled `#927462`). The temple court does not: shadow on paving samples `#756877` against lit `#d8c8a5`, which is exactly the old (.54, .52, .72). The slabs are boxes, and "top faces keep the old tint". Target: the tint is chosen by material key, not by ground versus box: sand, paving, ashlar, terrace soil and quarry stone take (.62, .55, .62) on every face. The quarry steps are violet for the same reason. Check: sample test on `x-temple-s5.2`: shadowed paving has R >= B. |
| P2-10 More verses | PASS | |
| P2-11 finish details | PASS | Card-reference grid rows not done: N-P3-6. |
| P2-12 stage-end framing | PASS | Except temple stage 5: section 4.1. |
| P2-13 not seen | Partly seen | Failures became N-P1-1, N-P1-2, N-P1-3. Still unseen: parade, a5.2 silence, final cards, scale reveal. |
| P3-1 stripe | PASS | |
| P3-2, P3-6 wrapping | PASS, unproven | No single-character last lines in the strips. Chromium phone not shot. |
| P3-3 CJK bold | Unproven | Needs Chromium at 375. |
| P3-4 Settings | PASS | N-P3-2 for one wrap. |
| P3-5 handle gap | PASS | |
| P3-7 quiet buttons | PASS | |
| P3-8 camera button | PASS | |
| P3-9 socket dash | PASS | |

---

## 3. New findings

### P1

**N-P1-1. The flood is a blue rectangle on a sunny meadow.**
- Files: `x-ark-a6.1-1440x900-en-light.png`, `x-ark-a6.1-375x812-en-light.png`, `x-lab-ark-flood-peak.png`.
- Problem: the water covers only the island's footprint, with a hard straight edge and a grass rim. The plain around it is dry green with tufts and a path, the sky is clear with white clouds. Gen 7:19–20: all the high mountains under the whole heaven were covered. This is the central picture of the game and it reads as a paddling pool.
- Target: at a6.1 the plain itself is water from the island to the horizon, in the water material, with no path and no tufts. The far and near hill bands sink below the waterline as the level rises; at the peak none shows. The sky goes to an overcast ramp (top `#7f8c96`, horizon `#b9c1c4`), no white clouds, rain as now. No island edge is visible at any level above 3 cubits. As the water falls (8:1–5) the hill bands return first. The ark floats level, casting a 2-texel darker band on the water.
- Location: `ark/world.ts:127–153` (`flood`, `hasWorld`), the plain and sky paint in `engine/flat.ts` and `engine/ambient.ts`.
- Check: in a peak frame, zero grass-palette pixels below the horizon line outside the ark; test on the plain's material at `flood > 14`. My eye on rise, peak and fall frames, both layouts, light and dark.

**N-P1-2. Tabernacle: the gold bars are drawn outside the goat-hair curtains.**
- File: `x-tabernacle-t3.3-1440x900-en-light.png`.
- Problem: with linen and goat hair laid, the tent is a black box with five gold lines along its side. The bars run through rings on the boards (Exod 26:26–29); the curtains hang over them. With the stripes it reads as a container.
- Target: once t3.1 is done, no bar is visible from outside on any face a curtain covers. Bars show only in the frame stage and in the cutaway interior. The goat-hair face gets the drape folds of P1-14 (a) in `goatHair` tones.
- Location: `tabernacle/world.ts` (bar boxes and layer order), `tabernacle/parts.ts`.
- Check: unit test: for a replay past t3.1, no `gold` box lies outside the curtain envelope on the north, south and west faces.

**N-P1-3. The cherubim are two straw arches.**
- Files: `x-lab-temple-cherubim.png`, temple dioramas 08 and 17, `x-temple-collection-dialog-s6.2-*`.
- Problem: each is a lumpy T on two legs in the wicker weave; together they read as a rope gateway. Nothing says wing, body or head.
- Target (1 Kgs 6:23–28, 2 Chr 3:10–13): each cherub 10 cubits high; two wings of 5 cubits each, held level at shoulder height, so the pair spans the 20-cubit room wall to wall and the inner tips meet at the centre line; they stand on their feet facing the nave. Build: an upright body 2 cubits wide, a distinct head block, each wing a flat plane 5 long, 1.5 deep at the shoulder tapering to .5 at the tip, with three feather steps on the trailing edge. Gold ramp, smooth, under the metal rule of P1-11. No face detail, no light, no glow.
- Location: `temple/parts.ts` (`buildStandingCherub` conversion, colour `wicker` on line 23, and the default `grain`), `engine/diorama-scenes.ts` temple 08 and 17.
- Check: unit test on wing span (20 ± .25 across the pair), tip contact, height 10. Stranger test on the s3.3 moment frame: "winged figures".

**N-P1-4. The placement steppers show two identical up arrows.**
- Files: `x-ark-a2.2`, `x-ark-a6.3`, `x-tabernacle-t4.3`, `x-tabernacle-t4.5`, `x-temple-s6.2` (all 1440).
- Problem: the four buttons read left, right, up, up. One of them moves the piece the other way.
- Target: left, right, up, down, each with its own chevron, each with an accessible name, in that order. If the fourth is not "down" but another action, it gets its own icon and a visible 11 px label under the row.
- Location: the stepper paint in `ui/card.ts` or `ui/controls.ts`, and `icons.css`.
- Check: test that the four stepper buttons have four different icon classes and four different `aria-label`s.

**N-P1-5. Home: a full save and an empty save show the same grey shelf.**
- Files: `x-home-{light,paper,dark}-full-390x844.png` against `x-home-light-empty-390x844.png`.
- Problem: all pieces are flat grey silhouettes in both. Either the Home shelf does not read the save, or the seed in the capture failed silently (`check-home-collection.mjs:16` swallows the error with `.catch(() => {})`). In the grey state pieces 05 and 06 of the tabernacle are also the same shape.
- Target: with a finished save every Home piece is in full colour, as in the game's own shelf; with an empty save each is a silhouette with a lock-free "not yet" label. Remove the swallowed catch so a failed seed fails the check.
- Location: `ui/collection.ts` (save read on Home), `scripts/check-home-collection.mjs:16`.
- Check: the Home check asserts at least one saturated pixel (chroma over 40) in every picture for the full save, and none for the empty one.

### P2

**N-P2-1. The game's name is cut in the top bar on the phone.** "The Tabern…", "Solomon's …", "Ноев ков…", "所罗门的…" on every phone shot. Target at widths under 420 px: the progress chip drops its pips and shows the ring and the count only ("◎ 1/18"); the sign takes the space. Full name visible in four languages at 375 and 360. Location: `game.css` `.g-top`, `main.ts:332`. Check: `signReport` asserts the title's `scrollWidth <= clientWidth`.

**N-P2-2. The quarry reads as a ziggurat.** `chromium-temple-title-1440x900-*`, `x-temple-s1.2-*`. A free-standing grey stepped platform with a flat top and violet stripes, the largest thing in the first frame. Target: a cut in a hillside: a rock rise in terrace-soil and stone tones with scrub on top, the worked face on one side only, three or four irregular ledges of unequal depth, loose blocks and chippings at the foot. No flat symmetric top. Location: `temple/site.ts`.

**N-P2-3. Light dotted lines across shadowed paving and masonry.** `x-temple-s4.3-1440x900`, `x-temple-s5.2-*`. Joints are drawn lighter than the slab inside shadows and break into dots. Target: a joint is always one step darker than its slab, in light and in shadow, and is a solid 1-texel line or absent. Location: `temple/masonry.ts`, the shadow pass in `engine/pixel.ts`.

**N-P2-4. Temple handles are a different control.** `x-temple-state-wrong-take-status-375x812.png`, `x-temple-s2.2-1440x900`. Three 175 px plates stacked at the left on the phone, signboards on posts at 1440, while the ark and the tabernacle use small pills at the object. Target: the same pill, anchored at the measured edge, through `layoutHandles`. Location: `temple/handles.ts`, `temple/temple.css`.

**N-P2-5. "Show me" is an unlabelled gold bulb, and Learn loses its label when it appears.** `x-ark-state-show-me-375x812.png`. Target on the phone: Undo 56 px icon, Show me labelled, Build labelled, Learn 56 px icon (`56px 1fr 1fr 56px`). Location: `game.css` `.g-actions`, `main.ts` action paint.

**N-P2-6. Large text.** `x-*-state-text130-375x812.png`. The card takes about 74 % of the screen and verse fragments sit centred on their own lines ("finished stones", "whose heart"). The capture scaled fonts after layout, so this may be the method. Target: test with a real root size (`html{font-size:130%}` set before load); `fitCard` re-runs on font change; tappable spans stay inline and left-aligned; the card never passes 60 % at 130 %.

**N-P2-7. s5.2 card.** `x-temple-s5.2-1440x900-en-light.png`. The note under the oxen quest is about the bronze altar's ramp (`data/temple.json:2500`), and a lone unlabelled turn button sits under "More verses". Target: the note belongs to the altar quest; here the note is "The text gives no size or form for the oxen; theirs is ours." (wording test, four languages). The turn button gets a label ("Turn").

**N-P2-8. Dark details.** Stat-pill icons are near-invisible on the finish card (`chromium-tabernacle-finish-1440x900-en-dark.png`); target `--g-ink-2`. Disabled Undo nearly vanishes over dark paving; target 55 % plate opacity minimum.

**N-P2-9. Ark stage 4 and 6 framing and ground.** a4.2 and a4.3 on the phone give half the frame to the roof; the animals are specks (`x-ark-a4.3-375x812`). Target: subject = ramp, door and the waiting ground, `[doorX-40, -70, doorX+40, -20]`, height 12. a6.2 is still a diagonal slab of roof at both sizes; target: subject centred on the dove's landing point, 80 cubits wide, the ridge line and sky in the top fifth. At a6.2 the plain outside the island is still a dry flowering meadow around a muddy island; target: the plain in its wet tone with standing-water patches and no flowers until a6.3.

**N-P2-10. The elephant is a grey block.** `x-ark-a4.2-1440x900` crop. No trunk, no ears, no tusks; reads as a boulder beside the giraffes. Target: trunk 1 texel wide hanging to the knee, ear plates, two tusk texels. Location: `engine/figures.ts`.

**N-P2-11. Cypress and cedar at close zoom are three green cubes.** `x-temple-s5.2-*`, `x-lab-temple-oxen-*`. At the Sea's zoom they are the crudest thing in frame. Target: seven or more tiers with a 1-texel inset each, two greens alternating by tier, a visible trunk; or keep them out of the s4 and s5 subject frames.

**N-P2-12. Tabernacle linen reads as concrete.** `x-tabernacle-t4.3-1440x900`. The inner hangings are flat mid-grey with small colour dabs. Target: linen `#e8e0cf` ramped, the cherubim work as a regular repeat in blue, purple and scarlet at 2-cubit pitch. The gold boards show on all three inner walls below the curtain line.

**N-P2-13. Seven dioramas.** Temple 08 and 17 (cherubim, with N-P1-3). Temple 09: a mustard box; show the cutaway room with gold walls and floor (1 Kgs 6:21–22 is the inside). Temple 14 and 16: metal rule. Temple 15: the Sea is drawn as a flat square lid; use the scene's bowl and oxen after section 4.1. Ark 17: the bow is a chain of chunky blocks; use flat bands as in the scene. Tabernacle 05: reads as a quilt; show two curtains joined by loops and clasps with the cherubim repeat. Ark 07 against 13 differ only by a ramp; 13 shows the shut door with no ramp and no people.

**N-P2-14. Landscape Russian card clips its sockets.** `x-ark-playing-812x375-ru.png`: the Length and Width sockets are cut by the lower rod. Target: in landscape the card scrolls inside itself or drops the note first.

**N-P2-15. The parade lab route shows nothing.** `x-lab-ark-parade-mid.png` and `-end.png` are the same empty island with no ark. Fix the route or shoot in game; the parade is still unseen.

### P3

- **N-P3-1.** The cubit rod is red and white, like a surveyor's pole (`x-ark-a2.2`, ark diorama 02, tabernacle 15, temple 03). Target: two wood tones.
- **N-P3-2.** "Follow system" wraps to two lines in the Theme control at 375. Target: "System" on the phone, four languages.
- **N-P3-3.** Quest counts mix "1/1", "3" and blank. Target: one form, or none when there is nothing to count.
- **N-P3-4.** The collection dialog opens with a heavy navy ring on Close. Target: `:focus-visible` only.
- **N-P3-5.** The stage-end card's diorama is shown below 1x. Target: 96 x 72 at 1x exactly.
- **N-P3-6.** Shelf card references at different heights when a title wraps (carried from P2-11).
- **N-P3-7.** Tabernacle diorama 14: the laver is a square tray; match the scene's round basin.
- **N-P3-8.** Sawhorse and timber pile shadows on the ark title run as dotted lines on the earth; make them solid.
- **N-P3-9.** A rainbow under stars on the dark finish. Keep the bow; at night dim it by the scene's own multiply.

---

## 4. Decisions on the open items

### 4.1 The oxen: not accepted; reshape the bowl, keep the oxen's size

The oxen are not too small. At 2.6x a back stands 2.76 cubits and a body is 4.2 cubits long, which is a real ox, and at the quest zoom that is about 40 texels. They cannot be read because the bowl is drawn as a straight tub of radius 5 all the way down, so every body is under it and only muzzles show, in the bowl's own colour and weave.

The text (1 Kgs 7:23–26): ten cubits brim to brim, five high, thirty round; a handbreadth thick; brim like a cup, like a lily; two rows of gourds under the brim; on twelve oxen, three to each compass side, hindquarters inward. It gives no size for the oxen and no profile for the bowl below the brim. Both are ours, and the note says so (N-P2-7).

Fix, all figures in cubits for the 10-cubit Sea (scale with `size` and `high` as now):

1. **Bowl profile**: a cup, not a tub. Radius by height above the underside: 0 → 3.75; .75 → 4.3; 1.5 → 4.65; 2.5 → 4.85; 3.5 → 4.9; 4.5 → 5.0 (lip). The ring under the lip stays at 4.9 so the lip reads as flared. Brim to brim stays 10, height stays 5.
2. **Bowl position**: unchanged. Underside at 2.75 (`LIFT = 1` with the model's own 1.75), so the backs still meet it.
3. **Oxen**: scale stays 2.6. Radius of the part origin 4.125 → 4.5. Result: haunch at 3.23 (under the 3.75 underside by .52, which is the bearing), shoulder front at 5.9, head 6.2 to 7.05, muzzle 7.37. Bodies from mid-back forward are now outside the bowl's lower outline. Lateral spacing stays 2.1 (gap .7 between neighbours). Corner clearance between groups: .43.
4. **Subject**: `SEA` half-width 7 → 7.5: `[40.5, 16.5, 55.5, 31.5, 8]` (`temple/world.ts:15`).
5. **Tone**: oxen in `bronze` and `bronze@1` as authored; the bowl's underside disc `bronze@-2`, its lowest 1.5 cubits `bronze@-1`, body `bronze`, lip `bronze@1`. A 1-texel `bronze@-2` contact line where bowl meets back. Metal rule of P1-11 on all of it.
6. **Stage-5 end frame**: frames `SEA`, not the whole house.
7. **Tests** (`tests/games/temple-oxen.test.ts`): keep 2.6 and the back at 2.756; replace the 4.125 pins with 4.5; add: haunch radius >= 3.2 and <= underside radius − .4; muzzle radius − 5 >= 2.2; no box of one group intersects a box of the next; bowl radius at the underside = 3.75 ± .05 and at the lip = 5 ± .05.

Accept: s5.2 quest, moment and end at 375 x 812, 768 x 1024 and 1440 x 900, both browsers. I count three oxen on each visible side, each with head, both horns, back line and at least two legs clear of the bowl and of its neighbour.

### 4.2 Sound: eight foley cues may stay synthesised if changed as below; no synthetic animal ships

Nobody can listen, so the ruling is from the code and the measured files. Shared rules for all fourteen: peak after encoding at or under −6.0 dBFS (take −5.5, saw −5.6, ox −5.0, camel −4.7 are over); 5 ms fade in and 10 ms fade out on every file (page ends at 11 % level, camel at 9 %, dove starts at 51 %, sheep at 35 %, elephant at 29 %: each is a click); at least 30 % of each cue's energy above 250 Hz so a phone speaker plays it; RMS −22 ± 1.5 dB for foley and −20 ± 1.5 for animals.

| Cue | Verdict | What the code does | Change |
|---|---|---|---|
| take | Redo | Noise burst plus a sine sweeping 1100 Hz downward: a small laser zap | Drop the sweep. Tick = two fixed damped modes, 820 Hz (9 ms) and 1930 Hz (5 ms). Flick = three noise grains of 4 ms, 6 ms apart, band 1.5–5 kHz |
| knock | Redo | A 210→130 Hz sine with 85 % of its energy under 172 Hz: a drum machine tom, silent on a phone | No pitch drop. Four bar modes at 180, 410, 730, 1180 Hz with decays 40, 25, 15, 10 ms at gains 1, .7, .45, .25; contact noise 1.5–4 kHz for 4 ms at .35 |
| page | Adjust | Band noise with a slow wobble: a soft whoosh | Add 10 irregular crackle grains (2–4 ms, 2–6 kHz) and a soft 300 Hz, 20 ms touch at start and end; fade the tail |
| chime | Adjust | Two notes of pure decaying sines at 740 and 1110 Hz: a notification ding | Lower to 523 and 784 Hz; double every partial with a twin .4 % sharp for the bowl's beat; 3 ms strike noise 2–6 kHz at .15; fundamental decay .35 s, upper partials .12 s |
| saw | Redo | Noise strokes plus a wobbling 330 Hz sine, which is the loudest thing in the file: a whistle under hiss | Remove the sine. Body = band noise 350–700 Hz at .25. Strokes alternate: push at 110 teeth per second, full level, .17 s; pull at 80, level .6, .14 s; push again |
| cloth | Accept with one change | Three low noise swells and a settle | Add a 5 ms snap, 2–5 kHz at .3, on the first swell |
| stone | Redo | A 95→55 Hz sine: 85 % of energy under 80 Hz, inaudible on a phone, a kick drum on headphones | No sine. Thud = noise 90–350 Hz, 60 ms decay, with modes at 140 and 260 Hz (30 ms). Grit = eight grains, 1–3 kHz, spread over the first 120 ms. No ring |
| water | Redo | A sine gliding 420→1520 Hz under the noise: a slide whistle | Remove the sine. Pass the noise through one moving resonance, Q about 6, centre 380→1250 Hz. Ninety bubbles, denser toward the end, each chirp at most 1500 Hz per second |
| sheep | Keep (recording) | | Fades only |
| elephant | Keep (recording) | Largest spectral bin is at 0 Hz: a DC offset or rumble from the low-pass | High-pass at 80 Hz, then fades |
| dove | Keep (recording) | Second coo is at about a third of the first | Lift the second coo 4 dB; fades |
| ox, camel, raven | **Not accepted** | Vowel synthesis from a harmonic stack through two or three formants; the camel is clipped with tanh and is 3 dB louder than anything else | Replace with recordings |

For ox, camel and raven: recordings under CC0, public domain or CC BY (the owner allowed CC BY downloads on 11-29; credit in Settings and `SOURCES.json`). Fetch them through a real browser session from the file pages of Wikimedia Commons, one file at a time, not by scripted search; the main session can do this in Chrome. If no usable recording is in hand at release, that animal makes no sound: remove its cue from the parade table and keep the 400 ms rule. A fake animal voice is worse than a silent one. The oscillator fallback stays as it is.

Accept: the measurement script from this review, committed as `scripts/check-game-sound.mjs` or `.py`, passes the shared rules; a spectrogram PNG per cue goes in the next shot set; a person listens once before release (owner or tester) and that is recorded in the report.

### 4.3 Dove handle on desktop

Not needed. a6.2 is a verse tap ("Tap what the dove brings back"), and the dove now reads without a marker. Closed. The framing change in N-P2-9 still applies.

### 4.4 The ten lampstand places

Floor marks stay; no handles. The count is tapped in the verse and the stands are set "one by one", so a handle would promise a tap that does nothing. But the marks change: black squares read as holes in a gold floor. Target: a 1-texel outline square in `gold@-1`, two texels inside each place, no fill; as each stand arrives its outline goes. In dark the same, one step darker.

### 4.5 Final text cards not captured

Not acceptable for the next round. Add a capture route: `?game=capture&at=final` seeds a finished replay and opens the last card directly (the same seed the finish shot uses, one step earlier). Shoot both, four languages, both sizes, light and dark. Content rule: no picture of glory, no light effect; text only.

### 4.6 Ark desktop "cannot tap [data-k=build]"

Fix it in this round; "it fails on the base too" is not a reason to ship it. Something covers Build during the stage reveal at 1440: either the stage-end card is still hit-testable while it leaves, or the check taps before the reveal ends. Find which with `document.elementsFromPoint` at the button's centre in the failing step. If an overlay is in the way, it gets `pointer-events:none` from the moment its exit starts. If the check is early, it waits for the reveal's end event, not a timer. The layout check must be green for all three games at all three sizes before the next shoot.

---

## 5. Work list, in order

One commit and one test per step. After each: `npm run test:games`, `check-game-layout.mjs`, `check-game-collection.mjs`, `check-home-collection.mjs`, `check-card-prompt.mjs`, and `npm run build` with the exit code shown.

1. Layout check green: the Build tap at 1440 (4.6).
2. Steppers: four distinct icons and names (N-P1-4).
3. Finish card at 768 and in landscape (P1-7).
4. Home shelf reads the save; the seed cannot fail silently (N-P1-5).
5. Top bar: full game name on the phone (N-P2-1).
6. Metal rule: angle-toned round parts, no 1–2 texel alternation, gourds as two dot rows (P1-11).
7. The Sea as a cup, oxen at radius 4.5, tones, subject, stage-5 end frame, tests (4.1).
8. Cherubim rebuilt (N-P1-3).
9. Tabernacle: bars under the curtains; drape, hem, eave, visible cords; linen colour (N-P1-2, P1-14 a, N-P2-12).
10. Tent prop: ridge shape, goat-hair tones, no dashes; used by the camp and by Noah's household (P1-14 b).
11. The flood: plain, hills, sky, edge (N-P1-1). Then the wet plain at a6.2 and the stage 4 and 6 subjects (N-P2-9).
12. Temple cameras: s6.x at 1440, s4.3 on the capitals, s1.2 prompt or handles; lampstand outlines (P1-10, 4.4).
13. Shadow tint by material; joints darker than slabs (P2-9, N-P2-3).
14. Quarry as a hillside cut; trees at close zoom (N-P2-2, N-P2-11).
15. Temple handles as pills (N-P2-4).
16. Title framing; dark path; dark pill icons and disabled Undo (P2-2, P2-3, N-P2-8).
17. Show me label; s5.2 note and Turn label; landscape sockets; large text (N-P2-5, N-P2-7, N-P2-14, N-P2-6).
18. Elephant (N-P2-10).
19. Dioramas: the seven pieces (N-P2-13), after steps 6 to 9 so they reuse the new parts.
20. Sound: eight foley cues re-synthesised to the table, three recordings cleaned, three animal recordings fetched or their cues removed; measurement script (4.2).
21. Capture routes: final cards, a working parade route, in-game flood peak, scale reveal (4.5, N-P2-15).
22. P3 list (N-P3-1 to N-P3-9).

---

## 6. Re-shoot for the next round

**Rule for this round: every screen below is shot in both WebKit and Chromium, at both 375 x 812 and 1440 x 900.** That is four shots per screen per language and theme. Languages en and ru unless noted; light, plus dark where marked. Sound on. Contact strips per screen with the two browsers side by side.

**A. Grid, all three games, four languages at both sizes, both browsers, light; en and zh-Hans in dark:** title, playing, later, card, quests, learn, stage end, finish, shelf, collection dialog, settings, rolled.

**B. Key states, both browsers, both sizes, light and dark:**
- Ark: a1.1; a2.2 with the cutaway; **the animal parade** in game at a4.2 and a4.3, three frames each (first pair on the ramp, mid, last pair entering), plus a 3x crop of every kind once; a5.2; **the flood** at a6.1: rising, peak and falling, in game; a6.2 with the dove in the air and landed; a6.3; a6.4 with the bow; the scale reveal's first and last frame.
- Tabernacle: t1.2 with the Overflow moment; t2.2 with the frame standing; t3.1, t3.2, t3.3 (one frame per layer, from outside); **interiors** with the cutaway at t4.1, t4.2 (the ark of the Testimony in place and the veil hung), t4.3, t4.4, t4.5; t5.1, t5.3, t5.5; **the final text card**.
- Temple: title; s1.1; s1.2; s2.2; s3.1 and s3.2 **interiors**; **the cherubim** at s3.3: quest, moment and end, plus a 3x crop; s3.4; s4.2, s4.3 (first and last pomegranate row), s4.4; **the oxen quest** s5.1 and s5.2: quest, each of the four groups turned, moment and end, plus a 3x crop from two camera turns; the stage-5 end card; s6.1 (empty outlines, five placed, ten placed); **the ark of the covenant** at s6.2: carried, and set beneath the wings; s6.3; **the final text card**.
- **Landscape phone**, 812 x 375 and 667 x 375, both browsers, four languages: title, playing, a measuring quest with sockets, stage end, finish, quests sheet, the final text card.

**C. Other sizes, WebKit and Chromium:** 768 x 1024 and 820 x 1180 for title, playing, stage end, finish, shelf (four languages for finish); 375 x 667 and 360 x 740 for playing, quests, learn, finish (en, ru).

**D. Home, both browsers, 390 x 844 and 1440 x 900:** the three shelves from the top of the page, light, paper and dark, full save and empty save, with the save's quest count printed in the log beside each shot.

**E. States, both browsers, 375 x 812:** a take lifted (hold the frame at 40 % of the flight, not 90 ms after the tap); a wrong take built with its status line; Show me after two misses; Assist with steppers at a2.2 and t4.3 (crop of the four buttons); text at a real 130 % root size on a title-and-prompt card and on the longest verse per game; reduced motion on a watch quest.

**F. Collection:** all 52 dioramas at card size and all 52 at dialog size, light and dark, as contact sheets; the dialogs for tabernacle 08 and temple 17, light and dark.

**G. Sound:** one spectrogram PNG and one waveform PNG per cue (ffmpeg `showspectrumpic` and `showwavespic`), and the measurement script's table.

**H. INDEX.md** lists any screen from A to G that could not be shot, with the reason. A missing final card or a missing parade frame is a failed round, not a note.
