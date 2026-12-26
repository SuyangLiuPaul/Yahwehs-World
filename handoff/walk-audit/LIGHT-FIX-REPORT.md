# Walk lighting/material pass — 2026-11-26

Code changes are uncommitted. **Visual acceptance remains pending the owner's bakes and screenshots. The requested full test acceptance is not met**: see the exact results below. No browser, bake, deployment, commit, version change, Bible text, teaching text, caption or label was changed/run by this worker.

## Evidence and measured changes

Read `README`, decisions, licensing and verification playbook, then the complete `REVIEW.md`. Inspected contact sheets containing all 134 supplied phone/desktop originals; also opened temple 10 phone and temple 12 / palace 12 / Nehemiah 13 desktop at original resolution. Inputs were `/Volumes/androidbuild/api-workers/walk-audit/{wk-phone,cr-desk}-<walk>-NN.png`. Temporary inspection sheets were removed.

There is no rendered after-image in this sandbox. The review's black-pixel percentages are the visual baseline, not claimed improvements. Re-run the same pixel scan on the owner's new images before closing any visual row.

The same real-builder source scan, before and after:

- Shadowless sanctuary points: tabernacle **1 → 0**, temple **3 → 0**. Initial new unit run: **2 passed / 2 failed**; the identical four checks now **4 passed / 0 failed**. The volume checks alone already passed before the change: the offending light sources stood OUTSIDE the oracle and shone through its veil. The additional point-source check catches this mechanism.
- Volume scanned in world metres, with cubit 0.445: tabernacle x −35…−25c, z ±5c, y 0.75…10c; temple x −30…−10c, z ±10c, y 0.75…20c. Tests reject lights whose positions lie in the volume and any intersecting emissive/additive surfaces, including sprites. Positive controls inject each forbidden kind under a transformed parent and must be detected.
- Two parallel faces 0.4 mm apart: old millimetre edge weld **1 overlapping chart → 2 disjoint charts** with precise connectivity. New exports reserve **10 texels per edge**, exceeding Blender's **8-texel** dilation margin; previously padding was only **3**. Old manifests retain their original decoding/layout.
- New-layout sub-texel detail has **0 shared neutral UV islands**. It takes probe/material illumination; it is exported as occluding geometry without overlapping lightmap UVs. It is detached from baked triangles at load. Legacy small-chart behavior remains available for legacy manifests.
- Sanctuary interior atlas edge **2048 → 4096**, including **1024 → 2048** half-size phone atlases. Default interior samples for tabernacle/temple/ark/palace **256 → 1024**. Existing palace/ark 4096 interior atlases stay at 4096. New 4096 layout fits the real sanctuary geometry in the CPU check (including exterior targets as a conservative packing test): tabernacle 8,775 padded charts at 40.09 texels/m; temple 8,948 at 9.87 texels/m. These are whole-builder packing measurements, not the denser, separately split interior bake's measured density.
- Incense opacity **0.16 → 0.055**, plane height **2.4 → 1.1c**, top envelope below 2 m. It was already normal-blended by default; blending is now explicit, grey, depth-tested, and luminous incense motes are removed.
- Altar effect: **0 → 12 solid flame tongues**, plus **22 coal meshes**, **0 additive flame sprites** per shared fire. Ember bounds 1.8 → 0.7 m vertically, count 14 → 8.
- Standing cherub: each now has **2 closed cambered wing shells** and **96 rounded feathers**, rather than two flat membranes and planar feather strips. The unit check verifies manifold closure and real depth.
- Visible sun radiance **18 → 4**; bloom strength **0.12 → 0.06**, threshold **2.5 → 4**. Interior AO strength **1 → 0.7**, retaining at least 30% indirect light at a fully occluded texel.
- Material indirect irradiance floors: named interior materials 0 → 0.06 scene-linear, ark timber 0 → 0.12; bark 0 → 0.04. These feed reflected diffuse illumination, not emissive output or light objects. Values are conservative implementation assumptions requiring visual measurement; they are not claimed to meet a pixel target yet.

## Cause and fix by review row

The review has no persistent row IDs except T1/T2. Entries below identify rows by walk, severity, stop and symptom. All rendered outcomes remain unverified until the same cameras are recaptured. On mixed geometry/material rows only the lighting/material/effect portion is addressed.

