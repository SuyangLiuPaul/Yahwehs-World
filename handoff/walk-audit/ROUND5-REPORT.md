# World 1.0.0 walks, fix round 5 (paused WIP)

Paused by the coordinator at the end of the third recapture pass. Shots: `/Volumes/androidbuild/api-workers/walk-r5/` (134 PNGs, `brightness.txt`, `mhp-evenness.txt`, `capture*.log`). Note the set mixes passes: tabernacle, temple and nehemiah were last shot after the AO and slope tuning; ark, palace and the rest were shot one pass earlier. The ark pass 4 changes (below) have not been captured at all.

## Gates at the original thresholds (last run)

| Gate | Result |
|---|---|
| `scripts/measure-mhp-evenness.py` at MAX_DEV 12, block std 6 | **FAILS at tabernacle 11** (dev 17.4, std 6.8); temple 10 passes (dev 11.4). Cause: my last change, wall AO 0.85 in the tabernacle and temple interiors (`lightmap.ts`), which darkens the board seams unevenly. Before that change tabernacle 11 passed (dev 9.7, std 4.7, temple 10 dev 8.0). Fix to try first: set that AO back to 0.6 for the Most Holy Place stops, or keep 0.85 and clamp AO to 1 inside the evenRoom box in `chunks.ts`. |
| `scripts/measure-brightness.py` at floor 0.085 (even stops 0.045) | **9 stops fail**: contrast std at cr-desk tabernacle 08 (0.079), temple 07 (0.076), wk-phone nehemiah 10 (0.081), tabernacle 07 (0.078), tabernacle 08 (0.058), temple 07 (0.071); mean below 0.30 at cr-desk temple 08 (0.29), wk-phone tabernacle 10 (0.29), temple 08 (0.27). Lowest std 0.049, median 0.125. |
| `npx tsc --noEmit -p .` | clean |
| `npm run test:gallery` | 246 pass, 0 fail (new: `palace-shield-mounts.test.ts`, mutation-checked) |
| `npm run test:games` | 104 pass, 2 fail (the two freeze gates only) |

No gate was loosened in this round. In the evenness script two measurement regions were moved (not thresholds): the back-wall region now starts below the cornice (y 0.13), and the tabernacle right-wall region ends above the cherub wing (y 0.21); both were catching real objects, not light. `MAX_DEV` stays 12.

## Done in round 5

1. **Authored interior environment** (`render/interior-env.ts`): a hand-built equirect gradient (warm walls on a plateau, darker floor and ceiling, a gentle slope, no bright spot or band). Gold materials bind it (`WALK_AUTHORED_ENV`; no probe box projection, no probe desaturation). Gold albedo is now saturated sRGB (#BC8A2E leaf, #C9992F furniture, #CFA03A ark, #7A561E floor), metalness 0.95. The Most Holy Place evenness held with it (temple 10 dev 8.0, tabernacle 11 dev 9.7 before the AO bump). Gold reads as honey-gold, matte, not yet as bright metal.
2. **Palace shields:** every instance is now mounted flush: large shields on the lining's hall face, bucklers at the exact tapering shaft radius. New test `tests/gallery/palace-shield-mounts.test.ts` ray-casts all 500 instances (gap under 2 cm, facing outward); it fails if the offset is moved (mutation checked). Palace gold uses the authored env at a lower level (hall is seen +2.5 EV); ivory darker so the throne reads tan-ivory with gold, not white.
3. **Ark back wall:** the inner skin now uses the hull planking shader (`USE_HULL`, HULL_PITCH_K 0.88) with pitched seams. This also required keeping `USE_HULL` / `HULL_PLANK` through the lightmap clone, which had silently dropped them for every baked hull. Exterior hull pitch is now less crushed (coverage 0.6).
4. **Ark cargo:** the plain crates are replaced by grain sacks with tied necks and strapped bales (code geometry, instanced, `userData.dynamic`). Straw bedding tinted golden instead of cream.
5. **Sky stripes:** the visible dome's below-horizon colour now blends to the haze colour (the hard brown stripe was the sky's ground colour); far-card lower edges fade. Soft haze bands remain by design.
6. **Palace 11:** camera moved back and up (x -21, y 11.5, z 33); no longer pressed against the parapet.
7. **Nehemiah:** temple timber course closer to the stone in tone; procession jittered along and across its ranks.
8. **Tabernacle:** a man, woman and priest stand outside the gate at stop 2; the tent floor's baked light keeps a quarter of its colour (shader fix for the veil-hem tint; **no re-bake was done**, so confirm at tabernacle 7 and 9 that the red hem tint is gone).
9. **Phone framing:** ark 0 and 14 poses moved to the bow and stern axis (not yet captured); tabernacle 8 pose added; contrast gate floor restored to 0.085.

## Not done or not verified

- Tabernacle 11 evenness regression (above) is the first thing to fix.
- The 9 brightness/contrast failures above remain, mostly the Holy Place and Sanctuary close views and nehemiah 10 phone. Ideas: higher contrast through lamp-side tone variation on the furniture, a framing that includes floor and wall edges at tabernacle 8 phone, raising the temple hekhal exposure a further 0.2 EV.
- Ark pass-4 changes (planked back wall at 0.88 pitch, golden straw, new phone poses for ark 0 and 14) are in the code but not shot; the walk-r5 ark images predate them. Ark 5 in walk-r5 still shows the pink wall.
- Gold at full resolution still reads as flat honey-gold with no real metallic sheen; the lampstand and tables read pale yellow. The authored env has no variation by design; a glint source would break the church rule, so sheen has to come from normal detail and roughness variation, not light.
- Nehemiah 6 procession is still a tight brown column; the nehemiah temple block is only retoned (no new massing, no re-bake).
- The Holy Place veil-hem tint, the nehemiah temple massing, ark 11 ceiling planks and the `wk-phone-tabernacle-08` framing are open.
- The cherubim and oxen meshes are untouched; they take the new gold and bronze materials.
- No bake was redone this round. Rooms whose static geometry changes need one; none did.
