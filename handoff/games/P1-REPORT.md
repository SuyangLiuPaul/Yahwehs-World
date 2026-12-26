# P1 framework + P0 slice: report (Claude continuation of Codex's work)

Everything is uncommitted. M4 holds: `src/structures/**`, `src/walk/**`, `public/walks/**` and `scripts/bake-walk.mjs` are unchanged against 06c072c, and `verify-games.mjs` enforces it.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | clean |
| `npm run test:games` | 78 pass, 0 fail |
| `npm run test:gallery` | 166 pass, 0 fail |
| `node scripts/verify-games.mjs` | M4 PASS; games bundle **372 KiB** (JS 159 KiB, CSS 25 KiB, 15 files; limits 1,024 / 380 / 30 KiB); static CSP scan clean |
| `node scripts/check-shell-csp.mjs` | 13 pages, 0 failures |
| `npm run app:dist` | **builds but does not finish**: `shell-dist.mjs` stops on `missing thumbnails: dist-shell/pictures/thumb`. `public/pictures/full` has 0 of 1443 files; `build-pictures.mjs` needs the T7 drive, which is not mounted here. Codex's baseline build log shows the same failure, so it is the environment, not the games. |

Because `app:dist` did not finish, I have **no verified 125 MiB total**. The partial `dist-shell` is 78 MiB without pictures or thumbnails, and the games' share of it is 372 KiB. The supervisor needs to run `app:dist` on the T7 host to confirm the total.

`dist-games-baseline/` was a scratch pre-games build kept for size comparison, and no script reads it. It is now in `.gitignore`. I could not delete it (the delete was denied), so it is still on disk (94 MB).

`public/data/zh-hant.json` shows a one-line diff. I did not touch it; it looks like regenerated build output (`npm run zh`), so check it before committing.

## Files I made or changed (on top of Codex's)

- **`scripts/lib/game-content-parse.mjs`** parses `CONTENT.md`.
- **`scripts/import-game-content.mjs`** turns the parsed content plus a hand-authored mechanics table into `src/games/data/{ark,tabernacle,temple}.json`.
  - It fails if any take's range differs from the range `CONTENT.md` lists.
  - All 52 quests × 4 editions pass.
- **`src/games/data/*.json`** is regenerated: 6 ark stages with 17 quests, 5 tabernacle stages with 17, and 6 temple stages with 18.
- **`src/games/games/generic.ts`** is a skeleton build for Tabernacle and Temple. It draws each finished quest's placeholder part.
- **Cards:** `scripts/build-game-cards.mjs` now handles takes on `next` refs and the text-only final cards; `public/data/games/*-cards.json` is rebuilt.
- **Tests:** `tests/games/content-play.test.ts` is new. It checks:
  - each game validates and the correct choice of every quest passes;
  - the save replays;
  - tapping every take on the cards solves every quest, in each of the 4 editions;
  - each stage ends on its moment;
  - the final cards are byte-exact and have no takes.
- **Tests updated:** `data-shape` (now compares everything with `CONTENT.md` and rejects `TODO-CONTENT`), `measures`, `walk-measures`, `state`, `cards-wording` and `church-wording`.
- **`scripts/shots-p0.mjs`** takes the screenshots and plays A1 for real.
- **Edited:** `src/games/main.ts`, `core/{contracts,state,validate}.ts`, `ui/strings.ts`, `game.css`, `games/ark/parts.ts`.

## Frozen contracts (changes to `core/contracts.ts` this round)

```ts
Take    { text; slot; value: number|string; occurrence?; id?: string /* position in the quest's table, same in all editions */; ref?: number /* index into Quest.refs; absent = first ref */ }
Expect  { dims?; count?; auto?: number /* chip-counted, added without a take */; zone?; order?; facing?; pick?; set?; cover? }
Quest.interp: Words[]                       // was string[]; "Your choice…" notes from CONTENT.md
Quest.moment?: Moment                       // set on the last quest of each stage
type Moment = 'scale'|'pitch'|'daylight'|'parade'|'hush'|'bow'|'overflow'|'bars'|'colour'|'lamps'|'court'|'silence'|'offsets'|'gold'|'pillars'|'oxen'|'procession'
Stage.learn?: Words                         // Learn text
GameDef.final?: Reference[]                 // tabernacle 40:34, temple 8:10–11 -> cards.final (text only, no takes)
Choice.taken?: string[]                     // take keys already counted
```

