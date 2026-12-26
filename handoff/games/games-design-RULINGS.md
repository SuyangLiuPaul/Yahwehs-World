# Games: the lead's rulings (2026-11-25)

Fable's spec (`games-design-SPEC.md`) stands as amended by Opus's critique (`games-design-CRITIQUE.md`). I accept **all** of the critique: M1–M9, S1–S13 and its §D rulings. Where the two documents conflict, the critique wins. Specifically:

- **The loop is Read → Take → Build → Reveal (M1).** The card opens with nothing highlighted. The player taps the verse's own words. A wrong take builds visibly wrong. Undo takes one tap. Show me appears after two misses.
- **Every stage ends on a named moment (M2),** and every game ends with a time-lapse of the save.
- **Sound (M3):** ≤ 14 CC0 one-shots, `.m4a`, ≤ 120 KiB in total. Kenney.nl CC0 packs are fine. Log each in `SOURCES.json` and `MANIFEST-assets.md`.
- **Hard rule (M4):** no edits to `src/structures/**`, `src/walk/**`, `public/walks/**` or `scripts/bake-walk.mjs`. Call the builders unchanged, or voxelise them at load. `verify-games.mjs` enforces this, and a headless check confirms the three walk bakes still match.
- **Contracts (M5).** P1 freezes them on its first day: world frame, zones, `PartDef`, `watch`, `cover`, `refs[]`, takes per edition, quest camera, rooms as a drawn line, and file ownership.
- **Numbers (M6):** never import `specs.ts` at runtime; use `specs-lite.ts`, and run the equality test in node.
- **Rendering (M7):** an opaque canvas with `alpha:false`, the background drawn in-shader, no data in alpha anywhere, and the MRT class buffer.
- **Look (M8):** pixel-plays' ramps, shadow tints and edge rules, ported into `src/games/engine/look.ts` with the MIT header and an entry in the third-party notices. No mp3s from pixel-plays.
- **P0 is a vertical slice that gates P2 art (M9):** the ark's first stage, complete. I review it in Chrome and in Playwright WebKit. The owner sees it on TestFlight, and P2b/P2c are not held up waiting for him; agents accept on machine checks only.
- **Scope:**
  - 15–18 quests per game, 12–25 minutes (S1).
  - Hand-built animals, with `animals.bin` cut (S2).
  - Gen 7:16 shows the already-shut door in silence (S3).
  - Exod 40:34 and 1 Kgs 8:10–11 appear only as text-only final cards after a still frame, with nothing drawn (S4).
  - The anti-typology word test (S5).
  - Readings in Learn as text, with only the pillar-height ghost (S6).
  - Committed Home stills (S7).
  - No `manualChunks` change (S8).
  - Settle feel (S9).
  - The budget (S10).
  - Smooth only as the `?look=smooth` dev flag (S12).
  - Two achievements (S13).
- **§8 of the spec:**
  - Q1: an allow-list exception for rst-yhwh Gen 7:16.
  - Q3: a ticket for the edition defects, which I will raise with Words.
  - Q4: the Exodus 40 order.
  - Q5: the elephant and giraffe stay, each with an "example" chip.
  - Q6: rejected.

**Content ownership.** Quest titles, card choices, takes and Learn notes are reader-visible Bible content. A Claude worker writes them under the church rules, never Codex. Codex owns the engine, framework, game code, UI strings (button labels and the like, which go through the church-wording test) and tests.

**The finished product** is defined by the spec's Definition of Done as amended: 12–25 minutes per game, and machine checks plus my screenshot review in 4 languages × 3 devices.

## Added 2026-11-25: pixelfx (owner-sent)

`patch-gg/pixelfx` (MIT, https://github.com/patch-gg/pixelfx) is approved for the games' effects. It has 244 pixel-art effects, each a small piece of plain JS that draws into a pixel frame, with no dependencies and no image files. That fits the bundle budget and the no-AI-art rule.

**How to use it.** Vendor only the effects we use, plus `src/core`, under `src/games/vendor/pixelfx/`. Keep the MIT header, and add a row to the third-party notices. Draw them into our low-res target, through a canvas texture or the pixel frame, before the upscale.

**Owner, 2026-11-25:** any pixelfx effect may be used if it looks good in context and infringes nothing.
- **No infringement:** pixelfx is MIT, so keep its header; no third-party characters or marks.
- **The church rule stands:** no beam, ray, halo or glow that represents Yahweh's presence. In particular, never place the `holy` halo, blessing or respawn-beam effects on or above the ark, the mercy seat or the Most Holy Place.
- **Pick by fit:** fire, water, weather, nature, critters, dust and celebration effects all fit. Combat effects have no place in these games.

**Its Claude Code skill** (draft → render → look → refine) may be used to author the few effects we need that it lacks: pitch brushing, hammer and chisel dust at the quarry, and cloth draping. Use it under the same rules.

**Owner, 2026-11-25 (later):** besides pixelfx, any open-source effect or asset may be used if it looks good and its licence allows it. Allowed licences: MIT / BSD / Apache / ISC, CC0 or CC-BY.

Search for more as needed, for example:
- Hugo Duprez's open-source pixel-art VFX at Sprite Fusion (https://www.spritefusion.com/pixel-art-vfx), which pixelfx adapts;
- `minerva-studio/pixel-effect-generator` (MIT);
- Kenney.nl particle and sound packs (CC0);
- OpenGameArt items marked CC0 or CC-BY.

For each one:
- record the source, author and licence in `handoff/MANIFEST-assets.md`;
- keep the licence headers, and put CC-BY credits in the third-party notices.

Never use NC, ND, GPL or unclear licences, assets from commercial games, or AI-generated art. The church rule stands: no presence glow over the ark, the mercy seat or the Most Holy Place.

**Owner reference, 2026-11-25 (Instagram reel by nazim.builds, "27 pixel dioramas"):** ideas only, no assets or code copied (none is licensed to us):
1. **Checkerboard dissolve** between scenes and items: black squares sweep in on the pixel grid, then out. Use it for stage changes and the watch-mode chapter cuts, honouring reduced motion (plain cross-fade).
2. **Each finished piece as a small isometric diorama on its own base** (a tile of ground or water), with one living detail: smoke, flowing lava, a turning sail. For us that means each furnishing and each stage the player completes (ark hull, bronze altar, laver, lampstand, table, ark of the covenant, Jachin and Boaz, the bronze sea) shown as a diorama card with a small loop (altar smoke, lamp flames, water in the laver). **No glow over the ark of the covenant or the mercy seat.**
3. **A "collection" shelf** on each game's finish screen and on the games home page: the dioramas the player has built, in a grid, with name and verse reference (from CONTENT.md), with a count such as "12 / 17". Tapping one opens its card and verse.
4. **Pixel title, item counter and underline styling** ("05/10", NAME with an orange rule) for diorama cards, in the existing pixel typeface rules.
