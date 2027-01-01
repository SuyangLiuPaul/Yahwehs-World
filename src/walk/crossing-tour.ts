// The crossing of the sea, Exodus 14, in seven stops. Metres (crossing-plan.ts); y is the height above the sea's own level. `note` says on
// the card what is written and what is not; it stands under the verse while the stop is held.
import type { Stop } from './tour.ts';
export interface CrossingStop extends Stop { note: { en: string; zh: string; ru: string } }

export const CROSSING_TOUR: CrossingStop[] = [
  {
    x: -262, z: -30, y: 21, at: { x: -150, z: 30 }, atY: 20, ask: { x: -146, y: 24, z: 60 }, travel: 0, dwell: 9,
    en: 'The camp by the sea — Pharaoh would say the wilderness had boxed them in', zh: '海边的营 — 法老必说，旷野把他们困住了', ru: 'Стан у моря — фараон скажет, что пустыня заперла их',
    ref: '出 14:2–3、9 · Ex 14:2–3, 9',
    note: { en: 'Written: a camp by the sea, near Pi-hahiroth. Which sea this was, and which place, is debated; no real shore is copied here.', zh: '经文写明：靠近海边、比哈希录前安营。究竟是哪一片海、哪一处地方，至今仍有争议；这里没有照任何一处海岸画。', ru: 'Написано: стан у моря, при Пи-Гахирофе. Какое это море и какое место — спорно; ни один настоящий берег здесь не повторён.' },
  },
  {
    x: -172, z: 2, y: 3.9, at: { x: -292, z: 4 }, atY: 34, travel: 2.2, dwell: 9, cut: true,
    en: 'The pillar between the two camps — it had moved from before them to behind them', zh: '两营中间的云柱 — 从他们前边转到后边立住', ru: 'Столп между двумя станами — он перешёл и стал позади них',
    ref: '出 14:19–20 · Ex 14:19–20',
    note: { en: 'Only cloud and fire are shown. The angel of God is told by the verse and not drawn. How tall the pillar was is not written.', zh: '这里只画云和火。神的使者由经文来讲，不画出来。柱有多高，经文没有写。', ru: 'Показаны только облако и огонь. Об Ангеле Божием говорит стих, здесь он не изображён. Высота столпа не названа.' },
  },
  {
    x: -140, z: 3.4, y: 6.4, at: { x: -112, z: 2 }, atY: 0, ask: { x: -128.5, y: 3.6, z: 7.2 }, travel: 2.2, dwell: 9, cut: true,
    en: 'The staff over the sea — a strong east wind drove the water back all night', zh: '向海伸杖 — 大东风使海水一夜退去', ru: 'Жезл над морем — сильный восточный ветер гнал воду всю ночь',
    ref: '出 14:16、21 · Ex 14:16, 21',
    note: { en: 'Written: Moses’ hand and staff, the strong east wind, all that night. How wide the way was is not written; we made it narrow, to see both sides.', zh: '经文写明：摩西举手伸杖，大东风，一夜。路有多宽，经文没有写；这里画得窄，好看见两边。', ru: 'Написано: рука и жезл Моисея, сильный восточный ветер, вся ночь. Ширина пути не названа; здесь он узкий, чтобы видеть обе стороны.' },
  },
  {
    x: -32, z: -3.6, y: -15.9, at: { x: 10, z: 0 }, atY: -9, ask: { x: 2, y: -9, z: 11.2 }, travel: 9, dwell: 10, via: [{ x: -124, z: 1 }, { x: -96, z: -1.2 }],
    en: 'The way through the sea — the water a wall on their right and on their left', zh: '海中的干地 — 水在他们的左右作了墙垣', ru: 'Путь среди моря — вода стояла стеной справа и слева',
    ref: '出 14:22 · Ex 14:22',
    note: { en: 'Written: dry ground, and walls of water on both sides. How high they stood is not written; “piled up” is the word of the song (15:8).', zh: '经文写明：干地，水在左右作了墙垣。水立得多高，经文没有写；歌里说水“聚起成堆”（15:8）。', ru: 'Написано: суша, а вода — стеной с обеих сторон. Высота воды не названа; в песне сказано, что она стала, как стена (15:8).' },
  },
  {
    x: 72, z: -2, y: -7.8, at: { x: -10, z: 0 }, atY: -5, ask: { x: 34, y: -9, z: -11 }, travel: 9, dwell: 9, via: [{ x: 10, z: -3.4 }],
    en: 'The fire behind them — it lit up the night, and neither camp went near the other', zh: '后边的火柱 — 一边黑暗，一边发光，终夜两下不得相近', ru: 'Огонь позади — он освещал ночь, и станы не сблизились',
    ref: '出 13:21；14:20 · Ex 13:21; 14:20',
    note: { en: 'About six hundred thousand men on foot went out, besides women and children (12:37). Here some two hundred people stand for them all.', zh: '出来的，步行的男人约有六十万，还有妇人孩子（12:37）。这里约两百人代表全体。', ru: 'Вышло до шестисот тысяч пеших мужчин, кроме детей (12:37). Здесь около двухсот человек представляют всех.' },
  },
  {
    x: 42, z: -3, y: -14.6, at: { x: 104, z: 1 }, atY: -2, ask: { x: 128, y: 3, z: 0 }, travel: 2.2, dwell: 9, cut: true,
    en: 'Up the far shore — they had walked through the sea on dry ground', zh: '上到对岸 — 他们在海中走了干地', ru: 'Выход на другой берег — они прошли по суше среди моря',
    ref: '出 14:24、29 · Ex 14:24, 29',
    note: { en: 'The morning watch is the last of the night, before sunrise (14:24). The far shore is not described.', zh: '晨更是天亮以前、夜里最后的一更（14:24）。对岸是什么样子，经文没有写。', ru: 'Утренняя стража — последняя часть ночи, перед восходом (14:24). Другой берег не описан.' },
  },
  {
    x: 168, z: 9, y: 6.4, at: { x: 80, z: -8 }, atY: 1, ask: { x: 96, y: 0, z: 0 }, travel: 2.2, dwell: 10, cut: true,
    en: 'The sea at daybreak — the water had gone back to its place', zh: '天亮时的海 — 海水仍旧复原', ru: 'Море на рассвете — вода вернулась на своё место',
    ref: '出 14:27、30–31 · Ex 14:27, 30–31',
    note: { en: 'What became of the Egyptians is told by the words (14:27–28, 30) and not drawn. Where the pillar stood that morning is not written.', zh: '埃及人的结局由经文来讲（14:27–28、30），这里不画。那天早晨云柱在哪里，经文没有写。', ru: 'О том, что стало с египтянами, говорят сами слова (14:27–28, 30); здесь это не показано. Где стоял столп в то утро, не сказано.' },
  },
];
