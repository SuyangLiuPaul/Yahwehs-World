# Yahweh's World / 雅偉之界 1.0.0: redesign spec

Date: 2026-11-20. Author: design lead (Fable). Status: proposal for the implementer and the reviewer. No app code is in this commit.

Scope: the gallery surface only, which is what ships in 1.0.0: home `/`, scenes `/scenes.html` with the picture page and its reader (`#p=<id>`), and the Bible page `/bible.html`. The globe, the 3D walks and the labs are not touched.

Read from: branch `gallery/shell-1` at `f7a665e`.

## 0. Read this first

**The idea in one line.** This is a picture book with the Bible beside it. The picture must be the first thing on every screen it appears on, the verses must be reachable without scrolling past furniture, and the controls must be quiet enough that neither is competing with them. Today the furniture wins: on a phone the picture page spends more height on rows of buttons than on the picture.

**Three rules the whole spec follows.**

1. *Picture first, words second, controls third.* Nothing sits on top of a picture. A control row has to earn its 52 px.
2. *Three control shapes, each with one job.* A **button** (capsule) does something. A **tile** (10 px rectangle) goes somewhere. A **chip** (capsule, toggles) filters. Today every one of these is the same outlined capsule, which is what makes the app read as generic.
3. *Gold marks the current thing and the one primary action.* It is already the rule in `src/gallery/chrome.css`; this spec tightens where it is used as text.

**About the evidence.** The screenshots in the repo are from 3 and 4 November. The code has moved since (the four-button language switch became a globe menu, the reading surface now recolours the whole page, the two-column layouts start at 768 px instead of 900). Every point below was checked against the source at `f7a665e`; where a screenshot shows something the code has already fixed, the point says so and asks only for a fresh screenshot. `docs/evidence/shell-2026-11/` is not in git: the 17 files exist only in the working tree at `/Volumes/androidbuild/globe-shell` and should be committed or re-shot.

**What was not verified.** I did not run the app. Pixel measurements are taken from the 2x screenshots and from the CSS, not from a live page. The contrast ratios in section 3 are computed from the hex values (WCAG 2 formula), not measured on a screen.

**Budget.** The six MUST items are about two days for one engineer (M + M + M + S + S + M). The six SHOULD items are a further day and a half. If only two days exist, ship the MUSTs.

**Checks that constrain the design** (found by reading the scripts; the spec is written to keep them green without editing them):

| Constraint | Where |
|---|---|
| Both bars list Home, Bible, Scenes in that order | `scripts/verify-gallery-ui.mjs:57` |
| The language menu has exactly four `role="menuitemradio"` rows | `verify-gallery-ui.mjs:185-191` |
| `#pc-feedback` is a 44 px target inside the box of `.pc-top`, beside Share | `verify-gallery-ui.mjs:425-427` |
| `#pc-back`, `#pc-share`, `#pc-feedback`, `#pc-prev`, `#pc-next` lie inside the side safe-area insets at 466 px (iPhone Duo) | `verify-gallery-ui.mjs:314-317` |
| `#pc-plate img` has `src` `/pictures/full/<id>.webp` (so a plate may hold only one `<img>`) | `verify-gallery-ui.mjs:331` |
| `.yr-passage .yr-h` first heading text is present; 12 verses first; `[data-act="whole"]` exists once and opens the chapter | `verify-gallery-ui.mjs:334-367`, `verify-reader-robustness.mjs:625` |
| `#hm-edition` on home opens the edition sheet and takes focus back | `verify-gallery-ui.mjs:219-236`, `verify-ru.mjs:139`, `gallery-shots.mjs:36` |
| `.hm-theme-pills [data-read]` on home: four pills, one row, pressing one recolours the home page | `verify-gallery-ui.mjs:818-831` |
| `#hm-books a` exist (more than 20), also offline | `verify-pwa.mjs:224` and 20 other waits |
| The phone hero contrast scan measures `#hm-kicker`, `#hm-title`, `#hm-ref` against the body ground when `.hm-copy` has no gradient, and against the scrim when it has one | `verify-gallery-ui.mjs:44-90` |
| `src/gallery/scenes-page.css` must still contain the literal rule heads `.pc-top {`, `.pc-nav {`, `.pc-caption {`, `.passage {`, `.sc-head {`, `.sc-grid {`, `dialog.gx-fs .gx-iconbtn {` | `scripts/verify-shell.mjs:276` |
| No bar or tool button may clip its label; reading containers stay selectable | `verify-reader-robustness.mjs:211, 429` |
| `.yr-tag` reads `©` / `Public domain` in the edition sheet | `verify-gallery-ui.mjs:226` |

---

## 1. Diagnosis

Screenshot paths are relative to `docs/evidence/`. `g/` = `gallery-2026-11/`, `s/` = `shell-2026-11/` (untracked, see above).

### 1.1 The picture page (the product's core) is mostly furniture on a phone

- **Three rows of chrome surround a 211 px picture.** At 375 x 812 the stack is: site bar 61 px, a row with back / reference / share / flag 61 px, the picture 211 px, a row holding only two arrows and the words Previous and Next 61 px, the caption, then four capsules that wrap to two rows in English and Russian. The first verse starts at about y = 750 of 812, under the tab bar: **no Bible text is visible on the first screen.** `g/r4-name/picture-375x812-zh-Hant-dark.jpg` (one verse line visible, and only because Chinese fits the four capsules on one row), `g/shots/picture-375x812-en-dark.jpg` (zero lines), `g/shots/parallel-375x812-ru-paper.jpg` (zero lines).
- **The same words are printed up to three times.** "God's Covenant with Abram" is the caption title and, 250 px lower, the reader's section heading in the same face and weight. "Genesis 15:1-21" is in the top row and again in the caption. `g/shots/picture-375x812-en-dark.jpg`, `g/shots/picture-1440x900-en-dark.jpg`.
- **Four equal capsules, no hierarchy.** Edition, Parallel, Copy and Read the whole chapter are drawn identically. One is a setting, one a toggle, one an action, one a navigation. "Read the whole chapter" is offered before the reader has read a verse; it belongs where the excerpt ends. `g/shots/picture-375x812-en-dark.jpg`, `g/shots/picture-768x1024-en-light.jpg`.
- **Previous / Next has a row of its own.** Two arrows pinned to the edges with 250 px of nothing between. `g/shots/picture-375x812-en-dark.jpg`.
- **No way to change text size or the reading surface from here.** The `Aa` sheet exists only on the Bible page (`src/reader/view.ts:382`, chapter view only); the surface pills exist only at the foot of Home. A reader who opens a shared picture link in Paper at night has to leave the page to fix it.
- **Tablet and desktop: the left column runs out.** At 1440 x 900 the caption sits under a 455 px picture with about 120 px of empty ground below it, and the picture scrolls away while the passage column stays (the right column is sticky, the left is not). `g/shots/picture-1440x900-en-dark.jpg`.
- **iPad portrait showed the phone layout with a 780 px empty plate.** `s/ipad-picture.png`. The layout part is fixed in code (`scenes-page.css` two columns from 768; commit `3d6a033`); the empty plate is not (see 1.6). Needs a fresh screenshot.
- **Two-tone page on a light surface.** Dark picture block over a paper passage: `g/shots/parallel-375x812-ru-paper.jpg`, `g/shots/picture-768x1024-en-light.jpg`, `s/ipad-picture.png`. Fixed in code (`chrome.css` `html[data-surf]` recolours the page). Needs a fresh screenshot to confirm the join is gone.

