# Ark stairs and sanctuary ark gold

2026-11-27. Source and CPU tests completed; rendered acceptance remains pending.
No commit, staging, browser, bake, dependency, version, Bible/teaching text or licence change.

## Changes and assumptions

- `src/walk/ark-tour.ts`: stop 7 stands beside the forward upper landing and looks back along the middle deck; stop 10 stands beside the aft flight's foot and looks along that deck. Both use normal standing eye height, with lateral offset from the stair opening. Stop 9 looks diagonally toward the occupied bays.
- `src/walk/tour-framing.ts`: corresponding subject envelopes and portrait camera positions for 7, 9 and 10. The framing still uses the reader's actual FOV and automatic fit. The honest default is to show the occupied deck beside each flight instead of looking up its underside.
- `tests/gallery/ark-views.test.ts`: stops 7 and 10 now require at least 30% clear targets; stop 9 retains its stronger 50% requirement. All three require a nonempty target set. The four nearest visible stalls must each hold animals or provisions. Existing counts, pair placement, clear walkway and other-stop visibility checks remain.
- No population change was necessary: the original all-stall scan was already 100% occupied in every interior view. The final scan remains 100%, including the nearest four visible stalls at each changed stop. Existing provision bays occupied by the ark builder's jars/crates count as provisions.
- `src/walk/tabernacle.ts` and `src/walk/temple.ts`: one `Interior Ark gold` material covers the box, crown, feet, lid, rings, poles and both chest cherubim. The temple's two standing cherubim also use it. The temple chest now follows the tabernacle chest's existing dynamic, ordinarily lit route instead of sampling the dark lid atlas.
- Gold uses linear RGB F0 `(1, 0.766, 0.336)`, metalness 1, roughness 0.4, no colour map multiplying an already-gold colour a second time, and environment intensity 1.2 in tabernacle / 1.25 in temple, matching their respective wall gains. No illumination or emission was added. These are material choices pending screenshot judgement, not a claim that rendered hue has been measured.
- The old tabernacle material name `Ark gold` missed the `Interior ` prefix filter in `main.ts`, so it was excluded from the room reflection probe. The new name includes it without changing the registration code.
- `tests/gallery/ark-gold.test.ts`: locates the actual chest independently of its material name, checks all its meshes (including the seven box parts and nested cherubim), one shared gold material, metalness >= 0.8, sRGB HSL hue 36–54 degrees, no emissive colour and normal blending. The name check also protects probe registration.

## Identical visibility scan: before and after

Actual settled tour cameras, cubit 0.445, desktop 1440x900 / 50-degree FOV and portrait 390x844 / 66-degree FOV. Same shipped animal GLB, floor selection, frustum, 55 m / 36 m distance limits, body/back/head ray targets and occluding geometry. Values below are clear targets / all targets in the scan, not pixel coverage.

- Stop 7 desktop: **9/39 (23.1%) -> 37/39 (94.9%)**. Portrait: **1/18 (5.6%) -> 17/17 (100%)**.
- Stop 9 desktop: **41/44 (93.2%) -> 40/43 (93.0%)**. Portrait: **9/10 (90%) -> 9/11 (81.8%)**. This stays above its existing 50% bar; it is not a visibility-percentage improvement.
- Stop 10 desktop: **2/112 (1.8%) -> 81/82 (98.8%)**. Portrait: **2/35 (5.7%) -> 20/20 (100%)**.

Every unchanged stop has exactly its original seen/clear pair on both platforms. The other-stop regression scan includes the original stop 6 desktop 0/0; only 7, 9 and 10 newly reject an empty target set.

Final in-frustum animal counts (independent population check): stop 7 desktop 85 animals / 14 kinds, portrait 43 / 7; stop 9 desktop 94 / 17, portrait 43 / 10; stop 10 desktop 84 / 18, portrait 32 / 11. Final filled stalls: desktop 92/92, 51/51, 92/92; portrait 86/86, 46/46, 87/87, respectively.

The CPU ray scan originally took several minutes. It now partitions the same occluder triangles into 5 m cells, with conservative complete-triangle bounds, before using Three.js's original triangle raycast. A centroid is divided by 5 m (equivalently the sum of its three vertices by 15). Material sides and world transforms are preserved. Running the original cameras through both implementations produced **identical results at every interior stop on both platforms**, checked by script. The partitioned baseline took 8.3 seconds. No occluder triangles were removed.

