# Every person and creature this app has to render

The buildings in this app are written as geometry from the measurements the
text states. People and animals cannot be: Scripture gives no dimensions for a
man, an ox or a dove. They are therefore **generated models** — the only meshes
in the repository that were not authored here — and they are held to four rules
that keep them from becoming an invention dressed as data.

1. **Scale is not optional.** Every figure is scaled to a stated height in
   metres and stood on `y = 0` (`src/walk/figures.ts`). A generator returns a
   mesh at whatever size it feels like; an ox the height of a dog would teach
   the ark wrong, and teaching the ark right is the only reason the page exists.
2. **Counts come from the text, never from the scene.** Where a passage counts
   — seven and seven, two and two, eight souls — that number is what is placed,
   and the placement is computed from the same numbers the room spacing is.
3. **Kinds are the text's; species are ours, and the card says which.** Genesis
   names the raven and the dove (8:7–12) and Leviticus names the camel unclean
   (11:4). The account of the loading names no other species anywhere. So one
   ox stands for "a clean kind" as a display choice, and every Evidence dialog
   that shows one says so.
4. **Provenance is recorded.** Model, prompt, job id, cost and terms go in
   `handoff/MANIFEST-assets.md` before the file is committed — including the
   jobs that were thrown away.
5. **Where the text DOES settle an appearance, it settles it.** The list is
   short, and every reference prompt has to carry it. So far it is one entry,
   and it overturns the most familiar picture there is — see *Hair* below.

**Pipeline** (the one that works; the first attempt did not):
`generate_image` → a clean full-body reference on a plain ground →
`tripo_h3_1_image_to_3d` (`texture_quality: detailed`, `geometry_quality:
detailed`) → `python3 scripts/pack-figure.py in.glb out.glb --colour 1536
--maps 512` → `public/models/`. Text-to-3D was tried first and produced 2,900
triangles under a smeared atlas with no face on it at all — the owner walked up
to one of the eight and said *八个人都没有眼睛*. Image-to-3D from a photographic
reference gives eyes, hands, sandal straps and toes at 19,000 triangles, and
the packing step takes the file from 2.6 MB to 1.0 MB.

### Hair — men are drawn short-haired

*Doth not even nature itself teach you, that, if a man have long hair, it is a
shame unto him?* — 1 Cor 11:14. It is the only statement anywhere in the
letters that bears on how a man wore his hair, and it settles the question for
every male figure in this app: **short.** The reference prompt says so, and a
generated man who comes back long-haired is rejected and regenerated.

This is not a small correction. The long-haired Jesus of nearly every painting,
film and children's Bible is an artistic convention — it descends from
classical and Byzantine models, not from anything in the text — and it is
almost certainly wrong. The app does not render him at all (below), but it does
render the twelve, the crowds, and every man from Adam onward, and all of them
are short-haired.

**The objection, answered, because it will be raised.** *Was he not a
Nazarite, and did not a Nazarite leave his hair uncut (Num 6:5)?* No: that
confuses **Nazarene** — 「拿撒勒人」, of the town, Matt 2:23 — with **Nazarite**,
the vow of Num 6. They are different words. And the text closes it from the
other side: he came *eating and drinking* and was called a winebibber (Matt
11:19; Luke 7:34), which a man under the vow could not have done (Num 6:3). So
the one argument ever offered for long hair fails on the text that supposedly
supports it.

The six figures already built pass this: the reference photograph for `man` is
short-haired and short-bearded.

---

## Built today

| Model | Height | Where it stands | Count | Basis |
|---|---|---|---|---|
| `man` | 1.72 m | ark, second deck | 4 | Gen 7:13 — Noah and his three sons |
| `woman` | 1.63 m | ark, second deck | 4 | Gen 7:13 — his wife and his sons' wives |
| `ox` | 1.45 m | ark, lower deck rooms | 14 | Gen 7:2 — of a clean kind, seven and seven. **Species is a display choice** |
| `camel` | 2.05 m | ark, lower deck rooms | 2 | Gen 7:2 with Lev 11:4 — the camel is **named** unclean |
| `dove` | 0.30 m | ark, second deck rails | 14 | Gen 7:3; 8:8 — of fowls, seven and seven |
| `raven` | 0.50 m | ark, second deck | 1 | Gen 8:7 — the one sent out first |
| `shepherd-v1` | 1.70 m | globe staffage | — | display only; names no one |
| `traveller-v1` | 1.70 m | globe staffage | — | display only; names no one |

Eight of the ten are the ark's. Two figures serve eight people and two serve
sixteen beasts, because a model is loaded once and placed many times.

**Made and waiting for their scenes** — the recurring cast of the list below,
built ahead of the units that need them. The register in `src/walk/figures.ts`
is the one place that states each height and why it is that height.

