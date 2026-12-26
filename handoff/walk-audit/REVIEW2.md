# World 1.0.0 walk-throughs: second review

Reviewed 2026-11-27. All 134 PNGs in `walk-final/` were viewed (67 stops, each as `wk-phone-*` and `cr-desk-*`), with before/after pairs and full-resolution crops for the church-rule and known-issue checks. No code was touched.

**Verdict: still not ready for testers.** The sanctuaries are much better lit and the church-rule breach is no longer visible, but the re-bake and the portrait framing introduced new P1 faults (black palace pillars, phone cameras inside walls), and most of the non-lighting findings from the first review are untouched.

## Counts

| Old findings (88) | Count |
|---|---|
| Fixed | 18 |
| Partly fixed | 31 |
| Still present | 36 |
| Cannot be judged (room no longer shown) | 3 |

| New findings (22) | Count |
|---|---|
| P0 | 0 |
| P1 | 10 |
| P2 | 12 |

## Limits of this review

- `walk-final/` has no `capture.log`, so nothing records which lightmap each stop used or whether the phone captures landed on the right stop.
- No capture shows a HUD or caption.
- No after image shows the inside of the temple Most Holy Place (see church rules).
- "Black %" is the share of pixels below 8/255 luminance at full resolution.

## Church rules

- **Depiction of God:** none in any of the 134 images.
- **Temple Most Holy Place glow (old P0):** not visible in any after image. Stop 10 no longer enters the room; it now stands in the Holy Place facing the open doors and the closed veil. **The room itself is not shown at any stop, so I cannot confirm that it is clean, only that no capture breaches the rule.** If the room can still be reached in the app, it needs its own capture.
- **Temple veil:** no smoke column or shaft at stops 5, 6, 8, 9, 10. Clean.
- **Tabernacle Most Holy Place (stop 11):** no beam, glow or halo. The walls carry a strong vertical gradient, darkest at the top (luminance about 41) and brightest just above the sockets (about 140), so a pale band sits on both walls at ark height. Measured, it is a floor-bounce gradient across the whole wall, not a pool above the ark, and I do not rate it a breach. It is close enough to the rule that it should be flattened (new finding 14).

## Known issues

| Known issue | State |
|---|---|
| Ark of the covenant reads orange-tan, not gold | Confirmed, tabernacle 11 on both platforms. Chest is matte peach-tan, mercy seat is brown-orange, only the cherubim and poles read as gold. The incense altar (tabernacle 9, 10; temple 8, 9, 10) has the same fault. |
| Noah's-ark stair stops 7, 9, 10 sparse | Confirmed. Stop 7: one small stack of boxes and jars, no animals. Stop 9: eight people, one or two small animals in the stalls. Stop 10: distant jars only. The black stair flight still dominates 7 and 10. |
| Temple Sea's oxen | Still wrong. Blobby toy shapes with snouts like anteaters, now in mirror chrome instead of flat copper. The Sea bowl above them is pure black. |

## 1. Old findings and verdicts

IDs follow the row order of each table in `walk-audit/REVIEW.md`.

### Tabernacle

