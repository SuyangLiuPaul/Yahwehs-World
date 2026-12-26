# Yahweh's World 1.0.0 — three Bible building games: design spec

Author: Fable (design lead), 2026-11-25. Status: proposal for Opus to argue against and the lead to rule on. Implementer: Codex, in parallel agents.
Repo: `/Volumes/androidbuild/cl-world-rc`. Everything below was checked against that tree at commit `649435f`.

**The three games:** *Noah's Ark* (Genesis 6–9), *The Tabernacle* (Exodus 25–40), *Solomon's Temple* (1 Kings 5–8, 2 Chronicles 3–5). In each, the player reads a verse, then builds what the verse measures, on a cubit grid, in the text's own order. The game never asks for anything the text does not say; where the text is silent the player chooses and the game says so.

---

## 0. Decisions at a glance

| # | Decision |
|---|---|
| D1 | **Art: pixel-3D diorama.** Real 3D built in code from cubits, drawn to a low-resolution target and scaled up with nearest-neighbour. A **Smooth** look (same scene at native resolution) is a settings switch, so the owner can compare both on his own phone. |
| D2 | **The realistic 3D is not replaced; it is the reward.** Every finish screen and every Learn view opens the matching walk ("Walk inside the one you built"). |
| D3 | **The player places parts, not blocks.** A part is a measured thing (a board, a deck, a pillar, the Sea). No free-form voxel editing. |
| D4 | **No economy.** Materials are gathered by tapping; they never run out and nothing is bought. The mock-ups' wood/stone/wheat counters are dropped. |
| D5 | **Scripture text is never typed by anyone.** Quest data holds references only. A build script copies the verse text out of the shipped editions; a test compares the copies with the source. |
| D6 | **Build order follows the text.** Ark: Gen 6:14–16 then 6:19–7:16. Tabernacle: the order Moses raised it, Exod 40:17–33 (not the mock-up's court-first order). Temple: 1 Kgs 6 then 7 then 8. |
| D7 | **Nothing is drawn for Yahweh's presence.** No cloud, glow, beam or light in either Most Holy Place. Exod 40:34 and 1 Kgs 8:10–11 are offered as "read on" links, not staged. |
| D8 | **No banners with emblems.** The mock-ups' dove and eagle banners have no source and are dropped. |
| D9 | **Pages are flat:** `game-ark.html`, `game-tabernacle.html`, `game-temple.html`, like every other page in the repo. No `games/` subfolder (it would break the page system's root-relative assumptions for no gain). |
| D10 | **Added store-bundle size: target ≤ 700 KiB, hard cap 1.0 MiB**, leaving ≥ 0.5 MiB of the 1.5 MiB that is free. |

---

## 1. Art direction

### 1.1 The choice and why

**Pixel-3D, with voxel-and-box architecture and low-polygon furnishings.**

- **Owner's taste.** He proposed pixel art and sent three blocky mock-ups. He also said our 3D might beat it. Both are honoured: the game is pixel; the walk it links to is our realistic 3D of the same building at the same measurements. The Smooth switch (D1) lets him judge the game's own scene both ways without a second build.
- **Honesty.** `src/voxel/grid.ts` already states the case: Scripture measures in cubits and draws nothing, so a block claims a count and not a look. A pixel diorama makes no claim about wood grain or faces.
- **Phone performance.** At 4× upscale the fragment load is one sixteenth of native. There are no dynamic lights, shadow maps, textures or bloom.
- **Bundle.** Zero image assets. The only new binary is one packed animal file (§5.6).
- **Existing work.** `src/voxel/` (5,800 lines: cubit grid, box-list creatures, props, terrain, deterministic scatter) is a lab that the gallery build does not ship. The games reuse its data and authoring conventions.

Not chosen: the walks' realistic renderer as the game view. It needs the material library, bakes and textures (tens of MiB already counted in the 125 MiB), runs at 30–60 fps only with care on phones, and a top-down building game gains nothing from PBR.

### 1.2 Resolution and upscale

- Internal render size = device pixels ÷ `k`, where `k = max(2, floor(shortSideDevicePx / T))` and `T` is 260 (phone), 300 (tablet), 360 (desktop). Tier from `src/walk/quality.ts`.
  - iPhone 390 × 844 pt @3×: `k` = 4 → 293 × 633.
  - iPad 768 × 1024 pt @2×: `k` = 5 → 308 × 410.
  - Desktop 1440 × 900 @2×: `k` = 5 → 576 × 360.
- Scene → one `WebGLRenderTarget` (RGBA8, `NearestFilter`, with a `DepthTexture`) at internal size **plus a 2-texel border**. One full-screen pass writes to the canvas back buffer at internal size: it copies colour and darkens texels at depth edges by 22 % (the outline). The canvas is scaled by CSS with `image-rendering: pixelated`.
- If `DepthTexture` is unavailable, skip the outline. Never pack depth or any data into alpha (WebKit premultiplies).
- **Smooth look:** render straight to the canvas at `min(devicePixelRatio, 2)`, no outline pass, MSAA on.
- **All text and UI are DOM at native resolution.** Nothing readable is ever pixelated; CJK at 3 internal pixels is unreadable.

### 1.3 Camera

- Orthographic. Pitch 30° above the horizon, yaw 45°: ground lines run exactly 2 : 1 on screen, the classic pixel-isometric stair-step.
- Four yaws, 90° apart. Rotation is a 250 ms turn that ends on a snapped yaw (reduced motion: a cut).
- **Zoom levels are whole texels per cubit:** 1, 2, 3, 4, 6, 8. Default per game: ark 1, tabernacle 3, temple 3. Pinch and wheel move between levels and settle on one.
  - At level 1 the whole ark (300 × 50 × 30) is 247 × 150 texels: it fits a phone in portrait.
  - At level 8 a four-cubit man is 28 texels tall.
- **Whole-pixel snap + sub-pixel slide** (the UNDERSHINE method): project the camera target onto the camera's right and up axes; round each to a whole texel; render from the rounded position; shift the canvas by the remainder with a CSS `transform` (≤ 1 texel × `k`), hidden by the 2-texel border. Static geometry then never changes pixels while panning.
- Every placed part sits on the cubit grid (half-cubit where the text uses halves). Moving figures round their projected position to whole texels each frame.
- Pan is clamped to the site bounds plus 20 cubits. A "home" button returns to the stage's framing.

### 1.4 Palette and lighting

- One fixed palette of **48 colours** in `src/games/engine/palette.ts`, seeded from the names in `src/voxel/grid.ts` (`gopher`, `pitch`, `deck`, `linen`, `goatHair`, `ramRed`, `gold`, `bronze`, `silver`, `cedar`, `ashlar`, `blue`, `purple`, `scarlet`, …). Each game uses about 20. Per-game mood: ark green and timber; tabernacle sand, white linen and the three yarn colours; temple pale stone, cedar, gold and bronze.
- **No runtime lights.** Shading is baked into vertex colours when a part is meshed: top faces × 1.00, sun-side × 0.84, shade-side × 0.66, plus the corner ambient occlusion that `Grid.build` already computes, plus a ± 3 % hashed value jitter per face so large planes are not flat. Material: `MeshBasicMaterial({ vertexColors: true })`.
- **Ground shadows** are baked: for each ground cell, march toward a fixed sun direction (azimuth 135°, elevation 40°) through a height map of placed parts; shadowed cells × 0.78. Re-bake the affected rectangle when a part lands.
- Gold and bronze are flat colours with a two-texel highlight band on sun-side edges. No emissive, no bloom, no rays. Lamp and altar flames are 2–4 orange/yellow voxels that alternate two frames (static under reduced motion). **Nothing in either Most Holy Place flickers, shines or moves.**
- Water (the flood, the Sea, the basin): flat blue with a two-frame dither band. Sky: a two-colour vertical gradient in the page background behind a transparent-clearing canvas.

### 1.5 People and animals

- **Voxel figures built in code**, one block = ⅛ cubit, as `src/voxel/creatures.ts` already authors them (box lists; a man is 32 blocks tall, sizes from the register in `src/walk/figures.ts`).
- People: robe, girdle, head covering, simple face (two eye dots). Roles by colour and one prop: Noah and family (8), Moses, Aaron (in the garments of Exod 28), priests in linen, Bezalel and Oholiab, Solomon, Huram, carriers. No figure ever represents God or an angelic messenger.
- Cherubim exist only as the furnishings the text commands (mercy seat, curtains, temple walls, the two olive-wood cherubim), built from `src/structures/cherub.ts` / `temple-parts.ts` forms, as the walks already show them. Embroidered cherubim are a plain repeating motif, not a figure.
- Animals: sheep, ox, cow, ass, horse, swine, wolf, eagle from the CC0 voxelised set (`public/models/vox/*.json`, Quaternius, already in `handoff/MANIFEST-assets.md`), repacked (§5.6); goat, camel, elephant, giraffe, dove, raven hand-built from `creatures.ts`.
- Animation: pose swaps, not skeletons. Each kind has ≤ 4 poses (stand, step A, step B, carry) meshed once; one `InstancedMesh` per kind × pose. Walk speed 3 cubits/s. Figures walk on a coarse path graph; they never collide, fight or fall.

---

## 2. How play works (all three games)

### 2.1 The loop

1. **Read.** A quest opens with its scripture card: the verse, quoted exactly, in the reader's language.
2. **Do.** One of seven small actions (below), driven by the numbers in that verse.
3. **Check.** Press ✓. The game compares with the text.
   - Right: the part settles with a knock, the numbers on the card light up, the quest ticks.
   - Not yet: the part lifts back; the card highlights the phrase to re-read; one line says what differs ("The text says fifty cubits wide; yours is forty"). No score lost, no timer, no fail state.
4. After two misses **Show me** appears: it draws the ghost of the right answer for the player to copy. Using it costs nothing but one optional achievement.
5. A stage ends with a 3-second pull-back of the camera and the next stage's first card.

### 2.2 The seven actions

| Id | Action | Input | Checked against |
|---|---|---|---|
| `measure` | Set length, breadth, height with three steppers (or drag the ghost's handles). The ghost resizes live, with a cubit rod along each edge. | steppers, drag | exact numbers from the verse |
| `place` | Drag a finished part to its place; it snaps to the grid. | drag, arrows | a zone rule: "north side", "between the tent and the altar", "under the wings" |
| `count` | Place one or two by hand, then choose how many; the run fills in with a counted animation (1, 2, 3 … 20). | stepper | the stated count |
| `order` | Stack layers in order. | drag to reorder a list | the stated sequence |
| `gather` | Tap sources in the scene (timber piles, people bringing gifts, animals in pairs). | tap | completes when the stated set is in; cannot fail |
| `orient` | Turn a part or a group to face a direction. | rotate button, R | stated facing |
| `choose` | Pick the material or the kind from three or four tiles. | tap | stated material |

Rules that apply to all:

- **Stated vs chosen.** If the text gives a number, only that number passes. If the text is silent (where the door sits along the ark, how the rooms divide), any placement inside the allowed zone passes and the part is tagged **"your choice — the text does not say"** on its info chip. Content tables mark these `interp`.
- **Repetition is never grind.** No quest asks for more than six hand placements; `count` does the rest.
- **Undo** steps back within the current quest. Finished quests are fixed (they are the text).
- **Assist mode** (settings): every action is completable from DOM controls alone. `place` offers a list of named zones ("north side of the Holy Place"). This is also the VoiceOver and keyboard path.
- Mallet and saw sounds play at the ark and the tabernacle; **at the temple site they are silent** and a card explains why (1 Kgs 6:7).

### 2.3 Length

Each game has 7 stages and 22–27 quests at about one minute each: 25–35 minutes, with the finale under two minutes and skippable. Progress saves after every quest.

### 2.4 Per-game summary

**Noah's Ark** — build the box Genesis measures: footprint 300 × 50, height 30, three decks, rooms, a door in the side, the roof with its one-cubit opening, pitch inside and out; store food; bring the creatures in by pairs and the clean by sevens; the eight enter. The player does **not** close the door: it closes on its own, with no hand and no effect, under the card Gen 7:16. Finale: rain, the ark lifts, rests on the mountains of Ararat, raven and dove (the player releases the dove; it returns with an olive leaf), everyone comes out, Noah's altar, and a flat seven-band bow in the cloud. The flood is shown only as rising water around the ark; no people or animals are shown outside it once the rain starts.

**The Tabernacle** — receive the freewill offering until the people must be told to stop; raise the boards on their silver sockets; lay the four coverings in order; set the ark of the Testimony and hang the veil; table north, lampstand south, incense altar before the veil; the door screen; the bronze altar and the basin; the court of 100 × 50 on sixty pillars with its gate to the east; Aaron's garments and the oil for the lamp. Finale: "So Moses finished the work"; the camp's tents stand around on four sides; the camera circles once and never enters the Most Holy Place.

**Solomon's Temple** — cedar rafts from Lebanon and stone dressed at the quarry; the house 60 × 20 × 30, the porch, three storeys of side chambers 5, 6 and 7 wide; cedar lining, the inner sanctuary of 20 × 20 × 20, the gold; two olive-wood cherubim ten cubits high; the inner court; Jachin on the right and Boaz on the left; the Sea on twelve oxen at the south-east; ten stands and basins; golden altar, tables and ten lampstands; then the priests carry the ark to its place under the wings. Finale: Solomon's prayer, 1 Kgs 8:27; the people go home glad, 8:66.

**Readings toggle (temple only).** A "Readings" button draws wire ghosts for the numbers the witnesses give differently: porch height (not given in Kings; 2 Chr 3:4 is printed *120* in 和合本雅伟版 and the Synodal, *twenty* in BSB), pillar height 18 (1 Kgs 7:15) vs 35 (2 Chr 3:15), pomegranates 200 vs 100. The built model follows the walk (`src/walk/temple.ts`): porch at the house's 30 (interp), pillars 18, pomegranates 200. This replaces the mock-up's "20 / 120 porch variant" switch with something that says where each number comes from.

---

## 3. Shared framework

### 3.1 Scripture card

- Shows: the verse text; the reference in the reader's language (`refText` conventions of `src/gallery/data.ts`); the edition's short name; a **Read** button → `/bible.html#ref=<Book>%20<c>:<v>`.
- Text source: `public/data/games/<game>.cards.json`, generated by `scripts/build-game-cards.mjs` from `public/data/reader/text/{bsb-yhwh,cuvs-yhwh,cuvs-yhwh-tr,rst-yhwh}/<book>.json` (the locale defaults in `src/gallery/editions.ts`). zh-Hant scripture comes from the shipped `cuvs-yhwh-tr` edition, not from the converter.
- Rendering goes through `tokenize` / `tokensToHtml` in `src/reader/text.ts`, so `<note:…>` footnotes and bracketed words appear exactly as they do in the reader.
- Numbers in the verse that the quest checks are wrapped in `<mark>` by character ranges stored in the cards file (found at build time by per-language patterns listed in the quest data; a missing match fails the build).
- Collapsed: two lines + reference. Expanded: full text, serif display face, on parchment (light) or navy (dark).
- A card never contains our words. Our words (quest titles, hints, "your choice" notes) sit outside the card frame, in the UI face.

### 3.2 Quest list

Stage name, quests with tick boxes and counts ("Pillars 20 / 60"), the current quest highlighted. Tapping a finished quest re-opens its card and frames its part. It is a real `<ol>` for assistive tech.

### 3.3 Build palette

A tray of the parts the current quest needs (usually one to four tiles, each ≥ 64 pt with a pixel icon rendered once from the part's own mesh, and its name). During `measure` the tray becomes three steppers (− value +, 44 pt buttons, hold to repeat, value typed on desktop). Action bar: **Undo · Show me · ✓ Check**.

### 3.4 Camera controls

| | Pan | Zoom | Rotate | Other |
|---|---|---|---|---|
| Touch | one-finger drag on empty ground | pinch (settles on a level) | two-finger twist past 30°, or ⟲ ⟳ buttons | double-tap: frame the current quest |
| Mouse | left-drag on ground, or middle-drag | wheel | right-drag, or Q / E | double-click: frame |
| Keyboard | WASD / arrows | + / − | Q / E | R turn part · Enter check · Z undo · H show me · Esc back/close · 1–9 palette · Tab through controls |

A drag that starts on a held part moves the part; anywhere else moves the camera. On-screen ⟲ ⟳ ＋ − ⌂ buttons (44 pt) always exist; gestures are shortcuts, never the only way.

### 3.5 Achievements (12, all gentle)

Per game (×3): **Finished**; **To the cubit** (finished without Show me); **Read it all** (every card expanded once). Shared: **All three built**; **Walked inside** (opened a walk from a finish screen); **Sixty and forty-eight** (counted the court pillars and the boards without a miss). Shown as a small parchment list; no points, no streaks, no notifications.

### 3.6 Save / load

- `platform.storage` (`src/platform`), one key **`yw.games.v1`**, JSON ≤ 20 KB:
  `{ v:1, settings:{ look:'pixel'|'smooth', sound:boolean, assist:boolean, motion:'auto'|'reduced'|'full', grid:boolean }, games:{ [id]:{ stage, quest, done:string[], choices:{ [questId]:{x,z,rot,dims?} }, hints:number, cardsRead:string[], playMs, finishedAt? } }, achievements:{ [id]:number } }`
- Written after every quest and on `visibilitychange`/`pagehide`. Loading replays `done` + `choices` to rebuild the scene (no mesh is saved).
- Title screen: **Continue** / **Start again** (confirm) / **Look around** (after finishing: free camera, no quests). Unknown `v` → keep the blob under `yw.games.bak` and start clean.

### 3.7 Settings

Look (Pixel / Smooth) · Sound on/off · Assist mode · Motion (follow system / reduced / full) · Grid lines · Language (the app's own menu) · Theme (the app's own). No account, no network, no purchase surface.

### 3.8 Learn view

A sheet (`openSheet` from `src/gallery/sheet.ts`) with, for the current stage: the passage link into the reader; **Walk inside** → `/ark.html`, `/tabernacle.html`, `/temple.html`; **Measures** → the walk's `#measures=` dialog (`measuresHref` in `specs-lite.ts`); and the stage's "stated / chosen" list, written like the walks' evidence notes.

### 3.9 Entry points

- **Home** (`home.html`, `src/gallery/home.ts`): a new shelf **Build it · 动手建造 · Построй сам** directly under "Walk inside", three cards built with DOM (as `paintWalks` does). Each card: a 16 : 9 still, title, passage, and a progress line ("Stage 3 of 7" / "Finished"). The stills are **rendered at build time from the game itself** to `public/games/<id>.webp` (≤ 25 KB each). Table: `src/gallery/games.ts`, mirroring `walks.ts`.
- **Walk pages:** each of the three walks' gate gets one more `gate-back` link, "Build it yourself" → the game (added where `walkLinks` is built in `scripts/lib/vite-gallery-surface.mjs`).
- **Picture pages** whose scene belongs to one of the three walks get the same link beside the existing walk link.
- Deep link: `/game-ark.html#stage=3` opens that stage if it is unlocked.

---

## 4. UI layout

Design system: tokens from `src/tokens.css` only (`--navy`, `--surface`, `--gold`, `--ink`, `--display`, `--ui`, safe-area variables), the reading themes of `src/gallery/chrome.ts` (dark navy, light, paper/parchment), `.gx-btn` buttons, 2 px radius. Panels are parchment in light/paper and `--panel` navy in dark. Headings in `--display` (Spectral / Noto Serif SC·TC); controls in `--ui`. Every target ≥ 44 × 44 pt. All fixed chrome is inset by the safe-area variables. Contrast is checked by `scripts/audit-contrast.mjs`.

**Phone portrait (390 × 844).**
- Top bar (44 pt under the safe top): **‹ Home** at left, game title centred, quest chip "3 / 24" and ⋯ menu at right.
- Card strip under the bar: two lines + reference; tap to expand to a sheet covering the lower 60 %.
- Canvas: full bleed behind everything.
- Right edge, vertically centred: ⟲ ⟳ ＋ − ⌂ column.
- Bottom: action bar (Undo · Show me · ✓), then the palette tray (one row, horizontal scroll) above the safe bottom. Total bottom chrome ≤ 168 pt.
- Quest list and Learn open as bottom sheets.

**Phone landscape (844 × 390).**
- Left rail (max 280 pt, inside the left safe area): ‹ Home, the card (collapsible to an icon), quest chip.
- Right rail (88 pt): palette as a vertical column; camera buttons above it.
- Bottom centre: the action bar only. The canvas keeps the full height.

**iPad (768 × 1024 and landscape).** Left column 320 pt: card on top, quest list below, both always open. Palette along the bottom, 88 pt tiles. Camera buttons bottom-right. Learn is a 480 pt centred sheet.

**Desktop (≥ 1100 wide).** Top bar; left panel 340 px (card + quest list); right panel 280 px (palette, part info chip with its stated / chosen tags, steppers); action bar bottom-centre with key hints (`Enter`, `Z`, `H`); camera buttons bottom-right. Hover shows cubit coordinates.

**Always.**
- **Back is always reachable:** ‹ Home is a real `<a href="/">` in the first tab stop of every layout, never covered by a sheet (sheets stop below it), and `Esc` closes the top sheet and then offers Home.
- **Loading:** the shell's loading screen (first paint, four languages, from `build-shell.mjs`) with a **Cancel** link to Home that works before any script runs (plain anchor inside `#loading`). The game reports real steps through `loadingSteps` / `loadingStep` (data, cards, ground, parts, figures). Target ≤ 1.5 s on an A15; if a step throws, the shell's retry state shows with Home.
- **Reduced motion** (system or setting): camera cuts instead of glides; no settle bounce, confetti or water shimmer; the finales become four or five still tableaux with a **Next** button.
- **Text scale:** layouts hold at the app's largest text step (`scripts/verify-text-scale.mjs` extended to the three pages); the card scrolls rather than truncating scripture.
- Celebration is quiet: a two-note chime, a gold tick, on stage ends a 12-particle sparkle of palette squares (none under reduced motion).

---

## 5. Architecture

### 5.1 Files

```
game-ark.html · game-tabernacle.html · game-temple.html      (shell block written by scripts/build-shell.mjs)
src/gallery/games.ts            GAMES table (id, href, still, title, ref, read, walk) — mirrors walks.ts
src/games/
  main.ts                       page entry: reads data-game from <body>, boots the engine with one game module
  game.css
  engine/
    pixel.ts                    render target, outline pass, k, snap + slide, Smooth path
    camera.ts                   ortho rig, yaw steps, zoom levels, bounds, framing
    input.ts                    pointer / touch / wheel / keyboard → intents (no DOM handlers inline)
    palette.ts                  the 48 colours
    mesh.ts                     box list → vertex-coloured geometry (cull + greedy merge + AO + face shade)
    parts.ts                    Part type, registry, instancing, static batching of finished stages
    ground.ts                   ground tiles, baked shadow field, grid overlay
    figures.ts                  pose meshes, instanced walkers, path graph
    vox.ts                      decoder for public/data/games/animals.bin
    flat.ts                     adapter: a measured THREE.Group from src/structures → flat palette materials
    audio.ts                    WebAudio blips + the existing loops
  core/                         (no three.js, no DOM: unit-testable in node)
    state.ts                    the state machine (§5.3)
    quest.ts                    quest types and the seven validators
    grid.ts                     cubit grid, half-cubit snap, zones, footprints, overlap
    save.ts                     schema, migrate, replay
    achievements.ts
    refs.ts                     ref ↔ reader href, ref ↔ display text (uses src/gallery/books*.ts)
  ui/
    hud.ts · card.ts · quests.ts · palette.ts · steppers.ts · sheets.ts · title.ts · finish.ts · settings.ts
    strings.ts                  shared UI strings {en, zh, ru}
  games/
    ark/{index.ts,parts.ts,finale.ts}
    tabernacle/{index.ts,parts.ts,finale.ts}
    temple/{index.ts,parts.ts,finale.ts,readings.ts}
  data/
    ark.json · tabernacle.json · temple.json     stages and quests: ids, titles {en,zh,ru}, refs, expectations, interp notes
scripts/
  build-game-cards.mjs          editions → public/data/games/<game>.cards.json (+ mark ranges)
  build-game-animals.mjs        public/models/vox/*.json → public/data/games/animals.bin
  capture-games.mjs             Playwright: the screenshot matrix (§7) and the three Home stills
  verify-games.mjs              perf + CSP + budget checks on the built pages
tests/games/*.test.ts           node --test (§5.8); package.json: "test:games"
```

Build wiring: add the three pages to `PAGES` in `scripts/build-shell.mjs` with all four loading lines (`Laying the keel…/正在安放龙骨…/正在安放龍骨…/Закладываем ковчег…`, etc.); add `GAME_PAGES` to `scripts/lib/vite-gallery-surface.mjs` (inputs named `game-<id>`), their budgets to `scripts/check-budget.mjs`, the pages to `scripts/check-shell-csp.mjs`, and `data/games` to what the gallery publishes. Web: the three pages and `data/games/*` join the service-worker precache only after a game is first opened (same "walk-" exclusion rule), so the shell precache limit does not move.

### 5.2 Reusing the measured geometry

- **Numbers come from one place.** Each game's `parts.ts` imports its cubit figures from `src/structures/specs.ts` where a structure exists there, and otherwise declares them once with the verse beside them. A test (§5.8) asserts the games' numbers equal the walks' reported counts (`buildTabernacle().counts`: 48 boards, 96 sockets, 60 pillars; `ArkCounts`: 300 / 50 / 30, 3 decks, 1 door; `TempleCounts`).
- **Architecture** (hull, decks, boards, curtains, walls, chambers, court) is authored as box lists in cubits and meshed by `engine/mesh.ts`.
- **Furnishings reuse the measured builders:** `buildMenorah`, `buildArkChest`, `buildShowbreadTable`, `buildIncenseAltar`, `buildBronzeAltar`, `buildPillar`, `buildSea`, `buildOx`, `buildLaver`, `buildWheeledLaver`, `buildStandingCherub`. These modules import only `three`. Each gains an optional `detail: 'full' | 'game'` argument (default `'full'`, walks unchanged) that cuts radial and curve segments to ≤ 8. `engine/flat.ts` then replaces every material by a palette `MeshBasicMaterial` chosen from the source material's colour/metalness, bakes face shading into vertex colours, and merges the group into one geometry. A test pins the walk-side output (`counts` and triangle totals at `'full'`) so this cannot change a walk.
- Fallback if any builder cannot be thinned below its triangle budget: voxelise its `'full'` mesh once at load onto the ⅛-cubit grid (sampling triangle centroids), which keeps the measurements.

### 5.3 State machine (`core/state.ts`)

```
boot → loading → title → playing ⇄ paused(sheet: quests | learn | settings | achievements)
playing: brief → acting → checking → (settled → next quest | retry → acting) → stageDone → brief …
last quest → finale(step 1..n | skipped) → finished → (lookAround | home | walk)
any → error(retry | home)
```

Pure reducer: `(state, event) → state + effects[]`; effects (spawn part, play sound, save, move camera) are executed by the engine. This is what makes the whole game testable without WebGL and replayable from a save.

### 5.4 Data format (`src/games/data/<game>.json`)

```json
{ "id": "ark", "stages": [ { "id": "a2", "title": {"en":"…","zh":"…","ru":"…"},
  "quests": [ { "id": "a2.1", "mech": "measure", "part": "hull",
    "title": {"en":"…","zh":"…","ru":"…"},
    "ref": {"b":1,"c":6,"v":[15,15]},
    "expect": {"l":300,"w":50,"h":30},
    "marks": {"en":["300","50","30"],"zh":["三百","五十","三十"],"ru":["триста","пятьдесят","тридцать"]},
    "interp": [] } ] } ] }
```

`expect` shapes: `{l,w,h}` · `{count}` · `{zone}` · `{order:[…]}` · `{facing}` · `{pick}` · `{set:[…]}`. `interp` is a list of string ids resolved in `ui/strings.ts` ("position along the side is not recorded"). zh-Hant UI text comes from the app's converter (`hant()`), and `scripts/audit-zh-hant.mjs` is extended to read these files.

Instruction and feedback lines are templates per action, not per quest (three languages, in `strings.ts`), e.g. *Set the length, breadth and height the verse gives.* / 按经文所记，定出长、宽、高。 / Задайте длину, ширину и высоту, как сказано в стихе.

### 5.5 CSP and platform

Tauri CSP is `script-src 'self' 'wasm-unsafe-eval'`. The games use: no inline handlers or inline scripts (all listeners via `addEventListener`; markup built with DOM calls, as `home.ts` does); no `eval`, no `new Function`; **no WebAssembly at all**; no workers (meshing is time-sliced on the main thread, ≤ 4 ms per frame); shaders as string constants; `fetch` only to same-origin `/data/games/*` and the reused `/walks/sound/*`; no data in alpha; no `blob:` needed. `scripts/check-shell-csp.mjs` must pass on all three pages.

### 5.6 Bundle budget (uncompressed, as counted by `scripts/shell-dist.mjs`)

| Item | Budget |
|---|---|
| Game JS (three.js is already shipped for the walks; shared chunk) | ≤ 380 KiB |
| CSS | ≤ 30 KiB |
| Quest data, three games | ≤ 60 KiB |
| Scripture cards, three games × four editions | ≤ 70 KiB |
| `animals.bin`: 8 voxelised animals, 4 bytes per block (x, y, z, palette index) + header | ≤ 110 KiB |
| Three Home stills (webp) | ≤ 75 KiB |
| New audio | **0** (procedural blips; loops reuse `ark-dawn`, `ark-rain`, `mallet`, `tabernacle`, `temple`, `fire`) |
| **Total** | **≤ 725 KiB; hard cap 1,024 KiB** (enforced in `verify-games.mjs`) |

If Vite duplicates three.js into the game chunk instead of sharing it, that is a build bug to fix (manual chunk), not budget to spend.

### 5.7 Performance budgets (phone tier; A15, 60 fps)

| | Phone | Tablet / desktop |
|---|---|---|
| Draw calls per frame | ≤ 60 | ≤ 90 |
| Triangles in view | ≤ 150 k | ≤ 300 k |
| Internal render size | ≤ 0.20 MP | ≤ 0.25 MP (Smooth: DPR ≤ 2) |
| CPU per frame (script) | ≤ 6 ms | ≤ 6 ms |
| Geometry memory | ≤ 24 MB | ≤ 40 MB |
| GPU memory (targets + buffers) | ≤ 48 MB | ≤ 96 MB |
| JS heap for the page | ≤ 120 MB | ≤ 200 MB |
| Time to first interactive | ≤ 1.5 s | ≤ 1.0 s |
| Part settle (mesh + shadow re-bake) | ≤ 8 ms, sliced | same |

How: finished stages are merged into one static mesh per stage; repeated parts (boards, pillars, stands, lampstands) are `InstancedMesh`; the render loop **stops** when nothing moves (no idle redraw; resume on input or animation); figures capped at 40 on phone; in Smooth look on phone the outline pass is off and DPR is 2.

### 5.8 Test plan (`tests/games/`, same style as `tests/gallery/`)

| Test | Asserts |
|---|---|
| `games-table.test.ts` | `GAMES`, `GAME_PAGES`, the three HTML files and the Home stills agree; every game names an existing walk and a valid reader href |
| `data-shape.test.ts` | every quest has en/zh/ru titles, a known `mech`, a matching `expect` shape, a ref that exists in all four editions |
| `cards-exact.test.ts` | every string in `*.cards.json` is byte-equal to the edition file's verse(s); no card is empty |
| `cards-wording.test.ts` | no card contains `LORD`, `耶和华`, `耶和華`, `上帝`, `Господ*` (one reviewed exception, §8 Q1); every checked number is found by its `marks` pattern in each language |
| `church-wording.test.ts` (extend the existing gallery test) | all game UI strings: Yahweh / 雅伟 / 雅偉 / Яхве only; no 旧约 / 新约 / 祂; no creedal vocabulary |
| `measures.test.ts` | game expectations equal `specs.ts` and the walks' `counts` (table in §6) |
| `validators.test.ts` | each of the seven validators: accepts the stated answer, rejects ± 1 cubit, accepts any in-zone placement for `interp` parts |
| `state.test.ts` | a scripted perfect run reaches `finished` for each game; a run with misses reaches it too; Show me unlocks after two misses |
| `save.test.ts` | round-trip; replay rebuilds the same part list; unknown version is backed up; blob ≤ 20 KB |
| `grid.test.ts` | half-cubit snap, zones, overlap, footprint rotation |
| `pixel-snap.test.ts` | camera snap + remainder: remainder always in [0, 1) texel; a 1,000-step pan never moves a static point by other than whole texels |
| `no-presence.test.ts` | no part, effect or finale step is tagged for the `mostHoly` zone other than the ark, its poles, the two cherubim and the veil; the engine exports no bloom / ray / glow pass |
| `builders-unchanged.test.ts` | `detail:'full'` output of the reused builders is unchanged; `'game'` output is under its triangle cap |

Browser checks (Playwright, `scripts/verify-games.mjs` and `capture-games.mjs`): the screenshot matrix (§7), axe-core on each layout, draw calls / triangles from `renderer.info` at each stage end, a no-console-error run under the Tauri CSP header, the bundle table.

---

## 6. Content tables

Conventions. Refs are the shipped editions' own numbering (identical across the three for every verse below; verified). `interp` = the text does not record it; the game accepts any choice in the zone, or uses the walk's choice and labels it. Measures are in cubits (the app's common cubit, 0.445 m). Finish-screen lines and stage titles are ours; card text is the edition's.

### 6.1 Noah's Ark · 挪亚方舟 · Ноев ковчег — `game-ark.html`

| Id | Action | en | zh-Hans | ru | Card | Measures / rule |
|---|---|---|---|---|---|---|
| **A1** | | **The command** | **吩咐** | **Повеление** | | |
| a1.1 | gather | Bring gopher wood | 运来歌斐木 | Привезите дерево гофер | Gen 6:14 | 12 loads. Species unknown: colour `interp` |
| a1.2 | measure | Mark out the length and breadth | 量出长与宽 | Отмерьте длину и ширину | Gen 6:15 | 300 × 50 |
| a1.3 | measure | Raise the sides to their height | 把四边立到所定的高 | Поднимите борта на нужную высоту | Gen 6:15 | 30. Hull form is a box: bow/keel `interp` (none drawn) |
| **A2** | | **Three decks** | **三层** | **Три яруса** | | |
| a2.1 | count | How many decks? | 要分几层？ | Сколько ярусов? | Gen 6:16 | 3 |
| a2.2 | place | Lay the lower deck | 铺下层 | Настелите нижний ярус | Gen 6:16 | floor at 0 |
| a2.3 | place | Lay the second and third decks | 铺中层和上层 | Настелите второй и третий ярусы | Gen 6:16 | deck heights not recorded: 10 / 10 / 10 `interp` |
| **A3** | | **Rooms** | **一间一间地造** | **Отделения** | | |
| a3.1 | place | Divide the lower deck into rooms | 把下层隔成一间一间 | Разделите нижний ярус на отделения | Gen 6:14 | number and size `interp`; ≥ 8 rooms passes |
| a3.2 | place | Rooms on the upper decks | 上面两层也隔间 | Отделения на верхних ярусах | Gen 6:14 | `interp`; ≥ 8 per deck |
| a3.3 | place | Set aside the storerooms | 留出存粮的地方 | Отведите место для припасов | Gen 6:21 | ≥ 4 rooms tagged store `interp` |
| **A4** | | **Door, roof and light** | **门、顶与透光处** | **Дверь, кровля и свет** | | |
| a4.1 | place | Set the door | 开方舟的门 | Сделайте дверь | Gen 6:16 | must be in a long side; where along it, which deck, its size: `interp` |
| a4.2 | place | Cover the ark | 盖上方舟 | Покройте ковчег | Gen 6:16 | roof form `interp` (flat) |
| a4.3 | measure | Finish the opening to a cubit | 透光处，高一肘 | Отверстие — в локоть | Gen 6:16 | 1. Its form `interp`: a band under the roof, as the walk. The editions word this verse differently; each card shows its own |
| **A5** | | **Pitch** | **抹上松香** | **Смола** | | |
| a5.1 | choose | What goes on the wood? | 木头上抹什么？ | Чем покрыть дерево? | Gen 6:14 | pitch (not oil, not paint) |
| a5.2 | gather | Pitch it outside | 外面抹上 | Осмолите снаружи | Gen 6:14 | brush over four sides: 100 % |
| a5.3 | gather | Pitch it inside | 里面抹上 | Осмолите внутри | Gen 6:14 | brush over three decks (cutaway view) |
| **A6** | | **Food and every living thing** | **食物与活物** | **Пища и всё живое** | | |
| a6.1 | gather | Store every kind of food | 积蓄各样食物 | Соберите всякую пищу | Gen 6:21 | fill the store rooms; foods shown `interp` |
| a6.2 | gather | Two of every kind, male and female | 每样两个，一公一母 | От всех по паре, мужского пола и женского | Gen 6:19 | match and lead in 7 pairs: ass, camel, horse, swine, wolf, elephant, giraffe (kinds are examples, `interp`) |
| a6.3 | count | The clean animals | 洁净的畜类 | Чистый скот | Gen 7:2 | "by sevens" as the card words it; shown as seven pairs each of sheep, ox, goat (as the walk's `ABOARD`) |
| a6.4 | gather | The birds | 空中的飞鸟 | Птицы небесные | Gen 7:3 | doves, a raven (Gen 8:7–8 names them), eagles |
| a6.5 | gather | Noah's household goes in | 挪亚全家进入方舟 | Ной и дом его входят | Gen 7:13 | 8 people |
| a6.6 | — (watch) | The door is shut | 门关上了 | Дверь затворена | Gen 7:16 | no player action; the door closes with no figure and no effect |
| **A7** | | **The waters and the bow** (finale) | **洪水与虹** | **Воды и радуга** | | |
| a7.1 | watch | The ark is lifted | 方舟漂起 | Ковчег поднят | Gen 7:17 | water rises to float the hull; rain loop |
| a7.2 | watch | It rests | 方舟停住 | Ковчег остановился | Gen 8:4 | on mountains (form `interp`) |
| a7.3 | gather | Send out the dove | 放出鸽子 | Выпустите голубя | Gen 8:11 | raven first (Gen 8:7 as its info chip); dove returns with a leaf |
| a7.4 | watch | Everyone comes out | 都出了方舟 | Все вышли из ковчега | Gen 8:18 | with 8:19 as the next card |
| a7.5 | watch | Noah builds an altar to Yahweh | 挪亚为雅伟筑坛 | Ной строит жертвенник Яхве | Gen 8:20 | altar form `interp`; a small fire, no sacrifice animation |
| finish | | **The bow in the cloud** | **云彩中的虹** | **Радуга в облаке** | Gen 9:13 | seven flat bands, no glow. Read on: Gen 8:22 |

### 6.2 The Tabernacle · 会幕 · Скиния — `game-tabernacle.html`

Order: Exod 40:17–33. Compass: gate and door to the east (Exod 27:13; 26:22 puts the rear at the west).

| Id | Action | en | zh-Hans | ru | Card | Measures / rule |
|---|---|---|---|---|---|---|
| **T1** | | **A willing offering** | **甘心乐意的礼物** | **Добровольное приношение** | | |
| t1.1 | gather | Receive what the people bring | 收下百姓拿来的礼物 | Примите приношения народа | Exod 25:2 | tap 12 givers; materials named on chips from Exod 25:3–7 |
| t1.2 | choose | Who will do the work? | 谁来做工？ | Кто будет делать работу? | Exod 36:1 | Bezalel and Oholiab |
| t1.3 | watch | More than enough | 富富有余 | Более чем достаточно | Exod 36:7 | the meter overflows; givers are turned back (36:6 as next card) |
| **T2** | | **The frame** | **竖板** | **Брусья** | | |
| t2.1 | measure | Make one board | 做一块板 | Сделайте один брус | Exod 26:16 | 10 × 1.5; thickness not recorded `interp` |
| t2.2 | count | Boards for the south side | 南面的板 | Брусья для южной стороны | Exod 26:18 | 20 (north side follows: 20, Exod 26:20 on chip) |
| t2.3 | count | Boards for the west end and corners | 西面和拐角的板 | Брусья для западной стороны и углов | Exod 26:22 | 6 + 2 (26:23 as second card) → 48 in all. Corner form `interp` |
| t2.4 | count | Silver sockets under each board | 每块板下的银座 | Серебряные подножия под каждый брус | Exod 26:19 | 2 per board → 96 |
| t2.5 | count | Bars for each side | 每面的闩 | Шесты для каждой стороны | Exod 26:26 | 5 per side → 15. Result 30 × 10 × 10 (20 × 1.5 = 30 stated by count; inner breadth 10 is inferred `interp`) |
| **T3** | | **The coverings** | **幔子与盖** | **Покрывала** | | |
| t3.1 | measure | A curtain of fine linen | 一幅细麻幔子 | Покрывало из виссона | Exod 26:2 | 28 × 4; ten of them (26:1 on chip); cherubim worked in: plain motif |
| t3.2 | count | Gold clasps | 金钩 | Золотые крючки | Exod 26:6 | 50 |
| t3.3 | measure | A curtain of goat hair | 一幅山羊毛幔子 | Покрывало из козьей шерсти | Exod 26:8 | 30 × 4; eleven (26:7 on chip) |
| t3.4 | order | Lay the four layers in order | 按次序盖上四层 | Уложите четыре слоя по порядку | Exod 26:14 | linen → goat hair → ram skins dyed red → outer covering. Sizes of the last two not recorded `interp`. The outer skin is worded differently in each edition (fine leather / 海狗皮 / кожи синие): each card shows its own; colour `interp` |
| **T4** | | **Within the tent** | **帐幕之内** | **Внутри скинии** | | |
| t4.1 | measure | The ark of the Testimony | 法柜 | Ковчег откровения | Exod 25:10 | 2.5 × 1.5 × 1.5 |
| t4.2 | place | Set the mercy seat on the ark | 把施恩座安在柜上 | Положите крышку на ковчег | Exod 40:20 | 2.5 × 1.5 (25:17 on chip); two cherubim per `buildArkChest` |
| t4.3 | place | Bring in the ark and hang the veil | 抬进法柜，挂上幔子 | Внесите ковчег и повесьте завесу | Exod 40:21 | veil on 4 pillars (26:32); "under the clasps" (26:33) → 20 cubits from the door, leaving 10 × 10 (derived `interp`) |
| t4.4 | measure | The table | 桌子 | Стол | Exod 25:23 | 2 × 1 × 1.5 |
| t4.5 | place | Table to the north, lampstand to the south | 桌子在北，灯台在南 | Стол на севере, светильник на юге | Exod 26:35 | zones: north / south of the Holy Place, outside the veil. Lampstand size not recorded (a talent of gold, 25:39) `interp`; branch form `interp` |
| t4.6 | measure | The altar of incense | 香坛 | Жертвенник курений | Exod 30:2 | 1 × 1 × 2 |
| t4.7 | place | Set it before the veil | 安在幔子前 | Поставьте его пред завесой | Exod 40:26 | zone: centre, before the veil |
| t4.8 | place | Hang the screen at the door | 挂上帐幕的门帘 | Повесьте завесу у входа | Exod 40:28 | on 5 pillars, bronze sockets (26:37 on chip) |
| **T5** | | **The court** | **院子** | **Двор** | | |
| t5.1 | measure | The altar of burnt offering | 燔祭坛 | Жертвенник всесожжения | Exod 27:1 | 5 × 5 × 3 |
| t5.2 | place | Set the altar before the door | 把坛安在帐幕门前 | Поставьте жертвенник у входа | Exod 40:29 | zone: east of the door; distance `interp` |
| t5.3 | place | The basin, between the tent and the altar | 洗濯盆在会幕和坛的中间 | Умывальник между скинией и жертвенником | Exod 40:30 | zone: between. Size and form not recorded `interp` |
| t5.4 | measure | Measure the court | 量院子 | Отмерьте двор | Exod 27:18 | 100 × 50, hangings 5 high. Tent's place inside the court `interp` (the walk's) |
| t5.5 | count | Pillars: south, north, west | 南、北、西三面的柱子 | Столбы: юг, север, запад | Exod 27:10 | 20, 20, 10 (27:11–12 on chips) |
| t5.6 | count | The east: hangings and the gate | 东面：帷子与门 | Восток: завесы и ворота | Exod 27:16 | gate 20 on 4 pillars; 15 + 15 on 3 + 3 (27:14–15) → 60 pillars |
| t5.7 | watch | The court is set up | 院帷立起来了 | Двор поставлен | Exod 40:33 | (the same verse closes the game) |
| **T6** | | **Garments and oil** | **圣衣与灯油** | **Одежды и елей** | | |
| t6.1 | gather | The holy garments for Aaron | 亚伦的圣衣 | Священные одежды Аарона | Exod 28:4 | six pieces named in the verse; forms `interp` |
| t6.2 | choose | What is engraved on the gold plate? | 金牌上刻着什么？ | Что вырезано на золотой дощечке? | Exod 28:36 | the phrase is chosen by tapping it **in the card** (no retyped scripture) |
| t6.3 | gather | Pure oil for the light | 点灯的清橄榄油 | Чистый елей для светильника | Exod 27:20 | seven lamps lit (25:37): 7 small flames |
| **T7** | | **Finished** (finale) | **完工** | **Дело окончено** | | |
| finish | | **So Moses finished the work** | **摩西就完了工** | **Так окончил Моисей дело** | Exod 40:33 | camera circles the court; tents of the camp on four sides (layout `interp`, no tribal emblems). Read on: Exod 40:34–38 (link only; nothing drawn) |

### 6.3 Solomon's Temple · 所罗门的圣殿 · Храм Соломона — `game-temple.html`

Compass: the house opens east; "right" is south, "left" is north (1 Kgs 7:39; BSB prints south / north where 和合本 and the Synodal print right / left: each card shows its own).

| Id | Action | en | zh-Hans | ru | Card | Measures / rule |
|---|---|---|---|---|---|---|
| **S1** | | **Cedar and stone** | **香柏木与石头** | **Кедр и камень** | | |
| s1.1 | gather | Float the cedar and cypress from Lebanon | 把香柏木和松木从利巴嫩运来 | Сплавьте кедр и кипарис с Ливана | 1 Kgs 5:8 | rafts by sea (5:9 on chip) |
| s1.2 | gather | Bring the stone, already dressed | 运来凿成的石头 | Привезите обтёсанные камни | 1 Kgs 6:7 | cut at the quarry: **no tool sounds on site** |
| **S2** | | **The house** | **殿宇** | **Дом** | | |
| s2.1 | measure | Measure the house | 量殿 | Отмерьте храм | 1 Kgs 6:2 | 60 × 20 × 30. Wall thickness `interp` |
| s2.2 | measure | The porch before it | 殿前的廊子 | Притвор пред храмом | 1 Kgs 6:3 | 20 × 10. Height not given in Kings: built at 30 `interp`; see Readings (2 Chr 3:4) |
| s2.3 | measure | Side chambers, three storeys | 三层旁屋 | Боковые комнаты в три яруса | 1 Kgs 6:6 | widths 5, 6, 7 from the bottom up; each 5 high (6:10 on chip) |
| s2.4 | place | Windows and the cedar roof | 窗棂与香柏木的顶 | Окна и кедровая кровля | 1 Kgs 6:9 | windows (6:4): number, size `interp`; roof flat `interp` |
| **S3** | | **Within** | **殿内** | **Внутри** | | |
| s3.1 | choose | Line the walls and lay the floor | 贴墙铺地 | Обшейте стены и настелите пол | 1 Kgs 6:15 | cedar on walls; floor per each edition's word (cypress / 松木 / кипарис) |
| s3.2 | measure | The inner sanctuary | 内殿 | Давир | 1 Kgs 6:20 | 20 × 20 × 20 at the rear; main hall 40 (6:17 on chip). The 10 cubits above it: `interp` |
| s3.3 | gather | Overlay the house with gold | 全殿贴上金子 | Обложите весь храм золотом | 1 Kgs 6:22 | brush: walls, floor (6:30), altar |
| s3.4 | measure | Two cherubim of olive wood | 两个橄榄木的基路伯 | Два херувима из масличного дерева | 1 Kgs 6:23 | each 10 high; each wing 5 (6:24) |
| s3.5 | orient | Set them wing to wing | 使翅膀彼此相接 | Поставьте их крыло к крылу | 1 Kgs 6:27 | outer wings touch the walls, inner wings touch; facing the main hall (2 Chr 3:13 on chip). Form beyond height and span `interp` |
| s3.6 | choose | The doors | 门扇 | Двери | 1 Kgs 6:31 | olive wood for the inner sanctuary; cypress leaves for the hall (6:34). Opening widths differ by edition: `interp` (the walk's 4 and 5) |
| s3.7 | place | The veil | 幔子 | Завеса | 2 Chr 3:14 | named in Chronicles only; hung before the inner sanctuary as the walk has it |
| **S4** | | **The court and the bronze** | **院子与铜器** | **Двор и медь** | | |
| s4.1 | order | Build the inner court | 建筑内院 | Постройте внутренний двор | 1 Kgs 6:36 | three courses of stone, then one of cedar. Extent `interp` |
| s4.2 | choose | Who casts the bronze? | 谁来铸铜？ | Кто отольёт медь? | 1 Kgs 7:14 | Huram of Tyre; cast in the Jordan plain (7:46 on chip) |
| s4.3 | measure | Two pillars of bronze | 两根铜柱 | Два медных столба | 1 Kgs 7:15 | height 18, around 12; capital 5 (7:16). Readings: 35 in 2 Chr 3:15 |
| s4.4 | count | Pomegranates on each capital | 每个柱顶的石榴 | Гранатовые яблоки на каждом венце | 1 Kgs 7:20 | 200. Readings: 100 in 2 Chr 3:16. Lily work (7:22) form `interp` |
| s4.5 | place | Jachin and Boaz | 雅斤与波阿斯 | Иахин и Воаз | 1 Kgs 7:21 | Jachin right (south), Boaz left (north), at the porch. Free-standing or load-bearing: `interp` (free-standing) |
| s4.6 | measure | The Sea | 铜海 | Медное море | 2 Chr 4:2 | 10 across, 5 high, 30 around (card from Chronicles: see §8 Q3). Bowl profile `interp` |
| s4.7 | orient | Twelve oxen under it | 十二只铜牛驮海 | Двенадцать волов под ним | 1 Kgs 7:25 | three facing each of north, west, south, east; hindquarters inward |
| s4.8 | place | Set the Sea in its place | 把海安放好 | Поставьте море на место | 1 Kgs 7:39 | south side, south-east of the house |
| s4.9 | measure | A stand and its basin | 一个盆座和盆 | Подстава и умывальница | 1 Kgs 7:27 | stand 4 × 4 × 3; basin 4 across (7:38) |
| s4.10 | count | Ten stands, five and five | 十个盆座，左右各五 | Десять подстав, по пять с каждой стороны | 1 Kgs 7:39 | 5 south, 5 north |
| s4.11 | measure | The bronze altar | 铜坛 | Медный жертвенник | 2 Chr 4:1 | 20 × 20 × 10. Approach `interp` (ramp; Exod 20:26) |
| **S5** | | **The gold** | **金器** | **Золото** | | |
| s5.1 | place | The golden altar and the table | 金坛与陈设饼的桌子 | Золотой жертвенник и стол | 1 Kgs 7:48 | altar before the inner sanctuary; sizes not recorded `interp`. One table here; ten in 2 Chr 4:8 (Readings): ten drawn, one bearing the bread, as the walk |
| s5.2 | count | The lampstands | 精金的灯台 | Светильники | 1 Kgs 7:49 | 5 right, 5 left, before the inner sanctuary. Size and form `interp` |
| s5.3 | watch | All the work is finished | 一切工都做完了 | Вся работа совершена | 1 Kgs 7:51 | |
| **S6** | | **The ark comes in** | **约柜进殿** | **Ковчег внесён** | | |
| s6.1 | gather | Gather the elders of Israel | 招聚以色列的长老 | Соберите старейшин Израиля | 1 Kgs 8:1 | |
| s6.2 | place | The priests bring the ark to its place | 祭司将约柜抬进内殿 | Священники вносят ковчег на место его | 1 Kgs 8:6 | zone: under the cherubim's wings. The camera stays in the main hall; pole ends visible (8:8 on chip) |
| **S7** | | **Dedication** (finale) | **献殿** | **Освящение** | | |
| s7.1 | watch | Solomon prays | 所罗门祷告 | Молитва Соломона | 1 Kgs 8:27 | Solomon before the altar in the court (8:22). Read on: 1 Kgs 8:10–11 (link only; nothing drawn) |
| finish | | **Joyful and glad of heart** | **心中喜乐** | **Радуясь и веселясь в сердце** | 1 Kgs 8:66 | the people go home; stat line: "Seven years in building — 1 Kgs 6:38" as a second card |

### 6.4 Shared strings (sample; full set in `ui/strings.ts`)

| Key | en | zh-Hans | ru |
|---|---|---|---|
| shelf | Build it | 动手建造 | Построй сам |
| check | Check | 核对 | Проверить |
| showme | Show me | 给我看 | Показать |
| undo | Undo | 撤销 | Отменить |
| notyet | Read the card once more. | 再读一遍经文。 | Прочтите стих ещё раз. |
| differs | The text says {a}; yours is {b}. | 经文说{a}，你定的是{b}。 | В тексте {a}, у вас {b}. |
| stated | Stated in the text | 经文明说 | Сказано в тексте |
| chosen | Your choice — the text does not say | 你的选择：经文没有记载 | Ваш выбор — в тексте не сказано |
| interp | Interpretive | 属推测 | Предположительно |
| read | Read the passage | 读这段经文 | Читать отрывок |
| walk | Walk inside | 走进去看 | Войти внутрь |
| readings | Readings | 不同的记载 | Разночтения |
| continue | Continue | 继续 | Продолжить |
| again | Start again | 重新开始 | Начать заново |
| look | Look around | 四处看看 | Осмотреться |
| cancel | Cancel | 取消 | Отмена |
| hebrew | Hebrew Bible | 希伯来圣经 | Еврейская Библия |

Tone rules for our strings: plain statements of what the text says; no application lines, slogans or mottos (the mock-ups' "Faith builds a brighter tomorrow" signs are dropped); God and Jesus take 他; "Yahweh" wherever the name is meant.

---

## 7. Phases

Parallel plan: **P1** is one agent (engine + contracts). **P2a/b/c** are three agents, one per game, starting as soon as P1 freezes the interfaces in `core/` (day 1 of P1: types only). **P3** content/cards agent runs alongside from the start. P4–P6 are serial.

| Phase | Work | Acceptance (all must hold) |
|---|---|---|
| **P0 Look proof** (first; gates nothing else) | Pixel pipeline + ark hull at 300 × 50 × 30 + 8 figures; Pixel and Smooth looks; one same-angle frame of the realistic ark walk beside them | Three images at 390 × 844 for the owner. Panning a static scene for 10 s changes zero pixels other than by whole-texel shifts (`pixel-snap.test.ts` + a frame-diff capture). 60 fps on an A15 device or its Simulator-equivalent measure |
| **P1 Framework** | `engine/`, `core/`, `ui/`, save, settings, data loader, shell pages, budgets, CSP check, a 3-quest dummy game exercising all seven actions | All `tests/games` except content tests pass. Dummy game completable by touch only, mouse only, keyboard only, and Assist mode only. Screenshots: 4 languages × {390 × 844, 844 × 390, 768 × 1024, 1440 × 900} × {title, playing, card expanded, quest sheet, settings} × light/dark — no overlap, no clipped text, back link visible in every one. `check-shell-csp` passes |
| **P3 Content** | `data/*.json`, `build-game-cards.mjs`, strings in three languages, zh-Hant audit, wording tests | `cards-exact`, `cards-wording`, `church-wording`, `data-shape`, `measures` pass. A printed review sheet (every quest: title ×4 languages, card ×4 editions, measures, interp notes) exists for the pastors |
| **P2a Ark** | parts, 7 stages, finale, animals pack | Scripted perfect run reaches Finished; manual run 20–40 min. Screenshot of each stage end × 4 languages × 3 devices (phone in both orientations). `renderer.info` within §5.7 at every stage end |
| **P2b Tabernacle** | parts (incl. reused builders via `flat.ts`), 7 stages, finale | As P2a. `no-presence.test.ts` passes; reviewer confirms by screenshot that the finale never frames the Most Holy Place interior |
| **P2c Temple** | parts, Readings, 7 stages, finale | As P2a + Readings ghosts shown for the three listed numbers with their references |
| **P4 Integration** | Home shelf, walk and picture links, Learn view, achievements, audio, Home stills | Home screenshots × 4 languages × 3 devices show the shelf with three cards and progress lines. Every link lands (reader passage, walk, measures dialog). `verify:gallery` and `test:gallery` still pass |
| **P5 Hardening** | perf, reduced motion, text scale, a11y, offline, bundle | axe: zero serious issues. Reduced-motion run of all three finales as stills. Airplane-mode run in the Tauri iOS build. `shell-dist` total ≤ 125 MiB and games' share ≤ 1,024 KiB. No console errors under the app CSP on iPhone, iPad and Mac builds |
| **P6 Review** | pastors read the review sheet; owner plays all three on his phone | Corrections applied; sign-off recorded in `handoff/05-decisions.md` |

### Definition of done (the finished product)

1. All three games are completable start to finish on iPhone (portrait and landscape), iPad and Mac, and on the web, in en, zh-Hans, zh-Hant and ru, offline in the app.
2. Each takes 20–40 minutes for a first-time player; progress survives quitting at any point.
3. Every scripture card is byte-identical to the shipped edition; every checked number equals the walks' and `specs.ts`; every silent point is labelled.
4. The content rules hold by test, not by inspection: divine name, vocabulary, no presence effects, no emblems, no AI art.
5. Budgets hold by test: store bundle ≤ 125 MiB with the games ≤ 1,024 KiB; phone frame budgets; first-view budgets.
6. Home shows the shelf; each game links to its passage and its walk, and each of the three walks links back.
7. Back, cancel-while-loading, reduced motion, 44 pt targets, safe areas, text scale and both themes are verified in the screenshot matrix.
8. `set -o pipefail; npm run build`, `test:games`, `test:gallery`, `verify:gallery` and the CSP check are green; new assets (the three stills, `animals.bin`) have rows in `handoff/MANIFEST-assets.md`.
9. The pastors' corrections are in and the owner has signed off.

---

## 8. Points for the lead to rule on

- **Q1. Genesis 7:16 in Russian.** The shipped `rst-yhwh` verse reads «…как повелел ему Господь Бог. И затворил Яхве Бог за ним ковчег», where «Господь Бог» stands for *Elohim*, not for the name. The door moment needs this verse. Proposal: allow this one card as a reviewed exception in `cards-wording.test.ts`. Alternative: in Russian show the reference and a Read link only. (Gen 6:22 and 7:9 have the same wording and are avoided: 7:5 is used for "Noah did all".)
- **Q2. The cloud.** I chose not to draw the cloud of Exod 40:34 or 1 Kgs 8:10–11 at all, reading "no presence effects" strictly, and to end on Exod 40:33 and 1 Kgs 8:27 / 8:66. If the pastors would rather have the verse shown as a final card (text only, nothing drawn), that is a one-line data change.
- **Q3. Edition defects found while checking, outside this spec's scope but worth a ticket:**
  - `rst-yhwh` and `rst`, 1 Kings 7:23, read «снурок в **десять** локтей»; the Synodal text is «тридцать» (2 Chr 4:2 in the same edition has it right). The Sea's card therefore cites 2 Chr 4:2.
  - `bsb-yhwh` still prints "the LORD" in places (e.g. 2 Chr 3:1; 42 verses across Genesis, Exodus, 1 Kings, 2 Chronicles by a quick scan), and `rst-yhwh` «Господь» in 46. No card uses any of them.
- **Q4. Build order of the tabernacle.** Exod 40:17–33 (tent first, court last) rather than the mock-up's court first. The command order of Exod 25–27 (ark, table, lampstand first) is the other defensible choice; the data format supports either.
- **Q5. Animal kinds.** The text names no kind aboard but the raven and the dove. Elephant and giraffe are in for children's delight and labelled as examples; drop them if that reads as too free.
- **Q6. Reused builders.** Adding a `detail` argument touches five files in `src/structures/` that the shipped walks use. A pin test guards it; the voxelise-at-load fallback avoids touching them at all, at some cost in look.
