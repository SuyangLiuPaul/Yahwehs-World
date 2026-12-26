# B4R1 fix report

Sonnet builder, branch `games/b4`, 2026-11-30. Spec: `REVIEW-B4R1.md` section 5 (22 steps). All 22 steps were worked; step 19 is partial and four items inside other steps are open (list at the end). Re-shoot: `/Users/pliu0036/offload-internal/world/shots/games-b4r2/` (see its `INDEX.md`; 1698 PNGs, 849 contact strips, WebKit and Chromium, 0 unreached, 0 page errors).

## Checks at HEAD (7fa0b31)

| Check | Result |
|---|---|
| `npm run test:games` | 177 tests, 174 pass, 2 fail: the two known freeze gates in `builders-unchanged.test.ts`; exit 1. No other failure. |
| `check-game-layout.mjs` (3 games x 7 sizes x en/zh-Hans/ru, every UI state, desk included) | 855 ok, NO OVERLAPS, exit 0 (after the fixes below) |
| `check-game-collection.mjs` | 80 dialogs, 0 failures, exit 0 |
| `check-home-collection.mjs` | 12 of 12: full save 52/52 coloured pictures, empty save 0 coloured and 52 grey, contrast ok in light, paper, dark; exit 0 |
| `check-card-prompt.mjs` | PROMPT OK (376 quests), exit 0 |
| `npm run build` | exit 0 |
| `scripts/check-game-sound.py` | SOUND RULES OK, exit 0 |
| `scripts/check-game-metal.mjs` | default view 7.3 to 7.7 texels (ok); one rotated view 1.8 to 2.8 (FAIL, see open items); exit 1 |

Why the per-step commit messages do not each carry five browser exit codes: the machine load was 20 to 128 for long stretches (a Java build and simulators from other work), and every browser check waits for load under 12. Each commit carries `test:games` and `tsc` exit codes; the browser checks were run as milestones (the first full run at 3ce089e..9f2e4ce, then the whole set again after the fixes the run found). The first full run found three real faults, all fixed: a finish card of 308 px at 768 (limit 300), unbuilt dioramas not grey, and the seed being overwritten by the page's own save on pagehide.

## Per finding

| Finding | Commit | What changed | Check and number | Shots |
|---|---|---|---|---|
| 1 Build tap at 1440 (4.6) | bb59b7b, 7fa0b31 | Root cause: a page that has been played saves its in-memory state on pagehide, which overwrote the next seed on reload, so a1.3 came back as a fresh game and Build never revealed the stage (also seen as "cannot tap Start"). Fixed in `seedSave` (init script rewrites the seed at every later document), fresh page per open, tap timeout 15 s, failures print what covers the control. | layout check 855 ok, exit 0 | `*-ark-a1.1-*`, strips |
| 2 N-P1-4 steppers | ea79f04 | left, right, up, down chevrons, four icon classes and four names | `b4r1-static` | `*-state-assist-steppers-*` |
| 3 P1-7 finish at 768 and landscape | ea79f04, bb59b7b, 3ccaab2 | under 900 px Walk on its own row then three equal columns; 900+ four grid columns; landscape phones dock the card right at 360 px with a safe rectangle on the left; no ellipsis anywhere | `finishReport` scrollWidth, docking, clipping at 768x1024, 820x1180, 812x375, 667x375: 0 failures; card 300 px max | `*-finish-768x1024-*`, `*-finish-812x375-*`, `*-finish-820x1180-*` |
| 4 N-P1-5 Home shelf | ea79f04, 7fa0b31 | the cause was the check (three seeds overwrote each other, the catch swallowed errors). Seeds merge, no swallowed catch, the check measures chroma; unbuilt dioramas are painted grey including sky and ground | full 52/52 coloured, empty 0/52 | `*-home-*` |
| 5 N-P2-1 top bar | ea79f04 | under 420 px the chip is a ring and a count; `signReport` asserts the name is not cut | 0 failures at 375, 360 | all phone shots |
| 6 P1-11 metal rule | 251e93c | cast-metal key `name@f<n>:x,z`: both side faces one tone, toned by the angle of the true circle (lit third, base, low third), no staircase edges, no heightmap shadow acne; gourds are two rows of 300 glint texels | `check-game-metal`: 7.3 (was 2.7) | `*-temple-s5.2-*` |
| 7 4.1 the Sea and oxen | 251e93c | cup profile 3.75/4.3/4.65/4.85/4.9/5.0, oxen at radius 4.5, SEA 7.5 half-width, tests replaced and extended; oxen read below the cup | haunch 3.23, muzzle 7.37, no group meets the next | `*-temple-s5.2-*`, `s5.2-oxen-moment`, `s5.2-end` |
| 8 N-P1-3 cherubim | 251e93c | 10 high, wings 5 each level at shoulder height, head block, three feather steps; pair spans 20, tips meet | `b4r1-static` | `*-temple-s3.3-*`, dioramas 08, 17 |
| 9 N-P1-2, P1-14 a, N-P2-12 | bb59b7b | bars sit on the inner face once a covering is laid; drape folds, eave shadow line, hem, stepped-diagonal cords with pegs and peg shadow; linen ramp #e8e0cf and a 2-cubit blue/purple/scarlet repeat | `b4r1-static` | `*-tabernacle-t3.3-*`, `finish` |
| 10 P1-14 b tent | f85d853 | five-tier ridge in goat hair, door, two guy lines; camp and Noah's household | `b4r1-static` | `*-tabernacle-finish-*`, `ark-a4.2` |
| 11 N-P1-1, N-P2-9 | 3ce089e | the plain goes under water to the horizon, hills sink, overcast sky, no clouds; wet plain at a6.2; a4.2/a4.3 and a6.2 subjects | flood frames seen | `ark-a6.1-flood-t*`, `ark-a4.3-*`, `ark-a6.2-*` |
| 12 P1-10, 4.4 | e986436 | quest panel excluded from the desktop safe rectangle; s4.3 one capital; s1.2 prompt says words (en, zh, ru, CONTENT.md in step); lampstand places are gold@-1 outlines that go as stands arrive | `b4r1-static` | `temple-s6.1-*`, `s4.3`, `s1.2` |
| 13 P2-9, N-P2-3 | 4f47145 | warm shadow by material key (face flag +8), warm edge highlight not drawn in shadow, joints = slab x .86 | 8 of 50129 shadow-range pixels have R < B at s5.2 | `temple-s5.2-*` |
| 14 N-P2-2, N-P2-11 | 5440c7c | quarry as a hillside cut (five unequal ledges, worked face east side, scrub, chippings); seven-tier conifers | `b4r1-static` | `temple-s1.1-*` |
| 15 N-P2-4 | 89b30d3 | temple handles are the shared pill via `layoutHandles` | `b4r1-static` | `temple-s2.2-*` |
| 16 P2-2, P2-3, N-P2-8 | 771968e, 1c8111b | night footpath takes the plain's multiply, no green tint; dark stat icons ink-2; disabled Undo 60/65 % | `b4r1-static` | `*-dark` shots |
| 17 N-P2-5, -7, -14, -6 | 3588777 | `56px 1fr 1fr 56px` bar with Show me labelled; s5.2 note is the oxen note (en, zh, ru); labelled Turn; landscape card drops its note; root-size change re-fits the card, body capped at 60 % | `b4r1-static`, layout check | `*-state-show-me-*`, `*-state-text130-*` |
| 18 N-P2-10 | 45cde0e | trunk hanging to the knee (ears and tusks existed) | `b4r1-static` | `ark-a4.2-*` crops |
| 19 N-P2-13 | 8f26fba | dioramas carry the metal axis; Sea pieces use the cup; s5.2 sits the cup on the oxen; cherubim pieces new; s3.4 is a gold cutaway | collection check 80 dialogs | `dioramas-*-sheet.png` |
| 20 4.2 sound | a07ee20 | eight foley cues re-synthesised to the table (`scripts/audio/synth-foley.py`), three recordings cleaned, no synthetic animals, measurement script | SOUND RULES OK; peaks -6.3 to -8.8 dBFS, RMS -20.7 to -22.8 | `sound/` |
| 21 4.5, N-P2-15 | 79beef3, 89e9348 | `?game=capture&at=final`; `?game=capture&quest=<q>&moment=<kind>&t=<n>` for parade, flood, scale in the real game; parade subject frames the line | frames shot, both browsers | `*-final-card-*`, `*-parade-*`, `*-flood-*`, `*-scale-*` |
| 22 P3 list | 9f2e4ce | wood cubit rod, "System" in Theme, one count form, focus-visible Close, aligned shelf references, solid horse shadows, dimmed night bow | `b4r1-static` | strips |

