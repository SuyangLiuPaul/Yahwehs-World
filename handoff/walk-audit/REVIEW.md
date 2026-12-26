# World 1.0.0 walk-through lighting and look review

Reviewed 2026-11-26. All 134 PNGs viewed (67 stops, each as `wk-phone-*` and `cr-desk-*`), with crops of the originals for the church-rule and known-issue checks. No code was touched.

**Verdict: not ready for testers.** One church-rule breach (temple Most Holy Place), and the look is far from world-class in every walk: crushed interiors, placeholder surfaces and figures, and several stops where the camera looks at nothing.

Totals: **P0 1, P1 37, P2 50** (88 findings).

## Limits of this review

- `capture.log` holds only `<platform> <walk> <stop> ready` lines. It does not name a lightmap for any stop, so which lightmap each stop used could not be checked.
- No capture shows any HUD or caption, so HUD/text overlap is untested.
- "Black %" figures are the share of pixels below 8/255 luminance in the downscaled image.

## Known issues: still present?

| Known issue | Status |
|---|---|
| Near-black stair plank in the ark | Still present, and worse than described: the whole stair flight is near-black at stops 7 and 10 (67-80% of the frame). |
| Band or streak on the upper wall of the Most Holy Place | Still present in both. Tabernacle 11: dark smeared band and vertical black stripes. Temple 10: upper third of the wall drops to near-black along a horizontal line. |
| Ark stops with few or no animals | Still present. Stop 4: two heads far off. Stop 6: one camel. Stops 8, 9, 11, 14: none. Stop 12: three pigeons. Only stop 5 (oxen) reads as populated. |

## Church rules

- Depiction of God: none found in any shot.
- Glow above the ark: **breached in temple 10** (row T1). Tabernacle 11 is clean.
- Risk: the incense smoke column in temple 5, 6, 8, 9 reads as a shaft of light at the veil (row T2).

## Tabernacle

| Sev | Stop / platform | What is wrong | Likely cause (three.js) |
|---|---|---|---|
| P1 | 11, both | Most Holy Place upper wall: dark smeared band, black vertical stripes at the corner and panel joints, pale ring blotches low on the wall. | Lightmap UV islands overlap or bleed (no dilation padding), low texel density on `uv2`; lightmap multiplies an already dark albedo. |
| P1 | 7, 8, 9, 10, both | Same fault through the Holy Place: horizontal band at mid-height on the gold walls, blotchy dark vertical streaks, ring artefacts. | Same lightmap bake; seams between wall-board islands; noisy bake with too few samples. |
| P1 | 7, 8, both | Blown circular hot-spot on the gold wall. | Point light too close to a low-roughness metal wall; specular not clamped, tone mapping clips. Raise roughness or move/soften the light. |
| P1 | 10 (phone 17% black, desktop strip), 7, 8 phone | Ceiling is pure black; black gaps between veil panels. | Ceiling curtain mesh has no lightmap and no ambient term; add a hemisphere light or light probe, lift material colour. Phone's taller view exposes it. |
| P1 | 11, both | Gold reads as olive-khaki; room is dim and colourless; mercy seat reflects a black stripe. | `metalness` 1 with no `envMap`, so reflections are black. Needs a PMREM interior environment and a higher `envMapIntensity`. |
| P1 | 5, both | Camera sits inside a priest: his back and turban fill the left third on desktop, a sleeve on phone. | Camera stop position collides with an NPC; move the stop or the figure. |
| P1 | 3, 4, both | Altar fire is only a flare sprite; no flame or coals. Stop 4 shows glare on two rim corners and an empty altar. Sparks drift across the sky far from the altar. | Additive sprite with no flame mesh; particle emitter bounds and lifetime too large. |
| P2 | 5, 6 | Laver water is a flat white disc at stop 5 and grey-blue at stop 6. | Unlit or emissive water material; no environment reflection, so it changes with view angle. |
| P2 | 4, both | Court linen on the right is grey while the rest is white. | Back faces unlit: `DoubleSide` without flipped normals, or one-sided lightmap. |
| P2 | 6, both | Orange glow visible outside the tent wall, right of the entrance. | Lamp flare sprite drawn with `depthTest: false`, so it shows through the wall. |
| P2 | 0, 1 phone; 6 desktop | Framing: on phone the tabernacle sits at the frame edge with most of the frame sky and sand; at stop 6 the laver is cut by the bottom-right corner. | Camera stop and FOV do not adapt to aspect ratio. |
| P2 | 0-3, both | Mountain backdrop has hard stepped silhouettes and flat pale layers; dark specks in the sky. | Backdrop layers without fog blending; low-resolution alpha edge; bird sprites too small to read. |
| P2 | 8, both | Showbread is saturated salmon-pink. | Albedo colour. |
| P2 | 7-10, both | Silver sockets are flat grey blocks. | No metalness or environment map on the socket material. |
| P2 | 2, both | Four copies of the same man; one stands facing the fence. | Instanced figure with no variation; facing not set. |

