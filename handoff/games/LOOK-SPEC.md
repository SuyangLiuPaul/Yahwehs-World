# Games: look spec (art and UI direction)

Fable, design lead, 2026-11-25. Checked against the P0 slice in `shots-p0/`, the owner's three mock-ups, `games-design-CRITIQUE.md` M8 and `games-design-RULINGS.md`.

**What this decides.** How the three finished games look: the scene, the figures, the camera, the UI in four layouts and two themes, and how it feels to press things. Where this file gives a number, use the number.

**See it first.** Open these in a browser; they are static files, no script.

| File | Shows |
|---|---|
| `look/mock-phone.html` | Portrait light, portrait dark (简体), a take in flight with the camera cluster open, landscape |
| `look/mock-desktop.html` | Desktop 1440 × 900, light then dark (scroll down) |
| `look/mock-finish.html` | Finish screen (desktop, phone) and the stage-end card (phone dark, desktop) |
| `look/shots/*.png` | WebKit screenshots of the three pages |
| `look/look.css` | Every UI value quoted in §5–§8. Lift it into `src/games/game.css` |
| `look/icons.css` | The icon set: original 24 px stroke icons as CSS masks |
| `look/scene-gen.mjs` | The reference renderer that drew the scenes. It holds the scene numbers in §2–§4 as running code |

The scenes in the mock-ups are **not concept art**. `scene-gen.mjs` ray-casts the same kind of box lists the engine uses, at the device's real internal size (293 × 633 texels for the phone, 480 × 300 for the desktop), with the M8 ramps, sun, tints and edge rules. What you see is what the engine can draw. It only draws the ark; §3 and §4 give the tabernacle and temple as tables.

**What the mock-ups get from the owner's concept art, and what they leave out.**

| Kept | Left out, and why |
|---|---|
| Warm, lit voxel diorama full of props and life | The 320 / 180 / 240 resource counters: these games have no economy. The progress pips take that place |
| Cream-and-wood panels, big icon + label buttons | Achievements and World Map side buttons: there are two achievements (S13) and they live on the finish screen and Home |
| Scroll verse card, quest list with checkboxes and counters | Dove, eagle and winged-emblem banners, lion capitals, motto signs: no emblem or invented text without a source |
| Title as a wooden sign, top left | Hired workers at the ark, a lake and palms at Sinai, a lake at Jerusalem: the text has none of them |
| | People drawn huge against the building: we keep measured scale (§3.1). 耶和华 is 雅伟 everywhere |

---

## 1. Why P0 looks like a developer tool

Five causes, in order of how much each one costs the picture. Each has a fix in §10.

1. **The edge pass fires on every face.** `pixel.ts` compares a texel's depth with its upper-left neighbour. On any sloped face the neighbour is always farther, so at zoom 1 the whole roof gets the 30 % warm rim and whole walls get the lower-right darkening. That is the washed tan roof and the muddy wall in `ark-finish-*.png`. Edges must fire on depth *jumps* only (§2.4).
2. **The scene is empty.** One ground colour, four leaf specks, a rectangle of ground cut off dead straight 6 cubits past the bounds.
3. **The camera frames the viewport, not the space the UI leaves.** On the phone the subject sits under the card.
4. **Texels are too coarse on a 1× desktop.** `pixelSize` starts at k = 5 device pixels, so a 1440 × 900 monitor gets 288 × 180 texels.
5. **The UI is unstyled HTML.** Sharp 3 px boxes, text glyphs for icons, the edition code and two number inputs on show, a token that eats its own spaces.

---

## 2. Scene look

### 2.1 Palette

Every colour is a palette key. `rampOf` (already in `look.ts`) turns each key into five steps; nothing else shades a colour.

**Ramp use.** Top faces: step 3. The side facing the sun: step 2. The other side: step 1. Ambient occlusion and a lit side in cast shadow drop one step. Step 4 is for the warm rim only. Step 0 is for door mouths and gaps.

**Changed and new keys** (the rest of `palette.ts` stays). The cap is 64 keys.

| Key | Hex | Was | Use |
|---|---|---|---|
| `gopher` / `gopherDark` | `#c08a52` / `#a8743f` | `#a67447` / `#9c6c41` | Unpitched plank courses. The old pair differed by 6 % and read as one colour |
| `pitch` / `pitchSeam` | `#6a4a36` / `#573b2b` | `#3a2a20` / `#3b2c22` | Pitched courses. The old pitch rendered the finished hull near black |
| `post` | `#3d2a1f` | new | Frame posts every 25 cubits, flush with the wall |
| `gap` | `#2a1c16` | new | Door mouth, the cubit opening under the roof |
| `deck` / `deckB` | `#d9ad6c` / `#cc9f60` | `#c89a5e` | Floor and decks in alternating 10-cubit bays |
| `roof` / `roofB` | `#7a5740` / `#6a4a36` | `#c4a070` | Roof in alternating 10-cubit bays |
| `log` / `logEnd` | `#b98550` / `#e0b878` | new | Timber piles, fence rails, stump tops |
| `leaf` `leafD` `leafL` | `#4f8a3c` `#3d7434` `#6aa548` | `#4f7a3a` | Conifer tiers, bottom to top: D, leaf, L |
| `leafB` `leafBL` | `#6f9f3e` `#8bb84c` | new | Broadleaf crown and its cap |
| `bush` / `bushL` | `#5c9440` / `#7cae4a` | new | Bushes |
| `olive` / `oliveL` | `#7d9466` / `#9fb07e` | new | Olive trees (temple) |
| `acacia` / `acaciaL` | `#6f8a48` / `#8fa55a` | new | Acacia crowns (tabernacle) |
| `stoneL` | `#b5b0a6` | new | Rock caps |
| `tentB` | `#d3c3a2` | new | Tent bands |
| `robeOchre` | `#c2913f` | new | Fifth robe colour |
| `face` `goat` `ass` `ox` `horse` `camel` `eleph` `giraffe` `spot` `wolf` `swine` | `#5a4a3c` `#b9a88c` `#8d8378` `#8a5a3a` `#6b4630` `#cda56a` `#9c9892` `#e0bd5a` `#a8743f` `#77716a` `#cf9f8c` | all were `hide` | One body colour per kind, so a pair reads as a kind |
| `clay` | `#b5673f` | new | Jars |

**Ground tones.** These are final colours, drawn in the last pass, not ramped. Each material has three close tones A / B / C used 70 / 22 / 8 %. The spread is ±4 % in lightness, so a large plane never checkerboards.

| Material | A | B | C | Specks |
|---|---|---|---|---|
| Grass (ark) | `#93b44c` | `#8aac47` | `#9cbc54` | tuft `#6c963c` 1.4 %; flower `#f6efd9` 0.4 %, `#edc346` 0.25 % |
| Dry meadow (ark, patches) | `#a9b955` | `#a0b150` | `#b3c25e` | same |
| Trodden earth, paths | `#cfa970` | `#c6a068` | `#d8b47c` | pebble `#a88a5e` 3 % |
| Sand (tabernacle) | `#e3c48b` | `#dab87c` | `#ecd29e` | pebble `#b89a6c` 2 %; dry shrub dot `#9a9a5a` 0.6 % |
| Paving (temple court) | `#e0cfa6` | `#d6c59b` | `#e8d9b3` | joint lines `#c9b78d` every 4 cubits, 1 texel |
| Terrace soil (temple, outside) | `#c9b07a` | `#bfa670` | `#d3bb86` | tuft `#8a9a54` 1 % |
| Stream bank | `#8d7a52` | | | |
| Water | deep `#3a86ad` | mid `#56a3c4` | light `#84c4d9` | sparkle `#e6f4ee` 3.5 % |

