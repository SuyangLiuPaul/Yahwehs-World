P2a / P2b implementation report — 2026-11-25

Implementation is uncommitted. Acceptance is **not complete**: this sandbox cannot run the required browser captures, and `npm run app:dist` fails on missing thumbnails after its build succeeds. No push, release, version change or git write was performed. The standard offload rules override the task's request for local commits.

What changed

- `src/games/games/tabernacle/world.ts`: replaces the placeholder scene with the 17 quests in CONTENT.md, using saved choices. Includes gifts and givers, a board preview, 48 boards / 96 sockets / 15 bars, ten linen and eleven goat-hair curtains, fifty clasps, four coverings, furnishings, four veil pillars, five entrance pillars, a basin, and sixty distinct court posts with the east gate. Adds the specified camp dressing and casts. Wrong dimensions/counts remain visible. Camera subjects come from LOOK-SPEC.
- `src/games/games/tabernacle/parts.ts`: calls the existing ark, menorah, table and altar builders unchanged; converts their triangle surfaces to 1/8-cubit voxels and merges runs. Discards source smoke, embers, animation metadata and materials. Keeps the source palette for the table and altars. The illustrative basin follows the tabernacle walk's form, rather than importing the temple's wheeled basin.
- `src/games/scene.ts`: integrates tabernacle geometry, basin water and the Overflow, Bars, Colour, Seven lamps and Court moments. The lamps shot omits the space behind the closed veil. Indoor lamps have voxel flames and cannot create lamp pools. The court moment uses the engine's four snapped exterior yaws and closes cutaway. Reduced motion retains final stills; the finale can freeze ambient movement. Completes and guards the inherited household-entry animation.
- `src/games/main.ts`: adds self-playing Watch using the same takes/reducer as touch play. Its entry label is copied exactly from CONTENT.md a6.1. Touching a take, build control, handle or scene hands control back. Successive tabernacle cards open after preceding takes. Covering labels use content titles or edition takes. Overflow opens the existing Exodus 36:6 card when the givers turn back. Adds the silent three-second held frame, text-only final card with a three-second delay before Next, and four reduced-motion time-lapse stills. Reloading after the last quest still requires the final presentation.
- `src/games/engine/playback.ts`: natural time-lapse completion and Skip restore the full save and finish exactly once. The previous Skip path cancelled the timer without invoking completion.
- `src/games/engine/pixel.ts`: continues close-tone terrain detail, a winding path, pebbles and tuft clusters through the backdrop's entire plain. The previous plain stopped drawing detail below its top portion.
- `src/games/engine/palette.ts`: adds blue, purple and acacia; palette remains at 64 keys.
- `src/games/game.css`: applies reduced-motion settings to start/stage/finish cards and switches as well as the existing controls.
- `src/games/games/ark/world.ts`: preserves the inherited entry animation and fixes the pitch wave's inclusive endpoint.
- `scripts/play-ark.mjs`: extends the existing touch playthrough for tabernacle, locales, 375×812 / 768×1024 / 1440×900, natural watch timing, reduced-motion stills and unattended Watch. Removes swallowed take/build failures. Captures every quest scene and quest end, named moments, stage ends, final card and finish.
- `scripts/shots-p2b.mjs`: runs that playthrough in WebKit phone/tablet and Chromium desktop, English and Simplified Chinese, plus reduced-motion and unattended Watch runs.
- `scripts/scan-game-ground.py`: repeatable pixel scan of the supplied ark scene shots.
- `tests/gallery/tabernacle-game.test.ts`: eight tests covering all four editions, completion by real card takes, storage round-trips at every quest boundary, scene equality after resume, placeholders, actual part counts, distinct court posts, wrong choices, moments and subject fitting at the three required viewports.
- `tests/games/p2b-scene.test.ts`: four tests covering unchanged-builder voxelisation, household entry, the previous pitch/flood fixes and time-lapse completion/Skip.

The inherited RULINGS diff and `shots-p2a/scene/` were present on arrival and preserved. No protected walk/structure/bake files were changed. No new dependency, downloaded art, AI art or non-generated asset was added, so no asset-manifest row was needed. Generated `public/data/zh-hant.json` churn was restored byte-for-byte to HEAD after the final build.

Measurements and regression checks

`python3 scripts/scan-game-ground.py handoff/games/shots-p2a/scene` scans non-overlapping 24×24 tiles in the lower-left quarter, flagging tiles with at least 98% one colour. The same script is ready for the after scan:

- Before, `chrome-desk-a2.2.png`: 153 / 540 flat tiles, **28.33%**.
- Before, `chrome-desk-a4.2.png`: 397 / 540, **73.52%**.
- Before, all 36 standard phone/desktop quest/finish shots: 15,925 / 32,184, **49.48%**. I inspected contact sheets of all 36, plus the full-size reported scenes and supplied mocks. The empty plain is systemic.
- After: **unmeasured**. Fresh browser screenshots could not be produced. The ground fix has therefore not cleared handoff/09's screenshot bar.

