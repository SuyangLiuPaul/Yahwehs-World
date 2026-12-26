# Gold pass — temple hekhal/oracle, tabernacle (2026-11-26)

Shots: /Volumes/androidbuild/api-workers/walk-after/gold/ (wk-phone = WebKit 390x844, cr-desk = Chrome 1440x900). Before: walk-audit/ (pre-879a72b) and walk-after/ (after 879a72b).

## Cause of the olive/khaki gold
Commit 879a72b raised roughness to 0.6, removed the roughness map, set the probe neutralisation to 1 (reflections fully greyed) and left the old tint 0xebffe0, which multiplies green up (linear 0.83/1/0.75) and pulls the metal olive. Indirect-irradiance floors only feed the diffuse term, which is zero on a pure metal, so they never lifted the gold; they are left as they were.

## What changed
- temple.ts gold (wall, carved, floor): tint 0xfff0c4 (only blue taken down, F0 about 1/0.78/0.34 after the map), roughness 0.5-0.55 with the roughness map restored (about 0.35-0.5 effective), envMapIntensity 1.25.
- New "Interior furnishing gold" for tables, lampstands, altar, ark, cherubim: no baked occlusion made them read cream, so env 0.3, deeper tint, roughness 0.4.
- Room probes neutral 1 -> 0.7 (keeps warmth in reflections). Hekhal zone ev 0.6 -> 0.3. Oracle zone unchanged (the earlier brighter oracle was an unbaked fallback, the baked oracle was already right).
- Tabernacle: furnishing gold env 0.7, roughness 0.5; sheet-gold boards roughness 0.5, env 1.2.
- Tables: apron, crown rim on all four sides, ringed legs; twelve loaves as rounded loaves in two rows of six (Lev 24:5-6) on one table. Stop 7 re-aimed (x 0.5, TABLE x 7) so that table is in frame; other tables follow it.
- House door: leaves are now olive wood (new material "Interior olive door", double sided) with the carved gold overlay on both faces (also the oracle door leaves). Previously cedar, which baked black.
- Stop 9: camera moved from x -5.5 to x 3.5, atY 4.2: the whole veil and door are framed at eye level in both engines.
- Rebaked temple (twice: geometry, then material identity) and tabernacle. Note: the bake hash follows material identity, so swapping a mesh to a new material needs a re-bake.

## Not done / honest limits
- Furniture (altar, lampstands, tabernacle ark side) still reads a flat warm tan: a metal in a uniform box-projected probe has little to reflect. Deeper than before, not hammered-looking.
- Hekhal floor reads pale tan, not gold.
- Tabernacle stop 10 walls lean orange-copper. Stop 11 (ark close up): upper wall is dark with one soft lit band with a ragged speckled edge (hammer texture); no vertical stripes or smeared bands remain. Shot unchanged by the material tweak, so this is the bake's lighting, not a defect I found cause for.
- Loaf colour reads dark chocolate in the lamplight; not re-tuned.
- test:games: M4 builders-unchanged gate fails (expected). Also "all three shipped bake manifests match the protected base byte for byte" now fails, because temple and tabernacle manifests were rebuilt by the required re-bake.

Church rules: no light above ark/mercy seat/Most Holy Place added; tests/gallery/walk-light-quality passes (npm run test:gallery 212 pass, 0 fail). No God depicted, no text/caption/label changed.


---

# Round 2 (coordinator review) — only what the screenshots show

Shots: /Volumes/androidbuild/api-workers/walk-after/gold/ (final, gold-i batch), zoom crops were taken from them.

## Door leaves, temple stop 5 — fixed (cr-desk-temple-05.png)
Root cause, measured in the page: the great door's leaves, gilt panels and posts sit in the exterior lightmap atlas, and the atlas holds exactly zero (0 of 144 / 192 / 96 vertices lit) at their charts; the interior-set copies of the same posts are lit. Hiding the lightmapped batches removed the black faces entirely; replacing the materials with a fresh standard material lit them. So the black was the bake, not normals, UVs or the material. Neither an emissive nor a material edit was used. The leaves, gilt and posts are now `userData.dynamic` (the same route the veil already takes), so they are ordinary sun-lit meshes. The gilt also moved to a court-facing material ("Door carved gold", not named Interior, so no room probe) and its panels were shrunk so olive wood frames them. Both leaves now show olive wood and carved gold flowers over their whole face. Not found: why the Cycles bake leaves those exterior charts empty (the exterior set at the door region); the dynamic route removes the dependency, the underlying chart fault is still open.

