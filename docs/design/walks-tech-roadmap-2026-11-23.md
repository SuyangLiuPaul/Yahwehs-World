# The five walks — technical roadmap to believable light

2026-11-23 · companion to `walks-final-review-2026-11-23.md` · for the developer of `src/walk/render/*`.

**What I read:** `render/{stage,shadows,chunks,looks,post,lightmap}.ts` in full; the relevant parts of `sky.ts` and
`atmosphere.ts`; `library/materials.ts`; `quality.ts`; `tools/bake/bake_walk.py`; `scripts/bake-walk.mjs`;
`docs/design/walks-systems-api.md`; the top of `robed-figures.ts`; the probe setup in `temple-main.ts`; the bake
manifests in `public/walks/bake/*/`. I did not run the app. Where a cause is inferred from code plus screenshots
it says **(inferred)**; confirm it before building on it.

**One correction to the brief:** `package.json` pins `three ^0.185.1`, so this plan targets r185 (WebGL2), not r17x.

---

## 0 · Why the old beam defied common sense

`addShaft` (`atmosphere.ts:277`) extrudes the opening's quad along the sun for a fixed `length` and fades alpha
with `(1.0 - vAlong)`. So the volume:

- ends where `length` ends, not where the light hits a surface;
- is never tested against the shadow map, so a column or wall inside it does not cut it;
- has no link to the lit patch, which is made separately by the cascaded shadow map.

Two unrelated systems drew "the same light". The rule for everything below: **one source of truth for sun
visibility (the shadow map, or a bake of the same sun), and every effect samples it.**

---

## 1 · Light that lands correctly

### 1.1 What the code does today

- Direct sun is always live: one `DirectionalLight` plus shadow-only cascades (`shadows.ts`), selected per
  fragment in `chunks.ts` (`csmShadow`).
- The Cycles bake holds sky light, sky bounce and sun bounce, and no direct sun (`bake_walk.py`, passes `sky`
  and `bounce`).
- Cascades are camera-centred squares: phone `[16, 90]` m at 1024², others `[18, 75, 320]` m at 2048².
- **Beyond the last cascade, `csmShadow` stays 1.0.** A room seen from further than 90 m on a phone is fully
  sunlit inside.

### 1.2 Three defects in `Cascades`

| Defect | Where | Effect | Number |
|---|---|---|---|
| Depth range is huge | `cam.far = far * 2 + margin * 2`, `margin = 400` | `shadow.bias` is in normalised depth, so `-0.00012 * (i + 1)` over an 832–1440 m range is a real offset of **0.10 m (cascade 0), 0.21–0.24 m (cascade 1), 0.52 m (desktop cascade 2)**. This is the peter-panning and the missing contact edge. | fit the range to the scene |
| `normalBias = texel * 0.6` on coarse cascades | constructor | Phone cascade 1 has 17.6 cm texels, so 10.5 cm of normal offset: light leaks along wall bases and under door leaves. Desktop cascade 2: 19 cm. | cap it |
| Interiors use outdoor splits | `QUALITY.cascades` | A 44.5 m hall on a phone is mostly in cascade 1 (17.6 cm texels): sun patches are soft blobs with ragged edges. | interior split set |

### 1.3 Changes

1. **Fit the shadow depth range to the scene.** In `Cascades`, take a `bounds: THREE.Box3` of all statics
   (the stage has `this.statics`; compute once in `ready`). Per update, project the eight corners into light
   space and set `cam.near` / `cam.far` to that z-range ± 2 m. Typical range drops from ~1000 m to 60–150 m.
2. **Set bias in metres, not magic numbers.** With `range = cam.far - cam.near` and `texel = 2 * far / size`:
   - `shadow.bias = -(0.5 * texel + 0.004) / range`
   - `shadow.normalBias = Math.min(1.0 * texel, [0.02, 0.06, 0.15][i])`
   - `shadow.radius`: 1.5 for cascade 0, 1.0 for the others (the blur should not grow in metres with the cascade).
3. **Casters must be closed.** Set `material.shadowSide = THREE.DoubleSide` on architecture in `addStatic`,
   and confirm roofs and ceilings are not `userData.noCast`. A one-sided ceiling plane is the usual reason a
   room is sunlit from above.
4. **Interior split set.** Add `Cascades.setSplits(splits: number[])`, which updates each ortho box and calls
   `invalidate()`. In `Stage.render`, when `zone.fog === false` use phone `[8, 30]` and desktop `[8, 30, 120]`;
   restore the outdoor set on leaving. Phone texels indoors become 1.6 cm and 5.9 cm.
5. **Baked sun visibility for everything out of cascade range** (1.1). Add a fourth pass to `bake_walk.py`:
   sun only, world black, `DIFFUSE` with `{'DIRECT'}`, colour off; divide by the unshadowed value
   (`E·max(n·l, 0)/π`) to get visibility 0..1; store it in the **alpha of the light atlas**. In `chunks.ts`,
   where no cascade is found (`csmFound < 0.5`), use that alpha instead of 1.0, and blend to it over the outer
   15 % of the last cascade (replacing the current fade to 1.0).

