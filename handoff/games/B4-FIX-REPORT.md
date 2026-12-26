# B4 fix report

Implementer, branch `games/b4`, 2026-11-30. Spec: `REVIEW-B4.md` section 4 (22 steps). Re-shoot: `/Users/pliu0036/offload-internal/world/shots/games-b4r1/` (see its `INDEX.md`).

**Test state.** `npm run test:games`: 153 tests, 150 pass, 2 fail. The two failures are the freeze gates in `tests/games/builders-unchanged.test.ts` (protected base moved; left for the coordinator to re-pin, as instructed). `tests/games/b4-static.test.ts` and `tests/games/dioramas.test.ts` are new; every step has an assertion in one of them. `set -o pipefail; npm run build` passes at every commit from step 13 on. (Step 11 was committed with two unused helpers that failed `tsc`; my build check had hidden the exit code. Fixed in the step 13 commit, and `v.sh` now prints the exit code.)

**Browser checks run** (dev server, WebKit for phone and tablet, Chrome for 1440): `check-game-layout.mjs` (now ark, tabernacle and temple, four languages, with new checks for the Home sign, 16 px sheet insets, action-bar clipping and the finish card limits), `check-game-collection.mjs` (2080 cards, 80 dialogs, 0 failures), `check-home-collection.mjs` (new, 6 of 6), `check-card-prompt.mjs` (new, 4 languages x 3 games x all quests x 375x812 and 375x667, 0 failures). `check-game-verse-taps.mjs` is run inside the layout check through `verseTapReport`.

## Per finding

