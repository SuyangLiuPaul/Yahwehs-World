# World redesign spec: evidence (screenshots and checks)

Date: 2026-11-21/22. Spec checked: `docs/design/world-redesign-spec-2026-11-20.md` at `c2635dc` (code from `f7a665e`).

## 0. How this was produced

- Built site: `/Volumes/androidbuild/cl-world-design-review/repo/dist` (build log `build2.log`, `BUILD_EXIT=0`, 1,443 picture pages), served with `python3 -m http.server` on 127.0.0.1:8777.
- Screenshots: headless Google Chrome driven by Playwright (`/Volumes/androidbuild/cl-world-design-review/shoot.mjs`), 66 PNGs plus 2 parallel-mode shots in `/Volumes/androidbuild/cl-world-design-review/shots/`, named `<view>-<WxH>-<lang>-<theme>.png`.
  - Sizes 390x844 and 1440x900. Views: home, scenes, picture (`#p=genesis-15-1`, plus `picture-exodus13-*`), bible (`#ref=1015001`).
  - Four languages (en, zh-Hans, zh-Hant, ru) for all views. Three themes (dark, light, paper) for home and picture; scenes and bible are dark only.
- How the preferences are set (found in source): language = `localStorage['ydh.locale']` (`src/locale.ts:27,81`), or `#lang=xx` in the hash (`:70-79`); theme = `localStorage['yr.prefs.v1'].theme` (`src/gallery/chrome.ts:26-34`), no URL form. The script seeds both before load.
- Measured numbers come from `getBoundingClientRect` / `getComputedStyle` on the live pages (not from the screenshots).
- Not done: the one-time Chrome CLI `--screenshot` was not used (it cannot seed localStorage); same Chrome binary via Playwright. No 200% text, no offline, no shells.

## 1. The 12 changes

Verdict key: CONFIRMED = real screenshot and source both show the problem. FIXED = code already fixed it. WRONG = the claim does not hold.

