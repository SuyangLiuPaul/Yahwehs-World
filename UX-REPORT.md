# World 1.0.0 — tap and walk UX report (TestFlight build 8 reports)

Audited with `npm run tap-audit` (`scripts/tap-audit.mjs`) against `dist-shell/`, served with the app's CSP from
`src-tauri/tauri.conf.json`. There are three configurations:
- **webkit**: Playwright WebKit with `devices['iPhone 15']`, real touch taps;
- **chrome**: Chrome at 1440×900 with a mouse;
- **webkit-mac**: WebKit at 1440×900 with a mouse, the Mac app's engine. It covers Home and the tabernacle only.

Every visible control is tapped once and must show its effect within 500 ms. That effect can be a navigation, a dialog,
a menu, a state or attribute change, or the tour advancing. If not, the control is retapped. The run fails on any retap
or failure.

The "before" run used the original code (ef2345a) with the same script, minus later audit refinements. The baseline had
no webkit-mac pass.

## Results

### Taps (first tap / needed a retap / failed)

| Engine | Page | Before: first tap / retap / failed | After: first tap / retap / failed |
|---|---|---|---|
| webkit | home | 29 / 0 / 1 | 30 / 0 / 0 |
| webkit | bible | 25 / 0 / 1 | 25 / 1 / 0 |
| webkit | scenes | 14 / 0 / 0 | 12 / 0 / 0 |
| webkit | tabernacle | 25 / 0 / 1 | 22 / 3 / 0 |
| webkit | temple | 24 / 1 / 1 | 24 / 1 / 0 |
| webkit | ark | 25 / 0 / 1 | 24 / 1 / 0 |
| webkit | palace | 24 / 0 / 2 | 25 / 1 / 0 |
| webkit | nehemiah | 22 / 2 / 2 | 26 / 0 / 0 |
| chrome | home | 7 / 0 / 2 | 27 / 0 / 0 |
| chrome | bible | 25 / 0 / 1 | 25 / 1 / 0 |
| chrome | scenes | 14 / 0 / 0 | 12 / 0 / 0 |
| chrome | tabernacle | 20 / 2 / 2 | 24 / 0 / 0 |
| chrome | temple | 20 / 2 / 2 | 24 / 0 / 0 |
| chrome | ark | 21 / 1 / 2 | 23 / 0 / 0 |
| chrome | palace | 19 / 2 / 3 | 25 / 0 / 0 |
| chrome | nehemiah | 19 / 1 / 4 | 25 / 0 / 0 |
| webkit-mac | home | — | 29 / 0 / 0 |
| webkit-mac | tabernacle | — | 26 / 0 / 0 |

The "after" rows come from the last full run (Home, Bible and Scenes) plus the walk re-run after the final commit
(a78ea75). Some cells have fewer taps after than before. That is because the audit now skips disabled controls and
counts external links by tap delivery.

A second run simulated a WKWebView whose `window.stop()` does not cancel a navigation (`--stop-noop`). It tested the
walk card, then "opening…", then Cancel at 120, 300 and 700 ms, with slow navigation:

| | Before | After |
|---|---|---|
| Cancel at 120 ms | **fail**: the walk page had already replaced Home | ok |
| Cancel at 300 ms, slow navigation | **fail**: ended on /tabernacle.html | ok, stays on Home |
| Cancel at 700 ms, late | **fail**: ended on /tabernacle.html | ok, stays on Home |

### Main-thread blocking while a walk loads (longest rAF gap)

| Engine | Walk | Before: longest gap, gaps >100 ms | After |
|---|---|---|---|
| webkit | tabernacle | 3263 ms, 6 | 2795 ms, 7 |
| webkit | temple | 2683 ms, 5 | 1147 ms, 7 |
| webkit | ark | 1461 ms, 7 | 1278 ms, 6 |
| webkit | palace | 4193 ms, 6 | 1212 ms, 6 |
| webkit | nehemiah | 1783 ms, 4 | 1249 ms, 5 |
| chrome | tabernacle | 3283 ms, 4 | 2533 ms, 4 |
| chrome | temple | 1833 ms, 3 | 833 ms, 6 |
| chrome | ark | 1083 ms, 4 | 750 ms, 5 |
| chrome | palace | 1800 ms, 3 | 867 ms, 7 |
| chrome | nehemiah | 1783 ms, 3 | 950 ms, 5 |
| webkit-mac | tabernacle | — | 3054 ms, 5 |


These figures are noisy. The machine's load average was between 7 and 28 during the runs.

### What still needs a second tap (after)