| Model | Height | Withers | Why it looks like this |
|---|---|---|---|
| `priest` | 1.70 m | — | The garments of Ex 28:40–42 — linen coat, girdle, bonnet — with the girdle's blue, purple and scarlet from Ex 39:29. **Barefoot**, because no shoe is among the garments listed. Hair polled: not shaven, not long (Ezek 44:20) |
| `sheep` | 0.86 m | 0.76 m | **Fat-tailed**, the Near Eastern breed, because Lev 3:9 has the whole rump taken off hard by the backbone and burnt — that is a fat tail and nothing else. A woolly-tailed European sheep makes the verse unreadable |
| `lamb` | 0.63 m | 0.55 m | A yearling, which is what both the passover and the daily offering call for (Ex 12:5; 29:38). **Not a scaled-down sheep** — a yearling is short-legged and big-headed, and is modelled as its own animal |
| `goat` | 0.92 m | 0.80 m | The Syrian long-eared type. Sheep and goats are built as plainly different animals because Matt 25:32 turns on telling them apart |
| `ass` | 1.35 m | 1.05 m | Height is to the **ear tips**; the back is at 1.05 m, which is why a man riding one has his feet near the ground |

**Which height.** `loadFigure` scales by the bounding box, and for an animal
that box reaches whatever is highest as posed — a donkey's ears, a goat's
horns — not the withers a lexicon would quote. The register records both.
Confusing them would put a donkey's back at a man's chest.

---

## Still to make, unit by unit

Every unit of `src/plan-units.ts` whose planned scene has something living in
it. **Count** is what the text states; *not counted* means the passage gives a
scene and no number, and the scene will show a plausible few and say so.
Figures marked **(reuse)** are already built.

### Genesis to Joshua

| Unit | Figures | Count | Verse |
|---|---|---|---|
| creation | beasts of the field, fowl, creeping things, fish, sea creatures | not counted, "after his kind" | Gen 1:20–25 |
| creation | the man and the woman | 2 | Gen 1:27; 2:22 |
| fall | the serpent; cherubim with a flaming sword | serpent 1; cherubim not counted | Gen 3:1, 24 |
| flood | *(reuse)* man, woman, ox, camel, dove, raven | done | Gen 7:2–3, 13 |
| babel | builders, brick moulds | not counted | Gen 11:3 |
| abraham | Abraham, three visitors, a herd, a flock, a ram in a thicket | visitors 3; ram 1 | Gen 18:2; 22:13 |
| isaac-jacob | Jacob, angels on the ladder, sheep, goats (ringstraked, speckled) | not counted | Gen 28:12; 30:39 |
| joseph | Joseph, his brothers, Egyptians, oxen, asses, seven fat and seven lean kine | brothers 11; kine 7 + 7 | Gen 41:2–4; 42:3 |
| exodus | Israelites on foot, Egyptian horses and chariots, frogs, locusts, livestock | men 600,000 on foot beside children; chariots 600 chosen | Ex 12:37; 14:7 |
| sinai | Moses, Aaron, the people at the bounds, a golden calf | calf 1 | Ex 19:17; 32:4 |
| tabernacle | priests in their garments, a bullock, two rams, a lamb morning and evening | bullock 1; rams 2; lambs 2 a day | Ex 29:1, 38–39 |
| leviticus | the five offerings' beasts: bullock, sheep, goat, turtledove, young pigeon | by offering | Lev 1–7 |
| wilderness | the four camps by their standards, Levites about the tent | 603,550 numbered | Num 2:32 |
| deuteronomy | six tribes on Gerizim, six on Ebal | 6 + 6 | Deut 27:12–13 |
| conquest | priests bearing the ark, seven priests with seven trumpets, armed men | priests 7; circuits 7 | Josh 6:4 |
| judges | Gideon's three hundred with pitchers, torches and trumpets | 300 | Judg 7:16 |
| ruth | reapers, gleaners, ten elders in the gate | elders 10 | Ruth 2:3; 4:2 |

### Samuel to Chronicles

| Unit | Figures | Count | Verse |
|---|---|---|---|
| samuel-ark | Eli, Samuel, Philistine soldiers, the ark carried off | — | 1 Sam 4 |
| saul | David; **Goliath, six cubits and a span** — the one figure in the canon whose height is given | Goliath 1 | 1 Sam 17:4 |
| david | the ark's bearers, oxen, David dancing, six paces and a sacrifice | oxen and fatlings at six paces | 2 Sam 6:13 |
| solomon | priests, Levites, singers, the sacrifice at the dedication | oxen 22,000; sheep 120,000 | 1 Kgs 8:63 |
| divided | two calves of gold | 2 | 1 Kgs 12:28–29 |
| elijah | Elijah, 450 prophets of Baal, a bullock on each altar | prophets 450; bullocks 2 | 1 Kgs 18:19–23 |
| elisha | the Shunammite, her husband, the child, an ass | — | 2 Kgs 4 |
| fall-israel | Assyrian soldiers, captives | — | 2 Kgs 17:5–6 |
| fall-judah | Chaldean soldiers, captives, the vessels carried away | — | 2 Kgs 25:13–17 |
| chronicles | workmen, bearers of burdens, hewers | 70,000 + 80,000 | 1 Chr 22:2, 15 |

### Return to the prophets

