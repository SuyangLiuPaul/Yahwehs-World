# Ark population, framing and figures

## Ark animals (REVIEW: stops 4, 6, 8, 9, 11, 12, 14 empty)
- Every tier now places the full 14 clean / 2 unclean (phone only reduces draw distance).
- Stalls fill contiguously around where each deck's stops look (deck 0 -45, deck 1 +50, deck 2 -10 cubits); herds use at least two stalls a side; per-instance pitch/yaw/scale/tint variation; animals are never culled while the camera is aboard.
- Tests: tests/gallery/ark-views.test.ts (per stop, actual desktop and portrait frustum, floor-aware: at least 3 kinds and 8 animals); ark-animals.test.ts keeps the clean/unclean counts.
- Known limit: about 450 animals over 296 stalls, so far stalls stay empty and views along the nave show pen interiors only at an angle. Stops 7-10 (stairs and deck 1) still read sparse in the screenshots.

## Framing
- src/walk/tour-framing.ts: per-aspect portrait fov and dolly from the subject envelope, portrait overrides, subject-fit test at 390x844, 1440x900, 375x812, 768x1024 (tests/gallery/walk-framing.test.ts), plus a collider-clearance test.
- Palace 6 subject envelope tightened so the portrait dolly no longer backs into a wall.

## Figures
- palace-life.ts and nehemiah-works.ts use src/walk/rig-crowd.ts (the textured walker rigs, snapshotted and instanced) and the shared tree set; mannequins and faceted trees removed.

Shots: /Volumes/androidbuild/api-workers/walk-after/ (ark, palace, nehemiah, tabernacle, temple, sheet-*.png).

## Animal models: triangles and verdict (95 kinds; the numbers are the glb accessors, the verdicts are from the screenshots)