### 1.2 Home

- **The phone hero hides the picture it is presenting.** A 16:9 picture is cropped to 4:3, then a navy scrim and seven controls (kicker, title, reference, two buttons, edition capsule, day stepper) cover its lower two thirds. In English the two buttons stack, so the copy is taller than the picture's visible part. `g/shots/home-375x812-en-dark.jpg`, `g/r4-name/home-375x812-ru-dark.jpg`, `g/shots/home-768x1024-en-dark.jpg` (the 768 case is fixed in code; phones are not).
- **Controls that do not belong to the hero.** The edition capsule is a reading setting; it has nothing to do with today's picture and is the only place on Home it can be changed. The `< Today >` stepper only goes backwards, and its label repeats the kicker ("Today's scene · Nov 3" above, "Today" below). `g/shots/home-375x812-en-dark.jpg`.
- **The book index is a ragged cloud.** 39 (Old) or 27 (New) capsules of different widths wrapping wherever they fall; no grouping, no rhythm. It is the main way into 1,443 pictures and it looks like a tag list. `g/shots/home-375x812-en-dark.jpg`, `s/ipad-home.png`, `s/android-home.png`. At 1440 it is already an aligned grid of rectangles and looks right: `g/shots/home-1440x900-en-paper.jpg`.
- **"777" and "666".** The segmented control reads "Old · 777 | New · 666". The counts are true, but those two numbers side by side on a church's home page are a distraction the design does not need. `g/shots/home-375x812-en-dark.jpg`.
- **Settings are buried.** The reading surface (System / Dark / Light / Paper) is the fifth thing in the third footer column, between a note about Russian and the Privacy link. `g/shots/home-1440x900-en-paper.jpg` (also shows the old bug: "Paper" pressed, page still navy; fixed in code).
- **Desktop hero type is timid.** The title is 30 px beside a 716 px picture; the copy block floats in the middle of a column with nothing anchoring it. `g/shots/home-1440x900-en-paper.jpg`.

### 1.3 Scenes (browse)

- **A reserved gap inside every card.** The title box is reserved at two lines and the reference sits under it, so a one-line title leaves a hole between title and reference. In Chinese almost every card has it. `g/r4-name/gallery-1440x900-zh-Hans-dark.jpg`, `g/r4-name/gallery-375x812-en-dark.jpg`.
- **A 69-item strip in one scrolling row.** All / Old / New, a divider, then 66 book capsules. The strip is cut hard at both screen edges (a sliver of a capsule shows at x = 0) with no fade to say it scrolls. `g/r4-name/gallery-375x812-en-dark.jpg`.
- **Three lines of heading for one fact.** "1,443 SCENES · 66 BOOKS", then "Genesis", then "83 in this book · Old Testament". The first line never changes and is not about this view.
- **Night pictures dissolve into the page.** The plate edge is `--line` `#24476e` on `#0a1e36`: 1.76:1. `g/shots/picture-1440x900-en-dark.jpg` (the top of the Genesis 15 sky has no visible edge).

### 1.4 Bible page

- **The chapter is named three times before a verse.** Site bar "Bible", chapter bar "Genesis 15", then an H2 "Genesis 15", then the section heading. On a phone that is about 230 px. `g/r4-name/reader-375x812-en-dark.jpg`, `s/ipad-bible-ru.png`.
- **The segmented control's selected segment is a square inside a capsule.** The gold inset ring is rectangular while the container is round, so "Verses" has a square right edge. `g/r4-name/reader-375x812-en-dark.jpg`, `s/ipad-bible-ru.png`.
- **`Aa` floats.** A bare serif "Aa" beside the segmented control, no outline, no alignment partner. `g/r4-name/reader-1440x900-en-dark.jpg`.
- **Parallel labels wrap the heading's `i` onto its own row.** `g/shots/reader-parallel-375x812-zh-Hans-dark.jpg`: the heading is one character too long, so a lone circle sits on a line by itself.
- What is good and stays: the measure (40 rem), the verse-number gutter, Spectral for the text, the plate inside the chapter with its caption. `g/r4-name/reader-1440x900-en-dark.jpg`.

### 1.5 Language, edition and settings controls

- **Language.** Old shots show four 24 px buttons (`g/shots/home-375x812-en-dark.jpg`); the globe menu replaced them (`g/r4-name/home-375x812-ru-dark.jpg`, `verify-gallery-ui.mjs:170-214`). Good. Nothing to change in behaviour.
- **Edition sheet: licence stamps.** Every row carries a boxed tag (`©`, `CC0`, 公有领域) beside the radio. Eight boxes down the right edge make a choice of Bible look like a compliance table, and in a Chinese interface the English editions' tags are Chinese while their names are English. `g/shots/sheet-375x812-zh-Hans-dark.jpg`.
- **Two sheet systems.** `dialog.gx-sheet` (feedback, licences, install; has a grabber) and `dialog.yr-sheet` (editions, display, chapter picker; has a "Done" text button and a ruled header). Same radius, different headers. `g/shots/sheet-375x812-zh-Hans-dark.jpg` against `g/shots/feedback-375x812-en-dark.jpg`.
- **Settings have no home.** Language is in the bar on every page; edition is on the hero, the picture page and the Bible bar; text size is on the Bible page only; surface is in the Home footer and the Bible `Aa` sheet. Four settings, five places, no page that has all of them.

### 1.6 Empty, loading and offline states

- **A picture that has not arrived is 700 px of blank navy.** In every shell the full pictures come from the site (`docs/gallery-shells.md` section 1); before they load, or offline, the hero and the picture page show an empty radial gradient with no word and no way out. `s/ipad-home.png`, `s/android-home.png`, `s/duo-after-picture.png`, `s/ipad-picture.png`. In code a failed full picture adds `.is-failed`, which paints the same blank gradient (`chrome.css` `.gx-plate.is-failed::after`); the thumbnail, which is bundled in every shell, is never used as a stand-in (`src/gallery/media.ts:36-59`). **For an App Review tester on hotel Wi-Fi this is the first screen.**
- **Held scenes are handled well.** A plain plate and one line of words (`g/shots/held-375x812-en-dark.jpg`, `media.ts:41-47`). Keep.
- **The 404 page is fine** but its three "doors" are the generic outlined capsules again. `g/r4-name/404-375x812-en-dark.jpg`.
- **Failure messages exist and are named** (home book list, scene list, feedback). Keep the words; restyle with the tokens below.

### 1.7 iPhone, iPad, Mac

- **iPhone.** Everything in 1.1 and 1.2. The tab bar and safe areas hold (`s/duo-after-picture.png`).
- **iPhone Duo.** The right 84 px inset is respected by the controls, but the result is a visibly lopsided bar and hero. `s/duo-after-picture.png`. Acceptable for 1.0.0; the new single control row must be re-measured there.
- **iPad.** Old shots show phone layouts stretched to 834 px (`s/ipad-home.png`, `s/ipad-picture.png`). Code now switches at 768. The Bible page on iPad is the best screen in the app (`s/ipad-bible-ru.png`). No iPad landscape screenshot exists.
- **Mac.** No Mac screenshot exists (`docs/store-listing/world-1.0.0.md`, Screenshots needed). The 1440 web shots stand in. Open point: on a 1280 x 800 window the picture page's left column needs the max-height rule in change 9, or the caption falls below the fold.
- **Android.** `s/android-home.png` shows a dark status-bar clock on the dark bar; `s/android-after-statusbar.png` exists as the fix. Re-shoot.

