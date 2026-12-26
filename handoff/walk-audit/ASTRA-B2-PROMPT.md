# World walks round 6, fix pass B2 (code only), for Codex gpt-6.2-astra

Repo: this worktree (Yahweh's World, TypeScript + three.js). Branch `walks/r6-astra`, from e4c0c67.

## Read first
1. `handoff/walk-audit/ROUND6-PHASEB1-REVIEW.md`. It is the design lead's review and the spec for this pass.
   - Section 8, items 1 to 12, is your work list, in order.
   - Sections 3, 4 and 5 give the targets, the code locations and the checks for each finding (G1 to G9, H1 to H9, Q1 to Q5, LS-1 to LS-9).
2. `handoff/walk-audit/ROUND6-SPEC.md`, for the vocabulary.
3. `handoff/scene-build-reference-2026-12-07.md`. This is the owner's reference: a scene built entirely from code in passes (model, colour, materials, light, atmosphere, camera). Apply that discipline. Every look item is code: procedural materials and coded geometry. No downloaded or generated textures, and no new model files.

## Do
- Section 8 items 1 to 12, **one commit per item**. A commit message states what changed, and the before/after for any number you can compute without a browser. Commit with:
  `git -c user.name="Paul Liu" -c user.email=81271326+SuyangLiuPaul@users.noreply.github.com commit`
  Add no trailers, and stage explicit paths only.
- Before each commit, run all three:
  - `npx tsc --noEmit`
  - `npm run test:gallery`
  - `node scripts/walk-glsl-check.mjs`
- Every new rule gets the unit test the review names, beside the existing ones. Mutation-check the important ones: break the code, see the test fail, restore it.
- **Do not bake, capture, start vite, or open a browser.** Item 13, the capture, is done afterwards by another agent on this machine under the GPU lock. Where an item can only be confirmed by a capture, write what to look at into `handoff/walk-audit/ROUND6-B2-CODE-REPORT.md` under "for the capture".
- Where the review gives a choice, take the review's order: item 1 before 2, and so on. If an item cannot be done as written, say so in the report and go on to the next one. Do not invent a different target.

## Rules
- **Scripture:**
  - Forms and measurements follow the text the review cites. For example, 2 Chr 4:8 has ten tables, the cherubim's soles stand on the floor (2 Chr 3:13), and the plate and cover are one piece (Ex 25:17-19).
  - God's name is Yahweh.
  - No Trinity imagery or vocabulary.
- **Cherubim:** fully robed, sleeves to the wrist, heads bowed. Not a modern man, and no bare limbs except the hands and the front of the feet. The church looks at these before merge, so be careful.
- **No new dependencies.** No network fetches at runtime. Nothing paid.
- **Do not push.** Do not touch `games/`, other branches or other repos.

## Report
Write `handoff/walk-audit/ROUND6-B2-CODE-REPORT.md` and commit it last. It must have:
- per item: done, partly done or not done; commit hash; files; tests added; numbers before and after;
- the "for the capture" list;
- anything you could not do, and why.