Slot names are `length|width|height|girth|count|material|kind|who|zone|facing`. `s2.3` uses `width1..width3`.

**Reducer rules** (`applyTake` in `core/state.ts`):
- **Dimensions:** a numeric take on a dimension slot sets that dimension. It goes to the chosen handle if there is one, otherwise to its own slot.
- **Count:** a numeric `count` take adds to a count, summed over distinct takes, plus `expect.auto`.
- **Zone:** a `zone` take places the part only if it equals `expect.zone`. Other zone takes are only recorded.
- **Place quests with no zone take** (`a2.2`, `a6.3`): any take puts the part at the zone centre by default.
- **Words:**
  - `gather` and `orient` add words to `set`.
  - `choose` sets `pick`.
  - `order` seeds the items that no take supplies, then appends the tapped ones.
- **Validator:** `orient` accepts `facing` or `set`.

## What works

- **A1 plays end to end in a real browser** (Chrome, 390×844 and 1440×900, no console errors).
  - Take: tapping the tokens in the card fills the handles (Length / Width).
  - Build: the hull grows, then A1 ends in a reveal.
  - Scale reveal: the eight people walk to the hull and the camera pulls back from zoom 4 to the whole box.
  - The phone ends at a fractional zoom of at least 0.25, so the whole hull fits. The reduced-motion still uses the same end zoom.
- **Sound:** procedural stubs behind `sound.play(id)`; `SOURCES.json` rows are ready for the CC0 files.
- **Cards** are built from the shipped editions in 4 languages. UI strings are updated from `CONTENT.md`. The Q1 allow-list entry is in place.
- **Layout fixes this round, after looking at the screenshots:**
  - the mobile card showed only the first take, so I raised its height and shrank its font;
  - the empty panel and action boxes were visible on the finish screen, so they are now hidden;
  - the reveal panel had a stray "Look around" heading, which I removed.
- **Tabernacle and Temple** load and are playable with placeholder boxes, so P2 only has to build parts and moments.

## Left for P2

- **Tabernacle and Temple parts** are placeholder boxes in the JSON. The real builders from `src/structures` should replace them, called, never edited.
- **Named moments:** only `scale` has an animation. The other 16 are data only (`Quest.moment`) and are described in `CONTENT.md`.
- **Final cards** are in the data and the cards JSON but have no UI. Neither does the held silent frame, the Hush cut or the time-lapse finish for the Tabernacle and Temple.
- **Cover painting** (`a2.3` pitch, `s3.4` gold) is not enforced. `expect.cover` is omitted, because a per-face-cell list would blow the 20 KiB save limit. P2 needs a compact encoding, such as runs per face.
- **Multi-card quests:** `next` refs show stacked and `chip` refs sit in a "More verses" details box. The "opens after the first card's takes" ordering is not done.
- **Place and orient quests** work through take-then-arrows only. Dragging in the scene is not done.
- **Ark A4–A6:** the ark build only draws A1–A3, so animals, family, leaf, altar and bow are not yet drawn.
- **Asset share:** the `app:dist` total needs the T7 host (see Checks).

## TODO-CONTENT keys

None are left. `data-shape.test.ts` fails if any appears in the data.

## Screenshots (`handoff/games/shots-p0/`)

- `ark-{a1.1,a1.2,a1.3,finish}-{en,zh-Hans,zh-Hant,ru}-{390x844,1440x900}.png`: 32 capture-flag shots, which is A1 in 4 languages × 2 sizes. `finish` is the finished-game state.
- `play-{a1.1,a1.2,a1.3}-taken-{390x844,1440x900}.png`: tokens tapped, before Build.
- `play-reveal-{mid,end}-{390x844,1440x900}.png`: the scale reveal from a real play-through.

The capture flag `?game=capture&quest=<id>` only works under the vite dev server (`import.meta.env.DEV`). To redo the shots, run `npx vite`, then `GAMES_URL=http://localhost:5173 node scripts/shots-p0.mjs`.
