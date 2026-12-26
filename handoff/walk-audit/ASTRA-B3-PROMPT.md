# World walks round 6, pass B3 (code only), for Codex gpt-6.2-astra

Repo: this worktree (Yahweh's World), branch `walks/r6-astra`, tip f42aa03.

## Read first
1. `handoff/walk-audit/ROUND6-PHASEB2-REVIEW.md`. This is the design lead's review of your B2 pass: verdict, form direction, and §8 work list B3. §5 is the cherubim form spec, with numbers and checks you can run without a browser.
2. `handoff/walk-audit/SOL-B2-CODE-REVIEW.md`. This is a correctness review of your B2 commit: 4 P1, 7 P2, 3 P3.
3. `handoff/scene-build-reference-2026-12-07.md`, the owner's reference. Everything is built in code passes: geometry, colour, materials, light, atmosphere, camera.

## Do, in this order
**A. Correctness fixes from the Sol review, first.**
- **P1.1:** temple haze and dust leak into Nehemiah's `hekhal` zone. Key the rule to the walk, not to the zone name. Add a test proving Nehemiah is unchanged.
- **P1.3:** reduced motion leaves the incense group visible in the inner rooms. Apply the visibility rule outside the animator. Add a test.
- **P2.3:** the sole contact ring misses the footprint.
- **P2.4:** amber environment on the sockets, and tarnish centred on the joints.
- **P2.5:** the floor highlight wick loop cost. Cap it, or drop wicks with zero reach.
- **P2.6:** the flames can never reach the bloom threshold. Fix them, or remove the dead config.
- **P3.1, P3.2, P3.3.**
- **P1.2** (phone framing) and **P2.1 / P2.2** (figure cap, lid) are covered by review items G8, C2 and D1 below. Do them there, and make sure Sol's points are answered.

**B. Then ROUND6-PHASEB2-REVIEW §8, items 1 to 11, in order.** Item 12 (the capture) is done afterwards by another agent.

If the coded head cannot reach §5.4, **stop that item and write why in the report**. Do not use Tripo, Higgsfield or any download.

## Rules
- After each item, run all three:
  - `npx tsc --noEmit`
  - `npm run test:gallery`
  - `node scripts/walk-glsl-check.mjs`
- Do not commit; the supervisor commits. For each item, record its own file list in the report so it can be committed item by item.
- Every new rule gets a test, and the important ones are mutation-checked.
- Do not bake, capture, start vite, or open a browser.
- **Church rules for the cherubim:**
  - fully robed; only the hands and the front of the feet are bare;
  - no halo, crown-disc or nimbus shape;
  - not a modern man;
  - dignified;
  - no Trinity imagery;
  - God's name is Yahweh.
- **Scripture:**
  - forms and measurements as the review cites;
  - the cover pair stands at the two ends of the cover (Ex 25:19), and the plate and figures are one piece.
- No new dependencies and no network. Do not touch other walks except to prove they are unchanged. Do not push.

## Report
Write `handoff/walk-audit/ROUND6-B3-CODE-REPORT.md`. For each item give:
- done / partly done / not done;
- files;
- tests;
- before and after numbers.

Then add a "for the capture" list, and say how each Sol finding was answered.