### 2.2 Sun and shadow

- Sun elevation **28°**, from screen-left, fixed to the camera yaw. A shadow is **1.88 × the caster's height** and falls screen-right. The 30-cubit hull throws 56 cubits.
- Shadow tint **× (.54, .52, .72)** on ground and top faces. A sun-facing side in shadow uses step 1 instead.
- The shadow edge is a **one-texel Bayer fringe**: a shadowed texel with a lit 4-neighbour of the same class is lit when `bayer > .5`.
- March the height map in **0.5-cubit cells**, 0.5-cubit steps, up to 115 cubits. The current 4-cubit cells give shadows with 4-cubit stair-steps.
- Figures and props cast shadows through the same height map.

### 2.3 Ground, island edge, backdrop

**Ground pattern.** Pick the tone from `hash(floor(x / c), floor(z / c))`, where the cell size `c` follows the zoom: **2 cubits** at zoom ≤ 1.5, **1 cubit** at 2–4, **0.5 cubit** at 6–8. Specks use cells half that size. Two materials blend only through a Bayer threshold, never a gradient.

**What goes where.**
- A band of trodden earth hugs every structure: solid to 3 cubits out, Bayer-dithered to 9, with ±3.5 cubits of 7-cubit value noise on the edge.
- Paths are 5 cubits wide polylines with ±1.5 cubits of noise.
- Dry-meadow patches (ark) are where 34-cubit value noise > .6.

**The island.** The ground runs **past the world bounds** by a dressing margin: ark **48** cubits, tabernacle **28**, temple **32**. The coast is the margin rectangle plus `(valueNoise(x, z, 26) − .5) × 16` cubits, so no edge is ruler-straight. Outside the coast the ground dissolves over **12 cubits**: keep a texel when `distance / 12 ≤ bayer`. The world bounds, zones and camera clamp in the data do not change.

**The backdrop.** Drawn in the final pass, in screen space, opaque. It does not pan. From the top:

| Band | Light and paper | Dark |
|---|---|---|
| Sky, 5 flat bands, Bayer in the middle 40 % of each step | `#86c2ea` `#a2d2ee` `#bfe1ef` `#dcedde` `#f5e9c4` | `#081a30` `#0c2440` `#143252` `#27425f` `#4d5068`; stars `#f4f0df` on 0.35 % of texels in the top 80 % |
| Clouds: 4, each 5 rows tall, 22–40 texels wide | `#fdf8ea`, bottom row `#e6efe9` | none |
| Far hills: ridge 5–20 texels above the horizon | ark `#a8c7c4` · tabernacle `#d9b9a0` · temple `#cfc3a0` | `#2b4560` |
| Near hills: 2–11 texels | ark `#8fb98a` · tabernacle `#c99a78` · temple `#a9b184` | `#254055` |
| Tree line (ark, temple) or scree line (tabernacle): 1–3 texels | `#5f9a52` · scree `#b08a68` | `#1c3447` |
| Plain below the horizon, 4 flat bands over 42 % of the height | ark `#d6e2a4` → `#b3cb80` · tabernacle `#f2e2bb` → `#e3cf9f` · temple `#ebdfbb` → `#d9c99c` | `#33485a` → `#24384a` |

The plain is a lighter cousin of the ground, so the island reads as the lit, detailed middle of a wide land, not a slab on a table.

**Horizon height:** 13 % of the frame from the top on a wide screen, 24 % on a portrait phone (the card covers it while playing).

**Water.** Ark: one stream, 11 cubits wide, entering at the back and leaving at the east coast. Three bands by distance from the centre line (0–2, 2–4, 4–5.5 cubits), Bayer between them, then 1.5 cubits of bank. The tabernacle and the temple have **no** water on the ground; the laver and the Sea use the same three bands. The flood (a6.1) is the same water material rising as a plane.

### 2.4 Edges

Run on class 2 (architecture and props) only. Ground and water are never edged.

```
a = depth(upper-left) − d        b = depth(lower-right) − d
if a + b > 3 / zoom cubits:                     // a jump, not a slope: on any flat face a + b = 0
    if b ≥ a:  rgb ×= (lower-right is ground or water) ? (.68,.66,.76) : (.74,.72,.82)
    else:      rgb = mix(rgb, (1, .9098, .7059), .30)
```

**Figures.** The ink outline goes on the texel *outside* the figure, colour = the figure texel × (.34, .32, .40). At zoom ≥ 3 on all four sides; at zoom 2 on the right and bottom only; below zoom 2 none. The current rule inks the figure's own border texels, which erases a 4-texel figure.

### 2.5 Structure detail

Detail is colour, never geometry: nothing may stick out of a measured envelope.

- **Ark.** Wall courses 5 cubits high alternate `gopher` / `gopherDark` (pitched: `pitch` / `pitchSeam`). A 1-cubit `post` every 25 cubits. Roof and decks in 10-cubit bays. The cubit opening is a `gap` band under the roof. The door is `door` in a `post` frame; open, it is a `gap` mouth with a `deck` threshold.
- **Tabernacle.** Linen hangings `linen` with a `tentB` band every 5 cubits at each post; posts `bronze` with `silver` caps. Coverings in their four colours. Gold boards alternate `gold` and a second step.
- **Temple.** Ashlar courses 3 cubits high alternating `ashlar` and a second tone 5 % darker; cedar `cedar`; gold `gold`.

### 2.6 Props per stage

Counts are for the whole island. Props never stand inside a zone, a part's footprint, or 4 cubits of either. Use `InstancedMesh` per prop kind. A prop is 2–8 boxes.

**Always present**

| Prop | Ark | Tabernacle | Temple |
|---|---|---|---|
| Trees | 64: conifers 55 %, broadleaf 45 %, 9–17 cubits tall; 60 % in the back 44 cubits | 8 acacias, 6–9 cubits, flat crowns, none within 20 cubits of the court | 14 olives (5–7 cubits) and 10 cypresses (10–14), outside the court wall |
| Bushes | 46 | 30 dry shrubs | 24 |
| Rocks | 22 | 40 | 26 |
| Stumps | 9, at the west end | 0 | 0 |
| Tents | 3, at the east end | 22, as a band on the north and west coast only, half dissolved, no standards or banners | 0 |
| Campfire | 1 at the tents | 2 in the tent band | 0 |

**By stage**

