# Walks — shared systems API (part A owns these files)

2026-11-22 · for `docs/design/walks-world-class-spec-2026-11-22.md` §2 and the owner's addendum (baked GI, physical
sky, volumetric light, wear masks, cinematic camera, crowd variation). Part A (tabernacle, ark) owns every file named
here; part B (temple, palace, Nehemiah) adopts them with a few lines and does not edit them. If B needs a change, B
writes the request at the end of this file (section 9) in B's own clone and the main session carries it over.

Status of each piece is kept in the table at the end of this file; anything marked *planned* is not in the tree yet.

## 0 · The one-screen adoption

```ts
import { createStage } from './render/stage.ts';
import { installTourUi } from './ui/tour-ui.ts';

const stage = createStage({ canvas, walk: 'temple' });        // renderer, sky, sun, IBL, shadows, fog, post, tier
const { scene, camera, renderer } = stage;                    // use these instead of your own
const built = buildTemple(CUBIT);
stage.addStatic(built.group);                                  // shadows + wear + lightmap (if a bake exists) + tint
stage.setZones([                                               // exposure / fog zones (§3)
  { name: 'court', ev: 0 },
  { name: 'porch', ev: -0.6, test: (p) => inPorch(p) },
  { name: 'hekhal', ev: -1.6, fog: false, test: (p) => inHekhal(p) },
]);
const ui = installTourUi({ stage, walk: 'temple', stops: TEMPLE_TOUR });  // title cards, one prompt, idle fade, sound row
tour.onStop = (stop, i, n) => { ui.stop(stop, i, n); /* your caption code */ };

renderer.setAnimationLoop(() => {
  const dt = stage.clock();                 // frozen in shot mode
  /* tour / walker / your update(dt) */
  stage.render(dt);                         // replaces composer.render()
});
```

Delete from the walk's main: `new THREE.WebGLRenderer`, tone mapping, `desertSky()`/`scene.background`, the PMREM,
`THREE.Fog`, the `DirectionalLight` and `HemisphereLight`, `RectAreaLight` fills, `EffectComposer`/`GTAOPass`/
`OutputPass`, the `fit()` resize code (the stage owns resize; register extra work with `stage.onResize`), and the
camera FOV rule (the stage applies §2.10: 50° exterior / 56° interior landscape, 44° horizontal in portrait).

## 1 · `src/walk/render/stage.ts` — `createStage(opts): Stage`

| opt | type | meaning |
|---|---|---|
| `canvas` | `HTMLCanvasElement` | the walk's `#stage` |
| `walk` | `WalkId` | `'tabernacle' \| 'temple' \| 'ark' \| 'palace' \| 'nehemiah'` — picks the look (`LOOKS[walk]`) |
| `look?` | `Partial<Look>` | override any field of the look (sun, fog, grade, palette) |
| `variant?` | `string` | a named variant of the look: `'storm'` (ark), `'dedication'` (Nehemiah) |
| `extent?` | number, m | radius of the built site, for shadow cascade far split and far cards (default from look) |

`Stage` members:

- `scene`, `camera` (PerspectiveCamera, near 0.04, far from look), `renderer`, `sun` (the one DirectionalLight — do not
  add others), `tier` (`'phone' | 'tablet' | 'desktop'`, see §6), `look` (the resolved Look).
- `addStatic(root, { lightmap?: boolean = true, wear?: boolean = true, tint?: boolean = true })` — everything that never
  moves. Casts/receives shadows (respecting `userData.noCast`), gets the wear patch (§4), is entered for the bake
  (§5). Call it **before** `stage.ready` resolves; call `batchStatic` (craft.ts) first if the walk batches.
- `addDynamic(root)` — moving things (cloth, figures, animals). Shadows only; they flag the near cascade dirty while
  inside it.
- `setZones(zones: Zone[])`, `setZone(name)` (forces one, e.g. at a tour cut), `zone` (current name). Zone =
  `{ name, ev, fog?: boolean = true, test?: (p: THREE.Vector3) => boolean }`; the first zone whose `test` passes wins,
  a zone without `test` is the default. Exposure eases 1.2 s in / 0.8 s out (§2.1).
- `setVariant(name | null)` — swaps sky, sun, fog, grade, wetness (ark storm; Nehemiah dedication).
- `render(dt)` — shadows (cached), scene, post. `clock()` returns dt (0.1 s cap; fixed 1/60 in shot mode).
- `onFrame(fn: (dt, t) => void)` — per-frame hook for systems (motes, life, smoke) that the stage drives.
- `onResize(fn)`; `markShadowsDirty()` after you change static geometry.
- `ready: Promise<void>` — sky, env, far cards, lightmap (or its fallback) done. Await it with your own `ready`.
- `shot` — true when the URL has `shot=1` (review captures): seeded randomness, time frozen at 2.0 s after arrival,
  exposure settled. `window.__stage` exposes `{ ready, shotAt(t), settle(), stage }` for the capture script.