### 1.8 Things I noticed that are outside this spec

- A small emblem (gold cubes on Genesis 15, a campfire on Exodus 13) sits in the top-left corner of some pictures, in the pixels. The plate's 10 px corner radius crops it. `g/shots/picture-1440x900-en-dark.jpg`, `g/shots/held-375x812-en-dark.jpg`. Picture data, not design; see section 6.
- Genesis 15:2 in BSB (Yahweh) reads "O Lord Yahweh". `g/r4-name/reader-375x812-en-dark.jpg`. Edition text, not design; see section 6.

---

## 2. Changes, in priority order

Effort: S = up to 2 hours, M = half a day, L = a day or more. "All" under affects = four languages, three surfaces, every platform.

### 1. MUST: Picture page: one control row, and verses on the first screen

**What.** Fold the Previous / Next row into the top row as a stepper, and tighten the caption.

- Phone top row (52 px): `[back] [‹ 30 / 83 ›] ........ [share] [flag]`. The stepper is `#pc-prev`, the counter, `#pc-next`. The reference leaves this row (it is in the caption).
- From 768 px: `Genesis · 30 / 83 ........ [‹] [›] [share] [flag]`, `#pc-back` stays hidden as today.
- Caption order: title (display, `--fs-600`), reference (mono, `--fs-200`), summary (`--fs-400`, at most three lines on a phone, the rest behind the existing full text on wider screens), credit (`--fs-100`).
- The counter is numbers only and is capped: `font-size: min(var(--fs-200), 18px)`, so at 200% text the row still fits 375 px (5 x 44 + 110 + gaps = 346 of 359).

**Why.** 1.1: a whole row for two arrows, no verse above the fold. Target: at 375 x 812 in English the first verse line starts at or above y = 580 and at least four verse lines are above the tab bar.

**Files / selectors.** `gallery-scenes.html` (`.pc-top`, `.pc-nav`: move `#pc-prev`, `#pc-next` into `.pc-top`; keep `#pc-prev-t`, `#pc-next-t` as `.gx-sr`); `src/gallery/scenes-page.css` (`.pc-top`, `.pc-nav`, `.pc-caption`, new `.pc-step`; **keep a `.pc-nav {` rule head in the file** even if the element is empty, for `verify-shell.mjs:276`); `src/gallery/scenes-page.ts` `paintPicture` (`#pc-pos` text becomes `pos / total` on phones and `book · pos / total` from 768; use two spans and CSS, not a resize listener).

**Effort** M. **Risk** medium: `verify-gallery-ui.mjs:314-317` measures all five buttons inside the Duo insets and `:425-427` wants the flag inside `.pc-top`; both still hold by construction but must be re-run. **Affects** all; tightest in Russian at 200% and on iPhone Duo.

### 2. MUST: The passage beside the picture: a hierarchy for its tools, and no second title

**What.**

- Tools row, one line in all four languages: `[Edition ▾]` (outlined capsule, the only outlined thing), `Parallel` (chip: text only until pressed, then gold wash), then at the far end a 44 px copy **icon** button with the existing label as `aria-label`, and an `Aa` icon button that opens the reader's existing display sheet (text size, surface).
- "Read the whole chapter ›" moves to the foot of the passage, after "Show the other N verses", as a full-width quiet row. It keeps `data-act="whole"`.
- The reader's first section heading inside `.passage` is demoted to a running head: reading face, `--fs-400`, weight 600, `--ink-2`, with a 24 px gold hairline above it. It is no longer a second title; when it differs from the picture's caption it still reads as the Bible's own heading.

**Why.** 1.1: four identical capsules wrapping to two rows, the title twice, no text-size control on this page.

**Files / selectors.** `src/reader/view.ts:362-392` (the passage branch of the tools: icon for `copyAll`, add `data-act="display"` which the chapter branch already has, move `whole` into the foot built at `:333-335`); `src/reader/reader.css` is **not** edited: restyle from the host in `src/gallery/scenes-page.css` under `.passage` (`.passage .yr-tools`, `.passage .yr-pill[data-act="parallelToggle"]`, `.passage .yr-hd:first-child .yr-h`, `.passage .yr-foot [data-act="whole"]`).

**Effort** M. **Risk** medium: `tests/reader/*.test.ts` and `verify-reader-robustness.mjs` read `.yr-tools` and `.yr-foot .yr-btn` text; the whole-chapter button moving into the foot adds a button to `.yr-foot` and must not clip (`:429`). The copy button becoming an icon removes a visible label that `verify-gallery-ui.mjs:398` compares (`label === copy`): keep the word in a `.yr-sr` span inside the button so `innerText` is unchanged, and confirm. **Affects** all; biggest gain in English and Russian, where the row wrapped.

### 3. MUST: Home on a phone: the picture uncovered, the index in order

**What.**

