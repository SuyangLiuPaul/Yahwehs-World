# Games review B4: real screenshots against the look spec

Fable, design lead, 2026-11-30. Doc only; no code changed, nothing committed.

**What I looked at.** Capture set `/Users/pliu0036/offload-internal/world/shots/games-b4/` (624 PNGs). I viewed every WebKit screen for all three games as four-language strips at 375 x 812, the desktop screens at 1440 x 900 (full size for playing, later, title, finish, shelf; 2 x 2 strips for sheets), the 768 x 1024 set for the tabernacle, and dark for title and playing. WebKit against Chromium was done by a pixel-difference ranking of all 312 pairs, then by eye on the top differences. Code was read where a screenshot needed a cause.

**What this set cannot show.** No Home page, no landscape phone, no dark for anything but title and playing, no 768 for anything but title and playing, and only three quests per game (stage 1, one late quest, one stage end). The animal parade, the flood, the tabernacle and temple interiors, the cherubim, the oxen quest, the final text card, a take in flight, a wrong take and Show me are not in it. Findings on those are marked "not seen"; section 5 lists the shots I need.

**Counts.** 14 P1, 13 P2, 9 P3.

File names below drop the browser prefix when both browsers show the fault; `{lang}` means all four languages.

---

## 1. Verdict per game

**Noah's ark.** The closest of the three to finished. The desktop scene in daylight is good: the island coast dissolves properly, the trees, timber piles, cauldron fire and household read well, and the stage-end frame of the roofed hull is the best picture in the set. It is not shippable yet. The shared faults below all hit it (no Home sign, phone sheets clipped, Russian buttons off the screen, no instruction on the phone card, finish card burying the ark). Its own faults: the dove quest (a6.2) frames a diagonal slab of brown roof with no dove and a dry flowering meadow, and the collection shows the ark afloat on water at "Mark out the length and breadth".

**The tabernacle.** The weakest hero object. The tent of meeting is a plain grey-beige box with a seam grid on top; it reads as a shipping container. The camp tents read as a row of stone bunkers, and on the finish screen they form a fortress wall around the court. The altar and laver are not recognisably bronze. The sand, people, acacias and gift piles are fine. Dark is the worst of the three here: the sand goes to a flat mauve grey. Shared faults apply.

**Solomon's temple.** The richest scene and the most confused. A large flat-roofed "king's house" stands on the site from the first quest, bigger than the unbuilt temple and inside the stage-1 camera subject, so the title and stage 1 look as if the temple is already there. The stage-6 lampstand quest shows a blank cutaway wall and the court, not the room the verse is about. Bronze reads as wicker and brick: the Sea looks like a basket, the pillars like chimneys, and the twelve oxen are a brown skirt of blocks. The Kidron is drawn as a wide bright river. The ashlar masonry, gold wall and court paving are good. Shared faults apply.

---

## 2. Findings

### P1: blocks release

**P1-1. The Home sign is missing on every screen.**
- Shots: all 624. Compare `handoff/games/shots-p2c-look/en-phone/finish.png`, where it is present. It reappears as a full-width wood button at the bottom of the collection dialog: `ark-collection-open-375x812-{lang}-light.png`.
- Wrong: no way back to Home, no game title in the top bar (LOOK-SPEC 5.3).
- Cause: `game-ark.html` lines 136–150 (`keepReachable`, same in `game-tabernacle.html`, `game-temple.html`). For a game page `homeNav` is null, so on every DOM mutation it runs `document.body.prepend(home)`, pulling `#game-home` out of `.g-top` straight after `top()` in `src/games/main.ts:332` appends it. With a dialog open it appends the sign into the dialog.
- Target: on game pages `keepReachable` never re-parents `#game-home`. The sign stays in `.g-top`, first tab stop. Inside a modal the dialog's own Close and Escape are enough; no sign in the dialog.
- Accept: in all 12 screens, 4 languages, 3 sizes, `document.querySelector('.g-top > #game-home')` exists, its box is inside the viewport and at least 44 px high; no `#game-home` inside any `dialog`. Add this to `scripts/check-game-layout.mjs`.