| Unit | Figures | Count | Verse |
|---|---|---|---|
| return | returning families, priests, singers, horses, mules, camels, asses | horses 736; mules 245; camels 435; asses 6,720 | Ezra 2:66–67 |
| nehemiah | builders on the wall, each with a weapon and a hand to the work | — | Neh 4:17 |
| esther | the king, the guests, servants at the feast | guests: all the people in Shushan, seven days | Esth 1:5 |
| job | Job, his friends, oxen, asses, sheep, camels, and then double | first 7,000 sheep, 3,000 camels, 500 yoke oxen, 500 asses; after, double | Job 1:3; 42:12 |
| psalms | pilgrims going up | — | Ps 122:4 |
| wisdom | the bride and the bridegroom in the garden | — | Song 4:12 |
| isaiah | **seraphim, each having six wings** | wings 6 each | Isa 6:2 |
| jeremiah | the potter at his wheel | 1 | Jer 18:3 |
| ezekiel | **four living creatures**, each with four faces (man, lion, ox, eagle) and four wings; wheels full of eyes | creatures 4; faces 4; wings 4 | Ezek 1:5–18 |
| ezekiel-temple | priests in the chambers, the altar's offerings | — | Ezek 42:13 |
| daniel | the image of gold; the three in the furnace; the fourth in the fire; lions | image 1; men 3 + 1 | Dan 3:1, 25 |
| minor | Nineveh's people and cattle | 120,000 who cannot discern, and much cattle | Jonah 4:11 |

### The Gospels and Acts

| Unit | Figures | Count | Verse |
|---|---|---|---|
| matthew | the multitude on the mountain; the wise men; Herod's soldiers | wise men *not numbered* — the text counts gifts, not men | Matt 2:11; 5:1 |
| mark | the twelve in a boat, fishermen, the storm | 12 | Mark 4:35–38 |
| luke | Mary, Joseph, the child in a manger, shepherds, an ox and an ass | shepherds not counted; **the ox and the ass are not in the text** and must be omitted or flagged | Luke 2:7–8 |
| john | worshippers in Herod's courts, money changers, oxen, sheep, doves | — | John 2:14 |
| acts-jerusalem | the hundred and twenty; the three thousand added | 120; 3,000 | Acts 1:15; 2:41 |
| acts-scattered | Cornelius, his household, Peter, the sheet of creatures | — | Acts 10 |
| paul-1 | the priest of Jupiter with oxen and garlands | oxen not counted | Acts 14:13 |
| council | the apostles and elders | — | Acts 15:6 |
| paul-2 | Paul, Silas, the jailer and his house | — | Acts 16:27–33 |
| paul-3 | Demetrius, the craftsmen, the crowd in the theatre | — | Acts 19:24–29 |
| paul-trials | Agrippa, Bernice, the chief captains, Paul in bonds | — | Acts 25:23 |
| paul-rome | **two hundred and seventy-six souls** aboard | 276 | Acts 27:37 |
| epistles-paul | readers in each city | — | — |
| epistles-general | the strangers scattered through five provinces | 5 provinces | 1 Pet 1:1 |

### Revelation

| Unit | Figures | Count | Verse |
|---|---|---|---|
| rev-churches | one like unto the Son of man among seven lampstands | lampstands 7; stars 7 | Rev 1:12–16 |
| rev-visions | **twenty-four elders** on twenty-four seats; **four beasts** full of eyes, each with six wings | elders 24; beasts 4; wings 6 | Rev 4:4–8 |
| new-jerusalem | twelve angels at twelve gates | angels 12; gates 12 | Rev 21:12 |

---

## What this list is for

Three things fall out of it, and they are the reason it exists rather than a
paragraph promising figures later.

**The reusable set is small.** Across fifty-six units the recurring figures are:
a man, a woman, a priest, a soldier, a shepherd, a king; an ox, a sheep, a
goat, an ass, a camel, a horse, a lion, a dove, a raven, an eagle. Sixteen
models cover the overwhelming majority of the scenes above — a crowd of three
thousand is one figure placed three thousand times, not three thousand models.
That is what keeps the app from growing without limit, and it is why
`src/walk/figures.ts` loads by URL and clones: **one download, one geometry,
many transforms.**

**Some figures are measured, and those are not display choices.** Goliath's six
cubits and a span (1 Sam 17:4), the sixty-cubit image (Dan 3:1), the seraphim's
six wings (Isa 6:2), the living creatures' four faces and four wings (Ezek
1:6): these are stated and must be built to the number, exactly as the
buildings are.

**Some figures are famously in the pictures and not in the text.** The ox and
the ass at the manger, and a specific number of wise men, are the two that
will be asked about most. They are listed above so that the decision is made
once, in the open: they do not go in, or they go in labelled.

---

## Naming a figure — the rule, decided 2026-09-18

The owner asked for as many figures as possible to be **individual people**:
Elijah, Elisha, Paul, and so on, rather than one generic man standing in for
all of them. That is a change to rule 3 above, and it needs a rule of its own,
because the objection that rules out a face for Jesus applies in a weaker form
to everyone else: **the text is silent about what almost all of them looked
like, and a model is not silent.** A reader who meets a figure captioned 以利亚
will remember that face as Elijah's whether the caption qualifies it or not.

So the line is drawn where the project already draws every other line — at what
the text actually says:

> **A figure is named only when the text describes it. Everyone else is a role.**

