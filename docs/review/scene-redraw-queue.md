# Scene redraw queue

Branch `world/scene-fixes`, cut from `world/open-3d` (which already carries `world/pastor-fix`).
Worktree `/Volumes/androidbuild/offload-work/world-scenefix`, overlay scenes root
`/Volumes/androidbuild/offload-work/world-scenefix-scenes`. Nothing is written to the T7 scenes
root and nothing is deployed.

Started 2026-12-28. Updated as work lands — **"next try" is when a quota is expected back**.

## Where it stands

Updated 2026-12-28, after the second Gemini account also ran out. Group 1 is finished bar one
square; group 2 is four pictures in. Nothing is being drawn until a quota comes back.

| | count |
|---|---|
| High findings in the three audits | 95 (A 31, B 41, C 23) |
| Checked and dropped as not real | 3 (see "Dropped" below) |
| Pictures changed so far | 17 (the two Luke swaps + 15 redraws) |
| Of those, **green through the gate** | **13** (3 of them on a temporary waiver) |
| Of those, still red | 4 (see "Blocked" below) |
| Left, not yet started | the rest of group 2, then groups 3 and 4 |

The gate was really run, not assumed:
`python3 -I tools/scenes/gate_check.py square <the 17 ids> --scenes-root <the branch overlay>`
→ **17 checked, 13 PASS, 4 FAIL**. Nothing here is called "done" on a reviewer's word alone.

**Group 1 is ready to ship except `psalms-93-1`.** Twelve green ids:
`luke-1-5`, `luke-1-57`, `job-1-1`, `job-2-1`, `psalms-82-1`, `psalms-110-1`, `hebrews-10-11`,
`hebrews-8-1`, `hebrews-7-20`, `romans-5-12`, `galatians-5-16`, `revelation-1-1`.
Three of those (`psalms-110-1`, `hebrews-8-1`, `galatians-5-16`) carry the temporary `mensHair`
waiver and owe a repaint.

**Group 2 so far:** `exodus-25-1` green. `leviticus-16-1`, `1-samuel-3-1` and `psalms-27-1` drawn
but red. `psalms-99-1` not drawn — quota ran out mid-prompt.

## The glow ruling (coordinator, 2026-12-28)

Radiance **the passage itself states** stays — the transfiguration, the angel like lightning in
Matt 28:3, the light of Acts 9:3 and the like. **Halo rings and unstated auras go.** Applied below:
each glow finding is marked `GLOW-KEEP` (not redrawn, radiance is in the text) or `GLOW-GO`.

## Dropped after checking — these are NOT redrawn

Every High finding was checked against the PNG master before any redraw. Three are dropped:

- **`psalms-64-1`** — the claim is false. There is no aura. Measured across the figure's chest, the
  background to his left is darker than the background to his right, and brightness *falls* toward
  his head from above: the gold is low back-light from an off-frame sun that lifts the whole scene,
  city and rocks alike. Nothing to fix.
- **`psalms-97-1`** — the blazing structure is a stepped ziggurat with a light core. It has no seat,
  no back and no arms, so it is not a throne standing for God; audit A itself rates that emblem-like
  case Medium.
- **`hebrews-12-25`** — the blaze over the mountain is built of architectural blocks with no face,
  no limbs and no hands. "A giant seated humanoid" is one reading of a radiant citadel, not a
  depiction. Left for the owner if he reads it the other way.

Also dropped by the glow ruling, not by being false: **`mark-9-1`**, **`luke-9-28`** (the
transfiguration, Mark 9:3 / Luke 9:29), **`luke-24-1`** (dazzling apparel, 24:4) and
**`ezekiel-2-1`** (the brightness of Ezek 1:27-28). `acts-12-6` keeps the light in the cell (12:7)
and `acts-10-1` keeps the bright clothing (10:30); only the body aura goes on each.

## Four things the audits missed, found while checking — folded into the redraws below