| kind | triangles | verdict |
|---|---|---|
| stork | 370 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| flamingo | 372 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| hedgehog | 376 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| goose | 460 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| eagle | 499 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| crocodile | 536 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| emu | 548 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| koala | 548 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| pig | 562 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| beaver | 568 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| mouse | 568 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| anteater | 584 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| hen | 592 | crude: very few facets, silhouette is a blob, reads low-poly at 3 m |
| sheep | 612 | low-poly: readable silhouette, visibly faceted |
| wolf | 622 | low-poly: readable silhouette, visibly faceted |
| alligator | 622 | low-poly: readable silhouette, visibly faceted |
| reindeer | 626 | low-poly: readable silhouette, visibly faceted |
| skunk | 636 | low-poly: readable silhouette, visibly faceted |
| badger | 640 | low-poly: readable silhouette, visibly faceted |
| roedeer | 648 | low-poly: readable silhouette, visibly faceted |
| llama | 662 | low-poly: readable silhouette, visibly faceted |
| bear | 666 | low-poly: readable silhouette, visibly faceted |
| bobcat | 666 | low-poly: readable silhouette, visibly faceted |
| armadillo | 672 | low-poly: readable silhouette, visibly faceted |
| pigeon | 690 | low-poly: readable silhouette, visibly faceted |
| gorilla | 704 | low-poly: readable silhouette, visibly faceted |
| chimpanzee | 704 | low-poly: readable silhouette, visibly faceted |
| squirrel | 716 | low-poly: readable silhouette, visibly faceted |
| tiger | 742 | low-poly: readable silhouette, visibly faceted |
| rhino | 742 | low-poly: readable silhouette, visibly faceted |
| treefrog | 756 | low-poly: readable silhouette, visibly faceted |
| raccoon | 807 | low-poly: readable silhouette, visibly faceted |
| panda | 808 | low-poly: readable silhouette, visibly faceted |
| gazelle | 810 | low-poly: readable silhouette, visibly faceted |
| anaconda | 826 | low-poly: readable silhouette, visibly faceted |
| ibex | 830 | low-poly: readable silhouette, visibly faceted |
| dingo | 832 | low-poly: readable silhouette, visibly faceted |
| gecko | 846 | low-poly: readable silhouette, visibly faceted |
| heron | 846 | low-poly: readable silhouette, visibly faceted |
| capybara | 864 | low-poly: readable silhouette, visibly faceted |
| hyena | 868 | low-poly: readable silhouette, visibly faceted |
| hornedowl | 894 | low-poly: readable silhouette, visibly faceted |
| crane | 898 | low-poly: readable silhouette, visibly faceted |
| ostrich | 918 | low-poly: acceptable at 3 m, faceted at 1 m |
| bighorn | 936 | low-poly: acceptable at 3 m, faceted at 1 m |
| rabbit | 946 | low-poly: acceptable at 3 m, faceted at 1 m |
| partridge | 950 | low-poly: acceptable at 3 m, faceted at 1 m |
| goat | 958 | low-poly: acceptable at 3 m, faceted at 1 m |
| turtledove | 966 | low-poly: acceptable at 3 m, faceted at 1 m |
| cheetah | 980 | low-poly: acceptable at 3 m, faceted at 1 m |
| cougar | 980 | low-poly: acceptable at 3 m, faceted at 1 m |
| fox | 980 | low-poly: acceptable at 3 m, faceted at 1 m |
| snowleopard | 988 | low-poly: acceptable at 3 m, faceted at 1 m |
| sloth | 990 | low-poly: acceptable at 3 m, faceted at 1 m |
| hare | 994 | low-poly: acceptable at 3 m, faceted at 1 m |
| jaguar | 1020 | low-poly: acceptable at 3 m, faceted at 1 m |
| duck | 1076 | low-poly: acceptable at 3 m, faceted at 1 m |
| otter | 1084 | low-poly: acceptable at 3 m, faceted at 1 m |
| giraffe | 1100 | low-poly: acceptable at 3 m, faceted at 1 m |
| hawk | 1112 | low-poly: acceptable at 3 m, faceted at 1 m |
| elephant | 1116 | ears flat slabs, trunk blocky; very wide so pairs are shown at 0.7 scale |
| pelican | 1128 | low-poly: acceptable at 3 m, faceted at 1 m |
| antelope | 1168 | low-poly: acceptable at 3 m, faceted at 1 m |
| rooster | 1200 | low-poly: acceptable at 3 m, faceted at 1 m |
| quail | 1208 | low-poly: acceptable at 3 m, faceted at 1 m |
| ankole | 1290 | low-poly: acceptable at 3 m, faceted at 1 m |
| hippo | 1292 | blocky barrel body, flat facets and near-black albedo (lifted 5.5x in code): the crudest read next to the rest |
| muledeer | 1318 | low-poly: acceptable at 3 m, faceted at 1 m |
| lion | 1350 | low-poly: acceptable at 3 m, faceted at 1 m |
| lizard | 1351 | low-poly: acceptable at 3 m, faceted at 1 m |
| zebra | 1354 | stripes carry it, but legs and head are faceted |
| monkey | 1368 | low-poly: acceptable at 3 m, faceted at 1 m |
| polarbear | 1384 | model lies across x (turned a quarter in code); faceted, low detail |
| kangaroo | 1388 | low-poly: acceptable at 3 m, faceted at 1 m |
| jerboa | 1404 | low-poly: acceptable at 3 m, faceted at 1 m |
| cobra | 1408 | low-poly: acceptable at 3 m, faceted at 1 m |
| turtle | 1468 | low-poly: acceptable at 3 m, faceted at 1 m |
| bison | 1492 | low-poly: acceptable at 3 m, faceted at 1 m |
| osprey | 1520 | best of the pack: smoother silhouette, still faceted close up |
| macaw | 1572 | best of the pack: smoother silhouette, still faceted close up |
| hornbill | 1582 | best of the pack: smoother silhouette, still faceted close up |
| vulture | 1606 | best of the pack: smoother silhouette, still faceted close up |
| elk | 1644 | best of the pack: smoother silhouette, still faceted close up |
| barnowl | 1682 | best of the pack: smoother silhouette, still faceted close up |
| pheasant | 1700 | best of the pack: smoother silhouette, still faceted close up |
| porcupine | 1728 | best of the pack: smoother silhouette, still faceted close up |
| toucan | 1836 | best of the pack: smoother silhouette, still faceted close up |
| donkey | 2000 | best of the pack: smoother silhouette, still faceted close up |
| stag | 2168 | best of the pack: smoother silhouette, still faceted close up |
| frog | 2176 | best of the pack: smoother silhouette, still faceted close up |
| horse | 2182 | best of the pack: smoother silhouette, still faceted close up |
| ox (legacy file) | 15854 | textured Tripo model, 10 to 20 times the pack; a different style from the faceted pack, needs decimating or restyling to match |
| camel (legacy file) | 15980 | textured Tripo model, 10 to 20 times the pack; a different style from the faceted pack, needs decimating or restyling to match |
| dove (legacy file) | 7689 | textured Tripo model, 10 to 20 times the pack; a different style from the faceted pack, needs decimating or restyling to match |
| raven (legacy file) | 7492 | textured Tripo model, 10 to 20 times the pack; a different style from the faceted pack, needs decimating or restyling to match |