### 1.4 Which surface gets which

| Surface | Direct sun | Indirect |
|---|---|---|
| Static architecture inside a cascade | live shadow map | lightmap |
| Static architecture beyond the last cascade, including interiors seen from outside | baked visibility (alpha) | lightmap |
| Ground mesh | live near, baked visibility in the planar ground atlas far | planar lightmap |
| Instanced statics (shields, merlons, houses) | live; lit beyond range (accept) | probe SH (§3.3) |
| Figures, animals, cloth | live in the near cascade; blob decal beyond | probe SH |

### 1.5 Automatic check that a patch lands where the sun says

New `scripts/walk-sunpatch.mjs`, plus a small registry in the stage.

1. **Register openings.** `stage.registerOpening(name, corners: THREE.Vector3[4])`. The walks already compute
   these for the shafts (for example `tabernacle.ts:54`); keep the calls even though shafts are off.
2. **Predict.** For each opening, take a 7 × 7 grid of points on the quad and a ring of 24 points 0.3 m outside
   it. Cast each along `-sunVector(look)` with `THREE.Raycaster` against `stage.statics` (`firstHitOnly` is not
   needed offline). Grid hits are "expected lit"; ring hits are "expected dark". Drop a grid ray that is blocked
   within 0.05 m of the opening plane (a lattice bar).
3. **Measure.** Add a debug output to `chunks.ts`, switched by a new `WALK_ENV.debug` value: mode 1 writes
   `vec3(csmShadow * step(0.0, dotNL))` as the fragment colour, with fog and post bypassed. For each opening,
   place an orthographic camera 2 m above the predicted patch looking down its surface normal, render, and
   read the pixel at each predicted point (`renderer.readRenderTargetPixels`).
4. **Pass criteria.** At least 95 % of grid points read above 0.8; at least 95 % of ring points read below 0.2;
   patch centroid within 0.10 m of prediction on desktop, 0.25 m on phone tier. Run per walk, per variant, per
   tier. A zero-hit opening (the sun does not enter) is reported, not failed.
5. **Also assert:** no mesh named `Light shaft` exists in any walk for 1.0.

---

## 2 · If god-rays ever come back (not 1.0)

### 2.1 Technique

Use a **half-resolution screen-space raymarch that samples the cascade shadow maps**, bounded to a room box.
A full froxel grid (160 × 90 × 64 with temporal reprojection) means rendering into 3D-texture slices each frame
in WebGL2; it is the better general solution and too heavy and too much code for one or two rooms.

- Pass `VolumetricSunPass` in `post.ts`, after the scene pass and before bloom, into a half-res
  `HalfFloatType` target.
- Needs scene depth: attach a `THREE.DepthTexture` to the composer's MSAA target (r185 resolves it).
- Per pixel: intersect the view ray with the room's AABB (`uRoomMin`, `uRoomMax`); march 16 steps (phone) or
  24 (desktop) from entry to `min(exit, sceneDepth)`, jittered by interleaved gradient noise; at each step
  sample the right cascade (same selection as `csmShadow`) and accumulate
  `sunColor * visibility * density * phase(cosθ) * stepLength * transmittance`.
- Phase: Henyey–Greenstein, g = 0.6. Density 0.015–0.03 m⁻¹ for dusty air, so a 10 m beam adds about 15–25 %
  at most.
- Upsample with a 4-tap depth-aware bilateral filter; add before tone mapping.

Because the march stops at scene depth and reads the same shadow map, the beam starts at the opening, is cut by
columns, and ends on the surface it lights. The patch and the beam cannot disagree.