That is not a smaller list than it sounds, and it is a far more interesting one,
because the descriptions that do exist are mostly *not* the ones the pictures
use:

| Named | What the text gives | Verse |
|---|---|---|
| Goliath | **Six cubits and a span** — the only stature given for anyone in the canon — with brass helmet, a coat of mail of 5,000 shekels, brass greaves, a brass target between the shoulders, a spear staff like a weaver's beam | 1 Sam 17:4–7 |
| The high priest | The fullest description of a person's appearance anywhere in Scripture: ephod, breastplate of twelve stones each graven with a name, a robe with bells and pomegranates alternating on its hem, a mitre with a plate of gold | Ex 28:4–38 |
| Elijah | **An hairy man, and girt with a girdle of leather** — the sentence by which the king's men knew him | 2 Kgs 1:8 |
| Elisha | He takes up Elijah's mantle, and he is **bald** — which is the point of the mocking at Bethel | 2 Kgs 2:13, 23 |
| John the Baptist | Raiment of camel's hair, a leathern girdle | Matt 3:4 |
| Moses | An old man — fourscore years at Ex 7:7 — with the rod of God, and a face that shone | Ex 7:7; 17:9; 34:29 |
| Saul | **From his shoulders upward higher than any of the people** | 1 Sam 9:2 |
| Zacchaeus | **Little of stature** — which is why he climbs the tree | Luke 19:3 |
| Nebuchadnezzar, driven out | Hair grown like eagles' feathers, nails like birds' claws | Dan 4:33 |

Four of those nine are **measurements or statures**, which is this project's own
subject. Goliath and Saul and Zacchaeus are in the list for exactly the reason
the ark and the temple are: the text gives a size, so the size is built.

Everyone the text does not describe stays a **role** — a man, an old woman, a
boy, a shepherd, a scribe, a soldier of this army or that. That covers every
scene in the plan without asserting anything, and it is also what the scenes
need: a crowd is one figure placed three thousand times.

**The roster is `handoff/ROSTER.json`** — thirty-nine entries with the verse, the
height and the reference prompt for each, in the order to generate them.

### What each step costs, measured 2026-09-18

| Step | Where | Cost |
|---|---|---|
| Reference photograph | `gpt_image_2_5` | 1 credit |
| Photograph → mesh | **local TRELLIS.2 on this Mac** | free, ~8 min |
| Rig + one animation clip | `3d_rigging` (Meshy) | 8 credits |

Animation is the expensive line, and it does not have to be paid per clip. The
rigging service fits the same humanoid skeleton every time, so **one figure
bought with six clips gives a clip library that drives all the others**, and
every further figure costs one rig. `scratchpad/glb-rig.mjs` is the check —
two rigs retarget iff their bone names and hierarchy agree — and it should be
run on the first two rigged files before the rest are ordered.

---

## Cloth that sways — spring bones, 2026-09-18

A robe skinned to the body alone is a rigid skirt hung from the hips, and it
follows the legs: on a real stride (the CMU walk) a shin stands clean outside
the cloth in five frames of twelve. Every figure `person.py` builds now carries
chains of small extra bones under what hangs — eight columns down the skirt,
one down each end of the girdle, five round the back of a veil or head-cloth,
one down the beard — and the cloth is weighted to them
(`tools/autorig/springs.py`; `--springs 0` builds a figure without). The file
carries each chain's parameters and a dozen capsules measured from the body as
glTF extras. The app swings them: `src/walk/springs.ts` is a page of Verlet —
attach with `SpringRig.from(root)` after `loadFigure`, call
`rig.update(dt, distanceToCamera)` after the mixer, and past 40 m the chain is
put to rest and costs nothing. Thirty to sixty microseconds a figure a frame.

Two things learnt the hard way, both written into the code: a capsule on the
BONE'S line reaches the belly and sticks out of the back, so every collider is
re-centred on its flesh first; and a segment's rest must be the whole chain
hanging under the body bone, not the segment above it as it leans now — the
other way a 35° allowance compounded to 175° and a knee lifted the hem to the
thigh. `figures-springs.html` stands the file as it was beside the file with
springs, playing the same clip in step, and is where to look before touching
a parameter. Not wired into any scene yet: `place()` still uses
`Object3D.clone`, which shares bones between copies — a crowd of rigged
figures needs `SkeletonUtils.clone` and one `SpringRig` per copy.

---

## The one figure this app does not give a face

**Decided, with the owner, 2026-09-18.** Jesus is not rendered as a figure.
Where a scene has him in it, **the camera stands where he stands.** You are in
the boat when the waves beat into it; you sit where he sat and look down at the
multitude; you see the three asleep in the garden.

Three reasons, in order of how hard they are to argue with:

1. **The text gives nothing to build from** — with the one exception above,
   which cuts against the pictures rather than toward them: the letters settle
   that a man wore his hair short, so the familiar long-haired figure is wrong
   even on the little the text does say. Beyond that there is no description of
   his appearance anywhere in the canon. The nearest thing, Isa 53:2 — *no form nor
   comeliness that we should desire him* — is a refusal to describe, not a
   description. Every other figure in this app is generic because the text is
   silent about the individual; here the silence is about the one person a
   reader would most take the picture for a portrait of.