- `judges-3-12`: Eglon's hair falls well past his shoulders (men's-hair rule).
- `revelation-1-1`: the top-left emblem is a descending dove of light — the same ground as the
  `galatians-5-16` dove the audit did flag.
- `exodus-25-1`: the builders' plan carries boxed rows of pseudo-writing tick marks.
- `1-samuel-28-1`: the emblem scroll is ruled with 8-9 lines standing for writing.
- `psalms-93-1`: the throne back carries a blobby relief that can be read as a seated figure.

## Four audit "fixes" that would themselves break a rule — do NOT follow them literally

- `2-samuel-18-1` "hanging by his long hair" → hang him by the head caught in the boughs, hair short.
- `revelation-12-1` "crown of 12 stars" and `revelation-10-1` "rainbow over the head" → keep both
  hard on/above the head so neither becomes a halo ring.
- `2-corinthians-3-1` "a plain brighter face" → an ordinary face in warm light, not self-luminous.
- `numbers-25-1` "plague victims" and `job-2-1` "sores" → keep them non-gory.
- `james-2-14` → take the second option: Abraham and Isaac standing beside the altar, knife down.

## Order of work

The coordinator's order: God/throne/dove first, then halo-glow and glowing ark, then nudity and
gore, then counts, missing or broken figures and contradictions.

### Done — green through the gate (10)

| id | new SHA | what changed |
|---|---|---|
| `luke-1-5` | `99f69514c869` | four passes: seven lamps on the lampstand (counted at the flame centres), a handheld firepan in place of the chain thurible, the five bystanders gone from the holy place (1:10, 1:21-22), the Greek-temple corner badge replaced by a seven-flame lampstand, and the open portico closed into a walled chamber |
| `luke-1-57` | `b1c1ba21e836` | received the home scene of John's birth, which is its own passage; no writing tablet is drawn, so nothing is left blank for 1:63 |
| `job-1-1` | `8fc2ff6ef87a` | the heavenly vignette — cloud, sunburst, golden throne, winged figures, dark-winged man — and the burning ruin gone; plain sky, intact houses, household and flocks kept |
| `job-2-1` | `5eaaaedd5b75` | the same vignette gone; Job on an ash heap with a potsherd and plain non-gory spots (2:7-8) |
| `psalms-82-1` | `38ab83386350` | throne, light and cloud replaced by a plain stone gateway in even daylight; all the judges and people kept |
| `hebrews-10-11` | `6e3758ee9a71` | the seated figure gone; the golden seat empty under a formless light with no head, shoulders or outline |
| `hebrews-7-20` | `9b246eb383f1` | the figure in the central niche brought down to the floor beside the altar as a priest, lit like everyone else; the niche left as empty light |
| `romans-5-12` | `dc6c9d836635` | three passes: Adam's tunic taken below the knee, the usual no-halo Christ figure put in the elder's place (the coordinator's ruling, which answers the fact card's 亚当与基督), and his hair cut above the collar |
| `revelation-1-1` | `9fdc4264facd` | the sunburst halo and body glow gone; the corner badge, a descending dove all three audits missed, is now a seven-branched lampstand. Seven lampstands counted in the scene twice, and the badge's menorah has seven flames |
| `exodus-25-1` | `eb7a799d5df8` | **group 2.** The blaze round the ark gone and the embroidered veil drawn fully across the inner chamber, so nothing inside shows from the courtyard; the pseudo-writing on the builders' plan wiped to a blank sheet (the reviewer measured the plan flat under autocontrast). Camp, altar, basin, cattle and workers kept |

`job-1-1`, `job-2-1` and `psalms-82-1` turned green with no new generation at all: they had been
failing only `registryFix`, and once the owner's ruling settled that key the reviewer re-answered
it against the amended lines, reading them himself, and passed all four. The fourth, `psalms-93-1`,
stays red on a different key.