Radial screen-space scatter (blur from the sun's screen position) is only valid when the sun disc is on screen
outdoors. It cannot do an interior beam. Do not use it here.

### 2.2 Cost on an A-series phone GPU (estimates, not measurements)

- Half-res at pixel ratio 1.75 on a 440 × 956 pt screen is about 385 × 836 = 322 k pixels.
- 16 steps × 1 shadow tap = 5.2 M depth-compare samples per frame, plus the bilateral pass.
- Expect roughly **1.5–3 ms on A15–A17**, more on A13/A14. That is 10–18 % of a 16.6 ms frame.
- Rules: only while the camera is inside a room that has a registered beam; skip the pass entirely otherwise;
  drop to 12 steps when the dynamic pixel ratio is under 1.5.
- Measure on a physical phone before committing.

### 2.3 When the content rules allow it

Encode the rule in code, not in habit:

- `Zone` gains `beams?: boolean`, default `false`. The pass runs only in zones that set it to `true`.
- **Never `true` for:** the tabernacle Holy Place and Most Holy Place, the temple hekhal and oracle,
  Zerubbabel's temple interior.
- The beam must come from a registered opening (§1.5) that passes the sun-patch test. No hand-placed volumes.
- Never framed so that it lands on the veil, the ark, an altar or the throne as the subject of the shot.
- Candidates: cedar hall clerestory, ark door and light opening, Nehemiah gate passages.
- A QA check (§8) fails the build if the pass is enabled in a forbidden zone.

---

## 3 · Global illumination and exposure

### 3.1 The lightmap: what is wrong and how to fix it

Measured from the manifests:

| Walk | Atlas | Density | Texel | `scale` | Phone (half atlas) |
|---|---|---|---|---|---|
| Tabernacle | 2048 | 44 texels/m | 2.3 cm | 7.05 | 4.5 cm |
| Temple | 2048 | 11.1 | 9 cm | 5.55 | 18 cm |
| Ark | 4096 | 11.2 | 9 cm | 5.61 | 18 cm |
| Palace | 4096 | 9.9 | 10 cm | 2.53 | 20 cm |
| Nehemiah | 4096 | 14.5 | 7 cm | 2.64 | 14 cm |

Problems:

1. **One 8-bit sRGB scale for exterior and interior.** `save('light', srgb(light_lin / scale))` with `scale` at
   the 99.7th percentile. A dim interior (irradiance about 1 % of open sky) lands in the bottom ~20 code values,
   then goes through lossy WebP (`cwebp -q 92`). This is the most likely cause of the black blotches on the
   cedar-hall floor and the colour casts in shade **(inferred)**.
2. **No real denoise.** `use_denoising = False` and a 3 × 3 box blur twice, at 160 samples.
3. **Small openings are sampled blindly.** No light portals, 4 diffuse bounces.
4. **Interiors share density with exteriors.** A 10 cm texel is fine for a court wall and coarse for a room.

Fixes, in `bake_walk.py`, `bake-walk.mjs`, `lightmap.ts`, `chunks.ts`:

- **Encoding:** store `(light_lin / scale) ** (1/3)` instead of sRGB (four times more code values in the
  bottom stop). Decode in `lights_fragment_maps`: `lightMapTexel.rgb = pow(lightMapTexel.rgb, vec3(3.0))`.
  Load the texture with `colorSpace = THREE.NoColorSpace`. Add `"encoding": "cube"` to the manifest so an old
  bake is refused. Encode lossless (`cwebp -lossless`) until KTX2 (§7).
- **Two atlases per walk:** `light-ext` and `light-int`, each with its own `scale`. Tag meshes with
  `userData.lightmapSet = 'int'`, or classify by AO-weighted sky visibility under 0.2 at export. `packLayout`
  runs once per set.
- **Density targets:** exterior 10–12 texels/m; interiors **32 texels/m** (3 cm) on desktop and tablet, 16 on
  phone. Rough areas: cedar hall ≈ 5 600 m² → 2048² at 30 texels/m after packing loss; hekhal + oracle 1024²;
  ark decks 2 × 2048².
- **Sampling:** `diffuse_bounces = 8`, `max_bounces = 10`; add an area light with `is_portal = True` on every
  registered opening (export the corners in `bake.json`); 512 samples for the interior set, 128 for the
  exterior set.
- **Denoise:** bake a `NORMAL` pass into the same UVs, then run each lighting pass through a compositor Denoise
  node (OIDN) with the normal as guide, on the float image before encoding. Keep `margin=8` and dilate before
  denoising so chart edges do not bleed. Delete the `blur()` loop. Verify the node works headless in the
  installed Blender version.
- **Bake time:** CPU only on this Mac (the API doc notes Metal crashes headless). Expect tens of minutes per
  walk at these settings; run overnight.

### 3.2 Bounce colour (cedar halls glow warm)

The export writes library albedos into the GLB, so bounce already picks up colour. Check three things:

- Procedural part-B materials (masonry, timber, written in `onBeforeCompile`) export their **flat `color`**, not
  their shader result. Make `exportBakeScene` write the material's palette swatch as base colour
  (`#8f5a36` cedar, `#e3d8c0` limestone), not a near-black or near-white placeholder.
- Metals: export gold as a diffuse surface of albedo (0.80, 0.58, 0.22) for the bake only, so gold rooms bounce
  gold. Cycles' diffuse-only bake pass otherwise sees nearly nothing from a metal.
- Acceptance: mean lightmap chroma in the cedar hall has R/B ≥ 1.5; in the hekhal R/B ≥ 1.8.

### 3.3 Probes for dynamic and instanced objects

Today there is one `CubeCamera` per walk (`temple-main.ts:87`, `palace-main.ts:471`, `nehemiah-main.ts:635`,
`main.ts:163`), applied by material name, with no parallax correction; everything else reflects the outdoor sky
scaled by `zone.env` (0.15).

- New `render/probes.ts`: `stage.addProbe({ name, position, box: THREE.Box3, zone })`. At `ready`, after
  `useBake()`, render each probe once (128² desktop, 64² phone, `HalfFloatType`), build PMREM
  (`PMREMGenerator.fromCubemap`) and L2 SH (`LightProbeGenerator.fromCubeRenderTarget`, in
  `three/addons/lights/LightProbeGenerator.js`).
- One probe per room: tabernacle 2, temple 3 (porch, hekhal, oracle), ark 3 decks × 2 along the length, palace
  3, Nehemiah gate passages + temple interior.
- **Reflections:** add `probeMin`, `probeMax`, `probePos` to `WALK_ENV` for the room the camera is in, and
  patch `getIBLRadiance` in `chunks.ts` to box-project the reflection vector when `walkEnv.probeOn > 0.5`. The
  stage swaps `scene.environment` to the room's PMREM on zone change (cross-fade the exposure, cut the
  environment). This removes the name filter and makes every metal in the room reflect the room.
