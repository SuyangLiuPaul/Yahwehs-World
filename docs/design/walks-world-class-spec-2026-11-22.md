# The five walks — world-class art-direction spec

2026-11-22 · art direction for `tabernacle`, `temple`, `ark`, `palace`, `nehemiah` · written against
`release/world-1.0.0` in `cl-world-rc` (three r185, WebGL in WKWebView) and the screenshots in
`cl-world-walk-int-shots/after/` and `cl-world-walks/sheet-a.png`, `sheet-b.png`.

This is the bar. It is not code. Where a number below is a starting value that has to be tuned by eye it says
**(tune)**; every other number is a requirement. Positions are in each tour's own cubit coordinates. I have not
rendered any of the recomposed viewpoints: where a coordinate and its framing description disagree, **the framing
description wins** and the coordinate moves.

What I looked at, so the judgement can be checked: every `*-2-tour.png` on mac, the phone Nehemiah shot, both
contact sheets, `quality.ts`, `materials.ts`, `environment.ts`, the five `*-main.ts` render setups, all five tour
files, the section structure of `palace.ts` and `nehemiah.ts`, `crowd.ts`, `handoff/13`, `handoff/06`, and
`cl-world-assets/LICENSES.md` + `optimized/index.json` (32 assets, 6.8 MB, all CC0).

---

## 0 · Diagnosis in six lines

1. **Light is one recipe everywhere.** ACES at exposure 1.02–1.08, a 2.5–2.85 sun, a hemisphere fill of 0.28–0.6
   and a canvas-painted sky. Palace and Nehemiah run the hemisphere at 0.6, which is why they look like a clay
   model under a softbox. Interiors are lit by image light that passes through walls.
2. **Shadows are stretched over the whole site.** Nehemiah puts one map over 780 units; a 2048 px map there is one
   texel per 17 cm at best and in practice a smear. Nothing is grounded.
3. **Materials are colour with a pattern, not surfaces.** Canvas textures at one scale, bump from luminance, no
   roughness variation, no edge wear, no dirt where things meet the ground. The ashlar reads as wallpaper.
4. **Terrain is a different planet in each walk and wrong in three.** Alpine spikes behind the tabernacle and the
   temple, cream dunes under Solomon's palace, a green billiard table under the ark. Jerusalem is rounded
   limestone hills with terraces; Sinai is a gravel plain under blocky granite.
5. **Nothing lives there.** Nehemiah — a chapter that is a list of people building — has no people. The camp of
   Israel is absent from the tabernacle. Trees are icosahedra on sticks.
6. **Geometry stops at the box.** No course lines that turn corners, no thresholds, no jamb depth, no beam ends,
   no parapet copings, no drainage, no door leaves with thickness. The cedar hall and throne room are the
   exception and show the team can do it.

---

## 1 · The standard

**One paragraph.** Each walk must hold up as a still photograph at every tour stop and as a moving shot between
them: a visitor who has seen a good architectural film, the *Discovery Tour* mode of a AAA historical game, or a
national museum's reconstruction should not think "app". Light has a time of day and a direction and you can say
which; every surface says what it is made of and how it was worked before you read the caption; scale is carried
by people, tools and thresholds, never by a label; distance is carried by air; nothing glows that is not burning
or reflecting the sun; and the phone holds 60 frames a second while doing it. The measurements are the subject —
the art exists to make a cubit felt, and it never changes one.

**Reference qualities** (each is a test, not a mood):

| # | Quality | What it means here | Fails when |
|---|---|---|---|
| 1 | **Light** | One sun, one sky, a stated hour per walk. Key-to-fill ratio 4:1 to 6:1 outdoors. Shadows have a sharp contact edge and a soft far edge. Interiors are dark where no light reaches, and the eye adapts on entering. | You cannot tell the hour; a soffit is as bright as a wall; an interior is evenly lit. |
| 2 | **Material** | Albedo, roughness and normal from measured scans, at real scale, with wear that follows use: polished where feet and hands go, dusty where they don't, dark at the ground line. | A surface repeats visibly within one frame; gold looks yellow; stone looks printed. |
| 3 | **Scale** | A human figure, a door leaf, a step or a tool is in frame at every exterior stop. Step rise 15–20 cm, door heights and parapets believable against a 1.7 m figure. | A wall could be 2 m or 20 m and the picture does not tell you. |
| 4 | **Atmosphere** | Aerial perspective: contrast falls and hue cools with distance; haze sits in valleys; dust in sunbeams indoors, only where a real beam is. | The far hill is as saturated as the near wall; the horizon is a hard line. |
| 5 | **Detail density** | Three readable scales in every frame: form (10 m), construction (1 m: courses, beams, joints), surface (1–10 cm: tool marks, weave, grain). Density is highest where the tour looks and falls off elsewhere. | Any stop frames a surface with nothing between 10 m and 1 cm. Or the opposite: clutter with no rest. |
| 6 | **Motion** | Camera moves like a person carrying a camera carefully: eased, verticals kept vertical, never faster than a brisk walk on the ground. The world moves a little: cloth, smoke, leaves, a figure working. | A whip pan; a tilt that makes walls converge; a frozen world. |
| 7 | **Sound** | One quiet ambient bed per walk — wind, birds, distant work, fire. No music, no voice. Off by default, a visible SOUND toggle, silent under the mute switch (2.13). | It would be noticed. |
| 8 | **UI restraint** | A serif title card as each stop begins, then the picture is the content: chrome fades after 2.5 s without input. One prompt at a time. No labels floating in the 3D view except the Measures overlay when asked for (2.12). | The HUD covers the subject of the stop; two prompts compete. |
| 9 | **One hand** | Every surface, model, card and particle in a walk sits inside that walk's palette and value key (2.0). Nothing looks imported. | You can point at an object and say which kit it came from. |

**Not this:** toy/voxel blocks, saturated cartoon greens, lens flares, god-rays as decoration, glow on gold,
sparkles on water, mirror-polished anything, HDR "painterly" grading, depth-of-field blur on a tour stop.

### 1a · Lessons from the reference ("Getting there", tesana.com)

The owner's reference is a small three.js game whose quality comes from art direction and light, not polygons.
We keep true 3D and the measurements; what we take from it:

| # | Lesson | Where it lands in this spec |
|---|---|---|
| 1 | **One coherent art direction.** Everything painted in one style and grade. | New 2.0 (palette and value key per walk; conformance pass on every material and CC0 asset, including tinting). Quality 9 above. A MUST in every walk. |
| 2 | **Depth through atmosphere.** Haze that cools and lightens with distance, soft backlight, rays through gaps, floating motes. | 2.4 strengthened; 2.9 light-shaft rule widened to "any real gap the real sun passes through"; motes (2.9): dust in sunbeams, embers, incense haze, drifting chaff/leaves, mist. Named per walk. |
| 3 | **Distant layers are cheap.** Far scenery is a few haze-separated cutout cards with parallax. | 2.5 "far layers": everything beyond ~400 m is 3–5 impostor cards **baked from our own terrain and skyline at load** (no AI textures, no shipped bytes), replacing far geometry. Frees triangles for the near field. |
| 4 | **Ambient life everywhere, never busy.** | 2.8 "ambient life": each walk has 3–5 small living things with idle loops and seeded randomness — sheep, doves, a donkey, swallows. Named per walk. |
| 5 | **Restrained, elegant UI.** Serif title card per stage, one contextual prompt, letter-spaced small-caps hints. | New 2.12: title card per tour stop (place line + italic verse reference), single prompt, hint line, HUD fade. |
| 6 | **Sound.** Ambient beds with a SOUND ON toggle. | New 2.13, promoted from COULD to SHOULD, CC0 sources, inside the 20 MB (5.1). |
| 7 | **Lean files.** Small scripts, ~100 KB cutouts, a few good rigs. | 5.1 re-cut: fewer, better assets; far layers and decals generated at load; the byte budget goes to light (bakes), a small material library and a handful of good rigs. |

What we do **not** take: the 2D/painted-cutout look for near and middle distance. Anything a visitor can walk up
to stays real geometry at Scripture's measurements.

---

## 2 · Global systems

Build these once, in shared modules, and delete the five private copies in the `*-main.ts` files. Suggested
homes: `src/walk/render/{pipeline,light,shadow,atmosphere,grade}.ts`, `src/walk/library/{materials,scatter,staffage}.ts`,
`src/walk/terrain/{jerusalem,sinai,plain}.ts`. The engineers own the file layout; the art owns the outputs.

### 2.0 One look — palette and value key

The walks today mix canvas-painted textures, earlier material studies and stock models; each has its own
saturation and contrast, and that is most of why they read as assembled rather than made. Before any modelling:

- **Each walk has a palette of six swatches and a value key**, below. Every albedo in the walk — library
  material, CC0 rock, tree, figure's clothing, animal, far card, particle — is corrected to sit inside it.
- **Conformance pass, as a build step:** for each asset, measure mean albedo hue/saturation/value; assets
  outside the walk's range are tinted at load (a per-walk multiply/desaturate table keyed by asset id — the same
  CC0 boulder is pink-brown in Sinai and pale buff in Jerusalem). No asset ships in its downloaded colours by
  default. Scan-based assets also get their baked-in lighting flattened (albedo de-lit by dividing out a blurred
  copy at 30 % strength) so they take our light, not theirs.
- **Albedo discipline is global:** values between sRGB 30 and 240, saturation ≤ 60 % for dyes, ≤ 45 % foliage,
  ≤ 30 % for stone, earth and timber. Colour comes from light and grade, not from loud albedo.
- **One accent per walk**, used sparingly and always on something the text names.

| Walk | Key | Palette (sRGB, albedo) | Accent | Grade |
|---|---|---|---|---|
| Tabernacle | high-key outside, low-key inside | gravel `#b89a7c`, granite `#8c6a57`, linen `#e9e2d0`, goat-hair `#3a2f29`, bronze `#9a6b40`, sky-shadow `#8fa3b8` | blue-purple-scarlet of the screens | warm highlights, cool blue shadows (morning) |
| Temple | high-key, crisp | limestone `#e3d8c0`, outcrop `#cdbfa3`, terra rossa `#8a5a3c`, olive green `#6f7752`, cedar `#8f5a36`, bronze `#b07a45` | gold, indoors only | neutral-warm, clean |
| Ark | low-key, muted | pitch `#2b2420`, weathered timber `#7b6753`, wet earth `#5a4a3a`, meadow `#77804f`, mist `#c9cfc8`, straw `#b9a46a` | lamp flame | soft, slightly cool mist against warm sun |
| Palace | mid-key, golden | limestone `#e3d8c0`, paving `#cfc3a8`, cedar `#8f5a36`, weathered cedar `#8a7a68`, plaster `#d8cdb6`, terra rossa `#8a5a3c` | beaten gold | warm amber, long shadows cool-violet |
| Nehemiah | mid-key; dusty (Building) → golden (Dedication) | old stone `#a79a84`, new stone `#cdbf9f`, soot `#3b3531`, mud plaster `#b39a78`, dry grass `#b9a46a`, garden green `#5f7046` | white linen of priests and choirs | Building: neutral, slightly desaturated dust; Dedication: warm gold |

A reviewer must be able to lay the six swatches beside any screenshot and find nothing outside them except the
accent, the sky and fire.

### 2.1 Lighting model

- **One `DirectionalLight` sun per walk.** No hemisphere light, no ambient light. All fill comes from image-based
  light (IBL) and from baked bounce (2.3).
- **IBL from a real sky HDRI**, one per time of day (2.1 table), prefiltered with `PMREMGenerator`. The sun disc
  is **painted out of the lighting copy** of the HDRI (clamp to 8× sky average) so the sun is not counted twice;
  the HDRI is rotated so its sun azimuth matches the `DirectionalLight` to within 2°.
- **Visible sky** = the same HDRI as an LDR dome at 4096×2048 (desktop/iPad) or 2048×1024 (phone), plus a sun disc
  sprite 0.53° wide with a 3° aureole. No canvas-painted sky in these five walks. The dome is rendered without
  fog and without tone-mapping surprises: check the horizon band has no banding at 8 bit (add 1/255 blue-noise
  dither in the final pass).
- **Sun : sky.** Outdoor sunlit-to-shadow luminance ratio on a mid-grey vertical wall must measure between 4:1
  and 6:1 in the rendered frame (sample the pixels). Start with sun intensity 3.4 and `scene.environmentIntensity`
  0.85 **(tune)** and tune to the ratio, not to the numbers.
- **Tone mapping: AgX**, not ACES. ACES pushes sunlit limestone toward white and gold toward orange-yellow; AgX
  holds hue under exposure, which is what stops gold looking fake. Because AgX is low-contrast out of the box, a
  grade follows it (2.8).
- **Exposure is per zone, eased.** Each walk declares zones (open court, portico, hall interior, sanctuary). The
  exposure target changes on crossing a zone boundary and eases over 1.2 s (in) / 0.8 s (out), like an eye. Zone
  values are in each walk's section. Tour stops name their zone, so a `cut` lands already adapted.
- **Local lights** are only real sources: lampstand flames, altar fire, braziers, a torch. Max 4 shadowless point
  lights in range at once (phone 2), warm (1900–2200 K ≈ `#ffb46b`), intensity flicker ±8 % from two summed
  noises at 7 Hz and 11 Hz. Flames are emissive geometry/sprites above the bloom threshold; nothing else is.