| # | Verdict | Evidence |
|---|---|---|
| 1 Picture page: one control row, verses on first screen | CONFIRMED | At 375x812 en: site bar 0-61, `.pc-top` 61 (60 high), plate 121 (211 high), `.pc-nav` row 332 (60 high), caption 392 (143 high), tools 547 (114 high, 2 rows), first verse top y=728, tab bar top y=763: zero full verse lines above the tab bar. 390x844: first verse 738, tab bar 795. zh: first verse 711/720 (1 line, as the spec says). `picture-390x844-en-dark.png`, `picture-390x844-ru-paper.png`. Source `gallery-scenes.html:38-51` (`.pc-top`, `.pc-nav` with `#pc-prev`/`#pc-next`), `scenes-page.css:53,62`. The row is 60 px, spec says 61: trivial. |
| 2 Passage tools hierarchy, no second title | CONFIRMED | Tools are four equal capsules (`view.ts:384-390`: edition pill, parallelToggle, copyAll, whole). Wraps to 2 rows in en and ru (`toolRows: 2`), 1 row in zh. The section heading repeats the caption title (`#pc-title` "God's Covenant with Abram" and `.yr-h` "God’s Covenant with Abram"), in all four languages. `Aa`/display button only in the chapter branch (`view.ts:382`). `picture-390x844-en-dark.png`, `-ru-paper.png`. Also: the caption's second line is the summary and on this scene is only a fragment ("Covenant with Abram", ru "Завет с Аврамом."), so the page shows the same words three times (see 4.3). |
| 3 Home on a phone | CONFIRMED | At 375: `.hm-plate` and `.hm-copy` are the same box (61, 359 high); `.hm-copy` has a `linear-gradient(... rgba(10,30,54,.9) ...)`; kicker, title, reference, two buttons, `#hm-edition` (y 365) and the day stepper sit over the picture's lower part. Books are 39 capsules (`tileRadius 999px`) wrapping in a ragged cloud; segment reads "Old · 777 / New · 666". Title 30/36 px at 375 and 1440. At 1440 (>=768) tiles are already 4 px-radius rectangles in a grid (`home.css:83-84`) and the copy has no gradient: matches the spec. `home-390x844-en-dark.png`, `home-390x844-ru-light.png`, `home-1440x900-en-paper.png`. |
| 4 A picture is never a blank rectangle | CONFIRMED (by source; not reproduced offline) | `media.ts:54` adds `.is-failed` on error; `chrome.css:241-243` paints a blank radial gradient over the whole plate; the thumbnail is never used as a stand-in (`media.ts:36-59`, thumbnails only for `kind: 'thumb'`). Before load a plate shows the lqip gradient (`media.ts:40-41`), so "blank" is a soft colour, not nothing. Not reproduced: needs offline/slow run. |
| 5 Tokens: shapes, contrast | CONFIRMED | Plate edge is `--line`: computed border colour on a card plate is `rgb(36,71,110)` = #24476e, 1.76:1 on #0a1e36 (my WCAG calc). Dark `--ink-4` #557291 = 3.36:1 on ground. Dark `--gold-dim` #b68422 on surface-hi #1a406b = 3.17:1 (`tokens.css:19`), kicker uses it (`chrome.css:186`). One small difference: the reader's `--yr-edge` #46709f on panel #0f2a49 computes to 2.82:1, not the spec's 2.60:1 (panel colour is the spec's reading; direction is the same). Capsule used for phone book tiles confirmed (above). |
| 6 Bible page: chapter once, segmented control | CONFIRMED (the `i` wrap not reproduced) | `.yr-title` "Genesis 1/15" is visible: top 200, height 33 (clip `auto`, position static); bar shows chapter too, then the section heading: three names (`bible-390x844-en-dark.png`). `.yr-seg` radius 999 px with `overflow:hidden` (`reader.css:88`); selected button radius 0 with an inset 1 px ring (`reader.css:90`, measured `0px`, `inset 0 0 0 1px`): a square thumb in a capsule. `.yr-aa` has no border (measured 0 px), bare "Aa". Heading `i`: `.yr-hd` is `flex; nowrap; align-items:flex-start` (`reader.css:130`); in `bible-parallel-390x844-*.png` (Genesis 15, bsb + cuvs) the `i` stays on the heading line, so the wrap needs a longer heading as in the spec's zh-Hans shot; not reproduced. |
| 7 One place for reading settings | CONFIRMED | Surface pills only on Home (`verify-gallery-ui.mjs:818`, home footer); `Aa` only in chapter view (`view.ts:382`); edition on hero (`#hm-edition`), picture tools and Bible bar. Globe menu is language only (`lang.ts`). |
| 8 Scenes header and strip | CONFIRMED | `.sc-head` three lines ("1,443 幕 · 66 卷", "全部画卷", "按正典顺序，全部书卷"), `min-height:154px` (`scenes-page.css:12`). Strip: `scrollWidth 5744` in `clientWidth 1384`, `mask-image: none`, no `scroll-padding`; clipped capsule at the right edge in `scenes-1440x900-zh-Hans-dark.png` ("以斯") and at 390 (`Lev`, `scenes-390x844-en-dark.png`). Strip is not sticky (no `sticky` in `scenes-page.css` except `.pc-right`). |
| 9 Picture page 768+: composed left column | CONFIRMED | Only `.pc-right` is sticky (`scenes-page.css:83`); `.pc-left` is not. At 1440x900 the caption ends at about y=775 and the left column is empty to y=900; plate 812x457 (`picture-1440x900-en-dark.png`). |
| 10 Scene cards | CONFIRMED | `.sc-card .cap` is `-webkit-line-clamp:2; min-height: 2*1.3em` (`scenes-page.css:31-34`); the reference sits after it, so one-line titles leave a gap; visible on every zh card (`scenes-1440x900-zh-Hans-dark.png`) and en one-line titles ("The Creation", `scenes-390x844-en-dark.png`). |
| 11 Sheets | CONFIRMED (source only) | `.gx-opt .lic` is a bordered tag (`chrome.css:297`); two sheet systems (`gx-sheet` vs reader `yr-sheet`). Not shot (sheets not opened). |
| 12 Four-language / large-text rules | CONFIRMED (source only) | No `text-wrap` or `hyphens` anywhere in `src/gallery/*.css` (grep empty). Russian tools row wraps to two rows in measurement (above). 200% not shot. |

