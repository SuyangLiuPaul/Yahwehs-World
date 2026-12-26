# World 1.0.0 walks, round 6 fix spec

Written 2026-11-30 by the design lead from the round-5 captures (`/Volumes/androidbuild/api-workers/walk-r5/`, all 134 PNGs viewed as contact sheets; tabernacle 7 and 11 at full resolution) and ROUND5-REPORT. Spec only: no code was changed.

**Verdict on round 5: not ready.** Darkness is solved and the Most Holy Place has no pool or band, but gold reads as painted MDF, the ark interior is salmon with tiled pink walls, the palace pillars carry blocky light, and several statues and crowds are still placeholders.

Note on the r5 set: the phone shots are 390x844, not 375x812, and the ark and palace shots are one pass old. Every "before" number below must be re-taken from a fresh baseline capture (work item 0) before any fix.

## Binding rules (unchanged)

- No depiction of God.
- No glow, halo, beam or light pool over the ark, the mercy seat or the Most Holy Place. Gold sheen comes from normal and roughness detail only.
- Measured structures stay built from cubits in code.
- No AI textures. Assets CC0, CC-BY or MIT only, each with a row in `handoff/MANIFEST-assets.md`.
- Gates are never loosened. Thresholds in `scripts/measure-brightness.py` (mean 0.30, black 5 %, std 0.085 / 0.045) and `scripts/measure-mhp-evenness.py` (std 6, dev 12, above margin 6) do not move. Regions may be added, never removed or shrunk.
- Every fix commit states before and after from the same scan and re-runs the previous fix's check.

## Colour and material targets used below

| Surface | On-screen target (sRGB, mid-tone) | Material |
|---|---|---|
| Gold leaf wall | #B8892E to #C99A3A, highlights to #E9C56A, recess #7A5A1E | metalness 1.0, roughness 0.30 to 0.48 varied per sheet and by hammer noise |
| Gold furniture, ark, mercy seat | #C8962E to #D9AE4A, small highlights to #F3D98A, shadow side #6B4A16 | metalness 1.0, roughness 0.16 to 0.30 (burnished edges 0.16, flats 0.26) |
| Gold floor (temple) | #6E4E1C to #8A6424 | roughness 0.40 to 0.55, worn paths smoother |
| Silver sockets | #B9BDC2, shadow #6F7378 | metalness 1.0, roughness 0.35 to 0.5 |
| Cast bronze | #7A4A22 to #9A6230, patina no more than 12 % value swing | metalness 1.0, roughness 0.38 to 0.55 |
| Ark timber (gopher wood, pitched) | walls #5A4632 to #7A6248, floor #7E6244 to #94744E, ceiling #5E4A36 | roughness 0.82 to 0.95, no specular streaks |
| Cedar (palace) | #7A4630 to #9A5C3C | roughness 0.6 to 0.8 |
| Ivory (throne) | #D8C9A4 to #E6D9B8 | roughness 0.45, with gold trim per the gold row |

No gold pixel may clip (luma above 240) outside a lamp flame. No gold surface may read flat: inside any 200x200 px patch of gold at 1440x900 the luma standard deviation must be at least 6 (8-bit) at Holy Place stops, and stay under the evenness gate in the Most Holy Place.

---

## 1. Findings and fixes

Each item: **what / where seen**, **target**, **code**, **re-bake**, **accept**.

### P1

**P1-1. Tabernacle 11 evenness regression (gate fails).**
- What: `cr-desk-tabernacle-11` max dev 17.4, block std 6.79 (pass was 9.7 / 4.7). Cause: interior AO 0.85 darkens board seams unevenly.
- Target: walls of both Most Holy Places one even tone; seams hairline, no darker than 10 % under the sheet.
- Code: `src/walk/render/lightmap.ts:561` (the 0.85). Keep 0.85 for the Holy Place; in `src/walk/render/chunks.ts` multiply AO toward 1 inside the even-room box (`ao = mix(ao, 1.0, evenIn)`, same `evenIn` as line ~410).
- Re-bake: no.
- Accept: evenness gate passes with head-room: tabernacle 11 dev ≤ 10, std ≤ 5; temple 10 dev ≤ 9, std ≤ 4.5; above-ark margin ≤ 0. Add a unit test next to `walk-light-quality.test.ts`: AO factor is 1 inside the oracle box. Screenshot: no dark seams ladder on any board.