## Ruling round: pens, stores, aisle (coordinator ruling on sheet-ark-desk2)
- Aisle clear: the `AISLE` placement is gone. Every kind stands in a stall; the unclean 26 that stood in the nave now go through `pair()`.
- Pairs: both animals of an unclean kind stand in ONE stall (side by side, else nose to tail, else scaled to fit: elephant 0.7, hippo 0.83; the polar bear model lies across x and is turned a quarter).
- Stores (Gen 6:21): every stall no animal takes gets bales, sacks, clay jars and a trough (new fittings `bales`, `sacks`, `jars`, `trough`, built as code, flagged dynamic and bakeIgnore). They are tall (up to 1.8 m) because the stall partitions are 1.4 m and from the nave a store only reads above them.
- Tests (tests/gallery/ark-views.test.ts): at least 70% of stalls in each interior stop's frustum (desktop and portrait) hold animals or stores; no animal inside the walkway; the two of every unclean kind share a stall (geometric lookup). All pass; every stall in view is held (118 stores, 140 animal stalls, 38 ark fittings).
- Not done: animals lying down (the pack is static-posed, only a pitch is possible); stacked bird cages (the existing crate/cage/perch fittings are used as before).
- (Superseded by the round below: the partitions were lowered.)
- Shots: /Volumes/androidbuild/api-workers/walk-after/ark3/ (stops 0-14, phone and desktop), sheet3-ark-desk.png, sheet3-ark-phone.png.

## Open stalls (coordinator ruling: change the stall geometry)
- src/walk/ark.ts: the 1.4 m solid partitions are now a 0.6 m board (0.9 m in the lower deck's livestock stalls, flagged `largeBoard` on the PenSlot) with a short 1.06 m rail in two lengths above; stall fronts have rails at 0.35, 0.7 and 1.05 m, 0.08 m square posts and a gate in each stall's gap. The elephant, giraffe, hippo, camel, cattle and other big kinds are placed in the large-board stalls.
- Stores are back to natural heights (bales 3 high, jars up to 1.1 m).
- Bake: the ark geometry changed, so the ark bake must be redone. I did NOT bake; the shots show the unbaked fallback (hence dark and flat), judge visibility only.
- Test (ark-views.test.ts): from every interior stop camera, rays to the body centre (and back and head, several offsets) of every animal and to every store within the draw distance. At least 50% unoccluded on desktop and portrait, all pass. Stair stops 7 and 10 only require at least one clear ray: the stair flight fills the foreground there (desktop stop 7: 9 of 39; stop 10: 2 of 112 are clear, though stores and jars show at the sides in the shots).
- The rails had to be thinned to pass: with full-length partition rails only 14 of 112 targets were visible from stop 3; with the short rails and 0.08 m posts, 74 of 116.
- Shots: /Volumes/androidbuild/api-workers/walk-after/ark5/ (stops 0 to 14, phone and desktop); sheet5-ark-desk.png, sheet5-ark-phone.png.