- **Diffuse for non-lightmapped meshes:** pass the active room's 9 SH coefficients in `WALK_ENV.sh[9]` and, in
  the `#else` branch of `lights_fragment_maps` (no lightmap), use them instead of `getIBLIrradiance`. Figures
  and the 500 shields then take the room's bounce.
- Hide dynamic objects and flames during capture; render two capture bounces (capture, apply, capture again)
  so gold sees lit gold.

### 3.4 Specular occlusion

- Keep three's built-in `computeSpecularOcclusion` (applied when an `aoMap` is present).
- Replace the current `walkSkyVisibility` (lightmap luminance over open-sky irradiance) once §3.3 is in: with a
  room probe the environment is already the room, so the right occluder is local AO. Use
  `specOcc = clamp(pow(NdotV + ao, exp2(-16.0 * roughness - 1.0)) - 1.0 + ao, 0.0, 1.0)` (Lagarde) and add a
  horizon term `clamp(1.0 + dot(reflect(-V, N), Ngeom), 0.0, 1.0)` squared.
- For non-lightmapped metals indoors, bake a per-vertex AO at load (the spec already asks for vertex AO on
  small parts) so gold in a dark corner has something to occlude with.
- Acceptance: with lamps off in the hekhal, no gold pixel exceeds sRGB 40.

### 3.5 Exposure zones

- Today zone `ev` values are hand-set and small (temple `+0.4`, `+0.5`). The cedar hall reads near-black.
- Add a calibration script `scripts/walk-meter.mjs`: for each stop, render with `debug` off, read the median
  scene-linear luminance before the final pass (a 64 × 64 downsample of the HDR target), and write the EV that
  puts the median at the zone's target into `looks.ts` (reviewed by hand, not applied blindly).
- Targets for the **display** median (sRGB 0–255): exterior day 105–125; porch 85–100; cedar hall 60–80;
  hekhal 50–65; ark decks 45–60; oracle and Most Holy Place 18–30.
- Keep the 1.2 s / 0.8 s easing. Clamp zone EV to +2.5 so a dark room is never lifted to daylight.

### 3.6 Grading target (AgX stays)

Keep AgX; ACES is what pushed limestone white and gold orange. In `FinalPass`, per look:

| Quantity | Target |
|---|---|
| 18 % grey card in sun, display | sRGB 115–130 |
| Sunlit limestone `#e3d8c0`, display | sRGB 222–238, never above 245 |
| Same limestone in open shade | sRGB 105–135, hue 30–55°, saturation ≤ 18 % |
| Sun : shade on a vertical wall (scene-linear) | 4:1 to 6:1 (already solved in `sky.ts`) |
| `slope` | 1.10–1.16 |
| `saturation` | 0.92–0.98 |
| `tint` | **≤ 0.025** for shadows (now 0.03–0.05), ≤ 0.04 for highlights; split the uniform into two |
| `shadowTint` | lower its saturation: `#8f9bad` class, not `#7f9ab8` |
| Sky zenith, display | saturation ≤ 55 %, value ≥ 55 % |

The mint and teal shadows come from three things stacking **(inferred)**: a saturated Preetham sky as the only
fill, the bake's sky pass carrying that blue into every shaded texel, and the grade tinting shadows blue again.
Fix at the source: in `sky.ts`, desaturate the **lighting copy** of the sky by 35 % (not the visible dome), raise
`look.sky.ground` reflectance so ground bounce warms the shade, then re-bake.

---

## 4 · Materials

### 4.1 Recipes

Albedo is the texture **mean after `conformTint`**, in sRGB. Roughness is the range the map is remapped into.