| ID | Sev | Stop | Old finding | Verdict | Note |
|---|---|---|---|---|---|
| Tb1 | P1 | 11 | Most Holy Place wall band, black stripes, ring blotches | Partly fixed | Stripes and blotches gone. Strong top-to-bottom gradient and a dark corner strip remain. |
| Tb2 | P1 | 7-10 | Band and streaks on Holy Place walls | Fixed | Faint gradient only. |
| Tb3 | P1 | 7, 8 | Blown hot-spot on gold wall | Fixed | |
| Tb4 | P1 | 10, 7, 8 | Black ceiling, gaps between veil panels | Fixed | Ceiling curtain is lit and patterned. |
| Tb5 | P1 | 11 | Gold reads olive-khaki, dim room | Partly fixed | Walls are now yellow but matte, like painted plaster. Ark is orange-tan. |
| Tb6 | P1 | 5 | Camera inside a priest | Partly fixed | Desktop still has a hand and sleeve at the right edge. Phone is clean. |
| Tb7 | P1 | 3, 4 | Altar fire is only a flare sprite | Still present | Same flare at 3; glare on two rim corners and white spikes inside the altar at 4. |
| Tb8 | P2 | 5, 6 | Laver water flat and view-dependent | Partly fixed | Pale flat disc at 5, dark with a dot lattice at 6. |
| Tb9 | P2 | 4 | Court linen grey on the right | Still present | Also at 3, 5, 6. |
| Tb10 | P2 | 6 | Orange glow outside the tent wall | Fixed | |
| Tb11 | P2 | 0, 1 phone; 6 desktop | Framing | Partly fixed | Phone 1 good. Phone 0 centred but small. Laver still cut by the corner at 6 desktop. |
| Tb12 | P2 | 0-3 | Stepped flat mountain backdrop, sky specks | Still present | |
| Tb13 | P2 | 8 | Salmon-pink showbread | Fixed | Now brown. |
| Tb14 | P2 | 7-10 | Silver sockets are flat grey blocks | Still present | Also 11. |
| Tb15 | P2 | 2 | Four copies of one man | Fixed | One woman, one man, two goats. |

### Temple

| ID | Sev | Stop | Old finding | Verdict | Note |
|---|---|---|---|---|---|
| M1 | P0 | 10 | Warm pool of light above the ark | Fixed in the captures | The room is no longer shown; see church rules. |
| M2 | P1 | 5, 6, 8, 9 | Pale smoke column reads as a shaft at the veil | Fixed | |
| M3 | P1 | 10 | Upper third of Most Holy Place wall near-black | Cannot be judged | Room not shown. |
| M4 | P1 | 10 | Crude cherubim | Cannot be judged | Room not shown. The carved wings are visible only on the tabernacle mercy seat. |
| M5 | P1 | 10 | Room is one sepia tone | Cannot be judged | Room not shown. |
| M6 | P1 | 7 | Crushed blacks, bare tables | Fixed | Well lit. Only the nearest table carries bread. |
| M7 | P1 | 5 | Blown highlight on door, black interior | Partly fixed | Interior visible. A small blown patch remains at the top of the left leaf and a black strip above the lintel. |
| M8 | P1 | 1, 2, 3 | Altar is an untextured block | Partly fixed | Textured, but it reads as cork board, not bronze, with a pure black band round it. |
| M9 | P1 | 3 | Camera behind a head, altar top hidden | Partly fixed | Altar top and fire visible. A black pillar now fills the left third on desktop. |
| M10 | P1 | 0, 11, 12 | Beige box buildings, bare dunes | Still present | |
| M11 | P1 | 4 | Oxen are blobby toys | Still present | Now chrome. |
| M12 | P2 | 0, 11 | Sky stripes at the horizon | Still present | |
| M13 | P2 | 0 | Saw-tooth triangles at platform base | Partly fixed | Base is clean. Pale faceted triangles remain on the slope right of the platform. |
| M14 | P2 | 11, 12 | Stray white quads, black specks | Partly fixed | One white spot remains low on the wall at 12. |
| M15 | P2 | 11, 12 | Side-chamber roofs differ between stops | Still present | Brown at 11, dark grey at 12. |
| M16 | P2 | 5 vs 6, 8, 9 | Veil colour changes | Fixed | Navy at every stop. |
| M17 | P2 | 6, 8 | Texel mosaic, blown floor pools | Partly fixed | Pools gone. Speckled noise patch on the floor at 6 (left) and 8 (foreground). |
| M18 | P2 | 6 | Plain grey table | Fixed | Now the same copper-pink as the other furniture (new finding 9). |
| M19 | P2 | 1, 2 | Jachin and Boaz gunmetal black | Still present | Pure black at 1, 2, 3, 11. |
| M20 | P2 | 9 | Camera tilts up at dark cloth | Fixed | |
| M21 | P2 | 4 | Sea shows no water | Partly fixed | Water visible from above at 11. At 4 the bowl is a black mass. |
| M22 | P2 | 0, 11 phone | Temple small and cut off | Partly fixed | No longer cut off, still small. |

