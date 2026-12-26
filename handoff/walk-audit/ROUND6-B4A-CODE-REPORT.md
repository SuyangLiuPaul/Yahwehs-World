# Round 6 B4a · Modelled cherubim

Worktree `walks/r6-astra`, baseline `df7571c`. Both pairs load their modelled bodies through the sanctuary builders. All 16 cherubim tests pass. Four source mutations failed at their intended assertions. The gallery suite still has the two failures recorded in the B3 run report. The standing trunk sample also exceeds the earlier 8% down-facing-area target. Visual acceptance remains with the design lead and the church.

## 1. Compression — done

| Body | Triangles, raw → packed | Vertices, raw → packed | Vertices in fixed head box | File bytes, raw → packed | Packed width × height × depth |
|---|---:|---:|---:|---:|---|
| Standing | 122,186 → 56,028 | 53,348 → 24,817 | 21,047 → 11,698 (55.6% retained) | 2,014,352 → 364,160 | 0.33378 × 1.00000 × 0.23524 |
| Kneeling | 175,729 → 56,001 | 78,054 → 26,788 | 14,529 → 7,720 (53.1% retained) | 3,982,928 → 395,832 | 0.52852 × 1.00000 × 0.66634 |

**Files**

- `scripts/cherub-mesh-pack.mjs`
- `scripts/cherub-mesh-sources/cherub-standing.glb` and `scripts/cherub-mesh-sources/cherub-kneeling.glb` hold the original input bytes outside the web payload.
- `public/models/cherubim/cherub-standing.glb` and `public/models/cherubim/cherub-kneeling.glb` are the runtime files.

Both source nodes have identity transforms. The vertices run from soles at raw Z≈0 to crown at raw Z=1. The standing nose points toward raw −Y. The kneeling nose and knees point the same way. In the corrected Y-up files, depth is +Z toward the face. At nose height the standing midline projects 0.06940 H forward, versus 0.05213 H at the cheeks. The kneeling measures are 0.23562 and 0.20443 H. The kneeling lower-front section reaches 0.32444 H versus 0.09204 H at hip height.

The script uses the ark pack's installed glTF Transform and meshoptimizer dependencies. The source standing mesh has 28,127 edges shared by three faces. A topology-preserving simplification stopped at 75,929 standing triangles. The pack uses meshoptimizer's clustering simplifier with protected samples on the head and hands, original normals, 14-bit positions and 10-bit normals. Reported relative simplifier error is 0.00163 standing and 0.00227 kneeling. The head count uses the same box before and after decoding. In packed axes, standing uses |x| < 0.08 and y > 0.845. Kneeling uses |x| < 0.10, y > 0.75 and z > 0.11. H is the source crown height. Reading hair rows, folds and fingers under sanctuary lighting remains a capture check.

The rebuild used `ASSET_TOOLS=/Volumes/androidbuild/cl-world-assets/tools node scripts/cherub-mesh-pack.mjs`. Repeated runs produced identical SHA-256 hashes under `shasum -a 256 public/models/cherubim/*.glb`.

| Asset | SHA-256 |
|---|---|
| Standing | `aebc6ba3462392d3634a29d147c7b6cd1e0008572be4da514f02095f3263bbbe` |
| Kneeling | `a8a6500b3607b85bb1a1956efd930200f4ce848aedc1b768a6561a772964a24e` |

## 2. Body integration — done in code

**Files**

- `src/walk/cherub-mesh.ts` decodes the GLBs, poses the standing head, measures the shoulder sections and builds the plate fillet.
- `src/walk/cherubim.ts` places both pairs, attaches the existing feather wings and supplies the previous coded bodies on load failure.
- `scripts/walk-figure-mask.mjs`, `scripts/walk-mesh-preview.mjs` and `tests/gallery/fixtures/cherub-glbs.ts` connect the existing Node inspection tools to the same packed files. The mask formerly served only `man.glb`, which would have silently measured the fallback.

The standing head rotates 12.00° about the neck at forward coordinate −0.020 H and height 0.840 H. The bend ramps smoothly through 0.815–0.848 H. The sculpt's normals follow the deformation. Soles and crown finish at 0.00000 and 10.00000 cubits above the figure origin. The oracle still uses the reader's original camera, floor height, wall contacts, wing-tip span and room gold. Each pair shares its finished geometry.

