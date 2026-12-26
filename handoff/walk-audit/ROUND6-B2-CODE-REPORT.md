# World walks, round 6 B2 code handoff

**Capture is pending.** Eleven items have their scene or scan code in place. Item 7 has the linen fix and the scan, but the source of the top-centre quadrilateral is still unidentified. Item 5 also awaits the lead’s overlay review. The complete gallery acceptance run failed two reader-data checks. The focused walk tests passed.

The working tree is on `walks/r6-astra` at `e4c0c67`. **Commit hash for every row and for this report: none.** The offload rules reserve Git writes for the supervisor. The requested `handoff/scene-build-reference-2026-12-07.md` was absent. I used the B1 review’s section 6 description and the model, colour, materials, lighting, atmosphere and camera sequence in the task. All new surfaces and objects are code. The scene uses the existing local figure and ox geometry.

## Items

“Done” below means implemented and checked without rendering. B1 pixel measurements are from the lead’s review. B2 numbers below are measurements of configuration, geometry, projection or test inputs. All B2 screenshot numbers are outstanding.

| Item | Status and before → after | Files and regression coverage |
|---|---|---|
| 1 · G5 | **Done.** Temple sunless zones 0 → 2. Inner-room bloom strength .06 → 0 in both walks. Apply and restore the sun setting during room-probe acquisition as well. B1 temple 7 floor step 22.4%. | `src/walk/temple-main.ts`, `src/walk/render/{illumination,stage,probes}.ts`, `tests/gallery/walk-lamp-term.test.ts`. Named sun and zero-bloom tests, both mutation-checked. Existing lamp-zero tests rerun. |
| 2 · G2 | **Done.** Statue roughness .30 → .52, sheet variation .12 → .10, environment intensity 1 → .80. The statue and ark specular return now has a 1.10 × horizon ceiling inside the even box. Rebuilt body normals with a 60° crease and two smoothing passes on the robe. B1 figure p99 228–242 and peak 254. The gate now reads the whole visible figure, the hem and every frame pixel. | `src/walk/{cherubim,render/illumination,render/chunks,render/lightmap}.ts`, `scripts/{measure-mhp-evenness.py,walk-figure-mask.mjs}`, `tests/gallery/{walk-even-room.test.ts,walk-evenness-scan.test.py}`. Cap membership and shader checks, plus five in-memory gate tests. The silhouette helper projects the actual meshes, clips at the image edge and depth-tests against the chest and the other figure. |
| 3 · G1/G3 | **Done.** Replaced short sleeves and layered clothing with one opaque 16-fold robe, wrist-length sleeves, a hair cap and fillet. Only the head, neck and hands use selected source-model faces. Standing head bow 12°, arms 10° from vertical. Both figures retain ten-cubit height and span. Soles and hem meet the support at +.15 cubit. Separate figure contacts 0 → 2, with 22% linear attenuation and a .25-cubit falloff. | `src/walk/{cherubim,temple,temple-main,render/lamp-term,render/stage,render/chunks}.ts`, `tests/gallery/cherubim.test.ts`. Measured floor and hem, sleeve boundary, size and contact geometry. Extending skin above the wrist tripped the test. |
| 4 · G4/Q5 | **Done.** Shared kneeling generator for both covers. Body height .60 cubit, wing tip gap .06 → .03 cubit, wing length within 1.00–1.15 × figure height. On a 125 × 75 grid the wings alone occupy 63.74% of the area between the two figures, 33.5% of the whole lid. The plate, bead and both figures share one material instance. | `src/walk/{cherubim,render/illumination}.ts`, `tests/gallery/{cherubim,ark-gold}.test.ts`. Wing-only area, plan outline, root-to-tip ratio, gap, paired placement and exact plate material. Both walks tested. |
| 5 · G8 | **Code done, overlay approval pending.** At 375 × 812, 78° FOV, the extreme absolute horizontal coordinate of the sampled body vertices fell from 1.315 to .954 in normalized device coordinates. The eye-level centre-line alternative measured 1.755. The new pose is at (−11, 16.5, 9) cubits before clearance. Three phone wall boxes cover 13.67% of the image and contain zero projected figure pixels. In the old desktop tabernacle corner strip, the discarded wall portion still contains 398 projected wing pixels at 1440 × 900. Keep it in the objects region. | `src/walk/tour-framing.ts`, `scripts/{measure-mhp-evenness.py,walk-figure-mask.mjs}`, `tests/gallery/walk-framing.test.ts`. Reader-pose framing and collision checks. Restoring the B1 pose failed. The desk wall-only box and same-height references use 4.2. The historical whole-wall watch still prints. |
| 6 · G6/Q2 | **Done.** Replaced the separate cool silver environment with the gold room’s environment and linear silver F0 (.97, .96, .91). Roughness .42 → .38–.55 before tarnish. Half-amplitude wall hammer, ±3% cast variation, bottom 15% and joint tarnish. The original 6 mm bevel and 8 mm baked joint remain in the atlas geometry. 91 recessed backs and 182 shoulder strips leave a visible 4 mm dark centre at roughness .8. Added top, side and joint scan samples. | `src/walk/{tabernacle,render/illumination,render/interior-env,render/chunks,render/lightmap}.ts`, `scripts/walk-gold-scan.py`, `tests/gallery/tabernacle-interior.test.ts`. Environment identity, conductor response, socket count, seam instances and widths. Rechecked manifest geometry after an earlier direct width change produced two mismatches. |
| 7 · G7 | **Partly done.** Ceiling linen now uses the flat room fill instead of the pinched lightmap texel. The new scan counts pixels below 70% of local median and retains the earlier black-pixel row. A ray through phone tabernacle 10 at (.49, .045) first hits ceiling linen near (−15.0, 9.7, .1) cubits, then the upper coverings. The candidate clasp at x = −25 is away from that line. This identifies the receiving surface only. The caster is unresolved. | `src/walk/render/chunks.ts`, `scripts/walk-gold-scan.py`, `tests/gallery/tabernacle-interior.test.ts`. Flat-fill ordering and material-scope tests. Inspect the quadrilateral after the shader change before assigning a caster flag. |
| 8 · H8/Q1 | **Done.** Own-colour lamp scatter on 1 → 4 gold finishes. Leaf, carved leaf and floor now use the furniture’s equal-luminance F0 tint. The furniture-only shade term keeps its scope. B1 temple 6 floor-lit measured hue 32.9, luma 107.6, saturation 58.6%. | `src/walk/render/{illumination,chunks}.ts`, `tests/gallery/walk-lamp-term.test.ts`. Extended the own-colour and shade membership test. Reran the previous lamp, zero-weight and evens tests. |
| 9 · G9/H2/P3-6 | **Done.** Gold edge band 1.5 → 3 mm and darkening 12 → 8%. Directional burnish, near-floor dust, lit-room-only soot, per-finish roughness bounds and a worn floor path. The tent uses a continuous earth surface. Holy Place EV .55 → .40 and low-end interior saturation 1.08 → .96. Bronze now has a bounded roughness range. Strip panels 7 → 8, with separate relief and roughness/wear toggles and Chromium/WebKit phone modes. | `src/walk/{main,terrain/ground,terrain/sinai,library/materials,render/looks,render/illumination,render/chunks,render/lightmap}.ts`, `scripts/{walk-layer-strip.mjs,walk-layer-strip.py,walk-glsl-check.mjs}`, `tests/gallery/walk-even-room.test.ts`. Finish ranges and soot eligibility tested. Bronze, floor and oil-flame variants included in the expanded compiler check. |
| 10 · H4/H5/H3 | **Done.** 12 → 120 loaves on ten tables, in two rows of six per table. The extra 108 share one instance batch. Added service vessels, snuffers, trays, tongs and local support shadows. Existing coal beds carry three translucent curls. Holy Place/hekhal dust .025–.045, strongest within two cubits of the altar, zero in either inner room. The .036 × .09 m oil flame has a 1:2.5 profile, a fixed wick, ±6% level and .1-cubit tip sway. Ten sets of seven wick positions feed the floor BRDF; highlights fade by four cubits. Furniture floor darkening is capped at 25%. | `src/walk/{sanctuary-furnishings,tabernacle,temple,main,temple-main,render/lamp-term,render/illumination,render/chunks,render/stage}.ts`, `tests/gallery/walk-lamp-term.test.ts`. Loaf count, seven offsets, contact strength and geometry, flame profile, colour and sway, keep-out and zero dust. |
| 11 · H1 | **Done.** The twelve oxen form four groups of three. Centre radius 2.75 → 4.38 cubits, scale 1.55 → 2.29, shoulder-centre spacing 1.38 cubits, maximum measured body width 1.11, clearance at least .27 cubit. The Sea retains its 64-segment bowl with continuous lathe normals. Molten bronze roughness .48–.58. Water level 5.533 → 6.073 cubits. Stop 4 eye height 3.71 → 8.1 cubits. The laver now animates the normal texture actually attached to its water. | `src/{structures/temple-parts,walk/temple-setting,walk/temple,walk/temple-tour,walk/tabernacle,walk/library/materials}.ts`, `tests/gallery/sea-oxen.test.ts`. Measured ox file, positions, clearance, bronze bounds and bowl seam normals. |
| 12 · H6/H9/P3 | **Done.** Two door finishes changed from wood colour to leaf conductor, preserving geometry, sidedness and material names. The feather attribute runs from zero on the face to one beneath each vane. It can take 26% off the linear reflection and remains zero on the robe. Screen targets are 10–18% recess depth and edges ≤ wall +12. Fixed mercy-seat seam, phone single-board and base scan locations. Recorded furniture hue upper bound 42.0° and tabernacle base/shaft .72–.92. | `src/walk/{temple,cherubim,render/chunks}.ts`, `scripts/walk-gold-scan.py`, `tests/gallery/{cherubim,walk-even-room}.test.ts`. Checked vane and robe attribute ranges, door F0, metalness and sidedness. |

