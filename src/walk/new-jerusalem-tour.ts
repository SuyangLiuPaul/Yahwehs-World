import type { Stop } from './tour';

/** The guided walk through Revelation 21:10-22:2. World axes: +x east, +z SOUTH; cubits; the street at 0. */
export const NEW_JERUSALEM_TOUR: readonly Stop[] = [
  { x: 1235, y: 749, z: 330, at: { x: -420, z: -20 }, atY: 215, travel: 0, dwell: 8,
    ref: '启 21:10–11, 16 · Rev 21:10–11, 16',
    en: 'From a mountain great and high — the holy city, four square', zh: '从一座高大的山上看圣城 — 城是四方的', ru: 'С великой и высокой горы — святой город, четвероугольный' },
  { x: 176, y: 5, z: 150, at: { x: 0, z: 52 }, atY: 66, travel: 2.2, dwell: 7, cut: true,
    ref: '启 21:12, 17–18 · Rev 21:12, 17–18',
    en: 'A wall great and high — 144 cubits of jasper', zh: '高大的墙 — 一百四十四肘，是碧玉造的', ru: 'Большая и высокая стена — сто сорок четыре локтя, из ясписа' },
  { x: 54, y: 6, z: 112, at: { x: 12, z: 78 }, atY: 15, travel: 9, dwell: 8, via: [{ x: 120, z: 140 }],
    ref: '启 21:14, 19–20 · Rev 21:14, 19–20',
    en: 'Twelve foundations, twelve precious stones — on them the names of the apostles', zh: '十二根基，十二样宝石 — 上面有使徒的名字', ru: 'Двенадцать оснований, двенадцать камней — на них имена Апостолов' },
  { x: 92, y: 4.6, z: 13, at: { x: 6, z: 0 }, atY: 34, travel: 9, dwell: 7, via: [{ x: 78, z: 70 }],
    ref: '启 21:12–13, 21, 25 · Rev 21:12–13, 21, 25',
    en: 'Each gate a single pearl — never shut by day', zh: '每门是一颗珍珠 — 白昼总不关闭', ru: 'Каждые ворота из одной жемчужины — и днём не запираются' },
  { x: -98, y: 5.6, z: -30, at: { x: -320, z: -14 }, atY: 16, travel: 11, dwell: 7, via: [{ x: 60, z: 0 }, { x: -40, z: 0 }, { x: -60, z: -24 }],
    ref: '启 21:21–22 · Rev 21:21–22',
    en: 'The street is pure gold, as clear as glass — and there is no temple', zh: '街道是精金 — 好像明透的玻璃，城内没有殿', ru: 'Улица из чистого золота, как прозрачное стекло — и храма в городе нет' },
  { x: -158, y: 7.4, z: -3, at: { x: -300, z: 0 }, atY: 2, travel: 10, dwell: 8, via: [{ x: -158, z: -31 }, { x: -158, z: -20 }],
    ref: '启 22:1 · Rev 22:1',
    en: 'A river of the water of life — clear as crystal', zh: '一道生命水的河 — 明亮如水晶', ru: 'Река воды жизни — светлая, как кристалл' },
  { x: -268, y: 4.8, z: -36, at: { x: -286, z: -13.6 }, atY: 13, travel: 11, dwell: 8, via: [{ x: -158, z: -20 }, { x: -160, z: -32 }, { x: -250, z: -38 }],
    ref: '启 22:2 · Rev 22:2',
    en: 'On either side of the river, the tree of life — twelve kinds of fruit', zh: '河的两边有生命树 — 结十二样果子', ru: 'По обе стороны реки древо жизни — двенадцать раз приносит плоды' },
  { x: 128, y: 21, z: 44, at: { x: 26, z: 0 }, atY: 16, travel: 2.2, dwell: 8, cut: true,
    ref: '启 21:24–26 · Rev 21:24–26',
    en: 'The nations bring their glory in — there will be no night there', zh: '列国的荣耀归与那城 — 在那里没有黑夜', ru: 'Народы принесут в него славу — а ночи там не будет' },
];
