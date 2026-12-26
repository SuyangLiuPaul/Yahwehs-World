# P2c — Temple implementation, 2026-11-25

Changes are uncommitted. No git write, push, release, version change, dependency installation or protected walk/builder edit was performed. The standard offload rules override the task's request for local commits.

Acceptance is **incomplete**. The temple geometry and reducer/scene orchestration checks pass; fresh screenshots cannot be produced in this sandbox, and the requested full build/test commands encounter missing generated reader data and an existing wording allow-list failure. Do not treat the geometry checks as visual sign-off.

## Files

- `src/games/games/temple/world.ts`: deterministic scene from saved choices, 18 quest subjects, six named moments, counts, dressing, varied groups and procession. Includes measured house, porch, three side storeys, linings, sanctuary, veil, cherubim, gold, court, two pillars, 400 individual pomegranates, Sea, twelve cardinal-facing bronze oxen, ten wheeled basins, bronze altar, ten lampstands, ten tables, golden altar and carried ark. Side-storey bearings step back outside the house's interior. The Sea's water is a clipped disc, not a ground plane.
- `src/games/games/temple/parts.ts`: calls existing pillar, Sea, laver, standing-cherub and ox builders unchanged. Retains lathe profiles and cylinder cross-sections as strips; cherubim/oxen use surface voxelisation. Reuses existing furnishing adapters. Quarter-cubit occupancy and three-axis merging keep the result compact. Decorations remain counted parts. No runtime materials, smoke or glow from the source builders are retained.
- `src/games/games/temple/presentation.ts`: moment durations, subject boxes and on-site tool-sound suppression. Quarry tools stop before the site cut; procession knocks are footsteps and stop at the doors.
- `src/games/games/temple/handles.ts` and `temple.css`: three separate 44px targets for the side-storey handles, within the UI-safe rectangle. The inherited projection puts width1/width2/width3 at one point; these targets have 8px separation. Browser verification of the complete UI remains required.
- `src/games/games/temple/build-readings.mjs`, `readings.json`, `readings.ts`: copies the three reviewed Readings labels and six verse excerpts, in four editions, exactly from CONTENT.md. Learn displays the references and edition text. Only pillar height has a static wire comparison, 18 beside 35, retaining the five-cubit capitals. The full reader corpus is absent here, so fresh comparison against reader input files remains pending.
- `src/games/games/temple/scan.mjs`: repeatable before/after full-save geometry scan against the retained P1 skeleton.
- `src/games/scene.ts`: temple integration, safe camera subjects, water, six moments, silent tool filtering, four temple time-lapse stills and two reduced-motion procession stills. The gold sweep and procession omit the sanctuary interior. The final exterior retains closed doors; the ark is hidden behind them. Existing ark and tabernacle paths remain in use.
- `src/games/main.ts`: temple Learn integration, handle positioning, on-site UI sound suppression, moment-end framing and final-card resume handling. The empty s6.3 watch is completed before painting its scripture card: the cloud verses appear only on the final card, with the canvas hidden. The existing three-second silent hold and final-card delay are reused.
- `scripts/play-ark.mjs`: accepts temple and its resume point, plus the 375×667 and 390×844 phone sizes. Existing ark/tabernacle support stays intact.
- `scripts/shots-p2c.mjs`: host-side capture matrix: four locales at 375×812, 768×1024, 1440×900, 375×667 and 390×844, plus reduced-motion and unattended Watch runs. Uses actual card taps, save/reload and the existing finale workflow.
- `tests/games/temple.test.ts`: fourteen tests, described below.
- `handoff/games/shots-p2c/{browser-probe.log,build.log,csp-static.log,gallery-tests.log,games-tests.log,measurements.json,regression-tests.log,temple-tests.log,tsc.log,vite-build.log}`: generated check evidence. There are **no fresh PNG captures**.
- `handoff/games/P2C-REPORT.md`: this report.

No new non-generated art, sound or other asset was introduced. Models are code adaptations of existing builders; Readings JSON is generated from existing reviewed content. No asset-manifest entry or licence wording change was needed. Generated `public/data/zh-hant.json` build churn was restored byte-for-byte from HEAD. The untracked `node_modules` symlink was present on arrival and is untouched.

## Quests

The supplied CONTENT.md/data wins over the superseded seven-stage SPEC. No quest wording, takes, references, string keys or placeholders were changed.

