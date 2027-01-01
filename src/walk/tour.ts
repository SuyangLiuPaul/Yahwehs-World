import { TourPlayer } from './tour-player.ts';

// A guided walk for anyone who does not want to drive.
//
// The tabernacle is a sequence — outside, court, altar, door, holy place, veil
// — and the passage moves through it in that order. Handing a visitor WASD and
// a linen maze asks them to discover the sequence for themselves; most will
// look at a gold wall and leave. The tour walks it for them, and any input at
// all hands control straight back.

export interface Stop {
  /** A room-constrained view may require a wider vertical angle in portrait. */
  maxFov?: number;
  /** Position in cubits, so the numbers read against the passage. */
  x: number; z: number;
  /** What to look at, also in cubits. Facing is derived from it rather than
   *  written by hand: hand-written yaw offsets put three of the eight stops
   *  face-first into a wall, because the sign and the magnitude both have to
   *  be right and neither is obvious from reading the number. */
  at: { x: number; z: number };
  /** Eye height of the thing being looked at, in cubits, for the pitch. */
  atY?: number;
  /** Where a tap finds the thing, when the point looked at is inside or behind a solid (cubits). */
  ask?: { x: number; y: number; z: number };
  /** How high the eye itself stands, in cubits above the floor. Default is a
   *  person's 1.65 m. A building 30 cubits tall cannot be seen from inside a
   *  person's height: the owner watched the whole temple tour and said there
   *  was no holistic view and that the roof was never visible, which is what
   *  a tour taken entirely at eye level looks like. */
  y?: number;
  /** A portrait (aspect < 1) pose that replaces x, z, y: the stop reframed for a phone (tour-framing.ts framedStop). */
  portrait?: { x: number; z: number; y?: number };
  /** Fixed inclination, for stops that look at nothing in particular. */
  pitch?: number;
  /** Seconds to travel here, then seconds to stand still. */
  travel: number; dwell: number;
  /** Waypoints, in cubits, between the previous stop and this one. Without
   *  them the camera flies in a straight line, and a straight line from the
   *  temple's altar to its molten sea goes through the altar — the owner
   *  watched it happen. scripts/audit-tour.mjs samples exactly this path
   *  against the walk's own colliders. */
  via?: { x: number; z: number }[];
  /** Educational cut past a restricted barrier; never fly through a curtain.
   *  `through` names the barrier, so the page can make the crossing look like
   *  what is being crossed instead of a black dissolve. */
  cut?: boolean;
  through?: 'veil';
  /** The stage's exposure zone to hold while at this stop (render/stage.ts), when the camera's own zone would expose
   *  for the wrong thing — e.g. looking out of a dark hull at a bright landscape. */
  zone?: string;
  /** Short place line for the title card, when the caption's own first clause will not do. */
  title?: { en: string; zh: string; ru?: string };
  zh: string; en: string; ref: string;
  /** Russian (src/walk/ru.ts). Missing → English, never Chinese. The reference is written in Russian from `ref`'s English half. */
  ru?: string;
}

// The furnishings, in cubits, matching where tabernacle.ts places them: the
// tent runs x −35..−5, the veil stands at −15, the lampstand sits south of the
// centre line and the table opposite it (26:35), the incense altar before the
// veil (30:6).
const ALTAR = { x: 28, z: 0 };
const DOOR = { x: -5, z: 0 };
const LAMP = { x: -15, z: -3 };
const TABLE = { x: -15, z: 3 };
const INCENSE = { x: -22.8, z: 0 };
const VEIL = { x: -25, z: 0 };
const ARK = { x: -30, z: 0 };