- `arrival(k)` — the tour's arrival progress 0..1 for the cinematic camera (§7); call from `tour.update` users.

## 2 · Looks — `src/walk/render/looks.ts`

`LOOKS[walk]` holds, per spec §2.0/§2.1 tables: `palette` (six sRGB swatches + accent), `sun: { elevation, azimuth,
color, intensity }`, `env: { intensity }`, `fog: { density, halfHeight, dust? }`, `grade: { slope, shadowTint,
highlightTint, saturation, vignette }`, `exposure` (base EV), `variants`. Azimuth is the compass bearing the light comes
**from**; world axes are the walks' own: +x east, +z north. B's looks (temple, palace, Nehemiah building/dedication)
are filled from the spec tables already; tune them in your walk with `look:` overrides first and send the numbers back.

## 3 · Light, sky, shadows, fog, post (all inside the stage — nothing to call)

- **Sky**: a physical (Preetham) sky for the walk's sun, rendered at load to the visible dome and to the IBL (the sun
  disc is clamped out of the lighting copy). Zero shipped bytes. Phone dome 1024², others 2048² cube faces.
- **Sun**: one DirectionalLight, no hemisphere/ambient. **Tone mapping AgX**, then the grade (contrast about 0.18,
  shadow/highlight tints, saturation), vignette (8 % outdoor / 14 % in zones with `fog:false`) and 1/255 dither, in
  one final pass. Bloom threshold 1.3 scene-linear (only flames, sun disc, sun glints).
- **Shadows**: cascaded (desktop/tablet 3 × 2048², phone 2 × 1024²), cached: re-rendered only when the camera moved
  > 0.5 m / turned > 3°, or a dynamic caster is inside the near cascade. No `normalBias` hacks.
- **Fog**: height fog patched into every standard material, `exp(-(d·ρ)²)` with altitude falloff, cool shadow-side to
  warm sun-side tint; off in zones with `fog:false`. The sky dome does not take it.
- **MSAA 4×** on an HDR half-float target; GTAO half-res on desktop/tablet only.

## 4 · Materials — `src/walk/render/wear.ts`, `src/walk/library/*`

- `applyWear(material, opts?)` (done by `addStatic`): grime band at the ground line (0.4 m, darker, rougher), dust on
  up-facing surfaces (roughness +0.15, slight lighten), edge/cavity darkening from the bake's AO, per-object value
  jitter ±4 % (seeded from world position, so no two boards or stones match). Opt out with `userData.noWear`.
- `library/materials.ts`: `libraryMaterial(id, { repeatMetres })` returns a `MeshStandardMaterial` with the CC0 set from
  `public/walks/tex/<id>/` (color / normal / roughness-metal, webp), procedural placeholder until loaded. Ids: the
  `tex-*` sets of `cl-world-assets` (`limestone-ashlar`, `cedar-wood`, `gold-hammered`, `bronze`, `linen-cloth`, …).
- `library/assets.ts`: `loadAsset(id, { walk })` loads a CC0 model from `public/walks/assets/<id>.glb` (meshopt), tinted
  to the walk's palette (§2.0 conformance table in `render/tint.ts`, keyed by asset id × walk) and de-lit at 30 %.
  Every asset is credited in the app's credits; do not load one that is not listed there.

## 5 · The bake pipeline — path-traced GI and AO (owner's addendum #1)

What it is: Blender Cycles bakes **sky light + all bounce + sun bounce (no direct sun)** and **AO** for every static
mesh of a walk into two atlases; at runtime the stage adds only the live sun and its shadows, and the IBL diffuse term
is zeroed on lightmapped surfaces (specular kept) so nothing is lit twice.

How it works:
1. `stage.addStatic(group)` runs the deterministic lightmap-UV packer (`render/lightmap.ts`) on every static,
   non-instanced, standard-material mesh: triangles are grouped into charts by dominant axis and connectivity,
   projected in metres, shelf-packed into one 2048² atlas. Charts under 0.25 m² share six per-direction neutral blocks.
   The same code runs in the app and in the export, so no UVs ship — only the two textures and a manifest
   (vertex count + hash per mesh). If the generated geometry does not match the manifest, the walk logs it and renders
   without the lightmap (GTAO fallback) — never with a mismatched one.