1. S1: s1.1 timber; s1.2 quarry-dressed stone → Felt silence (quarry, then foundation).
2. S2: s2.1 house 60×20×30 with windows/roof; s2.2 porch 20×10; s2.3 widths 5/6/7, storeys five high → Offsets.
3. S3: s3.1 lining/floor; s3.2 sanctuary 20×20×20 and veil; s3.3 two ten-cubit cherubim and facing; s3.4 gold → Gold sweep. The main hall takes a dithered wave; hidden sanctuary parts take their static final gold.
4. S4: s4.1 court courses; s4.2 pillar 18 high/12 around plus five-cubit capital; s4.3 200 pomegranates per capital; s4.4 Jachin south and Boaz north → Pillar scale.
5. S5: s5.1 Sea 10 across/5 high/30 around; s5.2 twelve oxen, three per cardinal side → Oxen turn. The basins and altar follow automatically, as CONTENT.md specifies.
6. S6: s6.1 ten lampstands plus automatic gold furnishings; s6.2 ark placement; s6.3 empty watch → Procession, returned priests, closed exterior, held frame, text-only final card, save replay and finish.

## Measurements and regression

`node src/games/games/temple/scan.mjs` uses the same correct-choice replay against both scene builders. Results are saved in `shots-p2c/measurements.json`:

- quests: 18 before → 18 after;
- architecture boxes: 18 placeholder boxes → 4,145 real boxes, excluding separately materialized small furnishings;
- quest subject boxes: 0 → 18;
- temple-specific geometric moments: 0 → 6;
- final counts: three storeys, two cherubim, two pillars, 400 pomegranates, twelve bronze oxen, ten basins, ten lampstands and ten tables.

With repeated furnishings materialized from the unchanged source builders: **4,980 boxes**, and **41,130 conservative triangles** including water and an allowance of forty boxes per figure. This is a CPU geometry count, not a measured GPU frame or performance claim.

The new tests complete all eighteen quests by actual card takes in each of four editions, serialize/reload every quest boundary under the save limit, compare resumed scenes, check wrong dimensions/counts/facings, exact part counts, palette/finite extents, Readings excerpts, camera corner projections, 44px handle separation, and real scene Skip/reduced-motion orchestration without a GPU. The last test materializes all furnishings with raster texture IO stubbed, as the existing walk tests do.

`node --test tests/gallery/tabernacle-game.test.ts tests/games/p2b-scene.test.ts` reruns the previous check: **12 pass, 0 fail**. This includes tabernacle saves/counts/framing, ark household entry, complete pitch coverage, no outside figures during flood, and time-lapse Skip completing exactly once. A screenshot-based before/after scan remains impossible here; no visual acceptance claim is made.

## Commands and results

Final checks:

- `npx tsc --noEmit -p .` — PASS, exit 0.
- `node --test tests/games/temple.test.ts` — **14 pass, 0 fail**.
- `node --test tests/gallery/tabernacle-game.test.ts tests/games/p2b-scene.test.ts` — **12 pass, 0 fail**.
- `npm run test:games` — **90 pass, 8 fail, 98 tests**. All eight failures need absent `public/data/reader/text/...` inputs: three generated-card tests, the Take build-error test, the Q1 exact-input test, and three reference/schema tests. No test was weakened or deleted.
- `npm run test:gallery` — **172 pass, 1 fail, 1 skipped, 174 tests**. Failure: `every allow entry still allows something`; its unused entries are the existing `所立的新约`, `所立的新約` and `божество Аккаронское` allow-list rows. These source files are untouched.
- `set -o pipefail; npm run build` — FAIL at `game:cards`, missing `public/data/reader/text/bsb-yhwh/1.json`. Earlier generation steps ran. This is not a successful full build.
- `VITE_SURFACE=gallery VITE_TARGET=shell VITE_OUT_DIR=dist-shell npx vite build` — FAIL: the inherited node_modules symlink points into a sibling tree, whose `.vite-temp` is not writable. No sibling file was changed.
- `VITE_SURFACE=gallery VITE_TARGET=shell VITE_OUT_DIR=dist-shell npx vite build --configLoader runner` — FAIL: this config expects `__dirname`.
- `VITE_SURFACE=gallery VITE_TARGET=shell VITE_OUT_DIR=dist-shell node --input-type=module -e "globalThis.__dirname=process.cwd();const {build}=await import('vite');await build({configLoader:'runner'});"` — PASS, exit 0. This bundles the actual gallery/native surface and existing checked-in cards without changing config or using the missing content generation step. Build warns that reader data and all 1,443 full pictures are missing. It does not establish package completeness.
- `node scripts/check-shell-csp.mjs --static` — initially FAIL with missing dist-shell; after the direct Vite build, **PASS: 14 pages, 0 failures**. Browser not run.
- `node src/games/games/temple/build-readings.mjs` — PASS, generated all three Readings groups. An initial version attempted direct reader input and failed before writing output; the committed generator uses CONTENT.md's supplied excerpts and authors no text.
- `node src/games/games/temple/scan.mjs` — PASS, numbers above.
- `node --check scripts/shots-p2c.mjs`; `node --check scripts/play-ark.mjs`; `node --check src/games/games/temple/build-readings.mjs` — PASS, exit 0 each.
- `git diff --check` — PASS.