**One thing `exodus-25-1`'s review raises that the veto table does not cover.** Closing the veil
put the lampstand, the lamp-table and the incense altar *outside* the curtain, on an open platform
in full daylight and in view of the camp; they belong inside the Holy Place. The square passes the
gate, but the fix created this. The veil also carries no cherubim (Ex 26:31). Both want a further
pass, and neither is a reason to hold the square back from shipping — it is still much better than
the blazing ark it replaces.

### Waived for now — green, but owing a repaint (3)

The coordinator ruled on 2026-12-28 that `mensHair` may be forgiven on these three, **only on
figures unchanged from the live picture**, worded as temporary, and listed here for a later
repaint. No waiver for anything else and none for any newly drawn figure.

I checked that condition before writing any waiver, by cropping each flagged figure out of the
live master on T7 and out of the redraw and looking at the two side by side.

**That check was not good enough, and it has been redone.** On `psalms-93-1` the same eyeball
comparison told me a figure was inherited when measurement showed it was not — at 3x a 17 px cap
and a 32 px knot look alike. So a separate measurer (session `a0145ebd2befdc41f`, which drew
nothing) re-measured all three waivered figures properly: hair masks, heights, widths, the lowest
hair row against the row the garment starts, and whether any bare neck shows, in both versions,
each calibrated against an untouched control patch in its own frame because this generator
re-renders every frame whole. **All three still qualify.**

- `hebrews-8-1`: hair mask H 29→28, maxW 24→24, IoU .756; the nape ends at y549 at x1005 and y546
  at x1010 **in both**; no bare neck in either. Figure box differs 13.73 against a control of 10.57.
- `galatians-5-16`: H 50→52, maxW 44→45, IoU .804; lowest-hair against garment-start differs by
  1-2 rows with the same sign in both. Box 17.51 against control 11.67 and a known redraw in the
  same frame (the dove glow) at 74.33 — it sits with the control.
- `psalms-110-1` is the close call and should be read with its shape known. A naive bounding box
  fails on four of the seven musicians; the measurer chased each and showed every failure comes
  from the hair component bridging into a shofar, a lyre, a strap cord or a new pillar edge that
  darkened when the glow was removed, not from the hair. Judged on the nape-side silhouette — the
  thing the claim is actually about — the lowest hair row per column moves by at most 2 px on any
  of the seven, and neither version shows a run of bare neck. **If the gate would rather take the
  naive bounding box at face value than that analysis, this one flips and its waiver goes.**

| id | the figure that owes a repaint | what the redraw removed instead |
|---|---|---|
| `psalms-110-1` | the seven musicians — the two lyre players on the steps and the trumpeters with them: black hair resting on the shoulder seam instead of ending above the collar, the same cut on all seven | the second throne beside the king, burning in its cloud |
| `hebrews-8-1` | the bearded man in the green tunic beside the basin: hair flaring past the jaw into his garment with no neck showing | a headless seated white-and-gold robe inside the heavenly glow |
| `galatians-5-16` | the kneeling figure in white with clasped hands: hair over the ears and nape, so the figure cannot be read as a man or a woman | a large dove of light, haloed in rays, in the leafy arch |

These are not rulings that the hair is right. They say only that refusing the square would put a
worse fault back on the site. Each is bound to the current bytes, so **it expires by itself the
moment the picture is repainted** — I confirmed that by simulating a repaint on `psalms-110-1`:
the gate dropped it to FAIL at once, and passed it again when the real bytes were restored. The
reviewer's "fail" stays in `review/<id>.json` exactly as written; the waiver sits beside it, in
`tools/scenes/square_accepts.json`, and the gate records `owner_accepted:mensHair` on every run.
Prompts for the repaint are already written and queued.

### Blocked — still red (4)

