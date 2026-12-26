# P2D implementation report — 2026-11-25

Both findings and the three owner-reference features have code implementations. **Browser and screenshot acceptance are pending.** No browser was launched in this sandbox, so the verse fix has no claimed browser before/after measurement. Changes are uncommitted; no git write, release, version bump, external publication, dependency, new art asset, Bible/teaching wording or licence wording was introduced.

## Files and behavior

- `src/games/main.ts`: marks verse-tap cards; on portrait phones, displays the full active verse at the existing reader type size. Prior/additional quest verses remain available through the existing Reading sheet. Multi-card tasks advance through their verse cards as their takes are completed. Adds a stage-end diorama card and the finish collection; disposes their preview registrations when repainting.
- `src/games/game.css`: trims portrait tap-card padding, hides its stage/title/prompt/notes while open, removes inner scrolling and allows the card the height the active verse needs. The measured card continues to set the camera safe area. Non-tap and rolled cards retain the earlier cap.
- `src/games/games/tabernacle/world.ts`: replaces the worker and giver grids with seeded small groups, varied spacing/facing/held poses, and a mix of carrying and working. Human size and existing cast counts are retained.
- `src/games/engine/dissolve.ts`: original, pixel-grid checkerboard sweep, 480 ms total. Reduced motion uses an ordinary 120 ms cross-fade. The overlay always has `pointer-events:none`; cancellation, RAF completion and a timeout all remove it.
- `src/games/scene.ts`: triggers the dissolve at stage changes, time-lapse chapter cuts and reduced-motion chapter still changes. Captures the previous rendered frame synchronously; disposes transition state with the scene.
- `src/games/core/collection.ts`: derives built entries from the existing validated replay. Existing saves need no schema migration or second storage blob. Invalid/non-prefix replay entries cannot unlock cards.
- `src/games/engine/diorama-model.ts`: builds the 52 milestone previews from existing game box lists and unchanged furnishing/bronze builders. Each is normalized proportionally onto its own display tile. Includes altar smoke, lamp flames, basin/Sea water shimmer and Noah's hull bob. Covenant ark previews have no animation/effect geometry. No light/pool source is added to a diorama.
- `src/games/engine/diorama.ts`: uses the existing `PixelPipeline`, palette, box renderer and camera. One retained WebGL context paints 64×48 visible texels into 128×96 cards (integer scale 2); enlarged cards display those texels at scale 4. Updates at 8 Hz only for visible built cards with a loop. Hidden pages and reduced motion stop the interval; offscreen/locked cards do not animate. Model/renderer code loads only when a preview enters the viewport.
- `src/games/ui/collection.ts`: shared shelf, count, authored quest names/references, dim silhouettes and per-card verse dialog. Real buttons provide reading-order focus, names and status. Native modal dialogs contain focus, close with Escape and restore opener focus. Authored verse order and interpretation notes are preserved.
- `src/games/ui/collection.css`: responsive grid, integer canvas dimensions, counter/name underline styling, 44 px minimum controls, focus outlines, bounded finish/stage panels and reading dialog.
- `src/gallery/home.ts`: mounts one collection per game beside the games navigation, using the same storage loader; refreshes after bfcache return or a cross-tab save change.
- `scripts/lib/hitcheck.mjs`: includes collection buttons/dialogs, checks their 44 px dimensions, and adds `verseTapReport`. The latter checks **every** tap fragment against the card, viewport and clipping ancestors; unlike ordinary hit-testing, it never excuses an offscreen take because its centre is clipped.
- `scripts/check-game-layout.mjs`: incorporates the new containment check. The old 40% scroll-footprint assertion remains for non-tap/rolled cards; active tap verses now take priority over that cap, per this task.
- `scripts/check-game-verse-taps.mjs`: WebKit scan of every verse-tap quest in all three games and four locales at 390×844 and 375×667, including every successive take state. Uses DOM activation after checking layout so Playwright cannot conceal clipping by scrolling a take into view.
- `scripts/check-game-collection.mjs`: browser checks of all finish/home shelf cards, hit targets, overlaps, dialog Tab/Escape/focus return and a saved six-item collection in every game after reload. Covers all four locales, both finding phone sizes and the standard three viewports.
- `scripts/scan-game-people.mjs`: identical 51-scene geometry scan for current code and a read-only git baseline. Baseline mode creates and removes one exclusive temporary TS module inside this clone; it does not modify the tracked source or git state.
- `tests/games/collection.test.ts`: two tests for every save boundary in all games, invalid replay rejection, authored names/references, all 52 models, positive/finite palette geometry, tile containment, local loop geometry and static covenant ark previews. The unchanged builders' discarded texture drawing calls use a canvas stub; this is a geometry test, not rendered evidence.
- `tests/games/dissolve.test.ts`: two tests for sweep/fade timing, grid coverage, interruption, pointer transparency and timeout cleanup with RAF suspended.
- `tests/games/people.test.ts`: one test scanning all quests and held covering/overflow moments for spacing, row alignment, any-line collinearity, facing, poses and carrying/working variation.
- `tests/games/layout-hitcheck.test.ts`: retains the three earlier detector regressions and adds one containment test that rejects entirely clipped takes and a clipped second fragment at both finding phone sizes.
- `handoff/games/P2D-REPORT.md`: this report.
- `handoff/games/p2d-games-tests.log`, `handoff/games/p2d-gallery-tests.log`: generated test output.