## Verification

The three commands below ran at all twelve item checkpoints and again after integration. The gallery includes the preceding items’ tests. npm cache, compiler intermediates and diagnostic inputs were directed to a temporary directory inside the worktree.

```sh
npx tsc --noEmit
npm run test:gallery
node scripts/walk-glsl-check.mjs
```

| Checkpoint | TypeScript | Gallery passed / failed / skipped | GLSL |
|---|---|---|---|
| 1 | pass | 293 / 2 / 1 | 80/80 |
| 2 | pass | 294 / 2 / 1 | 80/80 |
| 3 | one possibly-undefined access, fixed at 4 | 295 / 2 / 1 | 80/80 |
| 4 | pass | 295 / 2 / 1 | 80/80 |
| 5 | pass | 296 / 2 / 1 | 80/80 |
| 6 | pass | 296 / 2 / 1 | 80/80 |
| 7 | pass | 297 / 2 / 1 | 80/80 |
| 8 | pass | 297 / 2 / 1 | 80/80 |
| 9 | pass | 297 / 3 / 1 | 80/80 |
| 10 | pass | 299 / 3 / 1 | 80/80 |
| 11 | pass | 301 / 2 / 1 | 80/80 |
| 12 | pass | 302 / 2 / 1 | 80/80 |
| Final | pass | 305 / 2 / 1 | 96/96 |

