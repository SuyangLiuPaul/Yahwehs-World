// Babylon in the days of the exiles (2 Kings 24–25; Jeremiah 29; Psalm 137; Daniel 1–6), in eight stops. Metres; +x east, −z north; y is the height
// above the paving of the way. `note` says on the card what is written, what was dug up and what is ours; words in quotation marks are the repo's own
// Bible texts, word for word (tests/gallery/walk-babylon.test.ts reads them).
import type { Stop } from './tour.ts';
export interface BabylonStop extends Stop { note: { en: string; zh: string; ru: string } }

export const BABYLON_TOUR: BabylonStop[] = [
  {
    x: 6.4, z: -74, y: 3.3, at: { x: -0.5, z: 0 }, atY: 7.6, travel: 0, dwell: 9,
    en: 'The way to the gate — captives of Judah are brought into Babylon', zh: '通往城门的大道 — 犹大被掳的人进入巴比伦', ru: 'Дорога к воротам — пленников из Иудеи ведут в Вавилон',
    ref: '王下 24:14–16 · 2 Kgs 24:14–16',
    note: { en: 'Written: “ten thousand captives in all”, with the craftsmen and metalsmiths. Dug up: this way, its paving and the lions on its walls. By which road they came in is not written.', zh: '经文写明：“共一万人，连一切木匠、铁匠都掳了去”。发掘所得：这条大道、铺路的石板、墙上的狮子。他们从哪条路进城，经文没有写。', ru: 'Написано: «десять тысяч было переселенных», плотники и кузнецы. Раскопаны дорога, её плиты и львы на стенах. Какой дорогой они вошли, не сказано.' },
  },
  {
    x: 6.1, z: -15.5, y: 1.8, ask: { x: 0, y: 8, z: 0 }, at: { x: -3.4, z: -1.4 }, atY: 5.4, travel: 2.2, dwell: 8.5, cut: true,
    en: 'The great gate — bulls and dragons in blue glazed brick', zh: '大城门 — 蓝色琉璃砖上的公牛和龙', ru: 'Большие ворота — быки и драконы на синем глазурованном кирпиче',
    ref: '但 4:30 · Dan 4:30',
    note: { en: '“Is this not Babylon the Great, which I myself have built…?” The gate and its beasts were dug up in 1899–1917; its height is estimated. The beasts were signs of Babylon’s gods: “her idols are broken in pieces” (Jer 50:2).', zh: '“这大巴比伦不是我用大能大力建为京都……吗？”城门和其上的兽是 1899–1917 年发掘出来的，高度是估计的。这些兽原是巴比伦神明的记号；“她的偶像都惊惶”（耶 50:2）。', ru: '«Это ли не величественный Вавилон…» Ворота и звери раскопаны в 1899–1917 годах, высота — оценка. Звери были знаками богов Вавилона; о них сказано: «идолы его сокрушены» (Иер 50:2).' },
  },
  {
    x: -116.4, z: 83.6, y: 1.8, ask: { x: -120.6, y: 1, z: 91 }, at: { x: -121.0, z: 93 }, atY: 2.0, travel: 2.2, dwell: 8.5, cut: true,
    en: 'The king’s court — four young men ask for vegetables and water', zh: '王宫的院子 — 四个少年人只求素菜和白水', ru: 'Двор царя — четверо отроков просят овощей и воды',
    ref: '但 1:3–20 · Dan 1:3–20',
    note: { en: 'Written: “Let us be given only vegetables to eat and water to drink” (1:12). The court and this glazed front were dug up; where they lived and ate is not written.', zh: '经文写明：“试试仆人们十天，给我们素菜吃，白水喝”（1:12）。院子和这面琉璃墙是发掘所得；他们住在哪里、在哪里吃饭，经文没有写。', ru: 'Написано: «в течение десяти дней; пусть дают нам в пищу овощи и воду для питья» (1:12). Двор и эта стена раскопаны; где отроки жили и ели, не сказано.' },
  },
  {
    x: 43.0, z: -242.8, y: 2.2, ask: { x: 47.3, y: 1.9, z: -237.2 }, at: { x: 42.2, z: -233 }, atY: 1.7, travel: 2.2, dwell: 10, cut: true,
    en: 'By the rivers of Babylon — the harps are hung on the willows', zh: '巴比伦的河边 — 琴挂在柳树上', ru: 'При реках Вавилона — арфы повешены на вербах',
    ref: '诗 137:1–2 · Ps 137:1–2',
    note: { en: '“By the rivers of Babylon we sat and wept when we remembered Zion.” Which stream it was is not written; canals ran all round the city. The tree may be the poplar of the Euphrates.', zh: '“我们曾在巴比伦的河边坐下，一追想锡安就哭了。”究竟是哪一条河，经文没有写；城外到处是水渠。这里的“柳树”也可能是幼发拉底河边的另一种树，叶子像柳叶。', ru: '«Там сидели мы и плакали, когда вспоминали о Сионе». Какая это была река, не сказано: каналы шли вокруг всего города. «Верба», возможно, — евфратский тополь.' },
  },
  {
    x: 41.5, z: -261.5, y: 3.0, ask: { x: 40, y: 1, z: -285.8 }, at: { x: 38.6, z: -282 }, atY: 1.1, travel: 2.2, dwell: 9, cut: true,
    en: 'Houses and gardens — the exiles build, plant and stay', zh: '房屋和田园 — 被掳的人盖造、栽种、住下来', ru: 'Дома и сады — переселенцы строят, сажают и остаются жить',
    ref: '耶 29:5–7 · Jer 29:5–7',
    note: { en: '“Build houses and settle down. Plant gardens and eat their produce.” Some lived at Tel-abib by the River Kebar (Ezek 3:15). These houses are ours; where the rest lived is not told.', zh: '“你们要盖造房屋，住在其中；栽种田园，吃其中所产的”。有人住在迦巴鲁河边的提勒亚毕（结 3:15）。这些房屋是我们画的；其余的人住在哪里，经文没有说。', ru: '«Стройте домы и живите в них, и разводите сады и ешьте плоды их». Часть жила в Тел-Авиве при реке Ховаре (Иез 3:15). Эти дома — наши; где жили другие, не сказано.' },
  },
  {
    x: 260, z: -283.5, y: 5.2, ask: { x: 284.4, y: 1.5, z: -301 }, at: { x: 291, z: -306 }, atY: 1.6, travel: 2.2, dwell: 9.5, cut: true,
    en: 'The plain of Dura — all fall down, and three men stand', zh: '杜拉平原 — 众人都俯伏，三个人站着', ru: 'Поле Деир — все пали, а трое стоят',
    ref: '但 3:1、7、12、18 · Dan 3:1, 7, 12, 18',
    note: { en: '“we will not serve your gods or worship the golden statue” (3:18). It was sixty cubits high and six wide (3:1). We do not draw it: the crowd bows toward a place outside the picture. Where Dura was is not known.', zh: '“我们决不事奉你的神，也不敬拜你所立的金像”（3:18）。像高六十肘，宽六肘（3:1）。这里不画那像：众人所拜的地方在画面之外。杜拉在哪里，今天不知道。', ru: '«Богам твоим служить не будем» (3:18). Истукан был в шестьдесят локтей вышины и шесть ширины (3:1). Мы его не рисуем: толпа кланяется тому, что за краем картины. Где был Деир, неизвестно.' },
  },
  {
    x: -110.6, z: 113.8, y: 1.85, ask: { x: -114.4, y: 1.6, z: 120.9 }, at: { x: -115.6, z: 122.4 }, atY: 2.2, travel: 2.2, dwell: 10, cut: true,
    en: 'The plaster of the wall — the lampstand after Belshazzar’s feast', zh: '粉墙 — 伯沙撒筵席之后的灯台', ru: 'Извёстка стены — светильник после пира Валтасара',
    ref: '但 5:5、25 · Dan 5:5, 25',
    note: { en: 'The words were “MENE, MENE, TEKEL, PARSIN” (5:25). What the writing looked like is not told, so the wall is left bare. This hall was dug up, its walls white; that the feast was in it is the excavator’s guess.', zh: '所写的是“弥尼，弥尼，提客勒，乌法珥新”（5:25）。字是什么样子，经文没有说，所以墙上不画。这大殿是发掘所得，墙是白的；筵席设在这里，是发掘者的推想。', ru: 'Начертано было: «мене, мене, текел, упарсин» (5:25). Вид письма не описан, поэтому стена пуста. Зал раскопан, стены его белые; что пир был здесь — догадка археолога.' },
  },
  {
    x: 57.1, z: 206.3, y: 5.0, ask: { x: 50.2, y: 5.1, z: 209 }, at: { x: 50.4, z: 209.2 }, atY: 4.7, travel: 2.2, dwell: 10, cut: true,
    en: 'The upper room — Daniel’s windows are open toward Jerusalem', zh: '楼上的房间 — 但以理的窗户开向耶路撒冷', ru: 'Горница — окна Даниила открыты к Иерусалиму',
    ref: '但 6:10 · Dan 6:10',
    note: { en: '“three times a day he got down on his knees, prayed, and gave thanks to his God, just as he had done before.” Jerusalem lies west, some 870 km away. The house itself is ours.', zh: '“一日三次，双膝跪在他神面前，祷告感谢，与素常一样。”耶路撒冷在西边，约 870 公里外。房屋的样子是我们定的。', ru: '«Он три раза в день преклонял колени, и молился своему Богу, и славословил Его, как это делал он и прежде того». Иерусалим — на западе, около 870 км. Сам дом — наш.' },
  },
];
