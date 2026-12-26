# World 1.0.0 walks, round 6: A2c and phase B code, written under the hold

Branch `walks/r6`, on top of 27e7da3 (the A2b review). Written 2026-12-02. The machine was reserved: **no browser, no dev server, no capture, no bake, no Blender was run.** Every commit below is code, tests and scripts only, and every one is **unverified**: nothing here is closed until its shots are read. Nothing pushed.

Commits, in order: 7341d92 (A2c 1, F13), e816922 (A2c 2, F14), a4e190a (A2c 3, F10), 4235d43 (A2c 4, F12), a71b4a7 (A2c 5, F15), 96a0f41 (step 14), b1e26a8 (step 15), c79e92b (step 16), and this report.

**Where I stopped:** after step 16, at a clean step boundary. **Not started: step 14b (ark timber R4, P2-17 post grain, cargo, storm URL hook), steps 10 and 11 (palace), steps 12 and 13 (nehemiah).** Reason in section 6.

Kept outside the repo: `/Users/pliu0036/offload-internal/world/shots/walks-r6/phaseB-code/` (`gold-scan-before-A2c.txt`: the extended scan run on the A2b frames, the "before" rows; `grade-model.txt`; `mesh/standing.png`, `kneeling.png`, `chest.png`: clay previews of the new figures).

## 1. What I would look at first

1. **A finding that is bigger than its item (F12).** Under three 0.185 `material.specularColor` is the dielectric 0.04, not a metal's F0 (that is `specularColorBlended`). The lamp term's scatter has used `specularColor` since A2, so on gold it has always been the lamp's colour on a **grey**, not on gold. That is the frosted-glass lampstand base, and very likely part of every "cream" and "milky" complaint since phase A. I changed it on the `furniture` finish only (its own gold, same luminance). **The walls still take the grey scatter**: A2b's pool numbers were accepted on it and I did not want to move the walls blind. This wants a ruling.
2. **F10 may be a no-op.** By reading three 0.185.1, lightmap irradiance reaches only the diffuse term, which is zero at metalness 1; the multiple-scattering term is fed by `iblIrradiance`, which our lightmap branch never sets. I could not find, on paper, the path the A2b builder measured. I made the change as ruled (it is exact and harmless), but if the patch survives the capture the cause is elsewhere and needs a browser session (candidates in section 2, item 3).
3. **The temple cherubim are static in the bake.** The spec says "keep them `userData.dynamic`"; they never were (`Batched · Interior Ark gold`, 307,728 vertices, is in the temple manifest). To honour "temple: no bake" the placeholders stay in the scene as a ghost with their material switched off. It works on paper and a test holds the layout; it is still a trick, and the next temple bake should drop it.
4. **Temple 8 floor will miss its band.** F14 asks luma 85 to 97 at stops 7 to 10. On the A2b frames stop 8's floor reads 0.80 of stop 7's (81.4 against 101.7), so no single level puts both in a 12-point band. I set 7 and 9 to about 95 and 10 to about 93; stop 8 is predicted near 75. A lever exists (section 2, item 2) but I would not pick its value blind.
5. **The figures are a first pass and are modelling, not arithmetic.** The previews show a robed winged man, not a hooded post, and the measures are exact. Whether the form is right is the lead's and the church's call on the first capture.

## 2. A2c, item by item

Tools added for work under a hold (all in `scripts/`): `walk-glsl-check.mjs` (assembles the patched MeshStandardMaterial shaders as WebGLProgram does and compiles them with `glslc`, 20 define sets, baked and dynamic, both stages: 80 of 80 compile; mutation-checked), `walk-grade-model.py` (a CPU model of the final pass: AgX, the grade, sRGB; within 0.5 degree of the A2b frames on walls and floor), `walk-mesh-preview.mjs` + `.py` (clay renders of coded meshes without a GPU). None of them stands in for a capture.

