# Critique of games-design-SPEC.md (devil's advocate)

Opus, 2026-11-25. Checked at **HEAD `06c072c`**. The spec cites `649435f`; four later commits touch `lightmap.ts` and `stage.ts`. Also checked: pixel-plays (the code is MIT; `MUSIC.md` puts the mp3s outside MIT) and the church brief. The brief ends at §6, so "its §8" is read as the spec's §8; my rulings on it are in §D.

**Verdict.** The spec is excellent on fidelity, safety and plumbing. It is weak on the one thing the owner asked for. The core loop is: read a verse with the answer highlighted, then copy the number into a stepper. That is a quiz with the answer key showing, and nothing in it is felt or revealed. Fix the loop first; the rest is mostly small.

---

## A. Must change (ranked)

### M1. Replace the stepper/quiz loop with "the verse is the toolbox"

Problems:
- `measure` (~30 % of quests) means copying a `<mark>`ed number.
- `count` ends with "choose how many".
- These quests are plain quizzes: a2.1, a5.1, t1.2, s3.1, s3.6, s4.2.

There is no skill, discovery or consequence in any of them.

**Replace §2.1–2.2 with:**

> **Loop: Read → Take → Build → Reveal.**
> 1. **Read.** The card opens with nothing highlighted.
> 2. **Take.** The player taps the words in the verse that the build needs, such as "three hundred cubits". The phrase lifts out of the card as a gold token and flies to its handle in the scene. The card text stays byte-exact. Tap targets are the character ranges in the cards file (`takes`, M5).
> 3. **Build.** The part grows to size in whole-cubit steps. A cubit rod ticks along each edge, each tick a soft knock with rising pitch. Counts fill one by one, and the last item lands on a resolved chord.
> 4. **Reveal.** Each stage ends on its staged moment (§2.5).
>
> **A wrong take builds wrong, visibly.** For example, "fifty" dropped on the length makes a stubby, tall box. One line says which edge it went to, and Undo is one tap. There is no "wrong" screen. Show me still appears after two misses.
>
> **Every "who / what / how many" question becomes a Take:** tap "Bezalel", "pitch", "Huram" or "three" in the verse.

This is cheap, since `marks` already exists. It honours D5 and makes reading the mechanic rather than a gate.

### M2. Name a payoff for every stage (new §2.5)

The spec has the right tone but no *moments*. Add this table. Everything in it uses palette colours and voxels only, with no glow.

| Game | Moments |
|---|---|
| Ark | **Scale reveal:** after a1.3 the eight people walk to the hull's foot and the camera pulls back from zoom 4 to zoom 1. **Parade:** pairs walk up a ramp, each kind with its own footstep rhythm. **Hush:** at 7:16 all sound stops and the scene cuts to the shut door (S3). **Leaf:** the dove returns carrying one green pixel. **Bow:** one band appears per beat. |
| Tabernacle | **Overflow:** gift piles grow past the meter until the people are told to stop (36:6). **Colour reveal:** each covering drapes down in whole-pixel steps and the tent changes colour, from embroidered linen to dark goat hair, red rams' skins, then the outer skin. A cutaway toggle shows the layers. **Seven lamps:** each flame is lit in turn in a dimmed Holy Place. |
| Temple | **Felt silence:** at the quarry the chisels ring; on site the dressed stones slot in with only the wind. **Gold sweep:** gold spreads over the cedar in a dithered wave. **Oxen turn** into their four facings. **Procession:** the priests carry the ark in step. |
| All | **Time-lapse finish:** replay the save as a 20 s build, ending on "Walk inside the one you built". This is nearly free, because the save is already a replay (§3.6). |

### M3. Real sound

Procedural blips sound cheap. **Replace the "New audio 0" row with:**

> ≤ 14 one-shots (knock, saw, cloth, stone slot, chime pair, water, page, take, 4 animals), AAC `.m4a` like `public/walks/sound/*`, ≤ 120 KiB in total. CC0 sources only (for example Kenney), with rows in `SOURCES.json` and `MANIFEST-assets.md`. Counts use rising pitch via `playbackRate`. The existing loops are kept.
>
> Paid for by S2.

### M4. Never touch `src/structures/` or `src/walk/` (overrules §5.2 and Q6)