### Tabernacle

- **P1 11, both — smeared upper-wall band, stripes and ring blotches.** Confirmed incompatible 3px packing / 8px bake margin, coarse edge welding and atlas-wide filtering. New layout 3 uses precise planar connectivity, disjoint padded rectangles, chart-confined dilation/filtering, no shared small-detail islands, larger interior atlas and more samples. Encoded-atlas dithering reduces stored gradient banding. Re-bake most-holy and holy together.
- **P1 7–10, both — wall bands/streaks.** Same atlas mechanism and fix. The export and loader use the same new layout; hashes still reject changed geometry.
- **P1 7–8, both — blown round wall hotspot.** The shadowless lamp point provided a specular orb and illuminated through cloth. Removed it; the existing bake lamp remains the source. Bloom is capped. Re-bake holy place.
- **P1 7/8/10 — black ceiling and veil gaps.** Ceiling used the veil factory without a stable interior material identity. The ceiling and veil now have named, rough, procedural cloth, a diffuse floor, neutral cloth illumination, and interior probe binding. Interior AO no longer multiplies the light completely away. Re-bake both rooms; panel geometry is unchanged.
- **P1 11, both — olive gold/black reflected stripe.** Existing probes were present; adding another sky map would not solve this. Feed them the corrected bake and diffuse fill, remove the unshadowed point leak, make probe neutralization less yellow, and keep named silver/gold/cloth tied to indoor probes. Re-bake both rooms, then recapture the probes at normal startup.
- **P1 3–4, both — flare-only altar and distant sparks.** Shared `addFire` now constructs flame volumes/coals with normal blending, and confines embers close to the hearth. Fire/coals are dynamic and `bakeIgnore`, so they cannot bake a decorative hotspot into architecture.
- **P2 5–6 — white/grey-blue laver water.** Water was already physical, not emissive. Mirror-like roughness and strong environment gain exaggerated view changes. Increased roughness/clearcoat roughness and reduced reflection gain; water remains lit and depth-tested.
- **P2 4, both — grey right court linen.** Added modest reflected-light fill to double-sided linen; retained its translucency and existing CC0 maps. Re-bake exterior linen/court; shading is still directional.
- **P2 6, both — orange light outside tent.** Removed the lamp point that could shine through the enclosure. Existing painted halos remain invisible; real flame meshes keep depth testing. Re-bake holy place.
- **P2 0–3, both — stepped pale mountain layers/dark specks.** Corrected undefined reversed-edge GLSL `smoothstep` in the common sky/ground horizon blend. Kept the previous antialiased half-float horizon-card fix and reran its tests. Birds now have narrow bodies/swept wings rather than two diamond-forming triangles, remain absent from startup probes until positioned, and are suppressed below 1.5 projected pixels. Underlying ridge geometry was not rebuilt.
- **P2 8 — salmon bread.** Changed albedo from `#c98f4d` to muted baked brown `#a77b42`; neutralized room reflection tint. Re-bake holy place so bounce matches the material.
- **P2 7–10 — grey silver sockets.** Silver was already metallic. Corrected the irradiance/probe inputs and removed shared bright/dark tiny-chart averages; retained the existing silver material. Re-bake both rooms.

### Temple