2. **The project's own escape hatch does not reach.** Everything else unstated
   is handled by one sentence: *the number is the text's, the species is a
   display choice, and the card says which.* It works for an ox standing for a
   clean kind, because nobody remembers that ox. It does not work for a face:
   a reader will carry it for life, and a caption cannot undo that.
3. **The second commandment.** Ex 20:4, and Deut 4:15 — *ye saw no manner of
   similitude*. For an app called 雅伟之界 that is not a detail to be waved
   past.

**The twelve are rendered** — ordinary men, no attempt to say which is which,
under the same rules as everyone else.

**Revelation 1:12–16 is the one honest complication**, and it is recorded here
rather than smoothed over: that passage *does* describe him, and at length —
hair white as snow, eyes as a flame of fire, feet like fine brass, a voice as
many waters. It is the only extended description in the canon, and it is a
vision of the glorified Christ rather than a portrait. The way through is the
text's own: *his countenance was as the sun shineth in his strength*, and John
*fell at his feet as dead*. Build what is described — the lampstands, the brass,
the light — at the brightness the passage states, and what a reader can look at
is light, not a face. The literal reading and the aniconic one land in the same
place.

This is an editorial decision, not a technical one. It was weighed; if it is
ever revisited, revisit it here.

## Tailored gallery cast, 2026-12-24

This replaces the spring-bone workflow above for the five gallery ids. Keep the
old source GLBs accessible through git revision `8d85bd2`. Rebuilding uses their
embedded parts and maps and requires no external assets. The card still shows
`idle` at **0.5 s**, sample 12 of the old 24 Hz idle. See
`scripts/render-figures.mjs` for the original 30° camera, 0.28π azimuth,
2.1 heights distance and 0.22 heights elevation. The viewer in
`src/figures-view.ts` starts at idle, facing front at 2.2 heights. The
side-by-side `figures-springs.html` is a diagnostic, originally opening on
walk. It now compares the two resolutions by default.

### Diagnosis

The four male GLBs had 109–111 nodes and the woman had 134. The five shared
Mixamo-named MakeHuman hierarchies, 171 idle samples, 32 walk samples and the
same six clip names. The T-pose correction in `mocap.py` maps the head and
Neck1 independently. Their captured pitches survive the mapping. The idle take
139_02 and speech take 19_08 both brought a downward gaze into neutral roles.
The head was already 28.3–31.2° off upright on the card, rendered without
invoking the spring solver. Raising the camera or turning the entire root
would leave the neck bent and tilt the feet. The previous hand-keyed prayer
actually tipped the face *up* by about 14° relative to bind.

`garment.py` welded sewn panels but left single surfaces at the edges.
Nearest-body skinning, the two-stage arm lowering in `person.py` and the
separate mantle exposed underlying skin at the armholes. The old girdle was
a sheet. `springs.py` added angular chains to the hem, belt ends, beard and
veil. Those chains neither gave an edge thickness nor repaired a bad rest
drape. A back view revealed shins through the skirt, and the old veil already
stood away from the head in the unsprung pose. Boundary counts below include
intentional openings such as the old unlined neckline. They count exposed
edges, not the number of visible tears.

### Parts and terms

| Part | Source and licence |
|---|---|
| Head, neck, hands, lower legs, feet and skin UVs | Matching 8d85bd2 gallery GLB, MakeHuman/MPFB CC0. Original fit and skin per `person.py`. Covered torso and upper limbs omitted. The man and old man retain the existing generated face paintings from `photoface.py` and the project's Higgsfield gpt_image_2_5 references, subject to the existing manifest terms. |
| Eye geometry, brows, lashes | MakeHuman/MPFB high-poly eyes, eyebrow001 and eyelashes01, CC0. Project-authored projected iris, sclera and highlights replace the old corneal texture. Pore normal, vertex tint and occlusion are local calculations. |
| Hair and beards | CC0 MPFB short01 on Elijah and the young man, short02 on man and old man, Grinsegold beard_sigmund on the three bearded men. Existing white treatment retained for the old man. Short tapered strands generated here from those surfaces. The young man is clean-shaven. The woman's hairline is vertex colour under the veil. |
| Garments | Project-authored panel profiles, rolled edges, sleeves, cuffs, veil, girdle, knot and ends. Reuse the embedded ambientCG Fabric019/036 colour and normal maps, CC0. Elijah wears a rough hair-cloth mantle with a short nap and an outer leather girdle per 2 Kings 1:8. Leather appearance is a tinted, roughened material. Colours, cut, facial features, ages beyond the labels and stances are illustrative. |
| Motion | Project-authored compact skin, idle, walk, look, speak, carry and pray in `tools/autorig/cast.py`. No capture data in these six new loops. Foot tracks are independent of the shifting pelvis. The hem follows the foot trajectory with a delay. The veil blends head and shoulders into a separately keyed lower drape. Legacy live springs remain available for older files. |
| Crowd | The new far man drives the near pool and the two vertex animation texture (VAT) meshes. `cast_extras.py` uses the installed Three distribution's meshoptimizer (MIT) as a tool. Only the outer panel is retained on the distant, double-sided VAT proxies. The atlas and packed position/normal frames inherit the man's terms. |
| Shepherd and traveller | The existing project-generated Higgsfield Casual_Walk GLBs and maps, original terms and job records in MANIFEST-assets.md and data/scenes/journey-figures.json. Only upper spine, neck, compensating head and hip-height keys changed. |
| Six JPEGs | Local software rasterization of the above parts, inheriting their terms. No new model job, prompt, download or charge. The crowd picture is a representative composition using the three tiers. |