## Temple

| Sev | Stop / platform | What is wrong | Likely cause (three.js) |
|---|---|---|---|
| **P0** | 10, both | **A warm pool of light sits on the rear wall directly above the ark, centred between the cherubim. It reads as a glow or halo over the ark.** | A point or spot light placed at the ark, or a baked hot-spot in the lightmap. Remove the light, rebake with even fill, and check that nothing emissive remains above the ark. |
| P1 | 5, 6, 8, 9, both | A pale vertical column stands in front of the veil; from the door (5) and beside the veil (8) it reads as a shaft of light. Soft disc sprites are visible at 6 and 9. | Incense smoke drawn with additive blending and high opacity. Use normal blending, grey colour, lower opacity, and keep it short of the veil top. |
| P1 | 10, both | Upper third of the Most Holy Place wall falls to near-black along a horizontal line. | Lightmap seam between upper and lower wall islands, or light range cut-off. |
| P1 | 10, both | Cherubim are crude: column bodies with ball heads, saw-tooth wing edges, stepped banding under the left wing. | Low-poly fan geometry with flat shading; 8-bit gradient banding on a large smooth surface. |
| P1 | 10, both | Whole room is one sepia tone; nothing reads as gold. | No `envMap` on metal materials; single-colour light. |
| P1 | 7, both | Crushed blacks (23-35% black); the showbread tables are bare and barely visible; hard-edged light patch on the floor. | No ambient or probe light at this end of the hall; exposure too low; lightmap patch has an unfiltered edge. |
| P1 | 5, both | Blown highlight with bloom at the top of the left door leaf; interior above the veil is black (desktop 16% black). | Specular on the door plus low bloom threshold; exposure set for the exterior. |
| P1 | 1, 2, 3, both | The altar is a huge untextured block: flat olive-grey above, tan gradient below. | Placeholder material with no maps; vertex-colour gradient. |
| P1 | 3, both | Camera sits behind a woman's head; a pillar base cuts the left edge; the altar top and fire are not visible. | Camera stop position and height. |
| P1 | 0, 11, 12, both | Neighbouring buildings are untextured beige boxes; the temple stands on bare dunes with no city. | Placeholder meshes; missing context geometry. |
| P1 | 4, both | The twelve oxen under the Sea are blobby toy figures in flat copper. | Low-poly model, no normal map, uniform material. |
| P2 | 0, 11, both | Hard horizontal stripes in the sky at the horizon. | Sky gradient banding; needs dithering or a higher-precision sky texture. |
| P2 | 0, both | Dark saw-tooth triangles along the base of the platform wall. | Terrain intersecting the wall, or shadow-map acne at a grazing angle (bias). |
| P2 | 11, 12, both | Two stray white quads on the temple wall and terrace (12); black specks on the terrain (11). | Stray geometry or unlit sprites. |
| P2 | 11, 12, both | Side-chamber roofs are near-black at 12 and brown at 11; dashed flicker along the main roof edge. | Material or lightmap mismatch between stops; coplanar faces z-fighting. |
| P2 | 5 vs 6, 8, 9, both | The veil is light blue from the door and dark brown up close. | Fog or distance tint on the veil, or a different material state between stops. |
| P2 | 6, 8, both | Mosaic of blocky texels on gold walls and floor; blown light pools on the floor under the lampstands. | Low lightmap resolution with nearest filtering; light intensity too high near the floor. |
| P2 | 6, both | Table in the foreground is plain grey. | Missing gold material. |
| P2 | 1, 2, both | Jachin and Boaz read as gunmetal black, not bronze; thin bright vertical line at the porch corner. | No environment reflection on metal; light leak at an open seam. |
| P2 | 9, both | Camera tilts up at the veil; on phone the frame is only dark cloth. | Camera stop position and look-at. |
| P2 | 4, both | The Sea shows no water from this angle; a rectangular reflection patch on the rim. | Water plane below the rim; environment-map seam. |
| P2 | 0, 11 phone | Temple is small and cut off at the frame edge. | Camera does not adapt to portrait aspect. |

## Ark

