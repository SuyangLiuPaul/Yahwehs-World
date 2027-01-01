import type { Stop } from './tour.ts';

type Words = { en: string; zh: string; ru: string };
export interface RidgeStop extends Stop { ru: string; note: Words }
// Fragments word for word from BSB (Yahweh), the Union Version and the Synodal, in that order. Six stops in the days of Ruth and David, two in the first century.
export const BETHLEHEM_TOUR: RidgeStop[] = [
  {
    x: 3.5, y: 10.4, z: 14.5, at: { x: 40, z: -3 }, atY: -2.5, travel: 0, dwell: 12,
    en: 'The ridge — fields, wilderness and Moab', zh: '山脊 — 田地、旷野和摩押', ru: 'Хребет — поля, пустыня и Моав',
    ref: '得 1:22；弥 5:2 · Ruth 1:22, Micah 5:2',
    note: { en: '“Bethlehem Ephrathah, who are small among the clans of Judah”. It is barley harvest, in the days of Ruth. East lies the wilderness, and beyond it Moab.', zh: '“伯利恒、以法他啊！你在犹大诸城中为小”。这是路得的日子，正割大麦。东边是旷野，再过去是摩押。', ru: '«Вифлеем-Ефрафа, мал ли ты между тысячами Иудиными?» Дни Руфи, жатва ячменя. К востоку пустыня, за ней Моав.' },
  },
  {
    x: 96.5, y: -7.5, z: -5, at: { x: 85.5, z: -12.6 }, atY: -8.9, travel: 2, cut: true, dwell: 12,
    en: 'The barley field — reapers and gleaners', zh: '大麦田 — 收割的人和拾穗的人', ru: 'Ячменное поле — жнецы и собирающие колосья',
    ref: '得 2:3 · Ruth 2:3',
    note: { en: 'In the days of Ruth: she “gleaned after the harvesters”. The law left fallen ears to the poor (Leviticus 19:9–10). Where Boaz’s field lay is not known.', zh: '路得的日子：她“来到田间，在收割的人身后拾取麦穗”。律法把落下的麦穗留给穷人（利 19:9-10）。波阿斯的田在哪里，今天不知道。', ru: 'Дни Руфи: она «подбирала в поле колосья позади жнецов». Закон оставлял их бедным (Лев 19:9–10). Где было поле Вооза, неизвестно.' },
  },
  {
    x: 78.6, y: -6.1, z: 45.2, at: { x: 76, z: 35.2 }, atY: -7.2, travel: 2, cut: true, dwell: 12,
    en: 'The threshing floor — winnowing at evening', zh: '禾场 — 傍晚扬场', ru: 'Гумно — веяние вечером',
    ref: '得 3:2 · Ruth 3:2',
    note: { en: 'In the days of Ruth: “tonight he is winnowing barley on the threshing floor”. The wind takes the chaff; the grain falls in a heap. The place is our guess.', zh: '路得的日子：“他今夜在场上簸大麦”。风把糠秕吹走，麦粒落成一堆。禾场的位置是推想的。', ru: 'Дни Руфи: «он в эту ночь веет на гумне ячмень». Ветер уносит мякину, зерно падает в кучу. Место показано предположительно.' },
  },
  {
    x: 25.2, y: 1.95, z: -1.1, at: { x: 17.9, z: -5.4 }, atY: 1.15, travel: 2, cut: true, dwell: 12,
    en: 'The gate — ten elders on the bench', zh: '城门 — 十位长老坐着', ru: 'Ворота — десять старейшин',
    ref: '得 4:1-2 · Ruth 4:1-2',
    note: { en: 'In the days of Ruth: “Boaz went to the gate and sat down there”, and he had ten elders sit with him. Gates with benches have been dug elsewhere in the land.', zh: '路得的日子：“波阿斯到了城门”，坐下来，又请了十位长老同坐。带长凳的城门，在这地别处曾经出土。', ru: 'Дни Руфи: «Вооз вышел к воротам и сидел там», с ним десять старейшин. Ворота со скамьями найдены в других местах страны.' },
  },
  {
    x: 28.6, y: 1.9, z: 13.3, at: { x: 22.8, z: 8.0 }, atY: 0.95, travel: 2, cut: true, dwell: 12,
    en: 'The well — near the gate', zh: '水井 — 在城门旁', ru: 'Колодезь — у ворот',
    ref: '撒下 23:15 · 2 Samuel 23:15',
    note: { en: 'The days of David: he longed for “a drink of water from the well near the gate of Bethlehem”. Which well it was is no longer certain.', zh: '大卫的日子：他渴想“伯利恒城门旁”井里的水。究竟是哪一口井，今天已不能确定。', ru: 'Дни Давида: он захотел напиться «водою из колодезя Вифлеемского, что у ворот». Какой это колодезь, теперь точно не известно.' },
  },
  {
    x: 46.4, y: 0.35, z: -52.6, at: { x: 40.2, z: -44.6 }, atY: -1.75, travel: 2, cut: true, dwell: 12,
    en: 'Jesse’s sheep — the youngest with them', zh: '耶西的羊 — 最小的儿子看着羊', ru: 'Овцы Иессея — с ними младший сын',
    ref: '撒上 16:11 · 1 Samuel 16:11',
    note: { en: 'The days of David. “There is still the youngest”, said Jesse, and he was with the sheep. Samuel had him fetched, and anointed him.', zh: '大卫的日子：耶西说，“还有个小的，现在放羊”。撒母耳打发人去叫他来，用膏油膏了他。', ru: 'Дни Давида: «есть еще меньший; он пасет овец», сказал Иессей. Самуил послал за ним и помазал его.' },
  },
  {
    x: 115.6, y: -9.0, z: 28.6, at: { x: 109.6, z: 19.4 }, atY: -10.2, travel: 2, cut: true, dwell: 13,
    en: 'The fields by night — a thousand years later', zh: '夜间的野地 — 约一千年以后', ru: 'Поля ночью — около тысячи лет спустя',
    ref: '路 2:8-9 · Luke 2:8-9',
    note: { en: 'The first century: shepherds “keeping watch over their flocks by night”. Luke tells of an angel, and of the glory that shone around them. We leave that to his words.', zh: '第一世纪：伯利恒的野地里“有牧羊的人”，夜间看守羊群。路加记载有使者来，荣光四面照着他们。这些只用经文来讲，不画出来。', ru: 'I век: пастухи «содержали ночную стражу у стада своего». Лука говорит об Ангеле и о славе, осиявшей их. Это мы оставляем его словам.' },
  },
  {
    x: -11.7, y: 1.72, z: 5.65, at: { x: -8.9, z: 9.4 }, atY: 0.9, travel: 2, cut: true, dwell: 15, zone: 'house',
    en: 'The house — a manger in the lower room', zh: '房屋 — 下层屋里的马槽', ru: 'Дом — ясли в нижней комнате',
    ref: '路 2:7 · Luke 2:7',
    note: { en: 'The first century: “laid him in a manger, because there was no room for them in the inn”. We do not draw the child. “Inn” may also mean guest room. Scripture names no cave, no date, no number of wise men.', zh: '第一世纪：她把儿子“用布包起来”，放在马槽里，因为客店里没有地方。这里不画那孩子。“客店”也可解作客房。经文没有提到山洞、日期，也没有说博士有几位。', ru: 'I век: «положила Его в ясли, потому что не было им места в гостинице». Младенца мы не изображаем. «Гостиница» может значить и комнату для гостей. Писание не называет ни пещеры, ни дня, ни числа волхвов.' },
  },
];