### Reproduction and interpretation

From the worktree root, use the installed Python with NumPy, SciPy, Pillow,
Numba and OpenCV, and the installed Node/Three dependencies. Limit numerical
libraries to one worker per process. The reconstruction and inspection commands are

```sh
python3 tools/autorig/cast.py
python3 tools/autorig/cast_extras.py
python3 tests/gallery/cast.test.py --baseline   # expected to fail at 8d85bd2
python3 tests/gallery/cast.test.py --clearance
python3 tools/autorig/cast_render.py before
python3 tools/autorig/cast_render.py full
python3 tools/autorig/cast_render.py far
python3 tools/autorig/cast_render.py extras
```

Review `~/Builds/codex-world/cast-shots/full` before copying the five id JPEGs
to `public/figures/springs` and crowd.jpg to `public/figures`. The sheets
sample 0/8 through 7/8 of the loop at front, 45°, side and back. The detail
rows show face, shoulders, hand and hem. The CPU renderer approximates key,
bounce, rim, tone curve and contact shadow. Viewer studies use the canvas
dimensions derived from the dialog CSS at 375×812, 768×1024 and 1440×900.
The canvas is common to both languages. No browser screenshots of the
surrounding localized page or device frame rates were obtained.

The GLB check samples at least 48 Hz including both endpoints. It applies
the animated world rotation times the inverse neutral world rotation to
upright. This measures departure from the upright sculpt, excluding yaw and
the natural S curve of local bone axes. It cannot detect a face sculpted
looking down in bind. Feet use the lowest 35 mm of the bind surface,
scaled to displayed height. Slide is the largest horizontal extent of a
sole patch during continuous contact below 10 mm. For in-place walk the
median contact velocity is removed. Sink and lift are extrema of the lower
sole relative to the bind floor. A dash indicates no sustained contact.
The additional clearance check estimates distal hand and covered shin
distance from the tunic at stored keys. The minimum sampled hand and shin
gaps across the 60 loops were 10.7 mm and 15.4 mm. It cannot rule out every possible
triangle contact, particularly during arbitrary crossfades. For topology,
UV splits are welded only where position and skin agree. A garment edge
must have exactly two incident triangles.

### Other people

* The separate crowd man repeated the unmotivated idle bow at 26.6°.
  Its near replacement measures 1.1°. Both VATs and the billboard derived
  from them now use the corrected source. The old crowd JPEG showed this
  pose and the damaged shoulders. A JPEG has no measurable joint tracks.
* The three distributed meshopt walkers measure 0.2° head, 0.8° neck and
  1.3° chest in idle, 0° for all three on walk, 2.0° head on look and
  0.9° on speak. The five walks, rig-crowd snapshots and talking actors
  reuse these. Player tracking adds yaw. Their own walk sole patches go
  39–65 mm below bind in the offline scan. Their skinning was left alone.
* Stop people use the static man, woman and priest with yaw. The static
  and lite meshes have no animated tilt to measure. Their reference cards
  read upright. Game `personBoxes` uses axis-aligned boxes with translation
  and quarter turns, giving 0° pitch. The procedural robed fallback
  starts at 2–6° with ±0.86° breathing. Hammering, setting stone, levering
  and sawing add task-driven bends. Hauling leans back under load.
* The route shepherd and traveller did **not** hang their heads. Their
  heads measured 5.5° and 5.6°, but neck extension was 15.3° and 15.0°
  and chest tilt 9.6° and 9.8°. They now measure 4.9° and 4.7° at the
  neck and 6.0° and 6.2° at the chest with the same head direction.
  Grounding took lower-sole lift from 78/96 mm to 2.9/2.4 mm. They retain
  about 75/81 mm of walk contact drift. These are local rig measurements,
  before the globe tilts the whole stage towards the camera.

### Art review

The first pass exposed cut shoulder skin at the collar, left the crown bare
and spread the fingers. The next passes rolled the skin cut below the collar,
fitted a crown and shoulder panel, curled and spaced the hands, shortened
stray hair cards, offset the two foot phases and covered a pale sleeve patch
under Elijah's mantle. The offline side-by-side uses the repository's own
man, woman and priest as the available photographic references.

Five differences remain against a close console portrait. The eyes have a
fixed painted catchlight and no blink. Hair still has a dense underlying
cap. The speaking gesture has no lip or cheek performance. The fingers
move primarily with the wrist. The cloth has baked folds and a repeated
stride rather than a dynamic collision solve. These are production gaps.
The device alone does not explain them.

### Identical scan, near models