| id | SHA | blocking key | the fix |
|---|---|---|---|
| `psalms-93-1` | `e2c411de080a` | mensHair (unclear) | **six passes, and this is mine, not inherited.** The leftmost figure, half cut off by the frame at about x 0-45, y 450-520, wears its hair in a gathered knot and cannot be read as a man or a woman. I twice told the generator to veil it and twice it veiled the figure beside it; the sixth pass reached it and redrew the head about twice as large, keeping the knot and running the tail down to the collar band. I had reported this figure as inherited from the live master; the reviewer measured both and contradicted me, and it is right — the master's hair there is a rounded cap 18 rows tall and at most 17 px wide with a bare neck below, no gather and no tie, while the staging picture's is 31 rows and 32 px with a second lobe. **So no waiver applies**: this is a figure my own redraw changed. Everything else on this square passes, the sky repair included |
| `leviticus-16-1` | `8272a9fa53c0` | anachronism | the high priest swings a bulbous gold **chain-hung thurible** at about (640-700, 440-500), cords to his hand at (658, 432) — a Christian/Byzantine censer, not the firepan Lev 16:12 names, and it now contradicts the corrected corner badge. **Inherited**: the same thurible is in the live picture. Needs one pass putting a long-handled firepan in his hand |
| `1-samuel-3-1` | `a12c1a34b65a` | mensHair | Eli's white hair falls to the collar: lowest hair pixels at (463, 610), shadow line y 609-613, the navy vest trim starting y 613-620 directly beneath with no bare neck between. **Inherited**: the same silhouette is in the live picture. Samuel passes (hair ends y~637, neckline y~638) |
| `psalms-27-1` | `7958a2b6dd84` | anachronism | **introduced by my redraw.** The new doorway carries a continuous Greek key meander on all three sides — left jamb x 118-185 / y 195-740, lintel y 10-75 / x 140-700, right jamb x 630-700 / y 90-790, about 1900 px of fret. The reviewer cropped the identical box out of the live picture: a latticed window and light shafts, no meander. Needs one pass replacing the fret with plain stone |

All four registryFix keys on the group-2 squares pass by measurement — the ark glow is genuinely
gone (exodus: the veil column over the ark 53.50% → 0.00% of pixels V>240; leviticus: 13.75% →
1.69% and patterned fabric rather than light; 1-samuel: the wall above the ark 100% V>240 at mean
250.5 → max 194 with a flat ring profile; psalms-27: the left hall 65.87% → 0.31%, nothing left
under full autocontrast).