No non-generated asset was added. All previews are rendered from code already in the repository; no new asset-manifest row or third-party licence notice is required. Protected structure, walk and bake sources remain unchanged.

## Measurements and regression checks

Identical people scan:

```sh
node scripts/scan-game-people.mjs --baseline=55f99e3
node scripts/scan-game-people.mjs
```

Across **51 scenes**, scenes with repeated rows: **51 before → 0 after**; scenes with a single facing (casts of at least three): **49 → 0**; pairs closer than 2.2 cubits: **0 → 0**. In the reported t3.3 scene, eight people occupied **2 rows / 1 facing before → 8 rows / 2 facings after**. The new test checks 123 small groups; their minimum containing-strip width is **2.288 cubits**, above the one-cubit collinearity threshold.

Verse clipping: the supplied supervisor screenshot is the before evidence. Actual browser fragment/clip counts **before and after are unmeasured here**. Run the same `check-game-verse-taps.mjs` scan against baseline and candidate servers; compare the failure arrays, including t4.3 after each take. The code-only detector fixtures pass but do not prove the real CSS fits. No screenshot acceptance is claimed.

Previous-fix regression command:

```sh
node --test tests/games/framing.test.ts tests/games/herds.test.ts tests/games/p2b-scene.test.ts tests/games/layout-hitcheck.test.ts
```

**16 pass, 0 fail.** The unchanged safe-area camera fixtures still report **4,304 projections, 0 failures, minimum occupancy 36.30%**. Herd checks retain **15 herds / 11 clusters / minimum strip 4.088 tiles**. Pitch endpoints, outside-figure removal during flood, household entry and time-lapse Skip still pass. Actual camera space after the new DOM card heights remains a browser check.

## Commands and results

- `npx tsc --noEmit -p .` — PASS, exit 0.
- `npm run test:games` — **101 pass, 0 fail**. Six tests added to the previous 95. Final output is in `p2d-games-tests.log`.
- `npm run test:gallery` — **174 pass, 0 fail**. Output is in `p2d-gallery-tests.log`.
- `node scripts/check-shell-csp.mjs --static` — **13 pages, 0 failures**; no browser portion run.
- `node --test tests/games/framing.test.ts tests/games/herds.test.ts tests/games/p2b-scene.test.ts tests/games/layout-hitcheck.test.ts` — **16 pass, 0 fail**, as above.
- `node scripts/scan-game-people.mjs --baseline=55f99e3` and `node scripts/scan-game-people.mjs` — both exit 0; measurements above.
- `node --check scripts/check-game-verse-taps.mjs`, `node --check scripts/check-game-collection.mjs`, `node --check scripts/scan-game-people.mjs`, `node --check scripts/check-game-layout.mjs`, `node --check scripts/lib/hitcheck.mjs` — PASS, exit 0 each.
- `git diff --check` — PASS, exit 0.