- **P0 10, both — T1, glow on rear wall above ark.** Found two shadowless lamp points with 34 m ranges plus a shadowless incense point with 6 m range. They stood before the veil and their ranges reached the oracle; there was no actual light located above the ark. Removed all three. The ten real lampstand anchors now register shadowed Cycles bake lamps; there had been a comment promising this registration but no registration in `temple-main.ts`. No light/emissive/presence effect was added in the oracle. The changed wing geometry invalidates the old bake; do not approve the fallback render or reuse the old atlas. Re-bake oracle and hekhal, then inspect the rear wall in both engines.
- **P1 5/6/8/9, both — T2, incense light shaft/discs.** Three pale overlapping planes, plus nearby light/motes, made a column even though the planes' default blend mode was already normal. Explicit normal blend, grey, low opacity, shorter planes, no incense point and no luminous motes. Depth testing stays enabled.
- **P1 10, both — horizontal dark upper wall.** Same atlas padding/filtering fault as tabernacle, fixed by layout 3 and larger interior bake; requires oracle re-bake.
- **P1 10, both — flat jagged cherub wings/banding.** Closed cambered gilded shells, thick rounded feather carving, separated depth layers and smooth normals. Gold uses a real metal response with roughness no longer multiplied down to a near mirror. The rest of the figure form/count/span is unchanged. Re-bake oracle; small feathers receive probe light instead of shared UV blocks.
- **P1 10, both — sepia instead of gold.** Existing room probes are now fed corrected irradiance, their neutral setting is 1 rather than 0.5, and shader neutralization uses warm white rather than strongly yellow white. Gold roughness has a defined floor. Re-bake both rooms and recapture probes.
- **P1 7, both — crushed tables/end of hall and hard floor light patch.** View-independent material fill, softer finite-radius bake lamps at all ten lampstands, AO cap and chart-confined filtering. Tables already used gold; atlas/probe illumination was the missing input. Bread placement is unchanged. Re-bake hekhal.
- **P1 5, both — door highlight/bloom and black space over veil.** Raised gold roughness, removed roughness-map multiplication, capped bloom and added indirect fill. Re-bake hekhal/exterior door area.
- **P1 1–3, both — flat altar block.** Bronze and cast-bronze panels now use the existing CC0 bronze maps in world metres, rather than one procedural panel stretched over the full altar. Main startup waits for this library, including maps requested by the asynchronously loaded oxen. Re-bake exterior altar/court.
- **P1 0/11/12 — beige neighbouring boxes.** Existing procedural masonry/plaster now includes instance transforms; shared neutral sky illumination and corrected bake retain surface detail. This pass changes material rendering, not the neighbouring buildings' massing or the city layout. Re-bake exterior/ground.
- **P1 4, both — flat copper oxen.** Existing authored oxen receive the same physical-scale CC0 bronze treatment, including models without UVs. Count, placement and model shape are unchanged. Re-bake exterior for their occlusion.
- **P2 0/11 — horizon stripes.** Corrected the common reversed-edge horizon blend; retained final-screen dither and the prior half-float far-card implementation. Shared sky illumination changes require a new bake.
- **P2 0, both — dark saw-tooth platform base.** Increased receiver normal bias from the old 2/6/15 cm caps to 5/12/25 cm caps, based on 1.25 shadow texels rather than 1; no large normalized bias. Corrected atlas gutters/AO also remove artificial edge darkness. Exact terrain intersections still need screenshot inspection.
- **P2 11–12 — white quads/terrain specks.** The common bird effect was two triangles forming a diamond and could enter startup probes at the origin. It now starts with count zero, positions before drawing, uses swept silhouettes and culls subpixel marks; `bakeIgnore` and no-shadow flags stay. This is a code-supported candidate for the photographed marks, not a renderer-confirmed identification of every white quad. Re-bake exterior/ground and inspect the same pixels.
- **P2 11–12 — near-black chamber roofs/roof-edge flicker.** Cedar gets reflected fill; padding, chart filtering and shadow normal bias address false dark edge patterns. Re-bake all exterior roofs. Any residual coplanar-face flicker must be located in the new captures; no unproven geometry was deleted.
- **P2 5 vs 6/8/9 — veil changes blue to brown.** Fog is off on the veil material itself, sheen is restrained/neutral, illumination is neutralized for cloth, and the veil is bound to an indoor probe even when seen from the court. Re-bake both rooms and recapture probes.
- **P2 6/8 — blocky gold texels/blown floor pools.** Doubled interior atlas edge and samples, separated islands, softened bake lamps, removed live points and raised gold roughness. Re-bake hekhal/oracle.
- **P2 6 — grey foreground table.** It already had the gold material; the corrected tiny-detail/probe/bake path supplies its missing room light. Re-bake hekhal.
- **P2 1–2 — black bronze pillars/bright porch line.** Physical-scale CC0 bronze, less saturated sky IBL and better shadow bias. Re-bake porch/court. A physical opening/seam, if still visible, is not claimed closed without a render.
- **P2 4 — rectangular Sea reflection/no visible water.** Reduced environment intensity 2 → 0.8 and increased roughness/clearcoat roughness. Water level/rim geometry and the camera are unchanged; the no-water sightline remains for the framing owner. Re-bake exterior illumination.