| Material | Albedo / F0 | Rough | Metal | Normal | Wear and grime |
|---|---|---|---|---|---|
| Gold, beaten | F0 `#ffc35a` class: linear (1.00, 0.77, 0.34) | 0.32–0.45 | 1.0 flat | 0.5 | dust on up-faces +0.15 rough; seams −30 % value, +0.25 rough; no emissive |
| Gold, carved (temple walls) | same | 0.35–0.50 | 1.0 | 0.9 relief + 0.3 micro | cavity AO into albedo ×0.75 |
| Bronze, burnished | F0 `#b07a45` → linear (0.43, 0.20, 0.06) is too dark for a metal; use linear (0.72, 0.45, 0.22) | 0.35–0.50 | 1.0 flat | 0.4 | brown patina in cavities (×0.6, rough 0.7); no green |
| Bronze, working | linear (0.50, 0.30, 0.15) | 0.55–0.70 | 1.0 | 0.5 | soot ×0.4 within 0.5 m of fire |
| Cedar, dressed | `#8f5a36` | 0.50–0.65; 0.38 on rails | 0 | 0.8 | ground-line grime ×0.7; end grain ×0.8 |
| Limestone ashlar | `#e3d8c0` | 0.62–0.78 | 0 | 0.6 | block jitter ± 4 %; dirt band 0.4 m ×0.7; streaks ×0.95 under copings |
| Linen | `#e9e2d0` | 0.85 | 0 | 0.5 | `USE_TRANSLUCENCY` 0.35; hem grime ×0.85 over 10 cm |
| Ivory | `#efe4c8` | 0.38–0.50 | 0 | 0.15 | plaque joints ×0.8; warm wrap term 0.15 |

### 4.2 Fixes at the source

- **Green gold.** Yellow F0 multiplied by a blue environment is green. Gold indoors is reflecting sky: either
  the open-sky `scene.environment`, or a room cube that captured the sky dome through the door. Fix with §3.3
  (room PMREM for everything in the room, box-projected) and exclude the sky dome from interior captures that
  have no real line of sight. Also check `libraryMaterial`: `conformTint` on a metal tints F0 toward a swatch;
  for gold pass `color` directly as the F0 above and skip `albedo`.
- **Partial metalness.** `libraryMaterial` sets `metalnessMap = maps.rm` and relies on the B channel. If a CC0
  set's packed map has B < 1 (or the set has no metal channel), gold and bronze render as half-dielectric and
  pick up white speculars. For gold, bronze and silver, do not assign `metalnessMap`; set `metalness = 1`.
- **Chrome oxen.** The authored `ox.glb` swapped in by `swapSeaOxen` is rendering with a pale base colour at
  metalness 1 **(inferred)**. Force the passed `bronze` library material onto every mesh of the GLB, and
  delete any vertex colours or embedded material. Add the ox to the temple court probe.
- **Grey concrete ivory.** `ivoryMat` (`palace.ts:408`) uses a 256 px canvas map and sits in a room lit almost
  only by a dim lightmap. Set the recipe above, make the throne meshes lightmapped or SH-lit (§3.3), and raise
  the throne-hall zone EV by the meter script. Ivory should read sRGB 170–200 where lit.
- **Mint stone.** See §3.6: sky fill too saturated, baked and then tinted again. Also check that
  `conformTint` is not clamping at 3.0 on one channel for `limestone-ashlar` (a clamp on R alone shifts the
  hue toward green-blue); log the tint per material at load.

---

## 5 · Atmosphere

### 5.1 Fog and aerial perspective (`looks.ts`)

`fogFactor = 1 - exp(-(d·ρ·√avg)²)` as implemented. Targets: 10–15 % at 400 m, 50–60 % at 1 km.

| Walk / state | ρ | Half-height | Low layer | Notes |
|---|---|---|---|---|
| Tabernacle, early morning | 0.0009 | 60 m | — | far cards: fade the top 10 % of alpha to remove the pale edge |
| Temple, mid-morning | 0.0009 | 60 m | — | Kidron: add `dust: 0.0004, dustTop: 25` measured from valley floor |
| Ark, dawn | 0.0010 | 14 m | 0.0012 below 3 m | aerial stops: scale ρ ×0.7 above 40 m eye height |
| Ark, storm | 0.0040 | 40 m | — | exposure −0.5 EV |
| Palace, late afternoon | 0.0009 | 60 m | — | warm side tint strongest here |
| Nehemiah, Building | 0.0009 | 60 m | 0.0006 below 8 m | |
| Nehemiah, Dedication | 0.0008 | 60 m | — | clear golden air |

Far terrain must lighten: at 1 km the darkest value is at least 55 % of the horizon's. Add that as a QA check
on the wide stops.

### 5.2 Sun disc and aureole limits

- `sky.ts` sets the visible disc with `uDisc = 18`. Cap what reaches the frame: after exposure, no more than
  **0.4 % of pixels** may be at display white because of the sun and its aureole.
- Lower `look.sky.mie` for any walk with a stop within 40° of the sun (tabernacle 0.0026 is right; ark 0.0048
  → 0.003; Nehemiah 0.007 → 0.004), or keep Mie for the lighting copy and use a lower value for the dome.
- Bloom threshold stays 2.5; bloom strength 0.12; radius 0.3.
- Tour rule: no stop looks within 25° of the sun. Check it in QA from the camera forward vector and
  `sunVector(look)`.

### 5.3 Shadow tint