### Item 1. F13 hammer scale, and the floor mottle (7341d92)

- `chunks.ts`: the octaves' tilts are per-finish defines (`WALK_HAM_C` 9 cm, `WALK_HAM_F` 2 cm, `WALK_HAM_M` a 4 cm octave, `WALK_HAM_S` the 32 cm swell; defaults are A2b's 0.15 / 0.05 / 0 / 0.06). The 4 cm octave has weight (1 - the fine octave's own distance fade), so it is zero wherever the fine one is whole and is what a phone sees at tabernacle 11.
- `illumination.ts` `FINISH`: `leaf` and `carved` 9 cm 0.15 -> 0.05, 2 cm 0.05 -> 0.11, 4 cm 0.08 (times `ham` 1.4: 0.21 -> 0.07, 0.07 -> 0.154, 0.112). `floor` 9 cm 0.15 -> 0.04, swell 0.06 -> 0.02 (polished slabs). `ark`, `statue`, `furniture` and every chest part: no define, untouched.
- The even room's kept share (`walkHam`) is the full normal minus the base, so every octave follows without being named. Confirmed in the test.
- Values came from a simulation of the two noise octaves through the review's band split, fitted to the A2 and A2b readings of tabernacle 11 (one gain fits all three bands within 6 %). Predicted at tabernacle 11, my reader: 2-8 px 0.87 -> 1.3, 8-32 px 1.63 -> 0.73, 32-96 px 0.83 -> 0.45.
- `walk-gold-scan.py` gains `bands`. **My reader is not the review's**: on the A2b frame it gives 0.87 / 1.63 / 0.83 and range 10.5 % (centile 7.8 %) where the review gives 1.02 / 1.79 / 0.89 and 7.3 %. Read the gate as ratios against these "before" rows, or give me the review's reader.
- Tests: `walk-even-room.test.ts` "A2c F13".

"Before" rows (A2b frames, `bands`): tabernacle 11 wall 0.87 / 1.63 / 0.83, 10.5 %; temple 10 wall L 1.06 / 1.09 / 0.97, 9.4 %; tabernacle 8 wall 1.46 / 1.55 / 0.85; temple 7 floor 1.46 / 1.48 / 0.62; temple 7 wall 1.22 / 0.89 / 0.68.

### Item 2. F14 temple hue and floor (e816922)

- The lean to lemon is the bright-end saturation push (`interiorSaturationHi` 1.33) acting on the brighter temple, not the albedo and not the environment: in the model, hue climbs 39.0 -> 42.6 with luma 117 -> 165 on the same wall. A lower environment green moves the dim walls too and takes temple 9's end wall (38.8) out of the band; the spread across the temple's walls (38.8 to 41.4) is already wider than the 2.5 degree band.
- So: a new grade term, `interiorGreenHi` (looks.ts, post.ts), temple only, rooms only: green x (1 - 0.07 x the same 0.18 to 0.45 ease), luminance kept. Dark mid-tones are untouched; the tabernacle's look is byte-identical. `interior-env.ts` green stays 0.98, shared.
- Floor: `FINISH.floor` #89653a env 1.8 -> #90664c env 1.48.
- Model prediction (model offsets applied): temple 7 lit wall 41.3 -> about 40.2; temple 9 end wall 38.8 (unmoved); oracle wall 39.7 -> 39.4; apron 42.2 -> about 40.4; stem 40.6 -> about 39.3; furniture within 1.2 of the wall. Floor at 7 and 9: hue about 35.9, saturation about 74, luma about 95; oracle about 93.
- **Predicted not met: temple 8 floor luma about 75 (band 85 to 97).** The lever, if wanted: item 4's `WALK_UPFLOOR` define on the gold floor in the hekhal (one line in `sanctuaryGold`), value to be read off the capture.
- Not predicted: temple 10 frame std (>= 0.075) and phone temple 7 contrast (>= 0.095).
- Tests: `walk-grade.test.ts` (new).

### Item 3. F10 floor patch (a4e190a)

- `chunks.ts` `lights_fragment_maps`: for `WALK_GROUND` with `WALK_LEAF` (one material in both sanctuaries: the temple's gold floor, held by a test) the baked irradiance is the room's flat level (`WALK_INTERIOR_FILL`, 0.3), after the fills, before the oracle's even level and before `walkContact * walkShade`. Atlas, bake and every other surface untouched.
- **Caveat, as in section 1.** If the patch is still there, look at: the baked AO map on the floor's specular occlusion; a second surface under the gold floor; the direct sun through the door in a zone where `sunOff` is 0. The A2b note says the floor read 26 with its environment at zero and the patch 125: an additive source, which the code I can read does not have for a pure metal.

### Item 4. F12 furniture up-faces (4235d43). Three parts, one cause found

1. **The review's floor**, as ruled: `WALK_UPFLOOR` 0.80 on `furniture`, the same max() by how far a face looks up, in the branch wall leaf never takes, and only when the object did not take the inner room's 0.95 rule (`walkObEven`), so nothing is floored twice. Removed from the chest's poles.
2. **The cause.** At the camera's angles an up-face mirrors the environment at +30 to +45 degrees, which is not darker than the horizon. What greys the base is the grey lamp scatter (section 1, point 1). `WALK_SCATTER_OWN` on `furniture`: the scatter's colour is F0 x the environment's colour at the **same luminance** as the grey gave, so no level, contrast or shade ratio moves; only the colour of the lit side.
3. **The base must stay darker.** At tabernacle 7 the base read brighter than the shaft (136.3 against 131.8, ratio 1.03; target 0.72 to 0.90). `UNDER_LAMP`: on the furniture finish, a lamp's own scatter falls to 0.2 inside a cone about the vertical under that flame (offset / drop 0.12 to 0.5). A factor in [0.2, 1], inside the same `lampW`. The floor's pool is untouched (P3-3 stays as accepted).
- "Before" (A2b): temple 6 front base #94733d 58.8 %, hue 37.2 against the stem's 40.6, ratio 0.759; third base 59.9 %; tabernacle 7 base 54.8 %, hue 37.2 against 40.4, ratio 1.034.
- Tests: `walk-even-room.test.ts` "A2c F12", `walk-lamp-term.test.ts` "A2c F12".
- Tabernacle furniture will gain saturation (it shares the finish). Hue should hold; this is the item most likely to move a tabernacle number.

### Item 5. F15 mercy-seat seams (a71b4a7)

- `WALK_ONE_PIECE`: seam and per-sheet tone and roughness off. In `structures/ark-chest.ts` the cover's plate is the one `body` part, not `crown` as the review assumed; the define is on both (`body`: the plate; `crown`: its bead, the cherubim, the mouldings). The overlaid chest (`recess`) and the poles keep their sheets.
- Scan row `seam`: on the A2b frame the cover reads 2.1 % across x and 11.3 % across y (target: none over 1.5 %).
- Tests: `ark-gold.test.ts`, three added.

## 3. Phase B, step by step

### Step 14, tabernacle (96a0f41). Needs the tabernacle bake

- **Sockets (P2-1, P3-4):** ninety-six bevelled blocks, two under each board, each half a board long with an 8 mm joint: one unbroken course (they stood 12 cm apart with a 3 cm overlap at each board joint). The corner boards' sockets are a touch lower and deeper so no two faces share a plane. A new `sanctuarySilver` material for them and for the veil pillars' four: a conductor lit by its own authored, elevation-only environment (cool near-neutral, gradient drawn 55 % in to the horizon), no map, no emission. The court's silver hooks keep the old material.
- **A choice for a ruling:** the silver is set so a socket's top reads at the gold wall's own level in the Most Holy Place (model: about #939697, sides about luma 118) because the objects line there allows nothing brighter than the wall plus 12. That is under the spec's #B9BDC2. `SILVER.env` 0.29 is the one number.
- **N3:** the black is baked occlusion on the linen (pinched under the goats' hair, over the board tops, and wherever a pillar met it), in texel saw-teeth. (a) `WALK_AO_OFF` on the ceiling linen; (b) the veil's and the door's inner pillars stood 0.4 to 0.6 cubit **through** the sagging ceiling, and the veil up to half a cubit: pillars, the veil, the door screen and the clasps now end a finger under the cloth (`linenUnderside`, one sag function for every layer). The veil's top now follows the ceiling, which also closes the 7 cm it stood short of the cloth at the walls.
- **P2-2 read from the A2b frames:** floor under the hem against open floor, red over green: tabernacle 7 +1.0 % (Chrome), +0.4 % (WebKit): pass. Tabernacle 9 +6.8 %, +4.9 % on a second strip: at or over the 5 %. Re-read after the bake.
- Scan rows added: `black` (reproduces the review: 0.65 %, 5.95 %, 0.17 %), `rg`, two socket patches (**their boxes are guesses: re-seat with `--overlay` on the first frame**).
- Tests: `tabernacle-interior.test.ts` (new, 5 tests; the stand-through test was mutation-checked).

### Step 15, cherubim (b1e26a8). First pass

- `src/walk/cherubim.ts`, walk-only (`src/structures` and the games are untouched). Form per models-r4 PLAN sections 2, 3, 7.
- **Body:** the project's own robed figure, `public/models/man.glb`, as a sculptor's model: form only, no texture, cast in the room's gold. Code bows the head (12 degrees standing, 24 kneeling) and adds an under-robe to the ankle. No download, nothing spent; manifest row added.
- **Wings:** code. Three coverts rows, secondaries, primaries; each feather its own low relief. The outermost primary ends exactly on the tip.
- **Oracle pair:** 10.00 cubits to the crown; 5.00 from the figure's middle to each tip; tips on the walls and meeting in the middle; wings level at about 8 cubits; standing on its feet, facing the house. 31,800 triangles each. Drawn lit (`userData.dynamic`); the placeholders remain as the ghost (section 1, point 3) and as the fallback if the model does not load.
- **Cover pair:** kneeling upright, 0.60 cubit to the bowed head, torso 9 degrees forward, the robe flowing into the cover with a fillet (no plinth, no gap); wings raised and brought forward, stopping 0.03 cubit short of the middle, so the two do not touch and the space over the cover is empty. In the cover's own gold (`WALK_ONE_PIECE`). **Plan coverage 77.6 %** of the cover in a top-down raster; the plan asks 80.
- **N7:** `above_wall` (.42, .40, .58, .58) at desk temple 10, margin <= +0.5, added; nothing removed. It reads -4.2 on the A2b frame, so it is not wall-only there; re-seat it on the first capture.
- **Phone temple 10:** `PORTRAIT.temple[10]` = { x -10.9, z 8.8, y 3.2 }, field 78: from the oracle's north-east corner on the diagonal. Both figures foot to crown; the outer wing tips cannot be in a portrait frame (the room is as wide as deep). `walk-framing.test.ts` passes. **This invalidates the phone evenness regions for temple 10** (they are fixed fractions of the old frame): they must be redrawn on the first capture, by the lead's rule on regions.
- Known weak points before anyone looks: the cover wings read as slatted fans; the standing figure wears a belted tunic over the added under-robe, with short hair and sandals; the lid's plate (`carved` tone) and the figures (`ark` tone) differ by about 5 % in level.
- Tests: `cherubim.test.ts` (new, 7 tests), including "the oracle keeps its baked layout".

### Step 16, oxen (c79e92b)

- `swapSeaOxen`: the twelve are the project's realistic zebu (`public/models/ox.glb`, humped, horned, dewlap; models-r4 section 1, first choice), form only, in the Sea's own `Molten bronze` (world-mapped, so the zebu's UVs do not matter): bowl and oxen one casting. Same twelve transforms; horn tips at 0.9 of the coded unit. Fallbacks: the script-built sculpt, then the coded oxen. Manifest row added.
- The game's oxen (b6ca946, 52419d3) are voxel boxes for the pixel game and were not usable here.
- Tests: `sea-oxen.test.ts` (new, 2 tests).

## 4. Tests

- `npx tsc --noEmit`: clean.
- `npm run test:gallery`: 294 tests, 293 pass, 0 fail, 1 skip (271 at the start; 23 added).
- `WORDS_ROOT=/Volumes/androidbuild/cl-world-rc-words npm run test:games`: 127 tests, 124 pass, 2 fail (the two freeze gates in `builders-unchanged.test.ts`), 1 skip. As before.
- `node scripts/walk-glsl-check.mjs`: 80 / 80.
- No test launches a browser.

## 5. Run list for when the hold lifts

One thing at a time; never a bake and a capture together. Server: `VITE_SURFACE=gallery npx vite --port 8793 --strictPort`. Output: `shots/walks-r6/phaseB1/`.

1. **Before anything:** `npx tsc --noEmit`, `npm run test:gallery`, `node scripts/walk-glsl-check.mjs`. Then open temple and tabernacle once in each engine and read the console: a shader that compiles in glslc can still fail in WebKit.
2. **Bake 1: tabernacle** (`node scripts/bake-walk.mjs --walk tabernacle --url http://127.0.0.1:8793`). Required before any tabernacle capture: step 14 changed baked geometry, so `data-lightmap` is `mismatch` until then. Confirm it is not `mismatch` after.
3. **Temple: no bake.** Confirm `data-lightmap` is `ready` on the temple. If it says `mismatch`, the ghost failed: stop and report (do not bake the temple without a ruling).
4. **Capture 1:** tabernacle and temple, every stop, on wk-phone, cr-phone, wk-desk, cr-desk (`node scripts/zz-audit.mjs <out> --walks tabernacle,temple --gate 0`: 100 PNGs), 0 mismatch, 0 page errors. The stops that are read: tabernacle 7 to 11, temple 4 and 6 to 10.
5. **Lamp-off A/B** as in A2b: `node scripts/walk-lamp-off.mjs <out>/lamp-off --port 8793 --engines cr-desk,wk-desk`, and again with `--mask-incense`. Pass: 1/255 on the veils at tabernacle 9, 10, temple 8; whole image at tabernacle 11 and temple 10; masked temple 9. Item 4 changed the lamp term: this is its church-rule check.
6. **Scan:** `python3 -I scripts/walk-gold-scan.py <out> --overlay <out>/overlay`, and `--prefix wk-desk`; `--prefix cr-phone` and `wk-phone` for the `black` rows. First look at the overlay: re-seat the two socket patches, the `seam` box and the `base` boxes if a pose or the new geometry moved them.
7. **Gates on the merged 268** (`merged/` as in A2b): `measure-brightness.py`, `measure-mhp-evenness.py`. Expect the phone temple 10 lines to need their regions redrawn (new pose) and `above_wall` re-seated; both are the lead's to approve.
8. **Spot check, untouched walks:** palace, nehemiah, ark at stops 2, 6, 10 against phase A2b's `spot/`: mean abs diff under 2/255. (The grade term is temple-only; `interior-env.ts` gained options with unchanged defaults; the palace calls it.)
9. **Top-down debug capture of the chest** in both rooms for the 80 % wing coverage, if the lead wants the plan's check (c).

Per item, what to read:

| Item | Stops | Read | Pass |
|---|---|---|---|
| F13 | tab 11, temple 10 desk and phone, tab 8, temple 7 | `bands` against the before rows; full-size look at tab 11 | inner rooms 2-8 up by 1.3x or more, 8-32 at or under 0.6 of before, 32-96 at or under 0.6, range under half; tab 8 8-32 at or under 0.8 of before; in-sheet std >= 2.5 kept; evenness within +-0.5 of 1.31 / 1.48 |
| floor mottle | temple 7 | `bands floor` | 8-32 at or under 0.7 of before |
| F14 | temple 6 to 10, tab 7 to 11 | scan hue, sat, luma; `temple-08 floor far`; frame std temple 10; phone temple 7 contrast | walls and furniture 38.5 to 41.0, furniture within 1.5 of the wall; floor 34 to 37, luma 85 to 97, sat <= 78, >= 3 redder than the wall; std >= 0.075; contrast >= 0.092; tabernacle hue within +-0.5 of A2b |
| F10 | temple 7 | `step floor column`; look along the hekhal walls | <= 8 % (now 17.8); under-table 15 to 25 % kept; a wall patch is reported, not fixed |
| F12 | temple 6, tab 7 | `base` patches and ratios | sat >= 64, hue within 2 of the stem, ratio 0.72 to 0.90; tab 9 and 10 altar and tab 8 table hue within +-0.5 of A2b |
| F15 | tab 11, temple 10 | `seam` | no dip over 1.5 % |
| step 14 sockets | tab 7 to 11 | socket patches, by eye | read as metal, no gap over 2 cm, not brighter than the wall in the inner room |
| step 14 N3 | phone tab 7, 10; desk tab 10 | `black` | 0.0 % |
| P2-2, F6 | tab 7, 9, 11 | `rg`; `floor at chest` ratios | within 5 %; contact 12 to 24 % total (if the bake alone gives over 18, `ARK_CONTACT` 0.10 -> 0.06) |
| step 15 | temple 10, tab 11, all four engines | full size, by eye; objects line; `above_wall`; wings against the wall >= 8 % | the lead's and the church's look; nothing brighter than wall max + 12; no light on or round them |
| step 16 | temple 4 | by eye, both sizes | four legs, two horns, three to a side visibly three, bronze as the bowl, hindquarters under the bowl not through it |

**Later bakes, unchanged from the review and not prepared by this work:** ark, ark storm, palace, nehemiah, nehemiah dedication, each after its own step's code.

If something reads wrong, the single numbers to turn: F13 `FINISH.leaf.hamC / hamF`; F14 `interiorGreenHi` (0.07) and `FINISH.floor` colour and env; F12 `FURNITURE_UPFLOOR` (0.80), `UNDER_LAMP.min` (0.2), and deleting `WALK_SCATTER_OWN` restores the grey scatter; silver `SILVER.env` (0.29); cover wings `kneelingCherubGeometry` (`lean`, `sweep`, `broad`).

## 6. Why I stopped before 14b

Eight commits of look work are now stacked with no picture under any of them, three of them geometry. The review's own rule for phase B is that work written without a look is a draft and that second passes are not stacked on unseen first ones. Step 14b is a rework of the ark's inner skin, posts and cargo across a 1,469-line builder, steps 10 to 13 are of the same size, and each would be written against frames two phases old. I judged a clean stop with a precise run list worth more than three more blind drafts. The storm URL hook is small and independent and is the first thing to do in 14b.

## 7. Open questions for the lead

1. The grey lamp scatter on walls: fix it there too (it will deepen and saturate every lit pool, both rooms), or leave it?
2. Silver at the wall's level in the inner room, under the spec's hex: accept, or the spec's value in the Holy Place only?
3. Temple 8 floor: accept under the band, or a floor on the hekhal floor's reflection (value from the capture)?
4. The ghost for the temple's placeholders: accept until the next temple bake?
5. The cover's plate and its cherubim: put the plate in the `ark` tone too, so "one piece" is one tone (it moves F4's top / sides, 0.793, by about +5 %)?
6. The `bands` reader: mine or the review's?