## Sound: what the main session must supply

ox, camel and raven have no file; each cue plays only if a file is present, the animal is otherwise silent and the 400 ms rule holds. A recording must be CC0, public domain or CC BY, fetched from its Wikimedia Commons file page in a browser session, one file at a time, then encoded mono, 44.1 kHz, AAC 56k, 0.5 to 0.8 s, peak at or under -6 dBFS, RMS -20 +/- 1.5, 5 ms fade in and 10 ms fade out (run `python3 scripts/check-game-sound.py` on the folder). Exact paths and names:

- `public/games/sound/ox.m4a`    (a real ox or cow lowing)
- `public/games/sound/camel.m4a` (a real camel groan)
- `public/games/sound/raven.m4a` (a real raven croak)

Then, for each: edit its row in `public/games/sound/SOURCES.json` (status `shipped`, source URL, author, licence, `credit` line; Settings lists the credit of every shipped row of these three), and the row in `handoff/MANIFEST-assets.md`. The test `b4-static` P1-13 accepts either state. Nobody has listened to the eight foley cues; one person must audition once before release. One deliberate deviation from the table: the knock's upper-mode gains are .9/.7/.5, not .7/.45/.25, so 52 % of its energy is above 250 Hz.

## Open items (not met)

1. Metal rule at a rotated view: `check-game-metal` rotated Sea flank is 1.8 to 2.8 texels (limit 4): scattered dark edge texels on the Sea's lower flank when the camera is turned a quarter. The default view passes. Cause not found; it passed (5.3) before steps 13 to 16 touched the shader.
2. Step 19 partial: ark 17 bow bands, tabernacle 05 quilt (two curtains with loops and clasps), tabernacle 14 round basin (N-P3-7), ark 07 versus 13 are not redone.
3. P2-2 title framing (45 % width, horizon in frame) was not changed; judge it in the title shots. Dark lampstand outline step not done (the world has no theme). Dark flood: a faint island outline shows at the peak. The `s4.3` frame still shows the capital close to the porch wall.
4. Shot coverage gaps are listed in `INDEX.md` (B is English only; oxen groups turned one by one, 3x crops, take at 40 % of flight, s6.1 five and ten placed, s6.2 carried, are not shot; F is Chromium only).
5. Nothing was pushed. The ramp note under s5.2 is gone (there is no altar quest to carry it).