### Ark

| ID | Sev | Stop | Old finding | Verdict | Note |
|---|---|---|---|---|---|
| A1 | P1 | 7, 10 | Stair flight near-black | Still present | 27-34% black on both platforms. Stair openings at 8, 9, 11, 13 are black rectangles too. |
| A2 | P1 | 4, 6, 8, 9, 11, 14, 0, 3 | Few or no animals | Partly fixed | 3-6, 8, 12, 13 are populated. 9, 10, 11 sparse. No animals outside at 0 and 14. |
| A3 | P1 | 3, 4, 9, 10 | Hull walls flat grey, stepped edge | Partly fixed | Wood texture now, with an obvious repeating knot. Far walls wash out to pale grey. |
| A4 | P1 | 3 | Camera behind a partition | Fixed | But the view is now an empty aisle (new finding 16). |
| A5 | P1 | 1, 2 | Black band at hull base, black door hardware | Still present | |
| A6 | P1 | 13; 0, 14 desktop | Blown whites | Partly fixed | Skylight bloom gone at 13. Sun wash at upper left remains at 0 and 14 desktop. |
| A7 | P2 | 3-6 vs 7, 8 | Post colour differs by deck | Fixed | |
| A8 | P2 | 3-6, 8, 9 | Moire on floors and walls | Partly fixed | A regular dot lattice shows in the floor sheen. |
| A9 | P2 | 11, 12, 13 | Ceiling planks tile at different scales | Still present | White-streaked panels at several scales, visible seams. |
| A10 | P2 | 0 desktop | Tree with black trunk, detached foliage | Still present | |
| A11 | P2 | 14 | Ground banding rings, hard edge | Partly fixed | Rings gone. Purple-brown blotches remain at 0 and 14. |
| A12 | P2 | 9 | Noah's family is copies, slightly green | Partly fixed | Green tint gone, faces realistic. Still three identical women and near-identical men. |
| A13 | P2 | 5, 6 | Posts stand inside troughs | Still present | |
| A14 | P2 | 3, 4, 9, 11 | Ceiling crushed to a black band | Partly fixed | Fixed on desktop. Phone 5, 8, 11 still show black bands at the top. |
| A15 | P2 | 0, 14 phone | Ark cut off | Fixed | Whole ark in frame, but small. |

### Palace

| ID | Sev | Stop | Old finding | Verdict | Note |
|---|---|---|---|---|---|
| P1 | P1 | 7, 8 | Throne hall crushed black | Partly fixed | 7 is now a lit exterior. 8 is still 38% black. |
| P2 | P1 | 1, 2 | Grey faceless mannequins | Fixed | Realistic figures. |
| P3 | P1 | 1 | Doorway is a black hole with floating discs | Still present | |
| P4 | P1 | 11 | Camera pressed against a parapet | Still present | |
| P5 | P1 | 6 | Tabletop fills frame, grey panel, light leak | Partly fixed | Table and leak gone. Grey panels remain at upper left. |
| P6 | P1 | 9, 10 | Throne has masonry texture, blobby lions | Partly fixed | Throne panels plain now. Lions still blobby (new finding 15). |
| P7 | P2 | 9 phone | Beam covers the top of the frame | Still present | Now at phone 10. Phone 9 shows a different, dark view (new finding 4). |
| P8 | P2 | 3, 4, 5 | Faceted pillars, blotches, glowing windows | Still present | Windows still glow white. Pillars are now pure black (new finding 1). |
| P9 | P2 | 4 | Grey beam, tilted confusing framing | Still present | |
| P10 | P2 | 5 | Lower half crushed dark | Still present | Worse, because of the black pillars. |
| P11 | P2 | 12 | Dune buries the stairs, green cylinder | Partly fixed | Cylinder is now neutral. Dune still buries the stair foot. |
| P12 | P2 | 0 | Low-poly trees, tree through wall, stripes | Partly fixed | Trees now match the other walks. Horizon stripes remain. |
| P13 | P2 | 6 | Ring banding on floor | Fixed | |
| P14 | P2 | 7 | Lions glow in the dark hall | Still present | Now at 8: throne and lions glow in a black room. |
| P15 | P2 | 2 phone | Frame is almost all blank wall | Still present | Now mostly blurred cliff face. |

