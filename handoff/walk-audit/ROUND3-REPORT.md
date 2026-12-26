# World 1.0.0 walks, fix round 3

Shots: `/Volumes/androidbuild/api-workers/walk-r3/` (134 PNGs: `wk-phone-<walk>-NN.png` is WebKit 390x844, `cr-desk-<walk>-NN.png` is Chrome 1440x900; `capture.log`, `capture-nehemiah.log`, `brightness.txt`). Bake logs: `/Volumes/androidbuild/api-workers/walk-r3-logs/`.

## Result

- **Brightness gate** (`python3 -I scripts/measure-brightness.py`): before, 54 of 134 stops failed (`brightness-before.txt`). After, **0 of 134 fail**. The darkest stop is ark 2 on desktop (mean 0.30); the most near-black pixels at any stop are 1.1 %.
- **Tests:** `npx tsc --noEmit -p .` clean; `npm run test:gallery` 245 pass, 0 fail; `npm run test:games` 104 pass, 2 fail (the M4 builders-unchanged gate and the bake-manifest freeze gate, as allowed).
- **Re-baked (all with the chart fix, CPU, 128 / 384 samples):** tabernacle, temple, ark, ark storm (new at HEAD), palace, nehemiah, nehemiah dedication (nehemiah twice, see 8). Atlas coverage before to after: palace interior 11 % to 72 %, tabernacle interior 80 %, temple exterior 4.5 % to 68 %, ark interior 12.6 % to 58.5 %, nehemiah exterior 90 %.
- The Metal GPU bake gave the same coverage as the CPU bake, so the GPU was not a cause.

## Root causes

1. **The walks were dark because most baked light was missing.** Layout 3 (879a72b) merged only exactly coplanar triangles, so a column of 16 to 40 flats became one chart per facet, each about 0.1 texel wide. Cycles bakes only the pixel centres a triangle covers, so those charts got nothing: black pillars, black stair treads, black bronze. Fix: `src/walk/render/lightmap.ts` charts a curved surface as a few real strips (neighbours within about 25 degrees merge). Test: `walk-light-quality.test.ts` "layout 3 charts a curved column as a few real strips" (mutation-checked: 42 charts and a failure with the old rule).
2. **The brightness floors were dead code.** `Material.copy()` resets `defines`, so the floors set by `prepareIllumination` never reached the lightmap clones, nor the `lightmapOff` clones (stair treads and other detached detail). `surfaceClone` now carries the `WALK_*` defines. Test: "the illumination floors survive the lightmap clone".
3. **Zone exposure and gains were tuned for the broken bakes.** Retuned against the real bake: palace halls keep their original gains (44 / 10), porch +1.0 EV, floor 0.38; temple oracle 0 EV, hekhal -1.2 EV, floor 0.3; tabernacle holy place back to +0.3 EV, floor 0.6; ark exterior floor 0.8 (the hull is dark timber in shade); even sanctuary fill 0.5; AO strength 0.35 interior / 0.65 exterior (`AO_INTENSITY`, used by the loader test).

## REVIEW2 items