One tint, applied once. After §3.6: `tint ≤ 0.025`, `shadowTint` saturation ≤ 20 %. Shade on linen should
measure near `#8fa3b8 × albedo`, which on `#e9e2d0` is about sRGB (150, 158, 165), not cyan.

---

## 6 · Figures and animals

### 6.1 Where things stand

- `robed-figures.ts`: lathe robe (10 segments, `zScale 0.78`), lathe head-cloth, two cylinder arms, instanced
  per part; arms posed on the CPU within `animateRadius`.
- The tabernacle and ark use skinned "lite" figures (`figures.ts`, `crowd.ts`, VAT tiers) that hold at 6–9 m.

### 6.2 Path

**1.0 (hours):** the procedural changes in the review, §3: distance ≥ 10 m, colour, flatter torso, shoulders,
neck gap, face opening, mantle, jitter.

**1.1 (days): replace the lathe with a real mesh, keep the instancing.**

- Base body: **MakeHuman** — exported models are CC0 under the MakeHuman licence (the application itself is
  AGPL; only its output ships). Community clothing assets carry their own licence per asset: use only CC0 or
  CC-BY ones, or model the robes ourselves. Verify on the asset page at download and log in `LICENSES.md`.
- Robes, mantle, head-cloth, sash, cap: modelled by us in Blender over that base. Six archetypes as in spec
  §2.8. Target 3 000 tris (MID) and 600 tris (FAR), one 1024² atlas of cloth from the existing CC0
  `linen-cloth` and `goat-hair-cloth` sets, tinted per instance. No AI textures.
- Rig and clips: the project's own `tools/autorig/vat.py`. Motion sources to check: **Quaternius** animation
  and character packs (published as CC0), **Kenney** and **KayKit** (CC0, but stylised: use for motion
  reference only). **Mixamo is not CC0 or CC-BY** — do not use it. CMU mocap is free to use but is not a CC
  licence; leave it out unless the owner rules otherwise.
- Clips, 2–4 s loops, baked to VAT: stand-shift-weight, listen (small head turn), walk (0.9 m/s), carry
  basket, hammer, haul rope, lift, stand guard, sing, trumpet, play lyre, read.

### 6.3 LOD and impostors

| Tier | Distance | Form | Phone cap | Desktop cap |
|---|---|---|---|---|
| NEAR | < 15 m | skinned GLB, real shadow | 8 | 16 |
| MID | 15–60 m | VAT instanced, 3 000 tris | 120 | 300 |
| FAR | 60–150 m | VAT instanced, 600 tris | 300 | 800 |
| BEYOND | > 150 m | octahedral impostor, 8 views × 4 frames baked at load into a 1024² atlas | 1 500 | 5 000 |

Cross-fade tiers by dithered alpha over 2 m, never a pop. The lathe figure remains only as the BEYOND
fallback.

### 6.4 Idle animation and variation

- Idle state machine per instance: 2–4 clips, seeded dwell 4–15 s, per-instance clip offset in the VAT lookup.
- Variation per instance (one `InstancedBufferAttribute` vec4): height ± 8 %, cloth index, phase, lean 2–6°.
  One in eight at 0.75 scale. Accent colours on at most one in six.
- Placement: groups of 3–9 with one apart; Poisson-disc inside each group (minimum 0.6 m); yaw toward the
  task ± 20°.
- Lighting: probe SH (§3.3) so a figure in shade is not lit by open sky; contact decal neutral `#2a2622` at
  30 %, parented to the instance.
- Animals: tint every CC0 animal through the palette table at load (`life.ts`), minimum 12 m from stop
  cameras, handler within 3 m for donkeys and oxen.

---

## 7 · Performance

### 7.1 Budget per tier

| | Phone | Tablet | Desktop |
|---|---|---|---|
| Visible triangles | ≤ 600 k | ≤ 1.2 M | ≤ 2 M |
| Draw calls | ≤ 180 | ≤ 300 | ≤ 400 |
| GPU texture memory | ≤ 110 MB | ≤ 220 MB | ≤ 300 MB |
| Shadow passes per frame, typical | 0–1 | 0–1 | 0–1 |
| Texture samples per pixel, standard surface | ≤ 12 | ≤ 20 | ≤ 20 |
| Point lights in range | 2 | 4 | 4 |
| Frame | 60 fps median, 1 % low ≥ 40 | 60 | 60 |

Texture memory is the line most at risk:

- The library ships WebP, which decodes to RGBA8. Eighteen sets × three maps × 1024² × 4 bytes × 1.33 (mips)
  is about **300 MB** if all are loaded. Each walk must load only the sets it uses, and KTX2 is required.
- The ark's bake at 4096²: `light`, `ao`, `ground`, `ground-ao` are each 85 MB as RGBA8 with mips on desktop
  (21 MB each on phone at half size). That is the upload stall and most of the memory.