The previous pitch/flood check was rerun as a regression: at pitch progress 1, **12 unpitched west-wall panels before → 0 after**, using the same geometry predicate. At flood progress .5, outside figures remain **0**. Entry regression: after Noah has entered, adding the sons shows three walking people and seven people total halfway through, then four outside at completion. All pass.

Final commands and results

- `npx tsc --noEmit -p .` — PASS, exit 0.
- `npm run test:gallery` — **174 pass, 0 fail**, including eight new P2b tests.
- `npm run test:games` — **83 pass, 0 fail**, including four new regression/adapter tests. Protected builders and all three bake manifests match the protected base.
- `node --test tests/gallery/tabernacle-game.test.ts` — **8 pass, 0 fail**.
- `node --test tests/games/p2b-scene.test.ts` — **4 pass, 0 fail** after fixing the pitch endpoint. Its first run exposed the 12 remaining panels; that failure was fixed in production code.
- `node scripts/check-shell-csp.mjs --static` — **13 pages, 0 failures**. Browser CSP checks were not run.
- `set -o pipefail; npm run app:dist` — **FAIL, exit 1**. Its TypeScript/Vite build succeeds; `scripts/shell-dist.mjs` then reports `missing thumbnails: .../dist-shell/pictures/thumb`. The build also reports 0 / 1,443 full pictures. This is the same missing-drive condition recorded in P1-REPORT.md. No placeholder pictures were manufactured.
- `node scripts/verify-games.mjs` — **FAIL** at the CSS budget: 52,765 bytes versus 30 KiB. The protected-path check passes first. A baseline Vite build with the four modified runtime modules overridden in memory by their HEAD contents emits **52,583 CSS bytes**, also over the cap. This change adds 182 bytes for reduced-motion selectors. The existing budget was not weakened and unrelated stylesheet ownership was not changed.
- `node --check scripts/play-ark.mjs` and `node --check scripts/shots-p2b.mjs` — PASS.
- `git diff --check` — PASS.
- `npm run dev -- --port 5190 --strictPort` — FAIL: `listen EPERM ::1:5190`.
- `npm run dev -- --host 127.0.0.1 --port 5190 --strictPort` — FAIL: `listen EPERM 127.0.0.1:5190`.
- `node scripts/shots-p2b.mjs` — FAIL before capture: the existing browser gate cannot read `sysctl -n vm.loadavg` (`Operation not permitted`).
- `node scripts/play-ark.mjs --game=tabernacle --desktop --shots=handoff/games/shots-p2b/en-desk` — same gate failure. A separate direct Chrome launch also exited before a page could open.
- `python3 scripts/scan-game-ground.py handoff/games/shots-p2a/scene > handoff/games/shots-p2b/ark-ground-before.json` — PASS, 36 source shots measured.

The final partial `dist-shell` contains **78,601,070 bytes (74.96 MiB)**. This is not a verified complete native bundle. Games account for **532,021 bytes (519.55 KiB)** by the emitted ownership report and game assets; game JS is **284,030 bytes (277.37 KiB)**, up 16,895 bytes from the HEAD baseline. CSS is **52,765 bytes (51.53 KiB)**. The whole-games and JS caps pass numerically; the CSS cap fails. Exact values and emitted walk entries are in `shots-p2b/sizes.json`.

Shots list

**Fresh P2b PNGs: none.** The directory contains logs and measurements, not rendered acceptance evidence:

- `shots-p2b/app-dist.log`
- `shots-p2b/ark-ground-before.json`
- `shots-p2b/baseline-build.log`
- `shots-p2b/bundle-build.log`
- `shots-p2b/capture.log`
- `shots-p2b/capture-desktop.log`
- `shots-p2b/gallery-tests.log`
- `shots-p2b/games-tests.log`
- `shots-p2b/sizes.json`
- `shots-p2b/verify-games.log`

On the browser-capable host, start the dev server and run `GAMES_URL=http://localhost:5190 node scripts/shots-p2b.mjs`. Expected directories are `{en,zh-Hans}-{phone,tablet,desk}`, `en-{phone,desk}-reduced`, and `en-{phone,desk}-watch`. Expected normal-play files include `scene-<quest>.png`, `play-<quest>-taken.png`, `quest-end-<quest>.png` for all 17 quests (watch quests have `play-<quest>.png`), stage ends `end-{t1.2,t2.2,t3.3,t4.5,t5.5}.png`, moment shots, `final-card.png` and `finish.png`. Reduced runs add the four time-lapse stills; Watch runs capture quest/phase changes and test resume.

