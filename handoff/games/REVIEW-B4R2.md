# Games re-review B4R2: the B4R2 fixes against real screenshots

Design lead, 2026-12-02. Doc only; no code changed. Branch `games/b4` at fdf2a19.

**Verdict: NOT ACCEPTED.** 5 P1, 17 P2, 8 P3 remain. Three of the five P1 are layout and text faults that the green layout check did not catch (a cut Russian button, a stage-end card that runs off a landscape phone, cut final cards); two are scene faults carried from B4R1 (cherubim, oxen). Everything else from B4R1 either passes or drops to P2.

**What I looked at.** `/Users/pliu0036/offload-internal/world/shots/games-b4r2/` (2986 screen PNGs). By eye, at full or near-full size: title, playing, stage end and finish for all three games at 375 x 812 and 1440 x 900; finish at 768 x 1024, 820 x 1180, 812 x 375, 667 x 375, 375 x 667 and 360 x 740 in Russian; landscape title, playing, stage end, quests and final card; the final cards in four languages; Learn, Settings, Quests, card, shelf and collection dialog in four languages; the flood (rise, peak, fall, light and dark, both sizes); parade frames; a2.2, a5.2, a6.2, a6.3, a6.4, the scale frame; tabernacle t2.2, t3.3 layers 2 and 4, t4.2, t4.3, t4.5, t5.1, t5.3, t5.5, finish; temple s1.1, s2.2, s3.1, s3.3 (quest, drafted, end), s4.3, s4.4, s5.1, s5.2 (base, groups turned, all turned, moment, end, turned view), s6.1 (empty, five, ten), s6.2 (quest, carried, set), s6.3, finish; all 52 dioramas at dialog size (light), the two full dialogs; the 3x close-ups of cherubim, oxen, capital and ten parade kinds; six state shots; Home at both sizes; WebKit against Chromium on quests and card. Measured with PIL/numpy: water run length, sky and paving shadow colours, the inner linen colour. Read: the sound measurement table, `data/*.json` and `games/**` for wording.

**What I did not open.** Most of the 2986 files: dark was sampled (titles, playing, flood, finish, t5.3, t5.5, temple later), Chromium was sampled against WebKit on five screens, the 820 x 1180 and 360 x 740 sets on finish only. The dark dioramas, the card-size dioramas, `learn` and `settings` at 1440. I did not zoom the s6.1 floor far enough to see the lampstand outlines (that row rests on the test).

---

## 1. Verdict in one paragraph

The big scene work landed: the flood now covers the plain to the horizon, the Sea is a smooth cast cup, the capital is round with its two rows, the tabernacle no longer wears its bars on the outside, the camp is tents, the titles are composed, the steppers have four arrows, the finish card holds at 768 and in landscape. What stops acceptance is smaller and sharper. The cherubim were rebuilt to the numbers and now read as two crosses, or two men carrying a pole, which is worse for this church than the straw arches were. The oxen are still a ring of gold lumps. And three text screens are cut: the Russian "Walk inside" button on every phone, the stage-end card on every landscape phone, and the last line of the English final card, which is the last sentence the player reads in the game.

---

## 2. Every open B4R1 finding

Rows that passed in B4R1 (P1-1 to P1-6, P1-8, P1-9, P1-12, P2-1, P2-4 to P2-8, P2-10 to P2-12, P3-1 to P3-9 of the first review) were spot-checked on the screens above and still pass; P2-5 (row height) is now proven: the quest rows pitch at 48 px in Chromium and in WebKit at 375.