Browser probes used `node --input-type=module -e` to import Playwright and launch/close `chromium.launch({headless:true,channel:'chrome'})`, then `webkit.launch({headless:true})`. **Both fail before opening a page, SIGABRT.** WebKit's full error is in `browser-probe.log`. No screenshot or touch-play success is claimed. The fourteen temple tests were developed iteratively; initial failures were corrected, and the final results above are the acceptance results.

Read-only `git status`, `git diff`, `git show`, file discovery/reads, source inspection and the scan one-liners were also used. No commit command was run.

## TODO_CONTENT

**None.** The quests/cards remain the supplied ones; tests reject reachable TODO_CONTENT or TODO-CONTENT. New Readings text is copied, not composed. No Bible/teaching or licence wording was authored or changed.

## Unverified and remaining acceptance work

- Fresh screenshots and visual refinement at every quest, moment, stage end, final card and finish in all required locales/sizes. Inspect against the mocks and rerun the same screenshot scans. The capture script is ready for the supervising browser host.
- Actual DOM hit regions, card scrolling, camera-cluster overlap, text size, keyboard/Assist navigation and Russian/Chinese line lengths. The handle layout passes numeric checks; those do not prove the whole page has zero overlapping controls.
- Browser-level Watch, save/resume, final-card timing, Skip and reduced-motion play. Reducer tests and real orchestration-method tests pass, but no browser workflow was exercised here.
- Frame time, first-use meshing cost, heap/GPU memory, draw calls, audio quality, mobile/offline builds, complete bundle size and family play duration. Existing procedural audio stubs remain; no CC0 recordings were added.
- The inherited gather validator accepts the gold takes; it still lacks per-face brush-coverage validation, as P1/P2b already report. This pass implements the Gold sweep, not a shared brush/save contract. Coordinate that engine work with the sibling engine worker.
- The static Readings wire comparison is in Learn rather than a second live 3D building variant. The shared isometric camera is retained instead of introducing tilt/top-down paths for moments. Review the compressed model forms and these camera choices in screenshots.
- The requested full build and eight reader-source tests must be rerun with the generated reader corpus available inside this checkout. Do not manufacture partial reader inputs to make them pass. Restore the picture assets for complete native packaging; fix the pre-existing allow-list failure in its owner's scope.

Assumptions: supplied CONTENT.md's 18 quests/six stages and the binding RULINGS supersede the older SPEC tables; the shared isometric camera takes precedence over the moment prose's alternate elevations. Existing procedural models are reused, palette keys remain at the existing cap, and the frozen world/save contracts and protected walk sources remain unchanged.

## Look round