TODO_CONTENT list

**None added or left in the tabernacle quest/card data.** All four editions complete without a placeholder in the tests. No Bible/teaching text or licence wording was authored or changed. Watch reuses CONTENT.md's existing prompt; layer names reuse existing content and takes.

Unverified and remaining acceptance work

- Fresh ark before/after screenshots and a matching after scan; tabernacle screenshots and visual refinement against LOOK-SPEC at every scene and stage end. No claim of visual acceptance is made.
- Real WebKit/Chromium touch play, unattended Watch, final-card timing, reduced-motion UI, Skip and browser save/resume. Reducer/storage tests pass, but they do not prove the DOM/renderer workflow.
- GPU draw calls, mobile frame time, heap, first-interactive timing, a11y, native offline operation and a family playtest. Voxel adaptation is cached but synchronous; profile its first-use cost on the browser host.
- The court uses four quarter-turn exterior views at the shared isometric elevation. Bars retains that shared elevation rather than introducing a separate ground-level camera. Assess these against the visual review.
- The complete 125 MiB package check needs the missing thumbnails/pictures. The existing CSS-budget failure also needs separate resolution before acceptance.
- The requested sound set remains the inherited procedural stubs; no new recordings were sourced.

Assumptions: CONTENT.md's amended 17 quests / five stages wins over the older SPEC tables; LOOK-SPEC's shared isometric camera wins where the moment prose asks for another elevation. The existing builder forms and already-labelled illustrative choices are retained. Changes are ready for the supervising session to review and continue, not to release.

## Fix round

2026-11-25, Codex worker, based on `288ea66`. Findings 2–4 are implemented in code. Screenshot acceptance and real DOM layout checks remain with the supervisor, as explicitly directed by this task. Changes are uncommitted: the standard offload rules prohibit git writes and override the brief's commit command. No Bible/teaching strings, licences, protected builders, dependencies, versions or assets were changed.

### Finding 1 / overlap regression

The tablet layout fix in `288ea66` is retained. The inherited, untracked `scripts/check-game-layout.mjs` and `scripts/lib/hitcheck.mjs` have been extended: both games, en and zh-Hans, 390×844, 375×667, 375×812, 768×1024, 1024×768, 844×390 and 1440×900. Every visible client rectangle is checked, including each fragment of wrapped inline takes. Both centre hit-testing and pairwise rectangle intersections are required. The ark stage fixture now points to the real `a1.3`; failed takes/builds/reveal waits no longer silently count as passes. Long scroll quests are included.

`tests/games/layout-hitcheck.test.ts` tests the same detector with synthetic DOM rectangles at all seven sizes. It rejects covered centres, edge overlaps whose centres are still hittable, and overlaps on a wrapped take's second line. **3 tests pass.** These are detector unit tests, not proof that browser-computed layouts pass. Supervisor regression command: `GAMES_URL=http://localhost:5190 node scripts/check-game-layout.mjs --shots=handoff/games/shots-p2b/fix-layout`. Fresh proof shots and actual layout results are pending.

### Finding 2 / framing

Causes: a pending quest transition could overwrite the moment camera in the renderer; held moments did not refit when the safe rectangle changed; reduced-motion stills lost their framing identity when their animation geometry was released; the scale reveal interpolated its target independently of its zoom; the fixed zoom-3 Hush shot clipped at some aspects; and the fitting ladder's minimum/maximum could clip large subjects or leave small parts too small. The court already used its own bounds, rather than the ark's island.

All moments now derive target and zoom from projected subject bounds and the current safe rectangle. The scale reveal fits an expanding box from the complete walking household to the island. Explicit moment framing cancels pending quest moves, and held stills retain their camera subject through resize and safe-area changes. The ark's apron subject includes its rearranged herds. Automatic fitting retains a ladder step when it uses at least 80% of a safe axis and fits; otherwise it uses the exact bounds-derived fit. This accommodates the narrow tablet column, whole islands below zoom .5 and small furnishings above zoom 8. Manual zoom keeps the specified ladder. This is an explicit assumption: the task's containment/35% occupancy requirement takes precedence over the old automatic zoom cap. The camera elevation remains unchanged.

Identical camera scan, running the actual `GameScene` camera methods and `CameraRig` projection without WebGL: **4,304 projections, 772 failures before → 0 after; minimum occupancy 13.26% → 36.30% of a viewport axis.** The before scan loaded HEAD's scene/camera sources in memory via read-only `git show`, with the same safe-area fixtures; the temporary test file was removed. The scan covers every quest subject, all twelve named/watch moments at 21 progress samples, normal and card-obstructed safe rectangles, all seven sizes above, and desktop DPR 1 and 2. Corners must stay inside the safe rectangle (4 CSS px tolerance for raster border/snapping), and projected width or height must fill at least 35% of the whole viewport. Separate regressions exercise an interrupted quest move, reduced-motion still rotation, rendered animal scaling and unchanged four-cubit people. **4 framing/render tests pass.**