Every pair reads **before → after**. The first two columns of numbers are
mean head/neck/chest/pelvis tilt in degrees. The last two are slide/sink/lift
in millimetres. Garment topology is constant through each clip. Boundary
edges fell from 557, 307, 330, 1,196 and 290 respectively to zero, with
zero non-manifold garment edges on both gallery resolutions.

| Figure / clip | Tilt before | Tilt after | Feet before | Feet after |
|---|---|---|---|---|
| elijah / pray | 14.2/5.3/0.0/0.0 | 19.1/8.9/1.2/1.5 | 0.0/0.0/0.0 | 0.0/0.0/0.0 |
| elijah / idle | 26.7/18.7/5.1/4.5 | 1.2/0.6/1.2/1.5 | 118.2/3.8/21.6 | 0.0/0.0/0.0 |
| elijah / walk | 7.7/9.5/2.4/2.8 | 1.1/0.5/1.2/1.1 | –/0.0/44.1 | 4.0/0.0/0.0 |
| elijah / look | 6.7/10.1/9.8/5.8 | 1.1/0.6/1.2/1.5 | 109.3/23.5/0.0 | 0.0/0.0/0.0 |
| elijah / speak | 15.6/18.0/6.6/2.9 | 2.2/1.0/1.2/1.5 | 149.0/19.0/6.1 | 0.0/0.0/0.0 |
| elijah / carry | 9.9/6.7/2.7/4.0 | 1.2/0.6/1.2/1.5 | 127.4/4.9/5.8 | 0.0/0.0/0.0 |
| man / pray | 14.2/5.3/0.0/0.0 | 19.1/8.9/1.2/1.5 | 0.0/0.0/0.0 | 0.0/0.0/0.0 |
| man / idle | 26.6/20.3/4.9/4.5 | 1.1/0.6/1.2/1.5 | 121.4/4.2/22.2 | 0.0/0.0/0.0 |
| man / walk | 7.5/11.1/2.5/2.8 | 1.1/0.6/1.2/1.1 | 0.0/0.0/45.8 | 2.8/0.0/0.0 |
| man / look | 6.7/11.5/9.7/5.8 | 1.1/0.6/1.2/1.5 | 110.7/25.7/0.0 | 0.0/0.0/0.0 |
| man / speak | 15.5/19.4/6.6/2.9 | 2.2/1.0/1.2/1.5 | 150.8/20.1/4.3 | 0.0/0.0/0.0 |
| man / carry | 9.8/8.3/2.7/4.0 | 1.1/0.6/1.2/1.5 | 128.1/5.0/5.7 | 0.0/0.0/0.0 |
| old-man / pray | 14.2/5.3/0.0/0.0 | 19.1/8.9/1.2/1.5 | –/0.0/12.5 | 0.0/0.0/0.0 |
| old-man / idle | 26.9/17.9/4.7/4.5 | 1.1/0.6/1.2/1.5 | 7.9/0.0/32.9 | 0.0/0.0/0.0 |
| old-man / walk | 7.8/8.7/2.7/2.8 | 1.2/0.6/1.2/1.1 | –/0.0/53.2 | 3.2/0.0/0.0 |
| old-man / look | 6.9/9.4/9.4/5.8 | 1.1/0.6/1.2/1.5 | 102.0/6.3/4.6 | 0.0/0.0/0.0 |
| old-man / speak | 15.8/17.3/6.5/2.9 | 2.2/1.0/1.2/1.5 | 50.9/3.1/20.0 | 0.0/0.0/0.0 |
| old-man / carry | 10.1/6.0/2.8/4.0 | 1.1/0.6/1.2/1.5 | 21.2/0.0/19.5 | 0.0/0.0/0.0 |
| woman / pray | 14.2/5.3/0.0/0.0 | 19.1/8.9/1.2/1.5 | 0.0/0.0/9.8 | 0.0/0.0/0.0 |
| woman / idle | 29.4/6.6/4.3/4.5 | 1.2/0.6/1.2/1.5 | 123.1/3.2/15.5 | 0.0/0.0/0.0 |
| woman / walk | 10.3/4.7/3.2/2.8 | 1.2/0.6/1.2/1.1 | 65.3/0.0/38.8 | 5.3/0.0/0.0 |
| woman / look | 8.3/8.4/8.8/5.8 | 1.2/0.5/1.2/1.5 | 94.6/9.4/0.0 | 0.0/0.0/0.0 |
| woman / speak | 17.9/9.2/6.4/2.9 | 2.2/1.0/1.2/1.5 | 125.2/7.6/5.6 | 0.0/0.0/0.0 |
| woman / carry | 12.3/8.1/3.0/4.0 | 1.2/0.6/1.2/1.5 | 113.2/5.8/7.5 | 0.0/0.0/0.0 |
| young-man / pray | 14.2/5.3/0.0/0.0 | 19.1/8.9/1.2/1.5 | 0.0/0.0/0.0 | 0.0/0.0/0.0 |
| young-man / idle | 26.5/19.5/5.0/4.5 | 1.2/0.6/1.2/1.5 | 116.4/4.3/23.1 | 0.0/0.0/0.0 |
| young-man / walk | 7.6/10.4/2.4/2.8 | 1.2/0.5/1.2/1.1 | 3.5/0.0/47.6 | 3.1/0.0/0.0 |
| young-man / look | 6.6/10.8/9.7/5.8 | 1.2/0.6/1.2/1.5 | 112.0/25.4/0.0 | 0.0/0.0/0.0 |
| young-man / speak | 15.4/18.7/6.6/2.9 | 2.2/1.0/1.2/1.5 | 153.1/20.2/1.4 | 0.0/0.0/0.0 |
| young-man / carry | 9.8/7.5/2.7/4.0 | 1.2/0.6/1.2/1.5 | 127.3/6.4/6.1 | 0.0/0.0/0.0 |

