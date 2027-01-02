import type { Stop } from './tour.ts';

type Words = { en: string; zh: string; ru: string };
export interface EgyptStop extends Stop { ru: string; note: Words }
// Fragments word for word from BSB (Yahweh), the Union Version and the Synodal, in that order. Four stops in the years of plenty, two in the famine, one after it.
export const EGYPT_TOUR: EgyptStop[] = [
  {
    x: 84, y: 17, z: 33, at: { x: 22, z: -4 }, atY: 0, travel: 0, dwell: 12,
    en: 'A store city — fields all round it', zh: '积粮的城 — 四围都是田地', ru: 'Город житниц — вокруг него поля',
    ref: '创 41:48 · Genesis 41:48',
    note: { en: 'The seven years of plenty. “In every city he laid up the food from the fields around it.” Genesis names no city here; its plan, and the river so near it, are ours.', zh: '七个丰年。“各城周围田地的粮食都积存在本城”里。经文在这里没有说是哪座城；城的布局、离河多近，都是推想的。', ru: 'Семь лет изобилия: «в каждом городе положил хлеб полей, окружающих его». Какой это город, не сказано; его план и близость реки придуманы нами.' },
  },
  {
    x: -46.4, y: 1.6, z: 22.5, at: { x: -56, z: 6 }, atY: -0.8, travel: 2, cut: true, dwell: 12,
    en: 'The river — cattle among the reeds', zh: '河边 — 牛在水边吃草', ru: 'Река — коровы в тростнике',
    ref: '创 41:1-2 · Genesis 41:1-2',
    note: { en: 'Pharaoh dreamed that he stood by the Nile. Seven fine cows came up out of it and “began to graze among the reeds”. These are only cattle of the land; we do not draw the dream.', zh: '法老梦见自己站在河边，有七只母牛从河里上来，“又美好又肥壮”。这里只是当地的牛，那个梦没有画出来。', ru: 'Фараону снилось, что он стоит у реки и из нее вышли семь тучных коров: они «паслись в тростнике». Здесь просто скот той земли; сна мы не изображаем.' },
  },
  {
    x: -43.3, y: 1.75, z: 34.4, at: { x: -29.5, z: 28 }, atY: 0.7, travel: 2, cut: true, dwell: 12,
    en: 'The wheat — cut in the good years', zh: '麦田 — 丰年的收割', ru: 'Пшеница — жатва в добрые годы',
    ref: '创 41:47 · Genesis 41:47',
    note: { en: 'In the seven good years “the land brought forth bountifully”. Joseph had advised that a fifth of the harvest be gathered (41:34). Wooden sickles set with flint are likely for that time.', zh: '七个丰年之内，“地的出产极丰极盛”。约瑟曾建议征收五分之一（41:34）。镶着火石的木镰刀，在那时代很可能使用。', ru: 'В семь добрых лет земля «приносила из зерна по горсти». Иосиф советовал собирать пятую часть (41:34). Деревянные серпы с кремнем для того времени вероятны.' },
  },
  {
    x: 42.1, y: 7, z: -12.7, at: { x: 31, z: -13.4 }, atY: 5.8, travel: 2, cut: true, dwell: 13,
    en: 'The storehouses — filled from above', zh: '粮仓 — 从上面倒进去', ru: 'Житницы — зерно сыплют сверху',
    ref: '创 41:49 · Genesis 41:49',
    note: { en: 'Joseph stored grain “like the sand of the sea”, until he stopped keeping count. Round silos of mud brick and a scribe beside them are likely: such have been dug up, and such models were laid in tombs.', zh: '约瑟积蓄五谷甚多，“如同海边的沙”，数也数不过来。圆形的泥砖粮仓和旁边的书记，是很可能的样子：这样的仓曾经出土，坟墓里也有这样的模型。', ru: 'Хлеба было «как песку морского», и Иосиф перестал считать. Круглые житницы из сырца и писец при них вероятны: такие раскопаны, такие модели клали в гробницы.' },
  },
  {
    x: 19.6, y: 1.9, z: 4.8, at: { x: 26.6, z: -3.2 }, atY: 0.9, travel: 2, cut: true, dwell: 13,
    en: 'The same court — opened in the famine', zh: '同一个院子 — 荒年开仓', ru: 'Тот же двор — открыт в голод',
    ref: '创 41:56-57 · Genesis 41:56-57',
    note: { en: 'When the famine spread, “Joseph opened up all the storehouses” and sold grain. People came from other lands too. He himself is not among those drawn here.', zh: '饥荒遍满天下的时候，“约瑟开了各处的仓”，粜粮给埃及人。各地的人也来籴粮。这里画的人当中没有约瑟。', ru: 'Когда голод распространился, «отворил Иосиф все житницы» и стал продавать хлеб. Приходили и из других стран. Самого Иосифа среди этих людей нет.' },
  },
  {
    x: 184.5, y: 2.6, z: 26.5, at: { x: 198, z: 5 }, atY: 0.9, travel: 2, cut: true, dwell: 13,
    en: 'Goshen — flocks come from Canaan', zh: '歌珊 — 从迦南带来的羊群', ru: 'Гесем — стада из Ханаана',
    ref: '创 47:1-4 · Genesis 47:1-4',
    note: { en: 'Jacob’s sons told Pharaoh that in Canaan there was “no pasture for the flocks of your servants”. The tents are likely. Goshen is mostly looked for in the east of the Nile Delta; the exact place is not certain.', zh: '雅各的儿子对法老说，在迦南，羊群“没有草吃”。帐棚是很可能的。一般认为歌珊在尼罗河三角洲的东部，确切的地点不能肯定。', ru: 'Сыновья Иакова сказали фараону, что в Ханаане «нет пажити для скота рабов твоих». Шатры вероятны. Гесем чаще ищут на востоке дельты Нила; точное место неизвестно.' },
  },
  {
    x: 216, y: 2.4, z: 21.5, at: { x: 203, z: -1 }, atY: 1, travel: 2, cut: true, dwell: 14,
    en: 'Goshen — settled, years later', zh: '歌珊 — 多年以后，住了下来', ru: 'Гесем — годы спустя, на своем месте',
    ref: '创 47:27-28 · Genesis 47:27-28',
    note: { en: 'After the famine. Israel lived in Goshen: “They acquired property there”, and grew greatly in number. Jacob had seventeen years in Egypt. The brick houses beside the tents are our guess.', zh: '荒年过后，以色列人住在歌珊，在那里“置了产业”，并且生育甚多。雅各在埃及住了十七年。帐棚旁边的砖房是推想的。', ru: 'После голода. Израиль жил в Гесеме, «и владели они ею», и весьма умножились. Иаков прожил в Египте семнадцать лет. Дома из кирпича у шатров — наша догадка.' },
  },
];