**P1-2. Phone sheets are 32 px wider than the screen; text is cut at the left edge.**
- Shots: `*-quests-375x812-*`, `*-learn-375x812-*`, `*-card-375x812-*`, `*-settings-375x812-*`, all games, both browsers. Clearest: `webkit-ark-learn-375x812-zh-Hans-light.png` (the first glyph of 了解 is cut), `webkit-ark-settings-375x812-en-light.png` (switches and selects cut at the right).
- Wrong: body text starts at x = 0, titles sit in the corner radius, right-hand controls are clipped.
- Likely cause: `.g-sheet{width:100%; padding:20px 16px}` in `src/games/game.css` with no `box-sizing:border-box` (the rule `.g-ui *{box-sizing:border-box}` on line 17 does not reach the sheet wrapper).
- Target: `.g-sheet-wrap, .g-sheet-wrap *, .g-scrim{box-sizing:border-box}`. Sheet content inset 16 px left and right, 20 px top; title baseline 20 px below the top edge; close icon 44 px at right 10, top 10.
- Accept: at 375 and 390 wide, every text node and control in an open sheet has `left >= 16` and `right <= viewport - 16`. Add to `hitcheck.mjs`.

**P1-3. Russian action bar overflows at 375 px.**
- Shots: `*-playing-375x812-ru-*`, `*-later-375x812-ru-light.png`, all games. In Chromium the «Отменить» label also runs over its icon (`chromium-ark-playing-375x812-ru-light.png`).
- Wrong: «Сведения» runs off the right edge; «Отменить» touches or overlaps. LOOK-SPEC 7 asked for exactly this check.
- Target, phone portrait, `:lang(ru)` only: Undo becomes icon-only (56 x 56, label kept for screen readers); `grid-template-columns: 56px 1fr 1fr`; label size 15 px; padding 0 8 px.
- Location: `src/games/game.css`, the phone `.g-actions` and `.g-btn` rules.
- Accept: for ru at 375 and 390, every `.g-actions .g-btn` has `scrollWidth <= clientWidth` and its box is inside the viewport with 12 px side margins.

**P1-4. 32 Russian notes end with a stray " |".**
- Shots: `ark-collection-open-375x812-ru-light.png` (after «выбран нами.»), `tabernacle-learn-375x812-ru-light.png`, `temple-learn-1440x900-ru-light.png`, `temple-later-1440x900-ru-light.png`.
- Cause: table residue in the data. `grep -c '|"' src/games/data/*.json` gives ark 11, tabernacle 11, temple 10.
- Target: strip the trailing ` |` from those 32 `ru` strings, and fix the generator or source table so it cannot return.
- Accept: the grep returns 0 for all three files; add an assertion to the games content test that no reader-visible string ends in `|` or contains ` | `.