The kneeling GLB has no skeleton. As a surface estimate of bow, the test measures the forward inclination of the chin-to-forehead-band line in each original sculpt. It measures 29.34° kneeling and 4.40° standing, a relative bow of **24.95°** against the 24° target. The test allows 2° for landmark selection. The kneeling head keeps the supplied pose.

| Shoulder section, finished local +X forward | Height / H | Lateral offset / H | Rear X / H | Shoulder midpoint X / H | Root X / H |
|---|---:|---:|---:|---:|---:|
| Standing, −Z | .780 | −.075 | −.08783 | −.02704 | −.08283 |
| Standing, +Z | .780 | +.075 | −.08289 | −.02487 | −.07789 |
| Kneeling, −Z | .740 | −.110 | −.05560 | +.01245 | −.05060 |
| Kneeling, +Z | .740 | +.110 | −.05585 | +.00995 | −.05085 |

The section frame is the upright, unit-height body before scale and cover placement. Each root sits 0.005 H inside the rear surface. The Node test measures the placed shoulder surfaces and the nearest actual wing vertices independently.

| Same geometry scan, cubits unless noted | B3 coded | B4a modelled |
|---|---:|---:|
| Standing triangles including both wings | 38,904 | 67,476 |
| Kneeling triangles including wings and join | 35,192 | 68,985 |
| Kneeling crown above actual plate | 0.6000 | 0.6000 |
| Finished pooled-robe depth / crown height | 0.6237 | 0.6798 |
| Back of pooled robe inside the nominal end bead | 0.0500 | 0.0500 |
| Lowest robe to actual plate, absolute gap | <0.00001 | <0.00001 |
| Wing apex above plate | 0.8406 | 0.8397 |
| Opposed wing-tip gap | 0.0300 | 0.0300 |
| Area between figures covered by wings, 125 × 75 plan scan | 62.56% | 61.69% |

The cover origins remain at ±1.04 cubits. The mesh shifts forward within each origin to accommodate its longer robe and leave the specified end clearance. The gold fillet follows the actual low cross-section at 128 angles and rolls onto the plate over 0.01 cubit. At five angles the cut hem has a gap at that sample height. The inner lip reaches the next section at 0.02 cubit there. The imported body and the fillet meet the same lid surface.

**Reader-camera regression.** Each range below is the horizontal envelope in normalized device coordinates from the existing bounds scan at the settled tour stop. The frame edges are −1 and +1. The Node scan includes body vertices and the original central-wing selection. It measures projection only. No renderer, HUD, locale screenshot or visibility judgment was involved.

| Reader size | Temple 10, B3 → B4a | Tabernacle 11, B3 → B4a |
|---|---|---|
| 375 × 812 | [−.9395, .7051] → [−.8997, .6745] | [−.5585, .4438] → [−.5670, .4481] |
| 768 × 1024 | [−.5785, .4342] → [−.5540, .4153] | [−.3922, .3116] → [−.3982, .3146] |
| 1440 × 900 | [−.5149, .5112] → [−.4863, .4871] | [−.2560, .2034] → [−.2599, .2054] |

**Open robe-area row.** The supplied standing body contains a single primitive without garment labels. A repeatable trunk sample takes body triangles with first vertex at 0.55–8.15 cubits and |lateral offset| ≤ 1.07 cubits. The same spatial sample on B3 and B4a at phone temple 10 gives down-facing area **0.072% → 10.56%** for each figure. This exceeds the §5.8 target of 8% in the sampled region. Upper-trunk area reflecting above +20° changed from 5.82% and 2.60% to 31.92% and 22.83%. The old whole-coded-robe sample gives 0.53% down-facing. The supplied clothing was preserved. Only the capture can establish the resulting gold brightness and appearance.

## 3. Node tests — done; gallery suite still fails

**Files** are `tests/gallery/cherub-mesh.test.ts`, `tests/gallery/cherubim.test.ts` and `tests/gallery/fixtures/cherub-glbs.ts`.

