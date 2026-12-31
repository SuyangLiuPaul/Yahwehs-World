import type { Stop } from './tour';
import { nehemiahPlan, ringS } from './nehemiah';

const P = nehemiahPlan();
const gY = (x: number, z: number, eyeC = 4.0): number => +(P.groundC(x, z) + eyeC).toFixed(2);
const wY = (x: number, z: number, eyeC = 4.0): number => +(P.wallTop(ringS(x, z)) + eyeC).toFixed(2);

/**
 * Guided walkthrough of Nehemiah's Rebuilt Jerusalem Walls & Ten Gates (Nehemiah 3; 8; 12; Ezra 6).
 * Coordinates in cubits (default 0.445 m, rescalable across 0.445 / 0.518 / 0.525 m).
 * East = +X, West = -X, North = +Z, South = -Z.
 */
export const NEHEMIAH_TOUR: readonly Stop[] = [
  {
    // Building state. Over the south-west shoulder, looking north-east up the City of David to the temple: the
    // scaffolds and dust along the near wall, the houses on the ridge, the temple against the Mount of Olives, the
    // Kidron in haze on the right; the wall a strong diagonal (spec §4.1 G).
    x: -175,
    y: gY(-175, -365, 95),
    z: -365,
    at: { x: 95, z: 150 },
    atY: gY(95, 150, 12),
    travel: 0,
    dwell: 7.0,
    zh: '重建的耶路撒冷 — 城墙五十二天修完',
    en: 'Jerusalem rebuilt — the wall finished in fifty-two days',
    ru: 'Восстановленный Иерусалим — стена окончена за пятьдесят два дня',
    ref: '尼 6:15；3:1–32 · Neh 6:15; 3:1–32',
  },
  {
    // ~40 cubits north-north-east, eye 4, pitch ≤ 6°: the gate at a 20° oblique in the middle third, the flanking
    // tower, the scaffold on the left bay, priests at work, the leaves on trestles inside.
    // (The spec's ~40 cubits out stands below the gate's apron, where the ground falls 14 cubits: the eye stands on
    // the apron's edge instead, 28 cubits out.)
    // The review asked for ~40 cubits out at 20°; at 164/378 the eye stood below the apron's edge and saw only the
    // slope (the 11-23 capture). On the apron's west end instead, the eye a little raised: gate, scaffold, builders
    // and the flock in one frame.
    x: 158,
    y: gY(158, 372, 6.0),
    z: 372,
    at: { x: 147, z: 340 },
    atY: gY(158, 372, 7.0),
    travel: 2.2,
    dwell: 6.5,
    cut: true,
    zh: '羊门 — 大祭司以利亚实与众祭司修造，分别为圣',
    en: 'The Sheep Gate — built and consecrated by Eliashib and the priests',
    ru: 'Овечьи ворота — их построили и освятили Елияшив и священники',
    ref: '尼 3:1、32；12:39 · Neh 3:1, 32; 12:39',
  },
  {
    // Outside to the north-west, looking east-south-east along the wall: Hananel near, Meah behind it, the Sheep Gate
    // beyond and the temple over the wall — four depths. Pitch ≤ 8°.
    x: -2,
    y: gY(-2, 392, 4.2),
    z: 392,
    at: { x: 70, z: 346 },
    atY: gY(-2, 392, 8.5),
    travel: 7.5,
    dwell: 6.5,
    zh: '哈米亚楼与哈楠业楼 — 守卫北墙',
    en: 'The Tower of the Hundred and the Tower of Hananel — guarding the north wall',
    ru: 'Башни Меа и Хананела — стража северной стены',
    ref: '尼 3:1；12:39 · Neh 3:1; 12:39',
  },
  {
    x: -38,
    y: gY(-38, 316, 6.5),
    z: 316,
    at: { x: -95, z: 338 },
    atY: gY(-95, 340, 5.0),
    travel: 8.5,
    dwell: 6.5,
    via: [
      { x: -15, z: 366 },
      { x: -15, z: 340 },
    ],
    zh: '鱼门与古门 — 架上横梁，安门扇和闩锁',
    en: 'The Fish Gate and the Old Gate — beams, doors, bolts and bars',
    ru: 'Рыбные и Старые ворота — перекладины, двери, замки и засовы',
    ref: '尼 3:3、6；12:39 · Neh 3:3, 6; 12:39',
  },
  {
    // On the wall-walk looking south along its WIDTH: masons at the parapet, the drop to the valley, the Tower of
    // the Furnaces ahead.
    x: -211,
    y: wY(-210, 161, 4.2),
    z: 161,
    at: { x: -208, z: 95 },
    atY: wY(-210, 110, 3.0),
    travel: 2.2,
    dwell: 6.5,
    cut: true,
    zh: '宽墙 — 考古所见约十六肘厚',
    en: 'The Broad Wall — about sixteen cubits thick, as excavated',
    ru: 'Широкая стена — по раскопкам около шестнадцати локтей толщиной',
    ref: '尼 3:8；12:38 · Neh 3:8; 12:38',
  },
  {
    // From the slope below it, looking up: on the wall-walk the tower stood at arm's length and the frame was paving (GAPS P2-12).
    x: -262,
    y: gY(-262, 128, 5.0),
    z: 128,
    at: { x: -217, z: 92 },
    atY: wY(-210, 92, 3.0),
    travel: 2.2,
    dwell: 6.0,
    cut: true,
    zh: '炉楼 — 耸立在西坡之上',
    en: 'The Tower of the Ovens — over the western slope',
    ru: 'Печная башня — над западным склоном',
    ref: '尼 3:11；12:38 · Neh 3:11; 12:38',
  },
  {
    // Dedication from here on (dissolve on arrival). Raised a little over the gate's parapet so the first choir is
    // seen forming beyond it, heading south toward the Dung Gate; the sun low in the west-south-west, to the right.
    x: -209.5,
    y: wY(-210, 8, 7.0),
    z: 8,
    at: { x: -205, z: -40 },
    atY: wY(-210, -30, 1.5),
    travel: 2.4,
    dwell: 7.0,
    cut: true,
    zh: '谷门 — 两班称谢的人很可能在此分道',
    en: 'The Valley Gate — likely where the two thanksgiving choirs parted',
    ru: 'Ворота Долины — вероятно, здесь разошлись два хора славословия',
    ref: '尼 2:13；3:13；12:31、38 · Neh 2:13; 3:13; 12:31, 38',
  },
  {
    x: -178,
    y: wY(-178, -109, 4.4),
    z: -109,
    at: { x: -115, z: -245 },
    atY: wY(-115, -245, 2.0),
    travel: 9.0,
    dwell: 5.5,
    via: [{ x: -209.5, z: -40 }],
    zh: '欣嫩子谷城头 — 第一班向南沿城墙而行',
    en: 'Above the Hinnom Valley — the first choir going south on the wall',
    ru: 'Над долиной Енном — первый хор идёт по стене на юг',
    ref: '尼 2:13–15；12:31 · Neh 2:13–15; 12:31',
  },
  {
    x: -45,
    y: wY(-45, -320, 4.6),
    z: -319.5,
    at: { x: 15, z: -320 },
    atY: wY(15, -320, 2.5),
    travel: 11.0,
    dwell: 6.0,
    via: [{ x: -80, z: -319.5 }],
    zh: '粪厂门 — 距谷门一千肘',
    en: 'The Dung Gate — a thousand cubits from the Valley Gate',
    ru: 'Навозные ворота — в тысяче локтей от Ворот Долины',
    ref: '尼 3:13–14；12:31 · Neh 3:13–14; 12:31',
  },
  {
    x: 0,
    y: gY(0, -284, 4.1),
    z: -284,
    at: { x: 58, z: -282 },
    atY: gY(60, -282, 4.5),
    travel: 2.2,
    dwell: 7.0,
    cut: true,
    zh: '泉门 — 加盖顶棚，靠近西罗亚池',
    en: 'The Fountain Gate — roofed, beside the Pool of Shelah',
    ru: 'Ворота Источника — под навесом, у водоёма Селах',
    ref: '尼 3:15；12:37 · Neh 3:15; 12:37',
  },
  {
    x: 40,
    y: gY(40, -52, 10),
    z: -52,
    at: { x: 66, z: 10 },
    atY: gY(66, 10, 10.0),
    // phone (round 6 P1-6): 2 m (4.5 cubits) above the ground, 25 m from the front of the assembly, the stair, platform and
    // tower in the upper half of the frame, the sand a thin foreground
    portrait: { x: 50, z: -22, y: gY(50, -22, 4.5) },
    travel: 9.0,
    dwell: 6.5,
    via: [
      { x: 34, z: -272 },
      { x: 34, z: -265 },
    ],
    zh: '大卫城的台阶 — 向上通往水门',
    en: 'The stairs of the City of David — up toward the Water Gate',
    ru: 'Ступени города Давидова — вверх, к Водяным воротам',
    ref: '尼 3:15；12:37 · Neh 3:15; 12:37',
  },
  {
    // From the back of the assembly, slightly raised: heads and shoulders in front, the platform with fourteen
    // figures in the middle third, the Ophel tower and wall behind.
    x: 24,
    y: gY(24, 31, 6.5),
    z: 31,
    at: { x: 64, z: 32 },
    atY: gY(24, 31, 6.0),
    travel: 2.2,
    dwell: 7.5,
    cut: true,
    zh: '水门前的广场 — 以斯拉在此宣读律法书',
    en: 'The Water Gate square — where Ezra read the Law of Yahweh',
    ru: 'Площадь у Водяных ворот — здесь Ездра читал закон Яхве',
    ref: '尼 3:26–27；8:1–8 · Neh 3:26–27; 8:1–8',
  },
  {
    x: 189.5,
    y: wY(190, 272, 4.1),
    z: 272,
    at: { x: 189.5, z: 315 },
    atY: wY(190, 305, 4.0),
    travel: 2.2,
    dwell: 6.5,
    cut: true,
    zh: '马门与东门 — 城墙在羊门合拢',
    en: 'The Horse Gate and the East Gate — the wall closes at the Sheep Gate',
    ru: 'Конские и Восточные ворота — стена замыкается у Овечьих ворот',
    ref: '尼 3:28–32 · Neh 3:28–32',
  },
  {
    // From the court's north-east: both choirs standing either side, the altar's smoke rising, the plain
    // great-stone house behind in warm side-light from the west-south-west.
    // Further back and higher (the review: tilted up at a cropped wall); 197/289 stood inside the court wall, so the
    // eye is at 186/284, 9 cubits up: the whole front, a choir and the altar in frame, pitch about 5°
    x: 186,
    y: gY(186, 284, 9.0),
    z: 284,
    at: { x: 118, z: 246 },
    atY: gY(186, 284, 11.0),
    travel: 2.2,
    dwell: 8.0,
    cut: true,
    zh: '所罗巴伯重建的圣殿 — 两班称谢的人在此站立',
    en: 'Zerubbabel’s temple — where both choirs stood',
    ru: 'Храм Зоровавеля — здесь стояли оба хора',
    ref: '拉 3:2–3；6:3–4；尼 12:40 · Ezra 3:2–3; 6:3–4; Neh 12:40',
  },
];