| Finding | Commit | What changed | Test | Not done / note |
|---|---|---|---|---|
| P1-1 Home sign | 1120fe5, af674a8 | `keepReachable` no longer re-parents `#game-home`. The first commit edited the generated `game-*.html`, which `npm run shell` overwrites, so the real fix is in `scripts/lib/walk-navigation.mjs` (af674a8). | `b4-static` P1-1; layout check `signReport` | |
| P1-2 sheet insets | 1120fe5 | Root cause was not only `box-sizing`: `--sab` was defined only under `.g-ui`, so `calc(20px + var(--sab))` was invalid and the sheet lost all its padding. Both fixed on `.g-scrim`. | `b4-static`; `sheetInsetReport` | |
| P1-3 Russian bar | 1120fe5, 5a659fb | Undo is icon-only, `56px 1fr 1fr`. Also fixed ru labels clipped by 6-9 px at 768 wide. | `actionBarReport` | |
| P1-4 stray pipe | 981bd1b | 32 strings fixed, parser trimmed, content test. | `b4-static` P1-4 | |
| P1-5 phone card | ba6e03f | `fitCard` measures against 42 % of the height; only a taller card drops title and prompt, and then the prompt is the toast for 6 s and after each miss. | `check-card-prompt.mjs`, `b4-static` | |
| P1-6 Home shelf | eaf5bf1 | Tokens moved to `g-tokens.css` (shelf and dialog scoped); the shelf is its own plate; the dialog Read link was 2.1:1. | `check-home-collection.mjs` | The dev Home page is navy even in light; the plate makes the result independent of it. |
| P1-7 finish card | ba6e03f, 7149ddf, 5a659fb | Finish card = eyebrow, title, stats, Walk/Replay/Look, one Collection row, Start again; shelf is a sheet. 245 px on desktop, 43 % on a 667 phone. Sheet title and close icon stay put while the body scrolls. | `finishReport` in the layout check, `b4-static` | The projected-subject-inside-safe-rectangle assertion is not automated; it relies on the existing docked-card safe area and is judged in the finish shots. |
| P1-8 dioramas | 2eaa8d5 | 52 authored scenes (`diorama-scenes.ts`), 96 x 72, shown at 2x (3x in the dialog), base per quest, phone shelf is a one-column list. All three games are in one commit. | `dioramas.test.ts` (52 scenes, base per quest, water only a6.1/a6.2, no flame/glow on holy objects, no two pieces identical by geometry hash) | A WebGL pixel hash is not possible in node; the hash is of the geometry. The temple bronze pieces use the old brown until step 14 recoloured them. |
| P1-9 king's house | e33fae9 | Removed from every stage. | failing-first test | |
| P1-10 temple cameras | 56ac7d6 | Subjects set to the spec. Root cause of the bare-paving cutaway: the court's 0.3 slabs buried the 0.15 floor; the floor now stands at 0.3. Ten lampstand places show as dark floor marks. | `b4-static` | The ten places are floor marks, not tappable handles. s1.2 handles near controls are still moved by `layoutHandles`. |
| P1-11 bronze | 0d75cc3 | One bronze ramp (the five hexes); flat pillar shafts with one lit column; smooth Sea and lavers; altar plates without chequer. | `b4-static` | **Oxen not rescaled.** The ox sits at 2.6x because that meets the bowl's underside and `temple-oxen.test.ts` pins it. Making each ox 11 x 9 texels at zoom 8 means moving the bowl. Oxen acceptance stays open for Fable's look at the new s5.2 shots. |
| P1-12 dove | 2fd6286 | New `doveleaf` bird at 5x, leaf in the beak; zoom capped at 2; wet earth with puddles at a6.2; a6.3 dry. | `b4-static` | Standing water is puddles, not a 1.5-cubit plane (a plane would hide the ground). No desktop scene handle on the dove. |
| P1-13 sound | a30aeb5 | 14 `.m4a`, 69 KB. Three recordings (Wikimedia Commons: sheep, Eviatar Bach, CC0; elephant, தகவலுழவன், CC0; dove, mary905, public domain). **Eleven are original synthesised cues**: Kenney.nl refused scripted downloads (403) and Commons rate-limited searches (429), and I did not work around either. Rows in `SOURCES.json`, `MANIFEST-assets.md`, credits in Settings. | `b4-static` (files, size, rows, fallback); all 14 decode in Chromium and WebKit | **I could not listen.** Fable should audition and name what to redo, especially ox, camel, raven, water and the chime. Sound defaults to on. |
| P1-14 tabernacle | 6868f6c | Hide-brown outer covering (the palette is at its 64-key cap, so `hide` stands in for #8a6a4a), red eave bands, joins every 4 cubits, doubled sixth width, cords and pegs, stepped jittered camp tents, bronze altar and laver. | `b4-static` | Camp tents turn in 90-degree steps (axis-aligned boxes cannot turn 15 degrees). |
| P2-1 green button | 0874d07 | 5.0 / 6.3 : 1. | computed contrast | |
| P2-2 title | 072dbf8 | Label, derived reference line, first-quest framing. | `b4-static` | The 24 % phone horizon is not forced; it follows the fit rule. |
| P2-3 dark | 018825a | Plain = light plain x (.34,.42,.62), path follows, sand and paving (.38,.48,.82). | `b4-static` | Hills untouched (both bands are drawn by the existing code); check in the dark shots. |
| P2-4 iPad | 1647138 | No quest panel at 768-1099 portrait. | CSS assertion; layout tablet-768 | |
| P2-5 row height | ba6e03f | `min-height:48px; height:auto; appearance:none`. | CSS assertion | WebKit versus Chromium row heights not measured side by side. |
| P2-6 Learn order | 1647138 | Summary, note, readings under h3, then links; credits moved to Settings. | `b4-static` | |
| P2-7 collection dialog | 62264d9, f4dfd6d | Sheet close icon at right 10 / top 10 (outside the scroll body), one stage-style status line. | collection check | |
| P2-8 Kidron | 7149ddf | Brook uniform: 4 cubits, mid and light water, 1 % sparkle, 2-cubit banks. | shader-string assertions | |
| P2-9 shadows | 7149ddf | Warm tint on sand and paving ground. | shader-string assertion | |
| P2-10 More verses | 1647138 | One style for both controls. | CSS assertion | |
| P2-11 finish details | ba6e03f | Start again full width and centred. | layout check | Play time is the real `playMs`; the capture shows "1 min" because the capture save is synthetic. The card-reference grid rows were not changed. |
| P2-12 stage end | 1647138 | `fill` framing for stage-end frames. | static | |
| P2-13 not seen | n/a | Shot in the re-shoot (see INDEX). | | |
| P3-1 stripe | 0874d07 | Gold stripe removed, checkbox carries it. | CSS assertion | |
| P3-2 / P3-6 wrapping | ba6e03f | `text-wrap:pretty` on verses and sheet prose. | CSS assertion | Chromium and WebKit wrapping not diffed. |
| P3-3 CJK bold | ba6e03f | `font-weight:500; font-synthesis:none`. | CSS assertion | |
| P3-4 Settings | 4d3fad9 | Segmented Motion and Theme (Theme has four segments), Language row opens a sheet. | `b4-static` | |
| P3-5 handle gap | 4d3fad9 | Handles never touch each other even with no free place. | `b4-static` | |
| P3-7 quiet buttons | n/a | Not changed. | | |
| P3-8 camera button | n/a | No separate change; judged in the new shots. | | |
| P3-9 socket dash | 4d3fad9 | 15.5 px, `--g-ink-3`. | CSS assertion | |

## Found along the way

- A finished `#loading` overlay left its Cancel link hit-testable over the shelf sheet (now hidden).
- Escape closed both the dialog and the sheet under it (now the topmost only).
- `hitReport` counted un-clipped rects of scrolled-away controls; it now clips to scroll ancestors.
- Landscape phones at 768-1099 wide: Learn covered the camera button by 38 px in all three games (fixed, 5a659fb).
- **Pre-existing, not touched:** `check-game-layout.mjs` fails at 1440 for the ark with "cannot tap [data-k=build]" in the stage-reveal step, identically on the base commit.
- Temple stage-end framing still shows the whole house rather than the Sea; the oxen under the Sea are therefore small in that frame.

## Honest gaps

1. Oxen size (P1-11), see above.
2. Sound (P1-13): eleven of fourteen are synthesised and unauditioned.
3. The dove handle and tappable lampstand places (P1-12, P1-10).
4. Nothing was pushed.
