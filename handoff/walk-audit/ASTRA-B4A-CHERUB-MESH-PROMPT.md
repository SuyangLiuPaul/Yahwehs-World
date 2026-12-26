# World walks round 6, pass B4a: cherubim bodies from modelled meshes (code only), for Codex gpt-6.2-astra

Repo: this worktree (Yahweh's World), branch `walks/r6-astra`, tip df7571c.

## Why
Three rounds of a coded body (B1–B3) failed the look. The owner approved modelled bodies.
- Two meshes were generated locally and free with TRELLIS.2 (Microsoft, MIT licence) from reference images made in Tripo Studio with free credits.
- They are already in the tree:
  - `public/models/cherubim/cherub-standing.glb`: 122k triangles, uncompressed, no material.
  - `public/models/cherubim/cherub-kneeling.glb`: 176k triangles; its base slab has been cut away.
- A look sheet is in `handoff/walk-audit/trellis-cherubim-sheet.png`.
- Both meshes are normalised: height 1.0 (crown top), lowest point at y = 0 (soles; knees and robe for the kneeling one), centred in x and z, glTF Y-up.
- Measured extents divided by height:
  - standing: x 0.334, z 0.235;
  - kneeling: x 0.529, z 0.666. The kneeling side extent is 0.666 of height; the spec in ROUND6-PHASEB2-REVIEW §5.7 wants 0.60–0.70.
- **Verify which way each one faces from the vertex data** (the nose, the knees) before placing it. Do not assume.

## Read first
- `src/walk/cherubim.ts` in full.
- `handoff/walk-audit/ROUND6-PHASEB2-REVIEW.md` §5: placement, wing spec, the plate join (§5.7) and the gate rows (§5.8).
- `scripts/ark-animals-pack.mjs` and `src/walk/ark-animals.ts`: how this repo compresses with gltf-transform/meshoptimizer and loads with MeshoptDecoder.

## Do, in order
1. **Compress the two GLBs.**
   - Use meshopt (quantise + meshopt compression, the same tool setup as ark-animals-pack). If those tools are not reachable from this worktree, say so and keep the uncompressed files.
   - Target about 40–60k triangles each, with the simplify step if needed. Keep the face, hands, robe folds and hair rows readable; check that by numbers (vertex density in the head box).
   - Write a script, `scripts/cherub-mesh-pack.mjs`, that rebuilds them from the raw files, so the step can be repeated.
2. **Replace the coded bodies.** In `standingCherubGeometry` and `kneelingCherubGeometry`, build from the new meshes instead of `man.glb` plus the coded robe, head and hair.
   - Keep the code wings, the gold material, the placement and the phone framing. Keep `KNEELING_HEIGHT` 0.60 cubit; standing height as the code has it now.
   - Keep the Ex 25:19 rules: the cover pair at the two ends, facing each other along the long axis, with the robe joined to the plate (fillet, one piece). Re-derive the wing roots (shoulder blades, behind the shoulders) from the new mesh. Measure the shoulder line from vertex data.
   - Standing head bow: the mesh looks level, and the spec is 12 degrees at the neck pivot. Bend the vertices above the neck about a neck pivot, with a smooth falloff over the collar so the robe does not tear. The kneeling mesh is already bowed: measure it and leave it if it is within spec.
   - If loading fails, keep the previous coded figure as the fallback. Never show nothing.
3. **Tests (node, no browser).**
   - Load each GLB and check extents.
   - Kneeling side ratio 0.60–0.70.
   - Each figure faces the right way (the pair facing each other; the standing pair facing the doorway as the code specifies).
   - Wing roots behind the shoulder line.
   - Robe-to-plate contact within 0.01 cubit.
   - Triangle budget.
   - The fallback path.
   - Mutation-check the facing and placement tests.
4. **`handoff/MANIFEST-assets.md`:** add a row for each file. Source: TRELLIS.2 run locally (MIT), from reference images generated in Tripo Studio (free credits; Tripo job ids 01adeea1 standing, 83cd673d kneeling for the Tripo previews). Nothing spent. Status: pending design lead and church look.

## Rules
- After each item run all three:
  - `npx tsc --noEmit`
  - `npm run test:gallery`
  - `node scripts/walk-glsl-check.mjs`
- Do not commit; the supervisor commits. In the report, list the files for each item.
- Do not bake, capture, start vite or open a browser. No new runtime dependencies, no network.
- **Church rules:** fully robed, with only the hands and the front of the feet bare; no halo, crown-disc, hood or nimbus; not a modern man; dignified; no Trinity imagery; God's name is Yahweh. Change nothing in the meshes' clothing or face.
- Do not touch other walks except to prove they are unchanged. Do not push.

## Report
Write `handoff/walk-audit/ROUND6-B4A-CODE-REPORT.md`. For each item give: done / partly / not done, files, tests and numbers. End with a "for the capture" list.