At 9 and 10 the additional failure caught a change to the existing hammer-normal check. The shader was corrected and the check passed at 11. When expanding GLSL coverage, the first run compiled 95/96 because the checker supplied a lit-material define set to the basic flame shader. Its single and instanced variants now compile with their actual flags.

The two remaining gallery failures appeared at the first checkpoint. `tests/gallery/church-wording.test.ts` reports three allow-list entries with no matching shipped reader wording in this checkout. `tests/gallery/walkers.test.ts` cannot open `public/data/reader/catalogue.json`. The skipped case checks an optional `dist-shell/` build. Reader content, allow lists and packaging are outside this pass.

Additional commands and outcomes:

```sh
node --test tests/gallery/{ark-gold,cherubim,sea-oxen,tabernacle-interior,walk-even-room,walk-framing,walk-lamp-term,lamp-upright,walk-light-quality}.test.ts
python3 -IB tests/gallery/walk-evenness-scan.test.py
node --check scripts/walk-layer-strip.mjs
node --check scripts/walk-figure-mask.mjs
git diff --check
```

The focused Node suite passed 89/89, the Python gate tests passed 5/5, both syntax checks and the whitespace check passed. All three Python scan/strip scripts parsed with `ast.parse`. An in-memory uniform frame returned 0 on all eight engine/stop names. Raising only the second phone oracle figure to 215 returned 1 and triggered frame max, figure p99, median and hem. These were synthetic reader checks.

The temporary mutation driver ran each command below against one deliberate source edit and restored the source immediately. Each run failed exactly the named test. The restored versions pass in the focused suite.

```sh
node --test --test-name-pattern='the sun term is off' tests/gallery/walk-lamp-term.test.ts
node --test --test-name-pattern='bloom strength' tests/gallery/walk-lamp-term.test.ts
node --test --test-name-pattern='only the inner figures' tests/gallery/walk-even-room.test.ts
node --test --test-name-pattern='the floor supports' tests/gallery/cherubim.test.ts
node --test --test-name-pattern='placing them on the cover' tests/gallery/cherubim.test.ts
node --test --test-name-pattern='phone oracle pose' tests/gallery/walk-framing.test.ts
node --test --test-name-pattern='room dust is bounded' tests/gallery/walk-lamp-term.test.ts
```