2. **Run it** (dev machine, Blender 4.x at `/Applications/Blender.app`):

   ```sh
   VITE_SURFACE=gallery npx vite --port 5391 &      # any free port, never 8123
   node scripts/bake-walk.mjs --walk temple --url http://127.0.0.1:5391 [--samples 256] [--variant dedication]
   ```

   It opens `temple.html?bake=export`, which writes `bake/temple/scene.glb` (UV2 + library albedos) and
   `bake/temple/sky.hdr` (the walk's own physical sky, sun disc removed) and `manifest.json` (sun vector, intensities);
   then runs `Blender -b -P tools/bake/bake_walk.py -- bake/temple`; then encodes the results into
   `public/walks/bake/temple/{light.webp, ao.webp, light-1k.webp, ao-1k.webp, manifest.json}`. `bake/` is a work dir
   (gitignored); commit only `public/walks/bake/<walk>/`.
3. Re-run whenever the walk's static geometry changes (the app refuses a stale bake, so a forgotten re-bake shows as
   the fallback, not as wrong light — the console says `lightmap: manifest mismatch`).

Interiors: put lamps/fires in via `addFire`/`addLamp` (§6), never as baked lights — the bake has no local lights, so a
room is dark where no daylight reaches, as the spec requires.

## 6 · Atmosphere, life, sound — `render/atmosphere.ts`, `render/life.ts`, `ui/sound.ts`

```ts
addFire(stage, { position, size: 0.6, light: true })   // flicker 7+11 Hz, emissive above bloom, embers; phone ≤ 2 lights
addLamp(stage, { position, intensity })                  // oil lamp flame + one shadowless point light (2000 K)
addSmoke(stage, { position, height: 15, puffs: 20 })     // soft billboards, back-lit by the sun, shears with height
addMotes(stage, { box: THREE.Box3, kind: 'dust' | 'chaff' | 'midges' | 'incense', count })
addShafts(stage, { opening: THREE.Vector3[4], length })  // volumetric shaft extruded from a REAL opening along the sun
addFarLayers(stage, { height: (x, z) => y, ranges: [500, 1000, 2000, 4000] })  // baked silhouette cards
addBirds(stage, { kind: 'dove' | 'raven' | 'swallow', count, center, radius, height })   // never within 20 m of camera
addIdleAnimals(stage, { asset: 'qt-donkey', spots: [...], clips: ['Idle', 'Eating'] })   // seeded 4–15 s dwell
installSound({ walk, bed: '/walks/sound/temple.m4a', sources: [{ url, position, radius }] }) // off by default
```

Seeded: all of these use `stage.rng(name)` so a shot is repeatable.

## 7 · Tour UI and camera — `ui/tour-ui.ts`, tour.ts additions

- `installTourUi({ stage, walk, stops })` → `{ stop(stop, i, n), prompt(kind), start() }`. Title card per stop (display
  serif, lower-left third, 0.6 s in / 3.5 s hold), from the stop's text before " — " / " · " (or `stop.title` if set),
  verse reference beneath in italic; one prompt at a time in small caps; all chrome but the caption fades after 2.5 s
  idle and returns on any input; Measures / Evidence / Sound / state toggles in one quiet row. The walk's start card is
  the walk name plus the look's time-of-day line. All strings en / zh-Hans / zh-Hant / ru.
- `Stop` gains optional `zone?: string` (hold this exposure zone while at the stop — call `stage.setZone(stop.zone ?? null)` in
  `tour.onStop`, and `stage.setZone(null)` when the tour ends) and `title?` (title-card place line when the caption's first
  clause will not do).
- **Already live for every walk using `Tour`:** a 0.22 m lateral drift during each dwell (`tour.drift`, 0 turns it off;
  never on `cut` stops). `tour.handheld = stage.tier !== 'phone' && !stage.shot` adds the breath.
- Tour motion: Catmull-Rom through `via` points, eased; yaw ≤ 25°/s; dwell drift 0.15–0.3 m; a subtle handheld
  breathing (≤ 0.15° at 0.2 Hz, off on phone and in shot mode); on desktop/tablet a short depth-of-field settle on
  arrival that is fully gone before the dwell's still frame (spec §2.9 forbids DOF on a tour stop's still; the owner
  asked for it on the arrival move, so it lives only in the last 0.8 s of travel).

## 8 · Quality tiers — `src/walk/quality.ts`

`TIER` is read once: `?tier=phone|tablet|desktop` forces it (review captures). `QUALITY` keeps its old fields for
walks that have not moved yet, plus: `cascades`, `shadowSize`, `gtao`, `bloomScale`, `dynamicDpr {min,max,start}`,
`maxPointLights`, `groundCoverRadius`, `domeSize`, `lightmapSize`. Phone pixel ratio is dynamic 1.25–2.0 (−0.125 when
the 30-frame mean > 15 ms, +0.125 when < 11 ms for 120 frames); off in shot mode (locked 1.75).