- **Interior reflections.** Every enclosed room with metal in it (tabernacle holy place, temple hekhal, cedar
  hall, throne hall) gets its own 128² cube captured once at load from the room centre and used as that room's
  `envMap` (box-projected to the room bounds). Gold with only the outdoor sky to reflect is the single biggest
  cause of "fake gold".

**Time of day per walk** (sun azimuth is the compass bearing the light comes *from*):

| Walk | Hour | Sun elevation | Sun from | Sky HDRI character | Why |
|---|---|---|---|---|---|
| Tabernacle | early morning, the morning offering (Ex 29:39) | 20° | E-SE (105°) | clear, faint dust at horizon | The gate faces east: the screen and tent door are lit, pillars throw 3× shadows across the court, the linen on the east side is back-lit. |
| Temple | mid-morning | 38° | SE (125°) | clear with thin high cirrus | Crisp stone, bronze pillars lit from the front quarter, sun reaches 6–8 cubits into the porch. |
| Ark (dawn mode) | first hour after sunrise | 12° | E (95°) | humid, low cloud bank, warm | Raking light down 134 m of hull makes every plank read; mist in the trees. |
| Ark (storm mode) | — | sun off | — | heavy overcast | Existing toggle. Exposure and fog per 3.3. |
| Palace | late afternoon | 30° | SW (235°) | clear, warm | South clerestory ranks throw real shafts across the cedar hall; ashlar is raked; long shadows of the court wall. |
| Nehemiah — Building | mid-morning, work under way | 34° | SE (120°) | clear, dust haze low | "From the break of dawn till the stars came out" (Neh 4:21): a working light. |
| Nehemiah — Dedication | late afternoon | 24° | W-SW (250°) | clear, golden | "The joy of Jerusalem was heard far away" (Neh 12:43): the warm state. |

### 2.2 Shadows

- **Cascaded shadow maps** replace the single stretched map. Desktop/iPad: 3 cascades × 2048², splits 0–18 m,
  18–75 m, 75–320 m. Phone: 2 cascades × 1024², splits 0–16 m, 16–90 m.
- The scene and sun are static, so **cascades are cached**: the far cascade re-renders only when the camera has
  moved > 6 m or turned its frustum off the cached region; the near cascade re-renders every frame only while an
  animated caster is inside it, otherwise on camera motion > 0.5 m. Expect one shadow pass on most frames.
- Filtering: soft PCF with a 5-tap (phone) / 9-tap (desktop) kernel, texel-snapped cascade origins (no crawling
  edges when the camera moves — this is a pass/fail item).
- Bias per cascade from texel size; **zero visible peter-panning at step and threshold edges** at 0.5 m viewing
  distance, zero acne on the long wall faces at grazing sun. `normalBias 0.04` as used today in palace/nehemiah
  detaches shadows from merlons; it goes.
- Beyond the last cascade, terrain and wall shading come from the bake (2.3). Nothing pops at the boundary: fade
  the last 15 % of the last cascade into the baked term.
- Casters: all architecture, terrain, trees, figures in the NEAR tier, large props. Not casters: grass, pebbles
  under 15 cm, particles, MID/FAR crowd tiers (they get a blob contact shadow decal 0.5 m wide, 35 % opacity).

### 2.3 Ambient occlusion and bounce — baked first

Screen-space AO alone cannot ground a 300-cubit wall or darken a room. The standard is **baked AO + baked bounce
on static architecture and terrain, GTAO on top only on desktop/iPad**.

- **AO bake** (all five walks): one single-channel atlas per walk, 2048² (phone loads the 1024² mip chain level),
  cosine AO with a 1.5 m ray distance, applied as `aoMap` at intensity 1.0 to IBL diffuse **and** multiplied at
  0.35 into direct sun (a small, deliberate cheat that seats objects; do not exceed 0.35).
