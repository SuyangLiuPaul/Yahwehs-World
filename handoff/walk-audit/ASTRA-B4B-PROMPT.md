# Walks r6 B4b: re-fit the cherub code to the cleaned meshes, for Codex gpt-6.2-astra

Repo: this worktree, branch `walks/r6-astra`, tip ef0b787 plus uncommitted supervisor changes. Read them with `git diff` and `git status`.

## What happened
- **The problem.** The B4a capture (`handoff/walk-audit/ROUND6-PHASEB4A-RUN-REPORT.md`, and `~/offload-internal/world/shots/walks-r6/phaseB4a/look/b3-vs-b4a-oracle-front-wk.png`) showed the robe as crumpled foil.
- **The cause** was a two-step chain:
  1. the earlier Blender decimation of the raw TRELLIS mesh (63k non-manifold edges) already folded the surface;
  2. `simplifySloppy` and the old normals in `scripts/cherub-mesh-pack.mjs` made it worse.
- **What the supervisor did:**
  - Re-made both sources from the raw TRELLIS output with quadric simplification, `scripts/cherub-mesh-sources/simplify-trellis.py` (fast_simplification, agg 9; 55k triangles each; trimesh vertex normals). Renders are clean.
  - Changed `scripts/cherub-mesh-pack.mjs` to quantise and compress only.
  - Re-packed `public/models/cherubim/*.glb`.
  - Widened the window in `shoulderRoot` (`src/walk/cherub-mesh.ts`), because the even-density mesh has no vertex in the old window.
  - Updated the extents in `tests/gallery/cherub-mesh.test.ts`: standing x .333, z .237; kneeling x .529, z .668.

## Do
1. Make `node --test tests/gallery/cherub-mesh.test.ts tests/gallery/cherubim.test.ts` pass honestly. The test "behind the shoulder midline" fails now.
   - Find out why from the vertex data and fix the measurement, not the threshold. Section sampling over triangles (edge-plane intersections) is probably more robust than a vertex window; replace the window if so.
   - Re-check the head-bow pivot and band (0.815–0.848 H) and the plate fillet against the new mesh.
2. Re-run the B4a numbers on the new meshes: placement, wing roots, robe and plate contact, coverage, NDC envelopes, and the trunk down-facing area. Write them into `handoff/walk-audit/ROUND6-B4B-CODE-REPORT.md` with B4a → B4b columns.
3. `npm run test:gallery` must show no failure beyond the two pre-existing ones (the allow-entry test and the walker-lines test). One more test fails now; find it and fix it.

## Rules
- Run `npx tsc --noEmit`, `npm run test:gallery` and `node scripts/walk-glsl-check.mjs`.
- Do not commit; the supervisor commits. List your files in the report.
- No browser, vite or capture. No network. Do not change the meshes or the pack script's no-simplify rule. Do not push.
- Church rules as before: fully robed; no halo, crown-disc, hood or nimbus; not a modern man; no Trinity imagery.
