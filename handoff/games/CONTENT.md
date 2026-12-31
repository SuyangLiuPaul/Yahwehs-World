# Games content: the final quest tables (Ark, Tabernacle, Temple)

Written 2026-11-25 by a Claude content worker, under the church rules (`church-teaching-brief.md`). It implements `games-design-SPEC.md` §2 and §6 as amended by `games-design-CRITIQUE.md` and `games-design-RULINGS.md`. Where those documents conflict, the critique wins.

**Edition text** comes from `/Volumes/androidbuild/cl-world-rc/public/data/reader/text/<edition>/<book>.json`. Each file is an array of chapters, and each chapter an array of verse strings. Books are numbered 1 = Genesis, 2 = Exodus, 11 = 1 Kings, 14 = 2 Chronicles. A script opened each verse in each of the four editions (`bsb-yhwh`, `cuvs-yhwh`, `cuvs-yhwh-tr`, `rst-yhwh`), found every take as an exact substring, and wrote it into this page from the file. Nothing here was typed from memory. Each take is unique in its verse unless an occurrence number is given.

## How to read the tables

- **Quest ids are renumbered** to follow the new stages. The small `spec:` line under each id gives the spec §6 quest or quests it replaces, so cuts and merges can be traced.
- **Action** is one of: Take, measure, place, count, order, gather, orient, choose, watch. Under M1, *every* action starts with a take from the card except `watch`. "Take" as the action means the take *is* the whole quest (who / what).
- **Refs** are given in plain form and as `refs:[{b,c,v,role}]` (M5.6). `b` is the reader's book number. The roles are:
  - `card`: the quest opens on it;
  - `next`: a second card in the same quest, opened after the first card's takes;
  - `chip`: shown on an info chip; a chip has no takes, and parts named only on chips are placed automatically.
- **Takes** list four lines, one per edition: `bsb-yhwh` (en), `cuvs-yhwh` (zh-Hans), `cuvs-yhwh-tr` (zh-Hant) and `rst-yhwh` (ru). Each line gives the exact tap text and its character range `[start,end)` in that verse string.
  - Ranges are UTF-16 code units, the same as JS string indices; every character here is in the BMP. They count the raw string, including any `<note:…>` markup; no take falls inside a note.
  - The build resolves ranges again from `text` (M5.7). The ranges here are for review.
  - The zh-Hant take is copied from `cuvs-yhwh-tr` at the same range as the zh-Hans take. Every verse used is the same length in both editions.
- **Slots.** Each take fills one build slot. The spec names six: `length`, `width`, `height`, `count`, `material`, `who`. I **added four**, because place, orient and some gather takes fill none of those six: `zone` (where), `kind` (which thing), `facing` (orient) and `girth` (a measure around: pillars, the Sea). P1 should add them to the `takes` type.
- **Numbers checked** give each number, the verse it comes from, and whether a part is placed automatically. Equality with `specs.ts` and the walks is asserted by `measures.test.ts` (M6). The numbers here match spec §6, which was checked against the walks.
- **interp.** `interp: true` marks a quest where the text is silent. It comes with a one-line note in en / zh / ru, shown on the part's chip under the shared label *Your choice — the text does not say*.
  - Where the player chooses, the note starts with "Your choice —".
  - Where the game fixes a form the text does not give, the note says so and names the source (the walk, or "ours").
- **Named moment (M2).** Each stage ends on one. Every moment uses palette colours and voxels only, with no glow. Sounds come only from the M3 set of 13 one-shots, plus the existing loops (`rain`, `wind`) and silence:
  - `knock`, `saw`, `cloth`, `stone`, `water`, `page`, `take`;
  - the chime pair, `chime-lo` and `chime-hi`;
  - four animals: `ox`, `sheep`, `dove`, `donkey`.

  "Reduced motion" gives the still that replaces each moment.

## Size and time

| Game | Stages | Quests | Estimate |
|---|---|---|---|
| Noah's Ark | 6 | 17 | 14–20 min |
| The Tabernacle | 5 | 17 | 15–21 min |
| Solomon's Temple | 6 | 18 | 15–22 min |

The estimate allows about 40–60 s per quest, 15–25 s per named moment, and the 20 s time-lapse. Every game is within S1 (15–18 quests) and the DoD's 12–25 minutes.

## Decisions I took (beyond the critique's own list)

The critique's S1 cuts alone leave the ark at 20 quests, the tabernacle at 28 and the temple at 26. To reach 15–18 I made these further cuts and merges. Each is also noted in the quest's `spec:` line.

- **Ark.**
  - a4.2 and a4.3 merged: both are Gen 6:16.
  - a7.1 and a7.2 merged into one watch with two cards.
  - a7.4 and a7.5 merged into one place quest with two cards.
  - A2, A3 and A5 of the spec combined into one stage, "Decks, rooms and pitch".
  - The door (7:16) given its own short stage, so that *Hush* is a stage's moment.
- **Tabernacle.**
  - The bars (t2.5) fill automatically with the sockets.
  - t2.2 and t2.3 merged into one count over four cards.
  - t1.1 and t1.3 merged: the overflow is the end of the gathering.
  - t4.1 and t4.2 merged: the mercy seat is placed automatically.
  - Table measure (t4.4) folded in.
  - The oil and lamps (t6.3) folded into the lampstand quest, which is what the *Seven lamps* moment needs.
  - t4.6 and t4.7 merged: the incense altar's size is a chip.
  - t5.1 and t5.2 merged; t5.5 and t5.6 merged.
  - t5.7 folded into the finish.
  - **T6 (garments) cut entirely,** including the HOLY TO YAHWEH take (t6.2). It falls outside the Exod 40:17–33 order (Q4), and the budget could not hold it. It is the first thing to restore if a game may run to 19.
- **Temple.**
  - s3.4 and s3.5 merged (measure, then turn the cherubim).
  - The Sea's placement (s4.8), the stands (s4.9–s4.10) and the bronze altar (s4.11) placed automatically with chips.
  - The golden altar and table (s5.1) placed automatically; s5.3 (7:51) cut.
  - s6.1 and s6.2 merged.
  - s7.1 (8:27) and the 8:66 finish cut, because S4 ends the game on 1 Kgs 8:10–11.
- **Temple order.** The cherubim (6:23–27) are built before the gold quest (6:22), so that the gold covers the cherubim (6:28) in the same quest and the stage ends on *Gold sweep*. This is the one place where the build departs from verse order (D6). 6:22's "until everything was completely finished" covers the whole interior.
- **The tabernacle's first quest** uses Exod 36:2 ("Moses summoned Bezalel, Oholiab…") rather than the spec's 36:1. 36:2 is the narrative of the calling and keeps the stage in text order: 36:2, then 36:3–7.
- **Gen 7:2 in Russian.** «по семи» does not say "pairs". The game shows seven pairs, as the BSB and 和合本 word it. The quest's interp note says so in each language of its own card (B4R3: the English note no longer speaks of the Russian card).
- **The Sea's card is 2 Chr 4:2 in all four editions,** not 1 Kgs 7:23. This keeps the four languages on one ref and avoids the rst-yhwh 1 Kgs 7:23 defect (Q3). 1 Kgs 7:23 is a chip.
- **The walk** is called *the walk* in en, *3D 场景* in zh and *3D-сцена* in ru. The app has no zh/ru name for "the walk" except the shelf and link labels (走进方舟 / Войти внутрь).
- **Ark — the bow.** No cloud is drawn for Gen 9:13. The seven bands sit in a plain sky. Rain in a6.1 is the existing rain loop and water only.

---

## Noah's Ark · 挪亚方舟 · Ноев ковчег

17 quests in 6 stages.

### A1 — The command · 吩咐 · Повеление

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| a1.1<br><sub>spec: a1.1</sub> | gather | **Bring gopher wood** / **运来歌斐木** / **Привезите дерево гофер**<br>**en** Tap the wood the verse names, then bring the loads to the yard.<br>**zh** 在经文中点出所用的木头，再把木料运到工地。<br>**ru** Коснитесь в стихе названия дерева и свезите брёвна на место стройки. | Gen 6:14 card<br>`refs:[{b:1,c:6,v:[14,14],role:'card'}]` | **material** · Gen 6:14:<br>bsb `gopher wood` [28,39)<br>cuvs `歌斐木` [3,6)<br>tr `歌斐木` [3,6)<br>rst `дерева гофер` [22,34) | No number in the text. 12 loads is the game's own count, not checked against anything. | `interp: true`<br>**en** Your choice — the text does not say what tree gopher wood is; the timber colour is ours.<br>**zh** 你的选择：经文没有说歌斐木是什么树；木料的颜色是我们定的。<br>**ru** Ваш выбор — в тексте не сказано, что за дерево гофер; цвет брёвен выбран нами. |
| a1.2<br><sub>spec: a1.2</sub> | measure | **Mark out the length and breadth** / **量出长与宽** / **Отмерьте длину и ширину**<br>**en** Tap the length and the breadth in the verse and watch the floor grow.<br>**zh** 在经文中点出长和宽，看船底一肘一肘地铺开。<br>**ru** Коснитесь в стихе длины и ширины — и днище вырастет локоть за локтем. | Gen 6:15 card<br>`refs:[{b:1,c:6,v:[15,15],role:'card'}]` | **length** · Gen 6:15:<br>bsb `300 cubits long` [54,69)<br>cuvs `长三百肘` [11,15)<br>tr `長三百肘` [11,15)<br>rst `триста локтей` [32,45)<br><br>**width** · Gen 6:15:<br>bsb `50 cubits wide` [71,85)<br>cuvs `宽五十肘` [16,20)<br>tr `寬五十肘` [16,20)<br>rst `пятьдесят локтей` [58,74) | 300 × 50 (Gen 6:15; = spec §6.1 a1.2, the ark walk). | `interp: false` |
| a1.3<br><sub>spec: a1.3</sub> | measure | **Raise the sides to their height** / **把四边立到所定的高** / **Поднимите борта на нужную высоту**<br>**en** Tap the height. Then watch Noah and his family walk to the foot of the hull.<br>**zh** 点出高度，再看挪亚一家走到船身脚下。<br>**ru** Коснитесь высоты. Потом семья Ноя подойдёт к подножию борта. | Gen 6:15 card<br>`refs:[{b:1,c:6,v:[15,15],role:'card'}]` | **height** · Gen 6:15:<br>bsb `30 cubits high` [91,105)<br>cuvs `高三十肘` [21,25)<br>tr `高三十肘` [21,25)<br>rst `тридцать локтей` [89,104) | 30 (Gen 6:15). Hull 300 × 50 × 30 = the ark walk. | `interp: true`<br>**en** The text gives three measures and no shape; the game builds a plain box with no bow or keel.<br>**zh** 经文只给三个尺寸，没有说形状；游戏造的是没有船头、龙骨的方形。<br>**ru** Текст даёт три меры и не описывает форму; игра строит простой короб без носа и киля. |

**Named moment — Scale reveal · 原来这么大 · Вот какой он.** As the last cubit of height lands, the eight people walk from the yard to the foot of the hull and stop. The camera pulls back one zoom level per beat, from 4 to 1 texels per cubit, until the whole box and the tiny family are in frame.

- **Sound:** `knock` on each zoom step at falling `playbackRate` (1.0 → 0.7), then `chime-lo` once.
- **Reduced motion:** Zoom 1: the full hull, the eight figures at its foot (4 texels tall), caption-free.

**Learn — A1**

- **en** Genesis 6:14–15 gives the ark's material and its three measures: gopher wood, 300 cubits long, 50 wide and 30 high. A cubit is about the length of a forearm; the app counts it as 0.445 m, so the ark is about 134 m long. The text gives no drawing, and no shape beyond these numbers.
- **zh** 创世记6:14–15记下方舟的材料和三个尺寸：歌斐木，长三百肘，宽五十肘，高三十肘。一肘约是前臂的长度，本应用按0.445米计算，方舟约长134米。经文没有图样，除了这些数字，也没有说明形状。
- **ru** Бытие 6:14–15 называет материал ковчега и три его меры: дерево гофер, длина триста локтей, ширина пятьдесят, высота тридцать. Локоть — примерно длина предплечья; в приложении он равен 0,445 м, так что длина ковчега около 134 м. Чертежа в тексте нет, и форму, кроме этих чисел, он не описывает.

### A2 — Decks, rooms and pitch · 三层、隔间与松香 · Ярусы, отделения и смола

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| a2.1<br><sub>spec: a2.2 + a2.3 (a2.1 cut)</sub> | count | **Lay the three decks** / **铺上三层** / **Настелите три яруса**<br>**en** Tap the decks the verse names; they are laid one above another.<br>**zh** 点出经文所说的几层，一层一层铺上去。<br>**ru** Коснитесь в стихе ярусов — они лягут один над другим. | Gen 6:16 card<br>`refs:[{b:1,c:6,v:[16,16],role:'card'}]` | **count** · Gen 6:16:<br>bsb `lower, middle, and upper decks` [122,152)<br>cuvs `上、中、下三层` [28,35)<br>tr `上、中、下三層` [28,35)<br>rst `нижнее, второе и третье жилье` [108,137) | 3 decks (Gen 6:16). | `interp: true`<br>**en** Your choice — the text does not give the height of each deck; the game starts at 10, 10 and 10.<br>**zh** 你的选择：经文没有说每层多高；游戏先定为各十肘。<br>**ru** Ваш выбор — высота ярусов в тексте не указана; игра начинает с 10, 10 и 10 локтей. |
| a2.2<br><sub>spec: a3.1 + a3.2 + a3.3</sub> | place | **Divide it into rooms** / **分一间一间** / **Сделайте отделения**<br>**en** Tap the rooms in the verse, then draw one wall line; it repeats along every deck.<br>**zh** 点出经文中的隔间，再画一道隔墙，它会在每一层重复。<br>**ru** Коснитесь отделений в стихе и проведите одну стену — она повторится на каждом ярусе. | Gen 6:14 card<br>Gen 6:21 chip<br>`refs:[{b:1,c:6,v:[14,14],role:'card'},{b:1,c:6,v:[21,21],role:'chip'}]` | **kind** · Gen 6:14:<br>bsb `rooms` [46,51)<br>cuvs `一间一间` [13,17)<br>tr `一間一間` [13,17)<br>rst `отделения` [36,45) | None stated. Any layout with at least one wall line on each deck passes. | `interp: true`<br>**en** Your choice — the text does not say how many rooms there were, how large, or which held the stores.<br>**zh** 你的选择：经文没有说有多少间、多大、哪几间存粮。<br>**ru** Ваш выбор — в тексте не сказано, сколько было отделений, какого размера и где хранились припасы. |
| a2.3<br><sub>spec: a5.2 + a5.3 (a5.1 cut)</sub> | gather | **Pitch it inside and out** / **里外抹上松香** / **Осмолите внутри и снаружи**<br>**en** Tap what goes on the wood and where it goes, then brush every face.<br>**zh** 点出木头上要抹什么、抹在哪里，再把每一面都抹上。<br>**ru** Коснитесь того, чем покрыть дерево и где, и промажьте каждую сторону. | Gen 6:14 card<br>`refs:[{b:1,c:6,v:[14,14],role:'card'}]` | **material** · Gen 6:14:<br>bsb `pitch` [80,85)<br>cuvs `松香` [24,26)<br>tr `松香` [24,26)<br>rst `смолою` [76,82)<br><br>**zone** · Gen 6:14:<br>bsb `inside and out` [86,100)<br>cuvs `里外` [20,22)<br>tr `裏外` [20,22)<br>rst `внутри и снаружи` [83,99) | Coverage 100 % of outer faces and of all three decks (cutaway), counted per 1-cubit face cell. | `interp: false` |