The lightmap hashes every vertex position at 1 mm (`lightmap.ts:172–176`). Any drift in the 'full' output, even reordered vertices, fails the check at line 444, and the walk silently loses its bake. Pinning `counts` and triangle totals would not catch that. A `detail` argument is not needed anyway: the builders already take their materials as arguments (`buildPillar(spec, bronze)`, `buildLaver(cubit, bronze, panel)`).

**Replace §5.2 bullet 3 and Q6 with:**

> Call the builders **unchanged, with default arguments**, passing palette `MeshBasicMaterial`s. `flat.ts` merges the result. If a builder is over its triangle cap, voxelise it once at load onto the ⅛-cubit grid. At 1–8 texels per cubit a menorah is ≤ 40 texels tall, so segment counts do not show.
>
> **Hard rule:** P1–P5 must not modify `src/structures/**`, `src/walk/**`, `public/walks/**` or `scripts/bake-walk.mjs`. `verify-games.mjs` runs `git diff --exit-code <base> -- <paths>`. It also loads the three walks headless and asserts that each lightmap manifest still matches, i.e. the bake is still on (extend `tests/gallery/walk-lightmap-loading.test.ts`).

### M5. Close the contracts so three agents don't each invent them

1. **World frame per game.** Origin; +x east, +z south, y up; units in cubits. Give the fixed placements as numbers (the tent in the court, the house in its court). "As the walk" is not a coordinate.
2. **Zones.** `zones:{[id]:{rect:[x0,z0,x1,z1], y?:[y0,y1], label:{en,zh,ru}}}`. A placement passes when the footprint lies fully inside.
3. **`PartDef`**, frozen on P1 day 1: `{id, boxes|builder, footprint:[w,d], snap:1|0.5, rotations:0|2|4, instanced, palette:string[], tri}`.
4. **`watch`.** It is used in about 12 rows but is not among the seven actions. Define it: no input, auto-advances, can be skipped, and becomes still frames under reduced motion.
5. **Brush coverage** (a5.2, a5.3, s3.3): `{cover:{faces:'outer'|'inner'|…, pct:100}}`, counted per 1-cubit face cell.
6. **Multiple refs.** "On chip" and "second card" have no slot in the format. Use `refs:[{b,c,v:[a,b],role:'card'|'chip'|'next'}]`.
7. **Takes per edition, not per language.** zh-Hant comes from `cuvs-yhwh-tr`, and Russian inflects (триста / пятидесяти). Use `takes:{'bsb-yhwh':[{text,slot}],'cuvs-yhwh':…,'cuvs-yhwh-tr':…,'rst-yhwh':…}`, resolved to character ranges at build time. A missing match fails the build.
8. **Quest camera.** Add `cam:{target:[x,z], zoom, yaw}` to every quest. At the ark's default zoom 1 a man is **4 texels** tall and an animal 1–2, so a6.2–a6.5 would be played on specks.
9. **Rooms.** "≥ 8 rooms × 3 decks" breaks the "≤ 6 placements" rule. Define rooms as one drawn wall line, repeated by `count`.
10. **Ownership.**
    - The game agent owns `data/<id>.json`, `games/<id>/**` and `games/<id>/strings.ts`. This avoids a shared `strings.ts` that every agent would edit.
    - P3 owns the card script, takes and wording tests.
    - Only P1 edits `engine/`, `core/` and `ui/`.

### M6. Do not import `src/structures/specs.ts` at runtime

The file is **270 KB**: one `STRUCTURES` array, which cannot be tree-shaken. Today only `src/plan.ts` imports it. Importing it would eat most of the 380 KiB JS budget.

**Replace §5.2 bullet 1:**

> Numbers live in `data/<id>.json` beside their verse. `measures.test.ts` (node) imports `specs.ts` and the walks' `counts` and asserts that they are equal. Runtime code may import only `specs-lite.ts`.

### M7. Opaque canvas, no alpha anywhere

A transparent canvas over a CSS gradient is the WebKit premultiplied-alpha trap. Every dithered and edge texel would be composited by the browser.

**Replace in §1.2 / §1.4:**