**P1-5. On the phone the card shows a verse and nothing else: no quest title, no instruction.**
- Shots: `*-playing-375x812-*`, `*-later-375x812-*`, all games. Example: `webkit-tabernacle-playing-375x812-en-light.png` shows Exodus 25:2 over sand with no handles and no prompt; the player cannot know to tap who may give.
- Cause: `src/games/game.css:334`, `.g-card--taps:not(.rolled) :is(.g-stage,h2,.g-prompt,.g-note,.g-more){display:none}` (P2D's fix for long verses).
- Target: show the stage label, quest title and prompt whenever the whole card still fits in 42 % of the viewport height (true for every verse in this set: the cards are 200–290 px of 812). Hide them only when the verse would otherwise scroll, and in that case show the prompt as the toast of LOOK-SPEC 5.2 (left 12, bottom 92) for 6 s at quest start and again after a miss.
- Location: `src/games/main.ts` (card paint: measure, then set a `fits` class), `game.css:334–336`.
- Accept: at 375 x 812 and 375 x 667, 4 languages, every quest: either `.g-prompt` is visible in the card, or a `.g-toast` with the prompt text is visible on quest entry. `check-game-verse-taps.mjs` still passes.

**P1-6. Collection cards on Home: cream text on a cream card (scan finding 1: confirmed).**
- Shots: none in this set. Confirmed from code: `src/games/ui/collection.css:4,7,13` use `var(--g-cream, var(--paper,#fff4dd))` and `var(--g-ink, var(--ink))`. `--g-*` exists only under `.game-page` (`game.css:3`), `--paper` is not defined in `src/tokens.css`, and `--ink` there is `#f9f3e6`.
- Target: move the `--g-*` token blocks (light and dark) to a shared rule `.game-page, .g-collection, .g-collection-dialog`, keyed on the same `html[data-surf]` switch, so the shelf carries its own palette anywhere.
- Accept: on `home.html` in light, paper and dark, every text node in `.g-collection` and its dialog measures at least 4.5 : 1 against its own background (Playwright computed-colour check).

**P1-7. The finish card buries the finished building.**
- Shots: `*-finish-375x812-*` (the card takes y 265–812, 67 % of the screen; the ark is a thumbnail), `*-finish-1440x900-*` (card y 330–880 of 900; on `tabernacle-finish-1440x900-en-light.png` the court's gate corner goes under the card).
- Wrong: LOOK-SPEC 5.10: the card docks low and never sits on the subject. The collection was added inside the card and tripled its height. It also makes a scroll area inside a scroll area.
- Target:
  - Finish card holds: eyebrow, title, stat pills, Walk, Replay, Look around, Start again, and one cream row button "Collection · 17 / 17" with a chevron. Nothing else. Phone height at most 46 % of the viewport; desktop at most 300 px.
  - The row opens the shelf as a sheet (LOOK-SPEC 5.11), grid `repeat(auto-fill, minmax(144px, 1fr))`, page scroll only, no `max-height` on the grid.
  - Camera: frame the island in the safe rectangle above the card with the 96 % height allowance of LOOK-SPEC 4.2.
- Location: `src/games/main.ts` (finish paint, about line 570–580), `src/games/ui/collection.css:21–22, 29`.
- Accept: `.g-finish` height <= 46 % (phone) and <= 300 px (desktop); the projected subject box lies inside the safe rectangle with no overlap of `.g-finish`; no element inside `.g-finish` has `overflow:auto`.

**P1-8. Collection dioramas are wrong or empty of meaning.**
- Shots: `*-shelf-1440x900-en-light.png` for all three; `ark-stageend-375x812-*`; `temple-collection-open-1440x900-*`.
- Wrong:
  - Ark 02–05 ("Mark out the length and breadth" through "Divide it into rooms") show a plank floating on a water tile. The ark is built on dry ground; water belongs only from a6.1.
  - Ark 01 is a dark green slab with a fence.
  - Tabernacle 01 and 02 are the same picture.
  - Temple 01 "Cedar and cypress from Lebanon" is a featureless brown block; 02 is two blocks.
  - At 64 x 48 texels nothing has room to be a thing.
- Target:
  - Render each diorama at 96 x 72 texels. Show it at integer scale 2 (192 x 144) on the cards and scale 3 (288 x 216) in the dialog. Never a fractional scale. On the phone the shelf becomes a one-column list of rows: picture 192 px on the left, index, title and reference on the right.
  - Base tile follows the quest: grass for a1–a5, water only for a6.1–a6.2, grass with the altar for a6.3, sand for the tabernacle, paving for the temple.
  - Each of the 52 shows the thing its title names, built from the quest's own parts: ark 01 a log pile with two sawhorses; 02 the floor outline with the cubit rod; temple 01 a stack of cedar logs with pale log ends; temple 02 three dressed ashlar blocks on a sledge; tabernacle 01 two craftsmen at a bench; 02 the eight gift piles.
  - One living detail where the owner's reference asks for it (smoke, flame, water shimmer). None on the ark of the covenant, the mercy seat or the Most Holy Place.
- Location: `src/games/engine/diorama-model.ts`, `src/games/engine/diorama.ts`, `src/games/ui/collection.css:10–12`.
- Accept: a contact sheet of all 52 at card size, reviewed by me; no two tiles in one game identical (pixel hash test); base material per quest asserted in `tests/games/collection.test.ts`.

**P1-9. Temple: the king's house stands on the site from quest 1.**
- Shots: `temple-title-1440x900-*`, `temple-playing-1440x900-en-light.png`, `temple-playing-375x812-*`.
- Wrong: a 44 x 22 cubit hall with a cedar roof fills the stage-1 frame beside the quarry. It is larger than the temple's footprint and reads as the temple, already built. 1 Kings 7:1 and 9:10 put the king's house after the temple, and no text gives its place.
- Location: `src/games/games/temple/site.ts:60–62`.
- Target: remove the king's house from every stage. Keep the fields. Fill the gap with the timber stacks and the ox team already authored for stage 1.
- Accept: no box of that group in `templeSite()` output for any stage (unit test); new title and s1.1/s1.2 shots show quarry face, dressed blocks, sledges and masons as the largest things in frame.

**P1-10. Temple camera: two of three captured quests do not show their subject.**
- Shots: `temple-later-1440x900-*`, `temple-later-375x812-*` (s6.1, ten lampstands): a flat ochre cutaway wall, the gold outer wall and the court lavers; no room, no lampstand positions. `temple-playing-1440x900-en-light.png` (s1.2): nothing marks which stone to tap.
- Target:
  - s6.1, s6.2, s3.x: cutaway on by default, cutting the south wall and the roof so the floor of the Holy Place is visible from the camera; subject `[-30,-10,30,10]`, height 30, as LOOK-SPEC 4.2. The ten empty lampstand places show as scene handles.
  - s1.2: subject = the dressed blocks and sledges only (`[-60, 34, -20, 68]`, height 6), zoom by the fit rule; the tappable stones carry handles.
  - The action bar and camera cluster must not cover a handle (existing `layoutHandles`).
- Location: `src/games/games/temple/world.ts:17–25` (subjects), `temple/presentation.ts`, cutaway defaults in `main.ts`.
- Accept: for every temple quest at 375 x 812 and 1440 x 900, the projected subject box is inside the safe rectangle and at least one handle or tap target is visible and unobstructed; my eye on new shots of s1.2, s3.3, s6.1, s6.2.

**P1-11. Bronze reads as wicker and brick; the twelve oxen are not readable. Oxen visual acceptance: refused.**
- Shots: `temple-later-1440x900-en-light.png` (pillars like brick chimneys, lavers like baskets), `handoff/games/shots-p2c-look/closeups/oxen-after.png` (a brown skirt of blocks under the bowl). The b4 set has no shot of the oxen: the Sea sits under the Build and Learn buttons.
- Target:
  - Bronze ramp, one material everywhere: shadow `#6e3f1c`, low `#8f5526`, base `#b0732f`, lit `#d99a48`, glint `#f0c878` (glint only as the 1-texel warm rim).
  - Pillar shafts: flat base colour with one lit column on the sun side; no per-texel chequer. Network and pomegranates only on the capitals.
  - Sea and lavers: smooth rim in lit, body in base, one low band; no woven pattern.
  - Oxen at the s5.x framing (zoom 8 on the phone): each ox at least 11 texels long and 9 high; a 1-texel shadow gap between neighbours; head and both horn tips at least 2 texels clear of the bowl's silhouette; four legs visible below the belly; horn tips in the lit step.
- Location: `src/games/engine/palette.ts`, `src/games/games/temple/parts.ts` (pillar, Sea, laver, ox), `temple/world.ts` (ox radius and spacing).
- Accept: new shots of s5.2 quest, reveal and moment at 375 x 812, 768 x 1024, 1440 x 900; I can count three oxen on each visible side. `tests/games/temple-oxen.test.ts` still passes.

**P1-12. Ark a6.2 (the dove): nothing to look at, and the earth is already a dry meadow.**
- Shots: `ark-later-375x812-*`, `ark-later-1440x900-*`.
- Wrong: the frame is a diagonal band of roof. The dove is one or two texels. The ground is green with flowers and a dry path, at Gen 8:11, before the earth is dry (8:13–14).
- Target:
  - Subject as LOOK-SPEC 4.2: `[-60,-25,60,25]`, height 44, zoom 2 on both layouts, so the roof line and the sky above it are in frame.
  - The dove is drawn at 3 x the bird model (not a figure, so the measured-scale rule does not bind it) with the `leaf` texel in its beak, flying the 12-cubit arc onto the roof; on desktop a scene handle marks it.
  - Ground at a6.2: water still stands on the low ground. Use the water plane at 1.5 cubits, trodden-earth tone in place of grass tones within the island, no flowers, no loose props.
- Location: `src/games/games/ark/world.ts:127–140, 213`, ark subjects table.
- Accept: new a6.2 shots; the dove's box is at least 6 texels wide; water texels visible in frame; a6.3 shows dry ground.

**P1-13. Sound is fourteen oscillator beeps.**
- Location: `src/games/engine/audio.ts` ("stubs until the CC0 m4a files arrive").
- Judgment: not acceptable in a finished game. See section 3.1 for the cue list.
- Accept: 14 `.m4a` files, CC0, at most 120 KiB together, each logged in `SOURCES.json` and `MANIFEST-assets.md`; the oscillator table stays only as the fallback when decoding fails.

**P1-14. Tabernacle: the tent reads as a container, the camp as bunkers.**
- Shots: `tabernacle-finish-1440x900-en-light.png`, `tabernacle-later-1440x900-zh-Hans-light.png`, `tabernacle-stageend-375x812-*`.
- Target (colour only, inside the measured envelope):
  - Outer covering in a warm hide brown (`#8a6a4a`, ramped), not grey-beige. A 1-cubit band of ram-skin red (`scarlet` darkened one step) showing along both eaves. The goat-hair curtain's doubled sixth width as a dark band across the top of the east front (Exod 26:9). Curtain joins as one darker line every 4 cubits across the roof.
  - Cords and pegs: 1-texel lines from the eaves to pegs 5 cubits out, every 10 cubits.
  - Camp tents: three stepped tiers so the outline is a ridge, colour `tent` with `tentB` bands, door in `gap`; no white dashes. Break the row: jitter each tent by ± 3 cubits and ± 15° in two yaw steps, leave gaps for the campfires, and keep the half-dissolve at the coast.
  - Bronze altar and laver in the bronze ramp of P1-11, altar with its horns and grate line, laver with its base.
- Location: `src/games/games/tabernacle/world.ts`, `tabernacle/parts.ts`, `src/games/engine/props.ts` (tent).
- Accept: new finish and t3.3, t5.3 shots; a person shown the finish shot without the title says "tent", not "box".

### P2: a careful user notices

**P2-1. White label on the green button is under 4.5 : 1 (scan finding 2: confirmed).** `game.css:31` with `--g-green-hi:#3d946a`: white on the top of the gradient is 3.7 : 1. Target: `.g-btn--go{--hi:#2f7d55; --bg:#286c49; --lip:#1c5237; --bd:#1c5237}` (5.0 : 1 at the top, 6.3 at the bottom). Dark theme the same. Accept: computed contrast >= 4.5 at both gradient stops.

**P2-2. Title screen.** Shots: `*-title-*`.
- The second button reads "Watch. Skip if you like." with a replay icon. That is a watch-quest prompt reused as a label (`main.ts:57, 589`). Target: "Watch it built" / 观看建造 / 觀看建造 / «Смотреть постройку», icon `look` (eye). Through the wording test.
- The card is bare. Add one line under the title in `--ui` 13 px `--g-ink-2`: book and chapters, and the quest count, for example "Genesis 6–9 · 17 quests". The reference string comes from the content owner's data, not invented here.
- Framing: phone and tablet titles are a random mid-zoom crop of empty ground (`tabernacle-title-375x812-*` is sand and eight specks). Target: frame the stage-1 subject box of LOOK-SPEC 4.2 in the safe rectangle above the card, horizon visible (24 % on the phone).
- Accept: new title shots, 3 sizes, 4 languages.

**P2-3. Dark theme: the plain reads as sea, the path glows, the sand goes mauve.** Shots: `ark-playing-1440x900-en-dark.png`, `ark-playing-375x812-*-dark.png`, `tabernacle-playing-375x812-*-dark.png`, `tabernacle` 768 dark. See section 3.3 for values.

**P2-4. iPad portrait: card and quest panel leave a slot for the scene.** Shot: `tabernacle-playing-768x1024-*`. The 360 px card and the 320 px panel nearly touch; the subject sits between and under them. Target: at `(min-width:768px) and (max-width:1099px) and (orientation:portrait)` the quest panel is not shown; the progress chip opens the sheet, as on the phone. Location: `game.css` pad rules, `main.ts` quest panel paint. Accept: at 768 x 1024 and 820 x 1180 the subject box is inside the safe rectangle and no panel overlaps it.

**P2-5. Quest rows are 62 px in WebKit and 48 px in Chromium.** Shots: `webkit-ark-quests-375x812-ru-light.png` against `chromium-…` (WebKit shows 11 rows, Chromium 14). Target: `.g-sheet .g-q{min-height:48px; padding:8px 10px; line-height:1.3}` with an explicit `height:auto` and `appearance:none` on the button. Accept: row heights within 1 px between browsers.

**P2-6. Learn sheet order and the licence row.** Shots: `*-learn-*`. Order now: summary, note, Walk / Read / Measures, "pixel-plays · pixelfx · MIT", then the parallel readings. The licence row sits in the middle of Bible content, and the readings (porch, pillars) appear unlabelled under the lampstand quest. Target order: summary, note, readings under an `h3` using the existing "Reading" string, then Walk / Read / Measures. Move the credits to the bottom of Settings as "Credits". Location: `main.ts` Learn paint, `temple/readings.ts`. Accept: new Learn shots, 4 languages.

**P2-7. Collection dialog.** Shots: `*-collection-open-*`. The Close control is a bordered text button at the top left; every other sheet has a 44 px close icon at the top right. The status line "Finished" floats alone under the picture. Target: reuse the sheet's close icon at right 10, top 10; put the index and status on one line above the title in the stage-label style ("01 / 17 · FINISHED"). Location: `ui/collection.ts`, `ui/collection.css:18–20`.

**P2-8. The Kidron is a wide bright river.** Shots: `temple-finish-1440x900-en-light.png`, `temple-later-375x812-*`. LOOK-SPEC 2.3 gave the temple no ground water; P2c added the brook. I keep it, as a brook: width 4 cubits, mid and light water tones only, sparkle 1 %, 2 cubits of `stream bank` each side, no deep band. Location: `temple/site.ts:8` and the water material call. Accept: in the finish shot the temple, not the water, is the brightest saturated thing.

**P2-9. Shadows on sand and paving are lilac.** Shots: any tabernacle or temple daylight shot. The (.54, .52, .72) tint is right on grass and wrong on warm pale ground. Target: for the sand, paving and terrace-soil materials use (.62, .55, .62). Grass, earth and top faces keep the old tint. Location: `src/games/engine/pixel.ts` final pass, by material index.

**P2-10. "More verses" and "Reading" are two styles for one control.** Shots: `ark-later-1440x900-en-light.png` (plain 11 px text), `tabernacle-playing-375x812-en-light.png` (underlined link). Target: one style: `--ui` 12.5 px 600, `--g-wood`, chevron after, 44 px hit height, no underline. Location: `game.css` `.g-more summary`.

**P2-11. Finish screen details.** "Start again" on the phone sits left of centre under Replay (`*-finish-375x812-*`); target: full-width centred text button on its own row. Play time shows "1 min" in capture; verify a real run shows real minutes. Collection card references sit at different heights when a title wraps; target: `grid-template-rows:auto auto 1fr auto` so the reference is always on the bottom line.

**P2-12. Stage-end frame on the phone crops what was just built.** Shot: `tabernacle-stageend-375x812-*` (animals cut under the top bar, tent cropped at the right). Target: frame the stage subject in the safe rectangle above the card (LOOK-SPEC 4.1, last row).

**P2-13. Not seen, must be shot before I can pass them.** The parade (kinds, seven pairs of clean and one pair of unclean, no clones), a5.2 in silence, the flood, the tabernacle and temple interiors with the cutaway, the cherubim, the ark of the covenant in scene and as a diorama (no light over it), the final text cards, dark for every screen, landscape phone. These are P2 until seen; any failure of a content rule there is P1.

### P3: polish

- **P3-1. Gold stripe on the current quest row (scan finding 3).** It is my own spec (5.5). I withdraw it. Target: no stripe; the current row keeps the `--g-cream-hi` fill and the prompt, and its checkbox gets a 2 px `--gold` border with a 6 px gold dot. `game.css:98, 311`.
- **P3-2. Verse wrapping differs.** WebKit balances lines (short ragged lines), Chromium does not ("…to build it: The / ark is to be…"). Target: `.g-verse{text-wrap:pretty}` and no `balance`.
- **P3-3. Chromium synthesises bold on Chinese titles** in the collection dialog (`chromium-temple-collection-open-375x812-zh-Hans-light.png`). Target: `:lang(zh) :is(h2,h3,b){font-weight:500; font-synthesis:none}`.
- **P3-4. Settings uses native selects**, drawn differently in each browser. Target: three-option segmented controls in the plate style for Motion and Theme; a plain list row that opens the language sheet for Language.
- **P3-5. Scene handles touch** in Chinese at t5.3 (高 and 宽). Target: 8 px minimum gap in `layoutHandles`.
- **P3-6. Chinese line ends.** Single-character last lines appear in Learn (样，阔十肘；). `text-wrap:pretty` on `.g-sheet p, .g-verse` fixes most; check after.
- **P3-7. The quiet buttons on the title card** are underlined text beside a 56 px button; baseline them on one row at 1440 and stack them centred on the phone (they are, keep it).
- **P3-8. Camera button on the phone covers scene objects** (the Sea at s6.1). After P1-10 the handle rule covers this; check in the new shots.
- **P3-9. Sockets on desktop.** The empty socket label is 10.5 px and the dash is faint (`ark-playing-1440x900-en-light.png`). Target: dash in `--g-ink-3`, 15.5 px, as specified.

---

## 3. Open items from the reports

### 3.1 Audio

Procedural stubs are not acceptable. Replace all fourteen with CC0 recordings (Kenney Impact, Interface and RPG packs; Freesound CC0 for the animals). Mono, 44.1 kHz, AAC `.m4a`, trimmed to the lengths below, peak −6 dBFS, total at most 120 KiB. No reverb tails, no music, no voice.

| Cue | Character | Length |
|---|---|---|
| `take` | A dry parchment pick: a soft paper flick with a tiny wooden tick. Not a UI blip | 0.12 s |
| `knock` | One mallet on timber, mid-low, short. Must stay clean at rate 1.0–1.5 | 0.15 s |
| `page` | A scroll rolling: paper and wood rub. At 0.85 rate it is Undo | 0.25 s |
| `chime` | Two struck notes a fifth apart on a small bronze bell or bowl, quiet. Not a synth bell, not a fanfare | 0.6 s |
| `saw` | Three strokes of a hand saw in green wood | 0.5 s |
| `cloth` | Heavy cloth shaken out and settling | 0.5 s |
| `stone` | A dressed block set down on stone: a low thud with grit, no ring (1 Kgs 6:7: no iron heard) | 0.3 s |
| `water` | A pour into a vessel, rising in pitch as it fills | 0.7 s |
| `sheep` | One bleat | 0.5 s |
| `ox` | One low | 0.8 s |
| `camel` | One short groan | 0.6 s |
| `elephant` | One soft, distant trumpet; not a cartoon blast | 0.8 s |
| `dove` | Two coos | 0.7 s |
| `raven` | Two croaks | 0.5 s |

The parade rule stands (never two calls within 400 ms); Gen 7:16 stays silent. Sound defaults to on; the capture set had it off.

### 3.2 The oxen

Not accepted. See P1-11 for the targets and the shots required. The geometry tests passing is not the same as twelve oxen that read.

### 3.3 Dark theme

The UI in dark is good: navy plates, ivory ink, gold labels, dark walnut rods, all legible. The scene is not yet "the same site in the evening".

- **Plain.** Dark plain bands become the light bands of each game multiplied by (.34, .42, .62): ark `#495f66` → `#3d554f`; tabernacle `#525f73` → `#4d5763`; temple `#505e74` → `#4a5461`. The plain keeps its tuft specks at the same multiply. Today it is a flat navy and the island looks like it floats on water.
- **Path on the plain.** It is drawn at day brightness (`ark-playing-1440x900-en-dark.png`). Multiply it with the plain.
- **Sand and paving at night.** Use (.38, .48, .82) for the sand, paving and terrace-soil materials, so they turn moonlit blue-grey, not mauve. Everything else keeps (.46, .52, .78).
- **Hills.** The far and near hill bands are barely visible against the sky; keep the spec colours but make sure both bands are drawn (the phone shots show one).
- **Lamp pools.** Seen at the ark's cauldron and campfire and at the tabernacle camp; correct size and no pool near a holy object in these shots. The holiest clip is not testable from this set.
- **Accept:** dark shots of title, playing, later, stage end and finish for all three games at both sizes.

### 3.4 Finish screen and collection as rewards

The finish card's content is right: pips, title, stats, the gold Walk button. As a reward it fails today because the card covers the thing the player built (P1-7), and the collection, which should feel like a shelf of things made, is a row of placeholder tiles (P1-8). Fix both and the ending works: the building fills the frame, the bow stands over the ark, and the shelf opens as its own sheet with 17 or 18 small scenes worth opening. The ark's bow is drawn well: flat bands, no glow.

---

## 4. Work list for the implementer

Small commits, in this order. Run `npm run test:games`, `check-game-layout.mjs`, `check-game-verse-taps.mjs` and `check-game-collection.mjs` after each. One test per fix.

1. `keepReachable` leaves `#game-home` alone on game pages; layout check asserts the sign (P1-1).
2. Sheet box-sizing and insets; hitcheck asserts 16 px insets (P1-2).
3. Russian phone action bar (P1-3).
4. Strip " |" from 32 ru notes; content test (P1-4).
5. Token scope for the collection on Home; contrast check on `home.html` (P1-6).
6. Green button contrast (P2-1). Current-row marker without the stripe (P3-1).
7. Phone card: title and prompt when they fit, toast when they do not (P1-5).
8. WebKit quest row height; verse `text-wrap`; CJK weight (P2-5, P3-2, P3-3, P3-6).
9. Finish card slimmed; collection moved to its own sheet; finish framing (P1-7, P2-11).
10. Collection dialog header and close icon (P2-7).
11. Dioramas: 96 x 72, base tile per quest, the 52 models reworked (P1-8). One commit per game.
12. Temple: remove the king's house (P1-9).
13. Temple: subjects and cutaway defaults (P1-10).
14. Bronze ramp; pillars, Sea, lavers; oxen (P1-11).
15. Kidron as a brook; warm-ground shadow tint (P2-8, P2-9).
16. Ark a6.2: subject, dove, standing water (P1-12).
17. Tabernacle: coverings, cords, camp tents, bronze altar and laver (P1-14).
18. Dark scene: plain, path, sand at night (P2-3).
19. Title screen: label, reference line, framing (P2-2).
20. iPad portrait panel; Learn order and credits; "More verses" style; stage-end framing (P2-4, P2-6, P2-10, P2-12).
21. Sound: the fourteen recordings, manifest rows (P1-13).
22. Settings controls, handle gap, socket dash (P3-4, P3-5, P3-9).

---

## 5. Re-shoot for my re-review

Same script, both browsers, 4 languages unless noted. Sound on in settings.

- **Everything in b4 again** at 375 x 812 and 1440 x 900, plus 768 x 1024 for every screen (en, zh-Hans), and **dark for every screen** (en, zh-Hans).
- **Phone landscape** 812 x 375: title, playing, finish (en, ru).
- **Small phone** 375 x 667: playing, quests, learn (en, ru).
- **Home**: `home.html` with the three shelves, light, paper and dark, with a full save and an empty save.
- **Ark**: a1.1, a2.2 (cutaway), a4.2 and a4.3 (parade, mid and end), a5.2, a6.1 (flood at peak), a6.2, a6.3, a6.4, the scale reveal's first and last frame.
- **Tabernacle**: t1.2 Overflow moment, t2.2, t3.3, t4.1, t4.3 (each take state), t4.5, t5.3, t5.5, the final text card.
- **Temple**: title, s1.1, s1.2, s2.2, s3.3 (cherubim), s4.3, s5.2 quest, reveal and moment (the oxen, also at 768), s6.1, s6.2, s6.3, the final text card.
- **States**: a take lifted and in flight; a wrong take built with the status line; Show me after two misses; Assist on with steppers; 130 % text size on the phone card; reduced motion on a watch quest.
- **Collection**: the shelf sheet fully scrolled; one contact sheet of all 52 dioramas at card size; the dialogs for the ark of the covenant (tabernacle t4.1, temple s6.2), light and dark.