| Sev | Stop / platform | What is wrong | Likely cause (three.js) |
|---|---|---|---|
| P1 | 7, 10, both | The whole stair flight is near-black and fills the frame (67-80% black). | Stair mesh has no `uv2` lightmap or a near-zero material colour; no ambient term. |
| P1 | 4, 6, 8, 9, 11, 14 (also 0, 3), both | Few or no animals, as listed above. Outside shots show no animals or people at all. | Animal instances not spawned, culled by distance, or still loading when the stop reports ready. |
| P1 | 3, 4, 9, 10, both | Inner hull walls are flat light grey with a stair-stepped top edge. | Missing texture or default material; stepped edge is the wall mesh clipped by the deck beams. |
| P1 | 3, both | Camera sits behind a stall partition that fills more than half the frame. | Camera stop position. |
| P1 | 1, 2, both | Pure black band along the base of the hull; black door hardware. | Material colour at zero or unlit; pitch should be dark brown with some specular. |
| P1 | 13, both; 0 and 14 desktop | Blown whites: skylight slots with bloom bleeding over the ceiling; sky blown out at upper left on desktop (3% white at 14). | Exposure set for the interior; bloom threshold too low; sun glare sprite too strong. |
| P2 | 3-6 vs 7, 8, both | Posts are near-black on the lower deck and olive-beige on the stair and middle deck. | Different material or lightmap per deck. |
| P2 | 3-6, 8, 9, both | Moire stripes on floors and plank walls. | High texture repeat without mipmaps or anisotropic filtering. |
| P2 | 11, 12, 13, both | Ceiling planks tile at different scales with visible seams; one panel is grey. | UV scale mismatch between ceiling panels; one panel on a different material. |
| P2 | 0, desktop | Foreground tree has a black trunk and foliage clumps detached from the branches. | Unlit trunk material; foliage cards offset from the skeleton. |
| P2 | 14, both | Concentric banding rings on the ground and a hard straight edge in the ground texture. | Terrain splat blending banding; shadow cascade or texture tile boundary. |
| P2 | 9, both | Noah's family is four copies each of two figures, stiff and slightly green. | Instanced figures with no variation; ambient tint. |
| P2 | 5, 6, both | Posts stand inside the feed troughs. | Mesh placement. |
| P2 | 3, 4, 9, 11, both | Ceiling crushes to a black band at the top of the frame. | No light reaches the deck underside; add fill or probe. |
| P2 | 0, 14 phone | The ark is cut off at the right edge. | Camera does not adapt to portrait aspect. |

## Palace

| Sev | Stop / platform | What is wrong | Likely cause (three.js) |
|---|---|---|---|
| P1 | 7, 8, both | Crushed blacks (43-78% black). The throne hall is almost invisible, yet the same wall is bright red at stop 9. | Throne-hall lighting or lightmap is only active at stop 9; no ambient term; exposure fixed. |
| P1 | 1, 2, both | People are untextured grey mannequins without faces. | Placeholder low-poly figures. |
| P1 | 1, both | The doorway is a black hole with pale shield discs floating in it. | Interior unlit from outside; shield material is unlit or emissive. |
| P1 | 11, both | Camera is pressed against a parapet; the stop shows nothing. | Camera stop position. |
| P1 | 6, both | A tabletop slab fills the bottom of the frame (20% on phone); a large flat grey panel at upper left; a starburst light leak low on the left. | Camera inside furniture; missing texture; gap in the wall geometry. |
| P1 | 9, 10, both | The ivory throne carries a masonry tile pattern; the lions are blobby. | Wrong texture map on the throne; low-poly lions. |
| P2 | 9, phone | A beam covers the top 15% of the frame. | Camera under a lintel in portrait. |
| P2 | 3, 4, 5, both | Faceted pillars, shields and cups; blotches on the pillars; glowing white window surrounds. | Too few radial segments; low lightmap resolution; overexposed bake at the windows. |
| P2 | 4, both | A flat grey-white beam; tilted, confusing framing. | Missing material; camera look-at. |
| P2 | 5, both | Lower half crushed dark (10-14% black). | No fill under the gallery. |
| P2 | 12, both | A sand dune buries the foot of the stairs; a green-textured cylinder beside the wall; flat brown slabs. | Terrain height against the model; wrong texture; placeholder material. |
| P2 | 0, both | Low-poly trees in a different style from the ark trees; a tree pokes through the wall corner; horizon stripes. | Asset mismatch; placement; sky banding. |
| P2 | 6, both | Concentric ring banding on the floor. | 8-bit lightmap gradient. |
| P2 | 7, both | The lions glow pale in the dark hall. | Emissive or unlit material. |
| P2 | 2, phone | Frame is almost all blank wall. | Camera does not adapt to portrait aspect. |

## Nehemiah