### Ark

- **P1 7/10 — black stair flight (review baseline 67–80% black).** Stair ramps used timber but could receive almost no baked indirect light. Interior timber gets a 0.12 irradiance floor, interior AO is capped, and every stair/cleat/post uses the same physical-scale timber mapping. Re-bake decks in dawn and storm. No new black-pixel percentage is claimed.
- **P1 3/4/9/10 — grey inner hull.** Replaced panel-UV timber with the existing CC0 weathered-timber material at 1.2 m scale, warm pitched-brown albedo and restrained normals. The stair-stepped silhouette is unchanged. Re-bake decks.
- **P1 1–2 — black hull base/hardware.** Pitch shader base changes from linear (0.026, 0.019, 0.015) to (0.055, 0.035, 0.022), preserving variable glossy pitch. Hardware albedo `#3f3224 → #806044`, metalness 0.78 → 0.65. Re-bake exterior/yard for both variants.
- **P1 0/13/14 — blown skylights/sky/bloom.** Sun/bloom caps, softer indirect AO and rougher, consistent timber reduce glints without lifting exterior exposure. Re-bake both variants.
- **P2 3–6 vs 7–8 — near-black/olive posts.** Unified timber maps/scale and view-independent fill, plus less blue sky illumination. Instanced posts take IBL rather than an inconsistent neutral chart average. Re-bake decks.
- **P2 3–6/8/9 — moiré planks.** Replaced 12–18 repeats per panel with metre-scale CC0 world projection, retaining library mipmaps/anisotropy. Re-bake all deck/hull materials.
- **P2 11–13 — inconsistent ceiling tiling/grey panel.** Same world-scale cedar treatment on all deck/beam faces; panel UV scale no longer controls the texture. Re-bake upper deck.
- **P2 0 desktop — black tree trunk/detached foliage.** Bark albedo `#4c4136 → #685340` and diffuse fill remove zero-detail trunk shadows. Foliage/branch placement is geometry and is unchanged. Re-bake yard/ground.
- **P2 14 — ground rings/hard texture edge.** Added world-space jitter to the near/far texture-scale transition instead of concentric radial switching; planar bake illumination feathers over its outer 4% into sky irradiance instead of extending a clamped edge indefinitely. Atlas encoding is dithered before 8-bit storage. Re-bake yard/ground, both variants.
- **P2 9 — duplicated/stiff green family.** Less saturated sky IBL addresses the lighting tint only. Family instances/poses are unchanged.
- **P2 3/4/9/11 — black ceiling band.** Consistent interior timber fill, capped AO and padded bake; re-bake all decks.

### Palace

- **P1 7–8 — crushed throne hall (review baseline 43–78% black).** Those cameras stand in/before the porch, so the throne room's zone gain does not apply to the room being looked at. Named interior cedar/ivory/gold now have view-independent indirect fill; metals are bound to room probes rather than the open sky. This does not depend on moving either camera or waiting for entry into stop 9's room. Re-bake throne hall, porch and cedar hall.
- **P1 1 — black doorway/pale shields.** Same view-independent indoor fill and probe-bound gold removes the sky-reflection discontinuity through the door. Re-bake cedar hall and porch.
- **P1 6 — grey panel/starburst at left.** Correct instance-space material sampling, room-bound metals and capped bloom address material/glare. The camera/table collision and any actual wall gap are unchanged and not claimed resolved. Re-bake cedar hall.
- **P1 9–10 — ivory masonry pattern/blobby lions.** Ivory joints are fine veneer seams: width 0.012 → antialiased 0.002c, contrast 22% → 4.5%. The lions' existing authored form is retained; their gold receives indoor reflections. Re-bake throne hall.
- **P2 3–5 — faceting/blotched columns/glowing white surrounds.** Column radial segments 16 → 40; round shields 16 → 40, cups 10 → 32; layout 3 removes tiny-chart shared averages and adds chart-isolated filtering. Unlit window surrounds are now rough, lit stone-coloured material. Re-bake cedar hall.
- **P2 4 — grey-white beam.** Named cedar with corrected procedural/instance sampling and reflected fill. Framing is unchanged. Re-bake cedar hall.
- **P2 5 — dark lower gallery.** View-independent cedar fill plus capped AO; re-bake cedar hall/gallery.
- **P2 12 — green cylinder/flat brown slabs.** Less saturated sky IBL, correctly sampled timber and probe/material inputs address material colour/detail. The dune burying stair feet is terrain geometry and is unchanged. Re-bake exterior and ground.
- **P2 0 — tree style/placement/horizon.** Common sky horizon blend fixed. Tree shape and clipping placement remain outside this material pass.
- **P2 6 — floor rings.** Chart-confined filtering and dither before encoded-atlas quantization, in addition to existing final-screen dither. Re-bake cedar hall floor.
- **P2 7 — glowing lions.** They already used metallic gold rather than emissive material. They had reflected exterior sky while surrounding architecture retained the dark bake. Binding named indoor metal to indoor probes removes that mismatch, and shared sunlit neutral islands are removed in new bakes. Re-bake throne hall/porch and recapture probes.