The mutations disabled the hekhal sun rule, raised inner bloom to .01, raised the ceiling to 1.30, extended exposed skin above the cuff, widened the cover tip gap, restored the B1 phone pose and introduced inner-room dust. A geometry-only manifest comparison found 17/17 matching temple records and 23/23 matching tabernacle builder records. Nine of the 32 tabernacle manifest records belong to page dressing outside that fixture. The browser’s complete `data-lightmap` result remains outstanding. The temple ghost and its regression test stay in place.

## For the capture

1. Run review item 13 under the GPU lock with the ordinary reader parameters. Capture all temple and tabernacle stops on all four engine/size prefixes, the requested locale and viewport referee set, plain and masked lamp-off, both gates on the merged set, LS-9 turns and midpoint frames, nine regression frames and both top-down covers. Record actual lightmap attributes and phone timing. Compare with B1 on the same scan and reader settings.
2. Run `scripts/measure-mhp-evenness.py` and `scripts/walk-gold-scan.py` with their overlay options into `phaseB2/overlay/`. Confirm the magenta silhouettes follow the registered figures at the actual reader pose on both engines. The silhouette helper uses the fixed stop camera. Rotated LS-9 frames require their own registration. On desk temple 10 the wider figures enter parts of two historical wall/reference boxes. The whole-wall watch remains available, and the new local comparison masks the figure pixels. Confirm the phone under-wing wall sliver and the rear corner in tabernacle 11 before signing off the gate.
3. At temple 10 and tabernacle 11, check every frame’s maximum ≤200, each figure’s p99 ≤ wall +20, median and hem within ±5, and historical object blocks ≤ brightest wall +12. Check same-height above-wall ≤+.5, lamp-off ≤1/255 and no bloom. On temple 10 confirm robes, sleeve-to-wrist coverage, hair, bowed heads, feet, contact ring .76–.88, both complete bodies and the chest. The church’s full-size figure review is pending. Inspect the cover heads and kneeling posture from the reader camera and top-down in both rooms. Check plate/side .79–.86 and seam dip ≤1.5%.
4. At temple 6–10 run the brightness and floor-step rows. Temple 7 step ≤8% and mean ≥.33. At 6 and 9 inspect walls for sun shapes. Re-read tabernacle pool luma 184.6 ±4, saturation ≤72%, hue 38.5–41.0°, lamp-off delta. At temple 6 check floor-lit hue 34–38°, luma ≤110, saturation ≥64%. At temple 8 check floor luma 75–97 and hue 31.5–37°.
5. At tabernacle 7 and 11 confirm the narrow socket top, side and recessed-joint patches are on those physical surfaces. Check Q2 hex bands, hue 40–55°, saturation 10–22%, inner top from wall −10 through wall level. Inspect the 4 mm joints and rolled edge at both sizes. At phone 7/10 and desk 10 run `ceiling-dark` and the historical black row. Limit ≤.5% below .70 × linen median. If the top-centre quadrilateral survives, isolate its shadow caster before changing its flag.
6. Run eight-panel strips at tabernacle 7, 9, 11 and temple 4, 7, 10 on desktop WebKit and a phone engine. Check LS-2 colour separation, LS-3/4 texture contribution ≥2.0 in lamp rooms and ≥1.2 in inner rooms, lit-room patch std ≥6, inner in-sheet std ≥2.5 and 2–8 px band ≥1.3. Check H2 floor luma 120–150 / 85–100, veil-hem colour shift, and P3 phone base and single-board registration. Check LS-5 lighting delta ≥6 in the lamp rooms, ≤.6 in inner rooms; haze delta 1–3 only in the lamp rooms; grade delta ≤8 and gold hue change ≤2°. Record the actual strip deltas.
7. Count visible prop kinds from each reader camera, check the ground contact of small tools and serving vessels, and verify flame core, bloom radius, sway and smoke. Check floor highlights ≤200, fading by four cubits, and furniture contact 15–25%. Check oxen are individually countable at stop 4, bowl facet steps ≤2%, visible water and sky reflection in each basin, gold doors at 6/8/9, wing recesses 10–18% below adjacent faces and edges ≤ wall +12. Compare phone frame time with the 1.10 × B1 limit.

The only existing untracked handoff at task start was `handoff/walk-audit/ASTRA-B2-PROMPT.md`. It belongs to the incoming worktree.