Already fixed in code, as the spec said, and confirmed in the new shots: paper/light surface recolours the whole page (`home-1440x900-en-paper.png` is paper-coloured, not navy); two columns from 768; globe language menu (4 buttons gone).

## 2. "Lord Yahweh" and the church rule (Yahweh, never Lord)

### 2.1 Where Genesis 15:2 comes from

- It is in Words' own data: `harvest-words/assets/bsb-yhwh.json`, id `001015002`: "But Abram replied, “O Lord Yahweh, what can You give me ...”". Sword's `bsb-yhwh.json` has byte-identical text for this verse. World pins Words' bytes (`src/reader/sources.lock.json`) and prints them; `src/reader/text.ts:40` applies the same rule (`Lord GOD` -> `Lord Yahweh`).
- Source of the string: plain BSB (`assets/bsb.json`) reads "O Lord GOD" (Hebrew Adonai YHWH, small-caps GOD). The Yahweh edition replaces GOD with Yahweh and leaves the Hebrew `Adonai` as "Lord". Words (`lib/constants/text_patterns.dart:125,135`) and Sword (`text_patterns.dart:90,100`, `bible_versions.dart:139-150`) both document and keep "Lord GOD" -> "Lord Yahweh" deliberately; Sword's file records the choice as "AN OPEN QUESTION FOR THE OWNER, recorded rather than decided". So the three apps are consistent with each other, but all three print the word "Lord" next to the name, which the church rule forbids.

### 2.2 Counts (verses whose text has "Lord" beside the name; stored bytes of the six World editions)

| edition | Words harvest | Sword harvest | pattern |
|---|---|---|---|
| bsb-yhwh | 483 | 484 | Lord Yahweh 293 / Lord [Yahweh] 186-187 / Yahweh the Lord 3 / Lord, Yahweh 1 (occurrences) |
| web-yhwh | 304 | 304 | Lord Yahweh (file byte-identical in both apps) |
| cuvs-yhwh (zh-Hans) | 482 | 482 | 主雅伟 (主人 excluded) |
| cuvs-yhwh-tr (zh-Hant) | 482 | 482 | 主雅偉 |
| rst-yhwh | 17 | 17 | Яхве, Господи / Яхве Господу (Владыка Яхве in Gen 15:2) |
| rst | 0 | 0 | (no name restored) |

Regexes are mine, with a tolerance of a short gap between the words; they are counts of stored text, before the display rule. Other "Lord" in the same editions: bsb-yhwh has about 565 more verses with a bare mixed-case "Lord" (kyrios/Adonai) and 110 with small-caps LORD, which the display rule turns into Yahweh (and which Revelation 19:16 correctly keeps). Words vs Sword bsb-yhwh differ in 224 verses, only in footnotes (Sword keeps 237 `<note:>`); the "Lord" forms are the same except 1-3 verses.