### Nehemiah

- **P1 13 — black facade rectangles.** Temple limestone/timber now receive reflected-light fill and corrected atlas/AO sampling; original mapped masonry remains. This avoids material/bake zeroes without emissive windows. Re-bake temple exterior and hekhal in both states; the facade's recessed geometry is unchanged.
- **P1 13 phone — offset dark blobs.** Disabled the separate hand-painted instanced contact-blob overlay, marked no-cast and bake-ignore. Existing real shadow casters remain. Tests inspect the actual crowd's blob objects and verify none are visible. No figure/pose/population changes.
- **P1 3 — black table/beams.** Corrected instanced timber coordinates and orientation; less blue sky fill. Camera collision is unchanged. Re-bake building state.
- **P1 0/10/13 — striped modern temple.** Procedural facade/masonry now samples the instances' actual world positions, named temple surfaces receive fill, and plain plaster is procedural. The building's massing and horizontal structural courses are unchanged; a material pass alone does not make that shape less modern. Re-bake both states.
- **P2 0/4/7/12 — horizon stripes.** Corrected common sky horizon blend. New sky IBL is 70% rather than 35% desaturated to remove saturated blue shade. Re-bake both states.
- **P2 6/7/12 — blue-grey wall walk.** Less saturated sky lighting, retaining the existing warm masonry palette/grade. Re-bake both states so runtime and stored bounce agree.
- **P2 2 — sun halo/blue shade/flat gate slabs.** Reduced sun/Mie aureole and bloom, neutralized sky fill, and corrected instance transforms in the gate timber shader. Re-bake building state and ground.
- **P2 1/12 — flat white sheep.** Model conformance now converts imported unlit materials to lit standard materials while preserving maps, geometry and transforms; removes emissive output and retains wool tint. Unit test covers an actual Basic-material input. No sheep added/removed/repositioned.
- **P2 5–6 — stretched tower/block texture.** Procedural masonry uses correctly transformed world position/normal, including inverse-scale correction for anisotropically scaled instances. It no longer samples the same unit primitive face. Re-bake building state.
- **P2 9 — pixelated plaza patches/bush in gate.** Removed contact-blob overlay, corrected padded atlas filtering and adjusted shadow normal bias. Bush placement is unchanged. Re-bake dedication state and plaza/ground.
- **P2 4 — bare scaffold poles/dark slab.** Fixed instance transforms in timber and use post grain for scaffold poles. Stray slab geometry is unchanged; no asset was deleted based on an unverified identification. Re-bake building state.
- **P2 11 — hard paving/earth line.** The Water Gate square receives a three-cubit dusty material apron blending toward earth at its bounds, with world-space noise breaking the straight colour boundary. Geometry and colliders remain fixed. Re-bake dedication square/ground.

### Shared review rows

- **P1 capture.log — active atlas absent.** The loader now records actual successful atlas names, including half-size suffixes, layout version and optional ground atlases. `scripts/bake-captures.mjs` prints these per stop and writes a companion `lightmap-detail-<engine>.json`, while preserving the existing string-state JSON. Added loader regression verifies filenames and layout 3.
- **P1 portrait black ceilings — lighting portion.** Covered by ceiling/deck material fill and AO changes above. Portrait camera/FOV/layout was not changed.
- **P2 inconsistent people/tree styles and HUD-free captures.** No style replacement or caption/HUD work in this pass.