**Named moment — Pitch sweep · 抹上松香 · Смола.** The last brush stroke sets off a dithered dark wave that runs round the hull from bow to stern in whole-texel steps; then the near wall lifts away (cutaway) and the same wave runs along the three decks inside.

- **Sound:** `cloth` for the sweep (one shot, low `playbackRate` 0.8), `knock` when the wall lifts, `chime-lo` at the end.
- **Reduced motion:** The hull dark with pitch, near wall cut away, three decks with their room lines visible.

**Learn — A2**

- **en** The ark is to have rooms, three decks, and pitch inside and out (Genesis 6:14, 16). The text does not say how many rooms there were, how high each deck was, or how the space was divided; the game leaves those to you and marks them.
- **zh** 方舟要分一间一间，分上、中、下三层，里外抹上松香（创6:14、16）。经文没有说有多少间、每层多高、怎样分隔；这些由你决定，游戏都会标明。
- **ru** В ковчеге должны быть отделения, три яруса и смола внутри и снаружи (Быт 6:14, 16). Сколько было отделений, какой высоты каждый ярус и как разделялось место, текст не говорит; это решаете вы, и игра это отмечает.

### A3 — Door, roof and the cubit · 门、顶与一肘 · Дверь, кровля и локоть

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| a3.1<br><sub>spec: a4.1</sub> | place | **Set the door in the side** / **把门开在旁边** / **Сделайте дверь сбоку**<br>**en** Tap where the door goes, then slide it along a long side to the place you choose.<br>**zh** 点出门开在哪里，再把它沿长边推到你选的位置。<br>**ru** Коснитесь в стихе, где должна быть дверь, и передвиньте её вдоль длинного борта, куда хотите. | Gen 6:16 card<br>`refs:[{b:1,c:6,v:[16,16],role:'card'}]` | **zone** · Gen 6:16:<br>bsb `a door in the side` [81,99)<br>cuvs `旁边` [21,23)<br>tr `旁邊` [21,23)<br>rst `с боку его` [83,93) | Zone: either long side. No number. | `interp: true`<br>**en** Your choice — the text does not say where along the side the door was, on which deck, or how big.<br>**zh** 你的选择：经文没有说门在旁边的哪个位置、在哪一层、有多大。<br>**ru** Ваш выбор — в тексте не сказано, где на боку была дверь, на каком ярусе и какого размера. |
| a3.2<br><sub>spec: a4.2 + a4.3</sub> | measure | **Roof it, and the cubit at the top** / **盖顶，留出一肘** / **Кровля и локоть наверху**<br>**en** Tap the cubit in the verse; the roof goes on and the top is finished to it.<br>**zh** 点出经文中的一肘，盖上顶，上边照这一肘完成。<br>**ru** Коснитесь в стихе локтя — кровля ляжет, и верх будет сделан по этой мере. | Gen 6:16 card<br>`refs:[{b:1,c:6,v:[16,16],role:'card'}]` | **kind** · Gen 6:16:<br>bsb `a roof` [16,22)<br>cuvs `透光处` [6,9)<br>tr `透光處` [6,9)<br>rst `отверстие` [9,18)<br><br>**height** · Gen 6:16:<br>bsb `a cubit` [53,60)<br>cuvs `一肘` [11,13)<br>tr `一肘` [11,13)<br>rst `в локоть` [32,40) | 1 cubit (Gen 6:16). The editions word this verse differently; each card shows its own. | `interp: true`<br>**en** The text does not describe the roof's form or the opening's shape; the game shows a flat roof with a one-cubit band under it, as the walk does.<br>**zh** 经文没有描述顶的样式和透光处的形状；游戏照 3D 场景，造平顶，顶下留一肘高的一圈。<br>**ru** Текст не описывает ни формы кровли, ни вида отверстия; игра, как и 3D-сцена, показывает плоскую кровлю и полосу в локоть под ней. |

**Named moment — Daylight band · 一肘的天光 · Полоса света.** When the roof lands, every deck inside drops one ramp step darker. Then the one-cubit band is cut, texel row by texel row, and ordinary daylight returns along each deck as a one-cubit stripe on the floor.

- **Sound:** `saw` while the band is cut (three shots), then `chime-hi`.
- **Reduced motion:** Cutaway: three decks, a pale one-cubit stripe of daylight along each floor, the door in the side.

**Learn — A3**

- **en** Genesis 6:16 names a door in the side and a measure of one cubit at the top. This card speaks of a roof, with the walls finished a cubit from the top; the verse can also be read as an opening for light, a cubit high. Where the door stood along the side is not recorded.
- **zh** 创世记6:16提到开在旁边的门，以及上边一肘的尺寸。本卡的经文说留透光处，高一肘；这一句也可理解为造顶，墙在离顶一肘处完成。门开在旁边的哪个位置，经文没有记载。
- **ru** Бытие 6:16 говорит о двери сбоку и о мере в один локоть наверху. В карточке — отверстие, сведённое в локоть вверху; это место можно понять и как кровлю со стенами, доведёнными до локтя от верха. Где именно на боку была дверь, не записано.