Projection check, without rendering: the outer landing edge is at NDC x -0.9375 for stop 7 and +0.9375 for stop 10 on desktop; portrait puts it beyond the frame at -1.5272 / +1.5272, with the near edge at -0.5139 / +0.5139. This supports the intended lateral framing but does not replace screenshots.

## Gold measurements and regression checks

The old tabernacle box material had metalness 0.55 and base-colour hue 38.04 degrees; its non-box parts used the shared furnishing material with metalness 0.5 after library loading. The temple used furnishing gold with metalness 0.6. Final chest scans in both walks report **metalness 1 and base-colour hue 42.73 degrees**, with all chest parts sharing the material. This measures material parameters, not tone-mapped pixels or a visual match to the walls.

The previous fixes' checks were rerun: sanctuary no-light/no-emission/no-additive effects, shadowless lamp rejection, incense handling, lightmap chart packing, and upright lamp bowls/cups/flames. All passed in the gallery suite. Subject-fit checks include 375x812, 390x844, 768x1024 and 1440x900 at cubits 0.4, 0.445 and 0.6; settled-camera collider checks passed too.

## Commands and results

Test commands below omit only output redirection to temporary logs, which were removed after recording these results.

- `node --test tests/gallery/ark-views.test.ts tests/gallery/walk-light-quality.test.ts tests/gallery/lamp-upright.test.ts` — original baseline: **26 passed, 0 failed**.
- `node --test tests/gallery/ark-gold.test.ts` — before the material fix: **0 passed, 2 failed**, as expected. Tabernacle lacked the shared probe-registered gold; the temple's static batching had removed the chest meshes from the identifiable chest group.
- `node --test tests/gallery/ark-gold.test.ts tests/gallery/walk-framing.test.ts` — **9 passed, 0 failed** after the material/frame changes.
- `node --test tests/gallery/.ark-views-before.test.ts` — temporary original-camera copy: first broad-box attempt **8 passed, 1 failed** because an exploratory assertion rejected the inherited stop 6 desktop 0/0; final partitioned baseline **9 passed, 0 failed**. Original camera snapshots came from read-only `git show HEAD:src/walk/ark-tour.ts` and `git show HEAD:src/walk/tour-framing.ts`. All temporary test/source copies were removed.
- `node --test tests/gallery/ark-views.test.ts` — first candidate **8 passed, 1 failed**: portrait stop 7 saw too few animal kinds from the lower deck. `node --test --test-name-pattern='varied animals' tests/gallery/ark-views.test.ts` — intermediate candidate **1 passed, 1 failed**. Moving stop 7 beside the upper landing resolved that regression; final full narrow run **9 passed, 0 failed**.
- `npx tsc --noEmit -p .` — **passed**, exit 0.
- `npm run test:gallery` — **238 passed, 0 failed, 1 skipped** (239 total), exit 0. The skip is the built-app `dist-shell/` check because that build is absent. Includes final nearest-stall assertions and both new gold tests.
- `npm run test:games` — **104 passed, 2 failed, 1 skipped** (107 total), exit 1. The only failures are the allowed known gates: `M4 protected paths are byte-unchanged against the RC base e21955f` and `all three shipped bake manifests match the protected base byte for byte`. The skip is the lazy web-assets check without a dist. Freeze gates were left strict.
- `git diff --check` — **passed**.

## Rebakes and unverified work

- **Temple needs a rebake**: removing the chest from static batching and assigning a separate material to the standing cherubim changes lightmap target batching/layout. Its current manifest cannot be treated as matching this source.
- **Tabernacle needs a rebake for final lighting review**: its chest remains excluded from atlas targets as before, but the exporter includes dynamic standard-material meshes as bake occluders/bounce surfaces, so their changed gold changes bake inputs. Runtime probes must also be recaptured normally from the rebuilt room.
- **Noah's ark does not need a rebake for this patch**: only tour framing changed; its geometry, materials, animals and stores are unchanged.
- No browser or bake was run, as instructed. No images or media assets were added. External `/Volumes/androidbuild/api-workers/walk-final/` captures were not inspected under the worktree-only rule.
- Screenshot acceptance is still required after the sanctuary rebakes: inspect both sanctuary ark stops and Noah's ark stops 7, 9 and 10 at 375x812, 768x1024 and 1440x900, in both locales; also reproduce the supplied WebKit 390x844 and Chrome 1440x900 cameras. Confirm the actual gold against the walls, stair position at the frame edge, filled stalls, and no new glow. CPU tests cannot establish those rendered outcomes.
