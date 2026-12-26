# Bronze Sea oxen — 2026-11-27

Machine acceptance passes. Visual acceptance remains pending the supervisor's
screenshots; no browser was run in this sandbox. Changes are uncommitted.

## Changed paths

- `src/games/games/temple/parts.ts`: replace only the game's compacted ox adapter
  with a 29-box bronze ox. Separate barrel, shoulders, neck, dewlap, head, muzzle,
  ears, two stepped upturned horns, four legs/hooves and an inward hanging tail.
  Bronze ramp steps distinguish cast details without introducing another material.
  These boxes bypass quarter-cubit compaction, which erased the source anatomy.
- `src/games/games/temple/world.ts`: retain three animals per compass direction,
  with the existing facing choices and moment progression. Move the four groups
  from radius 3.5 to 4.125 cubits and their lateral spacing from 2.4 to 2.1 cubits.
  Heads and horns emerge beyond the bowl; neighbouring barrels separate.
- `tests/games/temple-oxen.test.ts`: three tests for anatomy, the actual twelve
  transformed meshes and the unchanged Sea/water. Facing assertions inspect mesh
  geometry rather than relying on `oxFacings` labels. Check four groups of three,
  compass-facing heads, inward tails/hindquarters, ground contact, exposed muzzles
  and horns, bowl/back contact and containment within the existing camera subject.
- `handoff/games/OXEN-REPORT.md`: this report.

No Bible, teaching, caption, verse, licence, string-key or placeholder changes.
Protected structure/walk builders remain unchanged. No shaders, dependencies,
external assets or generated image assets were added. The ox is native game box
code, so there is no new non-code asset to register in the asset manifest.

## Identical before/after scan

`node --test tests/games/temple-oxen.test.ts` samples horizontal slices through
`templePart('ox')` at 1/40 local-unit resolution, finding connected components at
foot height (y=0.1) and horn-tip height (y=1.17), and samples the belly opening.
The same anatomy scan ran before and after the geometry replacement:

- Boxes per ox: **8 → 29**.
- Separate foot components: **2 → 4**.
- Raised horn-tip components: **0 → 2**.
- Open belly between the legs: **false → true**.

The initial test run was **1 pass, 2 fail**: the silhouette and separate head/tail
checks failed; unchanged Sea dimensions passed. The final run is **3 pass, 0 fail**.
These are CPU geometry measurements, not claims about visible phone pixels.

The Sea still uses its unchanged ten-across/five-high/thirty-around builder
inputs, scale and lift. Its adapted local envelope remains x=-5.5…5.5,
y=1.75…6.5, z=-5.5…5.25 cubits; the existing flared lip and quarter-cubit strips
account for this envelope. In the world it remains x=42.5…53.5,
y=2.75…7.5, z=18.5…29.25. Water geometry is unchanged. The new tests pin these
existing bounds and compare the scene's Sea prefix and water with/without oxen.

At the retained 2.6x ox scale, backs reach 2.756 cubits and contact the bowl's
2.75-cubit underside (0.006-cubit overlap), checked for all twelve meshes. The
furthest muzzle reaches 6.998 cubits from the centre along its facing, inside
the unchanged seven-cubit half-width of `SEA`. The full temple's existing budget
test reports **9,729 boxes / 96,504 conservative triangles**, below 120,000.

Assumption: anatomy and spacing are illustrative, since no ox proportions are
measured in the supplied data. The existing Sea measurements, centre, lift,
water and camera framing take precedence; the animal proportions fit them.

## Commands and results

- `node --test tests/games/temple-oxen.test.ts` — baseline **1 pass, 2 fail**;
  after replacement **3 pass, 0 fail**, including the later contact/exposure
  assertions. Exit 0 on the final run.
- `npx tsc --noEmit -p .` — **PASS**, exit 0; also rerun after the final code/test
  changes, exit 0.
- `npm run test:games` — **127 pass, 0 fail**, exit 0; rerun after the final
  code/test changes with the same result. Includes the previous Look-round
  temple framing check over all moments and quest ends at eight viewport sizes,
  the pillar-shaft regression, protected-builder checks, geometry budgets and
  the GLSL reserved-identifier check.
- `node --test tests/gallery/tabernacle-game.test.ts tests/games/p2b-scene.test.ts`
  — **12 pass, 0 fail**, exit 0. Repeats P2c's recorded earlier regression check.

`npm run build` was not run; no commit is being made. No git mutation, release,
version change, upload or deployment was performed.

## Supervisor visual check still required

Capture the actual s5.2 quest/reveal and oxen moment at **375×812, 768×1024 and
1440×900**, in English and Chinese (and the other game locales for the full
games acceptance matrix). Use normal game framing, not only the lab close-up.
Compare with `shots-p2c-look/closeups/oxen.png`: confirm the near-side animals
read as individual oxen, horn/head silhouettes stand clear of the basin,
legs remain visible below it and the tail reads at normal phone distance.
Review the four directions during the moment. Screenshot legibility, occlusion
and rendered performance remain unverified here.