Shader cost: a world-mapped library material does up to 3 `textureGrad` taps × 3 maps, plus lightmap, AO and
PCF shadow taps. On phone, add a define `WORLDMAP_SINGLE` for materials on axis-aligned boxes (most masonry)
that samples the dominant axis only.

### 7.2 KTX2 / Basis

- Encode with `toktx` / `basisu`: albedo ETC1S; normal UASTC + RDO; roughness-metal ETC1S; lightmaps UASTC
  (they need the quality), AO as single-channel.
- Load with `KTX2Loader` (`three/addons/loaders/KTX2Loader.js`): `setTranscoderPath('/basis/')`,
  `detectSupport(renderer)`. On Apple GPUs it transcodes to ASTC 4×4 at 8 bpp: a 4096² lightmap is 21 MB with
  mips instead of 85 MB; a 1024² map is 1.4 MB instead of 5.6 MB.
- Mips are precomputed, so `generateMipmaps` and its stall go away.
- Ship the transcoder wasm in the app bundle (0.5 MB, already in the spec budget). Transcoding runs in workers.

### 7.3 The ark lightmap stall

In order of gain:

1. KTX2 for the four atlases (above).
2. Pack AO into the alpha of the light atlas, or load it as a single-channel texture: two uploads instead of
   four.
3. Until KTX2 lands: decode off the main thread with `THREE.ImageBitmapLoader`
   (`setOptions({ premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' })`), set
   `generateMipmaps = false` with `minFilter = LinearFilter` on phone, and upload one texture per frame with
   `renderer.initTexture(tex)` while the title card is up.
4. Split the ark bake per deck (the interior set of §3.1) and load a deck when the camera's zone changes.

### 7.4 The Nehemiah state switch

`setVariant` (`stage.ts`) calls `applyLook`, which calls `buildSky` again (sky cube render, PMREM, a
synchronous read-back for the horizon colours), then `cascades.invalidate()` (all cascades re-render in one
frame); `nehemiah-main.ts:226` then calls `useBake()`, which fetches, decodes and uploads two 4096² atlases and
**disposes the previous ones**, so switching back pays again.

1. Cache `SkyResult` per variant in the stage; build both during `ready`.
2. Preload both bakes; keep both on the GPU (KTX2 makes this affordable: 2 × 21 MB). Do not dispose on swap.
3. Cross-fade instead of swap: add `lightMap2` and a `walkEnv.mix` uniform in `lights_fragment_maps`; ease
   `mix`, sun direction, sun colour and grade over the 1.2 s dissolve.
4. Pre-compile: with both states' prop groups visible once at load, call
   `await renderer.compileAsync(scene, camera)` (uses `KHR_parallel_shader_compile`), then hide the inactive
   group. Showing props later then compiles nothing.
5. Stagger shadow invalidation: one cascade per frame, far first.
6. Acceptance: no frame over 33 ms during the switch on the phone tier under 4× CPU throttle; on a physical
   phone when one is available.

### 7.5 Shader pre-compile for every walk

Call `renderer.compileAsync(scene, camera)` at the end of `stage.ready`, after `useBake()` and probe capture,
before the first visible frame. Render one hidden frame per zone (`stage.setZone`) so zone-dependent defines
are compiled too.

---

## 8 · Automated visual QA

New `scripts/walk-qa.mjs`, built on `capture-walk-review.mjs` and `walk-checks.mjs` (`?shot=1`, `shotAt(2)`).
It writes `qa.json` and an annotated contact sheet, and exits non-zero on any **fail**.

Add debug outputs to `chunks.ts` behind `WALK_ENV.debug`: 1 = sun visibility, 2 = lightmap only, 3 = albedo
only, 4 = material id (a flat colour hashed from `material.userData.library` or `material.name`).

| Check | Method | Fail when |
|---|---|---|
| Black void | connected regions of pixels with max(r,g,b) < 6 | any region > 0.3 % of the frame at an exterior stop; > 45 % at an interior stop (oracle and Most Holy Place exempt up to 70 %) |
| Blown highlights | pixels with all channels ≥ 250 | > 1.5 % of the frame, or > 0.4 % around the sun |
| Exposure | display median luminance | outside the zone's range in §3.5 |
| Colour cast per material | id pass as mask, mean hue/saturation in the final frame, split lit / shade by the debug-1 pass | limestone hue outside 25–60° or shade saturation > 22 %; gold hue outside 36–54°; bronze outside 20–36°; ivory value < 150 where lit; linen in shade more saturated than 20 % |
| Sun patch | §1.5 | criteria there |
| Floating light | scene graph scan | any mesh named `Light shaft`, or `VolumetricSunPass` enabled in a zone without `beams: true`, or `beams: true` on a forbidden zone |
| Truncated light | debug-1 pass at interior stops | a lit region whose edge is a straight line not matching any opening's projected edge within 0.3 m (cascade boundary or far clip) |
| Z-fighting | render twice, second with `camera.near` × 1.25 and a 1 mm camera offset | clusters > 150 px where the two frames differ by > 14/255 |
| Stretched UVs | albedo debug pass, structure tensor on 16 px blocks | blocks with anisotropy > 12:1 covering > 0.5 % of the frame |
| Figures too close | page-side: distance from each stop camera to every figure instance | robed < 10 m, lite < 6 m, any animal < 12 m |
| Camera in geometry | six rays from the camera against statics | any hit < 0.3 m; or > 2 % of pixels at depth < 0.1 m |
| Verticals | camera pitch at eye-level stops | \|pitch\| > 8° |
| Looking into the sun | angle between camera forward and `sunVector` | < 25° |
| Aerial perspective | wide stops: luminance of far terrain vs horizon | darkest far value < 55 % of horizon |
| Determinism | capture each view twice | any pixel differs |
| Content | scene graph scan at the two Most Holy Place stops | any figure, particle system or transparent additive mesh inside the room bounds |