// Stand back far enough to see the thing WITH the room around it. Standing on
// top of an object fills a phone screen with one texture, which is how a
// guided walk turns into a tour of walls.
export const TOUR: Stop[] = [
  // The whole enclosure first. 27:9–18 gives the court as 100 × 50 cubits,
  // and a hundred cubits of linen is a thing you cannot see the shape of from
  // inside it — the walk used to begin at the gate and never once show what
  // the visitor was standing in.
  // Recomposed (walks spec §3.1): lower and longer, from the east-south-east, so the gate screen is lit, the camp
  // ring and the far tents fill the middle distance and the massif sits in haze above; the court in the middle third.
  { x: 112, z: -58, y: 22, at: { x: -18, z: 6 }, atY: 0, travel: 0, dwell: 4,
    zh: '整个院子 — 长一百肘，宽五十肘',
    en: 'The whole court — a hundred cubits by fifty',
    ru: 'Весь двор — сто локтей на пятьдесят',
    ref: '出 27:9–18 · Ex 27:9–18' },
  // The coverings, which are four and are only ever seen from outside:
  // ten curtains of fine twined linen, eleven of goats' hair over them,
  // rams' skins dyed red, and a fourth the text names and does not describe.
  // Recomposed: eye ≈ 12 cubits, 20 cubits off the tent's south-east corner, so the stack of layers at the front edge
  // is the subject.
  { x: 9, z: -21, y: 12, at: { x: -9, z: 0 }, atY: 8.5, ask: { x: -9, y: 10.3, z: -3 }, travel: 4.5, dwell: 4,
    zh: '四层罩棚 — 细麻、山羊毛、染红公羊皮，和第四层',
    en: 'The four coverings — linen, goats\' hair, rams\' skins, and a fourth',
    ru: 'Четыре покрывала — льняное, из козьей шерсти, из бараньих кож и четвёртое',
    ref: '出 26:1–14 · Ex 26:1–14' },
  { x: 74, z: 0, at: { x: 50, z: 0 }, pitch: 0, travel: 4.5, dwell: 3, via: [{ x: 38, z: -2 }, { x: 46, z: 0 }, { x: 58, z: 0 }],
    zh: '院门之外 — 门帘宽二十肘', en: 'Outside the gate — a screen twenty cubits wide',
    ru: 'У ворот двора — завеса в двадцать локтей',
    ref: '出 27:16 · Ex 27:16' },
  { x: 42, z: 0, at: { x: -5, z: 0 }, pitch: 0.0, travel: 4, dwell: 3,
    zh: '进入院内 — 帷子高五肘', en: 'Into the court — hangings five cubits high',
    ru: 'Во дворе — завесы высотой в пять локтей',
    ref: '出 27:18 · Ex 27:18' },
  { x: 36, z: 7, at: ALTAR, atY: 1.6, travel: 3.5, dwell: 4,
    zh: '铜坛 — 五肘见方，四角有角', en: 'The bronze altar — five cubits square, horned',
    ru: 'Медный жертвенник — пять локтей в длину и в ширину, с рогами',
    ref: '出 27:1–2 · Ex 27:1–2' },
  // Far enough back that the tent reads as a building rather than as a
  // rectangle of cloth: at seven metres a four-metre screen fills a portrait
  // phone completely, which is a tour of a wall.
  // Back-lit (spec §2.4): from the south-west, toward the sun's side, so the altar's smoke and the east linen are
  // lit from behind.
  { x: 21, z: -9, at: {x:14,z:0}, atY:1.4, travel:5,dwell:3.5, via: [{ x: 34.5, z: -5.5 }, { x: 28, z: -8.5 }],   // round the altar's east and south sides, not over its corner
    zh:'洗濯盆 — 铜盆与铜座，尺寸未记载',en:'The bronze basin — its dimensions are not recorded',
    ru: 'Медный умывальник — его размеры не указаны',
    ref:'出 30:18、38:8 · Ex 30:18, 38:8'},
  { x: 18, z: 4, at: DOOR, atY: 5, travel: 4.5, dwell: 3.5,
    zh: '帐幕门口 — 五根柱子与门帘', en: 'The door of the tent — five pillars and its screen',
    ru: 'Вход в скинию — пять столбов и завеса',
    ref: '出 26:36–37 · Ex 26:36–37' },
  // In by the middle of the bay, between two of the door's pillars.
  { x: -9, z: 1.2, at: LAMP, atY: 1.7, travel: 5.5, dwell: 4, via: [{ x: -2, z: 1.25 }, { x: -7, z: 1.25 }],
    zh: '圣所南面 — 金灯台', en: 'The south side — the lampstand',
    ru: 'Южная сторона — светильник',
    ref: '出 25:31、26:35 · Ex 25:31, 26:35' },
  { x: -11, z: -2.6, at: TABLE, atY: 1.5, travel: 4, dwell: 3.5,
    zh: '圣所北面 — 陈设饼的桌子', en: 'The north side — the table of the Presence',
    ru: 'Северная сторона — стол для хлебов предложения',
    ref: '出 25:23、26:35 · Ex 25:23, 26:35' },
  // Up the middle of the room and round the table's west end, and back the same way.
  { x: -18.4, z: 2.8, at: INCENSE, atY: 2, travel: 5, dwell: 3.5, via: [{ x: -12, z: -.4 }, { x: -18.4, z: -.4 }],
    zh: '香坛 — 一肘见方，高二肘', en: 'The altar of incense — a cubit square, two high',
    ru: 'Жертвенник для курений — локоть в длину и в ширину, два в высоту',
    ref: '出 30:1–6 · Ex 30:1–6' },
  { x: -12, z: 1.2, at: VEIL, atY: 3.2, travel: 4.5, dwell: 4, via: [{ x: -18.4, z: -.2 }, { x: -12, z: -.2 }],
    zh: '幔子之前 — 蓝色紫色朱红色细麻，绣着基路伯',
    en: 'Before the veil — blue, purple, scarlet, with cherubim worked in it',
    ru: 'Перед завесой — голубая, пурпуровая и червлёная, с херувимами',
    ref: '出 26:31–33 · Ex 26:31–33' },
  // Past the veil. The text admits one man, once a year (Leviticus 16); the
  // walk goes where he went, because leaving the visitor outside the only room
  // the whole building exists for is a tour that ends before its subject.
  // 2026-12-22: from the side, a step inside the veil: both cherubim, their faces toward one another and toward the mercy seat, their wings spread
  // over it (Ex 25:20). Round 6 had stood on the pair's own axis, where one figure hides the other and the picture was a heap of feathers.
  { x: -26.6, z: 0.4, y: 2.95, at: ARK, atY: 1.6, travel: 2.6, dwell: 7, cut: true, through: 'veil', portrait: { x: -26.4, z: 0.4, y: 3.0 },
    zh: '过了幔子 — 约柜（教学剖视，非自由进出）', en: 'Through the veil — the ark',
    ru: 'За завесой — ковчег завета',
    ref: '出 25:10–22；利 16:2 · Ex 25:10–22; Lev 16:2' },
];

// Keep the default tabernacle itinerary for the other walks and audit tools.
// The five gallery entries pass their own stops to the lazy player directly.
export class Tour extends TourPlayer {
  constructor(cubit: number, stops: readonly Stop[] = TOUR) { super(cubit, stops); }
}