## Hekhal gold, temple 7-8 — partly (cr-desk-temple-06/07/08)
Walls read as warm hammered gold with sheen; floor boards now polished (roughness 0.3) and reflect the lampstands. Not met: the golden altar, tables and lampstands still read champagne-tan, and through the door at stop 5 the hekhal still reads orange-copper (that view is outside the hekhal zone, so no probe and no exposure for the room).

## Tabernacle stop 11 — mostly (cr-desk-tabernacle-11.png)
- Ragged speckled band: gone. Cause was not bake noise: the hammer normal map and roughness map speckle broke up the soft lamplight edge. Setting them off on the wall sheets (after the library finishes loading, which overwrote an earlier attempt) leaves a smooth gradient. Interior samples 1024 to 2048 and smoothing sigma 1.4 to 2.0 were also applied to the bake.
- Floor: it is the planar ground bake under the tent roof, near black. A low even floor (0.4 scene-linear, inside the room probe's box only, no light source) lifts it to visible brown earth.
- Still there: two soft warm pools on the lower side walls, from the holy-place lamp light passing the veil. They are lower than the ark and not above it; I did not remove them because with them gone the walls go black. Tell me if you want them occluded and the room lit by even fill instead.

## Tabernacle stop 10 — gold-ochre now (cr-desk-tabernacle-10.png)
Lamp bake colour changed from orange to a light warm white (#ffdcaa); walls read yellow gold instead of copper, a little flat.

## Crooked lamps, temple 6-8 and tabernacle 7-8 — fixed (zoom crops of cr-desk-temple-06/07, cr-desk-tabernacle-07)
Cause: the almond-blossom cups were tilted to the branch tangent, and the flames were placed by hand at the wick spout, not on the cup. Fix in src/structures/menorah.ts (shared by every menorah): cups stay upright, each lamp reports its rim centre (`lampTops`), and temple.ts and tabernacle.ts put each flame on it. Flame sway cut from 3.4 to 1.4 degrees. tests/gallery/lamp-upright.test.ts checks, for both walks, that all 22 cups, 7 bowls and 7 flames per lampstand are within 2 degrees of +Y and each flame within 4 mm of its bowl's rim centre; mutation-tested (re-tilting the cups fails it).

## The games test "all three shipped bake manifests match the protected base byte for byte"
Left strict. tests/games/builders-unchanged.test.ts compares, against base commit e21955f:
- `public/walks/bake/ark/manifest.json` (unchanged here, passes)
- `public/walks/bake/tabernacle/manifest.json` (re-baked here)
- `public/walks/bake/temple/manifest.json` (re-baked here)
and its sibling test runs `git diff --exit-code e21955f -- src/structures src/walk public/walks scripts/bake-walk.mjs` (this branch changes src/structures/menorah.ts, src/walk, public/walks). To rebase the gate, move `e21955f` to the reviewed commit in both tests.

## Process notes
- The bake script's encode step hung twice on a stuck `cwebp` child (about 50 minutes, zero CPU); I killed it and re-ran with `--encode-only` on the finished PNGs, which is the documented way to finish an encode.
- Bake hash follows which meshes are lightmap targets and which material each uses; each of those changes needs a re-bake. Both walks are re-baked from the final code.

## Round 3: ark lid and box (tabernacle 11, temple 10)
- Cause of the dark-brown lid: the ark's meshes sit in the baked atlas, which holds almost no light on the lid's top (dark roof above, no lamp), so the flat top drew brown. The ark meshes are now `userData.dynamic` (lit like the door leaves) and take an "Ark gold" material (box, rim, feet, lid) in tabernacle.ts. Tabernacle re-baked.
- Result in cr-desk-tabernacle-11.png: lid lighter and no longer dark brown, but it and the box read orange-tan, not clearly gold. Not fully met. A separate lid material I tried also changed the wall shading unpredictably (walls went pale and gridded) and was backed out.
- Temple ark (stop 10, cr-desk-temple-10.png): the small ark box reads pale tan; its material was tuned (furnishing gold) but I did not re-bake it for that; not fixed.