- webkit bible: a.yr-words-a "Continue in Yahweh’s Words ›" — retry (2 taps)
- chrome bible: a.yr-words-a "Continue in Yahweh’s Words ›" — retry (2 taps)
- webkit tabernacle: Home during loading at 1 s [#walk-home] — retry (2 taps)
- webkit tabernacle: loading Cancel during loading at 3 s [#loading-cancel] — retry (2 taps)
- webkit tabernacle: Home during loading at 3 s [#walk-home] — retry (2 taps)
- webkit temple: Home during loading at 1 s [#walk-home] — retry (2 taps)
- webkit ark: Home during loading at 1 s [#walk-home] — retry (2 taps)
- webkit palace: loading Cancel during loading at 1 s [#loading-cancel] — retry (2 taps)

- **Bible "Continue in Yahweh's Words ›"** is an external link (`target=_blank`). The run that produced this row
  predates the audit's external-link rule, which counts the tap reaching the link as the effect. The retap here is the
  popup opening slower than 500 ms. It is not a dropped tap.
- **Loading Cancel and Home at 1 s and 3 s, on WebKit.** These still sometimes need a second tap. The blocking is now
  1.1–1.3 s on four walks and 2.8 s on the tabernacle, so a tap that lands inside the remaining block waits more than
  500 ms. On Chrome every walk passes. **`npm run tap-audit` is therefore not yet clean: it exits 1 on these retaps.**
  See "Remaining work".

## Causes found, with evidence

1. **Opening overlay: Cancel did nothing.**
   - The navigation started two animation frames after the tap, about 30 ms. No reader can press Cancel that fast.
   - Cancel relied on `window.stop()`, which does not reliably cancel a provisional navigation in a WKWebView that uses
     a custom scheme.
   - Evidence: in the baseline, Cancel at 120 ms failed in WebKit and Chrome. With `--stop-noop`, all three Cancel
     timings ended on the walk page.
2. **Loading screen: Cancel and Home needed several presses.** The main thread was blocked for seconds while a walk
   loaded. In the baseline, the longest rAF gaps were 1.5–4.2 s on WebKit, and Cancel/Home needed retaps on the
   tabernacle, temple and nehemiah. I attributed the time by wrapping WebGL calls (`.tapdiag/diag.mjs`, not committed).
   - (a) **Every walk drew the whole scene each frame behind the opaque loading screen.** Each frame compiled shaders on
     demand. WebKit has no `KHR_parallel_shader_compile`, so three links each program synchronously at its first use;
     this shows up as `getProgramInfoLog`, up to 10 s in total in one run.
   - (b) **`stage.precompile()` compiled and drew everything in one go.**
   - (c) **The bake's chart layout (`packLayout`) ran synchronously.** It hashes and charts every mesh: about 0.6 s on
     a Mac.
   - (d) **The room probes' cube captures linked their own programs in one call**, 6.3 s in one measurement.
   - (e) **The shadow-depth programs linked in one warm draw.**
   - (f) **The walk module's top level ran before its first `await`**: renderer, sky, then structure generation.
3. **iOS double tap from `:hover`.** Eight `:hover` rules applied outside `@media (hover:hover)`:
   - `.gate-back:hover` on every walk intro;
   - the Measures panel's close, reset and card rules;
   - the Bible reader's chapter arrows, plates, verse numbers and words.

   The audit's stylesheet scan lists them.
4. **Invisible element covering controls.** On a desktop, the walk loading screen (`#loading`, z-index 50) covered the
   site nav (40) and the tab bar (44). Chrome's Home during loading reported "covered by div#loading", and the loading
   Cancel was `display:none` at ≥768 px with a fine pointer. A desktop reader had no visible way out until the load
   finished.
5. **Stop picker 22 pt tall on iOS.** iOS ignores `min-height` on a natively drawn `<select>`. The audit measured it at
   273×22 pt.
6. **Palace and Nehemiah play/pause.** The glyph swapped, but `aria-label` stayed "Pause tour". After the tour ended, the
   button did nothing. The audit found no state change on either walk, in both engines.
7. **No pressed feedback on touch.** There was no `:active` style on most controls, and iOS applies `:active` only to a
   page with a `touchstart` listener. No control had `touch-action: manipulation`.

Checked and not a cause:
- No `touchstart` `preventDefault` outside the walk canvas, which uses `touch-action: none` by design.
- No focus traps: the modal dialogs keep Home reachable, as `walk-navigation` already did.
- Pointer lock:
  - In Chrome the lock is granted; clicks then go to the view, and Esc returns to the intro (checked).
  - On the WebKit desktop the lock is refused and drag-to-look works (checked: "Walk it myself" turns the view).
  - On the phone, a one-finger swipe on the right half looks around (checked).

## Fixes and commits

| Commit | Fix |
|---|---|
| b9c2347, 5510163, b9dd9be | The tap audit itself, and `npm run tap-audit`. |
| ba1402d | The walks draw nothing behind the loading screen. `src/walk/yield.ts` added. `precompile()` time-sliced: textures uploaded one by one; on WebKit programs compiled and linked object by object in 12 ms pieces; warm draws one variant per piece. `packLayoutAsync` yields between meshes. Probe captures yield while loading. |
| 16a370b | Probe captures link their programs in pieces (`stage.compileInPieces`). Shadow-depth programs warm in object pieces. |
| a78ea75 | Top-level `await yieldToUI()` after `createStage` and after the structure build in all five walks. |
| f932b0c | The opening navigation starts about 150 ms after the tap. A late Cancel leaves a `ydh.walk-cancelled` note, and a walk page that commits anyway goes straight back without building anything. The walk's Cancel replaces its history entry, so Back does not reopen a cancelled walk. The loading Cancel shows at every size. `touch-action: manipulation` on every control; `:active` pressed state on touch screens, with the `touchstart` listener iOS needs. |
| a1111dd | Every `:hover` rule is inside `@media (hover: hover) and (pointer: fine)`. |
| c36e0a2 | Palace and Nehemiah's play/pause label follows its state in three languages, and the button replays after the end. |
| 2a70159 | The stop picker uses `appearance: none` with a drawn caret, so it is 44 pt tall on iOS. The reduced-transparency rule no longer wipes the caret. "More" is 44 pt wide. |
| 5510163 | While loading, the site nav and the tab bar sit above the loading screen. |

## Other UX defects seen

- **Targets under 44 pt (phone).** The audit measured these boxes; dispositions:
  - Fixed: the stop select (22 pt) and More (35 pt wide).
  - Not real defects:
    - `#hm-edition`, 34 pt: a `.gx-pill`, which already has a 44 pt `::after` hit area.
    - Language menu items, 42 pt: measured mid-way through their 0.96 → 1 scale-in animation; they are 44 pt.
    - The brand link, 30 pt tall: inside the 44 pt+ nav bar. Left as is.
  - One audit artifact: the Bible plate link measured 11×11 because of a measurement error, since fixed to use the
    bounding box. The plates themselves are full width.
- **Idle HUD.** After 2.5 s the walk HUD fades to opacity 0 but stays tappable. Any touch wakes it. This is deliberate
  (the HUD steps aside like a video player's controls) and unchanged. Note that a tap exactly where a hidden button sits
  activates it.
- **Desktop loading had no way out.** Fixed: see cause 4.

## What I could not verify (emulated WebKit is not a device)

- **Timing on a real iPhone.** Playwright WebKit on macOS runs on the Mac's GPU, not an iPhone's. Shader link times and
  image decodes on an A-series GPU will differ, likely being longer. The fixes cut the work into small pieces, so they
  scale with it, but the remaining gaps have not been measured on a device.
- **UIKit tap behaviour.** Emulation does not reproduce the iOS hover-before-click heuristic, the tap-highlight timing,
  or how WKWebView queues touches behind a busy web process. The `:hover` fix is checked statically, from the
  stylesheets.
- **`window.stop()` in the Tauri WKWebView with its custom scheme.** I simulated the failure (`--stop-noop`); I did not
  observe it. The `ydh.walk-cancelled` note makes Cancel hold whatever `window.stop()` does.
- **Notch and home indicator.** Emulation has no safe-area insets. The walk controls use
  `env(safe-area-inset-*)` and the existing `--safe-*` variables, but I did not check them on hardware.
- **Text clipping.** I did not screenshot every locale and size this round.
- **Machine load.** The load average was 7–28, so the absolute gap figures are noisy. The before and after runs share the
  same conditions only roughly.

## Remaining work

- **Tabernacle.** `buildSinai` (terrain) and the tent's generation are still one 2.5–2.8 s block at the start. They
  need splitting inside the generators, for example terrain rows per piece.
- **Other walks.** 1.1–1.3 s blocks remain. The likely sources are the first probe capture's pre-filter (PMREM) and
  per-walk structure builders.
- **Making the audit pass.** Until those blocks are under about 0.3 s, a loading Cancel or Home tap can still need a
  second press on a slow phone, and `npm run tap-audit` stays red on those checks.

## Checks

- `npx tsc --noEmit -p .`: clean.
- `npm run test:gallery`: 177 pass, 0 fail. New tests:
  - the cancelled-opening note;
  - the delayed navigation;
  - the WebKit warm-up path;
  - the lightmap tests settle macrotasks.
- `npm run app:dist`: builds. It needs the gitignored `public/pictures/`, which I copied and linked from
  `../world-walkers`.
- `node scripts/check-shell-csp.mjs`: all pages ok.
