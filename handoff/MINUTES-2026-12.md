# World 1.0.0: minutes and lessons, December 2026

## 2026-12-06 15:00, resume

- Paul: 「Yahweh's World，我觉得这一个你就可以继续做了」. World lead resumed from `RESUME-world.md` (12-02) and `WORLD-1.0-PLAN.md`.
- State and plan: `handoff/STATE-2026-12-06.md`.
- Machine idle at start (load 1.8, swap 1.0 GB free, no flutter/xcodebuild/Blender running).
- Started: games B4R3 verification run (Sonnet, heavy, holds the GPU lock); Codex red-team pass 1 (read-only code review plus failing tests, no browser) with a Sonnet follow-up.
- Lesson carried over: the 12-02 work was written under a hold, so 26 commits (games B4R3 + walks A2c/phase B) are unseen. Nothing from them counts as done until its shots are read.

## 2026-12-06 ~17:00

- Games B4R3 verification (Sonnet, af599a2 on games/b4): tsc 0, games 243/246 (2 known), collection/metal/prompt/home OK, build OK, 0 console errors, 830 shots in `shots/games-b4r3/`. Layout check: 28 FAIL (15 at 768x1024 card off the right edge, 13 at 360x740 finish card 48 % vs 46 %).
- Fable REVIEW-B4R3 (3ed3cd8): not accepted, 6 P1 / 9 P2 / 8 P3 (cherubim spec withdrawn and redrawn, oxen still a cog, 768 card, temple stone camouflage, stage-6 lampstand thicket, bow hidden).
  - **Lead ruling:** Fable proposed dropping the ten tables of 2 Chr 4:8 for the one table of 1 Kgs 7:48. Overruled: the ten tables are in the text (2 Chr 4:8, 4:19), and this app builds what the text counts. Keep ten; fix the clutter by placement, spacing and tone.
- Walks phase B1 run (Sonnet, f915e0c tabernacle bake, 1fde55e report): 100 captures, 0 mismatch, 0 page errors; lamp-off church check passes; brightness gate passes; evenness gate fails (temple 10 cherubim +64-73 over wall max; tabernacle 11 block 14.9). Many A2c rows not met; sockets read blue-grey; cherubim too bright. Layer strips made (`shots/walks-r6/phaseB1/layers/`); haze is 0 in the rooms.
- Codex red-team pass 1 (gpt-6.2-sol, 130 s review + fix run): 3 P2 / 2 P3, no P1; fixes written in `offload-work/world-redteam1`, uncommitted, awaiting the Sonnet follow-up (diff check, tests on base vs change, cargo check, CSP check under the app's policy).
- **Owner realism reference (12-06, via coordinator):** obsidiandiffusion's rainy-alley reel, built in Blender from code as 8 layers (model+clutter, base colour, wear/grime, roughness variation, one motivated key light, haze, rain, wet-ground reflections + grade). Folded into the plan: every walk scene is judged as this layer stack; layer strips go into every walk review; wear and grime on every surface, roughness variation, one motivated key per scene, haze or shafts where the source allows, clutter and contact shadows, wet/dusty ground where it fits (basin, ark storm). Aim higher than the reel: it is one static frame; ours must hold while walking, on phones.
- Lesson: a 130-second Codex review is thin by construction; its "checked and clean" list is a map for the Opus gate, not a substitute.