**Two of these four are inherited faults, not mine** (`leviticus-16-1`'s thurible and
`1-samuel-3-1`'s hair on Eli). The coordinator's waiver ruling named only `hebrews-8-1`,
`psalms-110-1` and `galatians-5-16` and said "no waiver for anything else", so I have not written
one. **This is a question for the coordinator**: either extend the same temporary waiver to these
two on the same basis — the fault is already on the site and the redraw removes a worse one — or
leave them red until quota allows another pass. `psalms-93-1` and `psalms-27-1` are my own and get
no waiver either way; they need redrawing.

One more for the owner, not a blocker: `hebrews-10-11` passes, but its fact card is written on
Christ having *sat down*, and the seat is now empty.

Two more the `1-samuel-3-1` review raised, both inherited and neither gated: it is **dusk, not
night** — a sun disc sits on the horizon at (1298, 98) with stars drawn above it — and
`leviticus-16-1` draws the tabernacle as a stone-and-pilaster temple facade rather than a tent.

### 1. God, a throne figure, or a dove of light

| id | what to change |
|---|---|
| `job-1-1` | remove the blazing throne in the clouds, the winged Satan and the burning ruin (nothing has happened yet at 1:1-12); keep Job's household |
| `job-2-1` | remove the radiant throne, the angels and the figure addressing it; add the sores, the potsherd and the ash heap, not gory |
| `psalms-82-1` | remove the throne, the light and the cloud; earthly judges in a gate with the weak before them |
| `psalms-93-1` | remove the throne, its carpet and the seated-figure relief on its back; waves and people under a clearing sky |
| `psalms-110-1` | remove the second, burning throne and its cloud; only the king with the priestly crowd |
| `hebrews-10-11` | remove the seated figure (upper right, not central); leave the throne empty with formless light |
| `hebrews-8-1` | paint out the headless seated robe inside the glow; keep the gold structure and the priest with the censer |
| `hebrews-7-20` | move Jesus down beside the altar as priest; leave the central niche empty light |
| `romans-5-12` | remove the white-haired elder; leave Adam and the garden |
| `galatians-5-16` | remove the glowing rayed dove in the arch and the dove emblem; leave foliage and sky |
| `revelation-1-1` | remove the sunburst behind Christ **and** the descending-dove emblem top left |

### 2. Halo, glow, or a glowing ark

GLOW-GO unless marked.

Glowing ark: `exodus-25-1` (also the pseudo-writing on the plan), `leviticus-16-1`,
`1-samuel-3-1`, `psalms-27-1`, `psalms-99-1`.

Halo or aura on a figure: `numbers-22-22` (also wings), `deuteronomy-18-15`, `judges-6-1`
(also wings, and the night), `judges-13-1` (also wings, and the cradle), `1-samuel-28-1`
(also the sun in a night scene, and the emblem scroll), `psalms-139-1` (also the naked baby —
see 3), `revelation-10-1`, `revelation-1-9`, `revelation-2-1`, `revelation-22-12`,
`revelation-21-1`, `revelation-12-1` (see 4 for its counts), `1-corinthians-15-1`,
`2-corinthians-3-1`, `ephesians-6-10`, `philippians-3-1`, `daniel-3-1`, `zechariah-4-1`,
`luke-1-26`, `luke-2-1` (also the missing infant, manger, Mary and Joseph), `luke-6-12`,
`luke-22-39`, `john-6-16`, `acts-5-17`, `acts-10-1` (GLOW-KEEP the bright clothing, aura goes),
`acts-10-34`, `acts-12-6` (GLOW-KEEP the light in the cell, aura goes), `acts-23-11`.

### 3. Nudity or gore

| id | what to change |
|---|---|
| `1-chronicles-1-1` | remove Adam, Eve and the fruit tree from a genealogy, or clothe them fully |
| `judges-3-12` | close Eglon's robe; shorten his hair; one short blade at Ehud's thigh; hills instead of the skyline |
| `2-samuel-20-1` | remove the severed head; the woman speaking from the wall, the army withdrawing |
| `esther-9-1` | remove the bodies and the bound prisoners; feast only (nothing bloody is drawn, so this is "offensive", not gore) |
| `psalms-139-1` | remove the cutaway and the glowing ring; a pregnant woman with her hand on her clothed belly |

### 4. Counts, missing or broken figures, contradictions

Broken or duplicated: `jeremiah-20-1` (head not joined through the stocks), `2-peter-3-1`
(bodiless head on a lamb), `2-thessalonians-1-1` (torso fragment pasted on the wall),
`2-thessalonians-2-1` (two mirrored praying men), `john-1-1` (transparency checkerboard in the
corner), `judges-3-12` (the three-bladed sword — with 3 above).

Counts: `revelation-1-9` (8 lampstands → 7; stars into the right hand; the sword outward),
`revelation-2-1` (8 → 7), `revelation-12-1` (8 stars → 12; dragon 6 heads/6 crowns/12 horns →
7/7/10; remove the 9 trumpeters; she should not yet hold the child), `revelation-13-1` (6 heads →
7, ten diadems), `revelation-17-1` (8 heads → 7, ten horns in all), `ezekiel-1-1` (six wings →
four), `daniel-7-1` (leopard six heads → four, four wings; the fourth beast).

Missing or extra people: `exodus-4-1` (remove the four witnesses; Moses alone at the bush with the
flock), `1-kings-17-1` (remove Ahab and three others; Elijah and the ravens alone), `esther-4-1`
and `esther-4-12` (Mordecai in sackcloth outside the gate, speaking through Hathach),
`isaiah-6-1` (wings over face and feet; remove the onlookers), `daniel-10-1` (the companions fled),
`john-4-1` (one woman at the well, not ten), `john-4-43` (heal at a distance — the boy is in
Capernaum), `john-20-11` (add the two angels in white), `acts-1-6` (add the two men in white),
`acts-10-9` (Peter alone on the roof; put reptiles and birds in the sheet), `luke-7-1` (the
centurion sends elders, he does not come), `james-2-14` (Abraham and Isaac beside the altar),
`luke-1-5` (**the picture it received**: the lampstand has six lamps, not seven — checked and
counted; Zechariah swings a chain thurible instead of a handheld firepan; and five bystanders watch
a vision that Luke 1:10 and 1:21-22 say nobody but Zechariah saw).

Wrong time of day: `exodus-14-1` (the crossing is through the night, 14:20-24), `2-chronicles-1-1`
(night, at the tent at Gibeon, before the temple), `nehemiah-2-11` (broken wall, burned gate, no
workers), `judges-6-1` (daylight threshing), `mark-1-35` (still dark), `mark-14-43` (night arrest),
`mark-15-33` (darkness over the land), `luke-23-26` (darkness until the ninth hour), `john-14-15`,
`john-15-1`, `john-15-18` (all night), `john-20-1` (still dark), `john-20-19` (evening),
`acts-16-25` (about midnight), `acts-20-7` (after midnight), `1-samuel-28-1` (night — with 2).

Other: `numbers-25-1` (no golden calf in Numbers 25; Baal of Peor, a plain stone altar),
`2-samuel-18-1` (adult Absalom caught by the head in the oak, hair short, riderless mule).

## Tools and quota

Free only. Order of resort: **Work Gemini** (paul.liu Monash profile) → the other Chrome profile's
Gemini → Codex, probed at most once a day. Every picture is edited from its PNG master on T7, read
only. After each: OCR with the project's Vision script, an independent review by a Claude subagent
with its own session (the gate refuses a self-review), the review bound to the new file's SHA, then
the gate itself.

| | |
|---|---|
| Other account (`lsy95112`) | 15 redraws done on it 2026-12-28; then "Limit reached — resets at 9:25 am" |
| Work Gemini (`paul.liu` Monash) | tried straight after, 2026-12-28: same refusal, "I can create more images as soon as your limit resets" |
| Codex | probed once, 2026-12-28: "You hit your spend cap set by the owner of your workspace." Still capped. Do not probe again before 2026-12-29 |
| **Next try** | **2026-12-28, 09:25** — the other account's own stated reset. Try Work Gemini first in case its day turns sooner. The weekly pool resets 29 Dec 13:25 |

### What to do first when quota is back

1. `psalms-93-1` — veil that leftmost figure. Three attempts have missed it; it is tiny and at the
   frame edge, so consider cropping the left strip, editing that, and compositing, rather than a
   fourth whole-frame pass.
2. `psalms-27-1` — plain stone in place of the Greek fret on the new doorway. Mine to fix.
3. `psalms-99-1` — the last of the five glowing arks, never drawn: remove the ark and its rays,
   put the closed tabernacle tent on the platform and a plain cloud column (99:7) above it. The
   prompt is written and was refused mid-send.
4. `leviticus-16-1` and `1-samuel-3-1` — only if the coordinator declines the waiver.
5. Re-review each in a fresh subagent session, rebind, run the gate.
6. Then the rest of group 2: the halo and aura list, about 28 ids, with `acts-10-1` and
   `acts-12-6` GLOW-KEEP.

### A series-wide thing worth a sweep of its own

The small badge in the top-left corner of `leviticus-16-1` was a classical **Greek temple** —
columns, triangular pediment, corner finials — the very same badge an independent reviewer flagged
on `luke-1-5`. Two unrelated squares carrying it means it is a shared emblem, not a one-off, and
there may be many more across the 1,444. I replaced these two (a censer, and a lampstand), but
somebody should sweep the whole set for that badge rather than catch it one picture at a time.
Related: `psalms-27-1`'s stonework carries a Greek key fret in the live picture too, so the motif
is in the scenery as well as the badges.

Whatever eventually copies this branch onto the shared root must refuse any id whose overlay gate
check fails, so a red square can never reach T7.