## 9 · Requests from part B

(append here)

## Status

| piece | file | status |
|---|---|---|
| capture script | `scripts/capture-walk-review.mjs`, `scripts/walk-sheet.sh` | done |
| stage (renderer, sky, IBL solved to 4–6:1, sun, cascaded cached shadows, height fog, AgX/grade/vignette/dither, MSAA, bloom, GTAO, zones, FOV rule, dynamic DPR, shot mode) | `render/stage.ts`, `sky.ts`, `shadows.ts`, `post.ts`, `chunks.ts`, `looks.ts` | done (tabernacle, ark) |
| world-space PBR library, palette conformance (`albedo:` moves a texture's mean onto a swatch) | `library/materials.ts` | done; textures in `public/walks/tex/` (all 18 CC0 sets) |
| wear patch (`defines.USE_WEAR`, set by `addStatic`), seams (`USE_SEAMS`, `SEAM_AXIS`, `SEAM_PITCH`, `SEAM_WIDTH`), stitched hides (`USE_SKINS`, `SKIN_SIZE`), cloth translucency (`USE_TRANSLUCENCY`, `TRANSLUCENCY`), cloth sway (`USE_SWAY`, `SWAY_AMP`, `SWAY_PHASE`, geometry attribute `aSway`) | `render/chunks.ts` | done |
| terrain kits: shared ground mesh/material; Sinai plain; river plain | `terrain/ground.ts`, `sinai.ts`, `riverplain.ts` | done |
| Jerusalem hills kit (shared height = Nehemiah's `naturalCubits` + slope-gated limestone ledges + Kidron/City of David terraces; terra rossa / outcrop ground; far cards) | `terrain/jerusalem.ts` | done, not yet used by a walk — see note below |
| far cards baked at load | `render/farcards.ts` | done |
| bake pipeline (lightmap UV packer, planar ground bake, export, Blender, encode) | `render/lightmap.ts`, `scripts/bake-walk.mjs`, `tools/bake/bake_walk.py` | done; tabernacle baked (2 min CPU at 160 samples) |
| fire, lamp, smoke, motes, shafts | `render/atmosphere.ts` | done |
| birds, idle animals, model conformance | `render/life.ts` | done |
| tour UI: title cards, prompt, idle fade, Sound | `ui/tour-ui.ts`, `ui/sound.ts`, `style.css` | done |
| CC0 sound beds for all five walks (+ fire, mallet, rain) | `public/walks/sound/*.m4a`, `SOURCES.json` | done |
| CC0 models (rocks, stumps, fire pit, bucket, shrubs, sheep, donkey, ox, stag) | `public/walks/assets/*.glb` | copied; load with `render/life.ts` `loadModel` / `addAnimals` |
| trees (3 broadleaf forms + impostors) | `library/trees.ts` | done (ark); olive/fig/palm for Jerusalem not done |

### Notes for part B

- Jerusalem: `buildJerusalem(stage, { cubit, origin: [x, z] /* your (0,0) in Nehemiah's cubit frame */, level: (x, z) => metres | null })`
  returns `{ height, natural }` for your Walker floor. `jerusalemCubits` is byte-for-byte Nehemiah's `naturalCubits`;
  switch nehemiah.ts to import it so the three walks share one source. Olive/fig/palm trees are not in the library yet.

- Bake: GPU (Metal) Cycles crashes headless on this Mac (shader-archive write); run with `BAKE_DEVICE=CPU` — a whole
  walk bakes in a few minutes at 160 samples. `node scripts/bake-walk.mjs --walk <walk> --url http://127.0.0.1:PORT
  --samples 160`. The page must call `stage.addStatic(...)` on everything static **and** `await stage.useBake()` after its
  own `ready` (see `src/walk/main.ts`, `sceneReady`). Interior rooms with metal: capture the room probe after
  `useBake()` so it sees the baked room.
- A ground mesh gets the planar bake if it carries `userData.lightmapPlanar = { x0, z0, size }` and is passed to
  `addStatic` (the Sinai kit does this; copy it for your terrain).
- Zones: interiors should set `fog: false` and `env: 0.15` (the IBL multiplier for anything the bake does not cover).
- Everything static that should be lightmapped must be a plain `Mesh` with a `MeshStandardMaterial`; instanced meshes
  are occluders in the bake but are not lightmapped (they keep the IBL + GTAO).
