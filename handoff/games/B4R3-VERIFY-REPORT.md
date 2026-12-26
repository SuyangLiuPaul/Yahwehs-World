# B4R3 verification report

Branch `games/b4`, tip 4f0589f (plus the scripts listed at the end). Run 2026-12-06, headless Playwright (WebKit, Chromium) only. Shots: `/Users/pliu0036/offload-internal/world/shots/games-b4r3/` (outside git); `INDEX.md` there lists every shot and every gap.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `WORDS_ROOT=... npm run test:games` | 246 tests, 243 pass, 1 skipped, 2 fail: the two known freeze gates in `builders-unchanged.test.ts`. Nothing else |
| `python3 -I scripts/check-game-sound.py` | SOUND RULES OK |
| `check-game-layout.mjs` | MEASURED: 1019 states; 8255 controls hit-tested; 627 label spans; 69 finish cards; 141 stage-end cards (423 rectangles); 80 final cards (80 verses). It did not fail for measuring too little. **28 FAIL lines**, two kinds (below) |
| `check-game-collection.mjs` | 2080 cards, 80 dialogs, failures [] |
| `check-game-metal.mjs` (three targets) | METAL RUNS OK |
| `check-card-prompt.mjs` | PROMPT OK (376 quests) |
| `check-home-collection.mjs --shots=` (gallery surface, port 8795) | HOME SHELF CONTRAST OK |
| `set -o pipefail; npm run build` | exit 0 (only the 500 kB chunk-size warning) |
| Console | each game opened in WebKit and Chromium (title and finish): 0 console errors, 0 page errors, 0 HTTP >= 400. Across all 830 capture shots: 0 page or console errors, 0 unreached. One 404 on the dev lab page in Chromium (`/game-lab.html?game=temple&at=s3.4`, a dev-only page, resource not identified) |

### The 28 layout failures (not fixed: they are layout findings, not crashes)

1. **15 x "stage-end card leaves the screen"** at tablet-768x1024, `stage-card` and `finish-or-final`, ark/tabernacle/temple in en, zh-Hans, ru (rects like 328,606,848,1000 in a 768-wide view). The card is placed 80 px past the right edge. Real, visible in `_layout-shots/tabernacle-en-tablet-768x1024-stage-card.png` (the quest row and piece row are cut off at the right). The new landscape docked-right rule appears to apply to the 768x1024 portrait tablet.
2. **12 x "finish card is 48% of the height (limit 46%)"** at 360x740 finish, all games, all four languages (the narrow pass), plus one more of the same kind in the listing. See `_layout-shots/narrow-ark-en-360x740-finish.png`. The card is fine to the eye but over the stated limit.

## Shots

415 per browser (830 PNGs), 415 strips, 62 + 8 sheets, 70 close-ups (+ 3x), 416 dioramas, 60 Home shelf shots. Counts per item are in INDEX.md.

## Looked at (about 30 PNGs)

fin ru 375x667; stage end ark ru 667x375 and temple zh-Hans 844x390; temple final card ru dark 667x375; tabernacle final zh-Hant 768x1024; ox open 375x812; pills 1440 (all four pills present, North selected); cherubim and oxen 3x close-ups; flood dark 1440; tabernacle and temple finish 1440; mason; door; bow 1440 and 375x667; rain 375x812 dark; altar dark; notes ru s6.2; collection tap and keyboard dark; Home 390 shelf; diorama sheet. No blank canvas, no clipped text, no overlapping cards, no wrong language seen, except:

- **768x1024 stage-end card off the right edge** (above): `_layout-shots/tabernacle-en-tablet-768x1024-stage-card.png`.
- **Bow not visible at 375x667**: `strips/bow-ark-a6.4-375x667.png` shows the ark, no rainbow; the card covers the sky. At 1440x900 the bow is clear (`strips/bow-ark-a6.4-1440x900.png`).
- **s3.3 end at 1440x900**: the frame is the golden wall with no cherub in clear view; the left cherub is behind the card (`strips/cher-temple-s3.3-end-1440x900.png`). 
- **Collection opened by keyboard shows a yellow focus ring on Close** (`strips/coll-temple-keyboard-dark.png`, both browsers). By tap there is no ring. Item 17 asked for no ring on Close on opening; for a keyboard open this is arguably right (keyboard focus ring) but the dialog was meant to open on its heading.
- **Cutaway shots at turns 1-3** miss the room (capture script does not re-centre; not a product finding).
- Tabernacle lampstand crop and final-card scroll state are gaps (INDEX.md).

## Commits

Scripts only (no product change): `capture-games-b4r3.mjs`, `capture-games-b4r3-df.mjs`, `crops-games-b4r3.mjs`, `crops3x-b4r3.py`, `contact-sheets-b4r3.py`, `console-games-b4r3.mjs`, and this report.