What differs: Words stores the NT quotation as `Lord [Yahweh]` (186 verses; bracket = the ministry's editorial claim) and Sword the same; and Words' Gen 15:2 is plain.

### 2.3 What to do (for the owner; not decided here)

World can only change this in its own display layer (`text.ts`), not in the pinned bytes. Options: (a) add a World display rule that prints `Lord Yahweh` as `Yahweh` (what the printed Hebrew Adonai YHWH would then lose is the owner's call), which would make World differ from Words and Sword; (b) leave it and fix it once in Words and Sword, whose data World pins. Note that the Chinese editions print 主雅伟 (主 = Lord) the same way in 482 verses each, so the rule question covers them too. This is a church-language decision, flagged as spec open point 4. It is on the first Genesis 15 screen of every English picture page (`picture-1440x900-en-dark.png`, verse 2).

## 3. The corner emblem

- What it is: a small badge baked into the picture pixels at the top-left. Genesis 15 = four gold cubes. Exodus 13-1 = a small tent (not a campfire as the spec said). The same kind of badge appears on every scene card (a globe, a sun, a house; see `scenes-390x844-en-dark.png`), so it is a system, not two pictures.
- Plate corner: `.gx-plate` has `border: 1px solid` and `border-radius: var(--r-2)` = 10 px with `overflow:hidden` (`chrome.css:228-232`). The picture-page plate has radius 0 below 768 px (`scenes-page.css:60`) and 10 px from 768 (`:82`); home hero the same (`home.css:19,71`); cards are always 10 px.
- Measured on Genesis 15 and Exodus 13 (4x crops, with and without the radius: `/Volumes/androidbuild/cl-world-design-review/emblem/plate-*-r10.png`, `-r0.png`): at 1440 (plate 812 px wide) the cubes start about 12.5 px from the left edge and 9.5 px from the top; the tent about 11 px from the left, 17 px from the top. At 768 (plate 420 px wide) Genesis 15 starts at about 6.7 px / 5 px. In every case the nearest drawn point is outside the 10 px arc: **the emblem is not cropped on these two pictures at 10 px, and the spec's statement that the radius crops it is not confirmed for them.** (The phone picture page has radius 0.)
- Across a sample: the reviewer's detector (`emblem/detect.py`, `batch400.json`) found a badge bounding box in 274 of 400 random scenes (heuristic; it misses Exodus 13 and may add false boxes; boxes are rectangles, so the result is conservative). Counting a box as cropped when its top-left corner falls outside the quarter circle:

  | plate width (CSS px) | where | cropped at r=10 | largest radius with 0 cropped |
  |---|---|---|---|
  | 812 | picture page 1440 | 0 of 274 | 11 px |
  | 420 | picture page 768 | 28 | 7 px |
  | 260 | card, 1440 grid | 49 | 6 px |
  | 170 | card, phone grid | 92 | 5 px |

- **Safe radius: 5 px keeps every sampled badge whole at every width from 170 px up** (a flat `--r-plate: 5px` on plates). To keep the 10 px look on large plates: `border-radius: min(var(--r-2), 1.4cqw)` on a container-query plate gives 10 at 812 (limit 11), 5.9 at 420 (limit 7), 3.6 at 260 (limit 6), 2.4 at 170 (limit 5). Do not add inset or padding: the badge is in the pixels. Verify per id with the two-render diff above. (Caveat: the sample is 274 detections, not all 1,443 scenes.)

## 4. Things in the screenshots the spec missed

1. **Parallel mode clips the edition tag at the right edge** on a phone: "BSB-Y" and "雅伟版" are cut at x=390 (`bible-parallel-390x844-zh-Hans-dark.png`, and the en one).
2. **The Chinese UI shows English chapter names and headings in the Bible page** when the first edition is English ("Genesis 15", "God's Covenant with Abram" above a Chinese caption "神与亚伯兰立约"; `bible-parallel-390x844-zh-Hans-dark.png`). By design (heading follows the first edition) but looks like a missing translation.
3. **The picture page prints the same words three times, not two**: title, the short summary ("Covenant with Abram"), and the reader heading, in en and ru (`picture-390x844-ru-paper.png`: "Завет Бога с Аврамом / Завет с Аврамом. / Завет Бога с Аврамом"). The summary is a fragment on this scene.
4. **Apostrophe mismatch**: caption title uses a straight `'` ("God's"), the reader heading a curly `’`/`′` ("God′s") on the same screen.
5. **Hero scrim vs light theme**: on Light and Paper the home hero stays a dark navy block with white text over the picture (`home-390x844-ru-light.png`): a two-tone page. The spec lists this under the picture page as "fixed in code", but on the home hero it is still there.
6. Edition capsule label on Russian is "СП (Яхве)", on zh-Hans home the same; fine.