`node --test tests/gallery/cherub-mesh.test.ts tests/gallery/cherubim.test.ts` passed **16/16**. The tests decode both shipped GLBs, track nose, cheek and knee vertices through the actual placements, measure shoulder attachment, check the two triangle budgets, and measure the robe and fillet against the lid geometry. Both the modelled cover and the coded fallback still exceed the existing 60% wing-coverage regression threshold. Blocking the modelled files loads both B3 bodies. Blocking all figure files leaves the original standing ghosts and cover figures visible.

| Temporary source mutation | Exact test selection | Observed result |
|---|---|---|
| Reverse the GLB-to-sanctuary yaw | `node --test '--test-name-pattern=the real oracle' tests/gallery/cherub-mesh.test.ts` | 1 failed, nose faces along the long axis |
| Reverse both cover group yaws | `node --test '--test-name-pattern=both cover noses' tests/gallery/cherub-mesh.test.ts` | 1 failed, nose faces along the long axis |
| Move both cover origins inward 0.08 cubit | Same cover command | 1 failed, end bead clearance |
| Lift both cover origins 0.02 cubit | Same cover command | 1 failed, robe touches actual lid |

Each mutation was restored before the next run. The 16-test command passed again afterward. The shoulder check also passed in isolation with `node --test '--test-name-pattern=each actual wing' tests/gallery/cherub-mesh.test.ts`.

## 4. Asset manifest — done

`handoff/MANIFEST-assets.md` has five rows covering the two raw rebuild inputs, the two packed runtime files and the supplied look sheet. The entries identify the local TRELLIS.2 run, the MIT tool licence, the free-credit Tripo Studio preview jobs and zero spend. All five carry pending design lead and church look status.

## Verification commands and outcomes

The three required commands ran after each numbered item and once more on the final code. The final rerun matched item 4. Each Node count below is passed / failed / skipped. The Python column is the scan suite invoked by `npm run test:gallery`.

| After item | `npx tsc --noEmit` | `npm run test:gallery` · Python | `npm run test:gallery` · Node | `node scripts/walk-glsl-check.mjs` |
|---|---|---:|---:|---:|
| 1. Pack | Exit 0 | 11/11 | 318 / 2 / 1, exit 1 | 112/112 |
| 2. Integrate | Exit 0 | 11/11 | 318 / 2 / 1, exit 1 | 112/112 |
| 3. Tests | Exit 0 | 11/11 | 323 / 2 / 1, exit 1 | 112/112 |
| 4. Manifest | Exit 0 | 11/11 | 323 / 2 / 1, exit 1 | 112/112 |

All four gallery runs hit the same two existing failures as `ROUND6-PHASEB3-RUN-REPORT.md`. The church-wording test finds unused allow-list entries. The walker-lines test cannot open `public/data/reader/catalogue.json`. There were no edits to wording or reader data.

The geometry-only comparisons used these commands. For the before run, the mask script from `df7571c` was read with `git show HEAD:scripts/walk-figure-mask.mjs` and run as a temporary sibling script. Its original transport loads the B3 bodies. The directly comparable trunk run applied the same spatial box to both versions.

```sh
for walk in temple tabernacle; do
  node scripts/walk-figure-mask.mjs "$walk" 375 812 --bounds
  node scripts/walk-figure-mask.mjs "$walk" 768 1024 --bounds
  node scripts/walk-figure-mask.mjs "$walk" 1440 900 --bounds
done
node scripts/walk-figure-mask.mjs temple 375 812 --robe-stats
git diff --check
```

The shader helper's first run used its default OS temporary directory. Later runs used a worktree-local `TMPDIR`. Work remains uncommitted.

## For the capture

- Capture temple 10 and tabernacle 11 at 375 × 812, 768 × 1024 and 1440 × 900 in both locales. Include the temple cover pair. Use the settled reader camera and check the phone HUD, both heads, hands and knee profiles.
- Compare B3 and B4a front, side and top views. Inspect both shoulder joins, the feather tracts and tips, and the pooled robe around each plate end. Inspect the cut-hem transitions and the 0.03-cubit tip gap.
- Re-run the B3 brightness, evenness and feather rows, particularly standing trunk and lower-robe brightness, phone dark-area and feather recesses. Check phone frame time with the additional triangles.
- Submit the face, hair rows, bow, clothing and exposed hands and feet for design-lead and church review.