> **Context and background**
> - Create the context with `alpha:false`.
> - The final pass draws the sky gradient and the theme background in-shader. Its colours are uniforms taken from the CSS tokens and updated on theme change.
> - Output alpha is always 1.
>
> **Texel classes**
> - Ground, architecture, figure, water and flame are written to a second MRT attachment (`WebGLRenderTarget({count:2})`, WebGL2, iOS 15+).
> - The class goes in RGB, with A = 255.
>
> **Pixel grid**
> - Round the slide offset to whole **device** pixels.
> - Internal size = `ceil(devicePx / k)`; the canvas may overflow the viewport by less than k device px.

### M8. Adopt pixel-plays' look inside three.js (rewrite §1.4)

The ×0.84 / ×0.66 face shading reads as muddy. Every item below is baked or done in the final pass, so none adds runtime lighting.

**Adopt:**
- **Hue-shifted 5-step ramps per colour.** `c·.40→violet .34, c·.62→violet .18, c·.84→violet .05, c, c·1.10→warm .22`, with violet (46,38,84) and warm (255,232,180). Faces take steps 1, 2 or 3 by orientation; ambient occlusion drops one step; highlights use step 4. Baked into vertex colours.
- **Bayer 4×4 dither only at transitions:** ambient-occlusion and shadow edges, water bands, the island edge. Never on flat faces and **never on figures**. Large planes use close tones, so no checkerboard appears.
- **Long hard shadows falling screen-right.**
  - Sun elevation 28°, fixed relative to the camera yaw, so every snapped view reads the same.
  - Re-bake on yaw snap, time-sliced, ≤ 30 ms in total.
  - The same height-map march also shades the top faces of parts.
  - Shadow tint ×(.54,.52,.72).
- **Asymmetric depth edges, replacing the flat 22 % outline:**
  - a silhouette against the ground darkens ×(.68,.66,.76);
  - a depth step to a farther upper-left neighbour gets a 30 % warm rim;
  - a lower-right depth step darkens ×(.74,.72,.82);
  - ground texels are never edged, so there are no halos.
- **Sharp characters:** flat bands, a one-texel dark silhouette, details ≥ 3 texels.
- **Ragged dithered island edge.** Beyond bounds + 6 cubits the ground dissolves into the background (Bayer threshold on distance plus noise, in the final pass). This replaces the "+20 cubits" void and gives the toy-on-a-table read.
- **8 fps ambient motion in whole texels:** grass, trees, water, flames, idle figures. Costs 8 renders per second at ≤ 0.2 MP. It stops under reduced motion and on `visibilitychange`; otherwise the render loop still idles.

**Reject:** the fixed single view (building needs four yaws), white-and-no-chrome, the CPU rasteriser.

**Reuse (MIT):** `engine.js` is a Canvas2D rasteriser and cannot be dropped in. Port only:
- the `rampOf` coefficients and the COOL/WARM colours;
- the shadow tints;
- the `shadeEdges` rules.

Put them in `src/games/engine/look.ts` with the header `// Ramp, shadow-tint and edge rules adapted from pixel-plays (c) AmirMushich, MIT — https://github.com/amirmushichge/pixel-plays`. Add the MIT text to the third-party notices. **Never copy the mp3s** (Suno, not MIT).

### M9. Gate on a fun slice, with machine-checkable acceptance

P0 "gates nothing". Several acceptance lines are things Codex cannot perform: "manual run 20–40 min", "60 fps on an A15 or Simulator", "airplane-mode run".

**Replace in §7:**

> **P0 Vertical slice.** The M8 look, plus ark stage A1 complete with Take/Build/Reveal, the scale reveal, sound, and cards in 4 languages. The owner plays it on his phone. P0 gates P2 art and the start of P2b/P2c; P1 types may run in parallel.
>
> **Agents accept only on machine checks:** Playwright WebKit, `renderer.info`, CPU ms per frame, scripted runs.
>
> **Human gates (P6):** device fps, offline Tauri run, and one family playtest. Target: they choose to play a second stage.

---

## B. Should change