What changed (the logic is untouched; this round is look, framing, layout):
- Masonry and site: new `temple/masonry.ts` (dressed ashlar courses laid in staggered runs, cedar boards and beam ends, gold relief) and `temple/site.ts` (the Kidron brook, Jerusalem's hill behind, masons and porters, timber stacks, loose crowds and herds via `herdSpots`). Cast parts get material grain (pillar chain lattice, Sea hoops and lip, stand plates, cherub feathers).
- Pillars: the shaft was missing. Cast cylinders were voxelised as a hollow with a paper-thin wall, so only the base ring and capital drew. Solid cylinders now fill; guarded by a test (no gap in the pillar from 0 to 23 cubits).
- Learn: the temple's readings were awaited before the sheet opened, so the first tap opened nothing for a moment (the `FAIL Learn opens` in the first run). The sheet now opens on the tap and the readings are added when their chunk arrives; guarded by a source-order test, and `play-ark.mjs` waits for the sheet.
- Verse layout: a closing mark stays with the (short, up to 22 characters) take before it, an opening mark with the take after it, in an inline-block no-wrap pair (shared `ui/card.ts`, so all three games); long takes wrap inside themselves and are not paired. A plain no-wrap inline chained with its neighbours in Chinese (no spaces) and ran off the card; the pair is an inline-block instead.
- Phone scroll: reused the tabernacle round's cap (`min(40dvh - 88px, 310px)`), merged from the sibling clone; the Read link's reach no longer sits on the first verse line (`.g-ref+.g-verse` spacing).
- Framing, loose herds, workers, collection shelf: merged from the sibling clone (commits 55f99e3 to d51282f). Control handles slide clear of controls (`keepHandlesClear`).
- Scripts: `play-ark.mjs` aims the matching handle before each take of a measure quest (the Chinese Sea lists height first), and fails on any covered or overlapping control; `hitcheck.mjs` ignores folded `<details>` and horizontally clipped content; `lab-shots.mjs` takes many lab frames in one browser.

Proof (all under `handoff/games/shots-p2c-look/`):
- Stage-6 moment and end, framed on the temple: `en-phone/moment-s6.3.png`, `en-phone/end-s6.3.png` (was an empty desert).
- Pillars moment/end, no longer a cropped block: `en-phone/moment-s4.4.png`, `en-phone/end-s4.4.png`, `lab/phone/pillars-.5.png` (pillars with shafts).
- Sea on its stand: `en-phone/moment-s5.2.png`; gold-overlaid hall with carved gourds and flowers: `en-phone/moment-s3.4.png`.
- Site with life: `en-phone/play-s1.2-taken.png`, `lab/phone/procession-.1.png`.
- Verse punctuation: `en-phone/play-s3.2-taken.png`; Chinese verse wrapping: `zh-Hans-phone/play-s5.2-taken.png`.
- Phone, tablet and desktop, en and zh-Hans: `{en,zh-Hans}-{phone,tablet,desk}/`, each with its `.log`, all six printing ALL TAPS OK.

Unverified:
- Ten bronze stands, the cherubim's touching wings and the three side-chamber storeys were not reviewed one by one in close-up; they are in the cutaway views only.
- The wide bare ground around the site on desktop (`en-desk/end-s6.3.png`) is the shared ground shader beyond the site box; not changed.
- Only WebKit was run; no Chromium or device pass.
- The Sea's oxen read as short feet at phone distance.
- Final checks: tsc clean; `test:games` 123 of 123; `test:gallery` 174 of 174; static CSP 0 failures; `check-game-verse-taps` 1192 scans, 0 failures (`verse-taps.log`); `check-game-collection` 2080 cards, 80 dialogs, 0 failures (`collection.log`).

### Look round, second pass (coordinator review)
- Moment framing: the supervisor's `moment-s6.3.png` was the held frame of the procession on the whole court at a zoom a phone cannot fit. The procession now opens on the house (`HOUSE`) and ends on `FINISHED` (house and porch), and the s6.3 watch uses `FINISHED`. `tests/games/framing.test.ts` has a temple test over every quest end and moment at 8 viewport sizes, and at 390x844 asserts the finished temple is centred within 15% and at least 55% of the width (mutation-checked: the old subject fails it). The play script used to overwrite `moment-s6.3.png` with the time-lapse's first frame (the site before anything is built); it is now `timelapse-s6.3.png`, and the time-lapse start is empty by design.
- Chinese line-start marks: a closing mark (including the ASCII marks the Chinese text uses) is now drawn inside its take button as an aria-hidden `.g-edge`, so it can never begin a line; an opening mark likewise ends up with the take after it. A no-wrap pair and a word joiner were both tried first and do not hold across a button. `lineStartReport` in `scripts/lib/hitcheck.mjs` scans every verse card for a mark that begins a line, and `check-game-verse-taps` (all three games, zh-Hans, zh-Hant, en, ru, 390x844 and 375x667) runs it: 1192 scans, 0 failures.
- Sea and oxen: the oxen were drawn at 1.55 and hidden under the bowl; they are now 2.6 (the scale of the men), the bowl is lifted onto their backs and the ring opened out.
- Close-ups: `closeups/oxen.png` (Sea on its oxen), `closeups/stands.png` (ten stands and basins, five a side, with the pillars), `closeups/cherubim.png` and `closeups/cherubim-s33.png` (the two cherubim, wings touching), made with `lab.html?zoom=&tx=&tz=`.
- Unverified: the oxen are still blocky voxel animals, with no separate legs or horns at phone size.