| B4R1 finding | Verdict | Evidence and remainder |
|---|---|---|
| P1-7 finish card | **REOPEN** | 768 x 1024, 820 x 1180, 812 x 375, 667 x 375 pass in Russian: labels whole, Walk on its own row, card docked right in landscape. But at 375 x 812, 375 x 667 and 360 x 740 the Russian Walk button reads "Войдите внутрь того, что вы постро…" in all three games, both browsers. The fix report says "no ellipsis anywhere". See R2-P1-3. |
| P1-10 temple cameras | PASS | (a) s6.1 and s6.2 at 1440 sit between card and panel. (b) s4.3 frames one round capital, over 300 px at 1440, rows visible. (c) s1.2 prompt says "Tap the words". (d) outlines: on the test. Remainders: R2-P2-8 (capital top), R2-P2-5 (s3.3 subject). |
| P1-11 bronze and oxen | **REOPEN** (oxen and small gold) | Pass: Sea flank, lip, lavers, shafts, capital belly are smooth three-sector metal (`closeup-oxen-turn0`, s5.2 at 1440). Fail: the oxen (R2-P1-2); the lampstand, gold altar and the ten lampstands are still noisy lumps (R2-P2-4). |
| P1-13 sound | PASS, one condition | Table: peaks −6.3 to −8.8 dBFS, RMS −20.0 to −22.6, all above 30 % over 250 Hz (knock 37 %), fades clean, no DC. No synthetic animal ships. Condition unchanged: one person listens once before release and it is recorded. |
| P1-14 tabernacle | PASS | (a) the tent has folds, an eave band, a base line and a coloured screen; with the court it reads as the tabernacle. (b) camp tents are dark ridged tents, no dashes. Remainder R2-P2-3 (cords and pegs). |
| N-P1-1 flood | PASS | Plain is water to the horizon at rise, peak and fall, light and dark, both sizes; no island edge; overcast sky at peak (`#9ea8af` top); tree tops show at rise and fall; hills back at t = .8. Remainder R2-P2-1 (water texture, waterline, rain). |
| N-P1-2 bars outside | PASS | `t3.3-layer2-outside` and `-layer4-outside`: no gold line on any covered face. |
| N-P1-3 cherubim | **REOPEN** | R2-P1-1. |
| N-P1-4 steppers | PASS | Left, right, up, down in a2.2, t4.2, t4.3, t4.5, s6.2, a6.3. |
| N-P1-5 Home shelf | PASS on the check, **not seen** | The Home shots stop at the first 844 px (or 900 px): the heading "Collection · 17 / 17" against "0 / 17" is visible, no picture is. The check reports 52/52 coloured against 0/52. Shots needed (section 6). |
| P2-2 title framing | PASS | Phones: horizon in frame, subject 58 to 64 % (builder's figures; by eye right). 1440: see ruling 1. |
| P2-3 dark path | PASS | No day-bright path on the ark, no stream on the tabernacle. |
| P2-9 warm shadows | PASS | s5.2 shadowed paving samples `#957b70` and `#866e66`: R > B. |
| N-P2-1 top bar name | PASS | Full names at 375 in four languages. |
| N-P2-2 quarry | PASS | Unequal ledges with scrub; no longer the first thing read. |
| N-P2-3 joints | **REOPEN** | In shadow the joints are still light dotted lines across the paving (`closeup-oxen-turn0`, s5.2 at 1440, s4.4). In light they are dark, but dotted. R2-P2-2. |
| N-P2-4 temple handles | PASS | Pills at s2.2 and on the state shots. |
| N-P2-5 Show me | Unproven | `state-show-me-after-two-misses` shows the hint applied (verse highlight, "Length 300"); the bar is Undo, Build, Learn. No shot shows the Show me button. Shot needed. |
| N-P2-6 large text | PASS | At a real 130 % the card is about a third of the screen and the verse stays inline. |
| N-P2-7 s5.2 card | PASS | Oxen note first, ramp note second, Turn is labelled. |
| N-P2-8 dark details | PASS | |
| N-P2-9 ark stage 4 and 6 | **REOPEN** at 1440 only | Phone a4.2 and a4.3: the ramp ground is in frame and the animals read. 1440: two thirds of the frame is roof and the animals are under 20 px. a6.2 accepted as it is (dove centred on the roof, wet plain with pools). R2-P2-9. |
| N-P2-10 elephant | PASS | Trunk and tusk read. Ears: R2-P3-4. |
| N-P2-11 conifers | PASS | Seven tiers. |
| N-P2-12 linen | **REOPEN** | Inner hangings sample `#7e7a72`: still concrete grey; the west wall shows gold boards and the long wall does not. R2-P2-3. |
| N-P2-13 seven dioramas | **REOPEN** in part | Pass: ark 07, 13, 17; tabernacle 05, 14; temple 14, 15. Fail: temple 08 and 17 (crosses, with R2-P1-1), 09 (still a solid gold box), 12 (old chequered capital), 16 (a heap of gold lumps). R2-P2-12. |
| N-P2-14 landscape sockets | PASS | `tabernacle-playing-812x375-ru`: both sockets whole. |
| N-P2-15 parade route | PASS | Six in-game frames per size. |
| N-P3-1 rod | PASS | Wood tones in ark 02 and tabernacle 15. |
| N-P3-2 "System" | PASS | One line in ru and zh-Hant. |
| N-P3-3 counts | PASS | |
| N-P3-4 Close ring | **REOPEN** | Both full dialogs open with the heavy ring on Close, light and dark. R2-P3-2. |
| N-P3-5 stage-end diorama | PASS | |
| N-P3-6 shelf references | Not examined | Phone shelf is a list and passes; the 1440 grid was not opened. |
| N-P3-7 laver piece | PASS | |
| N-P3-8 sawhorse shadows | Not examined at zoom | |
| N-P3-9 night bow | PASS | |
| 4.1 Sea and oxen | Items 1 to 5 and 7 PASS; **item 6 REOPEN** | The stage-5 end card still frames the whole house; the Sea is about 30 px. R2-P2-6. |
| 4.4 lampstand marks | PASS on the test | At shot scale the striped gold floor hides the marks; see R2-P3-7. |
| 4.5 final cards | Delivered; content fails | R2-P1-5. |
| 4.6 Build tap | PASS | But the layout check passed three cut screens; R2-P1-3, -4, -5 each add an assertion. |

---

## 3. Rulings on the "Not met" list

1. **Title at 1440: 30 to 34 % instead of 45 %.** Accepted; the target changes. At widths of 1200 px and over: horizon inside the frame at 6 to 14 % from the top, subject at least 30 % of the safe width, nothing of the subject under the card. All three titles meet that. The 45 % rule stays for widths under 1200.
2. **Knock fundamental at .8.** Accepted. The shared rule (30 % above 250 Hz) outranks the table.
3. **Cherubim from one turn only.** Not accepted as a property of the game: a player who turns the camera in s3.3 or s6.2 looks at a wall. The cutaway must remove the two walls nearest the camera at every quarter turn (R2-P2-7). Close-ups from two turns are due again after R2-P1-1.
4. **Parade close-ups, ground kinds only.** Accepted for the dove (it is clear in a6.2). Still owed: one crop each of the raven and a small bird on the roof, and the ox crop again (the `a4.2-ox` crop shows a tent and a rock, not an ox).
5. **s6.2 "set beneath the wings" shows no ark.** Accepted, and it stays so: the inner room is not opened. 1 Kgs 8:8 gives the picture: the pole ends seen from the Holy Place. Keep that frame; add the note in R2-P3-6.
6. **Dark in en and zh-Hans only.** Accepted for scene screens. Owed in zh-Hant and ru, dark: finish, final card, Learn, stage end, at 375 x 812 (24 shots per browser).
7. **Animal recordings.** Accepted: silent, as ruled in B4R1.
8. **Nobody has listened.** Stays open as the one condition on P1-13. Not a design P1; it is a release gate.
9. **A to F not re-shot after the last two changes.** Accepted for this round. The next round re-shoots what section 6 lists.

---

## 4. Findings in this round

### P1

**R2-P1-1. The cherubim read as two crosses.** (N-P1-3 reopened.)
- Files: `crops3x/webkit-closeup-cherubim-turn0.png`, `webkit-temple-s3.3-drafted-1440x900-en-light.png`, `webkit-dialog-temple-17-light.png`, `dio/dialog-webkit-temple-08-light.png`, `-17-light.png`.
- What: each figure is a post with a cube head and a smaller cube on it; the wings are one thin rod at shoulder height that runs through both. In the scene it is two men carrying a pole; in dioramas 08 and 17 it is two crosses standing beside the ark. In the s3.3 quest the pair is about 40 px high at the left edge of a frame that shows the whole house.
- Target: the wing is a plane, not a rod. Per cherub: body 2 wide, 1.5 deep, a robe that widens to 2.6 at the hem (three steps), no legs showing; one head block 1.2 cube, nothing on top of it; two wings, each 5 long, rooted at the shoulder 1.6 deep (front to back) and 1.2 high, tapering in three feather steps to .5 deep and .3 high at the tip, the trailing edge stepped down 1 cubit at each step so the wing hangs like a wing and not like a beam. Wings level at the top edge. Gold ramp under the metal rule; the wing's upper face `gold@1`, its hanging face `gold`, its underside `gold@-1`. No face, no light, no halo, one face, two wings. The s3.3 subject is the inner room alone (the 20 x 20 x 20 cube): one cherub at least 150 px high at 1440 and 100 px at 375.
- Code: `games/temple/parts.ts:204` `cherubBoxes()`; `games/temple/presentation.ts` (s3.3 subject); `engine/diorama-scenes.ts:343`, `:390`.
- Check: unit test: wing box depth at the shoulder >= 1.5, wing area seen from above >= 4 square cubits each, no box above the head block, span 20 ± .25, tips meet. Stranger test on the s3.3 quest frame and on diorama 17 at dialog size: the answer must be "winged figures", and must not be "cross", "scarecrow" or "men with a pole".

**R2-P1-2. The oxen cannot be counted.** (P1-11 reopened for the oxen only.)
- Files: `crops3x/webkit-closeup-oxen-turn{0,1,3}.png`, `chromium-temple-s5.2-oxen-all-turned-1440x900-en-light.png`, `webkit-temple-s5.2-oxen-group4-turned-375x812-en-light.png`.
- What: the cup is right. Under it is a ring of gold blocks with posts and a speckle texture. At 3x I can find legs; I cannot find three heads on a side, or one pair of horns. The oxen are the cup's colour and noisier than the cup.
- Target: the ox is five plain masses and nothing else: body, neck, head, two horn texels, four legs. No speckle, no dither, no dotted edge on any of them. Tones: back and head top `bronze@1`, flanks `bronze`, belly, inner legs and the gap between neighbours `bronze@-2`. Head 1.1 cube carried forward of the chest by a neck .6 long and lower than the back, so the back line and the head are separate silhouettes. Horns: two single texels in `bronze@1`, one each side of the head, standing above it. A `bronze@-2` gap of at least 2 texels between neighbours at the s5.2 zoom.
- Code: `games/temple/parts.ts` `bronzeOx()`; the metal key in `grain()`.
- Check: the B4R1 acceptance, unchanged: at s5.2 quest, moment and end, 375 x 812, 768 x 1024 and 1440 x 900, both browsers, I count three oxen on each visible side, each with head, both horns, back line and two legs clear of the cup and of its neighbour. `check-game-metal.mjs` gains an `ox-flank` crop with the same 4-texel run rule.

**R2-P1-3. Russian "Walk inside" is cut on every phone finish.** (P1-7 reopened.)
- Files: `{webkit,chromium}-{ark,tabernacle,temple}-finish-{375x812,375x667,360x740}-ru-light.png`.
- What: "Войдите внутрь того, что вы постро…".
- Target: no ellipsis on any finish button in any language at any size. Under 480 px the gold button's label wraps to two lines (min-height 64 px, line-height 1.2, icon centred on the block) or the Russian string is shortened to "Войти в постройку" through the wording test. Wrapping is the rule; the shorter string is allowed as well.
- Code: `game.css:359–361` (`.g-finish .g-row .g-btn--gold`), the `.g-btn` label's `text-overflow`; `ui/strings.ts`.
- Check: `finishReport` asserts for every `.g-finish .g-btn` label `scrollWidth <= clientWidth` and computed `text-overflow` not clipping, at 360 x 740, 375 x 667, 375 x 812, 390 x 844, four languages. The report claimed this already; the assertion must read the label span, not the button.

**R2-P1-4. The stage-end card runs off a landscape phone.**
- Files: `chromium-temple-stageend-667x375-en-light.png`, `webkit-ark-stageend-667x375-zh-Hans-light.png`, `webkit-ark-stageend-812x375-en-light.png`, `chromium-tabernacle-stageend-812x375-ru-light.png`, `chromium-temple-stageend-812x375-zh-Hant-light.png`.
- What: at 812 x 375 Replay and Next are cut in half by the bottom edge in all three games. At 667 x 375 the card also runs off the right edge (the diorama row and the stage line are cut).
- Target: height under 480 px in landscape: the card docks right like the finish card, width min(360 px, 100 % − 24 px), top under the top bar, bottom 8 px above the safe area, its list scrolls inside it and the button row is pinned at the card's bottom, always whole. The diorama row drops first if the height is short. The scene frames into the rectangle left of the card.
- Code: `game.css:203`, `:267`, `:289` (`.g-moment`); the landscape block near `:372`.
- Check: layout check: for `.g-moment` and each of its buttons, `getBoundingClientRect()` inside the viewport minus safe areas, at 812 x 375, 667 x 375, 844 x 390, four languages, three games.

**R2-P1-5. The final text cards are cut and unfinished.**
- Files: `webkit-temple-final-card-375x812-en-light.png` (last line "Yahweh filled the house of Yahweh." sliced through by the rod), `chromium-temple-final-card-812x375-ru-light.png` (ends at "по причине облака," with the rest hidden and no sign of more), `webkit-temple-final-card-1440x900-en-light.png` and `chromium-tabernacle-final-card-1440x900-zh-Hans-dark.png` (a 195 px card in the top left corner of an empty navy screen, Next alone at the bottom), `*-final-card-375x812-zh-Han{s,t}-light.png` (a black "1" button inside the verse).
- What: this is the closing sentence of two games. It is clipped in English, clipped in Russian in landscape, carries a stray footnote button in Chinese, and at 1440 it looks like a debug view.
- Target: text only, as ruled; no picture of glory, no light. The card is centred in the screen, both axes, above the Next button. Width min(560 px, 100 % − 32 px). It grows to its text; if the text is taller than the space it scrolls inside with the bottom fade the verse card uses, and never clips a line. Verse type 22 px / 1.5 at 768 and over, 19 px on the phone. Reference line above as now. Footnote markers are stripped from the final card in every edition. Home stays top left; Next sits centred under the card (max width 320 px at 768 and over). Light theme: the screen behind is the game's cream paper, not navy; dark theme: navy. Nothing else on the screen.
- Code: `main.ts:607` (`g-final` card build), `game.css` `.g-final`.
- Check: test: `.g-final .g-verse` has `scrollHeight <= clientHeight` or is scrollable with the fade class; no `button` or `sup` inside the verse; card centre within 8 px of the viewport centre on x. Shots in four languages, both sizes, both landscape sizes, light and dark.

### P2

**R2-P2-1. Flood water is per-texel noise; no waterline; no rain in the still.** `webkit-ark-a6.1-flood-t.43-1440x900-en-light.png`. Median horizontal run of one colour is 6 px, which is one texel: three blues and a white fleck scattered at random, over four fifths of the frame. The ark sits on it with no contact band, and the t = .12 frame shows no rain. Target: swell, not static: long horizontal bands 2 texels high and 12 to 40 texels long in `water@-1` on `water`, staggered, drifting slowly; white flecks only as short crest runs (3 to 6 texels) on the upper edge of some bands, at most 1 % of water pixels; a 2-texel `water@-2` band round the hull; rain as 1 x 3 texel slanted streaks, visible in a still, from t = 0 until the peak. Code: `engine/flat.ts` water paint, `engine/ambient.ts`. Check: mean run length of a water tone >= 8 texels along x; white share <= 1 %.

**R2-P2-2. Dotted lines.** (N-P2-3.) Two forms. (a) Paving and masonry joints: light dots in shadow, dark dots in light. Target as before: a joint is one step darker than its slab in light and in shadow, solid or absent. (b) Edge highlights are drawn as dotted lines on people, animals, metal and walls (`closeup-a4.2-elephant-turn0`, `closeup-cherubim-turn0`, the capital's shaft). Target: an edge highlight is a solid 1-texel line on lit edges only, or none. Code: `games/temple/masonry.ts`, the edge pass in `engine/pixel.ts`. Check: on the `oxen-turn0` crop, no row of the shadowed paving alternates slab and lighter-than-slab at period 2.

**R2-P2-3. Tabernacle remainders.** (P1-14 a, N-P2-12.) (a) No cord or peg can be seen at the finish zoom (`webkit-tabernacle-finish-1440x900-en-light.png`); the stepped marks sit on the wall face. Target: from each eave, every 10 cubits, a 1-texel `ink-3` line to a peg 5 cubits out on the sand, peg 1 texel `acacia@-1` with a 1-texel shadow; visible at the finish zoom on both long sides. (b) Inner linen is `#7e7a72`. Target `#e8e0cf` ramped (in the tent's own shade no darker than `#b9b2a3`), with the repeat as now. (c) The three inner walls agree: gold boards below the curtain line on all three, linen above.

**R2-P2-4. Small gold furniture is still lumpy.** Lampstand and gold altar in `t4.5-cutaway`, tabernacle diorama 10, temple diorama 16, the lampstands at `s6.1-ten-placed`. Target: the metal rule on every gold piece: flat tones, three steps, no speckle. Lampstand: a shaft and six arms as clean 1-texel lines with a lamp texel at each tip (seven in the tabernacle; the temple stands in the form the note already says is ours).

**R2-P2-5. Interior quests frame the whole building.** t4.1 to t4.5 show the whole 30-cubit tent; the table, lampstand and altar are 20 to 40 px. s3.3: see R2-P1-1. Target: subject = the room the quest names (Holy Place 20 x 10, Most Holy 10 x 10, the temple's inner room), fit rule; a piece being placed is at least 64 px high at 1440 and 48 px on the phone.

**R2-P2-6. Stage-5 end card frames the house.** (4.1 item 6.) `webkit-temple-s5.2-end-{1440x900,375x812}`. Target: frames `SEA`.

**R2-P2-7. The cutaway does not follow the camera.** Builder's own note and ruling 3. Target: at each quarter turn the two walls nearest the camera are removed. Code: `games/temple/world.ts` cutaway; the same in the tabernacle.

**R2-P2-8. Capital top and altar top.** The capital's top face is toned by sector and reads as a disc with a wedge cut out (`closeup-capital-pomegranates-turn1`). Target: any top face of a round part is one tone (`bronze@1`). The bronze altar's top is flat black with one flame post and reads as a pit in every temple frame from s5.2 on. Target: top in `bronze@-1` with a 1-texel rim, a grate of dark lines at 2-cubit pitch, a hearth of three ember texels; the same at night without extra glow.

**R2-P2-9. Ark stage 4 at 1440.** (N-P2-9.) `webkit-ark-a4.2-parade-t.5-1440x900`, `a4.3-parade-t.92-1440x900`. Target: the B4R1 subject box on desktop too; an elephant at least 48 px long.

**R2-P2-10. Bow and ark under the top bar.** `webkit-ark-a6.4-bow-1440x900`: the bow's crown is cut by the frame top and hidden by the bar. `chromium-ark-finish-667x375-ru`: the ark is half under the top bar and tiny. Target: bow crown at least 24 px below the top bar at every size; landscape finish frames the ark in the rectangle left of the card.

**R2-P2-11. s5.2 opens with nothing to tap.** `webkit-temple-s5.2-{1440x900,375x812}-en-light.png`: the prompt says "Tap each group of three and turn it", the scene shows the Sea and no oxen, no handle. Target: when s5.2 opens the twelve stand under the cup, all facing east, each group with a pill handle through `layoutHandles`; the card's Turn acts on the selected group. Code: `games/temple/world.ts:199` (`if (ox?.count)`), `games/temple/handles.ts`. If the capture seed is at fault and the game already does this, say so and re-shoot.

**R2-P2-12. Dioramas.** (N-P2-13.) Temple 08, 17 after R2-P1-1. Temple 09: open the box: two walls and the floor in gold, as temple 07 is in cedar. Temple 12: the scene's round capital. Temple 16: after R2-P2-4. Ark 15: the dove is a white block as big as a cabin; use the scene's dove at twice its texel size, with the leaf.

**R2-P2-13. A note that talks about other languages.** a4.3 in English: "The Russian card says «по семи» … as the BSB and 和合本 word it." (`data/ark.json:1398–1400`). Target: each language's note speaks of its own card. en: "The text can be read as seven or as seven pairs; the game shows seven pairs. Kinds are examples." zh the same sense; ru keeps the «по семи» remark. Through the wording test. The same check on `ark.json:937–939`.

**R2-P2-14. Home.** The shelf pictures are below the fold in every Home shot. On the 390 px shots "Games", the titles and the collection card start at x = 0 with no side gutter. Target: 16 px gutter. If the capture clipped the section, say so and shoot the page.

**R2-P2-15. s1.2 at 1440.** The quarry, which the quest is about, is under the card; the foreground is trees. Target: subject clear of the card by the safe-rectangle rule.

**R2-P2-16. The layout check passed three cut screens.** R2-P1-3, -4 and -5 were all green. Each fix lands with its assertion, and the check prints the count of label spans it measured.

**R2-P2-17. Gold floor and walls at s6.x are busy.** `webkit-temple-s6.1-ten-placed-1440x900`: stripes, flowers and palms in three golds at full contrast; the lampstands and the bearers are lost against them. Target: wall carving at one step from its ground (`gold` on `gold@-1`), floor boards at one step; furniture and people then stand out.

### P3

- **R2-P3-1.** zh-Hant Settings title is 設置; target 設定. (`ui/strings.ts` or the Traditional table.)
- **R2-P3-2.** Collection dialog opens with the focus ring on Close (N-P3-4). Ring on `:focus-visible` only; programmatic focus on open goes to the dialog heading.
- **R2-P3-3.** Glint texels are scattered over the Sea's lower body. The gourds are two rows under the lip and nothing else.
- **R2-P3-4.** Elephant: add the ear plates so the head separates from the body.
- **R2-P3-5.** Conifers in the s5 foreground are larger than the Sea; keep them out of the `SEA` frame or lower them.
- **R2-P3-6.** s6.2: add the note "The inner room is not shown. The text says the ends of the poles could be seen from the Holy Place (1 Kings 8:8)." Four languages, wording test.
- **R2-P3-7.** s6.1 outlines: after R2-P2-17, check they can be seen at 375.
- **R2-P3-8.** The roof of the tabernacle carries two dotted black lines across it; make them solid seams in `hide@-2` or remove them.

### Text and church rules

Clean. No LORD, 耶和华, 上帝, Господь, Jehovah, Trinity, 位格, Old or New Testament wording in `src/games` (grep, zero hits each). The name reads Yahweh, 雅伟, 雅偉, Яхве on every card seen, including the final cards and the collection dialogs. zh-Hant screens seen are fully Traditional (one regional word, R2-P3-1). No depiction of God, no glow or beam over the ark, the mercy seat or the inner room; the inner room stays shut at s6.2. Russian is cut in one place (R2-P1-3) and hidden in one (R2-P1-5).

---

## 5. Fix list, in order

One commit and one test per step; all checks and `npm run build` after each.

1. Russian Walk button: wrap, never ellipsis; label-span assertion (R2-P1-3).
2. Stage-end card on landscape phones: dock right, pinned buttons; rect assertion (R2-P1-4).
3. Final cards: centred, grow or scroll, no footnote marker, paper ground in light; assertions (R2-P1-5).
4. Cherubim: wings as planes, robe, one head block; s3.3 frames the inner room; dioramas 08 and 17 (R2-P1-1).
5. Oxen: five clean masses, tones, horns, gaps; `ox-flank` in the metal check (R2-P1-2).
6. s5.2 opens with the oxen and handles; stage-5 end frames `SEA` (R2-P2-11, R2-P2-6).
7. Cutaway follows the camera turn (R2-P2-7).
8. Water as swell, waterline band, rain (R2-P2-1).
9. Joints and edge highlights solid or absent (R2-P2-2).
10. Tabernacle: cords and pegs, linen colour, three inner walls agree, roof seams (R2-P2-3, R2-P3-8).
11. Gold furniture under the metal rule; quieter gold walls and floor (R2-P2-4, R2-P2-17).
12. Interior subjects (R2-P2-5); ark stage 4 at 1440; bow and landscape ark clear of the bar; s1.2 clear of the card (R2-P2-9, -10, -15).
13. Capital top, altar top (R2-P2-8).
14. Dioramas temple 09, 12, 16, ark 15 (R2-P2-12).
15. Notes per language (R2-P2-13); s6.2 note (R2-P3-6); 設定 (R2-P3-1).
16. Home gutter and shelf shots (R2-P2-14).
17. P3: close ring, Sea glints, elephant ears, conifers, outlines.
18. Layout check prints what it measured (R2-P2-16).

---

## 6. Shots still needed

Both browsers unless noted. A narrow set, not the whole grid.

- **Finish**, 360 x 740, 375 x 667, 375 x 812, 390 x 844: three games, four languages, light; ru and zh-Hant dark at 375 x 812.
- **Stage end**, 812 x 375, 667 x 375, 844 x 390: three games, four languages.
- **Final cards**, 375 x 812, 1440 x 900, 812 x 375, 667 x 375, 768 x 1024: two games, four languages, light and dark.
- **Cherubim**: s3.3 quest, drafted, end at 375 x 812 and 1440 x 900; 3x close-ups from all four turns once the cutaway follows the camera; dioramas 08 and 17 at dialog size, light and dark.
- **Oxen**: s5.2 on opening, each group turned, all turned, moment, end, at 375 x 812, 768 x 1024, 1440 x 900; 3x close-ups from turns 0, 1, 3.
- **Flood**: rise, peak, fall at both sizes, light and dark, plus a 3x crop of the hull's waterline.
- **Tabernacle**: finish at both sizes with a 3x crop of one long side (cords and pegs); t4.1 to t4.5 cutaway at both sizes; a 3x crop of the lampstand.
- **Temple**: s6.1 ten placed and s6.2 carried at both sizes; s4.3 last row; a frame with the altar top; s1.2 at 1440.
- **Ark**: a4.2 and a4.3 parade at 1440 (three frames each); a6.4 at 1440; finish at 812 x 375 and 667 x 375; close-ups of the ox, the raven and a small bird.
- **Home**: the page scrolled so that each of the three shelves is whole, 390 x 844 and 1440 x 900, light, paper, dark, full and empty save.
- **States**: the bar with the Show me button visible, 375 x 812, en and ru.
- **Dark, zh-Hant and ru**, 375 x 812: finish, final card, Learn, stage end.
- **Dioramas**: the two dialog sheets again, light and dark.
- **INDEX.md** lists anything not shot, with the reason.