## Tests added and previous-fix regression

`tests/gallery/walk-light-quality.test.ts` adds 14 tests: both sanctuary volumes and positive controls, both shadowless-point counts, incense properties/envelope, closed carved wings, old/new UV-overlap reproduction, packing real sanctuary geometry, solid flame/coals, shader instance transforms/reserved GLSL identifiers, probe-only tiny detail, disabled crowd blobs, conversion of unlit wool and safe initial bird effects.

`tests/gallery/walk-lightmap-loading.test.ts` adds one test exercising an actual layout-3 load: exact UV assignment, tiny-detail detachment, interior AO floor, active atlas filenames. Existing 16 loader/legacy-opacity/cache tests remain intact.

`tests/bake/test_chart_padding.py` runs the real bake filter functions on two differently coloured islands with opposite sun visibility. It asserts gutter dilation, finite values and zero cross-island light/visibility contamination, without importing Blender or writing any image.

Re-ran the preceding smoke/horizon fix's own `tests/gallery/walk-smoke-horizon.test.ts`: **2 passed**, including normal low drifting smoke, premultiplied horizon coverage, half-float texture format and mip/filter settings.

Exact validation commands and results:

- Initial `node --test tests/gallery/walk-light-quality.test.ts`: 4 tests, **2 pass / 2 fail**, before removing the leaking points.
- `npx tsc --noEmit -p .`: **pass**, final run exit 0. An intermediate run caught two type/import errors; both corrected before the final run.
- `node --test tests/gallery/walk-light-quality.test.ts tests/gallery/walk-lightmap-loading.test.ts tests/gallery/walk-smoke-horizon.test.ts`: **33 pass / 0 fail**.
- `python3 tests/bake/test_chart_padding.py`: **1 pass / 0 fail**.
- `node --check scripts/bake-walk.mjs` and `node --check scripts/bake-captures.mjs`: **pass**, both exit 0.
- `npm run test:gallery`: 213 tests: **210 passed / 2 failed / 1 skipped**; exit 1.
- `npm run test:games`: 107 tests: **97 passed / 9 failed / 1 skipped**; exit 1.
- `git diff --check`: **pass**, exit 0.

Gallery failures: generated `public/data/reader/catalogue.json` / reader book JSON is absent, causing the exact walker-text check to fail; the unchanged church-wording allow-list test also finds three unused quotation entries without the reader data. No reader payload was fabricated and no allow entry was changed.

Games failures: eight tests cannot read missing `public/data/reader/text/{bsb-yhwh,rst-yhwh}/…` fixtures. The ninth is `tests/games/builders-unchanged.test.ts`, M4: `git diff --exit-code e21955f -- src/structures src/walk public/walks scripts/bake-walk.mjs`. Its demand for byte-identical walk builders conflicts with this task's required walk-builder changes. It was not weakened or removed. The owner must reconcile that old freeze gate; this report does not claim the acceptance suite passed.

## Exact re-bake work for the owner

Re-export each walk through `__stage.exportBake()` from `?bake=export`; **do not use `--encode-only` on an old scene export**. The existing setup gate/`stage.waitFor` is preserved: export awaits all builders, registered openings, lamp sources and material loading. Runtime bakes are still skipped during export. Dynamic fire/smoke/animals remain outside targets; `bakeIgnore` effects do not occlude the bake. Moving cloth still occludes where its authored `bakeAlpha` permits it. New layout 3 keeps static sub-texel carving as occlusion-only geometry, with probe illumination at runtime.

Required sets (all include fresh light, AO, separate visibility, full and half-size outputs):

1. `tabernacle`: **holy place + most-holy place** interior (4096), exterior court/linen/altar/door/coverings and ground (2048).
2. `temple`: **hekhal + oracle** interior (4096), exterior altar/Sea/oxen/porch/pillars/all roofs/context and ground (2048). Inspect stop 10 first before accepting any other result.
3. `ark`: **all three decks, their undersides, ramps, posts and inner hull** interior (4096), pitched hull/hardware/yard/woodland and ground (2048).
4. `ark-storm`: same geometry/sets, storm sky. There is currently no shipped storm bake manifest in this checkout; export `--walk ark --variant storm` to generate it rather than copying dawn lighting.
5. `palace`: **cedar hall/gallery + porch + throne hall** interior (4096), exterior bronze/timber/stone and ground (existing exterior 4096 setting).
6. `nehemiah`: **hekhal** interior (4096), building-state walls/towers/scaffolds/gates/temple/facades/paving and ground (existing exterior 4096 setting).
7. `nehemiah-dedication`: hekhal (4096), dedication gates/temple/square/plazas and ground (4096).

