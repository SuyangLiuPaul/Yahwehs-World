// Paul's voyage, Acts 27 with 28:1, in eleven stops on one ship and at last on land. Metres (voyage-plan.ts); y is the height above the water she
// floats in. `note` says on the card what is written and what is only likely; it stands under the verse while the stop is held.
import type { Stop } from './tour.ts';
import { deck, HOLD, HOUSE } from './voyage-plan.ts';
export interface VoyageStop extends Stop { note: { en: string; zh: string; ru: string } }

export const VOYAGE_TOUR: VoyageStop[] = [
  {
    x: -30, z: -42, y: 7.5, at: { x: 0, z: 0 }, atY: 7, ask: { x: 6, y: 3.2, z: -6 }, travel: 0, dwell: 9,
    en: 'Fair Havens in Crete — a ship of Alexandria, bound for Italy', zh: '克里特的佳澳 — 一只亚力山大的船，要往义大利去', ru: 'Хорошие Пристани на Крите — александрийский корабль, плывущий в Италию',
    ref: '徒 27:6–8 · Acts 27:6–8',
    note: { en: 'Written: the ship came from Alexandria and lay at Fair Havens. Her size is not written; she is drawn like the great grain ships of that time. The hills are not a real place.', zh: '经文写明：船是亚力山大的，停在佳澳。船有多大没有写，这里照当时的大粮船来画。山是示意，不是照真实地方画的。', ru: 'Написано: корабль александрийский, стоял в Хороших Пристанях. Его величина не названа; он сделан по образцу больших зерновых кораблей того времени. Холмы условны.' },
  },
  {
    x: 3.6, z: -2.2, y: deck(3.6) + 2.0, at: { x: 8.3, z: 0.7 }, atY: deck(8.3) + 1.15, ask: { x: 8.3, y: deck(8.3) + 1.2, z: 0.7 }, travel: 2.2, dwell: 9, cut: true,
    en: 'Paul warns them — the centurion listened rather to the pilot and the owner', zh: '保罗劝众人 — 百夫长却信从掌船的和船主', ru: 'Павел предостерегает — но сотник больше доверял кормчему и начальнику корабля',
    ref: '徒 27:9–12 · Acts 27:9–12',
    note: { en: 'Written: it was after the Fast, in autumn, when sailing was already dangerous. No one’s face or clothes are described; the people are illustration.', zh: '经文写明：禁食的节期已经过了，行船又危险。各人的面貌和衣服，经文没有写；人物都是示意。', ru: 'Написано: пост уже прошёл, была осень, и плавать было опасно. Лица и одежды не описаны; люди здесь условны.' },
  },
  {
    x: 10.3, z: 0.35, y: HOLD.floor + 1.95, at: { x: -3, z: -0.2 }, atY: HOLD.floor + 1.25, ask: { x: 4, y: HOLD.floor + 1.9, z: -2.7 }, travel: 2.2, dwell: 8, cut: true, zone: 'hold',
    en: 'The hold — there was wheat on board', zh: '船舱 — 船上有麦子', ru: 'Трюм — на корабле была пшеница',
    ref: '徒 27:10、38 · Acts 27:10, 38',
    note: { en: 'Written: cargo, and wheat. How it was stowed is not written; loose grain behind boards, sacks and jars are likely.', zh: '经文写明：有货物，有麦子。怎样装没有写；用木板拦着的散粮、口袋和坛子，只是可能。', ru: 'Написано: груз и пшеница. Как их уложили, не сказано; зерно за досками, мешки и кувшины — лишь вероятны.' },
  },
  {
    x: -18.5, z: 0, y: HOUSE.top + 2.35, at: { x: 12, z: 1.6 }, atY: 5.2, ask: { x: 12, y: 6, z: 1 }, travel: 2.2, dwell: 9, cut: true,
    en: 'The northeaster — the wind seized the ship and they were driven along', zh: '友拉革罗 — 船被风抓住，任风刮去', ru: 'Эвроклидон — корабль схватило, и их носило по волнам',
    ref: '徒 27:14–15、20 · Acts 27:14–15, 20',
    note: { en: 'Written: neither sun nor stars appeared for many days. How high the waves were is not written; these are about six metres.', zh: '经文写明：太阳和星辰多日不显露。浪有多高，经文没有写；这里约高六米。', ru: 'Написано: многие дни не видно было ни солнца, ни звёзд. Высота волн не названа; здесь около шести метров.' },
  },
  {
    x: 22, z: 25, y: 7.6, at: { x: 2.5, z: 0 }, atY: 3.6, ask: { x: 4.2, y: 2.2, z: 6.4 }, travel: 2.2, dwell: 9, cut: true,
    en: 'Ropes round the hull — they drew up the boat and bound the ship beneath', zh: '缆索捆绑船底 — 先把小船拉上来', ru: 'Канаты вокруг корпуса — лодку подняли и корабль обвязали',
    ref: '徒 27:16–17 · Acts 27:16–17',
    note: { en: 'Written: the boat was hoisted up and ropes were used on the ship. That they passed under the keel from side to side is the most likely meaning.', zh: '经文写明：把小船拉上来，用缆索捆绑船底。绳子从一边经过船底到另一边，是最可能的意思。', ru: 'Написано: лодку подняли, корабль обвязали. Что канаты шли под днищем от борта к борту — самое вероятное понимание.' },
  },
  {
    x: -2.9, z: 0.9, y: deck(-3) + 2.0, at: { x: 1.4, z: 5.4 }, atY: deck(1.4) + 0.95, ask: { x: 1.2, y: deck(1.2) + 1.2, z: 4.6 }, travel: 2.2, dwell: 8, cut: true,
    en: 'Cargo and tackle overboard — on the second day and the third', zh: '抛货物和器具 — 在第二天和第三天', ru: 'Груз и снасти за борт — на другой день и на третий',
    ref: '徒 27:18–19 · Acts 27:18–19',
    note: { en: 'Written: cargo first, then the ship’s own gear, with their own hands. What the gear was is not written; the great yard and its sail are one likely reading.', zh: '经文写明：先抛货物，又亲手抛弃船上的器具。是哪些器具没有写；大横杆和帆只是一种可能的理解。', ru: 'Написано: сперва груз, потом своими руками вещи с корабля. Какие — не сказано; большой рей с парусом — одно из вероятных пониманий.' },
  },
  {
    x: 12.2, z: 2.5, y: deck(12.2) + 1.9, at: { x: 6.6, z: 0.2 }, atY: deck(6.6) + 1.2, ask: { x: 7.0, y: deck(7) + 1.2, z: 0.5 }, travel: 2.2, dwell: 10, cut: true,
    en: 'Paul stands among them — no life will be lost, but only the ship', zh: '保罗站在他们中间 — 性命一个也不失丧，惟独失丧这船', ru: 'Павел стоит среди них — ни одна душа не погибнет, а только корабль',
    ref: '徒 27:21–26 · Acts 27:21–26',
    note: { en: 'An angel of God had stood beside Paul in the night (27:23–24). The verse tells it; no angel is drawn here.', zh: '神的使者夜里曾站在保罗旁边（27:23–24）。这事由经文来讲，这里不画使者。', ru: 'Ночью Ангел Божий предстал Павлу (27:23–24). Об этом говорит стих; ангел здесь не изображён.' },
  },
  {
    x: -40, z: -15, y: 8.2, at: { x: -17, z: 0 }, atY: 4.6, ask: { x: -20.6, y: 5, z: -1.4 }, travel: 2.2, dwell: 9, cut: true,
    en: 'Four anchors from the stern — they waited for the day', zh: '船尾抛下四个锚 — 盼望天亮', ru: 'Четыре якоря с кормы — и ожидали дня',
    ref: '徒 27:27–32 · Acts 27:27–32',
    note: { en: 'Written: the fourteenth night; twenty fathoms, then fifteen; four anchors from the stern. The lamps are ours, so that you can see.', zh: '经文写明：第十四天夜间；探得十二丈，又探得九丈；从船尾抛下四个锚。灯是我们加的，好叫人看得见。', ru: 'Написано: четырнадцатая ночь; двадцать сажен, потом пятнадцать; четыре якоря с кормы. Светильники добавлены нами, чтобы было видно.' },
  },
  {
    x: 3.3, z: -1.9, y: deck(3.3) + 1.85, at: { x: 7.6, z: 0.6 }, atY: deck(7.6) + 1.15, ask: { x: 7.3, y: deck(7) + 1.2, z: 0.5 }, travel: 2.2, dwell: 11, cut: true,
    en: 'Bread before daybreak — he gave thanks to God in front of them all', zh: '天渐亮时的饼 — 他在众人面前祝谢了神', ru: 'Хлеб перед рассветом — он возблагодарил Бога перед всеми',
    ref: '徒 27:33–37 · Acts 27:33–37',
    note: { en: 'Written: there were 276 on board, and all took heart and ate.', zh: '经文写明：船上共有二百七十六个人，都放下心，也就吃了。', ru: 'Написано: всех на корабле было двести семьдесят шесть; все ободрились и также приняли пищу.' },
  },
  {
    x: -31, z: -30, y: 7.2, at: { x: -2, z: 0 }, atY: 3.6, ask: { x: -10, y: 2, z: -4 }, travel: 2.2, dwell: 10, cut: true,
    en: 'The ship aground — the bow stuck fast and the waves broke up the stern', zh: '船搁了浅 — 船头胶住不动，船尾被浪冲坏', ru: 'Корабль на мели — нос увяз, а корму разбивали волны',
    ref: '徒 27:39–41 · Acts 27:39–41',
    note: { en: 'Written: a bay with a beach, the small sail raised, the bow fast, the stern breaking. Which bay it was is not certain.', zh: '经文写明：海湾有岸可登，拉起头篷，船头胶住，船尾冲坏。究竟是哪一个海湾，不能确定。', ru: 'Написано: залив с отлогим берегом, поднят малый парус, нос увяз, корма разбивалась. Какой это залив, точно неизвестно.' },
  },
  {
    x: 97, z: -13, y: 5.4, at: { x: 58, z: 3 }, atY: 2.2, ask: { x: 84, y: 3, z: -2 }, travel: 2.2, dwell: 12, cut: true,
    en: 'Malta — all of them came safely to land', zh: '马耳他 — 众人都得了救，上了岸', ru: 'Мелит — все спаслись на землю',
    ref: '徒 27:43–44、28:1–2 · Acts 27:43–44; 28:1–2',
    note: { en: 'Written: some swam, some came on planks, and all were saved. It was raining and cold, and the islanders lit a fire.', zh: '经文写明：有洑水的，有用板子的，众人都得了救。当时下雨，天气又冷，岛上的人生火接待他们。', ru: 'Написано: одни плыли, другие спасались на досках, и все спаслись. Шёл дождь, было холодно, и жители развели огонь.' },
  },
];
/** said with the bread and on the beach: `all` where every one of the 276 stands on the screen, `some` where fewer stand for them (voyage-people.ts) */
export const CROWD_NOTE = {
  all: { en: 'All 276 are here to be counted.', zh: '这里二百七十六个人都在，可以数一数。', ru: 'Здесь стоят все двести семьдесят шесть.' },
  some: { en: 'On this small screen fewer people stand for the 276.', zh: '在这小屏幕上，用较少的人代表那二百七十六个人。', ru: 'На этом небольшом экране за двести семьдесят шесть стоят не все.' },
} as const;