### A4 — Food and every living thing · 食物与活物 · Пища и всё живое

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| a4.1<br><sub>spec: a6.1</sub> | gather | **Store every kind of food** / **积蓄各样食物** / **Соберите всякую пищу**<br>**en** Tap what Noah is to store, then carry the loads into the rooms you chose.<br>**zh** 点出挪亚要积蓄的东西，再把它们搬进你选的隔间。<br>**ru** Коснитесь того, что Ной должен собрать, и отнесите это в выбранные отделения. | Gen 6:21 card<br>`refs:[{b:1,c:6,v:[21,21],role:'card'}]` | **kind** · Gen 6:21:<br>bsb `every kind of food` [34,52)<br>cuvs `各样食物` [3,7)<br>tr `各樣食物` [3,7)<br>rst `всякой пищи` [18,29) | None stated. Completes when the rooms tagged "store" are filled. | `interp: true`<br>**en** Your choice — the text does not say which foods, how much, or where they were kept.<br>**zh** 你的选择：经文没有说是哪些食物、有多少、放在哪里。<br>**ru** Ваш выбор — в тексте не сказано, какая пища, сколько её и где она лежала. |
| a4.2<br><sub>spec: a6.2 + a6.4</sub> | gather | **Two of every kind, male and female** / **每样两个，一公一母** / **По паре, мужеского пола и женского**<br>**en** Tap how many of each kind come, then match each pair and lead it up the ramp.<br>**zh** 点出每样带几个，再把一对一对配好，领上斜板。<br>**ru** Коснитесь, по сколько от каждого рода, составьте пары и проведите их по сходням. | Gen 6:19 card<br>Gen 7:3 chip<br>`refs:[{b:1,c:6,v:[19,19],role:'card'},{b:1,c:7,v:[3,3],role:'chip'}]` | **count** · Gen 6:19:<br>bsb `two of every living creature` [21,49)<br>cuvs `每样两个` [8,12)<br>tr `每樣兩個` [8,12)<br>rst `по паре` [94,101)<br><br>**kind** · Gen 6:19:<br>bsb `male and female` [63,78)<br>cuvs `一公一母` [13,17)<br>tr `一公一母` [13,17)<br>rst `мужеского пола и женского` [138,163) | 2 per kind (Gen 6:19). Seven pairs shown: ass, camel, horse, swine, wolf, elephant, giraffe; birds (7:3 chip): doves, a raven, eagles. | `interp: true`<br>**en** Example — the text names no kinds. The animals shown are ours; only the raven and the dove are named, later (8:7–8).<br>**zh** 示例：经文没有说出种类。你看到的动物是我们选的；只有乌鸦和鸽子在后面提到（8:7–8）。<br>**ru** Пример — виды в тексте не названы. Животные выбраны нами; позже названы только ворон и голубь (8:7–8). |
| a4.3<br><sub>spec: a6.3</sub> | count | **The clean animals, by sevens** / **洁净的畜类，七公七母** / **Чистый скот — по семи**<br>**en** Tap how many of the clean animals come; the pairs fill in one by one.<br>**zh** 点出洁净的畜类要带多少，一对一对地进来。<br>**ru** Коснитесь, сколько чистого скота нужно взять; пары войдут одна за другой. | Gen 7:2 card<br>`refs:[{b:1,c:7,v:[2,2],role:'card'}]` | **count** · Gen 7:2:<br>bsb `seven pairs` [25,36)<br>cuvs `七公七母` [10,14)<br>tr `七公七母` [10,14)<br>rst `по семи` [31,38) | 7 pairs each of sheep, ox, goat (Gen 7:2; as the walk's `ABOARD`). | `interp: true`<br>**en** The text can be read as seven or as seven pairs; the game shows seven pairs. Kinds are examples.<br>**zh** 原文可理解为七只或七对；本卡写七公七母，游戏也显示七对。种类是示例。<br>**ru** В карточке «по семи» — можно понять как семь или семь пар; игра показывает семь пар. Виды — примеры. |

**Named moment — Parade · 一对一对 · Пара за парой.** The pairs walk up the ramp in a line, each kind with its own footstep rhythm (ox slow, sheep quick, birds hop). The last clean pair steps in and the ramp is empty.

- **Sound:** Animal one-shots `ox`, `sheep`, `dove`, `donkey` once per kind; footsteps are `knock` at per-kind `playbackRate`; `chime-hi` on the last pair.
- **Reduced motion:** The ramp with the last pair at the top, the line of pairs inside the cutaway decks.

**Learn — A4**

- **en** Noah is to store every kind of food and bring in two of every kind, male and female (Genesis 6:19, 21). In Genesis 7:2–3 Yahweh adds the clean animals and the birds by sevens. The text names no kinds except, later, the raven and the dove; the animals you see are examples.
- **zh** 挪亚要积蓄各样食物，把各样活物每样两个、一公一母带进方舟（创6:19、21）。在创世记7:2–3，雅伟又吩咐，洁净的畜类和空中的飞鸟要带七公七母。除了后来提到的乌鸦和鸽子，经文没有说出任何种类；你看到的动物都是示例。
- **ru** Ной должен собрать всякую пищу и ввести в ковчег по паре от всякой плоти, мужеского пола и женского (Быт 6:19, 21). В Бытии 7:2–3 Яхве добавляет: чистых животных и птиц — по семи. Кроме ворона и голубя, о которых сказано позже, текст не называет видов; животные в игре — примеры.

### A5 — Into the ark · 进入方舟 · Вход в ковчег

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| a5.1<br><sub>spec: a6.5</sub> | gather | **Noah's household goes in** / **挪亚全家进入方舟** / **Ной и его дом входят**<br>**en** Tap each person the verse names; each one walks up and goes in.<br>**zh** 点出经文所提的每一个人，他们一个一个走进去。<br>**ru** Коснитесь каждого, кого называет стих; все войдут один за другим. | Gen 7:13 card<br>`refs:[{b:1,c:7,v:[13,13],role:'card'}]` | **who** · Gen 7:13:<br>bsb `Noah` [17,21)<br>cuvs `挪亚` [5,7) (occurrence 1 of 2)<br>tr `挪亞` [5,7) (occurrence 1 of 2)<br>rst `Ной` [32,35)<br><br>**who** · Gen 7:13:<br>bsb `Shem, Ham, and Japheth` [59,81)<br>cuvs `闪、含、雅弗` [13,19)<br>tr `閃、含、雅弗` [13,19)<br>rst `Сим, Хам и Иафет` [39,55)<br><br>**who** · Gen 7:13:<br>bsb `his wife` [87,95)<br>cuvs `挪亚的妻子` [21,26)<br>tr `挪亞的妻子` [21,26)<br>rst `жена Ноева` [74,84)<br><br>**who** · Gen 7:13:<br>bsb `the three wives of his sons` [101,128)<br>cuvs `三个儿妇` [27,31)<br>tr `三個兒婦` [27,31)<br>rst `три жены сынов его` [88,106) | 8 people: 1 + 3 + 1 + 3 (Gen 7:13). | `interp: false` |
| a5.2<br><sub>spec: a6.6</sub> | watch | **The door is shut** / **门关上了** / **Дверь затворена**<br>**en** Read the verse.<br>**zh** 读这节经文。<br>**ru** Прочтите стих. | Gen 7:16 card<br>`refs:[{b:1,c:7,v:[16,16],role:'card'}]` | — (no take) | —. No player action. rst-yhwh card is the Q1 allow-list exception (see the end of this file). | `interp: false` |

**Named moment — Hush · 静默 · Тишина.** When the card for Gen 7:16 opens, every sound stops, loops included. The view cuts (no motion) to the door, already shut, from outside. No hand, no figure, no effect. Held 3 s, then Continue appears.

- **Sound:** Silence: all loops and one-shots stop on the cut. Nothing plays until the player presses Continue.
- **Reduced motion:** The same: the shut door in the side, from outside, the ramp empty.

**Learn — A5**

- **en** On that very day Noah, his wife, his three sons Shem, Ham and Japheth, and their three wives went into the ark: eight people (Genesis 7:13). Then, the text says, Yahweh shut him in (7:16). The game shows no hand and makes no sound; it shows only the door, already shut.
- **zh** 正当那日，挪亚和妻子、三个儿子闪、含、雅弗，以及三个儿妇都进入方舟，共八个人（创7:13）。经文说，雅伟就把他关在方舟里头（7:16）。游戏不画手，也不发声，只显示已经关上的门。
- **ru** В тот самый день Ной, его жена, три сына — Сим, Хам и Иафет — и три жены его сыновей вошли в ковчег: восемь человек (Быт 7:13). Затем, говорит текст, Яхве затворил за ним ковчег (7:16). Игра не показывает руки и не издаёт звука — только уже закрытую дверь.

### A6 — The waters and the bow · 洪水与虹 · Воды и радуга

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| a6.1<br><sub>spec: a7.1 + a7.2</sub> | watch | **The waters lift the ark; it comes to rest** / **水把方舟漂起，方舟停住** / **Вода поднимает ковчег; он останавливается**<br>**en** Watch. Skip if you like.<br>**zh** 观看。也可以跳过。<br>**ru** Смотрите. Можно пропустить. | Gen 7:17 card<br>Gen 8:4 next<br>`refs:[{b:1,c:7,v:[17,17],role:'card'},{b:1,c:8,v:[4,4],role:'next'}]` | — (no take) | — | `interp: true`<br>**en** The text names the mountains of Ararat and does not describe them; the peaks shown are ours.<br>**zh** 经文提到亚拉腊山，没有描述山的样子；画出的山是我们定的。<br>**ru** Текст называет горы Араратские, но не описывает их; вершины нарисованы нами. |
| a6.2<br><sub>spec: a7.3</sub> | Take | **Send out the dove** / **放出鸽子** / **Выпустите голубя**<br>**en** Tap what the dove brings back.<br>**zh** 点出鸽子叼回来的东西。<br>**ru** Коснитесь того, что принёс голубь. | Gen 8:11 card<br>Gen 8:7 chip<br>Gen 8:8 chip<br>`refs:[{b:1,c:8,v:[11,11],role:'card'},{b:1,c:8,v:[7,7],role:'chip'},{b:1,c:8,v:[8,8],role:'chip'}]` | **kind** · Gen 8:11:<br>bsb `olive leaf` [75,85)<br>cuvs `橄榄叶子` [24,28)<br>tr `橄欖葉子` [24,28)<br>rst `масличный лист` [58,72) | — | `interp: false` |
| a6.3<br><sub>spec: a7.4 + a7.5</sub> | place | **Come out; an altar to Yahweh** / **出方舟，为雅伟筑坛** / **Выход; жертвенник Яхве**<br>**en** Everyone comes out. Tap the altar in the verse and set it on the ground where you choose.<br>**zh** 众人都出来了。点出经文中的坛，把它安在你选的地方。<br>**ru** Все выходят. Коснитесь в стихе жертвенника и поставьте его, где хотите. | Gen 8:18 card<br>Gen 8:20 next<br>`refs:[{b:1,c:8,v:[18,18],role:'card'},{b:1,c:8,v:[20,20],role:'next'}]` | **kind** · Gen 8:20:<br>bsb `an altar` [16,24)<br>cuvs `一座坛` [7,10)<br>tr `一座壇` [7,10)<br>rst `жертвенник` [14,24) (occurrence 1 of 2) | — | `interp: true`<br>**en** Your choice — the text does not say where the altar stood or what it looked like.<br>**zh** 你的选择：经文没有说坛筑在哪里、是什么样子。<br>**ru** Ваш выбор — в тексте не сказано, где стоял жертвенник и каким он был. |
| a6.4<br><sub>spec: finish</sub> | watch | **The bow in the cloud** / **云彩中的虹** / **Радуга в облаке**<br>**en** Read the verse.<br>**zh** 读这节经文。<br>**ru** Прочтите стих. | Gen 9:13 card<br>Gen 8:22 next<br>`refs:[{b:1,c:9,v:[13,13],role:'card'},{b:1,c:8,v:[22,22],role:'next'}]` | — (no take) | — | `interp: false` |

**Named moment — Bow · 虹 · Радуга.** Over the resting ark, seven flat bands appear one per beat across the sky, each a palette colour, no glow, no shimmer. Then the time-lapse finish (see end of game).

- **Sound:** `chime-lo`/`chime-hi` alternating, one per band, rising `playbackRate`; the last band on both together.
- **Reduced motion:** All seven bands at once over the ark on the mountain, the eight people and the altar below.

**Learn — A6**

- **en** The waters lifted the ark, and in the seventh month it came to rest on the mountains of Ararat (Genesis 7:17; 8:4). Noah sent out a raven and then a dove; the dove came back with a fresh olive leaf (8:7–11). When they came out, Noah built an altar to Yahweh (8:20), and God set his bow in the clouds as the sign of his covenant with the earth (9:13).
- **zh** 水把方舟漂起，七月方舟停在亚拉腊山上（创7:17；8:4）。挪亚放出乌鸦，又放出鸽子；鸽子叼回一片新拧下来的橄榄叶子（8:7–11）。出了方舟，挪亚为雅伟筑了一座坛（8:20）。神把他的虹放在云彩中，作他与地立约的记号（9:13）。
- **ru** Вода подняла ковчег, и в седьмом месяце он остановился на горах Араратских (Быт 7:17; 8:4). Ной выпустил ворона, потом голубя; голубь вернулся со свежим масличным листом (8:7–11). Выйдя, Ной устроил жертвенник Яхве (8:20), и Бог положил Свою радугу в облаке как знамение завета с землёй (9:13).
### End of the game — Noah's Ark

1. **a6.4 Bow** (above), then Continue.
2. **Time-lapse finish (M2).** The save replays as a 20 s build from bare yard to the bow, ending on the line *Walk inside the one you built* (UI strings below) and a link to `/ark.html`. Sound: `knock` per replayed part, quiet. Reduced motion: four stills (hull, pitched and roofed, pairs aboard, the bow) as a cross-cut, then the line.

There is no text-only final card in this game; Gen 7:16 is shown in a5.2 as the shut-door card (below).

---

## The Tabernacle · 会幕 · Скиния

17 quests in 5 stages.

### T1 — A willing offering · 甘心乐意的礼物 · Добровольное приношение

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| t1.1<br><sub>spec: t1.2</sub> | Take | **Who will do the work?** / **谁来做工？** / **Кто будет делать работу?**<br>**en** Tap the names of the two craftsmen Moses calls.<br>**zh** 点出摩西召来的两位工匠的名字。<br>**ru** Коснитесь имён двух мастеров, которых призвал Моисей. | Exod 36:2 card<br>`refs:[{b:2,c:36,v:[2,2],role:'card'}]` | **who** · Exod 36:2:<br>bsb `Bezalel` [20,27)<br>cuvs `比撒列` [28,31)<br>tr `比撒列` [28,31)<br>rst `Веселеила` [17,26)<br><br>**who** · Exod 36:2:<br>bsb `Oholiab` [29,36)<br>cuvs `亚何利亚伯` [32,37)<br>tr `亞何利亞伯` [32,37)<br>rst `Аголиава` [29,37) | 2 named craftsmen (Exod 36:2). | `interp: false` |
| t1.2<br><sub>spec: t1.1 + t1.3</sub> | gather | **Receive what the people bring** / **收下百姓拿来的礼物** / **Примите приношения народа**<br>**en** Tap who may give, then receive the gifts until you are told to stop.<br>**zh** 点出谁可以献，再收下礼物，直到传命停止。<br>**ru** Коснитесь того, от кого принимать, и принимайте дары, пока не будет велено остановиться. | Exod 25:2 card<br>Exod 25:3 chip<br>Exod 36:5 next<br>Exod 36:6 next<br>`refs:[{b:2,c:25,v:[2,2],role:'card'},{b:2,c:25,v:[3,3],role:'chip'},{b:2,c:36,v:[5,5],role:'next'},{b:2,c:36,v:[6,6],role:'next'}]` | **who** · Exod 25:2:<br>bsb `whose heart compels him` [92,115)<br>cuvs `甘心乐意的` [17,22)<br>tr `甘心樂意的` [17,22)<br>rst `у которого будет усердие` [79,103) | No number. The meter is the game's; materials on chips from Exod 25:3. | `interp: true`<br>**en** The text does not say how much was given; the meter only shows that it was more than enough (36:7).<br>**zh** 经文没有说献了多少；量表只表示“富富有余”（36:7）。<br>**ru** Текст не говорит, сколько было принесено; шкала лишь показывает, что было достаточно и даже осталось (36:7). |

**Named moment — Overflow · 富富有余 · Более чем достаточно.** Gift piles keep growing past the top of the meter; givers keep coming. Then the 36:6 card opens and the line of givers stops, turns, and walks back to the tents. The piles stay.

- **Sound:** `take` per gift at rising `playbackRate` until the meter fills, then the same shot repeating faster; on 36:6, `page` once and the shots stop.
- **Reduced motion:** The meter overfull, piles spilling beside it, the givers walking away.

**Learn — T1**

- **en** Yahweh told Moses to receive an offering from everyone whose heart moved him (Exodus 25:2). Bezalel, Oholiab and every skilled person did the work (36:2). The people brought so much that Moses had it proclaimed in the camp that they should bring no more (36:5–7).
- **zh** 雅伟吩咐摩西，凡甘心乐意的，都可以收下他们的礼物（出25:2）。比撒列、亚何利亚伯和一切心里有智慧的人做工（36:2）。百姓拿来的富富有余，摩西就传命在全营中宣告，不必再拿来（36:5–7）。
- **ru** Яхве повелел Моисею принимать приношения от всякого, у кого будет усердие (Исх 25:2). Работу делали Веселеил, Аголиав и все мудрые сердцем (36:2). Народ приносил так много, что Моисей велел объявить в стане, чтобы больше не приносили (36:5–7).

### T2 — The frame · 竖板 · Брусья

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| t2.1<br><sub>spec: t2.1</sub> | measure | **Make one board** / **做一块板** / **Сделайте один брус**<br>**en** Tap the board's length and width in the verse.<br>**zh** 在经文中点出板的长和宽。<br>**ru** Коснитесь в стихе длины и ширины бруса. | Exod 26:16 card<br>`refs:[{b:2,c:26,v:[16,16],role:'card'}]` | **length** · Exod 26:16:<br>bsb `ten cubits long` [20,35)<br>cuvs `长十肘` [3,6)<br>tr `長十肘` [3,6)<br>rst `десять локтей` [9,22)<br><br>**width** · Exod 26:16:<br>bsb `a cubit and a half wide` [40,63)<br>cuvs `宽一肘半` [7,11)<br>tr `寬一肘半` [7,11)<br>rst `полтора локтя` [38,51) | 10 × 1.5 (Exod 26:16). | `interp: true`<br>**en** The text does not give the board's thickness; the game uses the walk's.<br>**zh** 经文没有说板的厚度；游戏用 3D 场景的尺寸。<br>**ru** Толщина бруса в тексте не указана; игра берёт её из 3D-сцены. |
| t2.2<br><sub>spec: t2.2 + t2.3 (+ t2.4 automatic, t2.5 automatic)</sub> | count | **Boards for every side** / **各面的板** / **Брусья для всех сторон**<br>**en** Tap how many boards each side takes; they stand in a counted run, each on its silver bases.<br>**zh** 点出每一面要几块板；板一块一块立起来，各立在银座上。<br>**ru** Коснитесь, сколько брусьев на каждую сторону; они встанут один за другим, каждый на серебряных подножиях. | Exod 26:18 card<br>Exod 26:20 next<br>Exod 26:22 next<br>Exod 26:23 next<br>Exod 26:19 chip<br>Exod 26:26 chip<br>Exod 26:27 chip<br>`refs:[{b:2,c:26,v:[18,18],role:'card'},{b:2,c:26,v:[20,20],role:'next'},{b:2,c:26,v:[22,22],role:'next'},{b:2,c:26,v:[23,23],role:'next'},{b:2,c:26,v:[19,19],role:'chip'},{b:2,c:26,v:[26,26],role:'chip'},{b:2,c:26,v:[27,27],role:'chip'}]` | **count** · Exod 26:18:<br>bsb `twenty frames` [10,23)<br>cuvs `板二十块` [7,11)<br>tr `板二十塊` [7,11)<br>rst `двадцать брусьев` [30,46)<br><br>**zone** · Exod 26:18:<br>bsb `the south side` [28,42)<br>cuvs `南面` [3,5)<br>tr `南面` [3,5)<br>rst `к югу` [70,75)<br><br>**count** · Exod 26:20:<br>bsb `twenty frames` [60,73)<br>cuvs `板二十块` [14,18)<br>tr `板二十塊` [14,18)<br>rst `двадцать брусьев` [2,18)<br><br>**count** · Exod 26:22:<br>bsb `six frames` [5,15)<br>cuvs `板六块` [13,16)<br>tr `板六塊` [13,16)<br>rst `шесть брусьев` [45,58)<br><br>**count** · Exod 26:23:<br>bsb `two frames` [4,14)<br>cuvs `板两块` [9,12)<br>tr `板兩塊` [9,12)<br>rst `два бруса` [2,11) | 20 + 20 + 6 + 2 = 48 boards; sockets fill automatically, 2 per board = 96 (26:19, 26:25); bars 5 per side = 15 (26:26–27). Outline 30 × 10. | `interp: true`<br>**en** The text does not describe the corner boards' form, and gives the inner breadth only by count; the game uses the walk's 10 cubits.<br>**zh** 经文没有描述拐角板的样式，内宽只能由块数推算；游戏用 3D 场景的十肘。<br>**ru** Текст не описывает угловые брусья, а внутренняя ширина выводится лишь из числа брусьев; игра берёт 10 локтей из 3D-сцены. |

**Named moment — Bars home · 穿上闩 · Шесты на месте.** With the 48th board up, the camera drops to ground level. The fifteen bars slide through the rings side by side in one sweep, five to a side, and the frame stands square.

- **Sound:** `knock` per board at rising pitch during the count, `chime-lo` at 48; the bars are three `saw` shots (one per side), `chime-hi` at the end.
- **Reduced motion:** Ground-level view of the standing frame: boards, silver bases, five bars along the near side.

**Learn — T2**

- **en** The frame was made of upright boards, each ten cubits long and a cubit and a half wide (Exodus 26:16): twenty on the south, twenty on the north, six at the rear on the west, and two for the corners — 48 in all. Each stood on two silver bases, and five bars held each side (26:19–27). Their thickness is not given.
- **zh** 帐幕的框架是竖板，每块长十肘，宽一肘半（出26:16）：南面二十块，北面二十块，后面西边六块，拐角两块，共四十八块。每块板下有两个银座，每面有五根闩（26:19–27）。板的厚度经文没有记载。
- **ru** Остов скинии — стоячие брусья, каждый длиной десять локтей и шириной полтора локтя (Исх 26:16): двадцать на юг, двадцать на север, шесть сзади к западу и два для углов — всего сорок восемь. Каждый стоял на двух серебряных подножиях, и каждую сторону держали пять шестов (26:19–27). Толщина брусьев не указана.

### T3 — The coverings · 幔子与盖 · Покрывала

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| t3.1<br><sub>spec: t3.1 + t3.2</sub> | measure | **Curtains of fine linen** / **细麻幔子** / **Покрывала из виссона**<br>**en** Tap one curtain's length and width, then how many there are.<br>**zh** 点出一幅幔子的长和宽，再点出共有几幅。<br>**ru** Коснитесь длины и ширины одного покрывала, потом — сколько их. | Exod 26:2 card<br>Exod 26:1 next<br>Exod 26:6 chip<br>`refs:[{b:2,c:26,v:[2,2],role:'card'},{b:2,c:26,v:[1,1],role:'next'},{b:2,c:26,v:[6,6],role:'chip'}]` | **length** · Exod 26:2:<br>bsb `twenty-eight cubits long` [22,46)<br>cuvs `长二十八肘` [5,10)<br>tr `長二十八肘` [5,10)<br>rst `двадцать восемь локтей` [24,46)<br><br>**width** · Exod 26:2:<br>bsb `four cubits wide` [51,67)<br>cuvs `宽四肘` [11,14)<br>tr `寬四肘` [11,14)<br>rst `четыре локтя` [75,87)<br><br>**count** · Exod 26:1:<br>bsb `ten curtains` [49,61)<br>cuvs `十幅幔子` [4,8)<br>tr `十幅幔子` [4,8)<br>rst `десяти покрывал` [20,35) | 28 × 4, ten curtains (Exod 26:1–2); 50 gold clasps fill automatically (26:6). | `interp: true`<br>**en** The cherubim worked into the curtains are shown as a plain repeating motif; the text does not describe them.<br>**zh** 幔子上绣的基路伯只画成简单的重复花纹；经文没有描述样子。<br>**ru** Херувимы на покрывалах показаны простым повторяющимся узором; текст их не описывает. |
| t3.2<br><sub>spec: t3.3</sub> | measure | **Curtains of goat hair** / **山羊毛幔子** / **Покрывала из козьей шерсти**<br>**en** Tap the length, the width and how many.<br>**zh** 点出长、宽和幅数。<br>**ru** Коснитесь длины, ширины и числа покрывал. | Exod 26:8 card<br>Exod 26:7 chip<br>`refs:[{b:2,c:26,v:[8,8],role:'card'},{b:2,c:26,v:[7,7],role:'chip'}]` | **length** · Exod 26:8:<br>bsb `thirty cubits long` [51,69)<br>cuvs `长三十肘` [5,9)<br>tr `長三十肘` [5,9)<br>rst `тридцать локтей` [23,38)<br><br>**width** · Exod 26:8:<br>bsb `four cubits wide` [74,90)<br>cuvs `宽四肘` [10,13)<br>tr `寬四肘` [10,13)<br>rst `четыре локтя` [49,61)<br><br>**count** · Exod 26:8:<br>bsb `eleven curtains` [12,27)<br>cuvs `十一幅幔子` [14,19)<br>tr `十一幅幔子` [14,19)<br>rst `одиннадцати покрывалам` [83,105) | 30 × 4, eleven curtains (Exod 26:8). | `interp: false` |
| t3.3<br><sub>spec: t3.4</sub> | order | **Lay the four layers in order** / **按次序盖上四层** / **Уложите четыре слоя по порядку**<br>**en** Tap the last two layers in the verse, then put all four in order from the inside out.<br>**zh** 点出经文中最后两层，再把四层从里到外排好。<br>**ru** Коснитесь в стихе двух последних слоёв и уложите все четыре по порядку изнутри наружу. | Exod 26:14 card<br>Exod 40:19 chip<br>`refs:[{b:2,c:26,v:[14,14],role:'card'},{b:2,c:40,v:[19,19],role:'chip'}]` | **material** · Exod 26:14:<br>bsb `ram skins dyed red` [41,59)<br>cuvs `染红的公羊皮` [3,9)<br>tr `染紅的公羊皮` [3,9)<br>rst `кож бараньих красных` [33,53)<br><br>**material** · Exod 26:14:<br>bsb `fine leather` [89,101)<br>cuvs `海狗皮` [17,20)<br>tr `海狗皮` [17,20)<br>rst `кож синих` [78,87) | Order: linen → goat hair → rams' skins dyed red → outer covering (Exod 26:1–14). | `interp: true`<br>**en** The text does not give the sizes of the last two layers, and the editions name the outer one differently; its colour is ours.<br>**zh** 经文没有说后两层的尺寸，各译本对最外一层的说法也不同；它的颜色是我们定的。<br>**ru** Размеры двух последних слоёв не указаны, а верхний покров издания называют по-разному; его цвет выбран нами. |

**Named moment — Colour reveal · 四层的颜色 · Цвета слоёв.** Each covering drapes down over the frame in whole-pixel steps and the tent changes colour: worked linen, then dark goat hair, then red rams' skins, then the outer skin. A cutaway toggle then shows all four layers edge on.

- **Sound:** `cloth` per layer, `chime-lo` after the fourth.
- **Reduced motion:** The tent under its outer covering, with a cutaway corner showing the four layers stacked.

**Learn — T3**

- **en** Four layers covered the tent (Exodus 26:1–14): ten curtains of fine linen worked with blue, purple and scarlet yarn and with cherubim; eleven curtains of goat hair; rams' skins dyed red; and an outer covering of fine leather (other editions name this skin differently). The sizes of the last two layers are not given.
- **zh** 帐幕上有四层（出26:1–14）：十幅用捻的细麻和蓝色、紫色、朱红色线织成、绣有基路伯的幔子；十一幅山羊毛幔子；染红的公羊皮；最外一层是海狗皮（各译本对这种皮的叫法不同）。后两层的尺寸经文没有记载。
- **ru** Скинию покрывали четыре слоя (Исх 26:1–14): десять покрывал из крученого виссона с голубой, пурпуровой и червленой шерстью и с херувимами; одиннадцать покрывал из козьей шерсти; бараньи кожи, окрашенные в красный цвет; и верхний покров из кож синих (в других изданиях эта кожа названа иначе). Размеры двух последних слоёв не указаны.

### T4 — Within the tent · 帐幕之内 · Внутри скинии

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| t4.1<br><sub>spec: t4.1 + t4.2</sub> | measure | **The ark of the Testimony** / **法柜** / **Ковчег откровения**<br>**en** Tap the length, the width and the height; the mercy seat is set on top.<br>**zh** 点出长、宽、高；施恩座安在柜上。<br>**ru** Коснитесь длины, ширины и высоты; крышка ляжет сверху. | Exod 25:10 card<br>Exod 40:20 chip<br>Exod 25:17 chip<br>`refs:[{b:2,c:25,v:[10,10],role:'card'},{b:2,c:40,v:[20,20],role:'chip'},{b:2,c:25,v:[17,17],role:'chip'}]` | **length** · Exod 25:10:<br>bsb `two and a half cubits long` [49,75)<br>cuvs `长二肘半` [10,14)<br>tr `長二肘半` [10,14)<br>rst `два локтя с половиною` [44,65)<br><br>**width** · Exod 25:10:<br>bsb `a cubit and a half wide` [77,100)<br>cuvs `宽一肘半` [15,19)<br>tr `寬一肘半` [15,19)<br>rst `ширина ему полтора локтя` [69,93)<br><br>**height** · Exod 25:10:<br>bsb `a cubit and a half high` [106,129)<br>cuvs `高一肘半` [20,24)<br>tr `高一肘半` [20,24)<br>rst `высота ему полтора локтя` [97,121) | 2.5 × 1.5 × 1.5 (Exod 25:10); mercy seat 2.5 × 1.5 (25:17), placed automatically; two cherubim per `buildArkChest`. | `interp: false` |
| t4.2<br><sub>spec: t4.3</sub> | place | **Bring in the ark and hang the veil** / **抬进法柜，挂上幔子** / **Внесите ковчег и повесьте завесу**<br>**en** Tap where the ark goes and what is hung before it.<br>**zh** 点出柜抬到哪里、前面挂上什么。<br>**ru** Коснитесь, куда вносят ковчег и что вешают перед ним. | Exod 40:21 card<br>Exod 26:33 chip<br>`refs:[{b:2,c:40,v:[21,21],role:'card'},{b:2,c:26,v:[33,33],role:'chip'}]` | **zone** · Exod 40:21:<br>bsb `into the tabernacle` [24,43)<br>cuvs `抬进帐幕` [2,6)<br>tr `抬進帳幕` [2,6)<br>rst `в скинию` [14,22)<br><br>**kind** · Exod 40:21:<br>bsb `the veil` [52,60)<br>cuvs `幔子` [13,15)<br>tr `幔子` [13,15)<br>rst `завесу` [34,40) | Veil on 4 pillars, hung under the clasps (26:33): 20 cubits from the door, leaving 10 × 10 behind it. | `interp: true`<br>**en** The 10 × 10 inner room is worked out from the curtains and clasps; the text does not state it.<br>**zh** 内里十肘见方是由幔子和金钩推算出来的；经文没有直接说。<br>**ru** Внутреннее помещение 10 × 10 выведено из покрывал и крючков; текст этого прямо не говорит. |
| t4.3<br><sub>spec: t4.4 + t4.5 + t6.3</sub> | place | **Table to the north, lampstand to the south** / **桌子在北，灯台在南** / **Стол на севере, светильник на юге**<br>**en** Tap each side the verse gives, then set the table and the lampstand there; tap the lamps.<br>**zh** 点出经文所说的两边，把桌子和灯台安在那里，再点出灯盏。<br>**ru** Коснитесь сторон, названных в стихе, поставьте туда стол и светильник, потом коснитесь лампад. | Exod 26:35 card<br>Exod 25:37 next<br>Exod 25:23 chip<br>Exod 27:20 chip<br>`refs:[{b:2,c:26,v:[35,35],role:'card'},{b:2,c:25,v:[37,37],role:'next'},{b:2,c:25,v:[23,23],role:'chip'},{b:2,c:27,v:[20,20],role:'chip'}]` | **zone** · Exod 26:35:<br>bsb `on the north side` [37,54)<br>cuvs `北面` [11,13)<br>tr `北面` [11,13)<br>rst `на северной стороне` [93,112)<br><br>**zone** · Exod 26:35:<br>bsb `on the south side` [116,133)<br>cuvs `南面` [22,24)<br>tr `南面` [22,24)<br>rst `к югу` [70,75)<br><br>**count** · Exod 25:37:<br>bsb `seven lamps` [5,16)<br>cuvs `七个灯盏` [5,9)<br>tr `七個燈盞` [5,9)<br>rst `семь лампад` [16,27) | Table 2 × 1 × 1.5 (25:23, placed automatically); 7 lamps (25:37). | `interp: true`<br>**en** The text does not give the lampstand's size; it was made from a talent of gold (25:39). Its shape is ours.<br>**zh** 经文没有说灯台的尺寸，只说用一他连得精金做成（25:39）；样子是我们定的。<br>**ru** Размер светильника не указан; он сделан из таланта золота (25:39). Форма выбрана нами. |
| t4.4<br><sub>spec: t4.6 + t4.7</sub> | place | **The gold altar before the veil** / **金坛安在幔子前** / **Золотой жертвенник пред завесой**<br>**en** Tap where the gold altar goes and set it there.<br>**zh** 点出金坛安在哪里，把它安上。<br>**ru** Коснитесь, где должен стоять золотой жертвенник, и поставьте его. | Exod 40:26 card<br>Exod 30:2 chip<br>`refs:[{b:2,c:40,v:[26,26],role:'card'},{b:2,c:30,v:[2,2],role:'chip'}]` | **zone** · Exod 40:26:<br>bsb `in front of the veil` [52,72)<br>cuvs `幔子前` [9,12)<br>tr `幔子前` [9,12)<br>rst `пред завесою` [48,60) | 1 × 1 × 2 (Exod 30:2), placed automatically. Zone: centre, before the veil. | `interp: false` |
| t4.5<br><sub>spec: t4.8</sub> | place | **Hang the screen at the entrance** / **挂上帐幕的门帘** / **Повесьте завесу у входа**<br>**en** Tap where it hangs, then hang it on its five posts.<br>**zh** 点出门帘挂在哪里，挂在五根柱子上。<br>**ru** Коснитесь, где она висит, и повесьте её на пять столбов. | Exod 40:28 card<br>Exod 26:37 chip<br>`refs:[{b:2,c:40,v:[28,28],role:'card'},{b:2,c:26,v:[37,37],role:'chip'}]` | **zone** · Exod 40:28:<br>bsb `at the entrance to the tabernacle` [27,60)<br>cuvs `门帘` [6,8)<br>tr `門簾` [6,8)<br>rst `при входе в скинию` [17,35) | 5 posts on bronze bases (26:37), placed automatically. | `interp: false` |

**Named moment — Seven lamps · 七盏灯 · Семь лампад.** With the screen hung, the Holy Place drops two ramp steps darker. The seven lamps on the lampstand are lit one at a time, left to right: each flame is 2–4 orange/yellow voxels on a two-frame flicker. The camera stays in the Holy Place, facing the lampstand side; the veil is a closed wall at the edge of frame and nothing behind it is shown.

- **Sound:** `chime-lo` for the first lamp, then rising `playbackRate` per lamp; `chime-hi` on the seventh.
- **Reduced motion:** The dimmed Holy Place, seven small flames on the lampstand, the table opposite.

**Learn — T4**

- **en** Moses put the Testimony in the ark, set the mercy seat on it, brought it into the tabernacle and hung the veil (Exodus 40:20–21). Outside the veil he set the table on the north side, the lampstand on the south, and the gold altar in front of the veil, and he set up the lamps before Yahweh (40:22–27). Then he hung the curtain at the entrance (40:28). The lampstand's size is not given; it was made from a talent of pure gold (25:39).
- **zh** 摩西把法版放在柜里，把施恩座安在柜上，把柜抬进帐幕，挂上幔子（出40:20–21）。在幔子外，他把桌子安在帐幕北边，把灯台安在南边，把金坛安在幔子前，又在雅伟面前点灯（40:22–27）。然后他挂上帐幕的门帘（40:28）。灯台的尺寸经文没有记载；它是用一他连得精金做的（25:39）。
- **ru** Моисей положил откровение в ковчег, положил на него крышку, внёс ковчег в скинию и повесил завесу (Исх 40:20–21). Вне завесы он поставил стол на северной стороне, светильник — на южной, золотой жертвенник — пред завесой и поставил лампады пред Яхве (40:22–27). Потом он повесил завесу при входе (40:28). Размер светильника не указан; он сделан из таланта чистого золота (25:39).

### T5 — The court · 院子 · Двор

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| t5.1<br><sub>spec: t5.1 + t5.2</sub> | measure | **The altar of burnt offering** / **燔祭坛** / **Жертвенник всесожжения**<br>**en** Tap its length, width and height, then tap where it goes and set it there.<br>**zh** 点出坛的长、宽、高，再点出安在哪里，把它安上。<br>**ru** Коснитесь длины, ширины и высоты, потом — места, и поставьте жертвенник. | Exod 27:1 card<br>Exod 40:29 next<br>`refs:[{b:2,c:27,v:[1,1],role:'card'},{b:2,c:40,v:[29,29],role:'next'}]` | **length** · Exod 27:1:<br>bsb `five cubits long` [69,85)<br>cuvs `长五肘` [17,20)<br>tr `長五肘` [17,20)<br>rst `длиною пяти локтей` [37,55)<br><br>**width** · Exod 27:1:<br>bsb `five cubits wide` [87,103)<br>cuvs `宽五肘` [21,24)<br>tr `寬五肘` [21,24)<br>rst `шириною пяти локтей` [58,77)<br><br>**height** · Exod 27:1:<br>bsb `three cubits high` [109,126)<br>cuvs `高三肘` [25,28)<br>tr `高三肘` [25,28)<br>rst `вышиною трех локтей` [115,134)<br><br>**zone** · Exod 40:29:<br>bsb `near the entrance to the tabernacle` [38,73)<br>cuvs `帐幕门前` [4,8)<br>tr `帳幕門前` [4,8)<br>rst `у входа в скинию собрания` [34,59) | 5 × 5 × 3 (Exod 27:1). Zone: east of the door. | `interp: true`<br>**en** Your choice — the text does not say how far from the door the altar stood.<br>**zh** 你的选择：经文没有说坛离门多远。<br>**ru** Ваш выбор — в тексте не сказано, как далеко от входа стоял жертвенник. |
| t5.2<br><sub>spec: t5.3</sub> | place | **The basin, between the tent and the altar** / **洗濯盆在会幕和坛的中间** / **Умывальник между скинией и жертвенником**<br>**en** Tap where the basin goes and set it there.<br>**zh** 点出洗濯盆安在哪里，把它安上。<br>**ru** Коснитесь, где ставят умывальник, и поставьте его. | Exod 40:30 card<br>`refs:[{b:2,c:40,v:[30,30],role:'card'}]` | **zone** · Exod 40:30:<br>bsb `between the Tent of Meeting and the altar` [20,61)<br>cuvs `会幕和坛的中间` [6,13)<br>tr `會幕和壇的中間` [6,13)<br>rst `между скиниею собрания и жертвенником` [22,59) | Zone: between the door and the altar. | `interp: true`<br>**en** The text does not give the basin's size or form; the shape is ours.<br>**zh** 经文没有说洗濯盆的尺寸和样式；样子是我们定的。<br>**ru** Размер и форма умывальника не указаны; форма выбрана нами. |
| t5.3<br><sub>spec: t5.4</sub> | measure | **Measure the court** / **量院子** / **Отмерьте двор**<br>**en** Tap the court's length, width and the height of its hangings.<br>**zh** 点出院子的长、宽和帷子的高。<br>**ru** Коснитесь длины и ширины двора и высоты завес. | Exod 27:18 card<br>`refs:[{b:2,c:27,v:[18,18],role:'card'}]` | **length** · Exod 27:18:<br>bsb `a hundred cubits long` [30,51)<br>cuvs `长一百肘` [3,7)<br>tr `長一百肘` [3,7)<br>rst `сто локтей` [12,22)<br><br>**width** · Exod 27:18:<br>bsb `fifty cubits wide` [56,73)<br>cuvs `宽五十肘` [8,12)<br>tr `寬五十肘` [8,12)<br>rst `пятьдесят` [53,62)<br><br>**height** · Exod 27:18:<br>bsb `five cubits high` [110,126)<br>cuvs `高五肘` [13,16)<br>tr `高五肘` [13,16)<br>rst `пять локтей` [71,82) | 100 × 50, hangings 5 high (Exod 27:18). | `interp: true`<br>**en** The text does not say where the tent stood inside the court; the game uses the walk's place.<br>**zh** 经文没有说帐幕在院子里的哪个位置；游戏用 3D 场景的位置。<br>**ru** Текст не говорит, где во дворе стояла скиния; игра ставит её как в 3D-сцене. |
| t5.4<br><sub>spec: t5.5 + t5.6</sub> | count | **Posts on every side** / **四面的柱子** / **Столбы со всех сторон**<br>**en** Tap how many posts each side takes; they stand in a counted run around the court.<br>**zh** 点出每一面要几根柱子；柱子绕院子一根一根立起来。<br>**ru** Коснитесь, сколько столбов на каждую сторону; они встанут один за другим вокруг двора. | Exod 27:10 card<br>Exod 27:12 next<br>Exod 27:16 next<br>Exod 27:11 chip<br>Exod 27:14 chip<br>Exod 27:15 chip<br>`refs:[{b:2,c:27,v:[10,10],role:'card'},{b:2,c:27,v:[12,12],role:'next'},{b:2,c:27,v:[16,16],role:'next'},{b:2,c:27,v:[11,11],role:'chip'},{b:2,c:27,v:[14,14],role:'chip'},{b:2,c:27,v:[15,15],role:'chip'}]` | **count** · Exod 27:10:<br>bsb `twenty posts` [5,17)<br>cuvs `二十根` [6,9)<br>tr `二十根` [6,9)<br>rst `столбов для них двадцать` [0,24)<br><br>**count** · Exod 27:12:<br>bsb `ten posts` [80,89)<br>cuvs `十根` [20,22)<br>tr `十根` [20,22)<br>rst `столбов для них десять` [65,87)<br><br>**count** · Exod 27:16:<br>bsb `four posts` [156,166)<br>cuvs `柱子四根` [42,46)<br>tr `柱子四根` [42,46)<br>rst `столбов для нее четыре` [127,149) | South 20 (27:10), north 20 (27:11), west 10 (27:12), east 3 + 3 (27:14–15) and gate 4 (27:16) = 60. Gate 20 wide (27:16). | `interp: false` |
| t5.5<br><sub>spec: t5.7 + finish</sub> | watch | **So Moses finished the work** / **摩西就完了工** / **Так окончил Моисей дело**<br>**en** Read the verse.<br>**zh** 读这节经文。<br>**ru** Прочтите стих. | Exod 40:33 card<br>`refs:[{b:2,c:40,v:[33,33],role:'card'}]` | — (no take) | —. Then the held still frame and the text-only final card, Exod 40:34 (below). | `interp: true`<br>**en** The tents of the camp around the court are laid out by us; the game shows no tribal emblems.<br>**zh** 院子周围营中的帐棚是我们排的；游戏不画支派的旗号。<br>**ru** Шатры стана вокруг двора расставлены нами; знамён колен игра не показывает. |

**Named moment — Court rises · 院帷立起 · Двор поставлен.** As the counted run of sixty posts closes on the gate, the linen hangings drop into place all round in one sweep, the embroidered gate curtain last. The camera circles the court once from outside at a fixed height; it never looks into the tent.

- **Sound:** `knock` per post at rising pitch; `cloth` for the hangings; `chime-lo` + `chime-hi` together on the gate. Then silence for the still frame.
- **Reduced motion:** The finished court from the east, gate curtain in front, the tent's door screen beyond the altar and basin.

**Learn — T5**

- **en** The altar of burnt offering was five cubits long, five wide and three high (Exodus 27:1); Moses set it near the entrance and put the basin between the tent and the altar (40:29–30). The court was a hundred cubits by fifty, with hangings five cubits high on sixty posts and a twenty-cubit gate on the east (27:9–18). Then Moses set up the court, and the text says: So Moses finished the work (40:33).
- **zh** 燔祭坛长五肘，宽五肘，高三肘（出27:1）；摩西把它安在帐幕门前，又把洗濯盆安在会幕和坛的中间（40:29–30）。院子长一百肘，宽五十肘，帷子高五肘，挂在六十根柱子上，东面的门宽二十肘（27:9–18）。摩西立了院帷，经文说：这样，摩西就完了工（40:33）。
- **ru** Жертвенник всесожжения — пять локтей в длину, пять в ширину и три в высоту (Исх 27:1); Моисей поставил его у входа, а умывальник — между скинией и жертвенником (40:29–30). Двор — сто локтей на пятьдесят, завесы высотой в пять локтей на шестидесяти столбах, ворота в двадцать локтей с востока (27:9–18). Моисей поставил двор, и текст говорит: и так окончил Моисей дело (40:33).
### End of the game — The Tabernacle

1. **t5.5** shows Exod 40:33 as its card. Continue.
2. **Held still frame (S4).** The court from the east at the stage's framing. No sound, no motion (8 fps ambient motion and flames stop; loops stop), for 3 s. Nothing is added to the scene.
3. **Text-only final card: Exod 40:34** (text below). The card is the edition's text, its reference and the edition name, and nothing else: no heading, caption or note of ours, and nothing drawn or changed in the scene behind it. Continue appears after 3 s.
4. **Time-lapse finish (M2),** as for the ark, ending on *Walk inside the one you built* → `/tabernacle.html`. Reduced motion: stills of the frame, the coverings, the furnished Holy Place and the court.

---

## Solomon's Temple · 所罗门的圣殿 · Храм Соломона

18 quests in 6 stages.

### S1 — Cedar and stone · 香柏木与石头 · Кедр и камень

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| s1.1<br><sub>spec: s1.1</sub> | gather | **Cedar and cypress from Lebanon** / **从利巴嫩运来香柏木和松木** / **Кедр и кипарис с Ливана**<br>**en** Tap the two kinds of timber, then float the rafts down the coast.<br>**zh** 点出两种木料，再把木筏沿海运来。<br>**ru** Коснитесь двух пород дерева и сплавьте плоты вдоль берега. | 1 Kgs 5:8 card<br>1 Kgs 5:9 chip<br>`refs:[{b:11,c:5,v:[8,8],role:'card'},{b:11,c:5,v:[9,9],role:'chip'}]` | **material** · 1 Kgs 5:8:<br>bsb `cedar` [114,119)<br>cuvs `香柏木` [34,37)<br>tr `香柏木` [34,37)<br>rst `деревах кедровых` [105,121)<br><br>**material** · 1 Kgs 5:8:<br>bsb `cypress` [124,131)<br>cuvs `松木` [38,40)<br>tr `松木` [38,40)<br>rst `деревах кипарисовых` [124,143) | No number. Rafts by sea (5:9 chip). | `interp: false` |
| s1.2<br><sub>spec: s1.2</sub> | gather | **Stone dressed at the quarry** / **在山中凿成的石头** / **Камни, обтёсанные заранее**<br>**en** Tap the words that tell where the stone was dressed; it is cut at the quarry and carried to the site.<br>**zh** 点出经文里说明石头在哪里凿成的词；它在山中凿好，再运到工地。<br>**ru** Коснитесь слов о том, какие камни брали на строение; их обтёсывают в каменоломне и везут на место. | 1 Kgs 6:7 card<br>1 Kgs 5:17 chip<br>`refs:[{b:11,c:6,v:[7,7],role:'card'},{b:11,c:5,v:[17,17],role:'chip'}]` | **material** · 1 Kgs 6:7:<br>bsb `finished stones cut at the quarry` [33,66)<br>cuvs `山中凿成的石头` [4,11)<br>tr `山中鑿成的石頭` [4,11)<br>rst `обтесанные камни` [51,67) | No number. From here on, no tool sound plays at the temple site (1 Kgs 6:7). | `interp: false` |

**Named moment — Felt silence · 无声 · Тишина стройки.** At the quarry the chisels ring as the stones are dressed. The view cuts to the site: the dressed stones are set in place with no tool sound, only the wind. The first course of the house lies on its foundation.

- **Sound:** At the quarry: `saw` and `knock` (chisel), three each. On site: no tool shot at all; only the existing wind loop, and `stone` muffled at `playbackRate` 0.6 per stone set.
- **Reduced motion:** Split frame: quarry with workers and chips of stone (left); the quiet site with the first course laid (right).

**Learn — S1**

- **en** Hiram king of Tyre sent cedar and cypress from Lebanon, floated as rafts by sea (1 Kings 5:8–9). The stones were finished at the quarry, so no hammer, chisel or any iron tool was heard at the house while it was being built (6:7). In the game the site is silent.
- **zh** 推罗王希兰把香柏木和松木从利巴嫩运来，扎成筏子浮海运到（王上5:8–9）。石头是在山中凿成的，所以建殿的时候，锤子、斧子和别样铁器的响声都没有听见（6:7）。在游戏里，工地是安静的。
- **ru** Хирам, царь Тирский, прислал кедр и кипарис с Ливана — плотами по морю (3 Царств 5:8–9). Камни обтёсывали заранее, так что ни молота, ни тесла, ни другого железного орудия не было слышно в храме при строении его (6:7). В игре на стройке тихо.

### S2 — The house · 殿宇 · Дом

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| s2.1<br><sub>spec: s2.1 + s2.4</sub> | measure | **Measure the house** / **量殿** / **Отмерьте храм**<br>**en** Tap the length, the width and the height; windows and the cedar roof follow.<br>**zh** 点出长、宽、高；窗棂和香柏木的顶随后安上。<br>**ru** Коснитесь длины, ширины и высоты; окна и кедровая кровля появятся следом. | 1 Kgs 6:2 card<br>1 Kgs 6:4 chip<br>1 Kgs 6:9 chip<br>`refs:[{b:11,c:6,v:[2,2],role:'card'},{b:11,c:6,v:[4,4],role:'chip'},{b:11,c:6,v:[9,9],role:'chip'}]` | **length** · 1 Kgs 6:2:<br>bsb `sixty cubits long` [49,66)<br>cuvs `长六十肘` [12,16)<br>tr `長六十肘` [12,16)<br>rst `в шестьдесят локтей` [53,72)<br><br>**width** · 1 Kgs 6:2:<br>bsb `twenty cubits wide` [68,86)<br>cuvs `宽二十肘` [17,21)<br>tr `寬二十肘` [17,21)<br>rst `шириною в двадцать` [74,92)<br><br>**height** · 1 Kgs 6:2:<br>bsb `thirty cubits high` [92,110)<br>cuvs `高三十肘` [22,26)<br>tr `高三十肘` [22,26)<br>rst `в тридцать локтей` [103,120) | 60 × 20 × 30 (1 Kgs 6:2). | `interp: true`<br>**en** The text does not give the walls' thickness, the number or size of the windows, or the roof's form; the game uses the walk's.<br>**zh** 经文没有说墙厚、窗的数目和大小、顶的样式；游戏用 3D 场景的。<br>**ru** Толщина стен, число и размер окон и форма кровли не указаны; игра берёт их из 3D-сцены. |
| s2.2<br><sub>spec: s2.2</sub> | measure | **The porch in front** / **殿前的廊子** / **Притвор пред храмом**<br>**en** Tap the porch's length and depth.<br>**zh** 点出廊子的长和阔。<br>**ru** Коснитесь длины и ширины притвора. | 1 Kgs 6:3 card<br>`refs:[{b:11,c:6,v:[3,3],role:'card'}]` | **length** · 1 Kgs 6:3:<br>bsb `twenty cubits long` [60,78)<br>cuvs `长二十肘` [5,9)<br>tr `長二十肘` [5,9)<br>rst `в двадцать локтей длины` [22,45)<br><br>**width** · 1 Kgs 6:3:<br>bsb `ten cubits` [140,150)<br>cuvs `阔十肘` [18,21)<br>tr `闊十肘` [18,21)<br>rst `в десять локтей ширины` [78,100) | 20 × 10 (1 Kgs 6:3). Height built at 30. | `interp: true`<br>**en** Kings does not give the porch's height; the game builds it at the house's 30. Chronicles gives a height: see Readings.<br>**zh** 列王纪没有记廊子的高度；游戏按殿高三十肘来造。历代志记有高度，见“不同的记载”。<br>**ru** Книга Царств не даёт высоты притвора; игра строит его на 30, как дом. В Паралипоменон высота есть — см. «Разночтения». |
| s2.3<br><sub>spec: s2.3</sub> | measure | **Side chambers, three storeys** / **三层旁屋** / **Пристройка в три яруса**<br>**en** Tap each storey's width from the bottom up.<br>**zh** 从下往上点出每层的宽度。<br>**ru** Коснитесь ширины каждого яруса снизу вверх. | 1 Kgs 6:6 card<br>1 Kgs 6:10 chip<br>`refs:[{b:11,c:6,v:[6,6],role:'card'},{b:11,c:6,v:[10,10],role:'chip'}]` | **width** · 1 Kgs 6:6:<br>bsb `five cubits wide` [21,37)<br>cuvs `宽五肘` [2,5)<br>tr `寬五肘` [2,5)<br>rst `в пять локтей` [35,48)<br><br>**width** · 1 Kgs 6:6:<br>bsb `six cubits` [56,66)<br>cuvs `宽六肘` [8,11)<br>tr `寬六肘` [8,11)<br>rst `в шесть локтей` [66,80)<br><br>**width** · 1 Kgs 6:6:<br>bsb `seven cubits` [88,100)<br>cuvs `宽七肘` [14,17)<br>tr `寬七肘` [14,17)<br>rst `в семь локтей` [99,112) | Widths 5, 6, 7 from the bottom up (1 Kgs 6:6); each 5 high (6:10). | `interp: false` |

**Named moment — Offsets · 墙坎 · Уступы.** The three storeys rise one after another, each standing a cubit further in at the wall. A cutaway then shows the beams of each storey resting on the ledges of the house wall, not set into it.

- **Sound:** Muffled `stone` per storey (no tool sounds on site), wind loop only, then `chime-lo`.
- **Reduced motion:** Cutaway section through a side wall: three storeys, widths 5, 6, 7, beams resting on the ledges.

**Learn — S2**

- **en** The house was sixty cubits long, twenty wide and thirty high, with a porch twenty cubits across and ten deep (1 Kings 6:2–3). Kings does not give the porch's height. Around the house stood three storeys of side chambers, five, six and seven cubits wide and each five cubits high; offsets in the wall carried their beams so that nothing was set into the walls of the house (6:6, 10).
- **zh** 殿长六十肘，宽二十肘，高三十肘；殿前的廊子长二十肘，阔十肘（王上6:2–3）。列王纪没有记廊子的高度。殿的四围有三层旁屋，下层宽五肘，中层宽六肘，上层宽七肘，每层高五肘；梁木搁在殿墙坎上，免得插入殿墙（6:6、10）。
- **ru** Храм был длиной шестьдесят локтей, шириной двадцать и высотой тридцать; притвор — двадцать локтей в длину и десять в ширину (3 Царств 6:2–3). Высоты притвора Книга Царств не даёт. Вокруг стояла пристройка в три яруса — шириной в пять, шесть и семь локтей, каждый высотой в пять локтей; снаружи были сделаны уступы, чтобы пристройка не прикасалась к стенам храма (6:6, 10).

### S3 — Within · 殿内 · Внутри

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| s3.1<br><sub>spec: s3.1</sub> | Take | **Line the walls and lay the floor** / **贴墙铺地** / **Обшейте стены и настелите пол**<br>**en** Tap what lines the walls and what covers the floor.<br>**zh** 点出贴墙用什么、铺地用什么。<br>**ru** Коснитесь того, чем обложены стены и чем покрыт пол. | 1 Kgs 6:15 card<br>`refs:[{b:11,c:6,v:[15,15],role:'card'}]` | **material** · 1 Kgs 6:15:<br>bsb `cedar paneling` [33,47)<br>cuvs `香柏木板` [4,8)<br>tr `香柏木板` [4,8)<br>rst `кедровыми досками` [29,46)<br><br>**material** · 1 Kgs 6:15:<br>bsb `cypress boards` [123,137)<br>cuvs `松木板` [25,28)<br>tr `松木板` [25,28)<br>rst `кипарисовыми досками` [115,135) | No number. Walls cedar, floor cypress (each edition's word). | `interp: false` |
| s3.2<br><sub>spec: s3.2 + s3.7</sub> | measure | **The inner sanctuary** / **内殿** / **Давир**<br>**en** Tap its length, width and height; the veil is hung before it.<br>**zh** 点出内殿的长、宽、高；前面挂上幔子。<br>**ru** Коснитесь его длины, ширины и высоты; перед ним повесят завесу. | 1 Kgs 6:20 card<br>1 Kgs 6:17 chip<br>2 Chr 3:14 chip<br>`refs:[{b:11,c:6,v:[20,20],role:'card'},{b:11,c:6,v:[17,17],role:'chip'},{b:14,c:3,v:[14,14],role:'chip'}]` | **length** · 1 Kgs 6:20:<br>bsb `twenty cubits long` [24,42)<br>cuvs `长二十肘` [2,6)<br>tr `長二十肘` [2,6)<br>rst `длиною в двадцать локтей` [12,36)<br><br>**width** · 1 Kgs 6:20:<br>bsb `twenty cubits wide` [44,62)<br>cuvs `宽二十肘` [7,11)<br>tr `寬二十肘` [7,11)<br>rst `шириною в двадцать локтей` [38,63)<br><br>**height** · 1 Kgs 6:20:<br>bsb `twenty cubits high` [68,86)<br>cuvs `高二十肘` [12,16)<br>tr `高二十肘` [12,16)<br>rst `вышиною в двадцать локтей` [66,91) | 20 × 20 × 20 at the rear (1 Kgs 6:20); main hall 40 (6:17). | `interp: true`<br>**en** The text does not say what filled the ten cubits between the inner sanctuary's ceiling and the roof; the veil is named in Chronicles only (2 Chr 3:14).<br>**zh** 经文没有说内殿顶上到殿顶之间十肘是什么；幔子只在历代志中提到（代下3:14）。<br>**ru** Текст не говорит, что было в десяти локтях над давиром до кровли; завеса упомянута только в Паралипоменон (2 Пар 3:14). |
| s3.3<br><sub>spec: s3.4 + s3.5</sub> | orient | **Two cherubim, wing to wing** / **两个基路伯，翅膀相接** / **Два херувима, крыло к крылу**<br>**en** Tap their height, then turn them so that the wings meet in the middle.<br>**zh** 点出它们的高度，再转动它们，使里边的翅膀在中间相接。<br>**ru** Коснитесь их высоты и поверните их так, чтобы крылья сошлись посередине. | 1 Kgs 6:23 card<br>1 Kgs 6:27 next<br>1 Kgs 6:24 chip<br>2 Chr 3:13 chip<br>`refs:[{b:11,c:6,v:[23,23],role:'card'},{b:11,c:6,v:[27,27],role:'next'},{b:11,c:6,v:[24,24],role:'chip'},{b:14,c:3,v:[13,13],role:'chip'}]` | **count** · 1 Kgs 6:23:<br>bsb `two cherubim` [31,43)<br>cuvs `两个基路伯` [6,11)<br>tr `兩個基路伯` [6,11)<br>rst `двух херувимов` [18,32)<br><br>**material** · 1 Kgs 6:23:<br>bsb `olive wood` [74,84)<br>cuvs `橄榄木` [2,5)<br>tr `橄欖木` [2,5)<br>rst `масличного дерева` [36,53)<br><br>**height** · 1 Kgs 6:23:<br>bsb `ten cubits high` [50,65)<br>cuvs `高十肘` [13,16)<br>tr `高十肘` [13,16)<br>rst `вышиною в десять локтей` [55,78)<br><br>**facing** · 1 Kgs 6:27:<br>bsb `their wingtips touched` [240,262)<br>cuvs `彼此相接` [67,71)<br>tr `彼此相接` [67,71)<br>rst `сходились крыло с крылом` [210,234) | Each 10 high; each wing 5, span 10 (1 Kgs 6:23–24); outer wings touch the walls, inner wings touch (6:27). | `interp: true`<br>**en** The text gives only height and wing span; the cherubim's form is shown as the walk shows it.<br>**zh** 经文只给高度和翅膀的长度；基路伯的样子照 3D 场景。<br>**ru** Текст даёт лишь высоту и размах крыльев; облик херувимов — как в 3D-сцене. |
| s3.4<br><sub>spec: s3.3</sub> | gather | **Overlay the house with gold** / **全殿贴上金子** / **Обложите храм золотом**<br>**en** Tap what covers the house and how much of it, then brush every face.<br>**zh** 点出殿贴上什么、贴多少，再把每一面都贴上。<br>**ru** Коснитесь того, чем обложен храм и насколько, и покройте каждую поверхность. | 1 Kgs 6:22 card<br>1 Kgs 6:28 chip<br>1 Kgs 6:30 chip<br>`refs:[{b:11,c:6,v:[22,22],role:'card'},{b:11,c:6,v:[28,28],role:'chip'},{b:11,c:6,v:[30,30],role:'chip'}]` | **zone** · 1 Kgs 6:22:<br>bsb `the whole interior of the temple` [25,57)<br>cuvs `全殿` [0,2)<br>tr `全殿` [0,2)<br>rst `Весь храм` [0,9)<br><br>**material** · 1 Kgs 6:22:<br>bsb `gold` [20,24) (occurrence 1 of 2)<br>cuvs `金子` [5,7)<br>tr `金子` [5,7)<br>rst `золотом` [21,28) (occurrence 1 of 2) | Coverage 100 %: walls, floor (6:30), altar, cherubim (6:28). | `interp: false` |

**Named moment — Gold sweep · 金子铺满 · Золото.** Gold spreads over the cedar of the main hall in a dithered wave from the porch door to the inner sanctuary's doors, over the walls, the floor and the altar, in whole-texel steps. The inner sanctuary and the cherubim take their gold as one cut, with no wave (spec §1.4: nothing in the Most Holy Place moves or shines). Flat palette gold with the two-texel highlight band; no glow, no sparkle. The camera stays in the main hall looking toward the inner sanctuary's doors.

- **Sound:** `cloth` (soft, `playbackRate` 1.2) for the sweep; `chime-hi` at the end. No tool sounds.
- **Reduced motion:** The main hall in gold, cedar no longer visible, the doors of the inner sanctuary ahead.

**Learn — S3**

- **en** The walls were lined with cedar and the floor with cypress (1 Kings 6:15). At the rear, the inner sanctuary measured twenty cubits each way (6:20). In it stood two cherubim of olive wood, each ten cubits high, their wings touching the walls and each other in the middle (6:23–27). The whole house was overlaid with gold (6:22, 28, 30).
- **zh** 殿里面用香柏木板贴墙，用松木板铺地（王上6:15）。殿后的内殿长、宽、高各二十肘（6:20）。内殿里有两个橄榄木的基路伯，各高十肘，翅膀碰到两边的墙，里边的两个翅膀在殿中间彼此相接（6:23–27）。全殿都贴上金子（6:22、28、30）。
- **ru** Стены обложены кедром, пол — кипарисом (3 Царств 6:15). В задней части — давир, двадцать локтей в длину, ширину и высоту (6:20). В нём стояли два херувима из масличного дерева, каждый вышиной в десять локтей; их крылья касались стен и друг друга посередине (6:23–27). Весь храм обложен золотом (6:22, 28, 30).

### S4 — The court and the pillars · 内院与铜柱 · Двор и столбы

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| s4.1<br><sub>spec: s4.1</sub> | order | **Build the inner court** / **建筑内院** / **Постройте внутренний двор**<br>**en** Tap the courses in the verse, then stack them in order.<br>**zh** 点出经文中的几层，再按次序垒起来。<br>**ru** Коснитесь рядов в стихе и уложите их по порядку. | 1 Kgs 6:36 card<br>`refs:[{b:11,c:6,v:[36,36],role:'card'}]` | **count** · 1 Kgs 6:36:<br>bsb `three rows of dressed stone` [39,66)<br>cuvs `凿成的石头三层` [3,10)<br>tr `鑿成的石頭三層` [3,10)<br>rst `из трех рядов обтесанного камня` [27,58)<br><br>**material** · 1 Kgs 6:36:<br>bsb `one row of trimmed cedar beams` [71,101)<br>cuvs `香柏木一层` [11,16)<br>tr `香柏木一層` [11,16)<br>rst `из ряда кедровых брусьев` [61,85) | 3 courses of stone, then 1 of cedar (1 Kgs 6:36). | `interp: true`<br>**en** The text does not give the inner court's size; the game uses the walk's.<br>**zh** 经文没有说内院的大小；游戏用 3D 场景的。<br>**ru** Размер внутреннего двора не указан; игра берёт его из 3D-сцены. |
| s4.2<br><sub>spec: s4.3 (s4.2 cut)</sub> | measure | **Two pillars of bronze** / **两根铜柱** / **Два медных столба**<br>**en** Tap each pillar's height and its measure around.<br>**zh** 点出每根柱子的高和围。<br>**ru** Коснитесь высоты столба и его окружности. | 1 Kgs 7:15 card<br>1 Kgs 7:13 chip<br>1 Kgs 7:14 chip<br>1 Kgs 7:16 chip<br>`refs:[{b:11,c:7,v:[15,15],role:'card'},{b:11,c:7,v:[13,13],role:'chip'},{b:11,c:7,v:[14,14],role:'chip'},{b:11,c:7,v:[16,16],role:'chip'}]` | **height** · 1 Kgs 7:15:<br>bsb `eighteen cubits high` [36,56)<br>cuvs `高十八肘` [10,14)<br>tr `高十八肘` [10,14)<br>rst `в восемнадцать локтей вышиною` [38,67)<br><br>**girth** · 1 Kgs 7:15:<br>bsb `twelve cubits in circumference` [61,91)<br>cuvs `围十二肘` [15,19)<br>tr `圍十二肘` [15,19)<br>rst `в двенадцать локтей` [78,97) | 18 high, 12 around (1 Kgs 7:15); capitals 5 (7:16). Readings: 35 (2 Chr 3:15), shown as a ghost. | `interp: false` |
| s4.3<br><sub>spec: s4.4</sub> | count | **Pomegranates on the capitals** / **柱顶上的石榴** / **Гранатовые яблоки на венцах**<br>**en** Tap how many pomegranates; they fill the rows one by one.<br>**zh** 点出石榴的数目，一个一个排满两行。<br>**ru** Коснитесь числа гранатовых яблок; они заполнят ряды одно за другим. | 1 Kgs 7:20 card<br>1 Kgs 7:18 chip<br>`refs:[{b:11,c:7,v:[20,20],role:'card'},{b:11,c:7,v:[18,18],role:'chip'}]` | **count** · 1 Kgs 7:20:<br>bsb `two hundred pomegranates` [97,121)<br>cuvs `二百` [25,27)<br>tr `二百` [25,27)<br>rst `двести гранатовых яблок` [111,134) | 200 (1 Kgs 7:20). Readings: 100 (2 Chr 3:16), text only. | `interp: true`<br>**en** The lily work and the network are shown in a simple form; the text does not describe them closely.<br>**zh** 百合花和网子只画成简单的样子；经文没有细说。<br>**ru** Лилии и сетка показаны упрощённо; текст их подробно не описывает. |
| s4.4<br><sub>spec: s4.5</sub> | place | **Jachin and Boaz** / **雅斤与波阿斯** / **Иахин и Воаз**<br>**en** Tap each pillar's side and name, then set them at the porch.<br>**zh** 点出每根柱子的位置和名字，再把它们立在廊前。<br>**ru** Коснитесь стороны и имени каждого столба и поставьте их у притвора. | 1 Kgs 7:21 card<br>2 Chr 3:17 chip<br>`refs:[{b:11,c:7,v:[21,21],role:'card'},{b:14,c:3,v:[17,17],role:'chip'}]` | **zone** · 1 Kgs 7:21:<br>bsb `to the south` [68,80)<br>cuvs `右边` [13,15)<br>tr `右邊` [13,15)<br>rst `на правой стороне` [51,68)<br><br>**who** · 1 Kgs 7:21:<br>bsb `Jachin` [90,96)<br>cuvs `雅斤` [22,24)<br>tr `雅斤` [22,24)<br>rst `Иахин` [83,88)<br><br>**zone** · 1 Kgs 7:21:<br>bsb `to the north` [113,125)<br>cuvs `左边` [25,27)<br>tr `左邊` [25,27)<br>rst `на левой стороне` [107,123)<br><br>**who** · 1 Kgs 7:21:<br>bsb `Boaz` [135,139)<br>cuvs `波阿斯` [34,37)<br>tr `波阿斯` [34,37)<br>rst `Воаз` [138,142) | Jachin south (right), Boaz north (left), at the porch (1 Kgs 7:21). The house opens east, so right = south. | `interp: true`<br>**en** The text does not say whether the pillars held up the porch or stood free; the game sets them free-standing, as the walk does.<br>**zh** 经文没有说柱子是承重还是独立的；游戏照 3D 场景，立为独立的柱子。<br>**ru** Текст не говорит, держали ли столбы кровлю притвора или стояли отдельно; игра, как и 3D-сцена, ставит их отдельно. |

**Named moment — Pillar scale · 柱有多高 · Высота столбов.** When both pillars stand, Solomon (a 4-cubit figure) walks to the foot of Jachin and stops. The camera tilts up the pillar in whole-texel steps from his head to the top of the capital — 18 + 5 cubits — then settles on the porch with both pillars in frame.

- **Sound:** Wind loop only; one `chime-lo` when the camera reaches the capital.
- **Reduced motion:** Solomon at the foot of Jachin, the full pillar and capital above him, Boaz across the porch.

**Learn — S4**

- **en** The inner court was built with three rows of dressed stone and one row of cedar beams (1 Kings 6:36). Huram of Tyre, a worker in bronze, cast two pillars, each eighteen cubits high and twelve around, with capitals five cubits high and two hundred pomegranates (7:13–20). He set them at the porch and named them Jachin and Boaz (7:21). 2 Chronicles 3:15–16 gives other numbers; see Readings.
- **zh** 内院是用凿成的石头三层、香柏木一层建成的（王上6:36）。推罗的铜匠户兰铸了两根铜柱，各高十八肘，围十二肘，柱顶高五肘，有石榴二百（7:13–20）。他把柱子立在殿廊前，起名叫雅斤和波阿斯（7:21）。历代志下3:15–16记的数字不同，见“不同的记载”。
- **ru** Внутренний двор построен из трёх рядов обтёсанного камня и ряда кедровых брусьев (3 Царств 6:36). Хирам из Тира, медник, отлил два столба, каждый в восемнадцать локтей вышиной и двенадцать в окружности, с венцами в пять локтей и двумястами гранатовыми яблоками (7:13–20). Он поставил их у притвора и дал им имена Иахин и Воаз (7:21). 2 Паралипоменон 3:15–16 даёт другие числа; см. «Разночтения».

### S5 — The Sea · 铜海 · Медное море

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| s5.1<br><sub>spec: s4.6</sub> | measure | **The Sea** / **铜海** / **Море**<br>**en** Tap its width from rim to rim, its height and its measure around.<br>**zh** 点出铜海的径、高和围。<br>**ru** Коснитесь его ширины от края до края, высоты и окружности. | 2 Chr 4:2 card<br>1 Kgs 7:23 chip<br>`refs:[{b:14,c:4,v:[2,2],role:'card'},{b:11,c:7,v:[23,23],role:'chip'}]` | **width** · 2 Chr 4:2:<br>bsb `ten cubits from rim to rim` [72,98)<br>cuvs `径十肘` [17,20)<br>tr `徑十肘` [17,20)<br>rst `десять локтей` [45,58)<br><br>**height** · 2 Chr 4:2:<br>bsb `five cubits in height` [100,121)<br>cuvs `高五肘` [13,16)<br>tr `高五肘` [13,16)<br>rst `в пять локтей` [83,96)<br><br>**girth** · 2 Chr 4:2:<br>bsb `thirty cubits in circumference` [127,157)<br>cuvs `围三十肘` [21,25)<br>tr `圍三十肘` [21,25)<br>rst `в тридцать локтей` [107,124) | 10 across, 5 high, 30 around (2 Chr 4:2 = 1 Kgs 7:23). Card from Chronicles because rst-yhwh 1 Kgs 7:23 prints «десять» for the girth (Q3). | `interp: true`<br>**en** The text does not describe the bowl's profile; the shape is the walk's.<br>**zh** 经文没有描述海的剖面；样子照 3D 场景。<br>**ru** Текст не описывает профиль чаши; форма — как в 3D-сцене. |
| s5.2<br><sub>spec: s4.7 + s4.8 (+ s4.9–s4.11 automatic)</sub> | orient | **Twelve oxen beneath it** / **十二只铜牛驮海** / **Двенадцать волов под ним**<br>**en** Tap each group of three and turn it to face its way, hindquarters inward.<br>**zh** 点出每三只牛，转向各自的方向，牛尾向内。<br>**ru** Коснитесь каждой тройки волов и поверните её в свою сторону, задами внутрь. | 1 Kgs 7:25 card<br>1 Kgs 7:39 chip<br>1 Kgs 7:27 chip<br>2 Chr 4:1 chip<br>`refs:[{b:11,c:7,v:[25,25],role:'card'},{b:11,c:7,v:[39,39],role:'chip'},{b:11,c:7,v:[27,27],role:'chip'},{b:14,c:4,v:[1,1],role:'chip'}]` | **count** · 1 Kgs 7:25:<br>bsb `twelve oxen` [17,28)<br>cuvs `十二只铜牛` [1,6)<br>tr `十二隻銅牛` [1,6)<br>rst `двенадцати волах` [14,30)<br><br>**facing** · 1 Kgs 7:25:<br>bsb `three facing north` [30,48)<br>cuvs `三只向北` [9,13)<br>tr `三隻向北` [9,13)<br>rst `три глядели к северу` [32,52)<br><br>**facing** · 1 Kgs 7:25:<br>bsb `three facing west` [50,67)<br>cuvs `三只向西` [14,18)<br>tr `三隻向西` [14,18)<br>rst `три глядели к западу` [54,74)<br><br>**facing** · 1 Kgs 7:25:<br>bsb `three facing south` [69,87)<br>cuvs `三只向南` [19,23)<br>tr `三隻向南` [19,23)<br>rst `три глядели к югу` [76,93)<br><br>**facing** · 1 Kgs 7:25:<br>bsb `three facing east` [93,110)<br>cuvs `三只向东` [24,28)<br>tr `三隻向東` [24,28)<br>rst `три глядели к востоку` [96,117) | 12 = 3 × 4 facings (1 Kgs 7:25). Sea set at the south-east (7:39). Ten stands 4 × 4 × 3, 5 + 5 (7:27, 7:39) and the bronze altar 20 × 20 × 10 (2 Chr 4:1) are placed automatically with chips. | `interp: true`<br>**en** The text gives no size or form for the oxen; the ones shown here are ours.<br>**zh** 经文没有给出铜牛的大小和形状；这里的大小和形状是我们定的。<br>**ru** Текст не даёт ни размера, ни облика волов; здесь то и другое выбрано нами.<br>**en** The approach to the bronze altar is not described in Kings or Chronicles; the game draws a ramp.<br>**zh** 列王纪和历代志都没有描述上铜坛的路；游戏画了一道斜坡。<br>**ru** Как всходили на медный жертвенник, ни Царств, ни Паралипоменон не описывают; игра рисует пологий подъём. |

**Named moment — Oxen turn · 铜牛转向 · Волы поворачиваются.** The twelve oxen turn into their four facings, three at a time, in quarter-turn snaps; when the last three face east the Sea settles onto their backs by one texel.

- **Sound:** `ox` once (low), then `stone` (muffled) per group of three; `chime-lo` + `chime-hi` as the Sea settles.
- **Reduced motion:** Top-down-ish view of the Sea on its twelve oxen, three to each side, beside the house at the south-east.

**Learn — S5**

- **en** The Sea was cast round, ten cubits from rim to rim, five high and thirty around (2 Chronicles 4:2; 1 Kings 7:23). It stood on twelve oxen, three facing each way, with their hindquarters toward the centre, and it was set on the south side, toward the south-east (1 Kings 7:25, 39).
- **zh** 铜海是铸成的，样式是圆的，径十肘，高五肘，围三十肘（代下4:2；王上7:23）。海在十二只铜牛上，三只向北，三只向西，三只向南，三只向东，牛尾都向内；海放在殿门的右旁，就是南边（王上7:25、39）。
- **ru** Море было литое, круглое, от края до края десять локтей, высотой пять и тридцать локтей в окружности (2 Паралипоменон 4:2). Оно стояло на двенадцати волах — по три в каждую сторону света, задами внутрь — и было поставлено на правой стороне храма, к юго-востоку (3 Царств 7:25, 39).

### S6 — The gold and the ark · 金器与约柜 · Золото и ковчег

| Quest | Action | Title · prompt (en / zh-Hans / ru) | Refs | Takes (bsb-yhwh / cuvs-yhwh / cuvs-yhwh-tr / rst-yhwh) → slot | Numbers checked · source | interp |
|---|---|---|---|---|---|---|
| s6.1<br><sub>spec: s5.2 (+ s5.1 automatic, s5.3 cut)</sub> | count | **Ten lampstands, five and five** / **十个灯台，左右各五** / **Десять светильников, пять и пять**<br>**en** Tap how many go on each side; they are set one by one before the inner sanctuary.<br>**zh** 点出每边几个，一个一个安在内殿前。<br>**ru** Коснитесь, сколько с каждой стороны; их поставят один за другим пред давиром. | 1 Kgs 7:49 card<br>1 Kgs 7:48 chip<br>`refs:[{b:11,c:7,v:[49,49],role:'card'},{b:11,c:7,v:[48,48],role:'chip'}]` | **count** · 1 Kgs 7:49:<br>bsb `five on the right side` [61,83)<br>cuvs `右边五个` [9,13)<br>tr `右邊五個` [9,13)<br>rst `пять по правую сторону` [16,38)<br><br>**count** · 1 Kgs 7:49:<br>bsb `five on the left` [88,104)<br>cuvs `左边五个` [14,18)<br>tr `左邊五個` [14,18)<br>rst `пять по левую сторону` [41,62) | 5 + 5 (1 Kgs 7:49). Golden altar and table placed automatically (7:48). | `interp: true`<br>**en** The text does not give the lampstands' size or form; the shape is ours.<br>**zh** 经文没有说灯台的尺寸和样式；样子是我们定的。<br>**ru** Размер и форма светильников не указаны; форма выбрана нами. |
| s6.2<br><sub>spec: s6.1 + s6.2</sub> | place | **The priests bring the ark to its place** / **祭司将约柜抬进内殿** / **Священники вносят ковчег на место его**<br>**en** Tap where the ark is set; the priests carry it in.<br>**zh** 点出约柜放在哪里；祭司把它抬进去。<br>**ru** Коснитесь места, где ставят ковчег; священники внесут его. | 1 Kgs 8:6 card<br>1 Kgs 8:1 chip<br>1 Kgs 8:8 chip<br>`refs:[{b:11,c:8,v:[6,6],role:'card'},{b:11,c:8,v:[1,1],role:'chip'},{b:11,c:8,v:[8,8],role:'chip'}]` | **zone** · 1 Kgs 8:6:<br>bsb `beneath the wings of the cherubim` [131,164)<br>cuvs `两个基路伯的翅膀底下` [21,31)<br>tr `兩個基路伯的翅膀底下` [21,31)<br>rst `под крылья херувимов` [86,106) | Zone: under the cherubim's wings. The camera stays in the main hall; only the pole ends are seen (8:8). | `interp: true`<br>**en** The inner room is not shown. The text says the ends of the poles could be seen from the Holy Place (1 Kings 8:8).<br>**zh** 内殿没有画出来。经文说，杠头在内殿前的圣所可以看见（列王纪上8:8）。<br>**ru** Давир не показан. В тексте сказано: головки шестов видны были из святилища (3 Царств 8:8). |
| s6.3<br><sub>spec: s7.1 + finish (replaced, per S4)</sub> | watch | **The priests come out** / **祭司出来** / **Священники выходят**<br>**en** Wait. Then read the last card.<br>**zh** 稍候，然后读最后一张经文卡。<br>**ru** Подождите и прочтите последнюю карточку. | 1 Kgs 8:10 card<br>1 Kgs 8:11 card<br>`refs:[{b:11,c:8,v:[10,10],role:'card'},{b:11,c:8,v:[11,11],role:'card'}]` | — (no take) | —. Held still frame, then the text-only final card, 1 Kgs 8:10–11 (below). | `interp: false` |

**Named moment — Procession · 抬约柜 · Шествие.** The priests carry the ark up from the court in step, poles on their shoulders, through the porch and the main hall to the inner sanctuary's doors; the camera stops in the main hall. They come back out without it. Then the held, silent, motionless frame (the court and the closed porch from outside, priests standing in the court), and the final card.

- **Sound:** `knock` at low `playbackRate` as a slow footstep rhythm for the procession; at the doors the steps stop. Silence from the still frame to the end of the final card.
- **Reduced motion:** The priests in the main hall with the ark at the inner sanctuary's doors; then the same still as the held frame.

**Learn — S6**

- **en** Solomon made the golden altar, the golden table and ten lampstands of pure gold, five on the right and five on the left in front of the inner sanctuary (1 Kings 7:48–49). Then the priests brought the ark of the covenant of Yahweh to its place under the wings of the cherubim; the ends of its poles could be seen from the Holy Place (8:6–8). There was nothing in the ark but the two stone tablets that Moses had placed there at Horeb (8:9).
- **zh** 所罗门造了金坛、金桌子和精金的灯台，右边五个，左边五个，在内殿前（王上7:48–49）。祭司将雅伟的约柜抬进内殿，放在基路伯的翅膀底下；杠头在内殿前的圣所可以看见（8:6–8）。约柜里惟有两块石版，是摩西在何烈山放进去的（8:9）。
- **ru** Соломон сделал золотой жертвенник, золотой стол и десять светильников из чистого золота — пять по правую и пять по левую сторону пред давиром (3 Царств 7:48–49). Священники внесли ковчег завета Яхве на место его, под крылья херувимов; концы шестов были видны из святилища (8:6–8). В ковчеге не было ничего, кроме двух каменных скрижалей, которые положил туда Моисей на Хориве (8:9).
### End of the game — Solomon's Temple

1. **s6.2** ends on the Procession; the priests come back out without the ark.
2. **s6.3 — held still frame (S4).** The court and the closed porch from outside, the priests standing in the court. No sound, no motion, 3 s. Nothing is added to the scene.
3. **Text-only final card: 1 Kgs 8:10–11** (text below), one card holding both verses. The rules are as for Exod 40:34. In cuvs-yhwh and cuvs-yhwh-tr, 8:11 carries a `<note:…>`; it renders as the reader renders footnotes (`tokenize`/`tokensToHtml`).
4. **Time-lapse finish (M2),** ending on *Walk inside the one you built* → `/temple.html`. Reduced motion: stills of the house, the gold, the pillars and the Sea.

The spec's s7.1 (Solomon's prayer, 8:27) and its 8:66 finish are **cut**: S4 says the game ends on the text-only card, and 8:22–66 come after 8:10–11 in the text. Solomon's prayer and 8:66 remain in the stage's Learn passage link.

---

## Readings for the temple (Learn, text only)

These are shown as text in the temple's Learn sheet, with their refs (S6). Only the pillar height also gets a drawn ghost: a wire outline at 35 beside the built 18. The porch and the pomegranates are text only. Each verse is shown as its edition prints it; our only words are the three labels below, which state what differs and stop.

### 1. The porch's height

**Label** — en: *Kings gives the porch's length and depth but not its height; Chronicles gives a height.* · zh: *列王纪记了廊子的长和阔，没有记高；历代志记了高度。* · ru: *Книга Царств даёт длину и ширину притвора, но не высоту; в Паралипоменон высота есть.*

**1 Kgs 6:3**

- `bsb-yhwh` The portico at the front of the main hall of the temple was twenty cubits long, extending across the width of the temple and projecting out ten cubits in front of the temple.
- `cuvs-yhwh` 殿前的廊子长二十肘，与殿的宽窄一样，阔十肘；
- `cuvs-yhwh-tr` 殿前的廊子長二十肘，與殿的寬窄一樣，闊十肘；
- `rst-yhwh` и притвор пред храмом в двадцать локтей длины, соответственно ширине храма, и в десять локтей ширины пред храмом.

**2 Chr 3:4**

- `bsb-yhwh` The portico at the front, extending across the width of the temple, was twenty cubits long and twenty cubits high. He overlaid the inside with pure gold.
- `cuvs-yhwh` 殿前的廊子长二十肘，与殿的宽窄一样，高一百二十肘；里面贴上精金。
- `cuvs-yhwh-tr` 殿前的廊子長二十肘，與殿的寬窄一樣，高一百二十肘；裏面貼上精金。
- `rst-yhwh` и притвор, который пред домом, длиною по ширине дома в двадцать локтей, а вышиною во сто двадцать. И обложил его внутри чистым золотом.

As printed: **bsb-yhwh** "twenty cubits high"; **cuvs-yhwh / cuvs-yhwh-tr** 「高一百二十肘」; **rst-yhwh** «вышиною во сто двадцать». The game builds the porch at 30, the house's height (s2.2, `interp`).

### 2. The pillars' height (18 vs 35)

**Label** — en: *Kings gives each pillar eighteen cubits; Chronicles gives thirty-five for the two together.* · zh: *列王纪说每根柱子高十八肘；历代志说高三十五肘。* · ru: *В Книге Царств каждый столб — восемнадцать локтей; в Паралипоменон — тридцать пять.*

**1 Kgs 7:15**

- `bsb-yhwh` He cast two pillars of bronze, each eighteen cubits high and twelve cubits in circumference.
- `cuvs-yhwh` 他制造两根铜柱，每根高十八肘，围十二肘。
- `cuvs-yhwh-tr` 他製造兩根銅柱，每根高十八肘，圍十二肘。
- `rst-yhwh` и сделал он два медных столба, каждый в восемнадцать локтей вышиною, и снурок в двенадцать локтей обнимал окружность того и другого столба;

**2 Chr 3:15**

- `bsb-yhwh` In front of the temple he made two pillars, which together were thirty-five cubits high, each with a capital on top measuring five cubits.
- `cuvs-yhwh` 在殿前造了两根柱子，高三十五肘；每柱顶高五肘。
- `cuvs-yhwh-tr` 在殿前造了兩根柱子，高三十五肘；每柱頂高五肘。
- `rst-yhwh` И сделал пред храмом два столба, длиною по тридцати пяти локтей, и капитель на верху каждого в пять локтей.

As printed: **bsb-yhwh** "together were thirty-five cubits high"; **cuvs-yhwh / -tr** 「高三十五肘」; **rst-yhwh** «длиною по тридцати пяти локтей». The game builds 18 (s4.2). The ghost at 35 is drawn only here.

### 3. The pomegranates (200 vs 100)

**Label** — en: *Kings counts two hundred pomegranates; Chronicles counts a hundred.* · zh: *列王纪记石榴二百；历代志记一百。* · ru: *В Книге Царств двести гранатовых яблок; в Паралипоменон — сто.*

**1 Kgs 7:20**

- `bsb-yhwh` On the capitals of both pillars, just above the rounded projection next to the network, were the two hundred pomegranates in rows encircling each capital.
- `cuvs-yhwh` 两柱顶的鼓肚上挨着网子，各有两行石榴环绕，两行共有二百。
- `cuvs-yhwh-tr` 兩柱頂的鼓肚上挨着網子，各有兩行石榴環繞，兩行共有二百。
- `rst-yhwh` и венцы на обоих столбах вверху, прямо над выпуклостью, которая подле сетки; и на другом венце, рядами кругом, двести гранатовых яблок.

**2 Chr 3:16**

- `bsb-yhwh` He made interwoven chains and put them on top of the pillars. He made a hundred pomegranates and fastened them into the chainwork.
- `cuvs-yhwh` 又照圣所内链子的样式做链子，安在柱顶上；又做一百石榴，安在链子上。
- `cuvs-yhwh-tr` 又照聖所內鏈子的樣式做鏈子，安在柱頂上；又做一百石榴，安在鏈子上。
- `rst-yhwh` И сделал цепочки, как во святилище, и положил на верху столбов, и сделал сто гранатовых яблок и положил на цепочки.

The game counts 200 (s4.3). Text only, no ghost.

---

## The final cards (text only)

These are copied from the edition files. Build them with `build-game-cards.mjs` like every other card, never from this page. They are shown only as described in the end-of-game steps above: after a held, silent, motionless frame, with nothing drawn, and with no words of ours beside them.

### Tabernacle — Exod 40:34

**Exod 40:34**

- `bsb-yhwh` Then the cloud covered the Tent of Meeting, and the glory of Yahweh filled the tabernacle.
- `cuvs-yhwh` 当时云彩遮盖会幕，雅伟的荣光就充满了帐幕。
- `cuvs-yhwh-tr` 當時雲彩遮蓋會幕，雅偉的榮光就充滿了帳幕。
- `rst-yhwh` И покрыло облако скинию собрания, и слава Яхве наполнила скинию;

### Temple — 1 Kgs 8:10–11

**1 Kgs 8:10**

- `bsb-yhwh` And when the priests came out of the Holy Place, the cloud filled the house of Yahweh
- `cuvs-yhwh` 祭司从圣所出来的时候，有云充满雅伟的殿；
- `cuvs-yhwh-tr` 祭司從聖所出來的時候，有雲充滿雅偉的殿；
- `rst-yhwh` Когда священники вышли из святилища, облако наполнило дом Яхве;

**1 Kgs 8:11**

- `bsb-yhwh` so that the priests could not stand there to minister because of the cloud. For the glory of Yahweh filled the house of Yahweh.
- `cuvs-yhwh` 甚至祭司不能站立供职，因为雅伟的荣光充满了<note: 原文有"雅伟的">殿。
- `cuvs-yhwh-tr` 甚至祭司不能站立供職，因為雅偉的榮光充滿了<note: 原文有"雅偉的">殿。
- `rst-yhwh` и не могли священники стоять на служении, по причине облака, ибо слава Яхве наполнила храм Яхве.

### Ark — the shut-door card, Gen 7:16 (a5.2)

**Gen 7:16**

- `bsb-yhwh` And they entered, the male and female of every living thing, as God had commanded Noah. Then Yahweh shut him in.
- `cuvs-yhwh` 凡有血肉进入方舟的，都是有公有母，正如神所吩咐挪亚的。雅伟就把他关在方舟里头。
- `cuvs-yhwh-tr` 凡有血肉進入方舟的，都是有公有母，正如神所吩咐挪亞的。雅偉就把他關在方舟裏頭。
- `rst-yhwh` и вошедшие к Ною в ковчег мужеский и женский пол всякой плоти вошли, как повелел ему Господь Бог. И затворил Яхве Бог за ним ковчег.

This card is shown in silence over the already-shut door (S3; moment *Hush*). No hand, figure, light or movement is drawn.

---

## The Q1 allow-list entry (rst-yhwh Gen 7:16)

This follows the critique's §D Q1: an allow-list row (`ref`, `edition`, `reviewer`, `date`) rather than a gap in the regex. It also carries `term`, `file`, `match` and `why`, so it drops into `scripts/lib/church-wording-allow.json` (`allow[]`) as well as into the games' own allow-list. `match` is the exact substring of the shipped verse.

```json
{
  "ref": "Gen 7:16",
  "edition": "rst-yhwh",
  "term": "Господь Бог / Саваоф",
  "file": "^public/data/games/ark\\.cards\\.json$",
  "match": "как повелел ему Господь Бог. И затворил Яхве Бог за ним ковчег",
  "why": "Scripture card, byte-equal to the shipped rst-yhwh verse; «Господь Бог» here renders Elohim, not the name, and the same verse names Яхве. Games ruling Q1 (2026-11-25). Ticket: check this verse's conversion with Words.",
  "reviewer": "lead (games-design-RULINGS.md, Q1)",
  "date": "2026-11-25"
}
```

Scope: this one card only. Gen 6:22 and 7:9, which have the same wording, are not used anywhere in the games.

---

## UI strings (games)

Codex owns these keys (`games/<id>/strings.ts` / `ui/strings.ts`), and they go through the church-wording test. zh-Hant comes from `hant()`; flags are in the next section.

| Key | en | zh-Hans | ru |
|---|---|---|---|

| `shelf` (shelf title) | Build it | 动手建造 | Построй сам |
| `take` (button) | Take | 取用 | Взять |
| `undo` (button) | Undo | 撤销 | Отменить |
| `showme` (button) | Show me | 给我看 | Показать |
| `assist` (button) | Assist | 辅助 | Помощь |
| `settings` (button) | Settings | 设置 | Настройки |
| `home` (button) | Home | 首页 | Главная |
| `cancel` (button) | Cancel | 取消 | Отмена |
| `continue` (button) | Continue | 继续 | Продолжить |
| `finished` (button / status) | Finished | 完工 | Готово |
| `ach.finished` (achievement) | Finished | 完工 | Готово |
| `ach.toTheCubit` (achievement) | To the cubit | 一肘不差 | До локтя |
| `chip.example` (chip) | example — the text names no kinds | 示例：经文没有说出种类 | пример — в тексте виды не названы |
| `finish.walk` (time-lapse end line) | Walk inside the one you built | 走进你建造的这一座 | Войти в постройку |
| `chip.chosen` (shared interp label, spec §6.4) | Your choice — the text does not say | 你的选择：经文没有记载 | Ваш выбор — в тексте не сказано |

Notes on the strings:
- **Take** is the Assist-mode / keyboard button that takes the focused phrase. When the player taps the verse, no button is needed.
- **Home** is the app's Home page (the back link). The camera's "frame this quest" button stays the ⌂ icon with the accessible name *Frame the quest / 回到本关视角 / К заданию*.
- **Finished** is used both as the status on the Home card and as the first achievement. The ru «Готово» is shorter than «Завершено» and fits the 44 pt button.
- **To the cubit** means the game was finished without Show me. In zh it is 一肘不差 ("not a cubit off"); in ru, «До локтя».
- None of these strings carries the divine name or any canon name. The canon names, if a string ever needs them, are 希伯来圣经 / Hebrew Bible / Еврейская Библия (spec §6.4 `hebrew`).

---

## zh-Hant: phrases that convert badly

I ran every zh-Hans string on this page (titles, prompts, interp notes, Learn notes, moment names, UI strings) through the app's converter, `opencc-js` `cn → tw`, as `build-zh-hant.mjs` does, and compared the result with `cuvs-yhwh-tr`. Scripture takes need no conversion; they are copied from `cuvs-yhwh-tr`. These are our own strings that come out wrong or differ from the card beside them:

| zh-Hans (ours) | OpenCC tw gives | The card / expected | Where | Fix suggested |
|---|---|---|---|---|
| 里外抹上松香 | 裡外抹上松香 | card prints **裏外** | a2.3 title, A2 Learn | **Visible mismatch on the same screen.** Add a phrase override 里外 → 裏外. More generally, 里 → 裡 throughout (哪里, 里头, 心里, 殿里, 约柜里, 内里) while the edition uses 裏. Pick one for games strings; 裏 is the suggestion, to match the cards. |
| 朱红色线 | **硃**紅色線 | card prints **朱**紅色 | T3 Learn | OpenCC turns 朱红 into 硃紅. Add an override 朱红 → 朱紅. |
| 捻的细麻 | 捻的細麻 | card prints **撚**的細麻 | T3 Learn | Add an override 捻的细麻 → 撚的細麻. |
| 金钩 | 金**鉤** | card prints 金**鈎** | t4.2 interp | Add an override 金钩 → 金鈎. |
| 说 (经文没有说…) | 說 | the edition uses 説 | most interp notes, the example chip | Variant only; both read correctly. No fix needed unless the reviewer wants the cards' 説. |
| “富富有余”, “不同的记载” | “富富有餘”, “不同的記載” | zh-Hant quotation style is 「」 | t1.2 and s2.2 interp, S4 Learn | The converter keeps curly quotes. Map “ ” → 「 」 for zh-Hant. |
| 设置 (Settings) | 設置 | Taiwan UI uses 設定 | UI `settings` | Override → 設定. |
| 撤销 (Undo) | 撤銷 | Taiwan UI usually 復原 | UI `undo` | Optional override → 復原. |

The following all convert cleanly: 灯台 → 燈臺 (matches the card), 十二只 → 十二隻, 法柜 → 法櫃, 透光处 → 透光處, 户兰 → 戶蘭, 雅伟 → 雅偉, 一肘不差, 动手建造 → 動手建造.

To avoid more 裡 and 著, I reworded some of our own text: 在经文中 rather than 在经文里, 沿长边 rather than 沿着长边, 叼回 rather than 叼着, 碰到 rather than 挨着.

---

## Where an edition's wording made a take hard

1. **Numerals written as figures — bsb-yhwh Gen 6:15:** "300 cubits long", "50 cubits wide", "30 cubits high".
   - This is the only verse in the three games where an edition uses digits. Every other number is a word, in all editions.
   - A pattern that looks for number words will miss these.
   - "30" is a prefix of "300". I therefore took "30 cubits high" with its unit and dimension word; "30 cubits" alone is still unique, but only because of the space.
2. **The same measure twice in one verse.** I disambiguated by taking the dimension word with the number:
   - bsb Exod 25:10 "a cubit and a half" (wide / high);
   - rst Exod 25:10 «полтора локтя» → «ширина ему…», «высота ему…»;
   - bsb Exod 27:1 "five cubits" (long / wide);
   - rst Exod 27:10 «двадцать» (posts / bases) → «столбов для них двадцать»;
   - cuvs Exod 27:10, where the posts 二十根 and the bases 二十个 are both 20 → took 二十根.
3. **Occurrence numbers were unavoidable** in three takes:
   - cuvs Gen 7:13 挪亚 (also in 挪亚的妻子);
   - bsb 1 Kgs 6:22 "gold" and rst «золотом», each twice;
   - rst Gen 8:20 «жертвенник», which is also a prefix of «жертвеннике» later in the verse. The build must match on the occurrence index, not on word boundaries alone.
4. **Russian inflection.** The tapped word is not the dictionary form, so a lemma match fails:
   - accusative: «Веселеила», «Аголиава» (Exod 36:2);
   - genitive: «десяти покрывал» (Exod 26:1), «пяти локтей» / «трех локтей» (Exod 27:1), «всякой пищи», «дерева гофер», «масличного дерева», «двух херувимов», «из трех рядов обтесанного камня»;
   - dative: «одиннадцати покрывалам» (Exod 26:8);
   - prepositional: «двенадцати волах» (1 Kgs 7:25), «деревах кедровых / кипарисовых» (1 Kgs 5:8, an archaic plural);
   - instrumental: «смолою» (Gen 6:14), «кедровыми / кипарисовыми досками» (1 Kgs 6:15), «золотом»;
   - in Readings: «по тридцати пяти локтей».
5. **A number with no unit beside it** (rst):
   - «пятьдесят» in Exod 27:18 (no «локтей»);
   - «шириною в двадцать» in 1 Kgs 6:2;
   - «вышиною во сто двадцать» in 2 Chr 3:4 (Readings).

   In cuvs, 1 Kgs 7:20 「两行共有二百」 has the number at the end with no noun, so the take is just 二百.
6. **The unit or dimension word sits away from the number** (rst):
   - 1 Kgs 7:15 «в восемнадцать локтей вышиною» (dimension after);
   - «снурок в двенадцать локтей обнимал окружность…» (the girth word comes five words later; I took only «в двенадцать локтей»);
   - 1 Kgs 6:3 «в десять локтей ширины» (rst calls the porch's depth its width).
7. **Order differs between editions,** so the taps come in a different order:
   - rst Exod 26:35 names the lampstand (south) before the table (north);
   - cuvs 2 Chr 4:2 gives the height (高五肘) before the diameter (径十肘).
8. **Counts with no numeral:**
   - Gen 6:16 decks: bsb "lower, middle, and upper decks" and rst «нижнее, второе и третье жилье» carry the count 3 only as three words, and «жилье» is singular; cuvs has 三层.
   - Gen 6:19: bsb "two of every living creature", but rst «по паре» (a pair, no numeral).
   - Gen 7:2: rst «по семи» does not say pairs (see Decisions).
9. **The editions describe different things at the same place:**
   - Gen 6:16: bsb "a roof … a cubit" (walls finished a cubit from the top), cuvs 透光处 … 一肘, rst «отверстие … в локоть». The `kind` take is a different object in each. The game builds one form for all and marks it interp.
   - Exod 26:14 outer covering: "fine leather" / 海狗皮 / «кож синих».
   - 1 Kgs 7:21 and 7:49: bsb "to the south / to the north"; cuvs and rst "right / left". The zone takes map right → south because the house faces east (spec §6.3).
10. **Scripture notes in the raw string:** cuvs and cuvs-tr Exod 25:17 (a chip), 1 Kgs 6:16 (not used) and 1 Kgs 8:11 (final card) contain `<note:…>` markup. Ranges count the markup. No take falls inside a note, and the 8:11 card renders its note as the reader does.
11. **2 Chr 3:15 (Readings):** bsb says the pillars "together were thirty-five cubits high", which the other editions do not have; rst says «длиною» (length), not height. The Readings show this as printed, without comment.

### Edition oddities found while copying (for the Q3 ticket, not used in any take)

- rst-yhwh Exod 27:14–15: «завесы в пятнадцать локтей **вышиною**». BSB and 和合本 give these fifteen cubits as a length, which is the sense of the passage. These verses are chips only.
- rst-yhwh 1 Kgs 7:23: «снурок в **десять** локтей» (already in Q3). This is why the Sea's card is 2 Chr 4:2.
- cuvs-yhwh 1 Kgs 8:66 「第八日」, where bsb-yhwh has "On the fifteenth day". This is a difference between the source texts, not a defect, and it is no longer used (cut with the 8:66 finish).
- rst-yhwh Gen 6:22, 7:9 and 7:16 print «Господь Бог» for Elohim. Only 7:16 is used, under the Q1 allow-list entry above.