### Nehemiah

| ID | Sev | Stop | Old finding | Verdict | Note |
|---|---|---|---|---|---|
| N1 | P1 | 1, 2, 3, 9, 10, 11, 13 | Faceless mannequins, leaning workers | Partly fixed | Realistic at 1 (foreground), 3, 4, 11. Still low-poly or broken at 1 (scaffold), 2, 6, 9, 13 (new finding 8). |
| N2 | P1 | 13 | Black rectangles on temple facade | Still present | Also 1 and phone 2. |
| N3 | P1 | 13 phone | Smeared shadow blobs | Fixed | Not visible; the phone view is now much further back. |
| N4 | P1 | 3 | Black table and beams in foreground | Partly fixed | Desktop clean. Phone still has black beams at lower left. |
| N5 | P1 | 6, 8 | Walls end in mid-air, floating merlons | Still present | |
| N6 | P1 | 0, 10, 13 | Temple reads as a striped modern block | Still present | |
| N7 | P2 | 0, 4, 7, 12 | Sky stripes | Still present | |
| N8 | P2 | 6, 7, 12 | Blue-grey shadow on the wall-walk | Still present | |
| N9 | P2 | 2 | Sun halo, dark shadows, brown slabs | Partly fixed | Halo gone. Brown slabs and dense shadow remain. |
| N10 | P2 | 1, 12 | Flat white sheep | Still present | |
| N11 | P2 | 5, 6 | Blurred, stretched texture on a tower face | Still present | |
| N12 | P2 | 9 | Pixelated dark patch, bush in gate | Still present | |
| N13 | P2 | 10, 11 | Half the frame is empty sand | Still present | Phone 11 is 55% blank sand. |
| N14 | P2 | 12 | Dedication stop is empty | Partly fixed | Two figures on the wall, not a procession. |
| N15 | P2 | 3, 7 | Trees clip a house and the wall | Still present | At 3. |
| N16 | P2 | 4 | Untextured poles, dark slab on the walk | Still present | |
| N17 | P2 | 11 | Hard line between paving and ground | Still present | |

### Across all walks

| ID | Sev | Old finding | Verdict | Note |
|---|---|---|---|---|
| X1 | P1 | Log does not record the lightmap per stop | Still present | `walk-final/` has no log at all. |
| X2 | P1 | Phone uses the landscape camera | Partly fixed | Portrait framing exists but overshoots and has no collision check (new findings 2, 3). |
| X3 | P2 | No HUD in any capture | Still present | |
| X4 | P2 | Two visual styles | Partly fixed | People are closer. Animals and several nehemiah crowds are still low-poly. |

## 2. New findings

