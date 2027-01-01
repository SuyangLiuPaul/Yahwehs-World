import * as THREE from 'three';
import type { Stop } from './tour.ts';
import { shown } from './shown.ts';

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

export class TourPlayer {
  private index = -1;
  private phase: 'travel' | 'dwell' = 'dwell';
  private t = 0;
  private from = { x: 0, z: 0, y: 1.65, yaw: 0, pitch: 0 };
  running = false;
  paused=false;
  /** Paused in the dark of a cut: the next update() puts the camera at the stop it was going to, in the light. */
  settling=false;
  /** Lateral drift during a dwell, metres (spec §2.10: 0.15–0.3 m of slow parallax). Never on a `cut` stop, whose
   *  camera stays exactly as authored. 0 turns it off. */
  drift = 0.22;
  /** A person holding a camera carefully: ≤ 0.15° of slow breathing in pitch and yaw. Pages turn it on for desktop and
   *  tablet and leave it off on a phone and in review captures. */
  handheld = false;
  private clock = 0;
  private stops: readonly Stop[];

  private readonly cubit: number;
  constructor(cubit: number, stops: readonly Stop[]) {
    this.cubit = cubit;
    this.stops = stops;
    shown.at = () => {
      const stop = this.paused || (this.running && this.phase !== 'travel') ? this.stops[this.index] : undefined;
      return stop ? { stop, cubit: this.cubit } : null;
    };
  }

  frame?: (s: Stop) => { x: number; y: number; z: number; yaw: number; pitch: number } | null;

  /** How this screen gets to a stop: a phone cuts to one where its own camera lies behind a wall (tour-framing.ts). */
  leg?: (s: Stop) => Pick<Stop, 'cut' | 'travel'>;
  private legOf(s: Stop) { return this.leg?.(s) ?? s; }

  onStop?: (s: Stop, index: number, total: number) => void;
  onEnd?: () => void;
  // onStop announces a destination at departure. Only a settled frame or direct jump counts.
  onArrival?: (index: number, total: number) => void;
  private arrived = -1;
  private arrive() {
    if (this.arrived === this.index) return;
    this.arrived = this.index;
    this.onArrival?.(this.index, this.stops.length);
  }

  start(current: { x: number; z: number; y?: number; yaw: number; pitch: number }, stops?: readonly Stop[]) {
    this.heldStop = undefined; this.heldPose = undefined;
    if (stops) this.stops = stops;
    this.from = { y: 1.65, ...current };
    this.arrived = -1;
    this.index = 0;
    this.phase = this.stops[0]!.travel > 0 ? 'travel' : 'dwell';
    this.t = 0;
    this.running = true;
    this.paused=this.settling=false;
    this.mark();this.leave();
    this.onStop?.(this.stops[0]!, 0, this.stops.length);
  }

  stop() { this.running = false; this.paused=this.settling=false; this.mark(); }
  pause(){
    // a pause in the middle of a cut kept the screen black for as long as it lasted
    const s=this.stops[this.index];
    if(this.running&&s&&this.phase==='travel'&&this.legOf(s).cut){this.phase='dwell';this.t=0;this.settling=true;}
    this.running=false;this.paused=true;this.mark();
  }
  /** While the tour waits, its buttons stay (tour-ui.ts): somebody has to find the one that goes on. */
  private mark(){
    const root=globalThis.document?.documentElement?.classList;
    root?.toggle('walk-paused', this.paused);
    if(!this.running)root?.toggle('walk-travel', false);   // stopped on the way: some pages ask for no more frames, and the words stayed hidden
  }
  /** The view is about to change: a card about a thing in the old one closes (ui/ask.ts). */
  private leave(){globalThis.document?.dispatchEvent?.(new Event('walk-leave'));}
  resume(){if(this.paused){this.running=true;this.paused=this.settling=false;this.heldStop=this.heldPose=undefined;this.mark();this.leave();}}
  get fade(){const stop=this.stops[this.index],s=stop&&this.legOf(stop);return s?.cut&&this.phase==='travel'?Math.sin(Math.PI*Math.min(1,this.t/s.travel)):0;}
  /** The barrier being crossed this frame, for a page that wants the crossing
   *  to look like the thing it crosses. */
  get crossing(){const s=this.stops[this.index];return s?.cut&&this.phase==='travel'?s.through??null:null;}
  private heldStop?: Stop;
  private heldPose?: ReturnType<TourPlayer['poseOf']>;
  hold(stop: Stop, pose?: ReturnType<TourPlayer['poseOf']>) { if (this.settling) return; this.heldStop = stop; this.heldPose = pose; }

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
    this.heldStop = undefined; this.heldPose = undefined; this.settling = false;
    this.index=THREE.MathUtils.clamp(index,0,this.stops.length-1);
    const s=this.stops[this.index]!;this.phase='dwell';this.t=0;
    this.mark();this.leave();
    this.onStop?.(s,this.index,this.stops.length);
    const pose = this.poseOf(s);
    this.arrive();
    return pose;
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
    if (this.paused && this.settling && !this.heldPose && this.stops[this.index]) this.arrive();
    if (!this.running) this.settling = false;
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
        if (this.t >= leg.travel) { this.phase = 'dwell'; this.t = 0; this.arrive(); }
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
      if (this.t >= leg.travel) { this.phase = 'dwell'; this.t = 0; this.arrive(); }
      return out;
    }

    this.arrive();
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