- **S1. Cut to 15–18 quests per game (12–20 min).** Each stage stands alone (2–4 min) and ends on its moment. Change DoD item 2 to "12–25 minutes".
  - **Ark:** cut a2.1 and a5.1; merge a2.2+a2.3, a3.1–a3.3, a5.2+a5.3; fold a6.4 into a6.2.
  - **Tabernacle:** merge t2.2+t2.3; sockets fill automatically under each board, replacing t2.4; fold t3.2 into t3.1.
  - **Temple:** cut s4.2 and s3.6; fold s2.4 into s2.1 and s3.7 into s3.2; merge s4.9+s4.10.
- **S2. Cut `animals.bin` and its build script.** At ⅛ cubit, 110 KiB is oversampled for animals 2–12 texels tall. Hand-build all 14 kinds as ¼-cubit box lists in the `creatures.ts` style (≤ 6 KiB).
- **S3. Gen 7:16: cut to the already-shut door.** A door swinging by itself reads as a ghost effect, and it still stages the act. The silence carries the moment.
- **S4. Q2: end on the text-only card.** After a held, silent, motionless frame, show Exod 40:34 or 1 Kgs 8:10–11 as text, with nothing drawn. Ending on 40:33 cuts the climax; text alone still honours D7.
- **S5. No typology.**
  - Extend `church-wording.test.ts` to every game string and Learn note, banning: `typology, foreshadow, type of Christ, picture of Christ, 预表, 象征基督, прообраз`.
  - No NT citations in game text.
  - The tabernacle and temple are where Trinitarian readings live ("three rooms = Trinity", "veil = his flesh"). The brief (§3) says to state what the text says and stop, so this needs a test, not intent.
- **S6. Readings: show them as text in Learn, with refs.** Keep the ghost only for pillar height (18 vs 35). A 120-cubit wire porch confuses children and costs geometry.
- **S7. Capture and commit the Home stills** with `capture-games.mjs`. No WebGL inside `npm run build`.
- **S8. No global `manualChunks` change.** Assert that the walk pages' entry chunk names and sizes are unchanged; the walk precache exclusions depend on them.
- **S9. Settle feel.** A one-texel squash over two frames plus a four-texel dust puff. Neither runs under reduced motion.
- **S10. Budget.** With S2 cut and M3 added, the total stays ≤ 725 KiB. Add `look.ts` and the audio rows to §5.6.
- **S11.** Builders don't import only `three` (`ark-chest`→`cherub`, `furnishings`→`temple-parts`); re-base to `06c072c`.
- **S12. Cut Smooth from Settings.** Keep it as a dev flag (`?look=smooth`) for the P0 comparison only. This halves the screenshot matrix.
- **S13. Trim achievements to "Finished" and "To the cubit"**, shown on the Home card. Also cut the picture-page links and desktop hover coordinates.

## C. Keep as-is

- **D2–D5, D7–D9:** the walk as the reward; parts, not blocks; no economy; no typed scripture; no presence effects; no emblems; flat pages.
- **Stated vs chosen labelling.** It is the app's signature honesty.
- **The pixel pipeline basics:** whole-texel zoom levels, snap plus sub-pixel slide, DOM-only text, `MeshBasicMaterial` with no lights.
- **The play rules:** no fail state, Show me after two misses, Assist mode as the accessibility path.
- **Temple silence (1 Kgs 6:7).** The best idea in the spec.
- **The pure reducer, with save as replay.**
- **CSP §5.5.** It matches `tauri.conf.json`, and `img-src data:` covers the palette icons.
- **Back-link rules, screenshot matrix, content tests, pastors' sheet.**

## D. Rulings on spec §8

- **Q1. Allow the exception.** Verified: rst-yhwh reads «как повелел ему Господь Бог. И затворил Яхве Бог за ним ковчег». The brief's rules govern our own text, and the card is the edition, byte-equal. Use an allow-list file (`ref`, `edition`, `reviewer`, `date`) rather than a regex hole, and ticket a check of this verse's conversion.
- **Q2.** See S4.
- **Q3. Confirmed:** rst-yhwh 1 Kgs 7:23 has «снурок в десять локтей». Ticket it.
- **Q4. Keep the Exod 40 order.** S1 removes the boards-and-sockets slog.
- **Q5. Keep the elephant and giraffe**, each with an "example — the text names no kinds" chip.
- **Q6. Rejected.** See M4.