- Phone hero: the picture full-bleed at its own 16:9, **nothing over it**. The copy sits below on the ground: a kicker row (`TODAY'S SCENE · NOV 20` with the day stepper's two arrows at its right end), the title, the reference, then one row with the gold "Read the passage" and the quiet "Browse the scenes". `#hm-day` becomes `.gx-sr` (the kicker already says the day). `.hm-copy` loses its gradient below 768, which the contrast scan handles (`verify-gallery-ui.mjs:65`: no gradient means it measures against the ground).
- `#hm-edition` leaves the hero and joins the reading settings (change 7 if done; otherwise it moves to the head of the "By book" section's right edge on wide screens and under the lede on phones). It keeps its id and behaviour.
- Book index: the 1440 grid of rectangular tiles (name left, count right) at every width. Two columns on a phone, `repeat(auto-fill, minmax(11rem, 1fr))` from 768 as today. Tiles are grouped under small headings: Law, History, Wisdom, Prophets / Gospels and Acts, Letters, Revelation (strings in section 6; group boundaries are a constant in `home.ts`, no data change).
- The Old / New control drops its counts: "Old Testament | New Testament" (旧约 | 新约, 舊約 | 新約, Ветхий Завет | Новый Завет). The per-book counts stay on the tiles.
- From 1024 px the hero title uses the new `--fs-800`.

**Why.** 1.2: the hero hides its own picture; the index is a tag cloud; 777 / 666.

**Files / selectors.** `home.html` (`.hm-copy`, `.hm-row`, `.hm-sub`, `.hm-days`, `.hm-seg`); `src/gallery/home.css` (the `@media (max-width: 767px)` block, `.hm-plate .gx-plate`, `.hm-copy`, `.hm-books`, `.hm-books a`, new `.hm-group`); `src/gallery/home.ts` (book list render: wrap in groups, keep every tile an `<a>` inside `#hm-books`; `.hm-seg` labels); `--hero-scrim` in `chrome.css` becomes unused on phones (keep the token; the 404 and any future over-picture text may want it).

**Effort** M. **Risk** low to medium: `#hm-books a` must still appear, also offline (`verify-pwa.mjs:224`); `.hm-books { min-height }` reservation must be recomputed for the grouped grid so nothing jumps when data arrives. **Affects** phones most (all four languages); tablets and desktop get the groups, the labels and the larger title.

### 4. MUST: A picture is never a blank rectangle

**What.** A full-size plate paints in three steps: the colour gradient that is already there, then the **thumbnail** as a CSS `background-image` on the `.gx-plate` span (bundled in every shell, cached on the web from the grid), then the full picture fading in over it. If the full picture fails, the thumbnail stays, and a quiet line under the plate says so with a Try again button:

- en "The full picture needs a connection." / "Try again"
- zh-Hans "原图需要联网才能载入。" / "重试"
- zh-Hant "原圖需要連線才能載入。" / "重試"
- ru "Полное изображение загружается только при подключении к сети." / "Повторить"

The line is HTML under the plate, never over it. Applies to the home hero, the picture page and the full-screen view.

**Why.** 1.6: the first screen of every shell before the network answers.

**Files / selectors.** `src/gallery/media.ts` `plate()` (for `kind: 'full'`: set `backgroundImage: url(thumb), <gradient>`, `background-size: cover`; do **not** add a second `<img>`, `verify-gallery-ui.mjs:331` reads `#pc-plate img`); `src/gallery/chrome.css` (`.gx-plate.is-failed::after` no longer covers the plate; new `.gx-plate-note`); `scenes-page.ts` and `home.ts` (render the note when `.is-failed` is set; retry re-creates the plate).

**Effort** S. **Risk** low: one extra thumbnail request per full plate on the web (about 30 kB, usually cached); re-run `node scripts/check-budget.mjs --profile gallery`. Held scenes return before any of this (`media.ts:41`), so `verify-gallery-ui.mjs:613` is unaffected. **Affects** all; decisive on the native shells.

### 5. MUST: Tokens: three control shapes, a display size, and the contrast that is missing

**What.** Apply section 3. In short: a control-outline colour that reaches 3:1 (`--edge`), placeholder and disabled text that reach 4.5:1 (`--ink-4`), a gold for text (`--gold-text`), a visible plate edge (`--plate-edge`), a larger display step (`--fs-800`), gutter and section-gap tokens in place of the literals 24 / 26 / 28 / 34 px, three elevation levels in place of one shadow, and the shape rule: capsule for buttons and chips, `--r-2` rectangle for tiles, fields and plates.

**Why.** 1.3 (night pictures dissolve), 1.2 and 1.6 (everything is the same outlined capsule), and the measured failures in section 3.

**Files / selectors.** All new values go in the gallery scope in `src/gallery/chrome.css` (`html[data-surface="gallery"]` and its `[data-surf="light"]`, `[data-surf="paper"]` blocks). **`src/tokens.css` is not edited**: it is shared with the hidden globe surface. Consumers: `.gx-pill`, `.gx-btn.quiet`, `.gx-search`, `.gx-plate`, `.gx-kicker`, `.gx-pal-field input::placeholder`, `.hm-books a`, `.sc-strip button`, `.hm-seg`, and the reader from the host: `html[data-surface="gallery"] .yr { --yr-edge: var(--edge); }`.

**Effort** S. **Risk** low; re-run the contrast parts of `verify-gallery-ui.mjs` (lines 559, 604, 745-807). **Affects** all three surfaces, all languages.

### 6. MUST: Bible page: say the chapter once, and fix the segmented control

**What.**

- `.yr-title` (the H2 "Genesis 15") is visually hidden on the Bible page (clip, not `display: none`: it is focused on navigation and read by `verify-gallery-ui.mjs:366, 567`). The chapter bar already names it.
- The segmented control's selected segment becomes an inset thumb: 3 px inset, capsule radius, `--gold-wash` fill, gold text, no rectangular ring. Same treatment for `.hm-seg` on Home so the two match.
- `Aa` becomes a 44 px outlined icon button at the right end of the tools row (`margin-inline-start: auto`).
- In parallel layout the heading's `i` button stays on the heading's first line (`.yr-hd { align-items: first baseline }`, heading text wraps beside it).

**Why.** 1.4.

**Files / selectors.** Host-side only, in `src/gallery/reader-page.css`: `html[data-surface="gallery"] .yr-chapter .yr-title`, `.yr-seg`, `.yr-seg button[aria-pressed="true"]`, `.yr-aa`, `.yr-hd`. `src/gallery/home.css` `.hm-seg`.

**Effort** S. **Risk** low; `verify-reader-robustness.mjs` clip checks on `.yr-tools button`. **Affects** all; saves about 60 px on phones.

### 7. SHOULD: One place for reading settings

**What.** The globe button's menu gains a second section under the four languages: "Appearance" with the four surfaces as a `role="group"` of `aria-pressed` buttons (not `menuitemradio`, so the four-readings check holds), and one row "Bible edition ›" that opens the existing edition sheet. The button's icon stays the globe; its label becomes "Language and appearance" (语言与外观 / 語言與外觀 / Язык и оформление) while the tested `aria-label` pattern "Language: English" is kept as the prefix. The Home footer pills stay where they are (they are tested), now under a heading "Appearance" instead of loose in the third column; `#hm-edition` sits beside them.

**Why.** 1.5: four settings in five places, none of them on the picture page.

**Files / selectors.** `scripts/lib/vite-gallery-surface.mjs` `galleryShell()` (`.lang-pop` markup); `src/gallery/chrome.ts` and `lang.ts` (keyboard handling must keep arrow keys cycling the four `menuitemradio` rows only); `chrome.css` `.lang-pop`; `home.html` footer.

**Effort** M. **Risk** medium: `verify-gallery-ui.mjs:170-214` exercises this menu key by key. **Affects** all.

### 8. SHOULD: Scenes header and strip

**What.** One heading line: the book name (or "All scenes") in display type with the count beside it in `--ink-3` ("Genesis  83"). Drop the permanent "1,443 scenes · 66 books" kicker here (it stays on Home). Split the strip: a three-way segmented control (All / Old / New) on its own, then the book chips in a row that fades at both edges (`mask-image` 24 px) and has `scroll-padding-inline` equal to the gutter, with the selected chip scrolled to the start. The strip is sticky under the site bar.

**Why.** 1.3.

**Files / selectors.** `gallery-scenes.html` `.sc-head`, `#sc-kicker`, `#sc-count`, `#sc-strip`; `scenes-page.css` `.sc-head`, `.sc-strip`, `.sc-strip .sep`; `scenes-page.ts` `paintBrowseHead`. `#sc-strip [data-h="#b=1"]` must stay clickable (`verify-gallery-ui.mjs:279`).

**Effort** S. **Risk** low. **Affects** all; Russian book names are the long case for the strip.

### 9. SHOULD: Picture page from 768: a composed left column

**What.** The left column becomes sticky like the right one, and the plate is limited so the caption is always on screen: `max-height: calc(100dvh - 64px - 13rem)` with `aspect-ratio` kept (the plate narrows and centres rather than cropping). Column split 7fr / 5fr stays; from 1280 the passage column is capped at 34 rem of text and the plate takes the rest.

**Why.** 1.1 (dead ground under the caption, picture scrolls away) and 1.7 (Mac at 1280 x 800).

**Files / selectors.** `scenes-page.css` `@media (min-width: 768px)`: `.pc-wrap`, `.pc-left`, `.pc-plate .gx-plate`, `.pc-right`, `.passage`.

**Effort** S. **Risk** low; check 200% text, where the caption grows and the plate must shrink, not overflow. **Affects** iPad, Mac, Windows, desktop web.

### 10. SHOULD: Scene cards

**What.** Reference above the title (mono, `--fs-100`, `--ink-3`), title below it, two lines reserved after the title rather than between title and reference. Plate edge uses `--plate-edge`; on Light and Paper the plate gets `--e-1`. Hover (pointer devices only): edge to `--line-gold`, no lift.

**Why.** 1.3: the hole in every card.

**Files / selectors.** `scenes-page.ts` card template (swap two nodes); `scenes-page.css` `.sc-card`, `.sc-card .cap`, `.sc-card .gx-mono`. `.sc-card .cap` is read by `verify-gallery-ui.mjs`; keep the class.

**Effort** S. **Risk** low. **Affects** all.

### 11. SHOULD: Sheets speak one language

**What.** In the edition sheet the licence becomes quiet text at the end of the row (`.yr-tag`: no border, `--ink-3`, `--fs-100`), the checked row gets a gold check mark in place of the ring-in-ring radio, and group headings use `.gx-group` metrics. Both sheet kinds get the same header: grabber on phones, title left, a 44 px close icon right on wider screens ("Done" stays as the accessible name).

**Why.** 1.5.

**Files / selectors.** Host-side: `chrome.css` `html[data-surface="gallery"] .yr-sheet-h`, `.yr-tag`, `.yr-radio`, `.yr-group`; `dialog.gx-sheet .gx-sheet-head`. `.yr-tag` text must stay `©` / `Public domain` (`verify-gallery-ui.mjs:226`).

**Effort** S. **Risk** low. **Affects** all.

### 12. SHOULD: Four-language and large-text hardening, written down as rules

**What.** `text-wrap: balance` on `.hm-title`, `#pc-title`, `.gx-h2`; `hyphens: auto` on Russian summaries and ledes (`html[lang="ru"] .gx-lede`); no label in a control row may wrap to a second line at 100%: if it would, the row scrolls (chips) or the label is the short form (buttons); at 200% a control row may wrap to two rows but no control may clip. Add the redesigned views to `scripts/verify-text-scale.mjs` at 125 / 150 / 200%.

**Why.** The rules of this project: four languages, largest text. Russian is 25 to 40% longer than English in every control (`g/shots/parallel-375x812-ru-paper.jpg`).

**Files / selectors.** `home.css`, `scenes-page.css`, `chrome.css`; `scripts/verify-text-scale.mjs` (adding cases is allowed; no existing case changes).

**Effort** S. **Risk** low. **Affects** ru most, then en; zh is the short case and must not be used as the only test.

---

## 3. Tokens

All in the gallery scope (`src/gallery/chrome.css`); `src/tokens.css` stays as it is. Ratios are text or outline against the theme's ground / surface / surface-hi, computed with the WCAG 2 formula.

Grounds, unchanged: Dark `#0a1e36` / `#123052` / `#1a406b`. Light `#f8f9fb` / `#ffffff` / `#eceff4`. Paper `#f4efe4` / `#fbf8f1` / `#ece4d2`.

### 3.1 Colour

| Token | Theme | Old | New | Old ratio (ground / surface / hi) | New ratio | Use |
|---|---|---|---|---|---|---|
| `--ink` | Dark | `#f9f3e6` | same | 15.17 / 12.09 / 9.55 | | text |
| | Light | `#15212f` | same | 15.45 / 16.27 / 14.12 | | |
| | Paper | `#1e2a3a` | same | 12.65 / 13.68 / 11.46 | | |
| `--ink-2` | Dark | `#c6d8ec` | same | 11.53 / 9.19 / 7.26 | | secondary text |
| | Light | `#34455a` | same | 9.29 / 9.79 / 8.49 | | |
| | Paper | `#3a4a5e` | same | 7.89 / 8.53 / 7.15 | | |
| `--ink-3` | Dark | `#8fa9c4` | `#9fb7cf` | 6.90 / 5.50 / **4.34** | 8.11 / 6.46 / 5.10 | captions, also on hover rows |
| | Light | `#55657a` | same | 5.65 / 5.95 / 5.16 | | |
| | Paper | `#55657a` | `#4d5d72` | 5.19 / 5.61 / 4.70 | 5.86 / 6.34 / 5.31 | |
| `--ink-4` | Dark | `#557291` | `#7f9bb8` | **3.36 / 2.68 / 2.11** | 5.82 / 4.64 / 3.66 | placeholder, disabled label |
| | Light | `#8795a6` | `#627082` | **2.90 / 3.05 / 2.65** | 4.79 / 5.05 / 4.38 | |
| | Paper | `#8a7f68` | `#6b6250` | **3.44 / 3.72 / 3.12** | 5.25 / 5.68 / 4.76 | |
| `--gold-text` (new) | Dark | `--gold-dim` `#b68422` was used for kickers | `#f0be49` | 5.04 / **4.02** / **3.17** | 9.72 / 7.75 / 6.12 | gold as text: kickers, pressed chips, links |
| | Light | `#7c5409` | `#8a5d0c` (= `--gold`) | 6.37 / 6.71 / 5.82 | 5.46 / 5.75 / 4.99 | |
| | Paper | `#7a5209` | `#86590a` (= `--gold`) | 6.03 / 6.52 / 5.46 | 5.31 / 5.74 / 4.81 | |
| `--gold` | all | `#e6ac32` / `#8a5d0c` / `#86590a` | same | fill for the primary button; text on it 9.00 / 5.53 / 5.86 | | primary fill only |
| `--line` | Dark | `#24476e` | same | 1.76 | | dividers only (decorative) |
| | Light | `#d3d9e2` | same | 1.35 | | |
| | Paper | `#d8cfba` | same | 1.35 | | |
| `--edge` (new) | Dark | controls used `--line` | `#5580b0` | **1.76 / 1.40** | 4.07 / 3.25 | outline of every control (3:1 needed) |
| | Light | `--line` | `#7e8da2` | **1.35 / 1.42** | 3.21 / 3.38 | |
| | Paper | `--line` | `#8d8166` | **1.35 / 1.46** | 3.35 / 3.62 | |
| `--plate-edge` (new) | Dark | `--line` `#24476e` | `#335a87` | 1.76 | 2.36 | the hairline round a picture (decorative; must be visible against a night sky) |
| | Light | `#d3d9e2` | `#b9c2cf` | 1.35 | 1.71 | |
| | Paper | `#d8cfba` | `#c3b89f` | 1.35 | 1.72 | |

Bold = under the threshold it needs (4.5:1 for text, 3:1 for a control's outline).

Notes for the implementer:

- `--gold-dim` stays defined but is no longer used for text on Dark.
- The reader's own `--yr-edge` is `#46709f` on Dark: 3.26:1 on ground but 2.60:1 on its panels. Set `--yr-edge: var(--edge)` from the host (3.52:1 on the reader's panel `#0f2a49`).
- `prefers-contrast: more` blocks in `chrome.css` and `tokens.css` already raise `--ink-3`, `--ink-4`, `--line`; add `--edge` one step up there too (Dark `#7f9bb8`, Light `#55657a`, Paper `#55657a`).
- Text over a picture no longer exists on phones (change 3). `--hero-scrim` stays for any future use: ivory `#f9f3e6` on the scrim over a white pixel is 11.45:1, the bright gold kicker 8.94:1.

### 3.2 Type

Faces unchanged: Inter (interface), Spectral (display and reading), IBM Plex Mono (references and counts), the Noto CJK subsets. Only the top of the scale moves, and only in the gallery scope.

| Token | Old | New | Role |
|---|---|---|---|
| `--fs-100` | 0.75 rem (12) | same | credits, tags, counts on tiles |
| `--fs-200` | 0.8125 rem (13) | same | references, captions, chip labels |
| `--fs-300` | 0.875 rem (14) | same | interface default, tile labels |
| `--fs-400` | 0.9375 rem (15) | same | body, summaries, buttons |
| `--fs-500` | 1.0625 rem (17) | same | sheet titles, emphasis |
| `--fs-600` | 1.375 rem (22) | 1.5 rem (24) | picture title, page heading |
| `--fs-700` | 1.875 rem (30) | 2 rem (32) | hero title on phones and tablets |
| `--fs-800` | none | 2.75 rem (44), from 1024 px only | hero title on desktop |
| display line height | 1.2 to 1.3, per rule | `--lh-display: 1.15` Latin and Cyrillic, 1.3 CJK | every Spectral heading |
| kicker tracking | `--tr-caps` 0.14em | same; CJK `--tr-cjk` | unchanged rule, now stated |

Rules: one display heading per screen. A heading that repeats another heading on the same screen is demoted to `--fs-400` (change 2) or hidden from sight (change 6). Reading text stays the reader's own `1.1875rem x scale / 1.8`.

### 3.3 Space

| Token | Old | New |
|---|---|---|
| `--sp-1` to `--sp-7` | 4 / 8 / 12 / 16 / 24 / 32 / 48 | same |
| `--sp-8` | none | 64 px |
| `--gutter` (new) | literals: 16 (phone), 24 (768 to 1023), 28 (desktop) | 16 below 768, 24 from 768, 32 from 1100 |
| `--section` (new) | literals: 26 (phone `.hm-body` gap), 34 (desktop) | 32 below 768, 48 from 768 |
| `--row` (new) | control rows 61 px (44 px button + 2 x 8 + border) | 52 px (44 px button + 2 x 4) |
| card grid gap | 14 x 12 (phone), 22 x 18 (desktop) | `--sp-5` x `--sp-3` (24 x 12) phone, `--sp-6` x `--sp-5` (32 x 24) desktop |

Every `calc(28px + var(--safe-...))` and `calc(var(--sp-4) + var(--safe-...))` in `home.css` and `scenes-page.css` becomes `calc(var(--gutter) + var(--safe-...))`. The safe-area terms stay exactly as they are.

### 3.4 Radius

| Token | Old | New | Used by |
|---|---|---|---|
| `--r-1` | 4 px | same | tags, `kbd`, palette thumbnails |
| `--r-2` | 10 px | same | plates, tiles, fields, menus, desktop sheets |
| `--r-3` | 18 px | same | phone sheets (top corners) |
| `--r-pill` (new name) | literal `999px` in 14 rules | `999px` | buttons, chips, segmented controls only |

The values do not change (the reader module hard-codes 10 and 18, and matching it is worth more than a softer corner). What changes is who may use the capsule: **book tiles, the phone search field and the 404 page's three doors move from capsule to `--r-2`.**

### 3.5 Elevation

| Level | Old | New Dark | New Light | New Paper | Used by |
|---|---|---|---|---|---|
| `--e-0` | 1 px `--line` | 1 px `--plate-edge` | same idea | same idea | plates on Dark, tiles |
| `--e-1` (new) | none | none (Dark uses the edge only) | `0 1px 2px #1a2a4014, 0 6px 18px #1a2a4012` | `0 1px 2px #3a2e1a16, 0 6px 18px #3a2e1a14` | plates on Light and Paper: a print lying on the page |
| `--e-2` | `--shadow` `0 12px 40px #00000073` | `0 8px 28px #00000066` | `0 8px 28px #1a2a4022` | `0 8px 28px #3a2e1a26` | menus, toasts, the update notice |
| `--e-3` | `--shadow` (same as menus) | `0 16px 48px #00000080` | `0 16px 48px #1a2a4030` | `0 16px 48px #3a2e1a36` | sheets and the search palette |

Motion is unchanged: 220 ms surfaces, 160 ms menus, opacity only under reduced motion.

---

## 4. Mock-ups

Widths are CSS pixels. `[ ]` = control, `( )` = capsule, `▓` = picture.

### 4.1 Home, phone (375)

```
┌─────────────────────────────────────┐
│ [logo] Yahweh's World        [⌕] [◍]│  site bar, unchanged
├─────────────────────────────────────┤
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│▓▓▓▓▓▓▓▓▓▓▓▓▓ today's picture ▓▓▓▓▓▓▓│  16:9, full bleed,
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  NOTHING over it
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│                                     │
│ TODAY'S SCENE · NOV 20       [‹][›] │  kicker in --gold-text; stepper here
│ The Truth Will                      │  Spectral 32 / 1.15, balanced
│ Set You Free                        │
│ John 8:31–59                        │  mono 13, --ink-3
│                                     │
│ (█ Read the passage █) (Browse all) │  one gold button, one quiet
│                                     │
│ 1,443 moments of the Bible, each    │  lede, --ink-2
│ one drawn, each one opening onto    │
│ the verses it comes from.           │
│                                     │
│ By book   (Old Testament|New Test.) │  segmented, inset thumb, no counts
│                                     │
│ LAW                                 │  group head, --ink-3 caps 12
│ ┌───────────────┐ ┌───────────────┐ │
│ │ Genesis    83 │ │ Exodus     38 │ │  tiles: --r-2, --edge outline,
│ └───────────────┘ └───────────────┘ │  name left, count right (mono)
│ ┌───────────────┐ ┌───────────────┐ │
│ │ Leviticus  20 │ │ Numbers    27 │ │
│ └───────────────┘ └───────────────┘ │
│ ┌───────────────┐                   │
│ │ Deuteronomy 24│                   │
│ └───────────────┘                   │
│ HISTORY                             │
│ ┌───────────────┐ ┌───────────────┐ │
│ │ Joshua     22 │ │ Judges     22 │ │
│  ...                                │
├─────────────────────────────────────┤
│   ⌂ Home      ▯ Bible     ▨ Scenes  │  tab bar, unchanged order
└─────────────────────────────────────┘
```

Offline or slow (change 4): the picture area shows the bundled thumbnail, soft, and under it one line: `The full picture needs a connection.  (Try again)`.

### 4.2 Home, tablet and desktop (1440)

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ [logo] Yahweh's World   Home  Bible  Scenes          [⌕ Book, reference, caption ⌘K] [◍]│
├──────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│  ┌──────────────────────────────────────────┐   TODAY'S SCENE · NOV 20      [‹] [›]  │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│                                        │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│   The Truth Will                       │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓ 3:2 plate ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│   Set You Free          Spectral 44    │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│   John 8:31–59                         │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│                                        │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│   1,443 moments of the Bible, each one │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│   drawn, each one opening onto the     │
│  └──────────────────────────────────────────┘   verses it comes from.                │
│    --plate-edge; --e-1 on Light and Paper                                            │
│                                                 (█ Read the passage █) (Browse all)  │
│                                                                                      │
│  By book   (Old Testament | New Testament)                                           │
│                                                                                      │
│  LAW                                                                                 │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐     │
│  │ Genesis  83 │ │ Exodus   38 │ │ Leviticus 20│ │ Numbers  27 │ │ Deuteron. 24│     │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘     │
│  HISTORY                                                                             │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  ...                                │
│                                                                                      │
│ ──────────────────────────────────────────────────────────────────────────────────── │
│  ABOUT THE PICTURES        EDITIONS AND LICENCES       APPEARANCE                    │
│  Artist's impressions…     BSB (Yahweh) · CC0          (System)(Dark)(Light)(Paper)  │
│                            All 8 editions ›            Bible edition (BSB (Yahweh) ▾)│
│                                                        Privacy · Send feedback · v1.0│
└──────────────────────────────────────────────────────────────────────────────────────┘
```

Book names are never truncated in the build (the "Deuteron." above is only the drawing running out of room): the tile minimum stays `11rem` and the grid drops a column instead.

### 4.3 Picture page, phone (375)

```
┌─────────────────────────────────────┐
│ [logo] Yahweh's World        [⌕] [◍]│  61
├─────────────────────────────────────┤
│ [‹ back]  [‹]  30 / 83  [›]  [↥] [⚑]│  52  ONE row: back, stepper, share, flag
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓ the picture ▓▓▓▓▓▓▓▓▓▓│ 211  16:9, tap = full screen
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│                                     │
│ God's Covenant with Abram           │  Spectral 24
│ Genesis 15:1–21                     │  mono 13
│ Yahweh promises Abram offspring     │  summary 15, up to 3 lines
│ like the stars…                     │
│ Artist's impression · drawn with AI │  12, --ink-3
│                                     │
│ (BSB (Yahweh) ▾)  Parallel   [⧉][Aa]│  52  one row in en / zh / ru
│ ───                                 │  24 px gold hairline
│ God's Covenant with Abram        (i)│  running head: 15, --ink-2
│  1  After these events, the word of │  ← first verse at about y = 560
│     Yahweh came to Abram in a       │
│     vision: “Do not be afraid,      │
│     Abram. I am your shield, your   │
│     very great reward.”             │
│  2  But Abram replied, …            │
├─────────────────────────────────────┤
│   ⌂ Home      ▯ Bible     ▨ Scenes  │
└─────────────────────────────────────┘

 … at the end of the excerpt:
│ 12  …                               │
│ ( Show the other 9 verses )         │
│ ┌─────────────────────────────────┐ │
│ │ Read the whole chapter        › │ │  moved here from the top
│ └─────────────────────────────────┘ │
│ BSB (Yahweh) · Berean Standard …    │  credit, unchanged
```

Before: 0 to 1 verse lines above the tab bar. After: 5 or 6.

### 4.4 Picture page, tablet and desktop (768 and up; drawn at 1440)

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ [logo] Yahweh's World   Home  Bible  Scenes          [⌕ Book, reference, caption ⌘K] [◍]│
├───────────────────────────────────────────────────┬──────────────────────────────────┤
│  Genesis · 30 / 83              [‹] [›]  [↥] [⚑]  │ (BSB (Yahweh) ▾) Parallel [⧉][Aa]│
│  ┌─────────────────────────────────────────────┐  │ ───                              │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  │ God's Covenant with Abram     (i)│
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  │                                  │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ the picture ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  │  1  After these events, the word │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  │     of Yahweh came to Abram in a │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  │     vision: “Do not be afraid,   │
│  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  │     Abram. …”                    │
│  └─────────────────────────────────────────────┘  │                                  │
│  God's Covenant with Abram                        │  2  But Abram replied, …         │
│  Genesis 15:1–21                                  │                                  │
│  Yahweh promises Abram offspring like the stars;  │  3  Abram continued, …           │
│  Abram cuts the sacrifices and a smoking firepot  │                                  │
│  passes between the pieces.                       │  4  Then the word of Yahweh came │
│  Artist's impression · drawn with AI tools,       │     to Abram, saying, …          │
│  reviewed verse by verse                          │                                  │
│                                                   │       (this column scrolls)      │
│   left column: STICKY; plate max-height           │                                  │
│   = 100dvh − bar − 13rem, so the caption is       │  …                               │
│   always on screen (also at 1280 × 800)           │  ( Show the other 9 verses )     │
│                                                   │  [ Read the whole chapter     › ]│
└───────────────────────────────────────────────────┴──────────────────────────────────┘
```

At 768 (iPad portrait) the same two columns hold; the plate column is about 430 px and the passage 320 px (the existing `minmax(320px, 5fr)`).

### 4.5 Bible page, phone (375) and wide

```
┌─────────────────────────────────────┐
│ [logo] Yahweh's World        [⌕] [◍]│
├─────────────────────────────────────┤
│ [‹]   Genesis 15 ▾  (BSB (Yahweh)▾)[›]│  chapter bar, sticky, unchanged
│ ((Verses) Paragraphs  Parallel) [Aa]│  inset thumb; Aa outlined, right end
│                                     │  ← the H2 "Genesis 15" is gone from sight
│ God’s Covenant with Abram        (i)│  section heading, Spectral 18
│ ┌─────────────────────────────────┐ │
│ │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ │  plate in the chapter, --plate-edge
│ │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ │
│ └─────────────────────────────────┘ │
│ God's Covenant with Abram           │  caption 13, --ink-3
│  1  After these events, the word of │
│     Yahweh came to Abram in a       │
│     vision: …                       │
├─────────────────────────────────────┤
│   ⌂ Home      ▯ Bible     ▨ Scenes  │
└─────────────────────────────────────┘

Wide (1440): the bar and tools stay on the 46 rem column, the text on 40 rem, as today.

        [‹]            Genesis 15 ▾             (BSB (Yahweh) ▾) [›]
        ((Verses) Paragraphs  Parallel)                         [Aa]

           God’s Covenant with Abram                           (i)
           ┌───────────────────────────────────────────────────┐
           │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ plate ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
           └───────────────────────────────────────────────────┘
            1  After these events, the word of Yahweh came to
               Abram in a vision: …
```

### 4.6 The segmented control and the three shapes

```
 Segmented (reader, home):      ┌──────────────────────────────────┐
 container: --edge, capsule     │ ╭────────╮                       │
 thumb: 3 px inset, capsule,    │ │ Verses │ Paragraphs   Parallel │
 --gold-wash fill, --gold-text  │ ╰────────╯                       │
                                └──────────────────────────────────┘

 Button (does something)     ( █ Read the passage █ )   ( Browse all )      capsule
 Tile   (goes somewhere)     ┌ Genesis          83 ┐                        --r-2
 Chip   (filters, toggles)   ( Genesis )  ( Exodus )  ((Leviticus))         capsule, pressed = gold wash
```

### 4.7 The globe menu with appearance (change 7)

```
                      ┌──────────────────────────┐
                      │ English                ✓ │  four menuitemradio rows,
                      │ 简体中文                  │  unchanged
                      │ 繁體中文                  │
                      │ Русский                  │
                      │ ──────────────────────── │
                      │ APPEARANCE               │  role="group"
                      │ (System)(Dark)(Light)(Paper)
                      │ Bible edition          › │  opens the edition sheet
                      └──────────────────────────┘
```

---

## 5. Acceptance checklist

### 5.1 Automated (all must pass, none edited except where stated)

- [ ] `npx tsc --noEmit`
- [ ] `npm run build:gallery`
- [ ] `npm run verify:gallery` (test:gallery, font budget, zh-Hant audit, fonts, size budget, verify-gallery, notes vocabulary, redirects, **verify-gallery-ui**, verify-ru, verify-pwa)
- [ ] `npm run test:reader && npm run reader:demo && npm run verify:reader`
- [ ] `npm run verify:shell` (it greps `scenes-page.css` for `.pc-top {`, `.pc-nav {`, `.pc-caption {`)
- [ ] `node scripts/verify-text-scale.mjs` with the new cases from change 12 (cases added, none changed)
- [ ] `node scripts/audit-apple-design.mjs`: target counts under 44 px and press / hover findings not worse than `docs/evidence/gallery-2026-11/audit-apple-design-final.json`
- [ ] `git diff --stat` shows no file under `public/data/`, `data/` or `src/reader/sources.lock.json`, and `src/tokens.css` unchanged
- [ ] If any check had to be edited, the commit message names the line and the reason. The spec expects **zero** edits to existing assertions.

### 5.2 By eye, per change (the reviewer signs each)

| # | Pass when |
|---|---|
| 1 | 375 x 812, English, Dark: first verse line at or above y = 580; at least four verse lines above the tab bar. One control row above the picture, none below it. All five targets are 44 px and inside the insets on iPhone Duo (both postures). |
| 2 | The tools row is one line at 375 in en, zh-Hans, zh-Hant and ru at 100%. Only one outlined capsule in it. "Read the whole chapter" is at the foot and opens `/bible.html` at the chapter with the verses marked. The title is display-size once per screen. `Aa` opens the display sheet and changing the surface recolours the whole picture page. |
| 3 | No pixel of the home picture is covered at any width. The stepper still steps and the kicker changes ("An earlier scene · …"). Every book tile is the same height; names never truncate in any language; nothing jumps when the list arrives. "777" and "666" do not appear side by side. |
| 4 | Airplane mode in each shell, cold start: the hero shows a picture (the thumbnail) and the note with Try again, never a blank block. Back online, Try again brings the full picture without a reload. Held scenes still show the plain plate and their line. |
| 5 | Every control outline is visible at arm's length in all three surfaces. A night picture (Genesis 15) has a visible edge on Dark. Placeholder text in the search palette is readable. No capsule-shaped tile remains. |
| 6 | The chapter name is on screen once. The selected segment is a rounded thumb, in Home and in the reader. In parallel layout no `i` button sits on a line by itself. |
| 7 to 12 | As written in each change. |

### 5.3 Rules (the reviewer greps and reads)

- [ ] No string anywhere says Lord for the divine name; new strings say Yahweh / 雅伟 / 雅偉 / Яхве where the name is used. (None of the new strings in this spec names God.)
- [ ] No new string contains 位格, 三位一体, 三一, Trinity, Троица, Person(s) of God.
- [ ] No new graphic, icon or placeholder depicts God in human form. (This spec adds no imagery.)
- [ ] zh-Hant strings are Traditional (`node scripts/audit-zh-hant.mjs`); zh-Hans page titles spell 雅伟, zh-Hant 雅偉.
- [ ] Every new string exists in en, zh-Hans, zh-Hant and ru (`node scripts/verify-ru.mjs`).

### 5.4 Screenshots to take

Save under `docs/evidence/world-redesign-2026-11/`, named `<view>-<platform or WxH>-<lang>-<surface>.png`. Use `scripts/gallery-shots.mjs` for the web sets; take the shell sets on the simulators and emulators and **commit them** (the last shell set never reached git).

Views (9): `home`, `home-offline`, `scenes`, `picture`, `picture-end` (scrolled to the foot of the passage), `picture-parallel`, `bible`, `bible-parallel`, `menu` (globe menu open) plus `sheet` (edition sheet).

| Platform | Size | Languages | Surfaces | Views |
|---|---|---|---|---|
| Web phone | 375 x 812 | en, zh-Hans, zh-Hant, ru | Dark, Light, Paper | all |
| Web tablet | 768 x 1024 | en, ru | Dark, Paper | home, scenes, picture, bible |
| Web desktop | 1440 x 900 | en, zh-Hans, zh-Hant, ru | Dark, Light, Paper | all |
| Web desktop small (stands in for Mac and Windows minimum) | 1280 x 800 and 1366 x 768 | en, ru | Dark | home, picture, bible |
| Large text | 375 x 812 and 1440 x 900 at 200% root size | en, zh-Hant, ru | Dark | home, picture, bible |
| iPhone 6.9" shell | 1320 x 2868 | en, zh-Hant, ru | Dark, Paper | home, home-offline, scenes, picture, bible |
| iPhone Duo shell | closed and open | en, zh-Hans | Dark | home, picture (to prove the single row clears the 84 px inset) |
| iPad 13" shell | 2064 x 2752 portrait and 2752 x 2064 landscape | en, ru | Dark, Paper | home, home-offline, picture, bible |
| Mac shell | 1280 x 800 and 1440 x 900 window | en, zh-Hans | Dark, Light | home, picture, bible |
| Android phone shell | 1080 x 2400 | en, zh-Hant, ru | Dark | home, home-offline, picture |
| Windows | not built; use Web 1366 x 768 | en | Dark | home, picture |

Before and after pairs for the reviewer: put the 3 November shot beside the new one for `home-375-en-dark`, `picture-375-en-dark`, `picture-375-ru-paper`, `picture-1440-en-dark`, `scenes-1440-zh-Hans-dark`, `bible-375-en-dark`. The store screenshots in `docs/store-listing/world-1.0.0.md` are to be taken from this set after the reviewer signs.

---

## 6. Open points for the owner

1. **Group names in the book index** (change 3). These are the proposed words; they are common usage but they are church-facing vocabulary, so they need a yes. If there is no answer in time, the index ships as one ungrouped grid and loses nothing else.

   | | Old Testament | | | | New Testament | | |
   |---|---|---|---|---|---|---|---|
   | en | Law | History | Wisdom | Prophets | Gospels and Acts | Letters | Revelation |
   | zh-Hans | 律法书 | 历史书 | 诗歌智慧书 | 先知书 | 福音书与使徒行传 | 书信 | 启示录 |
   | zh-Hant | 律法書 | 歷史書 | 詩歌智慧書 | 先知書 | 福音書與使徒行傳 | 書信 | 啟示錄 |
   | ru | Закон | Исторические книги | Книги мудрости | Пророки | Евангелия и Деяния | Послания | Откровение |

2. **The phone home hero loses its words-over-picture look** (change 3). It is the one screen the owner has seen most. The gain is that the picture is whole; the loss is the cinematic poster. This spec recommends the change; say no and the hero stays, with only the edition capsule and the "Today" label removed.
3. **Store screenshots** must be re-shot after this lands (they would otherwise show the old screens), and none may go to a store until the owner says so.
4. **"O Lord Yahweh"** appears in BSB (Yahweh) at Genesis 15:2 (seen in `gallery-2026-11/r4-name/reader-375x812-en-dark.jpg`). It is the edition's text and comes from Words' data, so it is outside this spec; flagged because the rule is Yahweh and never Lord, and this verse is on the screenshot most likely to be used in a store listing.
5. **A corner emblem is baked into some pictures** (1.8). The rounded plate corner crops it. Either the emblem is intended and the plate should not crop it, or it should not be in the pixels. Not something CSS should decide.
6. **Not reopened:** the tab order Home, Bible, Scenes (ruled 4 November, tested). For a picture gallery I would put Scenes second, but the spec leaves it.
