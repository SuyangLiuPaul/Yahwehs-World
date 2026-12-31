import * as THREE from 'three';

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
  { x: 74, z: 0, at: { x: 50, z: 0 }, pitch: 0, travel: 4.5, dwell: 3, via: [{ x: 38, z: -2 }, { x: 58, z: 0 }],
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
  { x: 21, z: -9, at: {x:14,z:0}, atY:1.4, travel:4,dwell:3.5, via: [{ x: 22, z: -6 }],
    zh:'洗濯盆 — 铜盆与铜座，尺寸未记载',en:'The bronze basin — its dimensions are not recorded',
    ru: 'Медный умывальник — его размеры не указаны',
    ref:'出 30:18、38:8 · Ex 30:18, 38:8'},
  { x: 18, z: 4, at: DOOR, atY: 5, travel: 4.5, dwell: 3.5,
    zh: '帐幕门口 — 五根柱子与门帘', en: 'The door of the tent — five pillars and its screen',
    ru: 'Вход в скинию — пять столбов и завеса',
    ref: '出 26:36–37 · Ex 26:36–37' },
  { x: -9, z: 1.2, at: LAMP, atY: 1.7, travel: 5.5, dwell: 4,
    zh: '圣所南面 — 金灯台', en: 'The south side — the lampstand',
    ru: 'Южная сторона — светильник',
    ref: '出 25:31、26:35 · Ex 25:31, 26:35' },
  { x: -11, z: -2.6, at: TABLE, atY: 1.5, travel: 4, dwell: 3.5,
    zh: '圣所北面 — 陈设饼的桌子', en: 'The north side — the table of the Presence',
    ru: 'Северная сторона — стол для хлебов предложения',
    ref: '出 25:23、26:35 · Ex 25:23, 26:35' },
  { x: -18, z: 2.8, at: INCENSE, atY: 2, travel: 4.5, dwell: 3.5,
    zh: '香坛 — 一肘见方，高二肘', en: 'The altar of incense — a cubit square, two high',
    ru: 'Жертвенник для курений — локоть в длину и в ширину, два в высоту',
    ref: '出 30:1–6 · Ex 30:1–6' },
  { x: -13, z: 1.5, at: VEIL, atY: 3.2, travel: 3.5, dwell: 4,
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

/** Yaw that points the camera from a stop toward what it is meant to see.
 *  Rotating the camera's own −Z by θ about Y gives (−sinθ, 0, −cosθ), so the
 *  bearing is atan2 of the difference — derived, never guessed. */
function facing(s: Stop): number {
  return Math.atan2(-(s.at.x - s.x), -(s.at.z - s.z));
}

/** The eye's own height at a stop, in metres. */
function eyeOf(s: Stop, cubit: number): number {
  return s.y === undefined ? 1.65 : s.y * cubit;
}

/** Downward angle to the thing's own height, so a low object is looked at
 *  rather than over — and, from a stop above the roof, looked DOWN at. */
function inclination(s: Stop, cubit: number): number {
  if (s.atY === undefined) return s.pitch ?? 0;
  const dist = Math.hypot(s.at.x - s.x, s.at.z - s.z) * cubit;
  if (dist < 0.1) return 0;
  return Math.atan2(s.atY * cubit - eyeOf(s, cubit), dist);
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** Shortest way round for an angle, so a turn never takes the long path. */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Tour {
  private index = -1;
  private phase: 'travel' | 'dwell' = 'dwell';
  private t = 0;
  private from = { x: 0, z: 0, y: 1.65, yaw: 0, pitch: 0 };
  running = false;
  paused=false;
  /** Lateral drift during a dwell, metres (spec §2.10: 0.15–0.3 m of slow parallax). Never on a `cut` stop, whose
   *  camera stays exactly as authored. 0 turns it off. */
  drift = 0.22;
  /** A person holding a camera carefully: ≤ 0.15° of slow breathing in pitch and yaw. Pages turn it on for desktop and
   *  tablet and leave it off on a phone and in review captures. */
  handheld = false;
  private clock = 0;
  /** The stop list this tour walks. Defaults to the tabernacle's; the temple
   *  passes its own so both pages share one Tour implementation. */
  private stops: readonly Stop[];

  constructor(private readonly cubit: number, stops: readonly Stop[] = TOUR) {
    this.stops = stops;
  }

  frame?: (s: Stop) => { x: number; y: number; z: number; yaw: number; pitch: number } | null;

  /** How this screen gets to a stop: a phone cuts to one where its own camera lies behind a wall (tour-framing.ts). */
  leg?: (s: Stop) => Pick<Stop, 'cut' | 'travel'>;
  private legOf(s: Stop) { return this.leg?.(s) ?? s; }

  onStop?: (s: Stop, index: number, total: number) => void;
  onEnd?: () => void;

  start(current: { x: number; z: number; y?: number; yaw: number; pitch: number }, stops?: readonly Stop[]) {
    this.heldStop = undefined; this.heldPose = undefined;
    if (stops) this.stops = stops;
    this.from = { y: 1.65, ...current };
    this.index = 0;
    this.phase = this.stops[0]!.travel > 0 ? 'travel' : 'dwell';
    this.t = 0;
    this.running = true;
    this.paused=false;
    this.onStop?.(this.stops[0]!, 0, this.stops.length);
  }

  stop() { this.running = false; this.paused=false; }
  pause(){this.running=false;this.paused=true;}
  resume(){if(this.paused){this.running=true;this.paused=false;this.heldStop=this.heldPose=undefined;}}
  get fade(){const stop=this.stops[this.index],s=stop&&this.legOf(stop);return s?.cut&&this.phase==='travel'?Math.sin(Math.PI*Math.min(1,this.t/s.travel)):0;}
  /** The barrier being crossed this frame, for a page that wants the crossing
   *  to look like the thing it crosses. */
  get crossing(){const s=this.stops[this.index];return s?.cut&&this.phase==='travel'?s.through??null:null;}
  private heldStop?: Stop;
  private heldPose?: ReturnType<Tour['poseOf']>;
  hold(stop: Stop, pose?: ReturnType<Tour['poseOf']>) { this.heldStop = stop; this.heldPose = pose; }

  pathMidpoint(index: number) {
    // The final stop has only the incoming path (tabernacle 11).
    const start=Math.min(index,this.stops.length-2);
    if (start<0) throw Error('capture: no path between stops');
    const from=this.poseOf(this.stops[start]!), next=this.stops[start+1]!;
    const to=this.poseOf(next);
    const xz=this.legOf(next).cut ? {x:(from.x+to.x)/2,z:(from.z+to.z)/2} : this.along(next,.5,from);
    return {...xz,y:(from.y+to.y)/2,yaw:from.yaw+.5*wrap(to.yaw-from.yaw),pitch:(from.pitch+to.pitch)/2};
  }
  goTo(index:number){
    this.heldStop = undefined; this.heldPose = undefined;
    this.index=THREE.MathUtils.clamp(index,0,this.stops.length-1);
    const s=this.stops[this.index]!;this.phase='dwell';this.t=0;
    this.onStop?.(s,this.index,this.stops.length);
    return this.poseOf(s);
  }

  /** The settled camera at a stop, in metres and radians (capture.ts uses it for a stop with its camera moved). */
  poseOf(s: Stop){
    const framed = this.frame?.(s);
    if (framed) return framed;
    return {x:s.x*this.cubit,y:eyeOf(s,this.cubit),z:s.z*this.cubit,yaw:facing(s),pitch:inclination(s,this.cubit)};
  }

  /** Returns where the camera should be this frame, or null when not running. */
  update(dt: number): { x: number; z: number; y: number; yaw: number; pitch: number } | null {
    // the words of a stop wait for the camera: while it travels the page says nothing about where it is going (style.css)
    globalThis.document?.documentElement?.classList?.toggle('walk-travel', this.running && this.phase === 'travel');
    if (!this.running) return this.paused && this.stops[this.index] ? this.heldPose ?? this.poseOf(this.heldStop ?? this.stops[this.index]!) : null;
    const s = this.stops[this.index];
    if (!s) { this.running = false; this.onEnd?.(); return null; }

    const target = this.poseOf(s), leg = this.legOf(s);
    this.t += dt;

    if (this.phase === 'travel') {
      const k = easeInOut(Math.min(1, this.t / leg.travel));
      if (leg.cut) {
        // A cut used to be a jump cut: the camera stood still, the screen went
        // dark, and the camera was somewhere else. Crossing the veil felt like
        // nothing because nothing happened. Now the camera keeps moving along
        // the line between the two stops while the screen is covered, so the
        // visitor goes THROUGH the curtain rather than around the moment.
        const out = {
          x: THREE.MathUtils.lerp(this.from.x, target.x, k),
          z: THREE.MathUtils.lerp(this.from.z, target.z, k),
          y: THREE.MathUtils.lerp(this.from.y, target.y, k),
          yaw: this.from.yaw + wrap(target.yaw - this.from.yaw) * k,
          pitch: THREE.MathUtils.lerp(this.from.pitch, target.pitch, k),
        };
        if (this.t >= leg.travel) { this.phase = 'dwell'; this.t = 0; }
        return out;
      }
      const yawDelta = wrap(target.yaw - this.from.yaw);
      const { x, z } = this.along(s, k);
      const out = {
        x, z,
        y: THREE.MathUtils.lerp(this.from.y, target.y, k),
        yaw: this.from.yaw + yawDelta * k,
        pitch: THREE.MathUtils.lerp(this.from.pitch, target.pitch, k),
      };
      if (this.t >= leg.travel) { this.phase = 'dwell'; this.t = 0; }
      return out;
    }

    if (this.t >= s.dwell) {
      this.from = { x: target.x, z: target.z, y: target.y, yaw: target.yaw, pitch: target.pitch };
      if (!leg.cut && this.drift) {
        const off = this.drift * 0.5;
        this.from.x += Math.cos(target.yaw) * off; this.from.z -= Math.sin(target.yaw) * off;
      }
      this.index++;
      const next = this.stops[this.index];
      if (!next) { this.running = false; this.onEnd?.(); return target; }
      this.phase = this.legOf(next).travel > 0 ? 'travel' : 'dwell';
      this.t = 0;
      this.onStop?.(next, this.index, this.stops.length);
      return { ...this.from };
    }
    return this.dwellPose(s, target, dt);
  }

  /** The dwell pose: the authored framing plus a slow lateral drift (and, on desktop/tablet, a breath). */
  private dwellPose(s: Stop, target: { x: number; z: number; y: number; yaw: number; pitch: number }, dt: number) {
    this.clock += dt;
    if (this.legOf(s).cut) return target;
    const k = this.drift ? easeInOut(Math.min(1, this.t / Math.max(s.dwell, 0.01))) - 0.5 : 0;
    const out = { ...target };
    out.x += Math.cos(target.yaw) * this.drift * k;
    out.z -= Math.sin(target.yaw) * this.drift * k;
    if (this.handheld) {
      const deg = Math.PI / 180;
      out.pitch += 0.12 * deg * Math.sin(this.clock * 1.3) + 0.04 * deg * Math.sin(this.clock * 3.1);
      out.yaw += 0.1 * deg * Math.sin(this.clock * 0.9 + 1.1);
    }
    return out;
  }

  get currentIndex() { return this.index; }

  /** Position at eased progress k along from → via… → stop, by arc length,
   *  so the camera moves at one speed round a corner instead of racing the
   *  short segments and crawling the long one. */
  private along(s: Stop, k: number, start=this.from): { x: number; z: number } {
    const pts = [
      { x: start.x, z: start.z },
      ...(s.via ?? []).map((v) => ({ x: v.x * this.cubit, z: v.z * this.cubit })),
      this.poseOf(s),
    ];
    const seg: number[] = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z);
      seg.push(d); total += d;
    }
    if (total < 1e-6) return pts[pts.length - 1]!;
    let want = k * total;
    for (let i = 0; i < seg.length; i++) {
      if (want <= seg[i]! || i === seg.length - 1) {
        const t = seg[i]! > 0 ? Math.min(1, want / seg[i]!) : 1;
        return {
          x: THREE.MathUtils.lerp(pts[i]!.x, pts[i + 1]!.x, t),
          z: THREE.MathUtils.lerp(pts[i]!.z, pts[i + 1]!.z, t),
        };
      }
      want -= seg[i]!;
    }
    return pts[pts.length - 1]!;
  }
}