| # | Sev | Walk | Stop | Platform | What is wrong | Likely three.js cause |
|---|---|---|---|---|---|---|
| 1 | P1 | Palace | 3, 4, 5, 6 | Both | Every cedar pillar in the House of the Forest of Lebanon is pure black, as are the tables and gallery rails. 61% of the frame is black at 3 and 6. The first review had them lit. | The re-bake left these meshes with a black or missing lightmap (`uv2` absent or lightmap texel at zero), or the material is `metalness` 1 with no `envMap`. |
| 2 | P1 | Temple, Palace | Temple 2, 4; Palace 2, 3 | Phone | Camera is inside or against a wall. Temple 2 and palace 3 show only blank masonry; temple 4 never shows the Sea; palace 2 is a blurred cliff. | Portrait framing dollies the camera back along the view axis with no collision test against scene geometry. |
| 3 | P1 | Palace, Nehemiah, Ark, Temple | Palace 0, 1; Nehemiah 0, 1, 2, 13; Ark 0, 14; Temple 0 | Phone | Subject is a tiny shape with half or more of the frame empty ground or sky. At nehemiah 0 the city is a grey smudge in haze. | Portrait pull-back factor too large; distance scaled by full aspect ratio instead of fitting the subject's bounding box, and it pushes the subject into the fog range. |
| 4 | P1 | Palace | 9, 12 | Phone | Phone 9 shows the throne hall dark (62% black) where desktop 9 is fully lit. Phone 12 shows the dark throne hall, not the outside stair that desktop 12 shows. | Throne-hall lighting is switched by stop state and the phone captured before, or instead of, the switch; or the stop index is wrong on WebKit. With no capture log I cannot tell app from harness. |
| 5 | P1 | Temple | 9, 10 | Both | No stop shows the Most Holy Place any more. Stops 9 and 10 are near-identical views of the veil. The ark, the cherubim and the wall fixes cannot be seen or reviewed. | Stop 10's camera target was moved in front of the veil. Either restore a clean inner stop or make 9 and 10 distinct. |
| 6 | P1 | Ark | 3, 4, 9, 10, 11, 13 | Both | The centre aisle floor is a white-silver sheen with no wood visible, while the same floor is orange wood at 8 and 12. | Floor `roughness` too low with a bright `envMap`, or an over-bright lightmap on the aisle island; state differs per deck. |
| 7 | P1 | Ark | 2, 3, 4, 5, 6, 8, 12 | Both | Most animals are flat-shaded low-poly models, many near-black (deer, bison, elephants, bears, emus), standing beside realistic oxen, camel and goats. | Placeholder low-poly meshes with `flatShading` and dark vertex colours; no texture maps. |
| 8 | P1 | Nehemiah | 1, 2, 6, 13 | Both; 6 worst on phone | Workers and the wall procession have realistic heads on shattered bodies: loose shards, brown boxes for hands or loads. At phone 6 the camera sits inside the procession and these fill the frame. | Decimated or badly skinned crowd LOD; instanced props parented to the wrong bone. Portrait camera at 6 collides with the crowd. |
| 9 | P1 | Temple, Tabernacle | Temple 5-10; Tabernacle 9, 10 | Both | Gold furniture is not gold. Temple lampstands, tables and incense altar are copper-pink; the tabernacle incense altar is orange-tan like the ark; the tabernacle table is pale cream. Wall gold is matte beige. | Several different "gold" materials with different albedo; `metalness` low or no interior `envMap`, so the albedo shows as paint. |
| 10 | P1 | Temple | 0, 4, 12 | Both | The Sea bowl and the whole inner-court wall are pure black. At 4 the bowl is a black hole over the oxen. | Bronze material with `metalness` 1, dark albedo and no `envMap` outdoors; or missing lightmap on these meshes. |
| 11 | P2 | Temple | 1, 3, 7 | Both | Altar flames are smooth pale cones, like cartoon spikes. | Cone meshes with an unlit gradient material instead of animated flame cards. |
| 12 | P2 | Temple | 8, 10 | Both; clearest on phone 10 | A dark smudge lies on the floor in the centre aisle in front of the incense altar. | Baked shadow from a caster that was removed or hidden at bake time; or low-resolution lightmap island. |
| 13 | P2 | Tabernacle | 1, 5, 6 | Both | Guy ropes are bowed curves, not taut lines. Large shadows fall across the court from casters that are not in view. | Rope built as a sagging curve; an off-screen or invisible mesh with `castShadow` on. |
| 14 | P2 | Tabernacle | 11 | Both | Walls fade from dark at the top to a pale band at ark height. Not a breach, but it is the kind of patch the church rule is about. The cherubim are small and their wings read as palm fronds. | Single low fill light baked into the lightmap; flatten with an even ambient term. Cherub scale and wing mesh. |
| 15 | P2 | Palace | 9, 10 | Both | Throne and lions are mirror chrome-white, stair risers pure black, and the back wall is one small tile pattern repeated edge to edge. | High `envMapIntensity` on a white metal; risers missing lightmap; texture repeat too high. |
| 16 | P2 | Ark | 3, 4; phone 3, 5, 6 | Both | Stops 3 and 4 are near-identical empty aisles. On phone, 3, 5 and 6 show floor and ceiling and miss the animals that desktop shows. | Camera look-at down the aisle; portrait framing not aimed at the stalls. |
| 17 | P2 | Ark | 8, 12 | Phone | Camera stands on the open stair hatch; black treads fill the bottom of the frame. | Portrait pull-back moves the camera over the stair opening. |
| 18 | P2 | Temple | 12 | Phone | The near end wall is a smooth gradient with no masonry, while desktop shows blocks. | Texture stretched at a grazing angle, or a lower LOD or mip chosen on WebKit. |
| 19 | P2 | Nehemiah | 2, 13 | Both | The sun is a small hard white disc. The dune in shadow at 13 is charcoal grey. | Sun sprite with no glow falloff; shadow darkness too high on terrain. |
| 20 | P2 | Palace | 2 | Desktop | Camera is pressed against a parapet that fills the lower-left half; the cliff face is a stretched blur. | Camera stop position; terrain UVs stretched on steep faces (needs triplanar mapping). |
| 21 | P2 | Tabernacle, Temple | Tabernacle 7, 9, 10; Temple 8, 9, 10 | Both | Veil texture is blurry and the cherub motifs are small squiggles. | Low-resolution veil texture, no anisotropic filtering. |
| 22 | P2 | Nehemiah | 11 | Both | The crowd is realistic but every figure is the same tan, in a few repeated poses. | Instanced crowd with no colour or pose variation. |

