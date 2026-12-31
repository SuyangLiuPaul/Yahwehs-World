import type { Stop } from './tour.ts';

// Guided architectural walkthrough of Noah's ark.
// Coordinates are in cubits (matching ark.ts):
//   hull: x in [-150, +150], z in [-25, +25]
//   decks: y = 0.5 (lower), 10.5 (second), 20.5 (third)
//   door: south side amidships (x = 0, z = -24.5)
//   tsohar: 1-cubit continuous light opening under eaves (y = 26.6..27.6)

const ARK = { x: 0, z: 0 };
const EYE = 3.7; // 1.65 m human eye height in cubits

export const ARK_TOUR: Stop[] = [
  {
    // Recomposed (walks spec §3.3): lower, from the south-west quarter into the sun's side-light — the hull on a
    // diagonal, the yard and its smoke in front, woodland and mist beyond. No bow.
    x: -232, z: -196, y: 40, at: ARK, atY: 6, travel: 0, dwell: 4.5,
    zh: '方舟 — 长三百肘，宽五十肘，高三十肘',
    en: 'The ark — three hundred cubits long, fifty broad, thirty high',
    ru: 'Ковчег — триста локтей в длину, пятьдесят в ширину, тридцать в высоту',
    ref: '创 6:15 · Gen 6:15',
  },
  {
    // The money shot: eye level, 14 cubits off the hull, looking along it so it runs away into the mist under the
    // raking dawn light; a timber stack in the first 10 m for scale. Pitch about 1°.
    x: 104, z: -39, y: 1.1, at: { x: -150, z: -31 }, atY: 6, travel: 5, dwell: 3.5,
    zh: '站在船边 — 一百三十四米长，比一个足球场还长',
    en: 'Beside the pitched hull — 134 metres, longer than a football pitch',
    ru: 'У просмолённого борта — 134 метра, длиннее футбольного поля',
    ref: '创 6:15 · Gen 6:15',
  },
  {
    x: 0, z: -62, y: 1.1, at: { x: 0, z: -25 }, atY: 6.2, travel: 4, dwell: 3,
    via: [{ x: 40, z: -62 }],
    zh: '旁边的门 — 雅伟把他关在里头之前，一直开着',
    en: 'The door in the side — open until Yahweh shut him in',
    ru: 'Дверь в боку ковчега — открыта, пока Яхве не затворил за ним',
    ref: '创 6:16、7:16 · Gen 6:16, 7:16',
  },
  {
    // just inside the door, across the nave and up into the ribs: not the straight view down the middle, which is the next stop's
    x: -3, z: -6.5, y: 0.5 + EYE, at: { x: 40, z: 5 }, atY: 7.2, travel: 4.2, dwell: 3,
    // One cubit along the aisle brings a third kind into the narrow portrait view.
    portrait: { x: -2, z: -6.5 },
    via: [{ x: 0, z: -39.5 }, { x: 0, z: -24.5 }],
    zh: '进到舱里 — 里外抹上松香',
    en: 'Inside — pitched within and without, timber ribs and braces overhead',
    ru: 'Внутри — смола изнутри и снаружи, над головой деревянные рёбра и связи',
    ref: '创 6:14 · Gen 6:14',
  },
  {
    x: -94, z: 0, y: 0.5 + EYE, at: { x: 130, z: 0 }, atY: 4.5, travel: 4.5, dwell: 3.5,
    via: [{ x: 0, z: 0 }],
    zh: '下层 — 三百肘的中央通道',
    en: 'The lower deck — three hundred cubits of colonnaded nave',
    ru: 'Нижнее жилье — триста локтей колоннады вдоль среднего прохода',
    ref: '创 6:16 · Gen 6:16',
  },
  {
    x: -102, z: -2, y: 0.5 + EYE, at: { x: -92, z: 14 }, atY: 2.5, travel: 2.8, dwell: 4,
    zh: '一间一间地造 — 洁净的畜类七公七母',
    en: 'Rooms, one and another — of a clean kind, seven males and seven females',
    ru: 'Отделения одно за другим — из скота чистого по семь самцов и по семь самок',
    ref: '创 6:14、7:2 · Gen 6:14, 7:2',
  },
  {
    x: -42, z: 1.5, y: 0.5 + EYE, at: { x: -34, z: -14 }, atY: 3.2, travel: 3.8, dwell: 3,
    via: [{ x: -68, z: 0 }],
    zh: '不洁净的畜类 — 一公一母',
    en: 'Of beasts not clean — one male and one female',
    ru: 'Из скота нечистого — по одному самцу и по одной самке',
    ref: '创 7:2；利 11:4 · Gen 7:2; Lev 11:4',
  },
  {
    // Beside the upper landing, looking back along the occupied middle deck; the ramp sits at the left edge.
    x: 132, z: -6, y: 10.5 + EYE, at: { x: 90, z: -8 }, atY: 13, travel: 5, dwell: 2,
    via: [{ x: 60, z: 0 }],
    zh: '前坡道 — 怎么上到各层，经文没有说',
    en: 'At the forward ramp — how the decks were reached is not stated',
    ru: 'У переднего пандуса — как поднимались на ярусы, в тексте не сказано',
    ref: '创 6:16 · Gen 6:16',
  },
  {
    x: 116, z: 5, y: 10.5 + EYE, at: { x: 72, z: -8 }, atY: 13.6, travel: 4, dwell: 2.8,
    zh: '上到中层 — 上、中、下三层',
    en: 'Up to the second deck — lower, second and third storeys',
    ru: 'Наверх, во второе жилье — нижнее, второе и третье',
    ref: '创 6:16 · Gen 6:16',
  },
  {
    // from a step above their heads, so those behind are seen over those before
    x: -16, z: 0, y: 16, at: { x: 12, z: 0 }, atY: 13, travel: 4.8, dwell: 3.8,
    via: [{ x: 35, z: 0 }],
    zh: '八个人与储粮 — 挪亚夫妇与三子三媳',
    en: 'Eight people and stored provisions — Noah, his wife, three sons and their wives',
    ru: 'Восемь человек и запасы — Ной, его жена, трое сыновей и их жёны',
    ref: '创 6:21、7:13；彼前 3:20 · Gen 6:21, 7:13; 1 Pet 3:20',
  },
  {
    // Aft foot of the next flight: look along the middle deck instead of up into the stair's underside.
    x: -132, z: -6, y: 10.5 + EYE, at: { x: -90, z: -8 }, atY: 13, travel: 4.8, dwell: 2,
    via: [{ x: -80, z: 0 }],
    zh: '后坡道 — 通往上层',
    en: 'The aft ramp — climbing toward the third storey',
    ru: 'Задний пандус — ведёт к третьему жилью',
    ref: '创 6:16 · Gen 6:16',
  },
  {
    x: -116, z: -5, y: 20.5 + EYE, at: { x: -84, z: 2.5 }, atY: 26.6, travel: 4, dwell: 2.5,
    zh: '上到上层 — 桁架屋梁之下',
    en: 'On the third deck — beneath the king-post roof trusses',
    ru: 'В третьем жилье — под стропильными фермами крыши',
    ref: '创 6:16 · Gen 6:16',
  },
  {
    x: -46, z: 3.5, y: 20.5 + EYE, at: { x: -34, z: -20 }, atY: 26.8, travel: 4.2, dwell: 3.8,
    via: [{ x: -75, z: 0 }],
    // (the old stop 15, looking out through this band, was cut for 1.0 (art review §5): a cubit-high slot cannot fill
    // a frame, and every camera inside it framed a post and black eaves; this stop now names the view out)
    zh: '顶上一肘的透光处 — 七公七母并乌鸦，从缝里望外面',
    en: 'The cubit at the top, drawn as a light opening — doves seven and seven, the raven, and the world outside',
    ru: 'Локоть наверху, показанный отверстием для света — голуби по семь пар, ворон и мир снаружи',
    ref: '创 6:16、7:3、8:7–8 · Gen 6:16, 7:3, 8:7–8',
  },
  {
    // near enough to look up into the open hatch: from amidships it was one more dark square in the roof (playtest 12-31)
    x: 31, z: 1, y: 20.5 + EYE, at: { x: 40, z: -9.2 }, atY: 27.3, travel: 3.8, dwell: 3.5,
    zh: '方舟的窗户 — 挪亚所开的窗',
    en: 'The window — the one Noah opened',
    ru: 'Окно ковчега — то, которое открыл Ной',
    ref: '创 8:6 · Gen 8:6',
  },
  {
    x: -165, z: -125, y: 74, at: { x: 40, z: 0 }, atY: 24, travel: 5, dwell: 4.5, cut: true,
    zh: '从上面看 — 方舟的盖还在，挪亚后来才撤去',
    en: 'From above — the covering, still on; Noah later removed it',
    ru: 'Сверху — кровля ковчега ещё на месте; позже Ной открыл её',
    ref: '创 6:16、8:13 · Gen 6:16, 8:13',
  },
];
