# World 1.0.0 bake repair and re-bake of the tabernacle and temple

## Cause of "interior set 0 meshes"
Commit a78ea75 added top-level `await yieldToUI()` calls to each walk module, after `createStage` and after the structure build.
`createStage` publishes `window.__stage` (with `exportBake`) in its constructor, and `scripts/bake-walk.mjs` polls for
`__stage.exportBake` and calls it at once. `Stage.ready` had no pending jobs then, so the export ran before `setZones()` and
`addStatic()`. With only the default zone, `interiorTest()` returned undefined, so no interior set was exported and Blender
logged `interior set 0 meshes`. Until the awaits were added, the module's synchronous top level always finished first.
I traced this from the code and history and confirmed it by exporting again: with the fix the interior set is present.

## Fix
- `src/walk/render/stage.ts`: in bake-export mode `ready` includes a gate promise, released by the walk's first `waitFor()`.
  Every walk calls `waitFor` after its zones and statics are registered, so `exportBake()` now waits for the walk's setup.
- `src/structures/menorah.ts`: the lampstand's side spout is removed. The dynamic front spout stays. Only the tabernacle and
  temple build the menorah, so the ark, palace and nehemiah bakes are untouched.
- `scripts/bake-captures.mjs` (new): captures every stop in capture mode and records `dataset.lightmap`.

## Bakes (CPU, 160 / 384 samples)
| walk | export | bake time | bake size (before -> after) |
|---|---|---|---|
| tabernacle | 31 meshes, 1128 charts; interior set 998 charts at 2048², 48.3 texels/m | 8.9 min | 2.28 MB -> 2.28 MB (2284953 B before) |
| temple | 16 meshes, 3528 charts; interior set 1235 charts at 2048², 21.1 texels/m, 11 openings | 7.8 min | 1.87 MB -> 1.90 MB (1866423 B before) |

File sizes (KB), tabernacle: light 424, light-half 193, ao 176, ao-half 79, ground 161, light-int 175, light-int-half 78, ao-int 63.
Temple: light 359, light-half 174, ao 138, ao-half 69, ground 216, light-int 110, light-int-half 48, ao-int 78.

## Lightmap state
`dataset.lightmap === 'ready'` on every stop of all five walks, in WebKit and Chromium:
tabernacle 12, temple 13, ark 15, palace 13, nehemiah 14 stops (67 per engine). See `after/lightmap-webkit.json` and
`after/lightmap-chromium.json`. The "before" runs (tabernacle and temple only) are also all `ready`.

## Images
`handoff/bake/before/` and `handoff/bake/after/`, named `<walk>-<webkit|chromium>-NN.png`:
tabernacle 01-12 and temple 01-13, in both engines, before and after. `after/` also has the ark, palace and nehemiah stops.
The PNGs are about 210 MB, so they are not committed; the two lightmap JSON files and this report are.

## What I saw (WebKit contact sheets of every tabernacle and temple stop, before beside after; Chromium captured but not viewed)
- Temple: after looks the same as before. No streaks, no black planks or steps, no light leaks that I could see. The
  court and house exterior stops and the hekhal and oracle interiors are all unremarkable.
- Tabernacle exterior and holy place: no streaks, black planks or leaks seen.
- **Tabernacle Most Holy Place (stops 10-12): the wall streaks are NOT fixed.** The dark blotchy speckle and the dark
  vertical band on each gold board look the same as before (mean absolute pixel difference before/after: 0.3 to 1.0 of 255).
  The re-baked interior atlas is smooth on the board charts. I tested stop 10 in Chromium by setting `WALK_ENV.probeOn = 0`,
  which removes the blotchy dark gradient, while setting `WALK_ENV.lmGain = 0` changes almost nothing. So the streaks come
  from the gold's reflection of the box-projected room probe (plus the hammered-gold texture), not from the baked lightmap.
  A re-bake cannot remove them. The fix would be in the probe capture or in the `gold-hammered` material. I did not change
  either, and in particular added no light of any kind.

## Church rule
No light, glow, beam or halo was added over the ark, mercy seat or Most Holy Place. Only lamps, fire and daylight light it.

## Checks
- `npx tsc --noEmit -p .`: clean.
- `npm run test:gallery`: 181 of 183 pass. One failure, "every allow entry still allows something" (the vocabulary allow-list),
  also fails on the unchanged HEAD, so it is not caused by this work.

## Unverified
- The Most Holy Place streaks (above) remain.
- Chromium "after" images were captured and checked only for `lightmap=ready`; I looked at the WebKit ones only.
- The ark, palace and nehemiah images were not inspected, only their `ready` state.
- A first WebKit load logged "access control" console errors for the bake manifest on a cold dev server; later loads were clean and the lightmap was `ready`.
- The dev server ran on port 5392 because 5391 was taken.
