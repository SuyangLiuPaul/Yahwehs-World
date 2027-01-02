import type { Stop } from './tour.ts';

type Words = { en: string; zh: string; ru: string };
export interface LakeStop extends Stop { ru: string; note: Words }
// Fragments from BSB, Union and Synodal, in that order. The two net passages describe different occasions.
const note = (en: string, zh: string, ru: string): Words => ({
  en: en + ' We do not draw Jesus.', zh, ru: ru + ' Иисуса мы не изображаем.',
});
export const CAPERNAUM_TOUR: LakeStop[] = [
  {
    x: -13, y: 16.5, z: -49, at: { x: 0, z: 3 }, atY: 1, travel: 0, dwell: 11,
    en: 'Capernaum — a village by the lake', zh: '迦百农 — 湖边的村庄', ru: 'Капернаум — селение у озера',
    ref: '太 4:13 · Matt 4:13',
    note: note('“he went and lived in Capernaum, which is by the sea”. Excavators found basalt houses. We imagine the lanes at dawn.', '“往迦百农去，就住在那里。那地方靠海”。这里出土了玄武岩砌的房屋。清晨的街道是推想的。这里不画耶稣。', '«пришел и поселился в Капернауме приморском». Раскопаны дома из базальта. Так мы представили улицы на рассвете.'),
  },
  {
    x: -11.6, y: 2.45, z: 11.63, at: { x: -4.9, z: 16.8 }, atY: .45, travel: 2, cut: true, dwell: 12,
    en: 'The harbour — boats at the water’s edge', zh: '港湾 — 湖边停着船', ru: 'Пристань — лодки у воды',
    ref: '路 5:2 · Luke 5:2',
    note: note('“He saw two boats at the edge of the lake”. A hull found near Ginosar in 1986 measures about 8.2 × 2.3 m. We supplied the rigging.', '“他见有两只船湾在湖边”。1986 年在吉诺萨附近发现的船身约长 8.2 米、宽 2.3 米。帆索是推想的。这里不画耶稣。', '«увидел Он две лодки, стоящие на озере». У Гиносара в 1986 году нашли корпус около 8,2 × 2,3 м. Снасти показаны предположительно.'),
  },
  {
    x: -9.3, y: 1.52, z: 5.8, at: { x: -6, z: 10 }, atY: .88, cut: true, travel: 2, dwell: 12,
    en: 'The nets — washing and mending', zh: '渔网 — 洗网和补网', ru: 'Сети — промывка и починка',
    ref: '路 5:2；可 1:19 · Luke 5:2, Mark 1:19',
    note: note('Luke says “washing their nets”, Mark “mending their nets”. Net weights survive. The drying frame is our guess.', '路加写“洗网”，马可写“在船上补网”。考古发现了网坠。晒网的木架是推想的。这里不画耶稣。', 'У Луки «вымывали сети», у Марка «починивающих сети». Найдены грузила. Раму для сушки мы представили сами.'),
  },
  {
    x: 2.35, y: 1.75, z: 8.9, at: { x: 6.1, z: 4.2 }, atY: 1.17, cut: true, travel: 2, dwell: 11,
    en: 'The road — Levi at the tax office', zh: '路旁 — 利未坐在税关上', ru: 'Дорога — Левий у сбора пошлин',
    ref: '可 2:14 · Mark 2:14',
    note: note('Jesus said to Levi, “Follow me”. Coins have been found here. Where the tax office stood is unknown.', '耶稣对利未说：“你跟从我来。”这里出土过古钱。税关设在路旁何处，只能推想。这里不画耶稣。', 'Слова Иисуса Левию — «следуй за Мною». Здесь нашли монеты. Где собирали пошлины, неизвестно.'),
  },
  {
    x: -4.9, y: 7.8, z: 5.4, at: { x: .3, z: -4.1 }, atY: 2.3, ask: { x: .1, y: 3.34, z: -5.8 }, cut: true, travel: 2, dwell: 13,
    en: 'The courtyard — a way through the roof', zh: '院子 — 拆通了房顶', ru: 'Двор — отверстие в крыше',
    ref: '可 2:4 · Mark 2:4',
    note: note('“they uncovered the roof”. Courtyards survive. Perhaps they dug through mud and pulled reeds from between the beams.', '“拆了房顶”。发掘见到房屋围着院子。也许他们挖开泥层，抽去梁间的芦苇。这里不画耶稣。', '«раскрыли кровлю дома». Раскопаны дворы. Возможно, между балками сняли слой глины и вынули тростник.'),
  },
  {
    x: 14.55, y: 1.68, z: -6.96, at: { x: 15.6, z: -14.2 }, atY: 1.7, cut: true, travel: 2, dwell: 13, zone: 'hall',
    en: 'The synagogue — a centurion built it', zh: '会堂 — 百夫长为百姓建造', ru: 'Синагога — её построил сотник',
    ref: '路 7:5 · Luke 7:5',
    note: note('“has built our synagogue.” The excavated white limestone synagogue is later. This first-century basalt hall is conjecture.', '“给我们建造会堂。”今天所见出土的白色石灰岩会堂建于后世。这座一世纪的玄武岩厅堂是推想的。这里不画耶稣。', '«построил нам синагогу». Раскопанная синагога из белого известняка более поздняя. Базальтовый зал I века — догадка.'),
  },
  {
    x: -7.1, y: 2.42, z: 3.18, at: { x: -10.8, z: -1.45 }, atY: .97, cut: true, travel: 2, dwell: 11,
    en: 'Oil and grain — two uses for basalt', zh: '油和粮食 — 玄武岩的两种用途', ru: 'Масло и зерно — два применения базальта',
    ref: '太 18:6 · Matt 18:6',
    note: note('Jesus speaks of “a large millstone”. Basalt grinding stones were found here. We put an olive press beside the mill.', '耶稣提到“大磨石”。这里出土了玄武岩磨石。把榨橄榄油的压榨机放在磨旁，是我们的推想。这里不画耶稣。', 'В словах Иисуса есть «мельничный жернов». Здесь нашли базальтовые жернова. Масличный пресс мы условно поставили рядом.'),
  },
  {
    x: -9.6, y: 1.84, z: 57.63, at: { x: -15, z: 67 }, atY: 1.24, cut: true, travel: 2, dwell: 13,
    en: 'Evening — across to the other side', zh: '傍晚 — 渡到那边去', ru: 'Вечер — на другой берег',
    ref: '可 4:35 · Mark 4:35',
    note: note('“Let us cross to the other side.” The Ginosar hull gives us the scale. No find identifies their boat or their course.', '“我们渡到那边去吧。”船的大小参考了出土的古船。没有证据指明是哪条船，航线也是推想的。这里不画耶稣。', '«переправимся на ту сторону». Размеры взяты с лодки из Гиносара. Находки не указывают ни лодку учеников, ни путь.'),
  },
];