Use `node scripts/bake-walk.mjs --walk <walk> --url <dev-url>`; add `--variant storm` or `--variant dedication` for those sets. The updated script selects 1024 interior samples for tabernacle, temple, ark and palace; pass `--samples-int 1024` for Nehemiah too if the first interior result is noisy. The script emits both full and half atlases and the manifest. The doubled sanctuary atlas edge means four times the interior texture pixels; phone memory/frame time must be measured by the owner.

After bakes, reload so each room's PMREM probe captures the corrected materials/bake. Re-capture all reviewed stops in Chromium and WebKit, and the handoff's 375×812, 768×1024 and 1440×900 sizes in both locales. Hold the actual tour poses/time; do not substitute debug cameras. Repeat the review's exact black-pixel scan, then compare hotspots, saturated whites, seams and colour at the same pixels. Specifically verify the oracle rear wall has no pool/halo and incense never reads as a shaft; then re-run the previous smoke/horizon checks. Validate actual `lightmapName`/layout 3 in the new capture log, not just readiness.

## Boundaries and honest defaults

No new non-code asset is introduced, so there is no new asset-manifest row. All new material detail is code or the repository's existing CC0 bronze/cedar/weathered-timber library. No AI texture was generated or newly used. The old tabernacle veil's asynchronous generated texture override was removed in favour of its existing procedural embroidery. Licensing strings and attribution are unchanged.

Camera/framing, ark population and replacement mannequins were left to their assigned workers. The shared crowd file changes only the contact-shadow overlay; shared animal rendering changes only material conversion and preserves geometry/transforms. Bird rendering changes preserve flock counts and paths. Carved wing form, diffuse-floor values, lamp soft radius and the dusty paving apron are display assumptions, for the owner's commit notes; measured counts, spans, colliders and text keys/placeholders are preserved.

Remaining uncertainty is visual, especially the exact source of every white quad, any real wall gap at palace 6 / porch seam, roof coplanarity, exposed wall cuts/floating merlons and the unchanged facade/model silhouettes. Do not mark those geometric portions closed based on this report. Reader data and the old M4 freeze gate must also be resolved before the requested full acceptance can pass.

## Changed paths left for supervisor review

- `handoff/walk-audit/LIGHT-FIX-REPORT.md`
- `scripts/bake-captures.mjs`
- `scripts/bake-walk.mjs`
- `src/structures/temple-parts.ts`
- `src/walk/ark.ts`
- `src/walk/jerusalem-masonry.ts`
- `src/walk/jerusalem-surfaces.ts`
- `src/walk/library/trees.ts`
- `src/walk/main.ts`
- `src/walk/nehemiah-works.ts`
- `src/walk/nehemiah.ts`
- `src/walk/palace-main.ts`
- `src/walk/palace.ts`
- `src/walk/render/atmosphere.ts`
- `src/walk/render/chunks.ts`
- `src/walk/render/life.ts`
- `src/walk/render/lightmap.ts`
- `src/walk/render/looks.ts`
- `src/walk/render/post.ts`
- `src/walk/render/shadows.ts`
- `src/walk/render/sky.ts`
- `src/walk/render/stage.ts`
- `src/walk/robed-figures.ts`
- `src/walk/tabernacle.ts`
- `src/walk/temple-main.ts`
- `src/walk/temple-setting.ts`
- `src/walk/temple.ts`
- `src/walk/terrain/ground.ts`
- `tests/bake/test_chart_padding.py`
- `tests/gallery/walk-light-quality.test.ts`
- `tests/gallery/walk-lightmap-loading.test.ts`
- `tools/bake/bake_walk.py`

Pre-existing untracked `handoff/walk-audit/REVIEW.md` and `node_modules` were not changed.