| Sev | Stop / platform | What is wrong | Likely cause (three.js) |
|---|---|---|---|
| P1 | 1, 2, 3, 9, 10, 11, 13, both | Faceless mannequin figures, mixed with realistic figures at stops 1 and 4. At stop 1 the workers lean at 45 degrees as if falling. | Placeholder figures; pose rotation applied on the wrong axis. |
| P1 | 13, both | Pure black rectangles on the temple facade. | Missing texture or black material in the window recesses. |
| P1 | 13, phone only | Smeared dark blobs on the pavement, offset from the crowd, and one stray blob with nobody near it. Desktop shows no shadows under the crowd at all. | WebKit-only: blob or contact shadows drawn with a different depth or texture format; desktop is not casting any. |
| P1 | 3, both | A black table fills the foreground; black beams beside it. | Camera stop position; unlit black material. |
| P1 | 6, 8, both | Wall sections end in mid-air with open cut faces; merlon blocks hang as floating steps. | Geometry not closed or grounded to the terrain. |
| P1 | 0, 10, 13, both | The temple reads as a striped modern block. | Model and texture. |
| P2 | 0, 4, 7, 12, both | Hard stripes in the sky at the horizon. | Sky gradient banding. |
| P2 | 6, 7, 12, both | The wall-walk in shadow turns saturated blue-grey beside warm sunlit stone. | Hemisphere or ambient sky colour too blue and too strong in shadow. |
| P2 | 2, both | Huge blown sun halo; dense dark-blue shadows; untextured brown gate slabs. | Sun sprite size and bloom; shadow darkness; placeholder material. |
| P2 | 1, 12, both | Sheep are flat white with no shading. | Unlit material or clipped albedo. |
| P2 | 5, 6, both | Blurred, stretched texture on one tower face and on a block at lower left, next to sharp faces. | Texel density mismatch; stretched UVs. |
| P2 | 9, both | Pixelated dark patches on the plaza; a bush stands in the gate opening. | Low-resolution shadow map or decal; placement. |
| P2 | 10, 11 phone; 10 desktop | Half the frame is empty sand; the crowd is tiny on phone. | Camera stop and portrait framing. |
| P2 | 12, both | The dedication stop is empty: no procession on the wall. | Figures not spawned. |
| P2 | 3, 7, both | Low-poly trees clip a house and the wall. | Placement. |
| P2 | 4, both | Untextured poles rise beside the wall; a dark slab lies on the walk. | Placeholder scaffold material; stray mesh. |
| P2 | 11, both | A hard straight line between paving and bare ground across the bottom third. | Paving plane ends without a blended edge. |

## Across all walks

| Sev | Where | What is wrong | Likely cause |
|---|---|---|---|
| P1 | capture.log | The log does not record which lightmap each stop used. | The capture script logs only readiness; add the active lightmap name per stop. |
| P1 | Phone, many stops | Phone and desktop use the same camera, so portrait crops the subject (tabernacle 0, 1; temple 0, 11; ark 0, 14; palace 2, 9; nehemiah 1, 10, 11). The phone's taller view also exposes black ceilings the desktop never sees (tabernacle 7, 8, 10; ark 9, 11). | No per-aspect FOV or look-at; stops were framed for landscape only. |
| P2 | All captures | No HUD or captions in any shot, so overlap could not be checked. | Captured with the HUD hidden. |
| P2 | Across walks | Two visual styles: realistic people and trees in tabernacle, temple and ark; low-poly mannequins and faceted trees in palace and nehemiah. | Different asset generations. |

Apart from framing, the only clear WebKit-only defect is the shadow blobs at nehemiah 13. Lighting, colour and banding otherwise match between phone and desktop.

## Five most important fixes

1. Remove the glow above the ark in the temple Most Holy Place (temple 10) and make the incense smoke non-additive so it cannot read as a beam at the veil (temple 5, 6, 8, 9).
2. Rebake the lightmaps for both sanctuaries with padded, non-overlapping `uv2` and more resolution, and give the gold an interior environment map; this clears the wall bands and streaks and the olive "gold".
3. Lift the crushed interiors: add ambient or probe fill and lightmaps to the ark stairs, tabernacle ceiling, temple stop 7 and palace throne hall (stops 7, 8), and cap the blown highlights and bloom.
4. Populate and finish the placeholders: animals on every ark deck, real figures in place of the palace and nehemiah mannequins, textures on the temple altar, ark hull walls, nehemiah temple facade and neighbouring buildings.
5. Re-frame the broken camera stops (tabernacle 5; temple 3, 9; ark 3; palace 6, 11; nehemiah 3, 10) and add a portrait framing for phone; fix the WebKit shadow blobs at nehemiah 13.
