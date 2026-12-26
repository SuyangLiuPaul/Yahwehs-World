# Walks part B — what to wire after merging with part A

2026-11-22 · temple, palace, Nehemiah (`feat/walks-b`). Written against part A's
`docs/design/walks-systems-api.md` (feat/walks-a 75cf95c) and its stage (8beaa11). Part B did not edit any shared
file; where a shared hook was needed it kept a thin local stand-in, listed here with what replaces it.

## 1 · Adopt the stage in the three mains (one-screen adoption, API §0)

`temple-main.ts`, `palace-main.ts`, `nehemiah-main.ts` still build their own renderer / sky / fog / hemisphere / sun /
GTAO composer. Replace with `createStage({ canvas, walk })` exactly as API §0. Specifics:

| walk | `stage.addStatic` | `stage.addDynamic` | zones (§3) | notes |
|---|---|---|---|---|
| temple | `built.group` after `batchStatic` (already batched inside `buildTemple`) | the `RobedCrowd` (`group` child named "Robed figures…"), the sea's oxen `InstancedMesh` | court ev 0; porch −0.6; hekhal −1.6 fog:false; oracle −2.2 fog:false | stop 12 path/caption unchanged |
| palace | `palace.group` minus `dynamicGroup`'s crowd | `buildPalaceLife().crowd` | court 0; cedar hall −1.4 fog:false; throne hall −1.7 fog:false | the old golden cones and the throne shaft are gone: use `addShafts` from the real south window openings (36 per rank × 3 ranks, `palace.ts` window loop) and the hall's clerestory |
| Nehemiah | `nehemiah.group` | `works.crowds.*` | outdoor 0; gate passages −0.6; Zerubbabel hekhal −1.6 fog:false | `variant: 'dedication'` ↔ `setWalkState` (below) |

## 2 · Local stand-ins to replace

| stand-in (B) | file | replace with (A) |
|---|---|---|
| `applyStateLight(state, sun, hemi, scene)` + `STATE_LIGHT` table (bearing/elevation/colour per state, §2.1) | `nehemiah-states.ts` | `stage.setVariant(state === 'dedication' ? 'dedication' : null)`; copy the two `STATE_LIGHT` entries into `LOOKS.nehemiah` / its `dedication` variant if A's numbers differ (B: building 120°/34°, dedication 250°/24°) |
| sun direction set by hand for late afternoon (235°/30°) | `palace-main.ts` | `LOOKS.palace` |
| state dissolve via `#view-transition` opacity, and the `#state-toggle` button in `nehemiah.html` | `nehemiah-main.ts` | `installTourUi`'s state toggle in the quiet row; keep `STATE_OF_STOP(i)` (stops 1–6 Building, 7–14 Dedication) |
| procedural surfaces: `masonryMaterial` (sawn / mended, world-space coursing, soot, dirt band, streaks), `timberMaterial`, `plasterMaterial`, `roughStoneMaterial` | `jerusalem-masonry.ts`, `jerusalem-surfaces.ts` | keep them (they carry the coursing/old-new/soot logic the library does not have); when `libraryMaterial('limestone-ashlar')` etc. land, feed its maps in as the base texture for micro-detail — the masonry shader multiplies `diffuseColor`, so a `map` composes. `applyWear` will add its own grime band: set `userData.noWear = true` on masonry materials or drop B's dirt band, not both |
| ground material `jerusalemGroundMaterial` (vertex albedo + world-scale detail + bedding bands) | `jerusalem-terrain.ts` | keep; height fog is patched by the stage |
| far horizon: an outer ring of the same hills to ~1.6 km | `buildJerusalemOuterRing` | `addFarLayers(stage, { height: (x, z) => localNatural(FRAME, x / c, z / c) * c, ranges: [500, 1000, 2000, 4000] })` per walk (FRAME = `TEMPLE_FRAME` / `PALACE_FRAME` / Nehemiah's identity), then drop the outer ring |
| fires/smoke: Nehemiah's altar sprites and tower braziers, temple altar | `nehemiah.ts`, `temple.ts` | `addFire` / `addSmoke` at the same positions (Nehemiah altar (164, 250) c; Hananel and Furnaces tower tops; lime-pit smoke at the 14 stations: positions in `nehemiah-works.ts` `stations`) |
| motes / dust | none yet | `addMotes`: Building dust boxes at the 14 stations; cedar hall `dust` in the window shafts; temple porch shaft |
| birds | none yet | `addBirds` swallows over Nehemiah's walls (both states) and the palace court; doves on the temple court wall |
| ambient animals | none yet | `addIdleAnimals('qt-donkey')` by Nehemiah's Valley Gate and the palace south approach; sheep at the Sheep Gate (stop 2 foreground) |
| sound | none | `installSound` beds per spec §2.13 (temple, palace, Nehemiah building + dedication) |
| capture | `scripts/capture-walks-b-shots.mjs` (no `shot=1`; near-identical, not pixel-identical) | A's `scripts/capture-walk-review.mjs` once the mains are on the stage |

## 3 · Bake readiness (owner addendum #1)

All static architecture of the three walks is batched per material by `batchStatic` (craft.ts) into plain
position/normal/uv meshes — exactly what A's lightmap packer (`render/lightmap.ts`, run inside `addStatic`) takes. B
writes no UV2 itself (the packer generates it deterministically; nothing ships). Two things to know:

- The masonry materials use the **uv** channel for per-vertex data (height above ground, wall height, soot) — not for
  textures. The packer writes **uv1/uv2**, so there is no clash; do not let `applyWear` or the library overwrite `uv`.
- Instanced content (houses, scaffolds, rubble, merlons, trees, figures, throne lions, oxen) is not lightmapped; it
  takes GTAO/AO-from-bake. Nehemiah's state props are small and left out of the bake, as spec §5.3 says.

Run `node scripts/bake-walk.mjs --walk <temple|palace|nehemiah>` (Nehemiah twice: `--variant dedication`).

## 4 · Requests for A's API §9

1. `addStatic(root, { tint: false })` must not re-tint B's procedural masonry (it is already inside the palette).
2. Variant switch hook: `stage.onVariant(fn)` so Nehemiah can swap its props in the same frame as the light.
3. A `zone` field on `Stop` — B's recomposed stops would name: temple 7–12 `hekhal`/`oracle`; palace 4–7 `hall`,
   9–11 `throne`; Nehemiah 14 none (outdoor).
