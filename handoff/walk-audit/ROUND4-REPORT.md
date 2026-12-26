# World 1.0.0 walks, fix round 4

Shots: `/Volumes/androidbuild/api-workers/walk-r4/` (134 PNGs, `brightness.txt`, `mhp-evenness.txt`, capture logs). Starting shots of the two church-rule stops before any change: `walk-r4/base/`.

## Gates

| Gate | Result |
|---|---|
| `python3 -I scripts/measure-mhp-evenness.py` (new) | **pass**: temple 10 wall block std 3.9 (round 3 baseline 19.1, max deviation 49), tabernacle 11 std 5.1 (baseline 11.1, deviation 53); nothing above the ark is brighter than the wall mean |
| `python3 -I scripts/measure-brightness.py` (extended with a luma-std contrast gate, floor 0.07; 0.035 for the two Most Holy Place stops) | **133 of 134 pass; 1 fails**: `wk-phone-tabernacle-08` contrast std 0.062 (a close view of a table against one gold wall and a floor) |
| `npx tsc --noEmit -p .` | clean |
| `npm run test:gallery` | 245 pass, 0 fail |
| `npm run test:games` | 104 pass, 2 fail (the two freeze gates only) |

## What changed

1. **Most Holy Place (P0).** `chunks.ts`: inside the oracle/Most Holy Place box the specular radiance is one constant neutral value (`WALK_ENV.evenSpec`) and the horizon term is off, so a metal wall mirrors neither the floor nor the probe horizon. That removed the band and the side pools. No light object, emissive or additive element anywhere.
2. **Tabernacle 8.** New `Zone.sunless`: the Holy Place and Most Holy Place take no direct sun (the wedge was the sun through the door, not a bake leak). Holy Place is lit by the lampstand and probe.
3. **Gold.** `sanctuaryGold(...)` has five finishes (leaf, floor, carved, furniture, statue/ark) with metalness 0.92 and F0 toward gold, plus `WALK_LEAF` in the shader: sheet tone, hairline seams, hammer grain, as code. Temple floor, walls, carved relief and furniture now differ by tone and roughness. The ark chest (`structures/ark-chest.ts`) is rebuilt with plinth, corner stiles, raised rails round recessed panels on all four faces, bead and cove zer, rings with mounts, poles with collars and knobs; `incenseAltarDetail()` does the same for both incense altars. (The cherubim meshes are untouched.)
4. **Bronze.** `castBronze()` in `library/materials.ts`: dark warm metal with a code-generated patina, tarnish and casting-grain normal, sampled in world space. Used for the Sea, Jachin and Boaz, the temple altar and panels, and the tabernacle bronze altar. Oxen untouched.
5. **Palace.** Gold deeper (F0) with `WALK_SPEC_SCALE` on its reflections; ivory warmer and darker; bucklers wrapped to the pillar's girth. They floated because a flat disc touches a round pillar along one line and stands 0.37 m off at its edges.
6. **Depth.** Grade slope raised per look (tabernacle 1.22, ark/palace 1.10, nehemiah 1.18 to 1.3, temple unchanged), AO int 0.6 / ext 0.7, ark interior floor 1.2 to 0.55, gold walls outside the even rooms darker at foot and head, ark timber varied per board (`WALK_TIMBER`: value, warm/cool lean, grain). Zone exposures nudged to keep the brightness gate: temple hekhal, tabernacle holy, ark yard, palace porch.
7. **P1/P2.** Crowds: more poses and idle/look clips, per-figure cloth tint, scale and scatter (`rig-crowd.ts`); pairwise separation so two figures never share a body; phone portrait poses for tabernacle 0, 1, 2, 8, ark 0, 14, palace 0; altar fire is now real flame tongues (a small flame shader, alpha-blended) and the tabernacle fire rises over the altar rim; sun disc feathered; veil texture redrawn (blue, purple, crimson weave, key border, winged figures) in `textures.ts`.
8. **Bakes.** None redone: no baked geometry changed (new detail is `userData.dynamic`, drawn lit by the room probe), and all changes are shader, material, exposure or dynamic-object level.

## Verdicts on the REVIEW3 top 10 (from my screenshots only)

1. Temple 10 pale band: **fixed.** Walls even, no band or pool; the figures are still slightly paler than the walls.
2. Tabernacle 11 pools: **fixed.**
3. Tabernacle 8 sun wedge: **fixed** (not visible in `cr-desk-tabernacle-08.png`).
4. Arks and altars as featureless boxes: **mostly fixed.** Moulding, rails, rings and poles read at tabernacle 9 and 11; at full resolution still a little pale.
5. Temple one khaki: **partly.** Floor, walls and furniture now separate; the Holy Place is still close to monochrome gold-brown.
6. Cherubim: **not touched** (model agent).
7. Sea's oxen: **not touched.**
8. Bronze: **fixed** (temple 4, 1, 2; tabernacle 3): reads dark cast bronze. The patina is still slightly blotchy on the tabernacle altar.
9. Ark animals: **not touched.**
10. Ark interior salmon: **partly.** Varied boards and more depth; the floor and stalls remain warm red-brown and the cargo is still plain blocks.

## Still not right

- `wk-phone-tabernacle-08` fails the contrast gate (0.062 against 0.07): my portrait override for that stop did not change the pose as expected; needs its own look.
- Palace: gold shields and cups still read pale cream in the hall, the throne and steps are still near-white (hall gain 44 / throne 10 clips them), blocky light on pillars not addressed.
- Sky stripes and the nehemiah horizon bands (far cards) are untouched; nehemiah temple block, palace 11 parapet, tabernacle veil-hem colour bleed (needs a bake), ark cargo and outside animals untouched.
- Phone ark 0 and 14 still cut the ark at one end; tabernacle 2 shows animals and no people.
- Nehemiah procession at stop 6 is still a dense brown column; varied but not colourful.
- Tabernacle 11 and temple 10 are even but flat in tone; richer gold under the even rule would want a real authored probe.