Run it for all 57 views × mac and phone tier before every build. The by-eye review then starts from the
annotated sheet, not from scratch.

---

## 9 · Sequenced plan

### 1.0 — this week (about 10–12 hours on top of the review's blockers)

| # | Step | Hours | Acceptance |
|---|---|---|---|
| 1 | Shadow depth range and bias in metres (§1.3 items 1–3) | 1.5 | at 0.5 m from a step edge no gap between object and shadow; no lit line at any wall base in palace s04, temple s08, ark s05 |
| 2 | Interior split set (§1.3 item 4) | 1 | phone tier: cedar-hall sun patches have edges under 6 cm soft at 20 m |
| 3 | Sun-patch test, first version: registry, prediction, debug-1 pass (§1.5) | 2.5 | passes for every registered opening on desktop tier; report committed |
| 4 | Metals: `metalness = 1` flat, gold F0 direct, oxen take the bronze material (§4.2) | 1 | QA hue check: gold 36–54°, oxen 20–36° |
| 5 | Grade: split tint, shadow tint ≤ 0.025, lighting-copy sky −35 % saturation (§3.6) — no re-bake yet | 1 | limestone in shade: hue 25–60°, saturation ≤ 22 % at Nehemiah N-A and s02 |
| 6 | Lightmap encoding to cube-root + lossless WebP, re-bake palace and temple only (§3.1 first bullet) | 2 | no blotch on the cedar-hall floor at s04/s07; black-void check passes |
| 7 | Zone EV from the meter script for palace and temple interiors (§3.5) | 1 | display medians inside the §3.5 ranges |
| 8 | Stalls, cheap half: cache `SkyResult` per variant, preload and keep both Nehemiah bakes, stagger cascades, `compileAsync` (§7.4, §7.5); ark: `ImageBitmapLoader` + one upload per frame (§7.3 item 3) | 2 | no frame > 50 ms on phone tier under 4× throttle at the switch and at ark load |
| 9 | QA script, first version: black void, blown, figures too close, camera in geometry, pitch, shaft scan (§8) | 2 | runs on all views; zero fails or each fail has a written waiver |

If time runs out, cut from the bottom, but keep 1, 3 and 4.

### 1.1 — days

| # | Step | Days | Acceptance |
|---|---|---|---|
| 1 | Bake v2: interior/exterior atlases, 32 texels/m interiors, portals, 8 bounces, OIDN, correct export albedos (§3.1, §3.2) | 3 | interior texel ≤ 3.5 cm desktop; cedar hall R/B ≥ 1.5; no visible noise at 100 % |
| 2 | Baked sun visibility in alpha, used beyond the cascades (§1.3 item 5) | 1.5 | a room seen from 150 m is dark inside; no pop at the last cascade edge |
| 3 | Probes: per-room PMREM with box projection, SH for non-lightmapped meshes (§3.3), specular occlusion (§3.4) | 3 | lamps off → no gold pixel above sRGB 40; shields and figures match the room's colour within 10 % |
| 4 | KTX2 for library and bakes (§7.2) | 2 | phone texture memory ≤ 110 MB in every walk; ark load has no frame > 33 ms |
| 5 | Lightmap cross-fade for the Nehemiah dissolve (§7.4 item 3) | 1 | no frame > 33 ms; the dissolve is continuous |
| 6 | Figures v2: MakeHuman base + our robes, six archetypes, VAT clips, impostors (§6) | 5–7 | a blind "is this a person" at 8 m on a phone screenshot; caps of §6.3 hold 60 fps |
| 7 | QA complete: colour casts by material mask, sun patch on phone tier, z-fight, UV stretch (§8) | 2 | gate in the release script |
| 8 | Volumetric sun pass, only if the owner asks (§2) | 3 | beam starts at the opening, is cut by columns, ends on its patch; ≤ 3 ms on a physical A15; forbidden-zone check passes |

### Not planned

- Froxel volumetrics, real-time GI, screen-space reflections, TAA: too heavy or not robust in WebGL2 on phones.
- WebGPU: revisit after 1.1; none of the above depends on it.