**P1-2. Dark corner strip in the tabernacle Most Holy Place.**
- What: `cr-desk-tabernacle-11`, the rear corner board is a brown vertical strip (#895B26 against wall #B18147, 22 % darker). Reads as a shaft.
- Target: corner boards within 5 % of the wall mean.
- Code: `src/walk/tabernacle.ts` corner boards (Ex 26:23-24): face normal or lightmap chart of the two corner boards; they should take the same even irradiance.
- Re-bake: only if the cause is the chart (then tabernacle interior).
- Accept: add the strip `(.46,.10,.50,.35)` as a wall region in `measure-mhp-evenness.py` (tightening); gate still passes.

**P1-3. Gold is flat honey MDF (all sanctuary stops).**
- What: tabernacle 7 to 11, temple 5 to 10. Walls are a checkerboard of tan squares (#AF7E45, patch std 8); lampstands and tables pale cream plastic; nothing reads as metal. Cause: the authored env is constant in azimuth and almost constant across the plateau, sheet-tone steps are large and uniform, and roughness is one value per finish.
- Target: the table above. The eye should read beaten sheet gold: soft broad sheen that slides across a wall as the camera moves, hairline seams, slight hammering, edges of furniture brighter than flats.
- Code:
  1. `src/walk/render/chunks.ts` `WALK_LEAF` (lines ~467 and ~551): cut per-sheet value steps to ±2.5 % (now reads about ±8 %); add per-sheet roughness offset ±0.06; add two-octave hammer noise to the normal (amplitude 0.035 and 0.012 at 9 cm and 2 cm wavelength, world space); seams 1.5 mm, 12 % darker, roughness +0.2.
  2. `src/walk/render/illumination.ts` `FINISH`: metalness 1.0; roughness as the table; add `roughnessMap`-free variation through `WALK_ROUGH_MIN/MAX` (already kept by the clone). Curvature wear: where the geometric normal changes fast (`fwidth(normal)`), roughness toward 0.16 and value +6 %.
  3. `src/walk/render/interior-env.ts` `interiorLevel`: widen the range so a tilted surface finds a gradient: floor 0.05, wall 0.56, ceiling 0.22, plateau narrowed to |el| < 22°. Still a function of elevation only. Do not add any azimuth term, spot or band.
  4. Outside the even-room boxes only: let Holy Place gold see the lamp term of P1-4.
- Re-bake: no.
- Accept: gold patch std ≥ 6 at tabernacle 7, 8 and temple 6, 7, 9 (now 8 on walls only because of the checkerboard; measure after the checker is removed); lampstand base mid-tone in #C8962E to #D9AE4A (now #63380E shadow with cream arms); no clip; evenness gate still passes; `ark-gold.test.ts` passes. Screenshot: no visible checkerboard at 1440x900; lampstand reads as polished metal.

**P1-4. Holy Place lamps light nothing; contrast gate fails (6 stops).**
- What: `cr-desk-tabernacle-08` std 0.079, `cr-desk-temple-07` 0.076, `wk-phone-tabernacle-07` 0.078, `wk-phone-tabernacle-08` 0.058, `wk-phone-temple-07` 0.071. Seven flames burn and the wall behind them is unchanged.
- Target: the Holy Place is a lamp-lit room. Wall and floor within 3 cubits of a lampstand 25 to 40 % brighter than the far wall, falling off smoothly; furniture has a lit side and a shade side (ratio about 1.6:1); a soft contact shadow under tables and altar.
- Code: `chunks.ts`: a `WALK_LAMP` term, up to 10 warm point sources (#FFD9A0, inverse-square with a 0.4-cubit floor, diffuse plus GGX specular), positions from the lampstand anchors in `src/walk/main.ts` (tabernacle) and `src/walk/temple-main.ts` (ten lampstands). **The term is multiplied by `(1 - evenIn)` and by a hard zone test so it is exactly 0 inside the Most Holy Place and oracle boxes and cannot cross the veil.** No `THREE.Light` object is added.
- Re-bake: no.
- Accept: all five stops std ≥ 0.10; evenness gate unchanged within ±0.5 of P1-1's numbers; new unit test "lamp term is zero inside the oracle and Most Holy Place boxes" (mutation-checked); `walk-light-quality.test.ts` church-rule tests pass. Screenshot: no lamp light on or through the veil at tabernacle 9, 10 and temple 8, 9.

**P1-5. Brightness gate fails (3 stops).**
- What: `cr-desk-temple-08` mean 0.29, `wk-phone-temple-08` 0.27, `wk-phone-tabernacle-10` 0.29.
- Target: mean 0.33 to 0.42.
- Code: `src/walk/temple-main.ts:53` hekhal `ev` 0.1 to 0.3 (after P1-4; lower again if temple 6, 7 exceed mean 0.55). Tabernacle 10 phone: `src/walk/tour-framing.ts` `PORTRAIT.tabernacle[10]`, pull back so the gold side walls take at least 30 % of the frame width and the floor 20 % of the height; the veil must not fill the frame.
- Re-bake: no.
- Accept: three stops mean ≥ 0.33; no other stop drops below 0.32.

**P1-6. `wk-phone-tabernacle-08` framing and `wk-phone-nehemiah-10` contrast.**
- What: tabernacle 8 phone is a table against one flat wall (std 0.058). Nehemiah 10 phone is half sand, crowd a thin line, a black box on the sand (std 0.081).
- Target tabernacle 8: table of showbread 45 to 55 % of frame height, centred a little above the middle; the veil edge in the right 15 to 20 % of the width; the floor and silver sockets across the bottom quarter; the lampstand glow reaching in from the left.
- Target nehemiah 10: camera 2 m above the ground, 25 m from the front of the crowd, temple and platform in the upper half, sky 25 %, sand no more than 20 % of the frame. Remove the black box.
- Code: `tour-framing.ts` `PORTRAIT` (tabernacle 8 now `{x:-8,z:-4.2,y:2.6}`; add nehemiah 10); `src/walk/nehemiah-tour.ts` stop 10; the box is a prop in `src/walk/nehemiah-works.ts` or `nehemiah.ts`.
- Re-bake: no.
- Accept: both std ≥ 0.10; `walk-framing.test.ts` passes (camera outside every collider, subject ≥ 35 %).

**P1-7. Ark interior: salmon floor, pink tiled walls, washed-out wall panels, uncaptured pass 4.**
- What: ark 3 to 13. Floor #A66047 with a plaid moiré; walls are pink squares with one knot repeated (ark 5 wall #724D3A but reads as bathroom tile); pale near-white wall bays at 8 to 13; cargo is cream voxels at 10, 13 (pre-pass-4).
- Target: the table above. Floor and wall hue 25° to 35°, saturation ≤ 40 %; planks run fore-aft, 1 cubit wide, random butt joints, pitch-dark seams (Gen 6:14); no pixel-regular lattice at any distance; wall bays never brighter than the floor mean +15 %; sacks, bales and straw visible at 10 and 13.
- Code: `src/walk/ark.ts` deck and stall materials (albedo and the `WALK_TIMBER` call), `chunks.ts` `WALK_TIMBER` and `USE_HULL` (HULL_PITCH_K 0.88); moiré: procedural grain must be band-limited with `fwidth` (fade the grain term when its period is under 2 px); `src/walk/ark-main.ts:45` decks `ev` 1.2 and `illumination.ts` ark interior floor: lower the floor until the pale bays hold detail.
- Re-bake: no for material work. Yes (ark and ark storm) if the inner skin geometry changed in pass 4 without one; check `data-lightmap` is not `mismatch` first.
- Accept: capture pass 4 first (work item 0) and record: floor patch `(.3,.75,.7,.98)` of ark 3 in #7E6244 to #94744E (now #A66047); ark 5 wall patch `(.45,.15,.95,.32)` in #5A4632 to #7A6248 with no repeating knot; brightness gate holds for all 30 ark stops (ark 2 was the darkest at 0.30). Screenshot: no pink, no plaid, no white bays.

**P1-8. Ark 11 to 13 ceiling planks.**
- What: grey panels with white streaks at three scales, some skewed (ark 11, 12, 13 both sizes).
- Target: deck-head planks fore-aft, 1 cubit wide, same world-space scale as the floor, #5E4A36, roughness ≥ 0.85, no white.
- Code: `src/walk/ark.ts` roof and upper-deck ceiling panels (UVs per panel; switch to the world-space `WALK_TIMBER` path used by the floor).
- Re-bake: no (material and UV only).
- Accept: ceiling patch `(.2,.02,.8,.12)` of ark 11: std ≤ 14 per channel (now 23 to 25), mean in #54422F to #6A543C. Screenshot: one plank scale from 11 through 13.

**P1-9. Palace pillars carry blocky light; shields, cups and throne are not gold or ivory.**
- What: palace 3 to 6: stair-stepped dark patches on every cedar pillar; shields are straw discs (#9B7E6B, std 34 to 53: noise, not metal); cups are yellow tumblers; throne and steps cream (#A07E62), lions are melted lumps (9, 10).
- Target: pillars smooth cedar with soft vertical shading; 200 large shields and 300 bucklers of beaten gold (1 Kgs 10:16-17) per the furniture row, each with a boss and rim that catch light; cups gold; throne ivory overlaid with gold (1 Kgs 10:18), lions gold and legible as lions at palace 10.
- Code: pillars: `src/walk/render/lightmap.ts` chart density for curved strips (raise the pillar texel density ×2 and dilate chart borders 2 texels); shields and cups: `src/walk/palace.ts:413` gold material (it has `WALK_AUTHORED_ENV`; add `WALK_LEAF` hammering and the roughness range); throne: `src/walk/palace-throne.ts` (check `/models/walks-b/lion.glb` actually loads in capture mode; the shots look like the coded placeholder); ivory albedo per the table.
- Re-bake: **yes, palace** (pillar charts).
- Accept: no pillar texel step visible at 1440x900; shield patch mean in #C8962E to #D9AE4A with std 10 to 25; throne back patch in #D8C9A4 to #E6D9B8 with gold trim visible; `palace-shield-mounts.test.ts` passes; brightness gate holds.

**P1-10. Cherubim (temple 10, both mercy seats).**
- What: temple 10: two hooded robed columns with a ball head and comb wings; the phone shot shows only wings and wall. Mercy-seat cherubim (tabernacle 11) are thin fronds.
- Target: 1 Kgs 6:23-28 and 2 Chr 3:13: 10 cubits high, each wing 5 cubits, outer tips on the walls, inner tips touching, standing, facing the nave. Sculpted body with layered feathers in three rows, built in code or a CC0/CC-BY sculpt; statue gold finish. Mercy seat (Ex 25:18-20): two hammered figures facing each other, faces toward the cover, wings spread above it. Phone pose shows both figures whole.
- Code: `src/structures/cherub.ts`, `src/structures/temple-parts.ts` `buildStandingCherub`, `src/structures/ark-chest.ts`; `PORTRAIT.temple[10]`.
- Re-bake: no (keep them `userData.dynamic`).
- Accept: evenness gate passes (regions already avoid the figures; re-check the regions still sit on wall). Add `wk-phone-temple-10.png` and `wk-phone-tabernacle-11.png` wall regions to the gate. Screenshot: figures read as winged figures at phone size; no light on or around them.

**P1-11. The Sea's oxen and the ark chest panels.**
- What: temple 4: twelve pale blobs. Tabernacle 11: chest panels are brown suede (#835B32) inside pale rails; the chest must be one gold (Ex 25:11).
- Target: oxen: reuse the twelve bronze oxen merged for the temple game (b6ca946, 52419d3: head, horns, legs, tail, three to each quarter, hindquarters inward, 1 Kgs 7:25) in cast bronze. Chest: recess no darker than #A87C2A; panels separate by relief shadow, not by colour.
- Code: `src/walk/temple.ts` / `src/structures/temple-parts.ts` `buildSea`; `illumination.ts` `applyArkGold` (`recess` uses the `floor` finish; use `carved`).
- Re-bake: no if the oxen are dynamic.
- Accept: `ark-gold.test.ts` passes; panel patch `(.47,.67,.62,.80)` of tabernacle 11 mean ≥ #A87C2A; oxen legible as oxen at temple 4 on both sizes.

**P1-12. Nehemiah 6 procession and the dedication crowds.**
- What: nehemiah 6: three files of near-identical brown men (#53514A) in a tight column. Nehemiah 11: one tan. Nehemiah 13 and 1: flat cut-out figures.
- Target (Neh 12:31-42): loose ranks of three, 1.2 to 1.8 m apart along the wall, ±0.35 m sideways, priests with trumpets in white linen at the head, singers with cymbals, harps and lyres behind, leaders after. At least six robe colours (linen #E4DCC8, wool #B9A98A, ochre #B5893F, madder #8E4A38, indigo #3F4F6E, olive #6E6B45), varied head coverings, at least four body variants, no two neighbours identical. Camera at 6 three-quarter front so faces read; column 40 to 60 % of frame width. Full-detail figures within 40 m of any stop.
- Code: `src/walk/nehemiah-main.ts`, `src/walk/rig-crowd.ts` (tint, separation, LOD distance), `src/walk/nehemiah-tour.ts` stop 6.
- Re-bake: no.
- Accept: in the stop-6 figure patch, hue histogram has at least 5 bins (30° wide) each over 8 % of figure pixels (now 1); "task poses never tear the body" and the pairwise-separation tests pass. Screenshot: no clone pairs side by side; no cut-outs at 1, 11, 13.

**P1-13. Nehemiah temple massing.**
- What: nehemiah 0, 10, 13: a stepped tower with brown stripes and black slits; a slab floats in the air at 13 (right edge).
- Target: the rebuilt house of Ezra 6:3-4: 60 cubits wide, 60 high, three courses of great stones to one of timber (timber course no taller than a quarter of a stone course, tone within 15 % of the stone), plain ashlar, a porch front, recessed lit window reveals, flat roof with parapet, altar in the court. Modest beside Solomon's. No floating geometry.
- Code: `src/walk/nehemiah.ts` temple block (near lines 769 to 790 and 1577 to 1610), `massingParts` shells.
- Re-bake: **yes, nehemiah and nehemiah dedication.**
- Accept: black pixels (luma < 20) on the facade patch of nehemiah 13: 0 %; `walk-masonry-shells.test.ts` passes; brightness gate holds. Screenshot: reads as a stone temple, not an office block.

**P1-14. Ark animals that are still low-poly.**
- What: ark 2 (black chimpanzees, two grey lumps in the foreground), ark 5 (untextured elephant), ark 12, 13 (geese, red birds, emus).
- Target: the standard of the zebu, camel and deer already in the walk.
- Code: `src/walk/ark-animals-data.ts`, `ark-animals.ts`; credits in `ark-animals-credits.ts`.
- Re-bake: no.
- Accept: no flat-shaded untextured animal within 15 m of any ark stop; `ark-animals.test.ts` passes. If no CC0/CC-BY model exists for a species, move that species out of stop view rather than ship the placeholder. (Needs downloads: outside this spec's implementer unless the coordinator clears the sources.)

### P2

| # | Stop | What | Target | Code | Re-bake | Accept |
|---|---|---|---|---|---|---|
| P2-1 | tabernacle 7 to 11 | Silver sockets are grey concrete blocks with gaps | Two per board, contiguous, silver per the table (Ex 26:19) | `src/walk/tabernacle.ts` sockets, `main.ts:82` | with tabernacle bake | sockets read as metal, no gaps wider than 2 cm |
| P2-2 | tabernacle 7, 9 | Veil-hem red tint on the floor | None. In r5 at 7 the floor under the hem is #836D55 against #8A7460 mid-floor: no tint seen | tent floor shader (round 5) | only if the check fails | R/G of a clean strip under the hem within 5 % of mid-floor at 7 and 9 |
| P2-3 | tabernacle 10 | Black saw-tooth at the ceiling curtain corner | Lit cloth edge | `tabernacle.ts` ceiling curtain, back faces | with bake | 0 % black in the top-right 10 % of the frame |
| P2-4 | tabernacle 3, 4 | Bronze altar is crumpled foil; no grate | Cast bronze per the table, normal strength halved, grate visible halfway up (Ex 27:4-5) | `library/materials.ts` `castBronze`, `tabernacle.ts` | no | patch std ≤ 20 |
| P2-5 | tabernacle 0 to 3 | Mountain backdrop has a stair-stepped edge | Smooth ridge line | `render/farcards.ts` (alpha edge filtering) | no | no step over 2 px at 1440x900 |
| P2-6 | tabernacle 5, 6 | Stop 5 is a bowl in an empty yard with shadows that have no caster; 6 cuts the laver at the corner | 5: laver with a priest washing (Ex 30:19), tent in the background; 6: laver out of frame or whole | `tour.ts` stops 5, 6 | no | laver whole or absent at 6 |
| P2-7 | temple 5 | Lumpy shadow on the porch wall reads as a creature | Clean pillar shadow or none | sun angle for stop 5 or capital shadow caster, `temple.ts` | no | no silhouette on the wall |
| P2-8 | temple 5 to 9 | Door leaves have salmon-pink frames | Gold over carved wood (1 Kgs 6:31-35) | `temple.ts` door materials | no | frame colour in the gold-leaf range |
| P2-9 | temple 7 | Tables bare; wall carving reads as scratches | Bread on the table; carved cherubim, palms and open flowers as shallow relief (1 Kgs 6:29) | `temple.ts`, `structures/relief-data.ts`, `textures.ts` | no | relief legible at 1440x900 |
| P2-10 | temple 1 to 3 | Altar reads as carpet; Jachin and Boaz spotted like leopard | Cast bronze per the table | `castBronze` patina contrast | no | patina value swing ≤ 12 % |
| P2-11 | temple 0, 12; palace 0; nehemiah 0, 4, 7, 12 | A blue band at the horizon reads as sea; stripes at nehemiah 12 | Warm haze #D8CDB8 fading into sky, no band | `render/sky.ts`, `farcards.ts` | no | no horizontal edge over 8 luma between adjacent 4 px rows in the horizon strip |
| P2-12 | temple 0, 11, 12; nehemiah 0 | Bare dunes and plain box houses | Terraces, olive trees, paths; houses with doors, roof parapets, varied heights | `temple-setting.ts`, `jerusalem-*.ts` | nehemiah with its bake | reads as a hill city |
| P2-13 | palace 2, 3, 11, 12 | 2: white sun wash top right; 3: a head in the corner; 11: gate pier and a blank marble slab fill the frame; 12: dune buries the stair foot | 2: sky holds detail; 3: no figure within 2 m of the camera; 11: the court seen through the gate; 12: stair foot on paving | `palace-tour.ts`, `render/sky.ts` sun bloom, `palace.ts` terrain | palace bake covers 12 | each visible fault gone |
| P2-14 | palace 8 to 10 | Throne hall wall is red patterned wallpaper with moiré; porch view grey | Cedar panelling floor to rafters (1 Kgs 7:7) | `palace.ts` throne hall wall material | no | wall in the cedar range, no moiré at phone size |
| P2-15 | nehemiah 1, 2, 3, 5, 8, 12 | 1: cut-out scaffold workers; 2: hard white sun disc, brown slabs on the ground; 3: empty foreground; 5: dark blob with no caster; 8: nobody, a seam line across the paving; 12: blue-grey wall walk | Feathered sun; props textured or removed; people at 3 and 8; wall walk in the stone range | `nehemiah-works.ts`, `nehemiah-tour.ts`, `sky.ts` | with nehemiah bake | each visible fault gone |
| P2-16 | ark 0, 14 | Pale detached foliage balls bottom left (0); white sun wash top left (14) | Trees with attached crowns; sky holds detail | `walk-woodland.ts`, `library/trees.ts`, `sky.ts` | no | faults gone; new phone poses show the whole ark |
| P2-17 | ark 5 to 8, 10 | Grain runs across the posts | Along the post | `ark.ts` post UVs | no | grain vertical |
| P2-18 | all | Review captures were 390x844 and one browser per size | Protocol in section 3 | `scripts/zz-audit.mjs` | no | 4 sets of 67 |

### P3

- Temple 11: a dark object in the gap between the side-chamber roofs; the altar cut by the left edge.
- Temple 4: no water visible in the Sea from stop 4.
- Tabernacle 1: a figure's shadow with no figure, bottom left on phone.
- Ark 9: Noah's family repeat bodies and robes.
- Palace 1, 7: walkers stand shoulder to shoulder.
- Ark storm and nehemiah dedication variants have never been captured for review; capture them in round 6.

---

## 2. Ordered work list (one commit each; `set -o pipefail; npm run build` before every commit)

0. **Baseline.** Run the section 3 protocol on the untouched branch into `walks-r6/base/`. Run both gates. Record every "before" number named above in the commit message of the fix that uses it. No code change.
1. P1-1 AO clamp in the even rooms plus unit test. Gate: evenness.
2. P1-2 corner strip; add the region to the evenness script.
3. P1-3 gold: `WALK_LEAF` tone, seams, hammer normal, roughness variation; env range. Re-run 1 and 2.
4. P1-11 ark chest recess finish. `ark-gold.test.ts`.
5. P1-4 Holy Place lamp term plus the zero-in-oracle test. Re-run 1 to 3.
6. P1-5 hekhal exposure and tabernacle 10 phone pose. Brightness gate.
7. P1-6 tabernacle 8 and nehemiah 10 phone poses; remove the black box. `walk-framing.test.ts`.
8. P1-7 ark timber, moiré band-limit, wall bays, deck exposure. Brightness gate for ark.
9. P1-8 ark ceiling planks; P2-17 post grain.
10. P1-9 palace gold, cups, ivory, lion load check (materials only).
11. P1-9 pillar chart density; P2-13 palace 12 terrain. Then **re-bake palace**.
12. P1-12 procession and crowds; P2-15 people and props.
13. P1-13 nehemiah temple massing; P2-12 nehemiah houses. Then **re-bake nehemiah and nehemiah dedication**.
14. P2-1, P2-3 tabernacle sockets and ceiling corner; P1-2 if it needs the chart. Then **re-bake tabernacle**; check P2-2.
15. P1-10 cherubim and phone pose; add the two phone regions to the evenness script.
16. P1-11 oxen from the game builder.
17. P2-4, P2-8, P2-9, P2-10 bronze, door frames, relief, bread.
18. P2-5, P2-11, P2-16 far cards, horizon, sun bloom, trees.
19. P2-6, P2-7, P2-13, P2-14 poses and the throne hall wall.
20. P1-14 animals (only with cleared CC0/CC-BY sources and manifest rows).
21. Full capture (section 3), both gates, `npx tsc --noEmit -p .`, `npm run test:gallery`, `npm run test:games` (only the two freeze gates may fail). Write `ROUND6-REPORT.md` with a before/after table per item.

Bakes: `node scripts/bake-walk.mjs --walk <name> --url http://127.0.0.1:<port> [--variant storm|dedication]`, CPU, one at a time (pattern in `/Volumes/androidbuild/api-workers/bake-all.sh`). After each bake confirm `document.body.dataset.lightmap` is not `mismatch` and re-run both gates. **Re-bakes needed: palace, nehemiah, nehemiah dedication, tabernacle. Ark and ark storm only if `mismatch` or pass 4 changed baked geometry. Temple: none.**

---

## 3. Capture protocol for review

- Server: `VITE_SURFACE=gallery npx vite --port 8793 --strictPort` from the repo (not 8123).
- Script: `scripts/zz-audit.mjs`, changed only in its matrix and output folder: **both engines at both sizes**, `deviceScaleFactor: 2`:
  - `wk-phone` WebKit 375x812 `&tier=phone`
  - `cr-phone` Chrome (channel chrome, headless) 375x812 `&tier=phone`
  - `wk-desk` WebKit 1440x900
  - `cr-desk` Chrome 1440x900
- Stops: every stop of every walk: tabernacle 0 to 11, temple 0 to 12, ark 0 to 14, palace 0 to 12, nehemiah 0 to 13 (67 stops, 268 PNGs). URL `/<walk>.html?capture=1&stop=N`, wait for `body[data-capture=settled]` plus 2.5 s. Then the ark storm and nehemiah dedication variants at their stops into `variants/`.
- Log per shot: engine, walk, stop, `data-lightmap` value. Any `mismatch` or page error fails the run.
- Output: `/Users/pliu0036/offload-internal/world/shots/walks-r6/` (`base/` for work item 0, `final/` for work item 21, same file names).
- Gates on both folders: `python3 -I scripts/measure-brightness.py <dir>` and `python3 -I scripts/measure-mhp-evenness.py <dir>`; save as `brightness.txt` and `mhp-evenness.txt` beside the shots. The brightness script globs `*-*-*.png`, so it covers all four prefixes; the evenness regions were drawn for `cr-desk` and must be added for the other three prefixes at these two stops, not replaced.
- One suite at a time; do not run a bake and a capture together.

---

## 4. Rejected on sight in the review

1. Any brighter patch, band, pool, shaft or rim above, behind or around either ark or mercy seat, at any size or engine; any lamp light reaching the veil's far side.
2. Any failing line in `brightness.txt` or `mhp-evenness.txt`, or a threshold, region or stop list that was loosened.
3. Gold that reads as paint, plaster, wood or plastic: visible checkerboard sheets, cream lampstands, brown ark panels, straw shields.
4. Pink, salmon or plaid anywhere inside Noah's ark; white-streaked or mixed-scale ceiling planks.
5. Blocky or stair-stepped light on any pillar; any black or unlit surface.
6. Blob statues: oxen, lions or cherubim that cannot be named at phone size.
7. Clone crowds, cut-out figures, a single-colour procession.
8. A phone shot where the subject is cut by the frame, or the frame is mostly one wall, one floor or sand.
9. Floating geometry, props with no texture, shadows with no caster, a head or limb at the frame edge.
10. A "before" number that was not taken from the round-6 baseline scan, or a fix with no re-run of the previous fix's check.
11. Any AI-made texture, any asset without a licence row, any measured structure replaced by an imported mesh.