| # | Item | Cause | Fix | Test | Shots |
|---|---|---|---|---|---|
| 1 | Palace pillars, tables, rails black (stops 3 to 6), throne hall 8, doorway 1 | facet-sliver charts (1) and dead floors (2) | chart fix, floors, palace gains restored, porch exposure | light-quality tests above | `cr-desk-palace-03..06.png`, `-08`, `-01`; means 0.37 to 0.55, 0 % black |
| 2 | Phone camera inside walls, subject a speck | pull-back with no collision test, scaled by the full aspect | `tour-framing.ts`: dolly stops at the first solid (`clearDolly`), capped at 8 cubits, field of view widens first; ark stop 13 moved to x = -20 (sees animals) | `walk-framing.test.ts` (camera outside every collider at 390x844 and other sizes, subject at least 35 % of the frame height, retreat bounded); `ark-views.test.ts` | `wk-phone-temple-02/04`, `wk-phone-palace-02/03`, `wk-phone-nehemiah-00/01/02/13`, `wk-phone-ark-00/14` |
| 2b | Phone palace 9 and 12 wrong or dark | the pulled-back camera left the throne zone (9) or entered the hall (12), so the hall exposure and gain were off | framing keeps both stops in their rooms; zones retuned | "oracle and palace stops stay in their own rooms" | `wk-phone-palace-09.png` (lit throne), `-12.png` (outside stair) |
| 3 | Temple stop 10 repeated stop 9 | framing change | stop 10 is inside the oracle again, ark and cherubim in view | same test | `cr-desk-temple-10.png`, `wk-phone-temple-10.png` |
| 4 | Gold not one gold | five different materials | `sanctuaryGold()` (illumination.ts) for walls, lampstands, tables, both altars, both arks; F0 deepened to linear (1, .66, .2), roughness .34, env .55 so it reads gold, not khaki | `ark-gold.test.ts` | `cr-desk-tabernacle-08/11.png`, `cr-desk-temple-06/07/08/10.png` |
| 5 | Sea, Jachin, Boaz, court wall black | chart slivers and no bake | chart fix, re-bake, radiance floor on metals | light-quality tests | `cr-desk-temple-01..04.png` (Sea, pillars and altar all lit bronze) |
| 6 | Ark stairs and aisle floor | stair treads were `lightmapOff` clones without the floor; floor over-specular | clone fix, ark re-bake, deck roughness .88 to .96 and env .25 | clone-defines test | `cr-desk-ark-07.png`, `-10.png` (stair hatches lit), `-03/04/09/10/11.png` (wood floor, no silver sheen) |
| 7 | Nehemiah workers and procession shattered | arm-aiming IK in `snapshotRig` pulled robe vertices apart by up to 1.13 m | removed; props placed at the hands | "task poses never tear the body" (fails on the old code) | `cr-desk-nehemiah-01/02/06/13.png` |
| 8 | Black rectangles on the nehemiah temple block, walls ending in mid-air, temple box buildings | the two portal piers were coplanar with the nave front and baked black; door and window rectangles were pasted black boxes; palace-precinct boxes were bare | piers 0.2 proud; `houseShellParts` / `massingParts` give plinth, cornice, parapet and real window reveals; wall caps and under-sides closed (Codex) | `walk-masonry-shells.test.ts` | `cr-desk-nehemiah-13.png`, `-01.png`, `cr-desk-temple-00/11/12.png` |
| 9 | Tabernacle stop 11 wall gradient | single low fill baked into the wall | even irradiance inside the oracle box only (shader, no light object, nothing above the ark) | "the even sanctuary fill is a shader irradiance bounded to the oracle box"; `walk-light-quality` church-rule tests | `cr-desk-tabernacle-11.png` |

## Church rules

No light, glow, emissive or additive element was added in or around the ark, the mercy seat or the Most Holy Place; `walk-light-quality.test.ts` passes. In `cr-desk-temple-10.png` and `cr-desk-tabernacle-11.png` the room is evenly lit, with no pool or shaft above the ark. No Bible or teaching text was written or changed, and no depiction of God.

## Still not right

- Temple Sea oxen are still blobby; ark animals are still partly low-poly; ark animals outside stops 0 and 14 are absent (all REVIEW2 P1/P2, outside the top-8 list for this round).
- One small dark strip remains beside the nehemiah temple pier at stop 13 (another coplanar overlap, left side).
- The ark hull is still dark timber in shade at stops 1 and 2 (passes the gate, mean 0.30 to 0.36).
- The palace throne reads near-white where the ivory and gold meet the lifted hall light.
- The gold is now yellow-gold but the arks and altars are still flat shapes under the even fill; they would gain from a real reflection probe of a lamp-lit room (not done: it needs a light source in the rooms, which the church rules forbid above the ark).
- The hard sun disc, sky stripes, sheep, flame cones and veil texture items (REVIEW2 new 11, 19, 21, N7, N10) are untouched.
- `ark-storm` was not shipped at HEAD; the new bake is added so the storm variant is lit, but it was not captured.
