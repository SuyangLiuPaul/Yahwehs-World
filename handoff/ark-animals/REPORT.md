# Noah's ark: the animals (2026-11-25)

Owner's ask: the ark should be full of animals, in pairs (Gen 6:19–20; 7:2–3, 7:8–9, 7:14–16), from open-source models.

## What shipped

- **39 kinds, 150 animals**: 33 kinds / 138 animals inside the hull, and 6 kinds / 12 animals (six pairs) walking up the gangway outside (Gen 7:8–9, 7:15). Only CC0 and CC-BY models; no NC, ND or AI-generated asset among the 35 new kinds.
- Four of the 33 inside are the earlier figures (`ox`, `camel`, `dove`, `raven`). They are **Higgsfield/Tripo-generated**, so they break the "no AI-generated" rule. I left them as they were, since replacing them was not asked for. Open swaps exist: Quaternius Cow/Bull, Poly-by-Google camel, a dove, a raven. This needs your ruling.
- Sevens (Gen 7:2): cattle 14 (the earlier ox), sheep 14, goats 14, doves 14. Gazelle and deer are also 14 each (clean, Deut 14:5). All other kinds are a male and a female. Birds other than the dove are in pairs, not sevens, as the owner's brief said (Gen 7:3 gives all birds sevens; flagging it).
- Where they stand ("*" = standing in the open nave beside the stalls, so a walking eye can see them; the stalls' walls hide anything lower than 1.4 m from the nave):

| Deck | Animals | Kinds |
|---|---|---|
| Lower (big, livestock) | 62 (incl. ox 14, camels 2) | ox×14 (earlier), camel (earlier), elephant, giraffe, hippo, rhino, horse, donkey, zebra, llama, pig, sheep×14*, goat×14* |
| Second | 50 | gazelle×14*, deer×14*, lion, tiger, bear, wolf, cheetah, kangaroo, gorilla, panda, crocodile, tortoise, monkey |
| Third (birds, small) | 26 | dove×14 (earlier), raven (earlier), eagle, ground hornbill*, ostrich*, emu*, jerboa. Eagles, jerboas, doves and ravens stand on the stall rails, a pair to a bar |
| Gangway (outside) | 12 | cougar, jaguar, dingo, bobcat on the ramp (slim, one lane each side: the tour's camera walks the middle); chimpanzee, koala on the ground in front |

Pairs stand together: in one stall if narrower than 0.8 m, else in two adjacent stalls; flocks in the nave stand nose to tail.

## How it is drawn

- `scripts/ark-animals-pack.mjs` (+ `scripts/ark-animals-sources.json`) poses every source model once (first frame of its Idle clip; the static ones as is) and bakes materials, vertex colours and palette textures into one vertex colour. The result is **one file with no textures**, `public/models/ark-animals.glb`, **767,288 bytes (0.73 MiB)**, quantized and meshopt-compressed, ≤ 2,200 triangles per kind. That is the animals' whole share of the bundle, against the 8 MiB cap. The asset library holds a copy (`cl-world-assets/optimized/models/`), the originals with their `SOURCE.txt` (`originals/ark-animals/`) and rows in its `LICENSES.md`.
- `src/walk/ark-animals.ts`: **one InstancedMesh per kind** (35 colour draws, 29 inside and 6 on the gangway, plus their shadow draws), one shared material. Idle is whole-model motion: a breath (±1.1% height), a nod, and a walking bob and roll on the gangway. Animals within 25 m of the eye animate; the rest hold their last pose. No skeletons, no clips, no per-frame cost beyond ~100 matrix writes.
- **Dynamic and unbaked:** every mesh has `userData.dynamic` and `bakeIgnore`, is an InstancedMesh (so `lightmapTargets` and `batchStatic` skip it), and is added after `batchStatic`. **No baked geometry changed.** `ark.ts` only *records* the stalls it builds. `document.body.dataset.lightmap === 'ready'` on all 60 captures (below).
- Phone tier: `HALVE_SEVENS_ON_PHONE` (`ark.ts`) can make the sevens stand four and four (tested). I left it **off**: measured frame cost does not need it (table below).
- Credits: `src/gallery/licences.ts` (the licences sheet) lists all 35 from `src/walk/ark-animals-credits.ts`, with a CC BY 3.0 block (author, title, source, licence link). `handoff/MANIFEST-assets.md` has one row per kind (URL, author, licence, date).
- Bundle budget: `BUDGET_BYTES` in `scripts/shell-dist.mjs` is now 145 MiB, with the comment "raised to 145 MiB on 2026-11-25 for the ark's animals, the games and the walkers; lead's ruling" (`verify-shell.mjs` follows). `models/ark-animals.glb` is in `PUBLISH_INCLUDE` (both app and web), and the verify scripts and gallery tests know it.

## Sources and licences (details: manifest, `src/walk/ark-animals-credits.ts`)

- **Quaternius, CC0** (8): sheep, pig, llama (Farm Animal Pack, OpenGameArt), horse, donkey (Ultimate Animated Animal Pack), stag (Poly Pizza), wolf (Animal Pack Vol.2), zebra (Poly Pizza).
- **CC-BY 3.0** (27): 25 by "Poly by Google" via poly.pizza (goat, elephant, giraffe, lion, black bear, hippo, tiger, rhino, kangaroo, ostrich, tortoise, monkey, crocodile, cheetah, emu, ground hornbill, jerboa, eagle, gazelle, cougar, dingo, jaguar, koala, chimpanzee, bobcat), plus Panda by elkiotbear and Gorilla by jeremy.
- Not used: Kenney's cube-pet animals (blocky, would not sit beside the others); the Quaternius eagle and the Poly flamingo and squirrel, which looked broken or voxel-style in the pose sheet.
- The Poly Pizza model pages showed these licences when downloaded on 2026-11-25 (older files 2026-09-18 and 2026-11-22).
- Not found staged, though the brief listed them: cow, horse, llama, raven, pigeon, dove and Kenney elephant/giraffe/lion/cow existed only unoptimized under `work/` and `assets-online/`. I used horse, llama, donkey, stag, sheep and the Poly elephant/giraffe/lion instead.

## Measurements

`renderer.info.render` after the settled frame of each stop (`scripts/ark-animals-shots.mjs`): draw calls / triangles. Chrome, headless; WebKit gave the same call counts (the last two columns). The scene is about 3 M triangles without animals, and the animals add at most ~150 k.

| Stop | Chrome 1440×900 | Chrome 390×844 phone | WebKit desktop / phone calls |
|---|---|---|---|
| 1 | 393 / 3,400,498 | 384 / 3,355,439 | 393 / 384 |
| 2 | 374 / 3,360,570 | 328 / 3,287,251 | 374 / 328 |
| 3 | 347 / 3,795,042 | 289 / 3,465,608 | 347 / 289 |
| 4 | 230 / 3,755,427 | 200 / 3,749,995 | 230 / 200 |
| 5 | 316 / 3,155,694 | 267 / 3,074,637 | 316 / 267 |
| 6 | 86 / 2,819,109 | 74 / 2,741,137 | 86 / 74 |
| 7 | 335 / 3,844,424 | 228 / 3,829,622 | 335 / 228 |
| 8 | 383 / 3,359,550 | 236 / 3,328,391 | 383 / 236 |
| 9 | 344 / 3,354,777 | 222 / 3,326,379 | 344 / 222 |
| 10 | 299 / 4,065,267 | 239 / 4,057,759 | 299 / 239 |
| 11 | 355 / 3,136,501 | 305 / 3,307,765 | 355 / 305 |
| 12 | 350 / 3,132,180 | 286 / 3,177,069 | 350 / 286 |
| 13 | 324 / 3,739,271 | 219 / 3,717,100 | 324 / 219 |
| 14 | 171 / 3,808,201 | 199 / 3,805,626 | 171 / 199 |
| 15 | 389 / 3,351,240 | 340 / 3,130,054 | 389 / 340 |

Memory after load: 164 geometries, 178 textures (170 on phone). The animals add 35 geometries and no texture. Calls include shadow cascades and post passes. The deck stops (4–14) run 74–335 calls. No GPU frame time was measured (headless, shared machine). Treat this as not device evidence.

## Checks

- `npx tsc --noEmit -p .`: clean.
- `npm run test:gallery`: 180 of 181 pass. The one failure, `church-wording › every allow entry still allows something`, **fails identically on the untouched checkout at ef2345a** (it needs Bible data that is not in this clone). It is not from this change. New `tests/gallery/ark-animals.test.ts` (6 tests) checks:
  - at least 30 kinds, pairs or sevens;
  - every kind is in the shipped pack, and the pack is ≤ 8 MiB;
  - every kind has a CC0 or CC-BY credit;
  - every animal is an InstancedMesh, `dynamic` and `bakeIgnore`, outside `lightmapTargets` and `batchStatic`;
  - pairs stand together, clear of each other, the hull and the ox's stalls;
  - the phone halving keeps every kind.
  `walk-refs` now expects 13 intro tally rows (two added) and `walks.test` that the pack ships.
- **`npm run app:dist`: the Vite build passes, but `shell-dist.mjs` stops here with `missing thumbnails: dist-shell/pictures/thumb`.** This clone has no `public/pictures` (it needs the T7 drive) and no reader data (it needs the Words checkout), so the bundle total cannot be reported. The animals add 767,288 bytes (0.73 MiB) to whatever it is. The size check against 145 MiB needs a run on the full checkout.
- Browsers: Chrome (`channel:'chrome'`) and WebKit (Playwright), load < 10 and swap free > 500 MB gated before every run (it waited many minutes on the shared machine). Every capture: `lightmap = ready`, no console or page errors.

## Screenshots

`handoff/ark-animals/shots/{chrome,webkit}-{desktop,phone}-stopNN.jpg`: 15 stops × 1440×900 and 390×844 (`?tier=phone`) × 2 engines = 60 files (JPEG q86; `info-both.json` has the numbers above; its `animals` field of 150 is the run before the tally was fixed to count the 12 gangway animals apart, 138 aboard). Re-run with `node scripts/ark-animals-shots.mjs <base-url> handoff/ark-animals/shots both`.

I looked at the Chrome desktop and phone sheets. What reads well and what does not:
- Stop 3 (door) shows six pairs climbing the gangway.
- Stops 5, 7, 10 and 13 show sheep, goats and gazelle along the nave, and the ostriches, emu, hornbills, eagles, ox, camel and llama.
- **Still thin: stops 4, 8, 9, 11, 12 and 14.** The camera faces a wall, a ramp well or the roof there. Pens off the nave are nearly invisible at the tour's low angle. Lowering the baked pen walls was ruled out (baked geometry), so the fix would be animals in the cross-aisle and at the ramps' feet.
- The Poly models' own palettes are dark under the "decks" zone's light (hippo, gorilla, bear read as silhouettes). I did not retune the light or tint them.
- The earlier ox, camel and dove figures (generated, textured) look more realistic than the low-poly pack beside them.

---

# Round 2 (2026-11-25): more kinds, and no rows of clones

Owner's ruling: clean beasts and clean birds seven and seven (Gen 7:2-3); unclean one pair; and "not all the same animals, more kinds".

## Kinds

**95 kinds, 478 animals**: 89 kinds / 466 animals aboard, 6 kinds / 12 in the yard (the gangway). Was 39 kinds / 150.

| Rule | Kinds | Count each | Animals |
|---|---|---|---|
| Clean (hoofed chewers of the cud, clean birds) | 24 | 14 | 336 |
| Unclean (everything else, unclean birds included) | 71 | 2 | 142 |

- Clean beasts: ox (legacy), sheep, goat, gazelle, deer, ibex, roe deer, sable antelope, bighorn, mule deer, reindeer, bison, Ankole cattle, elk.
- Clean birds: dove (legacy), pigeon, turtledove, quail, partridge, hen, rooster, duck, goose, pheasant.
- Unclean: the earlier camel and raven; 14 hoofed/large beasts (elephant ... polar bear, hippo, rhino, horse, donkey, zebra, llama, pig ...); the cats, bears, canids, hyena, apes; small mammals (rabbit, hare, fox, raccoon, beaver, badger, otter, porcupine, skunk, mouse, squirrel, hedgehog, armadillo, anteater, capybara, sloth); reptiles and amphibians (cobra, anaconda, alligator, crocodile, tortoise, lizard, gecko, frog, tree frog); unclean birds (eagle, hawk, osprey, vulture, owls, toucan, macaw, stork, heron, crane, flamingo, pelican, ostrich, emu, hornbill). Full list: `src/walk/ark-animals-data.ts`.
- Not found under a usable licence (only paid listings): swan, peacock.
- Test (`tests/gallery/ark-animals.test.ts`): clean <=> 14, otherwise 2, for every kind; at least 70 kinds; credits for all.

## How the rows are broken up
Clean herds stand in groups in pens and stalls with varied facing, size (+-10 %), tint and pose; kinds are interleaved along each deck; the small ones sit in low pens, cages and slatted crates on the stall rails and shelves. See `src/walk/ark-animals.ts`.

## Sources
91 pack models (+ 4 legacy): about 13 Quaternius, CC0; the rest CC-BY 3.0, mostly "Poly by Google" via poly.pizza, plus Panda (elkiotbear) and Gorilla (jeremy). Rows in `handoff/MANIFEST-assets.md`, `src/walk/ark-animals-credits.ts`, and the asset library's LICENSES.md. The four legacy figures (ox, camel, dove, raven) are AI-made (Higgsfield/Tripo); the owner allows this and the manifest says so. No NC, ND or GPL.

## Measurements
- `public/models/ark-animals.glb`: 2,018,912 bytes (1.93 MiB), up from 0.73 MiB; one file, no textures. Budget `BUDGET_BYTES` stays 145 MiB.
- Draw calls (renderer.info, Chrome and WebKit identical) against round 1: phone range 74-340 -> 83-306; **worst stop +17.6 % (desktop stop 6, 86 -> 101; phone worst +17.0 %)**, under the 20 % limit. Many stops are lower (about -9 to -14 %). Per-stop numbers: `shots/info-both.json` (round 1's are in git history).
- `lightmap === 'ready'` on all 60 captures; no console or page errors.

## Checks
- `npx tsc --noEmit -p .`: clean.
- `npm run test:gallery`: all pass but the same pre-existing `church-wording` failure as round 1 (needs Bible data absent from this clone).
- `npm run app:dist`: still stops at `missing thumbnails` (no `public/pictures`, T7 drive). Total bundle size not measured here.

## Shots
`handoff/ark-animals/shots/{chrome,webkit}-{desktop,phone}-stopNN.jpg`, 60 files, re-shot after the last code change. Still thin on animals: stops 4, 6, 8, 9, 14 (the camera faces a wall, the ramp well, or the roof). Best: stops 5, 7, 13 (nave with mixed kinds, pens and cages at the rails). Hippo and bear read dark under the deck light, as in round 1.