- **Bounce bake** (interiors only: tabernacle tent, temple porch/hekhal, ark decks, cedar hall, porch of pillars,
  throne hall, Zerubbabel's temple interior, each gate passage): RGB irradiance atlas 1024², containing **sky
  light + sky bounce + sun bounce, no direct sun**, so the real-time sun and its shadow stay live. On lightmapped
  surfaces the IBL **diffuse** term must be zeroed (specular kept) or interiors are lit twice; that is a one-line
  shader patch and it is mandatory.
- **How the UVs get there** (recommended route, engineers may substitute an equivalent): the scene is generated in
  code, so a deterministic lightmap-UV packer runs in the same builder code both in the app and in a headless
  export script; only textures ship, no UV blob. Faces under 0.25 m² are left out of the atlas and take vertex AO
  computed at load. If the generated vertex count or hash differs from the bake's manifest, the walk falls back
  to GTAO and logs it — it never renders with a mismatched lightmap.
- **GTAO**: desktop and iPad only, half resolution, radius 0.5 m, intensity 0.6, as a contact layer for dynamic
  things and small parts. **Phone: none.** The phone's grounding is the bake plus contact decals under figures,
  jars, tent pegs and anything else that sits on the ground and is not in the atlas.
- Blender recipe is in section 5.3.

### 2.4 Fog and haze

Replace linear `THREE.Fog` with one shared height-fog chunk (patched into the standard material and the sky dome
does not receive it):

- Extinction `exp(-(d·ρ)²)`; ρ per walk below. Density falls off with altitude, half-height 60 m, so valleys
  (Kidron, Hinnom, the wadi) hold haze and summits stand clear.
- Colour is not a constant: lerp from a cool shadow-side tint to a warm sun-side tint by `dot(viewDir, sunDir)`
  raised to the 4th power. Tints are sampled from the HDRI horizon 90° from the sun and at the sun's azimuth.
- Targets: at 400 m, 10–15 % fog; at 1 km, 50–60 %. Clear-desert walks ρ = 0.0009 **(tune)**; ark dawn 0.0016;
  ark storm 0.004; Nehemiah Building adds a low dust layer (extra 0.0006 below 8 m above local ground, warm).
- **Hue shifts with distance, not just contrast:** far terrain moves toward the sky's horizon colour and
  *lightens* — at 1 km a hill's darkest value is no darker than 55 % of the horizon's. This, with the far layers
  of 2.5, is the main depth cue of every exterior.
- **Backlight:** every walk has at least two tour stops shot toward the sun's side (30–70° off the sun) so
  haze, smoke, cloth and foliage are rim-lit. Stops shot with the sun dead behind the camera are flat; avoid.
- Indoors the height fog is off (zone switch); interior air is carried by light shafts and motes (2.9).

### 2.5 Terrain

Three terrain kits; every walk uses exactly one.

| Kit | Walks | Form | Surface |
|---|---|---|---|
| **Jerusalem hills** | temple, palace, Nehemiah | One shared height function for all three (start from Nehemiah's `naturalCubits`, it is the best of the three), so the three walks are recognisably the same place. Rounded limestone hills, convex shoulders, V-shaped valleys. **No peaks, no dunes.** Slopes over 22° break into horizontal limestone ledges 0.6–1.5 m high, 4–12 m apart (the natural bedding of the Judean hills) — displaced geometry near the walls, normal-map only beyond 150 m. Agricultural terraces (dry-stone, 1–1.8 m high) on the Kidron and City of David slopes. | Terra rossa soil (red-brown, sRGB about `#8a5a3c`) in pockets, pale limestone outcrop (`#cdbfa3`), dry summer grass and thorn (straw `#b9a46a`) at 30–50 % cover, darker green only in the King's Garden and along the Kidron bed. |
| **Sinai plain** | tabernacle | Flat gravel wadi plain (relief ≤ 0.4 m within 150 m of the court, with braided dry runnels 5–15 cm deep), then **blocky** red-granite massifs starting 500 m out and rising 300–600 m: big rounded shoulders split by vertical joints and dark dyke bands, not the current knife ridges. Lower the noise octave gain (0.48 → 0.35), clamp peak sharpness, and add joint-aligned terracing. | Granitic gravel and coarse sand, pink-tan (`#b89a7c`) with darker desert varnish on rock (`#6e4f3d`). |
| **River plain** | ark | Gently rolling (± 3 m over 200 m), a river meander 300–400 m off catching sky reflection, low wooded rises, distant soft hills (not spikes). A **trampled, rutted construction yard** 40 m around the hull. | Bare trampled earth in the yard grading through patchy grass to full meadow by 60 m; reeds at the river. |

Rules for all kits:

- Mesh: near field 0–250 m at 1 m spacing within 60 m of walkable areas and 4 m beyond; a coarse mid field to
  ~400 m. Skirt down to hide the edge; the horizon line must be haze, never geometry ending.
- **Far layers (beyond ~400 m) are cards, not geometry.** Three to five alpha-cut silhouette cards per walk at
  increasing depth (about 0.5, 1, 2, 4 and 8 km), each a cylinder segment around the site, **baked at load from
  our own height function and skyline** (render the far terrain/skyline once into a 2048×256 target per layer,
  lit by the walk's sun, then discard the geometry). No AI-generated or painted images; zero shipped bytes. Each
  layer receives its own fog amount and hue so the ridges separate into paler, cooler bands; real parallax comes
  free because the cards sit at real distances. Jerusalem's layers: Kidron's far slope, the Mount of Olives,
  the Judean wilderness ridges. Sinai: three granite ranges. Ark: wooded rises, then soft hills. Aerial stops
  that rise above 60 m must be checked for card edges; raise card height rather than revert to geometry.
- Material: three layers (soil/gravel, rock, grass or scree) blended by slope, height and a 30–60 m noise mask,
  with **height-based blending** at the transitions (rock pokes through soil; no soft airbrushed borders). Two UV
  scales per layer (2 m and 17 m) cross-faded by distance to kill tiling, plus a 512² macro-variation map over
  300 m that shifts value ± 8 % and hue ± 3 %. Triplanar on the rock layer only. Phone: two layers, one scale
  plus macro map.
- **Where built things meet ground**: a 0.3–0.6 m dirt skirt (darker, rougher) at every wall foot, worn paler
  paths 1.5–3 m wide where people walk, slight heaping (5–10 cm) of soil against the windward side of walls. No
  wall may meet terrain in a clean line anywhere a tour stop can see.

### 2.6 Vegetation and rock scatter

- **Distribution is by rule, seeded, never uniform.** Rocks: clustered at slope toes, ledge bases, runnel edges
  and terrace feet; size follows a power law (per 100 pieces: 70 under 20 cm, 22 at 20–60 cm, 7 at 0.6–1.5 m,
  1 above 1.5 m); every rock sunk 15–35 % into the ground and yaw/tilt randomised; **none on paving, floors,
  paths or inside the camp**. The current evenly-sprinkled 1–2 m boulders around the tabernacle all go.
- Rock meshes: the five CC0 pieces in `cl-world-assets` (`ph-namaqualand_boulder_05`, `ph-namaqualand_boulders_01`,
  `ph-rock_09`, `ph-stone_01`, plus `tex-rough-stone` on generated ledges), re-tinted per kit to the local rock
  (granite pink-brown in Sinai, pale limestone in Jerusalem). Instanced; 3 LODs (full, 30 %, 8-tri impostor).
- **Trees are species, not lollipops.** Jerusalem: olive (6–8 m, grey-green, twisted trunk), fig, pomegranate,
  date palm only in the King's Garden, grapevine on terraces. Sinai: a few acacia (flat-topped, 4–6 m) along the
  runnels, broom and saltbush shrubs. Ark: broadleaf woodland of three generic forms (round, tall, spreading) in
  natural clumps with understorey, no named species (the pre-flood flora is unknown and the label says
  illustrative). Each tree: LOD0 ≤ 6 000 tris with alpha-tested leaf cards, LOD1 ≤ 1 200, LOD2 a 2-quad cross
  impostor; switch at 40 m and 120 m (phone 25 m and 80 m). Leaves get two-sided lighting with 30 % back
  transmission and a 0.2 Hz, 3 cm sway.
- **Ground cover**: instanced grass/thorn tufts within 35 m of the camera only (phone 20 m), density 4 per m² in
  grass areas, fading by scale not by pop.
- Colour discipline: foliage saturation ≤ 45 % (HSV) everywhere. The ark's current greens are about twice that.

### 2.7 PBR material library

One shared library; every walk draws from it. All maps KTX2 (albedo ETC1S, normal UASTC, ORM = occlusion /
roughness / metalness packed, ETC1S). "Scale" is the real-world width one texture tile covers. A material is not
done until it has all four of: correct scale, roughness variation, edge/contact wear, and a far-distance look
that does not shimmer or tile.

| Material | Source (CC0) | Tile | Roughness | Normal | Wear and notes |
|---|---|---|---|---|---|
| **Meleke limestone, sawn ashlar** (palace, temple) | `tex-limestone-ashlar` for surface micro-detail only; **coursing is geometry/shader, not the texture** | 2.4 m | 0.62–0.78 | joints 4–6 mm, 3 mm deep, chamfered arris | Cream-white `#e3d8c0`, never pure white. Vertical rain streaks 5 % darker under copings and sills; 0.4 m dirt band at ground; block-to-block value jitter ± 4 %. |
| **Drafted-margin ashlar** (gate jambs, tower quoins, podiums) | same base + generated margin normal | per block | margin 0.55, boss 0.8 | margin 6–8 cm wide, 1.5 cm proud boss with pick marks | Block size from the code (see 4.1). |
| **Rough coursed fieldstone** (Nehemiah new work, terraces) | `tex-rough-stone` + generated coursing | 3 m | 0.8–0.92 | deep, 2–4 cm relief | Mud/lime mortar visible in joints, paler than old work. |
| **Burned/old masonry** (Nehemiah lower courses) | fieldstone variant | 3 m | 0.85 | as above, edges spalled | Soot blackening rising from the base in patches (Neh 1:3; 4:2), heat-reddened stones 1 in 12. |
| **Limestone paving** | `tex-limestone-ashlar` variant | 3 m | 0.45 on worn tread lines → 0.75 at edges | flags 0.6–1.2 m, irregular, 5 mm joints | The current bright checkerboard goes: adjacent flags differ ≤ 5 % in value. Dust in joints. |
| **Lime plaster** | `tex-plaster-lime` | 2 m | 0.8 | trowel sweep, hairline cracks | House walls, roof parapets; patched and stained. |
| **Mud-brick / mud plaster** | `tex-mudbrick-straw` | 1.5 m | 0.9 | straw flecks | Nehemiah's houses, flat roofs. |
| **Cedar, dressed** | `tex-cedar-wood` | 0.9 m across the grain, 3 m along | 0.5–0.65; hand-polished 0.38 on rails and door edges | adze facets 8–12 cm on beams; saw kerf on planks | Warm red-brown `#8f5a36`, not the current near-maroon. End grain on every exposed beam end. Boards have real widths (25–40 cm) and butt joints. |
| **Cedar, weathered exterior** | `tex-weathered-timber` | 1 m | 0.8 | raised grain, checks | Silver-brown `#8a7a68`. The dark-chocolate court-wall course becomes this. |
| **Acacia** | `tex-acacia-wood` | 0.6 m | 0.55 | fine | Tabernacle frames, bars, poles where not overlaid. |
| **Olive wood** | `tex-olive-wood` | 0.5 m | 0.45 | fine figure | Temple doors, cherubim substrate edges. |
| **Gopher-wood planking, pitched** | `tex-weathered-timber` darkened | 1.2 m | pitch 0.25–0.5 in streaks over wood 0.75 | plank seams 25–35 cm, caulked | Pitch is **uneven**: glossy runs and drips below seams, matte where thin, bare wood showing at 10–15 %. The present flat dark panels go. |
| **Gold, beaten/overlaid** | `tex-gold-hammered` | 0.5 m | 0.28–0.42 | hammer dimples 2–3 cm pitch, sheet seams every 1 cubit with pin heads | F0 linear (1.00, 0.77, 0.34), metalness 1. No emissive, no bloom unless the sun's reflection itself hits the lens. Slight dust (roughness +0.15) on horizontal top faces. |
| **Gold, carved over wood** (temple walls) | existing `carvedGold` design as height → normal, on the library gold | per panel | 0.3–0.45 | relief 6–10 mm | Cherubim/palm/flower relief stays as built in code; the surface response is the library's. |
| **Bronze, burnished** (sea, pillars, lavers — 1 Kgs 7:45) | `tex-bronze` | 0.8 m | 0.3–0.45 | casting skin, faint seams | Golden-brown `#b07a45` (F0), **not orange**; brown patina in recesses, no green. |
| **Bronze, working** (altar grating, sockets, pegs) | `tex-bronze` darker | 0.5 m | 0.5–0.7 | | Heat blueing and soot near the fire. |
| **Silver** | `tex-silver` | 0.4 m | 0.35–0.5 | cast | Sockets, hooks, bands. Slightly warm, tarnish in recesses. |
| **Fine linen** | `tex-linen-cloth` | 0.25 m visible slub pattern over a 2 cm weave normal | 0.85 | weave | Off-white `#e9e2d0`. **Back-lit translucency**: 35 % wrap/transmission so sun behind a hanging makes it glow and pillars silhouette on it. |
| **Goat-hair cloth** | `tex-goat-hair-cloth` | 0.3 m | 0.95 | coarse | Near-black brown, strips sewn with visible seams at the widths Exodus gives (4 cubits). Also the camp tents. |
| **Hides** (rams' skins dyed red; the outer covering) | `tex-leather-hide` | 0.9 m per skin | 0.6–0.75 | pores, stitched seams | Individual skins, irregular outlines, overlapped and stitched — not a marble pattern (the current outer covering reads as camouflage). |
| **Embroidered veil / screens** | project's own `veil-embroidery`, `screen-embroidery`, plus a thread normal | as built | 0.8 | raised thread 0.5 mm | Blue, purple, scarlet at dyed-wool saturation (≤ 60 %), gold thread metalness 1 on its own mask. Cherubim figures stay as currently designed. |
| **Rope / cord** | `tex-rope-hemp` | 4 cm | 0.9 | twist | Real twist on geometry over 2 cm thick. |
| **Sand / gravel / desert earth** | `tex-sand-dune`, `tex-desert-ground` | 2 m + 17 m | 0.85–0.95 | ripples only where wind-blown | Footprints/trample decals on paths. |
| **Water** | none (shader) | — | 0.05 | two scrolling 1 m / 4 m ripple normals, amplitude tiny | Fresnel + room/sky reflection, depth tint over 0.6 m, **no sparkle, no screen-space reflection**. |

Rules: no albedo above sRGB 240 or below 30 except soot and pitch; no metalness between 0.1 and 0.9 except on a
mask boundary; roughness floor 0.25 anywhere (kills specular fireflies on phone MSAA); texel density on anything a
tour stop approaches within 2 m ≥ 512 px/m (desktop) / 256 px/m (phone), achieved with a 0.25 m detail-normal
overlay rather than larger base maps.

### 2.8 People and animals (staffage)

Hard rules first:

- **Never:** any depiction of God or of a divine presence as a figure, light-being, hand or face; no cloud or
  glow in the Most Holy Place beyond what the current tour does; no Trinity imagery of any kind; no figure inside
  either Most Holy Place; no halo; no crosses; no legible writing on anything (scrolls show ruled tone, not
  glyphs); no invented inscriptions on lintels, shields or stones. The divine name appears only in captions, as
  Yahweh.
- **Dress:** period Near-Eastern, modest, ankle- or calf-length tunics with a mantle; undyed wool and linen
  range (cream, oat, brown, grey-brown, faded indigo and madder as accents on at most 1 in 6). Women veiled
  heads, same modesty. Priests in plain white linen tunic, sash, cap (Ex 28:40–42); **no high-priest figure**
  (the breastpiece and ephod cannot be done justice at this budget, and a poor one is worse than none). Workers
  may have the mantle off and tunic girded. No bare torsos.
- **Faces:** no figure closer than 4 m to any tour-stop camera; none looks at the camera; where the model does
  not hold at 4 m, the minimum is 8 m. Solomon's throne is **empty**. Named people are not labelled in the 3D
  view; the caption carries the name.
- **Violence:** no slaughter, no blood. The altar has fire and smoke; animals near it are alive and calm.

Technical rules (reuse `crowd.ts`, which already does the right thing):

| Tier | Distance | Representation | Phone cap | Desktop cap |
|---|---|---|---|---|
| NEAR | < 15 m | skinned GLB, mixer, casts shadow | 8 | 16 |
| MID | 15–60 m | VAT instanced ~3 000 tris | 120 | 300 |
| FAR | 60–150 m | VAT instanced ~600 tris | 300 | 800 |
| BEYOND | > 150 m | billboard | 1 500 | 5 000 |

- Six new archetypes are needed beyond man/woman/priest (section 5.2): mason, load-bearer, guard with spear and
  shield, Levite musician, elder, youth. Each with 3–4 VAT clips. Variation by the existing ±4 % height table,
  four shades, per-instance clip offset.
- **Placement is staged, not scattered:** groups of 3–9 doing one legible thing (lifting a stone, hauling a
  rope, listening), with one figure apart. At least 60 % of figures face their task, not a compass point.
- Animals: `qt-donkey`, `qt-ox` (CC0, animated) and the project's sheep, goat, lamb, camel, dove, raven. Donkeys
  and oxen always with a handler within 3 m. Birds: 3–7 doves or ravens on a slow far circuit in every exterior,
  never crossing within 20 m of the camera.
- Every figure and animal has a contact decal; NEAR ones cast real shadows.
- **Ambient life: three to five small living things per walk, never busy.** Each has an idle state machine of
  2–4 clips (graze / lift head / step; perch / preen / flutter; stand / flick ear / shift weight) with seeded
  random dwell times of 4–15 s, so no two loops sync and a screenshot is still repeatable. Placed at the edge of
  the frame at tour stops, never at its centre, and never more than two species in one shot. The set per walk is
  named in section 3 (sheep by the camp, doves in the court, a donkey at the gate, swallows over the walls).
  Swallows/swifts are 6–10 instanced two-triangle birds on looping splines above wall height — no model needed.

### 2.9 Post effects, anti-aliasing, grade

Pipeline, in order: scene (HDR half-float, **MSAA 4×**) → [GTAO, desktop/iPad] → bloom → one combined final pass
(AgX, grade, vignette, dither).

- **Anti-aliasing: hardware MSAA 4× on all tiers.** Apple GPUs resolve it cheaply. No TAA (ghosting on cloth and
  crowds, and no robust WebGL implementation), no FXAA (smears texture), no SMAA (redundant with MSAA).
  Sub-pixel geometry is handled at the source: ropes, cords, merlons, rails and window bars fade to a
  thickness-preserving alpha or swap to LOD beyond the distance where they are under 1.5 px.
- **Bloom** only for things that are physically brighter than white: flame, embers, the sun disc, and a direct
  specular hit of the sun on metal or water. Threshold 1.3 in scene-linear luminance before tone mapping,
  strength 0.12, radius 0.5, half-res (phone quarter-res, 4 mips). A diffusely lit gold wall must not bloom at
  all — test by screenshot with the lamps off.
- **Grade** (uniforms, not a LUT file): per time of day — contrast pivot 0.18 with slope 1.10–1.18; shadows
  tinted 3–5 % toward the sky colour, highlights 3–5 % toward the sun colour; saturation 0.92–1.0 global;
  no teal-orange push.
- **Vignette** 8 % at corners outdoors, 14 % in interiors, smooth, never visible as a ring.
- No depth of field, no motion blur, no chromatic aberration, no film grain beyond the dither, no lens flare.
- **Light shafts:** allowed wherever the walk's real sun passes through a real gap into air that would show it
  — cedar hall clerestory, throne hall, the ark's door and light opening, the tabernacle's door screen edge, the
  temple porch, gate passages in Nehemiah's dust, between trees in the ark's mist. Built as additive volumes
  generated from the actual opening and sun vector (never hand-placed cones), peak opacity 6 % indoors, 4 %
  outdoors, soft-edged and depth-faded. The current solid golden cones are replaced. A shaft with no gap and no
  sun behind it is decoration and fails review.
- **Motes** (one shared soft-particle system, ≤ 400 particles on phone, ≤ 1 200 desktop, 1–3 px, lit by the
  sun colour, visible mainly against dark backgrounds and inside shafts): dust in sunbeams (all interiors);
  embers rising 1–3 m from altar fires and braziers; incense haze as 6–10 slow translucent wisps at the incense
  altars; kicked dust low in courts and at work stations; chaff/dry leaves drifting on the wind outdoors (≤ 20
  on screen); mist wisps and midges over the ark's meadow. Each is physically placed; none is everywhere.

### 2.10 Camera and tour motion

- Field of view: 50° vertical in landscape for exteriors, 56° for interiors; in portrait hold the *horizontal*
  angle at 42–46° (vertical ≈ 76°, capped at 78°). Today's 58–65° exaggerates near objects and thins far ones.
- **Verticals stay vertical.** Eye-level stops: pitch within ± 8°. If the subject does not fit, step back or
  raise the eye; do not tilt. (Palace stop 2 and Nehemiah stops 2–3 break this today.) Aerial stops are exempt
  but pitch stays above −35°.
- Easing: cubic in/out on position and yaw; yaw rate ≤ 25°/s; ground travel ≤ 2.2 m/s; aerial ≤ 12 m/s. During
  each dwell a slow 0.15–0.3 m lateral drift (parallax). No head bob.
- Every stop composes on thirds with a foreground element within 6 m (a jamb, a pillar, a figure's back, a
  scaffold pole) — the cheapest depth cue there is.

### 2.11 Quality tiers

Extends `quality.ts`; the tier is still read once at load.

| | **Phone** (iPhone 15 class) | **Tablet** (iPad) | **Desktop** (Mac) |
|---|---|---|---|
| Canvas pixel ratio | dynamic 1.25–2.0, start 1.75; step −0.125 when the 30-frame mean exceeds 15 ms, +0.125 when under 11 ms for 120 frames | min(dpr, 2), dynamic floor 1.5 | min(dpr, 2) |
| MSAA | 4× | 4× | 4× |
| Shadows | 2 cascades × 1024², 5-tap, cached | 3 × 2048², 9-tap | 3 × 2048², 9-tap |
| AO | baked only + contact decals | baked + GTAO half-res | baked + GTAO half-res |
| Bloom | quarter-res, only when an emitter is in the frustum | half-res | half-res |
| Final pass | AgX + grade + vignette + dither, one pass | same | same |
| Textures | 1024 max, normals 512 except 3 hero materials per walk | 1024, hero 2048 | 1024, hero 2048 |
| Sky dome | 2048×1024 | 4096×2048 | 4096×2048 |
| Visible triangles | ≤ 600 k | ≤ 1.2 M | ≤ 2 M |
| Draw calls | ≤ 180 | ≤ 300 | ≤ 400 |
| Point lights in range | 2 | 4 | 4 |
| Crowd caps | 2.8 table, phone column | midway | desktop column |
| Ground cover radius | 20 m | 35 m | 35 m |
| GPU texture memory | ≤ 110 MB | ≤ 220 MB | ≤ 300 MB |
| Frame target | 60 fps median, 1 % low ≥ 40, never a sustained second under 30 | 60 | 60 |
| Time to first interactive frame | ≤ 4 s (procedural placeholders allowed), full quality ≤ 9 s | | |

Measured on a physical iPhone 15 inside the app's WebView, running the full tour, after 5 minutes (thermal).
Simulator and Mac numbers (`fps.json` today is an M5 Pro at pixel ratio 1) do not count for the phone column.
KTX2 is a **must** on memory grounds, not disk: 20 materials as decoded WebP would be over 250 MB of GPU memory.

### 2.12 Tour UI

The 3D is the subject; the interface is a caption. (Type and colour tokens come from the app's design system;
this fixes behaviour and hierarchy only.)

- **Title card per stop.** As a stop's dwell begins: the stop's short place line in the display serif, large
  (about 28 pt phone, 40 pt desktop), and beneath it, small and italic, the verse reference ("Nehemiah 3:1").
  Lower-left third, over a soft local gradient only as large as the text needs. Fades in 0.6 s, holds 3.5 s,
  fades to the one-line caption. The long descriptive sentence is available on tap, not shown by default.
  At the walk's start the card is the walk's name with a time-of-day subtitle ("first light", "late afternoon").
- **One prompt at a time**, contextual, in letter-spaced small caps at the bottom centre ("TAP · WALK ON",
  "DRAG · LOOK AROUND", "SPACE · NEXT"). Never two. Keyboard hints only where there is a keyboard.
- **Idle fade.** After 2.5 s without input all chrome except the caption line fades to 0; any touch or pointer
  move brings it back in 0.2 s. Measures, Evidence, Sound, state toggles (Storm, Building/Dedication) live in one
  quiet row that appears with the chrome.
- No minimap, coordinates or cubit read-out on screen during the tour by default (they move into Measures).
  The `1c=0.445m` debug-looking line under the caption goes.
- Text never covers the stop's subject: cards sit in the lower-left third and every recomposed stop keeps its
  subject out of that third.

### 2.13 Sound

SHOULD, behind a visible **SOUND** toggle that is **off by default** and remembered; silent under the hardware
mute switch; never autoplays; ducks to zero when the app backgrounds.

- One 40–60 s seamless ambient bed per walk (AAC, 64 kbps stereo ≈ 0.4 MB, or 48 kbps ≈ 0.3 MB), plus at most
  three short positional one-shots/loops per walk attached to real sources (fire crackle at an altar, mallet on
  stone at a work station, water at the pool), with distance falloff. Master level low: −24 LUFS integrated.
- No music, no voice, no chant, no liturgical sound, no reconstructed "ancient" singing — the choirs of Neh 12
  are seen, and heard only as distant indistinct crowd murmur.
- Beds: tabernacle — light desert wind, cloth, a far flock; temple — hilltop wind, doves, distant voices;
  ark — dawn birds, wood creak, breeze in leaves (storm: rain and wind); palace — courtyard air, swallows, faint
  footsteps on stone; Nehemiah — Building: stone-working, distant calls; Dedication: crowd murmur, wind.
- **Sources: CC0 only** — Freesound with the licence filter set to Creative Commons 0, each file's ID, author
  and URL logged in `LICENSES.md`. No CC-BY-NC, no "royalty-free" packs with their own terms. Budget in 5.1.

---

## 3 · Per walk

Three things are **MUST in every walk** and are not repeated in each list: (a) the 2.0 palette conformance pass
on every material and asset; (b) far layers as baked cards (2.5) with distance haze that cools and lightens
(2.4), and at least two back-lit stops; (c) title cards, single prompt and idle fade (2.12). And two are
**SHOULD in every walk**: the ambient-life set named below (2.8) and the sound bed (2.13).

Ranking: **MUST** = the walk fails review without it. **SHOULD** = expected in this version. **COULD** = only
after every MUST in all five walks is green.

### 3.1 Tabernacle (Exodus 25–40) — 12 stops

*The picture:* early morning in the camp. A white linen rectangle glowing against the sun, a dark tent inside
it, a thin column of smoke going straight up, and around it — at a respectful distance — the black tents of a
nation.

**MUST**
1. **Sinai-plain kit** (2.5): flat gravel plain, blocky granite massifs ≥ 500 m away; remove the spiky ridges and
   every sprinkled boulder within 150 m.
2. **The camp.** Levite tents (goat-hair, low, 3–4 m × 6–8 m, guyed) in an interpretive ring starting ≥ 50 cubits
   outside the court on the north, west and south, with the east side before the gate kept open except for a few
   tents set back (Num 3:23–38). Tribal camps as a far field starting ≥ 300 m out (Num 2:2 "at a distance"): about
   120 real instanced tents near, 1 500 impostors far, 12–20 thin cook-fire smoke columns. Tent form and spacing
   are unmeasured: label illustrative in Evidence. The court and tent stay exactly as measured.
3. **Court hangings as cloth.** Linen per 2.7 with back-lit translucency; a 5–8 cm catenary sag between pillars at
   the top edge; hem 2–4 cm off the ground with slight irregular lift; wind sway 2 cm at 0.3 Hz travelling along
   the fence, phase-offset per bay; visible attachment to silver hooks and bands (Ex 27:10–11). Pillars: bronze
   sockets seated in the gravel with a scuffed ring, silver capitals and bands, guy cords (rope material) to
   bronze pegs with real tension lines.
4. **The four coverings** rebuilt as four materials: linen with cherubim inside; goat-hair in eleven sewn strips
   with the sixth doubled at the front (Ex 26:9); rams' skins dyed red (madder red-brown, **not** bright red) as
   individual stitched skins; the outer covering as larger hides, dull grey-brown. Edges show the layer stack
   at the east end as today's tour stop 2 intends. The present brown "camouflage" pattern goes.
5. **Bronze altar**: working-bronze material, grating visible, soot and heat tint, a low real fire (emissive
   sprites + one flickering point light), smoke column 18–24 soft particles rising 15 m and shearing gently.
   Ash and scuffed ground around it; carrying poles through rings.
6. **Holy place interior**: baked bounce; room cube map; exposure zone −1.3 stops relative to the court, eased;
   the only light is the seven lamps (one point light at the lampstand, 2000 K) plus the faint warm leak through
   the door screen. Gold boards show sheet seams and reflect the lampstand as a soft highlight, not a mirror.
   The linen ceiling with cherubim is readable but dim.
7. **Lighting, shadows, fog, post** per section 2 with the morning rig.

**SHOULD**
- 8–14 figures: two priests in white linen near the altar and laver (≥ 8 m from the stop cameras), Levites at
  the gate, a small group of Israelites with a lamb and a goat *outside* the gate, facing in. Nobody inside the
  tent.
- Laver: burnished bronze with a still water surface reflecting sky (its size stays "not recorded").
- Footpath wear from gate to altar to laver to tent door.
- A few acacias and broom shrubs along a dry runnel 80–150 m off.
- **Atmosphere:** altar smoke back-lit by the low sun; embers at the altar; a thin incense haze before the veil
  (6–10 wisps); dust motes in the sliver of sun at the door screen's edge; low dust where figures walk in the
  court.
- **Ambient life:** a small flock of 8–12 sheep and goats grazing near the Levite tents with a shepherd; two
  doves on the fence rail; a donkey tethered by a tent; a raven far overhead.
- **Sound bed** per 2.13.

**COULD**
- Pillar of cloud: **no** — do not attempt; not in scope and too easy to get wrong.

**Tour recomposition**

| Stop | Now | Change to frame |
|---|---|---|
| 1 whole court | high oblique, court small against mountains | Lower and longer lens: eye ≈ 22 cubits, from the east-south-east, so the gate screen is lit, the linen fence back-lit on the far side, the camp ring and far tents fill the middle distance and the massif sits in haze above. Court occupies the middle third. |
| 2 four coverings | aerial over empty desert | Drop to eye ≈ 12 cubits, 20 cubits off the tent's south-east corner so the layer stack at the front edge is the subject. |
| 3 outside the gate | fine | Add 3–5 figures' backs 6–10 m ahead, screen colours in sun. Pitch 0. |
| 5 altar | fine | Fire and smoke in frame, tent door soft behind; a priest mid-ground left. |
| 7 tent door | | Five pillars, screen, the dark interior just visible: exposure stays outdoor here so the inside reads dark. |
| 8 lampstand | | The lampstand is the light source of the shot; table across the room in its glow. |
| 11 before the veil | | Veil fills 60 % of frame height, cherubim readable, incense altar foreground right. |
| 12 through the veil | **unchanged** | Keep the current teaching-cutaway logic, caption and camera exactly. Art change only: materials, the room's own reflection cube, no added glow, no figures. |

**Pass / fail**
- [ ] No mountain peak sharper than a 60° apex in any shot; no boulder within 150 m of the court.
- [ ] Stop 1: tents visible in near ring and far field; smoke column vertical; sunlit/shadow ratio on linen 4–6 : 1.
- [ ] East fence glows when seen from inside the court against the sun; pillar silhouettes visible on it.
- [ ] Hangings visibly sag and move; no hanging is a flat plane.
- [ ] Four coverings distinguishable by material at stop 2 without the caption.
- [ ] Holy place: with lamps disabled in a debug shot the room is nearly black (proves no leaking sky light).
- [ ] Gold: no pixel of gold above display white except lamp reflections; hue stays yellow-gold, not orange or lemon.
- [ ] Stop 12 camera path, caption and veil behaviour byte-identical to today.

### 3.2 Solomon's temple (1 Kings 6–7; 2 Chronicles 3–4) — 14 stops

*The picture:* crisp morning on a limestone hill. A tall, plain, pale house with two bronze pillars catching the
sun, a court busy with bronze, and inside, a long gold room lit by ten lampstands.

**MUST**
1. **Jerusalem-hills kit.** The bare cone and alpine spikes go. Moriah is a rounded summit with ledges and
   retaining terraces; the City of David ridge falls away south with a suggestion of houses (reuse Nehemiah's
   house kit, 3.5) and the palace precinct massing sits south of the court at the palace walk's own coordinates
   so the two walks agree.
2. **Stone that is built.** House walls in sawn ashlar: courses 1 cubit high **(interpretive, labelled)**, bond
   pattern turning every corner, "stone prepared at the quarry" (1 Kgs 6:7) so joints are tight (4 mm). Side
   chambers show their three storeys with the offset ledges of 1 Kgs 6:6 readable in the wall profile. Recessed
   framed windows (6:4) have real depth (≥ 1 cubit reveal) and shadow.
3. **Court and inner-court wall** as three courses of hewn stone and a course of cedar beams (1 Kgs 6:36), beam
   ends showing, weathered-cedar material.
4. **Jachin and Boaz** in burnished bronze with the capitals' network, chains, two rows of pomegranates and
   lily-work modelled or normal-mapped at ≥ 1 mm relief fidelity — they are the hero objects of stop 4 and must
   hold at 3 m. Counts as currently built.
5. **The sea**: burnished bronze, gourds under the brim as geometry (two rows), twelve oxen in threes facing the
   four quarters with real ox form (the oxen are cast bronze: sculpt one ox for this in Blender, instanced 12×,
   illustrative form, measured count and arrangement in code), a still water surface with sky reflection.
6. **Altar** (2 Chr 4:1): working bronze, fire, smoke column, ramp worn.
7. **Hekhal interior**: baked bounce, room cube, exposure zone −1.6 stops. Carved gold walls (cherubim, palms,
   open flowers as now) with the library gold response; cypress/gold floor showing plank lines; ten lampstands
   as the light (two grouped point lights, phone; four, desktop); narrow high windows giving faint cool slits.
   Depth must read: far end 40 cubits away visibly dimmer and hazier (interior fog off; use light falloff).
8. **Stop 12, the oracle:** **keep the current tour logic** and camera. Art only: room cube, olive-wood/gold
   cherubim surface response, deepest exposure of the walk (−2.2 stops), no added light source, no glow, no
   figures, no particles.

**SHOULD**
- 20–40 figures: priests in white at the altar and lavers (≥ 8 m from stop cameras), Levites on the porch
  steps, worshippers in the court. Nobody inside the house in the tour shots except one or two priests at ≥ 12 m
  in the hekhal, backs turned, at the lampstands (optional; drop if the model does not hold).
- Ten lavers on wheeled bases with panel reliefs as built (1 Kgs 7:27–37), burnished bronze.
- Porch steps and threshold worn at the centre; doors with leaf thickness, pivots, gold overlay seams.
- **Atmosphere:** altar smoke drifting across the sun; a soft shaft through the porch door into the hekhal with
  dust in it; incense haze at the gold altar; Kidron haze below the mount; far layers of the Mount of Olives.
- **Ambient life:** doves on the court wall and porch cornice, a few taking off as the tour passes at ≥ 10 m;
  swallows over the roof; sheep and a donkey outside the court gate.
- **Sound bed** per 2.13.

**COULD**
- Olive leaves drifting across the court on the wind.

**Tour recomposition**

| Stop | Change to frame |
|---|---|
| 1 from below | Keep the low viewpoint but through an olive terrace: trees and a terrace wall foreground, the house small, bright and exact on the skyline with haze behind. |
| 2 whole house | Lower (eye ≈ 40 cubits), from the south-east so the sun models the east front and south side; court furniture readable; palace massing lower right. |
| 4 pillars | Stand 14 cubits off, pitch ≤ 8°, one pillar full height at left third, the other partly behind, porch door dark beyond. A priest on the steps for scale. |
| 6 sea | Three-quarter view, oxen in two groups visible, sky in the water, the house behind out of the sun. |
| 8 lampstands | Along the south row so five lampstands recede; gold wall catches each. |
| 13 roof (cut) | Keep; add parapet, roof plaster material, view over the hills kit to the Mount of Olives. |

**Pass / fail**
- [ ] No spiky mountain; the hill reads as Jerusalem (ledges, terraces, olives) in stops 1, 2, 14.
- [ ] Courses turn corners and align across openings; window reveals cast shadow.
- [ ] Pillars and sea hold at 3 m: pomegranates and gourds are countable.
- [ ] Bronze is golden-brown, not orange; gold is not orange and not lemon.
- [ ] Hekhal is lit by its lampstands: disabling them makes the room dark; far end visibly dimmer than near end.
- [ ] Stop 12 path/caption unchanged; no new light or effect in the oracle.
- [ ] A figure is in frame at stops 2, 3, 4, 5, 6.

### 3.3 Noah's ark (Genesis 6–8) — 16 stops

*The picture:* a damp dawn. A black, tar-streaked timber wall longer than you can take in, low sun raking every
plank, mist in the trees, a yard full of the mess of building it, animals arriving in a line.

**MUST**
1. **River-plain kit**; replace all icosahedron trees with the woodland of 2.6 in clumps; saturation cap; mist
   (height fog ρ 0.0016, denser below 4 m) lying in the low ground.
2. **Hull as carpentry.** Planking per 2.7 with real seams and butt joints, trenails as a normal-map dot pattern
   at frame lines, **pitch that behaves like pitch** (runs, drips, gloss variation, bare patches). The external
   grid of posts and rails currently reads as scaffolding welded to a crate: either make it legibly a frame
   (posts with shoulders, rails let in, wedged joints, end grain) or lighten it; it must not be the same value as
   the panels behind. Keel blocks/shores under the hull in the yard with wedges.
3. **Construction yard** (all illustrative, all outside the measured hull): timber stacks, a sawpit, two pitch
   cauldrons on fire pits (`ph-stone_fire_pit`) with smoke, adze-chip litter, ruts, a ramp to the door with
   cleats. `ph-tree_stump_01`, `ph-dead_tree_trunk`, `ph-dry_branches_medium_01` belong here.
4. **Interior decks**: baked bounce is the whole look. Dark, warm, lit only by the door, the light opening under
   the roof and (interpretive) a few oil lamps at 2000 K on posts — one point light per 30 cubits at most, phone
   2 in range. Exposure zone −2.0 stops. The 300-cubit nave must show depth by lamp pools receding into dark.
   Stalls: hurdles and rails with adze marks, straw (alpha cards) on the floor, clay jars and baskets (project
   models) in the stores.
5. **The rainbow.** Today a ribbon-mesh bow is visible in dawn mode at stop 2, where the caption puts us before
   Gen 7:16; the bow belongs to Gen 9:13. Remove it from every pre-flood view. If it is kept at all, it appears
   only at stop 16 (roof covering, Gen 8:13 — still before 9:13, so my recommendation is to **remove it from this
   walk entirely**). If the owner rules it stays somewhere, it must be an additive, soft-edged, physically placed
   primary bow (42° from the antisolar point, red outside), never a solid banded strip. → flagged in 7.
6. **Storm mode**: overcast HDRI, sun off, exposure −0.5 stop, fog ρ 0.004, rain as streaks with depth fade (no
   sheets of white lines), wet response on hull and ground (roughness −0.25, albedo ×0.8), puddles in the yard
   ruts reflecting sky. No lightning strobe.

**SHOULD**
- The eight people (Gen 7:13) at work or at the door, never closer than 6 m to a stop camera; existing ark
  figures re-shaded to the dress rules.
- Animals: the arriving line in pairs at walking pace toward the ramp, 20–30 visible, using existing models
  (camel, ass, ox, sheep, goat) plus `qt-stag` beyond 80 m only; doves and the raven at the light opening (stop
  13) as now.
- Roof: king-post trusses with pegged joints as built, roof covering as overlapping boards with pitch.
- **Atmosphere:** ground mist among the trees with soft sun rays between trunks; cauldron smoke; dust and straw
  motes in the beam from the door and the light opening; midges over the meadow at dawn.
- **Ambient life:** birds crossing in twos and threes; a dog-sized animal is **not** invented — use what the
  text has: doves and the raven at the opening, oxen chewing in a stall, a goat on the ramp.
- **Sound bed** per 2.13 (dawn and storm variants share one file budget: storm is rain layered over a lowered
  dawn bed).

**COULD**
- Leaves drifting from the woodland edge.

**Tour recomposition**

| Stop | Change to frame |
|---|---|
| 1 aerial | Lower, from the bow quarter into the sun's side-light: hull on a diagonal, yard and smoke in front, river catching light beyond, woodland and mist. No bow. |
| 2 beside the hull | Eye level, 12–15 cubits off the hull, looking along it so it vanishes into mist; a figure and a timber stack in the first 10 m for scale. Pitch ≤ 8°. This must be the money shot. |
| 3 the door | Door leaf with thickness and battens, ramp, dark interior with one lamp visible inside. |
| 5 lower deck | One-point perspective down the nave; lamp pools; straw; nothing blown out. |
| 12 third deck | Trusses overhead marching away, light from the opening raking across them. |
| 15 looking out | Interior nearly black frame around a bright, correctly exposed landscape (expose for outside; ease back). |

**Pass / fail**
- [ ] Zero lollipop trees; foliage saturation ≤ 45 %.
- [ ] Stop 2: planks, seams and pitch runs visible; hull fades into mist; a human for scale.
- [ ] No rainbow in any pre-flood shot.
- [ ] Interior: mean luminance of stop 5 frame < 25 % of stop 2 frame; lamps are the brightest things.
- [ ] Frame vs panel value separation on the exterior ≥ 15 %.
- [ ] Storm mode: no hard shadows anywhere; wet surfaces visibly glossier; rain does not alias into a moiré.

### 3.4 Solomon's palace (1 Kings 7:1–12; 10:14–21) — 13 stops

Summary here; the full building plan is section 4.2.

*The picture:* late afternoon. Honey light raking sawn white stone, a court wall with a weathered cedar course,
and inside the great house a forest of cedar trunks with three ranks of sun-shafts falling across five hundred
gold shields.

**MUST** (detail in 4.2)
1. Jerusalem-hills kit; **the dunes go**. The temple on Moriah to the north is the temple walk's own model at
   its real massing, in haze.
2. All box masses rebuilt as masonry buildings: plinth, coursed sawn ashlar, door and window reveals, cornice
   and parapet, flat plastered roofs. No red plank roofs. No black-brown wall cap.
3. Court paving per 2.7 (the bright checker goes), with drainage falls, wear paths, and a dirt line at walls.
4. South gate recomposed and remodelled (4.2).
5. Cedar hall: columns, beams, windows, shields, gallery per 4.2; baked bounce; real shafts; exposure zone −1.4.
6. Throne per 1 Kgs 10:18–20 (4.2), lions sculpted, throne empty. Exposure zone −1.7.
7. 30–60 figures in the court and porches (officials, guards with spear and shield at the gates, servants
   carrying), none in the throne hall nearer than 10 m to the throne, none on the throne steps.

**SHOULD**
- Porch of Pillars with proto-Aeolic capitals on stone pilasters (4.2).
- Solomon's own house and the house for Pharaoh's daughter (7:8) as closed, plain façades "of like workmanship",
  unmeasured and labelled so.
- Potted pomegranate and fig, a cistern head, tethered mules at the south approach.
- **Atmosphere:** the three ranks of shafts with dust in the cedar hall; evening haze over the City of David;
  long cool shadows across warm paving; the temple in a paler, cooler far layer.
- **Ambient life:** swallows wheeling over the court; doves on the court wall's cedar course; a mule flicking
  its ears at the gate; a cat-free, peacock-free court — apes and peacocks (1 Kgs 10:22) are tempting and are
  **not** added (no asset would hold up, and they would become the subject).
- **Sound bed** per 2.13.

**COULD**
- A servant crossing the hall far end through the shafts, as a moving silhouette.

**Tour recomposition**

| Stop | Now | Change to frame |
|---|---|---|
| 1 Great Court | high, flat, buildings as blocks on dunes, temple a toy on a hilltop | Eye ≈ 45 cubits from the south-west so the afternoon sun models every south and west face; court wall leads in from lower left; temple in haze upper right at true size. |
| 2 South gate | 8 cubits from the gate, tilted up, giant brown slab lintel fills the top | Stand 34 cubits south on the approach (≈ z −170), eye 4 cubits, pitch ≤ 6°. Gate centred in the middle third, wall running to both edges, guards at the jambs, the cedar hall's roofline over the wall. |
| 3 inside the court | | Hall's long south wall at a 30° oblique so three window ranks recede; figures crossing. |
| 4 colonnade | good bones | One-point down a column row; shafts crossing; gold bucklers catching on the columns. |
| 6 shields | | Raking view along the wall of large shields so each shows hammer marks and a different highlight. |
| 7 upper gallery | | The signature interior: looking down the 100-cubit hall through the shafts. Balustrade foreground. |
| 11 throne | | Low, centred, 9 cubits back, six steps and twelve lions in symmetric perspective, the throne lit by the hall's window light from one side, the rounded back against carved cedar. Empty. |
| 13 north terrace | | Temple across the saddle with stair, court wall coping foreground, golden light. |

**Pass / fail**
- [ ] No dune; no pure-white pixel on stone in sun; no near-black wall cap.
- [ ] Every building shows plinth, coursing, reveals, cornice, parapet; no visible red plank roof.
- [ ] Stop 2 pitch ≤ 6°, verticals parallel to the frame edge within 1°.
- [ ] Cedar hall: 60 columns with bases and timber bolsters; three window ranks produce three ranks of light;
      shafts ≤ 6 % opacity; shields countable (200 + 300) and none identical in highlight to its neighbour.
- [ ] Throne: 6 steps, 12 + 2 lions that read as lions at 6 m, rounded top at the back, armrests, footstool
      (2 Chr 9:18); ivory and gold both present; nobody on it.
- [ ] A figure in frame at stops 1, 2, 3, 8, 12, 13.

### 3.5 Nehemiah's Jerusalem (Nehemiah 2–4; 6; 8; 12) — 14 stops

Summary here; the full plan is section 4.1.

*The picture:* first half, a city at work — scaffold poles, dust, families at their stretch of wall, a man with
a trowel and a sword. Second half, the same wall finished in gold light with two choirs walking it.

**MUST** (detail in 4.1)
1. Two states, **Building** and **Dedication**, switched by tour stop (1–6 Building, 7–14 Dedication) with a
   1.2 s dissolve, and by a toggle in free walk (the ark's Storm button is the precedent).
2. Wall rebuilt as masonry with old/new work, towers and gates with real structure.
3. The city inside the wall: sparse on purpose (Neh 7:4) but **ruined-and-recovering**, not empty.
4. Builders, guards, scaffolds, rubble (Building); doors hung, choirs, assembly, booths (Dedication).
5. Jerusalem-hills kit with Kidron and Hinnom reading as valleys with haze in them.
6. Stops 1, 2, 3, 5 and 12 recomposed (4.1).
7. Cascaded shadows and the AO bake matter most here; the current 780-unit single shadow map goes.
8. **Evening light on the walls** in Dedication: stops 7–9 and 14 are shot across the low sun so the wall's
   west faces are gold, east faces cool, and the valleys hold blue haze; the Mount of Olives and wilderness
   ridges are far layers.

**SHOULD**
- **Atmosphere:** Building — warm work dust back-lit at every station, shafts through gate passages, lime-pit
  smoke; Dedication — clear golden air, altar smoke at the temple, chaff on the breeze.
- **Ambient life:** swallows over the walls (both states); sheep driven in at the Sheep Gate; a donkey by the
  Valley Gate; doves on house roofs; goats on the west-hill ruins.
- **Sound bed** per 2.13, one per state.

**Pass / fail** — in 4.1.

---

## 4 · Deeper plans

### 4.1 Nehemiah's Jerusalem

**What Scripture fixes, and what it does not.** Fixed: the order of gates and towers round the circuit (Neh 3),
1 000 cubits from the Valley Gate to the Dung Gate (3:13), the names, who built where, Ezra's wooden platform
and the thirteen beside him (8:4), the two choirs' routes (12:31–40), the temple's 60-cubit height and width
with three courses of great stones and one of timber (Ezra 6:3–4). **Not fixed:** wall height and thickness,
tower sizes, gate plans, house counts. Everything unfixed is interpretive, stays within the envelope the code
already uses (so tour collision and `wallTop` are untouched), and is labelled in Evidence. Geometry changes
below are **surface and articulation inside the existing envelope**: no wall line, top height or gate position
moves.

**A · The wall as masonry**

- **Two campaigns visible in every stretch.** Lower 40–60 % (varying along the circuit, with a ragged stepped
  join): *old work* — larger roughly squared blocks (0.6–0.9 m long, 0.4–0.5 m courses), weathered grey-buff,
  spalled arrises, soot-blackened patches rising from the base near every gate (the gates were burned: Neh 1:3;
  2:13). Above: *new work* — smaller rough coursed fieldstone (0.25–0.5 m, 0.25–0.3 m courses), paler and
  fresher, pale mortar. Some burned, reddened stones reused in the new work, about 1 in 12 (Neh 4:2). This one
  decision tells the story without a caption.
- **Batter:** outer face leans in 1 in 20 over the lower third (inside the current thickness). Offsets: a
  projecting footing course 0.3 m at ground where the wall stands on rock; on slopes the base steps down in
  1-course steps following the ground — never a straight diagonal slicing the hill.
- **Coursing is real:** course lines horizontal and continuous through corners and tower returns; vertical joints
  staggered; generated in the shader from world position (so it survives cubit rescale) with a normal + AO +
  per-block value jitter ± 6 %, and with **geometry for the top two courses and all arrises within 30 m of a tour
  path** (bevelled blocks, a few missing or proud stones) so the silhouette is not a ruler line.
- **Parapet:** walk paved with flags, drain spouts every 12–15 m, parapet with a coping course. Merlons 0.9–1.1 m
  wide with 0.5–0.6 m gaps and a weathered cap — today's are uniform dice. In Building state specific stretches
  (C below) have no merlons yet.
- **The Broad Wall** (3:8; 12:38): its thickness reads from the walk on top (stop 5) — a visibly wide platform,
  old massive masonry almost to the top, a heavier coping. Its 16-cubit figure is Avigad's excavation, not
  Nehemiah's text; see 7.
- **Drafted-margin ashlar** is used *only* at gate jambs and passage vaulting stones, tower quoins, and the
  temple platform (4.1 E). A hurried 52-day wall built by families in drafted ashlar would be false luxury.

**B · Gates and towers**

Ten gates and four named towers, each within its current footprint (`GATE_HALF`, `PASS_HALF`, `PASS_CLEAR`,
tower `half/proj/rise` unchanged).

- **Gate anatomy** (shared kit, parameterised): two flanking towers/piers projecting from the wall with quoined
  corners; a recessed passage with **two pairs of piers forming guard recesses** (a four-chamber plan in the
  larger gates — Sheep, Fish, Valley, Water — a simple two-chamber in the lesser); a flat timber lintel
  structure — "they laid its beams" (3:3, 6): three to five squared timber beams side by side on stone corbels,
  ends showing, **not one giant slab**; paved threshold with a raised stone sill, pivot sockets and a central
  bolt hole; benches along the passage walls. Passage interiors get baked bounce: cool, shadowed, a bright
  city or valley beyond.
- **Doors, bolts and bars** (3:3, 6, 13–15): two timber leaves ≈ 0.12 m thick, vertical planks on ledges,
  pivot posts into sockets, a horizontal bar in iron-strapped brackets, bronze or iron strap bands with nail
  heads. *Building state:* **leaves not hung** (Neh 6:1 — "I had not yet set up the doors in the gates"): at
  Sheep, Fish and Old Gates the leaves lie on trestles or lean on the jamb with carpenters at them; elsewhere the
  opening is empty with a timber barricade. *Dedication:* hung, standing open.
- **Sheep Gate** (3:1): the present blank "consecration frieze" block stays blank or goes; no carving, no text.
- **Fountain Gate** (3:15): the roof Shallun built — a pitched or flat timber roof over the passage with rafters
  and reed/plaster covering, readable from stop 10.
- **Towers** (Meah, Hananel, Furnaces, the great projecting tower at Ophel): quoined corners, an offset string
  course, slit windows with reveals, a timber-floored top stage with parapet; a door from the wall-walk. The
  braziers on Hananel and Furnaces: small, real fire, visible smoke by day; no orange glow ball. The Ophel
  tower projects as coded (3:25–27) with the wall of Ophel reading as a distinct heavier stretch.
- **Wall stairs:** worn treads, no handrail, a low curb.

**C · Building state (stops 1–6; Neh 3–4, 6:1)**

The wall is closed to full height ("no breach left in it", 6:1) so the walk and collision are unchanged; what
is unfinished is the top, the gates and the dressing.

- **Scaffolding:** pole-and-lashing timber scaffolds (poles 8–12 cm, rope lashings, plank and wattle platforms,
  ladders of two poles and lashed rungs), 2–3 lifts high, at about 14 stations: Sheep Gate, both north towers,
  Fish and Old Gates, two bays of the Broad Wall, Tower of the Furnaces, Valley Gate, one stretch of the west
  wall, Dung Gate, Fountain Gate, the Ophel tower, Horse Gate. Parapet/merlons absent on the scaffolded bays.
  Earth-and-rubble ramps at three stations for hauling stone.
- **Material of the work:** stacks of squared blocks, timber baulks, lime/mortar pits with white spill, water
  jars, baskets, wooden sledges and rollers, levers, mallets, plumb lines on the wall face (a cord and a weight).
  **Rubble** in long heaps along the inner foot of the wall and choking the east slope (4:10 — "there is too
  much rubble"; 2:14 — no room for the animal to pass). Burned beams among it near gates.
- **People — about 240 on desktop, 120 on phone**, in work gangs of 5–9, one gang per station plus carriers on
  the paths between: masons setting and tapping stones, two men on a lever, a rope gang hauling a sledge up a
  ramp, load-bearers with baskets on shoulders — **one hand to the load, a weapon in the other** (4:17);
  builders with **a sword at the side** (4:18); behind the wall at the lowest, most exposed places **armed
  families with swords, spears and bows** (4:13) and the officers behind them (4:16); one **trumpeter** beside a
  cloaked figure on the wall near the Valley Gate (4:18) — unlabelled, the caption may name him. Variety the
  text gives: priests in white at the Sheep Gate (3:1), men and **daughters** working together at one station on
  the west side (3:12), a goldsmiths' and a perfumers' gang distinguished only by finer mantles (3:8). No station
  is unmanned ("the people had a mind to work", 4:6).
- **Animals:** donkeys with pannier baskets on the rubble paths, two ox teams on sledges.
- **Air:** warm low dust layer (2.4), small dust puffs where rubble is tipped (≤ 6 emitters), thin smoke from
  lime pits and cook fires.

**D · Dedication state (stops 7–14; Neh 8; 12:27–43)**

- Scaffolds, ramps, stacks and rubble heaps gone (a little swept rubble remains at the wall foot); doors hung
  and open; all merlons present; new work still visibly paler than old.
- **Two choirs on the wall** (12:31–40): each a procession of ~60 visible figures (phone 30) in order — singers
  (Levite musician archetype) with cymbals, harps and lyres (12:27), then leaders, then priests with trumpets
  (12:35, 41) — one moving south-then-east from the Valley Gate toward the Dung and Fountain Gates, the other
  north along the Broad Wall past the Tower of the Furnaces, both ending standing in the temple court (stop 14).
  Walking pace 0.9 m/s, two or three abreast as the wall-walk allows. The tour walks *behind* the first choir at
  stops 7–9 at ≥ 10 m.
- **Water Gate square** (stop 12; Neh 8:1–8): the wooden platform as coded, with **Ezra and thirteen men, six on
  his right and seven on his left** (8:4), an open scroll with ruled tone only, and an assembly of about 400
  (phone 180) standing — men, women and older children (8:2–3) — facing the platform, Levites among them (8:7).
  This is the one crowd shot of the app; it uses the MID/FAR tiers and must hold 60 fps on phone.
- **Booths** (8:14–17): leafy booths of olive, myrtle and palm branches on a dozen flat roofs and in the square's
  margins and the temple court — small, green-brown, obviously temporary.
- Women and children visible on roofs and in the temple court (12:43).

**E · Zerubbabel's temple and altar (stop 14)**

- Sixty cubits high and sixty wide (Ezra 6:3); length is not given — keep whatever the code uses and say so.
- "Three courses of great stones and one of timber" (6:4): make the courses **great** — blocks 2–3 cubits long
  with drafted margins on the platform and lower wall, a visible squared-timber course above each three, beam
  ends at corners. Plain, strong, clearly humbler than Solomon's (Ezra 3:12; Hag 2:3): no gold on the exterior,
  no carving.
- Altar on its base (Ezra 3:3): unhewn-stone look (rough stone material, plastered), fire and smoke column.
- Interior: stays dim and simple; the lampstand, table and incense altar as built; the veil closed; **no ark**
  and nothing shown beyond the veil.

**F · The city inside**

"The city was wide and large, but the people within it were few and no houses had been built" (7:4), yet many
repaired "opposite his own house" (3:10, 23, 28–30). So:

- **About 140 houses** (instanced from 5 modules: single room, two-room, courtyard house, two-storey with outer
  stair, roofed workshop): mud-plastered fieldstone, flat roofs with parapets and roof rollers, small high
  windows, wooden doors, an outside oven or cistern head. Clustered densely along the City of David ridge and
  Ophel and near the temple; a thinner scatter by the west gates. **About 40 % are ruins**: wall stumps 0.5–2 m,
  collapsed mud roofs, weeds, fire-blackened door jambs — more ruin toward the west hill, which is mostly
  terraces, rubble fields, a few vineyards and olives. The eight houses and red roofs of today go.
- **Streets:** beaten-earth lanes 2–3 m wide between house clusters, a main stepped street down the City of
  David (the stairs of 3:15; 12:37, as coded) with worn treads, low terrace walls, washing on a line, jars at
  doors.
- **Pool of Shelah and King's Garden** (3:15): pool edge in old masonry, still dark water with reflection, reeds;
  the garden as irrigated terraces — the one place with deep green, date palms, pomegranate, vines on trellises.
- Life (both states, ~40 figures): women at the pool with jars, a man with a donkey, children on a roof, sheep
  driven in at the Sheep Gate.

**G · Tour recomposition**

| Stop | Now | Change to frame |
|---|---|---|
| 1 full circuit | eye 156 cubits over a tan void; wall reads as a toy; hard green/tan terrain split | **Building state.** Come down to eye ≈ 95 cubits over the south-west shoulder, looking north-east up the City of David to the temple. The frame holds: scaffolds and dust along the near wall, the houses on the ridge, the temple against the Mount of Olives, Kidron in haze on the right. Wall occupies a strong diagonal. |
| 2 Sheep Gate | 24 cubits out, tilted up at the lintel | Stand ≈ 40 cubits north-north-east of the gate (≈ x 166, z 380), eye 4, pitch ≤ 6°: gate in the middle third at a 20° oblique, flanking tower, scaffold on the left bay, priests working, door leaves on trestles, sheep foreground. |
| 3 Meah and Hananel | between the towers 28 cubits from the wall looking up — frames blank slabs | Stand outside to the north-west (≈ x −2, z 392), eye 4.2, look east-south-east toward (70, 346): the wall runs away at ~33° so **Hananel is near, Meah behind it, the Sheep Gate beyond, and the temple rises over the wall** — four depths. Scaffold on Hananel, a rope gang at its foot. Pitch ≤ 8°. |
| 5 Broad Wall (cut) | on the wall | On the wall-walk looking south along its width: masons finishing the parapet on the right, a block stack and the drop to the valley left, Tower of the Furnaces ahead, guards with spears. The *width* is the subject: put two people side-by-side-by-side across it. |
| 7 Valley Gate | | **Dissolve to Dedication** on arrival. From the wall-walk beside the gate tower: the two choirs forming and parting, trumpets catching low sun. |
| 10 Pool and Fountain Gate (cut) | | Low over the pool: reflection of the roofed gate and palms, women with jars, green terraces. |
| 12 Water Gate square (cut) | | From the back of the assembly, slightly raised (eye 6 cubits on a house step): heads and shoulders foreground, platform with fourteen figures in the middle third, the great Ophel tower and wall behind, booths on roofs at the edges. |
| 14 temple and altar (cut) | | Court with both choirs standing either side, altar smoke rising straight, the plain great-stone house behind in warm side-light. |

**H · Pass / fail**

- [ ] No stop frames a wall face with fewer than two of: course lines, a join between old and new work, a
      figure, a scaffold or door, a tower corner.
- [ ] Old and new work distinguishable in every wall shot; soot at every gate in Building.
- [ ] Wall base steps with the ground; no diagonal cut through terrain; dirt skirt at every foot.
- [ ] Merlons are not uniform cubes; coping present; parapet absent on scaffolded bays in Building.
- [ ] Gates: multiple lintel beams with end grain, piers and recesses in the passage, sill and pivot sockets;
      doors off in Building (6:1), on and open in Dedication.
- [ ] Building: ≥ 12 scaffold stations, every one manned; at least one basket-carrier with a weapon in the other
      hand and one mason with a sword at his side identifiable in stops 2, 3 or 5; the trumpeter present.
- [ ] Dedication: two processions on the wall in the order of 12:31–40; Ezra + 13 (6 right, 7 left) countable
      at stop 12; scroll shows no glyphs.
- [ ] City: ≥ 120 houses visible from stop 1, clearly sparser and more ruined to the west; no red roofs.
- [ ] Stop 1: Kidron and Hinnom read as valleys with haze; terrain has no hard colour boundary.
- [ ] Phone, stop 12: ≥ 55 fps with the assembly on screen.
- [ ] `wallTop`, gate positions, tower footprints and all existing tour collision unchanged (diff the plan
      object before/after).

### 4.2 Solomon's palace

**What Scripture fixes.** House of the Forest of Lebanon 100 × 50 × 30 cubits; four rows of cedar pillars with
cedar beams on them; cedar covering above on the forty-five, fifteen in a row; window frames in three rows,
window facing window in three ranks; doorways and posts squared (7:2–5). Hall of Pillars 50 × 30 with a porch,
pillars and a canopy in front (7:6). Hall of the Throne panelled in cedar from floor to rafters (7:7). His own
house and Pharaoh's daughter's "of like workmanship" (7:8). All of costly stones, cut to measure, **sawn with
saws inside and out, from foundation to coping**; foundation stones of ten and eight cubits; the great court
with three courses of hewn stone and a course of cedar beams (7:9–12). 200 large shields of beaten gold, 300
small; vessels of gold (10:16–17, 21). The throne: ivory overlaid with fine gold, six steps, a rounded top
behind, armrests, two lions beside the armrests, twelve lions on the six steps, one at each end of each step
(10:18–20); a gold footstool (2 Chr 9:18). **Not fixed:** column diameter and form, capitals, window sizes, roof
form, court size, door sizes, lion size and style, positions of the buildings relative to each other. All
existing coded dimensions stay.

**A · Stone**

- **Sawn ashlar is the text's own word**, so this is the one walk where masonry is *fine*: flat sawn faces, 4 mm
  joints, crisp arrises with a 3 mm chamfer, courses 1–1.25 cubits high, blocks 2–4 cubits long in regular
  bond, headers at corners. Value jitter ± 4 %; a faint saw-kerf direction per block (normal only).
- **Foundation course**: the 8- and 10-cubit stones (7:10) shown as a visible plinth of huge blocks — lengths
  alternating 10 and 8 cubits, 2 cubits high **(height interpretive)**, with drafted margins, projecting 0.25 cubit.
  A visitor standing beside one should feel it: put a figure next to it at stop 2 or 3.
- **Coping** ("from foundation to coping"): every wall ends in a projecting coping/cornice course (cavetto or
  plain 0.5-cubit projection), with a parapet behind on roofs.
- **Court wall** (7:12): three ashlar courses then **one course of cedar beams** — beams laid lengthwise, ~1
  cubit square, scarf joints every 12–18 cubits, cross-tie ends showing every 6 cubits, weathered silver-brown.
  A stone coping above it is *not* in the text: leave the cedar as the top with a slight weather bevel. It must
  read as timber at 20 m (end grain, checks, joints), not as a dark stripe.
- **Roofs:** flat, on cedar beams (beam ends visible under the cornice at 1.5–2 cubit centres), finished in lime
  plaster with a gentle fall to spouts, parapet all round. From above: pale plaster, patched, with a stair
  hatch — not red boards.
- Weathering: 5 % darker streaks below beam ends and spouts; dust on ledges; worn threshold centres.

**B · House of the Forest of Lebanon**

- **Columns (4 × 15 = 60 as coded; LXX 45 noted in Evidence as now):** cedar trunks 1.5 cubits at the base
  tapering to 1.25 at the top **(interpretive)**, adze-faceted (16 flats softened), on plain stone bases (a
  square plinth and a low torus drum, 0.75 cubit total), with a **timber bolster/bracket** under the beam (a
  1.5-cubit-long shaped block) rather than any classical capital. A bronze or gold band is not in the text:
  none. Each column carries its five bucklers (300 ÷ 60 as coded) on pegs — stagger heights slightly so the
  highlights do not line up like a spreadsheet.
- **Beams and ceiling:** squared cedar beams on the pillars, joists over them, plank deck: three structural
  layers visible from below, with end grain and pegged joints. The "forty-five, fifteen in a row" stay as coded.
- **Windows:** three ranks, facing each other (7:4–5) as coded, each with a squared cedar frame of real section
  (0.5 cubit), a reveal the thickness of the wall, and a lattice of square bars (interpretive) fine enough to
  read as a window, coarse enough not to alias (bars ≥ 3 px at stop distance, otherwise LOD to a mask).
- **Light:** the afternoon sun through the south ranks makes three ranks of patches marching across floor,
  columns and north wall; that is the composition of stops 4, 5 and 7. Shafts per 2.9 (≤ 6 %, dust motes).
  Baked bounce warm from the cedar: the hall should feel amber without any tint in the grade.
- **Floor:** broad cedar boards with butt joints and wear lanes on the axis; not glossy (roughness ≥ 0.45).
- **Shields:** large shields (*tsinnah*, body shields: oblong, ≈ 2.5 × 1.25 cubits **interpretive**) and small
  round bucklers (*magen*), beaten gold over a core: hammer-mark normal, a rolled rim, rivets, a grip boss; each
  instance rotated a few degrees and with its own normal-map offset. Hung on cedar rails with pegs. No device,
  no inscription.
- **Vessels** (10:21): cups, bowls, ewers on the tables — a dozen lathe-profile forms, gold, with fingerprints
  of use (slightly rougher interiors). Nothing fantastical.
- **Gallery and stairs** as coded; balustrade balusters turned or square with a hand-polished rail.

**C · Hall of Pillars (7:6)**

- 50 × 30 with porch, pillars and canopy as coded. Stone columns or cedar on stone bases — keep the coded
  count; give stone pilasters at the porch front **proto-Aeolic (volute) capitals**, the one capital form
  actually found in Iron Age royal buildings in Judah and Israel (Ramat Rahel, Samaria, Hazor, the City of
  David). Interpretive and labelled; it places the building in its own century at a glance.
- The canopy (*'av*) as a heavy projecting cedar entablature on the front pillars with visible joinery.

**D · Hall of the Throne (7:7; 10:18–20)**

- **Panelling from floor to rafters:** frame-and-panel cedar in tiers, 3–4 cubit panels, mouldings with real
  section, restrained carving (gourds, open flowers, palmettes in low relief on the frames only — the motifs
  1 Kgs 6 gives for the temple; no figures, no text). The current crimson-and-gold runner is not in the text:
  remove it or make it a plain undyed woven mat (see 7).
- **Throne**, built in code from the counts, at the coded dais:
  - Six steps as coded (1.2 cubits deep, 0.36 rise), ivory-faced risers with gold nosings.
  - Twelve lions, one at each end of each step; two beside the armrests. **Standing** (the text's word), about
    1.6 cubits to the head on the steps and 2.2 beside the arms **(interpretive)**.
  - Seat with armrests; back with a **rounded top**; a gold footstool attached (2 Chr 9:18).
  - **Ivory** is panels and veneers, not a solid block: plaques 15–30 cm, joints visible, warm cream
    (`#efe4c8`), roughness 0.35–0.5, subtle grain, faint subsurface warmth at edges (a wrap term, not a glow).
    **Gold** overlays the frame, lions and footstool: library gold, with the room cube so it reflects cedar.
  - **The lion** is the hero sculpt of this walk. Sculpted by us in Blender (not downloaded), one mesh
    ≤ 7 000 tris + normal map, instanced 14× (mirrored for left/right), in the style of Iron Age Levantine
    lions — the Hazor and Tell Tayinat orthostats, Samaria and Megiddo ivories: compact, striding/standing,
    stylised mane in flame-lock rows, closed or slightly open mouth, tail curled over the haunch. Not a
    naturalistic 19th-century lion, not heraldic. The present box-and-cylinder lion goes. The count and
    placement stay in code; only the unmeasured form is authored (rule check in 7).
  - **Nobody sits on it.** Light: side-light from the hall's openings plus bounce; the throne is the brightest
    thing in the room by placement, not by a spotlight. The existing "golden shaft on the throne" becomes a real
    clerestory shaft or is removed.

**E · Court and setting**

- Paving per 2.7 with a central drain line and wear from the south gate to the hall door and on to the Hall of
  Pillars.
- **South gate:** flanking piers with drafted quoins and proto-Aeolic pilaster capitals, a lintel of three cedar
  beams with a stone relieving course above (replacing the single brown slab), door leaves of cedar with bronze
  bands standing open, steps with worn centres, two guards. The two cone-topped stands flanking it: replace with
  bronze tripod braziers (unlit by day) or remove.
- Outside: the south approach road, retaining terraces, the City of David roofs below (Nehemiah's house kit in
  its *un-ruined* variants), olive terraces east and west, the temple north at true size.
- Staffage per 3.4.

**F · Pass / fail** — the list in 3.4, plus:

- [ ] Foundation course of 10- and 8-cubit stones visible and scaled by a figure.
- [ ] Court wall's cedar course reads as timber at 20 m.
- [ ] Beam ends under every cornice; plastered flat roofs from stop 1.
- [ ] Columns: taper, facets, base, bolster; none is a plain cylinder.
- [ ] Windows have frame, reveal and lattice; the sun patches on the floor match the windows that cast them.
- [ ] Lions pass a blind "what animal is this" at stop 11 on a phone screenshot.
- [ ] No coded dimension changed (diff `PalaceCounts` and the bounds constants).

---

## 5 · Budgets, assets, baking

### 5.1 Size budget — the 20 MB

All figures are estimates until measured by `scripts/shell-dist.mjs`; the right-hand column is the hard ceiling
per line. If a line overruns, it is cut back to its ceiling; lines do not borrow from each other without a note.

| Line | What | Est. MB | Ceiling MB |
|---|---|---:|---:|
| Material library | 22 materials, KTX2: albedo 1024 ETC1S (~0.15), normal 1024 UASTC+RDO for 6 hero materials (~0.55) and 512 for 16 others (~0.15), ORM 512 ETC1S (~0.05) | 6.3 | 6.8 |
| Sky | 4 skies (morning clear, mid-morning cirrus, golden afternoon, overcast): LDR dome 4096×2048 (phone uses the 2048 mip) + 512×256 HDR for lighting | 2.0 | 2.2 |
| Bakes | 5 AO atlases 2048² single-channel + ~9 interior bounce atlases 1024² | 3.8 | 4.2 |
| Staffage | 6 new human archetypes as VAT sets (LOD0/LOD1 + clip textures, ~0.35 each), instruments/tools/weapons props, 14-lion and 12-ox sculpts | 2.4 | 2.6 |
| Vegetation | olive, fig, pomegranate, date palm, vine, acacia, 3 woodland forms, grass/thorn/reed cards — 3 LODs each, shared 1024 leaf atlas | 1.5 | 1.7 |
| Rocks and props | 5 rocks, stump, log, branches, fire pit, bucket (from `cl-world-assets`, ~1.6) + authored scaffold/ladder/tools/tents/booths/house modules (geometry in code or tiny GLB) | 1.8 | 2.0 |
| Sound | 6 ambient beds (five walks + Nehemiah's second state; the ark's storm is a ~0.15 MB rain layer) at 48 kbps AAC ≈ 0.3 MB each, ~10 short one-shots | 1.7 | 1.8 |
| Far layers, decals, motes | generated at load from our own scene — nothing shipped | 0 | 0 |
| Runtime | Basis transcoder (wasm + js) and meshopt decoder | 0.5 | 0.5 |
| **Total** | | **20.0** | **20.0** (line ceilings sum higher; the total is the hard limit) |

The reference's lesson holds for this table: its quality is a few good rigs, small cutouts and light. So the
bytes go, in order, to light (bakes, skies), a small disciplined material library, and a handful of good rigs —
and nothing goes to far scenery, which is baked at load. If the total overruns, cut normal-map resolution on
non-hero materials first, then sound to 5 beds, never the bakes.

**Recoverable today, to check before spending new bytes** (I have not traced consumers): `public/materials/`
(2.1 MB of earlier material studies) is superseded by the library; `man.glb`, `woman.glb`, `priest.glb`, `ox.glb`,
`sheep.glb`, `goat.glb`, `lamb.glb`, `camel.glb` are ~1.0–1.2 MB each against handoff/13's own targets of
≤ 210 KB per character and ≤ 90 KB per animal — re-running them through the existing optimise step could return
~6 MB. That would make the net growth closer to 12 MB.

### 5.2 Performance budget per walk (phone tier)

| Walk | Visible tris | Draw calls | Shadow casters (near cascade) | Figures N/M/F/B | Lights | Notes |
|---|---:|---:|---:|---|---:|---|
| Tabernacle | 350 k | 120 | 60 k | 6 / 20 / 60 / 1 500 tents+people | 2 | Far tents are impostors. |
| Temple | 450 k | 150 | 90 k | 6 / 30 / 40 / 0 | 2 | Pillar/sea detail via normal maps beyond 8 m. |
| Ark | 500 k | 160 | 100 k | 8 / 20 / 30 / 0 | 2 | Interior culled by deck; exterior culled inside. |
| Palace | 500 k | 170 | 110 k | 8 / 40 / 40 / 0 | 2 | 500 shields = 2 instanced draws. |
| Nehemiah | 600 k | 180 | 120 k | 8 / 120 / 300 / 400 | 2 | Houses, merlons, scaffolds instanced; state swap toggles visibility, not rebuild. |

Occlusion: interiors and exteriors are separate render sets switched by zone (already implied by the tours);
do not draw the cedar hall's interior from the court or the court from inside with doors out of view. Texture
streaming: procedural placeholder first, KTX2 swap in as it arrives (the `materials.ts` pattern, kept).

### 5.3 What to bake in Blender, and how

Blender 4.x at `/Applications/Blender.app/Contents/MacOS/Blender`, headless.

1. **Export** — a node script builds each walk's static scene with the real builders (so measurements cannot
   drift), runs the shared lightmap-UV packer, and writes `bake/<walk>.glb` with UV2 and a manifest (vertex
   count, hash, atlas layout, sun direction, HDRI name). No figures, no cloth, no vegetation cards in the export
   (trees are exported as simple proxy canopies so they still occlude sky).
2. **Bake** — `Blender -b -P tools/bake/bake_walk.py -- bake/<walk>.glb`. Cycles, GPU, OIDN denoise, 8 px margin:
   - **AO**: Ambient Occlusion bake, distance 1.5 m, 256 samples → 2048² 8-bit.
   - **Bounce** (interiors), two passes summed: (a) sun off, world = the walk's HDRI: Diffuse, Direct + Indirect,
     Color off — sky light and its bounce; (b) sun on at the walk's angle, world off: Diffuse, **Indirect only**,
     Color off — the sun's bounce without its direct light. 512 samples → 1024² EXR. Materials in Blender carry
     the library albedos so bounce picks up cedar's warmth and limestone's cream.
   - Nehemiah bakes **twice** (Building and Dedication sun angles; geometry differences between the states are
     small props, left out of the bake).
3. **Encode** — AO → KTX2 UASTC single channel; bounce → RGBM or log-encoded 8-bit → KTX2 UASTC. Record the
   output hash in the manifest; the app refuses a bake whose manifest does not match the generated geometry and
   falls back to GTAO.
4. **Also authored in Blender, as assets:** the lion, the bronze ox, the tree species (Sapling Tree Gen add-on,
   ships with Blender — the output is ours — with CC0 bark and leaf textures), tent, booth, the house ruin
   variants if they are easier there than in code. Each ≤ the budgets of handoff/13, meshopt-compressed.

Nothing Scripture measures is modelled in Blender; Blender only lights it.

### 5.4 Asset wish-list beyond `cl-world-assets`

What is there is the right start: 17 PBR texture sets, 5 rocks, deadwood, a fire pit, donkey, ox, stag, one arid
HDRI. Missing, with where to look. All candidates must be confirmed CC0 on the asset page at download time and
logged in `LICENSES.md` like the rest; names marked **(verify)** are from memory and may not match the site.

| Need | For | Suggested source |
|---|---|---|
| **Three more sky HDRIs**: clear low-sun morning (sun ~20°), clear golden afternoon (~25–30°), heavy overcast. Arid horizon, no trees/buildings on the skyline ("pure sky" variants best). | all | Poly Haven HDRIs, "pure sky" set — e.g. the Kloofendal and Syferfontein clear/partly-cloudy pure skies and a Kloppenheim overcast **(verify names)**. The existing `aarfontein_pan` suits mid-morning. |
| Paving / flagstone set, pale limestone | palace, temple, gates | ambientCG `PavingStones` series; Poly Haven stone-floor sets. Pick large irregular flags, low contrast. |
| Granite rock face + granite gravel | tabernacle | ambientCG `Rock` and `Gravel` series (pink/tan). |
| Terra rossa soil; dry grass ground; limestone outcrop | Jerusalem kit | ambientCG `Ground` (red-brown, dry) and `Rock` (pale sedimentary); Poly Haven aerial rock/ground sets. |
| Meadow grass ground; trampled mud | ark | ambientCG `Grass`, `Ground` (mud). |
| Bark (olive-like gnarled, palm, generic broadleaf) and leaf atlases | vegetation | ambientCG `Bark` series; Poly Haven tree/plant models for their leaf atlases. Trees themselves authored (5.3). |
| Ivory | throne | None needed: derive from `tex-plaster-lime` normal at low strength + authored albedo. |
| Straw / thatch / reed | ark stalls, Fountain Gate roof, booths | ambientCG `Thatch`/`Straw` if present **(verify)**; otherwise alpha cards authored from a CC0 dry-grass photo set. |
| Soot / scorch / drip / dirt decals | Nehemiah, altars, ark pitch | ambientCG decals (`Leaking`, `Stain`, `Scorch`-type) **(verify)**, or generate procedurally at build time (zero bytes). |
| **Robed human figures: mason, load-bearer, guard, Levite musician, elder, youth** | all | No CC0 source exists (the asset pass found none). Use the project's own figure pipeline (A-pose reference → mesh → local rig → `tools/autorig/vat.py`), with clips: carry, hammer/set stone, haul rope, stand guard, walk in procession, stand listening, play (cymbals/lyre), blow trumpet. |
| Tools and gear: ladder, pole scaffold, sledge, lever, mallet, trowel, plumb line, basket, spear, round and oblong shield, bow, short sword, trumpet, lyre, harp, cymbals | Nehemiah, palace | Author in code/Blender. The CC0 hammer/saw/axe/ladder models were rightly rejected as modern. |
| Goat-hair tent, leafy booth | tabernacle, Nehemiah | Author. The CC0 tents were rightly rejected. |
| Horse (for the Horse Gate, far only) | Nehemiah | Quaternius has a CC0 animated horse **(verify style)**; if cartoonish, omit — the gate does not need one. |
| Ambient sound beds and one-shots (2.13): desert wind, cloth flap, flock, hilltop wind, doves, swallows, crowd murmur, fire crackle, mallet on stone, wood creak, dawn birds, rain, still water | all | Freesound with the licence filter on Creative Commons 0 only; record ID, author and URL in `LICENSES.md`. Trim to seamless 40–60 s loops ourselves. |

---

## 6 · Screenshot review protocol

The current `after/` set has three shots per walk (intro, one early tour stop, Measures). That cannot judge a
walk. Replace with the fixed set below, captured **once on the unmodified `release/world-1.0.0` build first** so
"before" exists at the same viewpoints.

**Capture rules**

- Devices: `phone` 440 × 956 portrait at the phone tier (force the tier with a query flag; pixel ratio locked at
  1.75, dynamic resolution off); `ipad` 1024 × 1366 portrait **and** 1366 × 1024 landscape; `mac` 1440 × 900.
- Language: `en` only. Chrome: two variants per view — `clean` (HUD hidden via a `shot=1` flag) for art review
  and `hud` for composition under the real UI. Review is done on `clean`; `hud` only checks nothing important is
  covered.
- Determinism: `shot=1&stop=N` jumps to the stop, sets animation time to a fixed t = 2.0 s after arrival, fixed
  random seed, exposure adaptation settled, all textures and bakes loaded (wait for the ready promise), cloth and
  smoke at their fixed phase. Two captures of the same view must be pixel-identical; if not, fix the harness
  before reviewing anything.
- File name: `<device>-<walk>-s<NN>-<clean|hud>.png`, plus `-building` / `-dedication` for Nehemiah and
  `-dawn` / `-storm` for the ark where listed. Directories `before/` and `after/` side by side; a contact sheet
  per walk with before left, after right, same stop per row.
- With each `after` set: `fps.json` from a **physical iPhone 15** running each full tour (median, 1 % low,
  minimum, pixel-ratio trace), and the triangle / draw-call / texture-memory counters per stop.

**Viewpoints** (tour stop numbers as in the current tour files; recomposed stops keep their number)

| Walk | Tour stops | Free viewpoints (cubits; eye 3.7 above floor unless stated) |
|---|---|---|
| Tabernacle | 1, 2, 3, 5, 7, 8, 11, 12 | **T-A** material close-up: 2 cubits from the south fence mid-length, looking along it. **T-B** horizon: from the court centre looking west over the tent to the massif. |
| Temple | 1, 2, 4, 6, 7, 8, 12, 13 | **S-A** 2 cubits from the house's south wall at a window. **S-B** from the court's south-east corner looking north-west across the whole court. |
| Ark | 1, 2, 3, 5, 10, 12, 15, 16 (dawn); 2, 5 (storm) | **A-A** 1.5 cubits from the hull at mid-length, looking along the planks. **A-B** from the yard 60 cubits off the bow quarter toward the river. |
| Palace | 1, 2, 3, 4, 6, 7, 10, 11, 13 | **P-A** 2 cubits from the foundation course beside the south gate. **P-B** standing at the foot of the throne steps looking back down the hall to the door. |
| Nehemiah | 1, 2, 3, 5 (building); 7, 10, 12, 14 (dedication) | **N-A** 2 cubits from the outer wall face west of the Fish Gate (old/new join in frame). **N-B** on the City of David stair looking north to the temple. **N-C** stop 1's viewpoint in the *other* state (so the two states can be compared directly). |

That is 13 + 10 + 12 + 11 + 11 = 57 views × 4 device framings × 2 chrome variants.

**How I will review** (in this order; a walk does not pass on a later step if it fails an earlier one)

1. *Thumbnail test.* Each `clean` shot at 240 px wide: is the subject obvious, is there a light direction, is
   there depth in three planes? This catches composition and light before detail can distract.
2. *Checklist.* The walk's pass/fail list, item by item, against named shots.
3. *Standard table (section 1).* Each of the nine qualities marked pass/fail per walk with the shot that proves
   it. For "one hand", the walk's six swatches (2.0) are laid beside each shot; for atmosphere, the far layers
   must separate into at least three paler, cooler bands in every exterior wide shot. The `hud` variant is
   captured at t = 1.5 s (title card up) and t = 8 s (chrome faded) to check 2.12.
4. *Close-ups.* The `-A` free viewpoints at 100 %: tiling, texel density, joints, wear, aliasing.
5. *Phone.* The phone set at 100 %: nothing thin is shimmering, nothing important is lost, fps numbers meet 2.11.
6. *Accuracy.* Counts and measured objects against the Measures panel; the items in section 7 resolved one way
   or the other; the two Most Holy Place stops unchanged in path and behaviour.

A walk is done when every MUST is in, every checklist line is ticked against a named screenshot, and the phone
numbers are from a real phone.

---

## 7 · Things for the owner or the main session to rule on

These are content questions I noticed while reading; none is mine to decide, and none blocks the art.

1. **Ark rainbow.** A bow is drawn in dawn mode while the tour is set before Gen 7:16; the bow is given in
   Gen 9:13. I recommend removing it from this walk (3.3, item 5).
2. **Broad Wall "16 cubits".** The stat row cites Neh 3:8; 12:38 for the thickness. Nehemiah names the wall and
   gives no thickness; the code comment correctly credits Avigad's excavation (~7 m). The citation on the panel
   should say so.
3. **Zerubbabel's temple "60 × 60".** Ezra 6:3 gives height and width; no length. The panel's "60×60c Second
   Temple span" is true if it means height × width; worth one clarifying word.
4. **Lampstand in the Second Temple** is referenced to Zech 4:2 (a vision). It should carry the interpretive label.
5. **Sheep Gate "consecration frieze".** Currently a blank block. Keep it blank or remove; it must never carry
   carving or text.
6. **Crimson-and-gold runner** in the throne hall is not in the text. Remove, or plain mat.
7. **Sculpted lions and oxen.** I am treating the *form* of the throne lions and the sea's oxen as unmeasured
   (so it may be authored as a mesh by us) while their count and placement stay in code. If handoff/13's rule is
   read more strictly, they stay procedural and must be improved in code instead; say which.
8. **Nehemiah's two states.** The tour would switch from Building to Dedication at stop 7. If one continuous
   state is preferred, choose Dedication and move the builders to a single station at the Broad Wall as a
   caption-explained flashback — weaker, but simpler.
9. **Levite and tribal tents round the tabernacle.** Positions follow Num 2–3 in outline only; spacing and tent
   form are illustrative. Confirm that showing the camp at all is wanted.
10. **Figures of named people** (Ezra and the thirteen; the trumpeter beside Nehemiah). Shown at a distance,
    unlabelled in 3D. Confirm, or they become an anonymous group.

## 8. Rulings on section 7 (2026-11-22, by the main session under the owner's delegation)

Principle: the text first. Anything the text does not give is labelled or left out.

1. **Rainbow in the ark's dawn mode:** remove it. The bow belongs to Gen 9:13, after the tour's moment.
2. **Broad Wall 16 cubits:** keep the figure, but label it as an archaeological estimate (Avigad's excavation), not as Nehemiah's figure. Cite Neh 3:8 only for the name "Broad Wall".
3. **Zerubbabel's temple:** state only what Ezra 6:3 gives, a height of 60 and a width of 60. Show no length on the panel. Where the model needs a length, label it "not given in the text; display choice".
4. **The lampstand in the Second Temple:** keep it, labelled as interpretive. Zech 4:2 is a vision, not a description.
5. **Sheep Gate "consecration frieze":** remove it. No invented inscriptions or reliefs.
6. **Crimson-and-gold runner in the throne hall:** remove it.
7. **Throne lions and the oxen under the sea:** the forms are authored meshes by us. Counts and placement stay driven by the text in code (12 + 2 lions; 12 oxen in 4 groups of 3). Approved.
8. **Two-state Nehemiah tour (Building / Dedication):** approved.
9. **Levite and tribal camp around the tabernacle:** show it at a distance per Num 2–3, as plain tents. No tribal emblems or banners with invented designs.
10. **Ezra and the trumpeters:** they may appear as distant, unlabelled, respectful figures. No faces in close-up.

Size: the internal app-bundle cap is raised from 100 MiB to 125 MiB for this work. The website budget is handled by keeping the walks' hero textures app-only where needed. Phone performance: the target stays as specified. Without a physical iPhone, measure on the iOS Simulator and in headless Chrome with a CPU slowdown, and report it as not device evidence.