| Stage | Add | Remove |
|---|---|---|
| **Ark** a1 | 6 timber piles (3 or 4 logs wide), 3 crates, 2 sawhorses, a pitch cauldron with a fire, 4 corner stakes, the cubit rod along the south and east edges in 10-cubit `linen` / `scarlet` segments | |
| a2 | 12 deck planks stacked by the door side; 2 ladders lying down | 3 timber piles |
| a3 | door threshold plank | rod and stakes |
| a4 | 9 hay bales, 6 jars, 2 baskets, a rail-fence pen (32 × 24 cubits) at the west end, a water trough | the rest of the timber, sawhorses |
| a5 | | pen gate open; cauldron |
| a6 | a6.1: everything on the ground goes under the water plane. a6.3: the altar of stones, with a flame | |
| **Tabernacle** t1 | gift piles at the court site: gold, silver, bronze, blue / purple / scarlet cloth, hides, acacia logs. 8 piles that grow (the Overflow moment) | |
| t2 | 4 board stacks, 2 workbenches, socket rows laid out | half the gift piles |
| t3 | 4 folded covering stacks in their own colours, 2 poles racks | board stacks |
| t4 | carrying poles by the door | covering stacks, benches |
| t5 | 6 post stacks, hanging rolls, a wood pile by the altar; flame on the altar from t5.5 only | everything loose by t5.5 |
| **Temple** s1 | quarry face on the west coast, 12 dressed blocks, 8 cedar logs, 4 sledges, 2 cranes (A-frames) | |
| s2 | scaffold poles lying down, 16 blocks in two stacks, lime pit | quarry carts |
| s3 | cedar board stacks ×4, gold-leaf chests ×3 | blocks |
| s4 | casting pit with a fire, 2 moulds, bronze ingot stack | board stacks |
| s5 | water jars ×12 | casting pit |
| s6 | 10 lampstand crates until placed; then nothing loose | all loose props |

**Fences** are rail fences: posts 0.6 × 2.2 cubits every 4 cubits, two `log` rails.

---

## 3. Figures and animals

### 3.1 Scale is measured

A person is **4 cubits** tall. An ark that is 300 cubits long dwarfs him, and that is the point of the scale reveal. Figures are never enlarged. Life comes from close framing (§4) and from numbers.

**Texel height = cubits × zoom × 0.866.**

| Zoom | Person (4 c) | Sheep (1.7) | Ass (2.6) | Ox (3.2) | Horse (3.4) | Camel (4.2, head 7) | Elephant (6.5) | Giraffe (6, head 11.2) | Bird (0.8) |
|---|---|---|---|---|---|---|---|---|---|
| 0.75 | 3 | 1 | 2 | 2 | 2 | 3 / 5 | 4 | 4 / 7 | 1 |
| 1 | 4 | 2 | 2 | 3 | 3 | 4 / 6 | 6 | 5 / 10 | 1 |
| 1.25 | 4 | 2 | 3 | 3 | 4 | 5 / 8 | 7 | 6 / 12 | 1 |
| 1.5 | 5 | 2 | 3 | 4 | 4 | 5 / 9 | 8 | 8 / 15 | 1 |
| 2 | 7 | 3 | 5 | 6 | 6 | 7 / 12 | 11 | 10 / 19 | 1 |
| 3 | 10 | 4 | 7 | 8 | 9 | 11 / 18 | 17 | 16 / 29 | 2 |
| 4 | 14 | 6 | 9 | 11 | 12 | 15 / 24 | 23 | 21 / 39 | 3 |
| 6 | 21 | 9 | 14 | 17 | 18 | 22 / 36 | 34 | 31 / 58 | 4 |
| 8 | 28 | 12 | 18 | 22 | 24 | 29 / 48 | 45 | 42 / 78 | 6 |

Goat as sheep; wolf 1.7 cubits; swine 1.4.

**Three levels of detail**, chosen by zoom:

| Level | Zoom | Person | Animal |
|---|---|---|---|
| Far | < 2 | Two boxes: a robe block 1.1 × 2.7 × 1.1 cubits and a `skin` head 1 × 1.3 × 1. No outline. Never narrower than 2 texels | Body block and head block only |
| Mid | 2–3 | Nine boxes: legs, robe, sash (`beam`), arms, head, head-cloth with a back drape | Full model (body, 4 legs, head, and the kind's mark) |
| Near | ≥ 4 | Mid, plus beard (`hairWhite`) for the elder, a staff, a carried load | Full model |

**The mark of each kind** (so a silhouette is enough): sheep, a `wool` body on `face` legs. Goat, two horn pegs. Ass, two tall ears. Ox, `wool` horns and a tail. Horse, a raised neck and a dark mane. Camel, one hump and a tall neck. Elephant, trunk, two ear slabs, two `wool` tusks. Giraffe, a 4.6-cubit neck and `spot` patches. Wolf, a level tail. Dove `wool`, raven `charcoal`. Box lists for all of them are in `scene-gen.mjs` (`ANIMALS`, `person`); use them as the starting models.

**Robes.** Cycle `robeBlue, robeRed, robeGreen, robeOchre, robeGrey`. Priests: `linen` robe, `blue` sash. Never give a figure a face detail, a halo, or a different size.

### 3.2 Idle animation

All motion happens on the 8 Hz ambient tick, in whole texels, as a pose swap or a one-texel shift. Each instance has a phase from `hash(index)`, so no two move together. At most **24** instances change on one tick.

| Who | Idle | Period |
|---|---|---|
| Person standing | Head turns one texel, holds 8 ticks, returns | every 32–56 ticks |
| Person working | Two-pose loop: hammer arm up / down, or saw forward / back | 4 ticks per pose |
| Person carrying | Walks a fixed 12–20 cubit path and back, two leg poses | 2 ticks per step, one cubit per step |
| Grazing animal (sheep, goat, ox, ass, horse, camel) | Head drops one step, holds 16 ticks, lifts | every 40–72 ticks |
| Any quadruped | Tail or ear moves one texel for 1 tick | every 20–36 ticks |
| Elephant | Trunk tip swings one texel | every 24 ticks |
| Giraffe | Head sways one texel | every 48 ticks |
| Bird | Hops one texel; every 80–120 ticks flies a 12-cubit arc in 12 ticks | |
| Tree | Top tier shifts one texel downwind | every 16 ticks, one tree in three |
| Grass tuft | Swaps with the texel beside it | 2 % of tufts per tick |
| Water | Sparkle hash re-seeded | every 4 ticks |
| Flame | Two-pose flicker | every 2 ticks |

Under reduced motion, and when the page is hidden, nothing moves.

### 3.3 How many, per stage

Only the people and animals the text gives.

| Stage | People | Animals |
|---|---|---|
| **Ark** a1–a3 | 8: Noah's household (Gen 7:13). No hired workers. 2 carry, 2 work, 4 stand | 6 small birds (`hide`), not the dove or the raven |
| a4 | 8 | The queue: one pair each of sheep, goat, ass, ox, camel, horse, elephant, giraffe (16), walking toward the door. In the pen and on the meadow: 2 wolves, 2 swine, 3 sheep, 1 goat, 2 oxen. On the roof: 2 doves, 2 ravens, 2 small birds. **32 in all.** Elephant and giraffe carry the "example" chip (ruling Q5). a4.3 adds clean animals up to seven pairs of sheep and oxen |
| a5 | 8, walking in | the queue goes in; none left outside when the door is shut |
| a6 | 8 at the altar from a6.3 | a6.2 the dove; from a6.3, 18 animals in pairs spread over the meadow |
| **Tabernacle** t1 | 2 craftsmen (Bezalel, Oholiab) and 20 people bringing gifts | 4 sheep, 2 goats, 2 asses at the tent band |
| t2–t3 | 8 craftsmen | same |
| t4 | 1 (Moses), 4 carriers | none inside the court |
| t5 | 1, then 5 (Aaron and his sons) at t5.5; 12 people outside the gate | same 8 |
| **Temple** s1 | 32 workers: 12 at the quarry, 12 hauling, 8 at the logs | none (the text names bearers, not draught animals) |
| s2–s3 | 24 | none |
| s4–s5 | 12, with Huram at the casting pit | none; the twelve oxen under the Sea are bronze parts |
| s6 | 12 priests (4 bear the ark), 16 elders and people | 12 sheep and 6 oxen in the court at s6.2 (1 Kgs 8:5) |

---

## 4. Camera framing

### 4.1 Frame the safe rectangle, not the viewport

The **safe rectangle** is the viewport minus the UI that covers it. `rig.frame` must centre the subject in it and pick the zoom from it.

| Layout | Safe rectangle (CSS px) |
|---|---|
| Phone portrait | x 0 → 100 %; y from the card's bottom + 12 → the action bar's top − 12 |
| Phone landscape | x from 324 → 100 %; y 56 → the action bar's top − 8 |
| iPad, desktop | x from the card's right + 20 → 100 %; y 76 → the action bar's top − 12. The quest list overlaps the top right corner and is ignored |
| Finish, stage-end, reveal | x 0 → 100 %; y 64 → the card's top − 12 |

**Zoom.** Take the subject's box in the world (table below). Project its eight corners. Choose the **largest** ladder zoom at which the projected box fits inside **90 % of the safe width and 84 % of the safe height**. Then centre the box's centre on the safe rectangle's centre.

**Ladder:** `0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 6, 8`. The steps below 2 are new; without them a 300-cubit hull has to jump from "too small" to "does not fit".

`cam.zoom` in the data stays as the fallback when a quest has no subject box, read as "texels per cubit at 288 texels wide" and scaled by `safeWidth / 288`. `cam.target` and `cam.yaw` are used as they are. Yaw stays π/4: the camera looks from the south-east, so the east front (the ark's end, the tent's entrance, the temple's porch) and the south side face the player.

**Internal size.** Start `k` at **2** device pixels, not 4 or 5, and raise it until the internal area is ≤ 200 000 texels (phone) or 250 000 (others). Result: phone at 3× → k 4, 293 × 633. Desktop 1440 × 900 at 1× → k 3, 480 × 300 (today: 288 × 180). At 2× → k 5, 576 × 360. iPad 1024 × 1366 at 2× → k 5, 410 × 547.

### 4.2 Subject boxes

`[x0, z0, x1, z1]` on the ground, with the height the box rises to. "Apron" is the worked ground in front of a structure.

| Quest | Subject | Height | Zoom the rule gives: phone / desktop |
|---|---|---|---|
| **Ark** a1.1 | timber and the household: `[-90, 28, 30, 50]` | 6 | 2 / 3 |
| a1.2 | floor and rod: `[-152, -27, 153, 29]` | 3 | 1 / 1 |
| a1.3, a2.1, a2.3, a3.2, a4.1 | hull: `[-150, -25, 150, 25]` | 30 | 1 / 1 |
| a2.2 | cutaway on; one deck's 100 cubits: `[-50, -25, 50, 25]` | 30 | 2 / 2 |
| a3.1, a5.2 | door and 40 cubits each side: `[-10, 20, 70, 34]` | 30 | 3 / 3 |
| a4.2, a4.3 | door, queue and apron: `[20, 22, 135, 62]` | 12 | 2 / 2 |
| a5.1 | door and household: `[10, 22, 60, 46]` | 12 | 4 / 4 |
| a6.1, a6.4 | island: `[-200, -80, 200, 100]` | 30 | 0.5 / 0.5 |
| a6.2 | roof and sky: `[-60, -25, 60, 25]` | 44 | 2 / 2 |
| a6.3 | altar and household: `[40, 24, 76, 50]` | 8 | 6 / 6 |
| **Scale reveal** | start: household, `[50, 34, 70, 48]`. End: island, as a6.1 | | 4 → 0.5 / 4 → 0.5 |
| **Tabernacle** t1.1, t1.2 | gift ground: `[-20, -14, 20, 14]` | 5 | 4 / 6 |
| t2.1 | one board: `[-17, -2, -13, 2]` | 10 | 8 / 8 |
| t2.2, t3.x | tent: `[-30, -5, 0, 5]` | 10 | 8 / 8 |
| t4.1 | the ark: `[-27, -2, -23, 2]` | 3 | 8 / 8 |
| t4.2–t4.5 | tent, cutaway on: `[-30, -5, 0, 5]` | 10 | 8 / 8 |
| t5.1, t5.2 | altar to tent door: `[-2, -8, 28, 8]` | 5 | 8 / 8 |
| t5.3–t5.5 | court: `[-50, -25, 50, 25]` | 10 | 2 / 2 |
| **Temple** s1.x | quarry and logs: `[-56, -30, 10, 46]` | 8 | 2 / 3 |
| s2.1, s2.3, s4.1, s6.3 | house, porch and side chambers: `[-36, -16, 42, 16]` | 30 | 3 / 3 |
| s2.2, s4.4 | porch and pillars: `[26, -12, 44, 12]` | 30 | 6 / 4 |
| s3.x, s6.1, s6.2 | house, cutaway on: `[-30, -10, 30, 10]` | 30 | 4 / 3 |
| s4.2, s4.3 | one pillar: `[32, 1, 40, 9]` | 23 | 8 / 6 |
| s5.x | the Sea: `[42, 18, 58, 34]` | 8 | 8 / 8 |

The zoom column is computed by the rule above for two safe rectangles: phone portrait 293 × 314 texels, and a 1× desktop 337 × 241 texels (480 × 300 internal, less the card and bars). A 2× desktop has 20 % more texels and often gains a step.

**Where the mock-ups differ from the table.** The phone frames match it (a1.2 and the finish at zoom 1). The desktop a4.2 frame is drawn at zoom 3, one step closer than the rule's 2, on the tighter subject `[24, 22, 110, 56]`: use that box if the wider one leaves the animals too small. The desktop finish is drawn at zoom 1.25 with the hull filling 98 % of the safe height; for the finish and the reveal's end, allow **96 %** of the height instead of 84 %.

### 4.3 Moves

- Quest to quest: 400 ms, ease-in-out, zoom stepping through the ladder (no fractional zoom on the way), target snapped to texels each frame. Under reduced motion: cut.
- A camera button: instant. Rotate turns 90°. Zoom moves one ladder step. Frame returns to §4.2.
- The player's own pan and zoom hold until the next quest, or until Frame.

---

## 5. UI

The scene is pixel art; the UI is not. It is smooth, rounded, cream and wood, and sits on the scene as separate floating pieces with no bars or backdrops behind them. All values are in `look/look.css`.

### 5.1 Tokens, type, breakpoints

**Tokens** (on `.game-page`). The first four come from `src/tokens.css`.

| Token | Light and paper | Dark |
|---|---|---|
| `--gold` `--gold-bright` `--gold-dim` `--navy` | `#e6ac32` `#f8d66d` `#b68422` `#0e2b4b` | same |
| `--g-cream` / `-hi` / `-lo` (panels) | `#f8f0dc` / `#fffaf0` / `#eadfc4` | `#14304f` / `#1a406b` / `#0e2640` |
| `--g-parch` / `-lo` (scroll ends) | `#f4e7c4` / `#e6d3a3` | `#17365a` / `#102a47` |
| `--g-wood` / `-hi` / `-lo` | `#7a5230` / `#96683e` / `#553720` | `#3b2a1c` / `#523a26` / `#20150c` |
| `--g-line` | `#c9b58c` | `#f0be4947` (the app's `--line-gold`) |
| `--g-ink` / `-2` / `-3` | `#2b2118` / `#5b4a38` / `#7d6a52` | `#f9f3e6` / `#c6d8ec` / `#8fa9c4` (the app's `--ink` set) |
| `--g-on-wood` / `--g-on-gold` | `#fdf3dc` / `#3a2607` | `#f9f3e6` / `#3a2607` |
| `--g-green` / `-hi` / `-lo` | `#2f7d55` / `#3d946a` / `#1c5237` | `#2f7d55` / `#3d946a` / `#143d29` |
| `--g-focus` / `--g-focus-halo` | `#0e2b4b` / `#fff` | `#f8d66d` / `#0a1e36` |
| `--g-shadow` | `0 6px 18px #2b211838` | `0 8px 24px #00000073` |
| `--g-r` / `--g-r-sm` / `--g-gap` | 14 px / 10 px / 12 px | same |

**Type.** Two families, both already shipped.

| Use | Font | Size / line | Weight |
|---|---|---|---|
| Verse | `--display` (Spectral; Noto Serif SC / TC) | phone 19 / 1.72 · landscape 17 · desktop 21. Chinese: line 1.9 | 500 |
| Quest title in the card | `--display` | phone 20 / 1.22 · desktop 24 | 600 |
| Button label, quest row title, game title | `--display` | 17 (phone) · 20 (desktop actions) · 18–21 (sign) | 600 |
| Finish title | `--display` | 38 · phone 32 | 600 |
| Prompt, status, toast | `--ui` (Inter; Noto Sans SC / TC) | 13–14.5 / 1.4 | 400–500 |
| Stage label, reference, socket label | `--ui`, uppercase, tracking .09em (reference .04em) | 10.5–12.5 | 600 |
| Counters | `--ui`, `tabular-nums` | 13–14 | 600 |

Chinese has no 600 weight in the shipped serif; the browser uses the 500 file. Do not synthesize bold on verse text.

**Breakpoints.**

| Layout | Query | Mock-up class |
|---|---|---|
| Phone portrait | `(max-width: 767px) and (orientation: portrait)` | `.phone` |
| Phone landscape | `(max-height: 540px) and (orientation: landscape)` | `.land` |
| iPad | `(min-width: 768px) and (max-width: 1099px)`, and landscape above 540 px tall | `.pad` |
| Desktop | `(min-width: 1100px)` | `.desk` |

Every fixed offset adds the matching `env(safe-area-inset-*)`.

### 5.2 Layouts

| Piece | Phone portrait | Phone landscape | iPad | Desktop |
|---|---|---|---|---|
| Top bar | top 8, sides 8, height 44 | top 6 | top 14, sides 20, height 48 | same as iPad |
| Verse card | left 12, right 12, top 66, max-height 42 % of the viewport | left 12, top 60, bottom 14, width 300; no prompt | left 29, top 84, width 360 | left 29, top 84, width 380, padding 20 |
| Sockets | **not in the card**: the scene handles are the sockets | in the card | in the card | in the card |
| Status line | a toast: left 12, bottom 92, max-width 100 % − 84 | in the card | in the card | in the card |
| Quest list | in the sheet (tap the progress chip) | in the sheet | panel: right 20, top 76, width 320; current stage only | same |
| Action bar | left 12, right 12, bottom 16; columns `1fr 1.5fr 1fr`; height 56 | centred in the safe rectangle, bottom 10, height 48 | centred in the safe rectangle, bottom 24, height 56 | centred in the safe rectangle, bottom 24; height 64, min-width 150 (Build 210), gap 14 |
| Camera | a 48 px button: right 12, bottom 88. It opens the cluster above it (bottom 144) | button: right 10, bottom 10 | cluster open: right 20, bottom 24 | same |

"Centred in the safe rectangle" is `left: calc(cardRight + (100% − cardRight) / 2); transform: translateX(-50%); width: max-content`.

### 5.3 Top bar

- **The sign** (left): a wood plate, 44 px high (48 on wide), radius 14, 2 px `--g-wood-lo` border, 3 px lip. A home icon, a 1 px divider, then the game title in `--display` 600 at 18 px (21 on desktop), `--g-on-wood`. The whole plate is the Home link and stays the first tab stop. No "‹ Home" text; `aria-label` carries it.
- **The progress chip** (right): see §5.8. It opens the quest sheet.
- **Settings** (far right): a 44 px cream plate with the sliders icon.
- The game title is not repeated in the centre.

### 5.4 The verse card: a scroll

**Shape.** A parchment sheet: `--g-cream` with 26 px of `--g-parch` at the top and `--g-parch-lo` at the bottom, a 2 px `--g-line` edge left and right, no radius. A **rod** at the top and bottom: 12 px high, radius 6, sticking out 9 px each side, wood gradient. Padding 16 16 12.

**Contents, top to bottom.**
1. Stage label: `STAGE 1 · THE COMMAND`, 11.5 px, uppercase, `--g-wood` (`--gold` in dark).
2. Quest title.
3. Prompt, `--g-ink-2`.
4. A 1 px `--g-line` rule, then the reference row: `Genesis 6:15` on the left, `Read ›` on the right (a 44 px high hit area). **No edition code.** Keep it only in `aria-label` if needed.
5. The verse.
6. Sockets (not on the phone).
7. One status line, 13 px, `role="status"`.

**Rolling up.** A 56 × 28 wood tab hangs under the bottom rod with a chevron. It rolls the scroll to its title row (220 ms height; cut under reduced motion). This replaces the "Expand card" button and uses the same two strings. A verse longer than the card scrolls inside it under a 24 px fade.

**Takes.**
- **Before a take:** a take is plain text. No colour, no underline, no pointer cursor, no hover change. The card opens with nothing marked (M1).
- **Hit area:** the button is `display: inline` with zero padding and margin, and an `::after` reaching 6 px above and below. Together with the line height that gives a 44 px tall target without moving a glyph.
- **Spacing:** the text is byte-exact. Wrap the take's character range *in place*; never tokenise the slices before, inside and after a take separately. Today that drops the space before "300" and strands the comma.
- **Taken:** the same words become a **gold token** where they stand. Padding `.06em .34em`, margin `0 .04em`, radius `.38em`, `--gold-bright → --gold` gradient, `--g-on-gold` text, an inset 2 px `--gold-dim` bottom edge, `box-decoration-break: clone` so it survives a line break.
- **Show me:** a dotted 2 px `--gold-dim` underline, offset 5 px. Nothing else.
- **A tap on other words:** a 6 px ink dot fades at the tap point in 160 ms. No sound, no count.

**Sockets.** One per handle. They replace the slot buttons, the number inputs and the "Applied to" line.
- 48 px high, min-width 104, radius 10. A label (10.5 px uppercase) over a value (15.5 px `--display`).
- Empty: 2 px dashed `--g-line`, value "—". Aimed: solid `--gold-dim` with a 3 px gold ring. Full: gold fill.
- The value is **the verse's own words** ("50 cubits wide"), never a bare number. So a wrong take reads wrong at a glance: "Length · 50 cubits wide".
- Tap a socket to aim the next take at it. Tap a full socket to clear it (the same as Undo for that take).
- **No number inputs in normal play.** The stepper path stays for keyboard and Assist: with Assist on, each socket shows − and + (44 px) beside the value.

**Scene handles.** Each socket also shows in the scene as a pill at the edge it measures: 28 px high, radius 14, cream with a wood border; dashed when aimed, gold when full. Position = the projected midpoint of that edge (in the mock-up, from `anchors.json`). On the phone these are the only sockets. They are real buttons.

### 5.5 Quest list

A cream plate, 2 px wood border, radius 14, padding 6.

- **Header:** quests icon, "Quests" in `--display` 17, and the stage count `1/3` on the right.
- **Row:** a 22 px checkbox, the title, a counter. Min-height 48, 1 px `--g-line` above.
  - Checkbox: 2 px `--g-wood` border, radius 6. Done: `--g-green` fill with a white check.
  - Current row: `--g-cream-hi` fill, a 4 px gold bar inside the left edge, and the prompt under the title in 12 px.
  - Later rows: `--g-ink-3` text.
- **Counter:** `taken / sockets` for measure and gather quests ("1/2"). For a count quest show only what the player has placed so far, with no total: the total is the answer. Nothing for place, order, orient, choose and watch.
- **Footer:** "All quests ›", 44 px high, opening the sheet with every stage.
- The panel shows the **current stage's** quests only, three to five rows. The sheet shows all, grouped by stage. A done row opens its verse; a later row is disabled.

### 5.6 Action bar

Buttons float on the scene with no plate behind them.

| Button | Style | Icon |
|---|---|---|
| Undo | cream | `undo` |
| **Build** | green: the one primary | `build` (hammer) |
| Learn | wood | `learn` (open book) |
| Show me (after two misses) | gold; inserted between Undo and Build | `show` (lamp) |
| Next (watch quests under reduced motion) | green, with `next` after the label | |
| Skip | quiet | |

**Button anatomy.** Height 56 on the phone, 48 in landscape, 64 on desktop. Radius 14. A 2 px border in the colour's dark step. A top-to-bottom gradient from the light step to the base. A 1 px inner top highlight. A **4 px lip** below in the dark step, then a soft drop shadow. A 24 px icon (28 on desktop), an 8 px gap, the label in `--display` 600. Colours for each kind are the `--bg / --hi / --lip / --fg / --bd` sets in `look.css`.

### 5.7 Camera controls

One cream plate holding a **3 × 2 grid of 44 px icon buttons**: turn left, turn right, frame · zoom out, zoom in, cutaway. 150 × 94 px in all. Icons only; each has an `aria-label` and a `title`.

- Cutaway is a toggle: gold fill when on (`aria-pressed`).
- On phones the cluster is closed behind a 48 px camera button, because pinch and two-finger turn already work. The button opens the cluster directly above it; a tap outside closes it.
- **Never cut off:** the plate has a fixed size and sits at `right: max(12px, env(safe-area-inset-right))`. It holds no text, so no language can widen it. `verify-games` should assert that its box lies inside the viewport at all four layouts.
- On the finish screen it moves to the top right, under the top bar.

### 5.8 Progress

One chip: **a pip per stage** and the quest count.

- Pip: 9 px circle, 1.5 px `--g-wood` border, `--g-cream-hi` fill, 4 px apart.
- Done stage: `--gold` fill, `--gold-dim` border.
- Current stage: a gold pie showing the share of its quests done (`conic-gradient`), with a 3.5 px double ring.
- Then `9/17` in 14 px 600 tabular.
- The chip is a 44 px high cream plate. It opens the quest sheet.

### 5.9 Stage-end moment card

1. **During the moment** all UI fades out (160 ms) except the sign and a quiet Skip button, bottom right.
2. **When it ends**, the card rises from the bottom (220 ms, 12 px).

The card: a cream plate. Phone: left 12, right 12, bottom 16. Desktop: 520 px wide, centred in the safe rectangle, bottom 24. Padding 20, centred text.
- Eyebrow: the pips with the new one lit, then `STAGE 1/6 · COMPLETE`.
- The stage title, `--display` 26.
- The stage's quests as checked rows (40 px each).
- Buttons: Replay (cream) and **Next** (green).

It carries no new sentence about the stage. Anything said about Scripture comes from the content owner.

### 5.10 Finish screen

The card docks low, so the finished building fills the frame above it. It never sits on the subject.

- **Phone:** a bottom sheet, full width, radius 22 on the top corners, padding 22 16 20.
- **Desktop and iPad:** a plate 860 px wide (iPad: 100 % − 40), centred, bottom 28, padding 22 28 24.
- Eyebrow: six gold pips and "Finished".
- Title: `--display` 38 (phone 32).
- Stat pills, 32 px high: quests `17/17`, play time, and, when earned, **To the cubit** in gold with the cubit-rod icon. The rod is a tool, not an emblem.
- Buttons: **Walk inside the one you built** in gold, 64 px high (full width on the phone). Then Replay and Look around in cream. Then "Start again" as a quiet underlined text button, because it clears the save.
- Tabernacle and temple: the text-only final card (S4) shows first, as a scroll card in the same place; the finish card follows it.
- The scene behind: the island framing of §4.2. For the ark, the bow of Gen 9:13 is five flat one-texel bands in the backdrop, dithered where it meets the hills, with no glow.

### 5.11 Sheets (quests, settings, Learn)

A cream plate, radius 16, max-width 560, 20 px padding, over a `#2b211866` scrim (dark: `#00000080`). Phone: a bottom sheet with 22 px top corners, max-height 86 %. Title in `--display` 22; a 44 px close icon top right. Settings rows are 52 px high with real switches (44 × 26, gold when on) instead of 44 px checkboxes.

---

## 6. Interaction feel

### 6.1 Press states

| State | Buttons | Icon buttons |
|---|---|---|
| Hover | `brightness(1.05)`, 120 ms | `--g-cream-lo` fill |
| Pressed | moves down 3 px; the lip shrinks from 4 px to 1 px; 80 ms ease-out. Release takes 120 ms | moves down 1 px |
| Focus | 3 px `--g-focus` outline, 2 px offset, plus a 7 px `--g-focus-halo` ring, so it shows on any part of the scene | same |
| Disabled | 50 % opacity, 40 % saturation | same |

### 6.2 How a take flies

1. **Lift, 90 ms.** The words turn gold in place. A copy rises 6 px at scale 1.08, tilted −4°, with a `0 10px 18px #2b211859` shadow. Sound: `take`.
2. **Flight, 420 ms**, `cubic-bezier(.3, 0, .2, 1)`. From the words' real rectangle (`getClientRects()[0]`) to its **scene handle**, along an arc whose high point is 60 px above the straight line. It leaves three 6 px gold squares behind it, each fading in 180 ms. Scale goes 1.08 → 0.8.
3. **Land, 2 frames.** The handle fills with gold and squashes one step; the socket in the card fills at the same moment. Sound: `knock`.
4. The build then grows (§6.3).

Today the token leaves from a fixed 35 % / 24 % of the screen and fades out over nothing.

Under reduced motion: no copy and no flight. The words, the socket and the handle turn gold together; the part appears at full size.

### 6.3 Build growth

- The part grows in **whole cubits** from the fixed corner.
- **Time:** `clamp(600 ms, 240 ms + 12 ms × cubits, 1600 ms)`. So 50 cubits take 840 ms and 300 cubits take 1.6 s. The last 15 % eases out.
- **Rod ticks:** a knock every `ceil(cubits / 16)` cubits, so at most 16 ticks. `playbackRate` rises linearly from 1.0 to 1.5 across them.
- A 4-texel dust puff (pixelfx dust, palette `sand` and `dirt`) follows the growing edge.
- **Counts** fill one item every 120 ms; the last lands on the chime pair.
- **On Build:** the settle of S9 (a one-texel squash over two frames, four dust texels), then the checkbox ticks in the quest list (160 ms), then the camera moves on (400 ms).
- **A wrong take** builds exactly the same way, at the wrong size. The status line names the edge. The Undo button pulses once (scale 1.04, 240 ms).

### 6.4 Sound cues

The fourteen one-shots of M3, and where each plays. Nothing else makes a sound; buttons are silent.

| Cue | Plays on |
|---|---|
| `take` | a take lifts |
| `knock` | a take lands; each rod tick (rate 1.0 → 1.5); Build |
| `page` | the scroll rolls; a sheet opens; Undo (rate 0.85) |
| `chime` pair | the last count item; a stage-end card rising; the finish card |
| `saw` | timber and board quests growing (a1.1, t2.x, s1.1) |
| `cloth` | curtains and coverings draping (t3.x, t4.5) |
| `stone slot` | ashlar courses and the altar of stones (s2.x, s4.1, a6.3) |
| `water` | the laver and the Sea filling; the flood rising |
| 4 animals | the parade, one call per kind as it starts up the ramp, never two within 400 ms |

Gen 7:16 (a5.2) plays in silence, as ruled.

---

## 7. Accessibility

- **Targets.** Every control is at least 44 × 44 pt. Takes reach 44 pt high through the line box and the `::after` extension. Quest rows and sockets are 48.
- **Contrast** (WCAG, against the fill behind):

| Pair | Ratio |
|---|---|
| `--g-ink` on `--g-cream` | 13.9 |
| `--g-ink-2` on `--g-cream` | 7.5 |
| `--g-ink-3` on `--g-cream` (later quest rows only) | 4.6 |
| `--g-wood` on `--g-cream` (labels) | 6.0 |
| `--g-on-gold` on `--gold` | 7.1 |
| white on `--g-green` | 5.0 |
| `--g-on-wood` on `--g-wood` | 6.2 |
| Dark: `--g-ink` on `--g-cream` | 12.1 |
| Dark: `--gold` on `--g-cream` (labels) | 6.6 |

  Text never sits straight on the scene; it is always on a plate. Controls have a 2 px border in a dark step, so their edge holds 3 : 1 on grass, sand and sky.
- **Not by colour alone.** Done = a check mark. Current = a bar and the prompt. A full socket shows words. Cutaway on = `aria-pressed`.
- **Keyboard.** Order: sign, progress, settings, card (takes in reading order, then sockets), actions, camera. The existing keys stay (1–9, Enter, Z, H, Home, R).
- **Screen readers.** A take: "Take: 300 cubits long", with `aria-pressed`. A socket: "Length, empty" or "Length, 300 cubits long". The status line and the toast are `role="status"`. The canvas keeps its label; every handle is a real button.
- **Reduced motion** (the system setting, or the game's): no token flight, no growth, no camera travel, no settle, no ambient tick, no roll. Moments become stills with Next. Fades stay, at 120 ms opacity.
- **Text size.** The card honours the reader's text-size setting up to 130 %; past its max-height it scrolls. Nothing in a button may wrap: labels are one line. The Russian labels are the longest («Построить», «Отменить») and were not laid out in a mock-up: check them at 390 px, and drop the phone label to 15 px for `ru` if they clip.

---

## 8. The dark theme

Dark is **the same site in the evening**, not a dimmed day.

**UI.** The app's navy panel and ivory ink (token table in §5.1). Gold stays gold. Wood drops to a dark walnut. Green is unchanged. The focus ring turns `--gold-bright`.

**Scene**, all in the final pass:
- Multiply every texel except class 5 (flame) by **(.46, .52, .78)**.
- **Lamp pools**, from campfires, cauldron fires and court torches only. Within 11 cubits of a flame: inside 45 % of the radius the texel keeps its day colour × (1, .86, .62); from there to the edge, a Bayer ring at × (.78, .68, .62).
- Night sky, hills and plain from §2.3. No clouds.
- Flame texels are plain palette colours (`fire`, `flame`). There is no bloom, no additive pass, and no alpha.

**The church rule, in both themes.** No lamp pool, rim, ray, halo or glow on or over the ark of the Testimony, the mercy seat or the Most Holy Place. A pool's radius is clipped at the `holiest` zone (tabernacle) and the `sanctuary` part (temple). No pool is ever centred indoors. The lampstand's seven flames are seven class-5 texel groups and light nothing around them. The cloud of Exod 40:34 and 1 Kgs 8:10–11 is not drawn (S4). None of pixelfx's `holy`, blessing or beam effects is used anywhere.

---

## 9. three.js parameters

| Thing | Value |
|---|---|
| Camera | `OrthographicCamera`; yaw π/4 + n·π/2; elevation 30° (position = target + (sin·866, 500, cos·866)); near 0.1, far 3000 |
| Zoom ladder | `[.5, .75, 1, 1.25, 1.5, 2, 3, 4, 6, 8]` texels per cubit |
| Internal size | `k` from 2 upward until `(w + 4)(h + 4)` ≤ 200 000 (phone) / 250 000 |
| Render target | `WebGLRenderTarget(w + 4, h + 4, { count: 2, minFilter/magFilter: NearestFilter, depthBuffer: true })`, `DepthTexture(UnsignedIntType)`; `alpha: false`; `antialias: false` |
| Classes | 1 ground, 2 architecture and props, 3 figure, 4 water, 5 flame |
| Ground | One quad of class 1 over the island, plus a `DataTexture` (`RGBAFormat`, `NearestFilter`, 1 texel = 0.5 cubit): R = material index, G = shadow, B = lamp-pool distance. The final pass turns it into tones, specks, shadow and dissolve. This replaces the 4-cubit vertex-colour grid: fewer triangles, 8× finer shadows |
| Shadow bake | Height map at 0.5-cubit cells; sun toward `(−cos yaw, +sin yaw)`, rise `tan 28° = 0.5317` per cubit; 0.5-cubit steps to 115 cubits; re-baked on a yaw snap or a build change, time-sliced to ≤ 30 ms |
| Final-pass uniforms | `sky[5]`, `plain[4]`, `hillFar`, `hillNear`, `line` (from CSS custom properties, set on theme change), `horizon` (0.13 or 0.24), `coast` (the margin rectangle), `night` (0 or 1), `cell` (2, 1 or 0.5), `edge` (3 / zoom), `flames[8]` |
| Edge thresholds | jump > `3 / zoom` cubits of view depth; warm rim mix 0.30; tints (.68, .66, .76), (.74, .72, .82), figure ink (.34, .32, .40) |
| Ambient | 8 Hz `setInterval`; ≤ 24 instance changes per tick; off when hidden or reduced |
| Instancing | One `InstancedMesh` per prop kind and per animal kind per pose |
| Budget check | ≤ 60 draw calls and ≤ 120 000 triangles at the island framing. The reference scene has 1 100 boxes at the busiest stage (a4) |

---

## 10. Ranked fix list

Ranked by how much each moves the picture toward the owner's bar.

**The scene**

1. `src/games/engine/pixel.ts`: replace the edge test with the depth-jump rule of §2.4 (`a + b > 3 / zoom`). Today `ul > d + edge` is true on every sloped face, so roofs are washed with the rim and walls with the dark. This one change removes the muddy look.
2. `src/games/engine/camera.ts` and `main.ts` (`frame`): frame the subject box in the safe rectangle (§4.1), with the zoom chosen by fit. Add the ladder steps 0.5, 0.75, 1.25, 1.5. Add the subject boxes of §4.2 (in `games/<id>/` or as an engine table keyed by quest).
3. `src/games/engine/ground.ts` and `pixel.ts`: draw the ground as one quad plus the 0.5-cubit data texture; three-tone pattern, specks, paths, trodden earth, stream (§2.1, §2.3). Shadow at 0.5-cubit cells with the Bayer fringe (§2.2).
4. `src/games/engine/pixel.ts`: the backdrop (banded sky, clouds, two hill layers, tree line, plain) and the noisy 12-cubit coast in place of the two-colour gradient and the straight edge (§2.3). `main.ts` (`updateGround`): extend the ground by the dressing margin instead of `bounds ± 6`.
5. New `src/games/engine/props.ts`, and `games/<id>/dressing.ts` per game: trees, bushes, rocks, stumps, tents, timber piles, crates, fences, hay, jars, by stage (§2.6), instanced, with keep-out. Delete the four `leaves` boxes in `main.ts`.
6. `src/games/engine/palette.ts`: the changed and new keys of §2.1. `src/games/games/ark/parts.ts`: posts every 25 cubits, 10-cubit deck and roof bays, the `gap` band and door mouth, the rod and stakes for a1.2 (§2.5).
7. `src/games/engine/figures.ts`: the three levels of detail; per-kind colours and marks; the nine-box person; ink outside the figure (`pixel.ts`). Stage casts and positions from §3.3 instead of eight people in a row at z = 52. Idle poses on the ambient tick (§3.2), replacing the leaf wiggle in `main.ts`.
8. `src/games/engine/camera.ts` (`pixelSize`): start `k` at 2. A 1× desktop goes from 288 × 180 to 480 × 300 texels.
9. `src/games/engine/flat.ts`: choose the side step from the sun, not from `normal.x > 0`. At yaw π/4 the lit side is the south face; today the east face gets the lighter step.
10. `src/games/engine/pixel.ts`: the night pass and lamp pools, with the holiest clip (§8). `game.css`: remove `--game-sky` / `--game-horizon`; pass the §2.3 band colours instead.

**The UI**

11. `src/games/ui/card.ts`: build the verse from one pass over the whole text and wrap take ranges in place, so no space or comma is lost. Remove the edition `<small>`. Add the stage label, reference row and scroll structure (§5.4).
12. `src/games/game.css`: replace with `handoff/games/look/look.css` (tokens, buttons, scroll, quest list, action bar, camera, sign, pips, finish, moment), mapping the `.phone / .land / .pad / .desk` classes to the queries in §5.1 and adding the safe-area insets. Ship `icons.css` with it.
13. `src/games/ui/controls.ts` and `main.ts` (`paint`): replace the slot buttons, the number inputs and the "Applied to" line with sockets and scene handles (§5.4). Keep the steppers behind Assist only.
14. `src/games/main.ts` (`paint`): the action bar with icons and the four button kinds (§5.6); the camera cluster as six icon buttons, behind a camera button on phones (§5.7). "Cutaway" as an icon toggle: it is the text button that is cut off in `play-a1.2-taken-1440x900.png`.
15. `src/games/main.ts` (`paint`, `questList`): the sign and the pip chip in the top bar (§5.3, §5.8). The quest panel as rows with checkboxes and counters, current stage only, on iPad and desktop; the full list in the sheet (§5.5). Drop `innerWidth >= 768` in favour of CSS.
16. `src/games/main.ts` (`take`): fly the token from the words' own rectangle to the scene handle (§6.2). Replace the fixed 600 ms growth and five knocks with the timing and tick rule of §6.3.
17. `src/games/main.ts` (`paint`, finished and reveal): the finish card docked low with stats and the gold Walk button (§5.10); the stage-end card (§5.9); UI hidden during a moment.
18. `src/games/ui/sheet.ts`: scrim, bottom sheet on phones, close icon, switches (§5.11).
19. `src/games/ui/strings.ts`: new UI strings, through the wording test: `stage` (Stage / 阶段 / Этап), `complete` (complete / 完成 / завершён), `allQuests` (All quests / 全部任务 / Все задания), `camera` (Camera / 视角 / Камера), `minutes` (min / 分钟 / мин). `expand` and `collapse` are reused for the roll tab.
20. `scripts/verify-games.mjs`: assert at 390 × 844, 844 × 390, 820 × 1180 and 1440 × 900 that every control's box is inside the viewport, that no control is under 44 px, that the card holds no `input[type=number]` and no edition code, and that the subject box's projection lies inside the safe rectangle.

---

## 11. Not done here

- The tabernacle and temple scenes are specified in tables only; the reference renderer draws the ark. Their part models are P2 work, on this palette and these rules.
- The iPad layout is specified and styled (`.pad`) but has no mock-up frame of its own; it is the desktop layout with a 360 px card.
- The mock-up frames show a 1× page. On a 3× phone the same 293 × 633 scene lands on exact 4-device-pixel texels; on a 1× monitor the phone frames scale by 1.33 and a few texel columns double.
- Contrast ratios in §7 are computed from the hex values, not measured on a device.