## 3. Top 8 fixes, ranked

1. **Palace hall pillars.** Restore lighting on the cedar pillars, tables and rails at stops 3-6 (new 1). This is a regression and the worst-looking walk now.
2. **Phone framing.** Add a collision test and a subject-fit limit to the portrait pull-back, then re-capture with a log of stop name and lightmap; sort out palace 9 and 12 on phone (new 2, 3, 4, 17; X1, X2).
3. **Ark stairs and floor.** Light the stair flights and hatches, and remove the white sheen from the aisle floor (A1; new 6).
4. **Gold.** One gold material with an interior environment map for the ark of the covenant, both incense altars, the temple lampstands and tables, and the sanctuary walls (known issue; Tb5; new 9).
5. **Temple bronze.** Give the Sea, Jachin and Boaz, the altar band and the court wall a lit bronze, and replace the twelve oxen with a proper model (known issue; M11, M19; new 10).
6. **Figures and animals.** Repair the broken nehemiah workers and procession, replace the low-poly ark animals, and populate ark stops 7, 9 and 10 (known issue; N1, A2; new 7, 8).
7. **Temple Most Holy Place.** Decide whether it is shown. If yes, add a clean stop and capture it for a church-rule check; if no, make stops 9 and 10 different (new 5; M1, M3-M5). Flatten the tabernacle stop 11 wall gradient at the same time (new 14).
8. **Remaining dark and placeholder set pieces.** Palace throne hall at stop 8 and the black doorway at stop 1; nehemiah temple block with black rectangles and the walls that end in mid-air; temple neighbouring box buildings (P1, P3, N2, N5, N6, M10).