Proof shots pending: each `moment-*.png`, every `quest-end-*.png`, the five stage-end images and `finish.png` in the supervisor's normal phone/tablet/desktop runs, plus the additional small-phone and landscape layout runs. These numerical checks do not establish screenshot acceptance.

### Finding 3 / herds

The camp already had seeded clusters at HEAD, but every rendered animal still used the same size and its default held pose. Ark waiting pairs still formed two repeated rows, and the original herd test only checked distance from one chosen line. Herd placement now seeds a two-dimensional first triangle, minimum spacing, varied quarter-turn facing, 90–110% animal size and alternating held grazing poses. The renderer applies these sizes and preserves pose variation when frozen or reduced motion is active. People remain four cubits tall. Ark animals wait in a cluster and form the entry queue only while walking in; the meadow and extra clean animals occupy separate clusters, with existing animal counts preserved.

The original two herd tests are retained. Two additional tests check the stronger condition: the minimum containing strip over every pair's normal must be wider than one tile, proving no line comes within .5 tile of every point. Known horizontal/diagonal near-rows are rejected. **4 herd tests pass; 15 actual herds checked, 11 groups of three or more, minimum strip width 4.088 tiles.** A pair always defines a line, so pairs keep their counts and are checked for facing/size/pose variation instead. An extra ark scan found **0 pairs of ground animals closer than 3 tiles** after separating the clusters; the intermediate candidate had five such pairs and was corrected before handoff. Render-level regression: HEAD ignored animal scale; the new test fails against HEAD and passes against this implementation.

Proof shots pending: camp shots including `moment-t5.5.png`, ark `scene-a4.2.png`, `scene-a4.3.png`, `moment-a4.3.png`, and final meadow shots. No new asset or provenance row is needed; these are changes to code-built figures.

### Finding 4 / phone scroll

The old phone cap was 36dvh for the card alone; the wooden ends and roll control's extended hit area sat outside that cap. The open card now uses `min(calc(40dvh - 88px), 310px)`, retaining the existing internal scroll container. The verse/takes stay directly reachable; the wooden scroll and roll control follow the supplied mocks. Camera safe space now also reserves the roll's 22px protrusion plus a 12px gap. The DOM layout check measures the complete card/roll hit footprint and fails above 40% of viewport height, including on the long-card fixtures.

CSS upper-bound calculation (not a browser measurement), including 36px of protruding wood/control/hit area: **375×667: 41.40% before → 32.20% after; 390×844: 40.27% → 33.84%.** Actual computed heights, internal scrolling and touch access still require the supervisor's browser pass. Proof shots pending: open/rolled/long-scroll shots in both locales at 390×844, 375×667 and 375×812.

### Checks and remaining proof

- `npx tsc --noEmit -p .` — PASS, exit 0.
- `npm run test:games` — **95 pass, 0 fail**, including unchanged-builder/bake, pitch/flood, entry, shader and time-lapse regressions.
- `npm run test:gallery` — **174 pass, 0 fail**.
- `node scripts/check-shell-csp.mjs --static` — **13 pages, 0 failures**; browser checks not run.
- `node --test tests/games/framing.test.ts tests/games/herds.test.ts tests/games/engine-look.test.ts` — **13 pass, 0 fail**.
- `node --test tests/games/layout-hitcheck.test.ts tests/games/framing.test.ts` — **7 pass, 0 fail**.
- `node --test tests/games/framing-before.test.ts` — expected baseline FAIL: **0 pass, 4 fail**; 772/4,304 projection failures. This temporary copy used HEAD camera/scene sources; it was removed afterward.
- `node --check scripts/check-game-layout.mjs` and `node --check scripts/lib/hitcheck.mjs` — PASS.
- `git diff --check` — PASS.

No browser, screenshot, native packaging or cross-checkout build was attempted in this code-only round. The previous report's missing-thumbnail packaging failure remains unresolved; comparing another checkout would exceed the standard worker scope. No build/commit/release claim is made. The concurrently added owner-reference section in `games-design-RULINGS.md` is not this worker's edit and was left alone, as were the other inherited untracked scripts and screenshots.

Full screenshot pass remains the list in the preceding report: `GAMES_URL=http://localhost:5190 node scripts/shots-p2b.mjs`, covering en/zh-Hans × phone/tablet/desk, reduced motion and Watch; plus ark playthroughs at all sizes and the extended layout scan above. Respect the existing browser load gate. **Fresh fix-round proof shots: none produced by this worker.** The supervisor must review those images and rerun the same ground scan before claiming visual completion.
