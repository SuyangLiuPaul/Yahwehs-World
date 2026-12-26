# Round 6 B4b · Cherub code re-fitted to the re-simplified meshes

Worktree `walks/r6-astra`, baseline `ef0b787`. The supervisor re-simplified both sources from the raw TRELLIS output (`scripts/cherub-mesh-sources/simplify-trellis.py`, quadric, 55k triangles each) and repacked without simplifying. A Claude agent (Codex was out of quota) fixed the code and tests. No browser, capture or network was used. Visual acceptance stays with the capture.

## Cause and fix

`shoulderRoot` took the minimum X of vertices in a narrow window (height ±0.005, lateral ±0.009). Quadric-simplified meshes are evenly dense, so the window held few or no vertices on the true skin and the rear surface was misjudged. The test used the same vertex window, so test and code shared the flaw.

- `src/walk/cherub-mesh.ts`: new `horizontalSection(body, height)` intersects triangle edges with the plane. `shoulderRoot` takes the rearmost point of that section on the scapula's fore-aft line. `plateFillet` reuses the same helper, and its raised lip now sits at the section height it was measured from (before, a fixed offset).
- `tests/gallery/cherub-mesh.test.ts`: the shoulder test raycasts the placed casting along the fore-aft line and requires root-to-rear distance of 0.005 H (tolerance 0.0001), instead of a vertex window. The nose and cheek landmarks are surface points from a ray (barycentric), not nearest vertices. A new test checks the fillet lip against the hem at all 128 angles (inside by 0.002 C, tolerance 0.00001). Expected extents updated: standing 0.333 x 0.237, kneeling 0.529 x 0.668.
- Thresholds were not loosened. The head-bow pivot (-0.020 H, 0.840 H) and the band 0.815-0.848 H are unchanged and the bow test passes against the new mesh.

## Mutation checks

| Mutation | Test | Result |
|---|---|---|
| Root inset 0.005 -> 0.05 | each actual wing | failed, "seated in the back" |
| Lip inset 0.002 -> 0.004 C | raised lip of the plate fillet | failed, 0.004 vs 0.002 +/- 0.00001 |

Both were restored; the suite passed again. A first lip mutation (raising the section height) did not fail the test. That was noted, and the inset mutation above is the one that exercises it.

## B4a -> B4b numbers

| Row | B4a | B4b |
|---|---|---|
| Triangles, standing / kneeling (packed) | 56,028 / 56,001 | 54,999 / 54,998 |
| Vertices, standing / kneeling | 24,817 / 26,788 | 23,714 / 23,665 |
| File bytes, standing / kneeling | 364,160 / 395,832 | 380,728 / 387,176 |
| Packed extents x, z, standing | 0.334 x 0.235 | 0.333 x 0.237 |
| Packed extents x, z, kneeling | 0.529 x 0.666 | 0.529 x 0.668 |
| Standing root X / H (-Z, +Z) | -.08283, -.07789 | -.08734, -.08784 |
| Kneeling root X / H (-Z, +Z) | -.05060, -.05085 | -.04940, -.04960 |
| Root inset into skin | 0.005 H | 0.005 H (now asserted to 0.0001) |
| Placed-figure shader/gallery tests | 16/16 | 17/17 (cherub-mesh + cherubim) |

Standing roots are now level in X to 0.0005 H (B4a differed by 0.005 H). SHA-256 of the runtime GLBs: standing `be39bf53b557a885200b8efb08f92bda665e00337bb27bd2bcc71d2f82389b5a`, kneeling `ab8871ed112230c51f233d2d4e2d8a900f09f4363a5e363bdc4852e763adcad7`. The robe, plate-contact, wing-apex, wing-tip-gap and plan-coverage rows are asserted by the existing tests and pass; they were not re-tabulated individually.

### Reader-camera NDC horizontal envelopes (existing bounds scan)

| Reader size | Temple 10, B4a -> B4b | Tabernacle 11, B4a -> B4b |
|---|---|---|
| 375 x 812 | [-.8997, .6745] -> [-.9042, .6726] | [-.5670, .4481] -> [-.5669, .4480] |
| 768 x 1024 | [-.5540, .4153] -> [-.5568, .4142] | [-.3982, .3146] -> [-.3981, .3146] |
| 1440 x 900 | [-.4863, .4871] -> [-.4863, .4868] | [-.2599, .2054] -> [-.2599, .2054] |

All inside the frame. The phone temple left edge moved 0.005 outward (-.9042), still clear of -1.

### Standing trunk sample (phone temple 10)

| Measure | B3 | B4a | B4b |
|---|---:|---:|---:|
| Down-facing area | 0.072% | 10.56% | **8.16%** |
| Upper-trunk area reflecting above +20 deg (two figures) | 5.82% / 2.60% | 31.92% / 22.83% | 32.92% / 21.82% |

The new normals cut the down-facing area from 10.56% to 8.16%, but it is still **0.16 points above the 8% target** (outside spec). It is a spatial sample of an unlabelled single-primitive body; only the capture can say whether the robe reads right.

## Verification

- `npx tsc --noEmit`: exit 0.
- `node --test tests/gallery/cherub-mesh.test.ts tests/gallery/cherubim.test.ts`: 17 pass, 0 fail.
- `npm run test:gallery`: 327 tests, 324 pass, 2 fail. The failures are the two pre-existing ones: "every allow entry still allows something" and "walker lines are byte-identical...". (B4a: 323 / 2 / 1.) The extra shoulder failure is gone.
- `node scripts/walk-glsl-check.mjs`: 112 / 112 shaders compile.

## Files

`src/walk/cherub-mesh.ts`, `tests/gallery/cherub-mesh.test.ts`, this report. Supervisor's: `scripts/cherub-mesh-pack.mjs`, `scripts/cherub-mesh-sources/*`, `public/models/cherubim/*.glb`.