## Motion, crowds and coats on top of the tailored cast, 2027-01-01

The walkers and the standing people of the five walks are the tailored cast (`src/walk/render/cast.ts`). The earlier drawn faces for `man`, `woman` and `priest.glb`
were tried beside them, were worse, and are gone. What was added, all of it in code:

- `src/walk/render/cast.ts` (`CLOTH`, `flowOn`): the skirt and the free ends of a veil come round after a turn, swing with the step and clear the calf; the eyes rest on a thing and go to
  the next. `flowOn` is called once a frame for each person near enough to be moved. The displacement is in the bind pose, so shadows (a few centimetres) do not follow it.
- `src/walk/figure-motion.ts`, crowds: a member of a crowd who walks takes steps (they were frozen in mid-stride and slid). He is posed from the idle clip and his legs, skirt and arms move in the
  shader; about 0.4 m a second, which is what the paths use. Heads are longer or broader, beards of several lengths, some hair brown, some men grey. All of it hangs
  on the dye, so nothing is stored per person and he stays himself at every distance. The numbers there are metres on a 1.72 m body: a new crowd model must keep that.
- `src/walk/ark-animals-coat.ts`: `EYES` gives an eye to 55 kinds the pack left blind; `recolour` gives wolf, goat, raccoon, cobra, gorilla, koala and bear their true coats, and
  `COAT` calms the other palettes; `refineCoats` splits the coarse kinds once on the larger tier only. The phone keeps every vertex and index (its distance levels depend
  on them). `tests/gallery/ark-coats.test.ts` holds eyes and shapes.
- `src/walk/ark-material.ts` holds the finish the ark's own jars and sacks share with the beasts, so that the first load does not carry the coats.
- `cast.ts` is loaded with the people's models, not with the page: import only its types from a file of the first view.
- Low pens in the ark stand in front of the stall's board. A pair that would reach through it lies along the nave (`house` in `ark-animals.ts`), and the stall behind holds stores. `tests/gallery/ark-animals.test.ts` checks every vertex.

### The same day, second round: feet, neighbours, coats

- A person turns by stepping round (`stepRound` in `src/walk/walker-state.ts`): the body turns only while the walk clip has weight. Standing people never swing on their feet.
- Crowds (`src/walk/rig-crowd.ts`, `src/walk/figure-motion.ts`): the foot on the ground stays where it was set down, because the step is as long as the ground that passes in it (`footOf`, the
  same sum in the shader). A walker goes out and back in a small bend. Shadows move with him: `crowdShadow` is the same movement for the depth picture, and `Cascades.follow` draws the shadow
  bands again where a crowd walks, less often on a phone. The dark spot under a foot follows it too (`contactStep`).
- Give a crowd `ground` (and `drawn`, where the drawn triangles are not quite the plan's height), or its people hang over a slope. A person whose `y` is the ground's is settled on it.
- `src/walk/neighbours.ts`: `unlike` gives each a cloth, a moment and a head that those beside him do not have; `outFromBehind` moves standing people aside until each can be seen from the
  tour's eye. Companies of more than 16 before an eye are left as they stand.
- The eight in the ark: `ARK_STANDING` and `PATROLS.ark` in `walkers-data.ts`. `tests/gallery/ark-eight.test.ts` counts them from the stop on two phones and a desktop.
- Solomon's court had no people for a while: the ten metres kept clear of each of the tour's eyes, those high in the air too, covered all of it. A test counts them now.
- Coats: `faceted` in `ark-animals-coat.ts` names the kinds built of flat planes. Their planes and paints run together on both tiers; only the larger tier gets more triangles.
- `ark-lean.ts`: on a phone, away from the ramps, the stores and beasts of the deck above are not drawn. Raising the eye over the eight had brought them in unseen.

### The same day, third round

- People on Nehemiah's wall stand on the wall as it is drawn (`drawnWallTop` in `nehemiah.ts`, straight from row to row), not on the plan's curve. On a cross slope a walker takes the height of
  the side of the way he is on (`wayOf`). The congregation's rows nearest to the visitor are placed so that none stands behind another (`rows` in `nehemiah-works.ts`).
- The faceted beasts are rounded on the phone too (`roundFaceted`), and drawn there from lists of 900 and 400 triangles that `scripts/figure-lods.mjs` makes of that very coat: change either and
  run the script again, or they are drawn whole at up to 10,016 triangles each. `tests/gallery/walk-phone-lod.test.ts` fails until then.