During development, the first narrow run of `npx tsc --noEmit -p . && node --test tests/games/people.test.ts tests/games/dissolve.test.ts tests/games/layout-hitcheck.test.ts` was **6 pass, 1 fail**: departing givers shared a facing. Their exit poses/facing were varied and the people test then passed. The first `node --test tests/games/collection.test.ts` run was **1 pass, 1 fail** because the unchanged furnishing builder requires a canvas while constructing textures; the geometry-only stub fixed the test environment, after which it was **2 pass, 0 fail**. The initial TypeScript run also caught a JSON tuple cast at the home import boundary; the cast was corrected. Final required checks pass.

No full build was run and no commit was made. This task's required checks do not include a full build; the offload rules prohibit commits and version changes.

## TODO_CONTENT and assumptions

**TODO_CONTENT list: none.** All Bible/teaching names, references, verse bytes and notes reuse the authored game data/card payloads checked against CONTENT.md. New wording is limited to ordinary UI: Collection and Not built yet (en/zh/ru; existing locale conversion supplies Traditional Chinese).

Honest defaults for supervisor review:

- One slot per authored quest milestone: **17 ark, 17 tabernacle, 18 temple**. Stage-end milestones also appear on their stage-end cards. The table and lampstand share t4.3's authored combined name and tile, rather than inventing separate content labels.
- Collection reflects the current validated build replay, including its saved choices. Reloads and existing saves retain it; Start again follows the existing progress reset behavior. No independent lifetime-collection ledger was invented.
- Only physically motivated requested loops are enabled: altar smoke, lamp flames, water shimmer and Noah's hull bob. Other architectural snapshots and covenant ark previews stay still. No presence effect or final-card cloud is drawn.
- Temple's general stage snapshots retain its existing game geometry. The standalone pillars and Sea call the unchanged walk builders; this task does not replace temple gameplay's inherited placeholder architecture.
- The active portrait tap verse has priority over the previous 40% card cap. Full authored quest readings remain accessible via Reading; the scene refits to the resulting measured safe rectangle.

## Supervisor browser acceptance

Start the existing dev server at the usual URL, respect the existing browser load gate, then run:

```sh
GAMES_URL=http://localhost:5190 node scripts/check-game-verse-taps.mjs
GAMES_URL=http://localhost:5190 node scripts/check-game-layout.mjs --shots=handoff/games/shots-p2d/layout
GAMES_URL=http://localhost:5190 node scripts/check-game-collection.mjs
GAMES_URL=http://localhost:5190 node scripts/shots-p2b.mjs
```

These browser commands were **not run here**. The new capture-mode scans require the dev server, because capture/seed imports are intentionally unavailable in production.

Review en/zh-Hans at 375×812, 768×1024 and 1440×900, plus 390×844 and 375×667; the new scans additionally cover zh-Hant/ru. Specifically verify:

1. t4.3's north-side phrase and every other required tap fragment remain fully inside the open scroll after each selection, with **no inner scroll**. Read/Reading, movement controls, roll control, action bar and scene handles must not overlap. Check Undo after advancing to another verse, and 130% text size.
2. t3.3/Colour workers read as loose working groups from the actual reader camera. Inspect t1 giver/Overflow and t5 camp casts; compare the same screenshots and row scan against the baseline.
3. Stage changes, unattended Watch and time-lapse chapter cuts show a crisp checkerboard sweep, lasting at most 600 ms. Reduced motion is only a short cross-fade. Immediately tap/keyboard-activate controls after every transition, interruption, Skip and visibility change; `.g-dissolve` must be absent after its deadline.
4. Stage cards, every game's finish and Home show readable, integer-scaled tiles, an accurate count, silhouettes and local loops. Compare exact pixel edges at DPR 1/2/3; look for black frames, first-use stalls or context loss. Verify no glow/pool/smoke/flame occurs over the covenant ark/mercy seat/Most Holy Place.
5. Touch and keyboard through the collection, including scrolled rows. Targets must be at least 44 px with no overlap. Opening a card must show its authored verses in source order; Tab stays inside the dialog and Escape/Close returns focus to the opener.
6. Reload during partial progress, finish/reopen, return Home via navigation/bfcache and update a second tab. Check count, silhouettes, saved chosen dimensions and reduced-motion settings. Also review dark/paper themes and natural loop quality/frame time.

Fresh proof screenshots produced by this worker: **none**. The inherited untracked `shots-p2a/scene/`, `shots-p2b-fix/` and `shots-p2b/` directories were preserved and are not this change.
