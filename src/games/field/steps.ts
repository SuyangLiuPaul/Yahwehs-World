import type { Words } from '../core/contracts.ts';
import type { Hint, Kit, Own, Piece, Ref, Run, Tag, Target } from './kit.ts';
import type { P3, Subject } from './scene.ts';
import { uv } from './wild.ts';
/** A stage told in parts, one after another, each with its own verse, its own view and its own kind of doing. What is done in the part now being
 *  played is a list of small numbers; the picture is always drawn from it, so a saved stage opens where it was left. */
export interface Part {
    ref?: Ref; view: Subject; of: number;
    task: Words | (() => Words);
    /** Draws everything this part needs with what is done already: it is called when the part begins and when a saved game comes back to it. */
    begin(): void;
    pieces?(): Piece[]; targets?(piece: string): Target[]; mark?(): { piece: string; target: string } | undefined;
    own?(): Own | undefined; tags?(): Tag[]; refuse?(piece: string): Words | undefined;
    lift?(piece: string): void; back?(piece: string): void;
    drop?(piece: string, target: string): void; tap?(piece: string): void;
    hint?(): Hint | undefined;
}
export class Told {
    at = 0; done: number[] = []; private locks = 0; private pending = 0; private parts: Part[] = []; turning = false; readonly kit: Kit; readonly tops: readonly number[];
    constructor(kit: Kit, tops: readonly number[]) { this.kit = kit; this.tops = tops; }
    get part() { return this.parts[this.at]!; }
    get n() { return this.done.length; }
    has(i: number) { return this.done.includes(i); }
    left(of: number) { return Array.from({ length: of }, (_, i) => i).filter(i => !this.has(i)); }
    get busy() { return this.locks > 0 || this.turning || this.done.length >= this.part.of; }
    /** One thing is done: `act` is what is then seen. Unless `free`, nothing else can be taken until it has been seen. */
    did(i: number, act?: () => unknown, free = false) {
        if (this.has(i) || this.done.length >= this.part.of) return;
        this.done.push(i); this.pending++; if (!free) this.locks++; this.kit.changed();
        void Promise.resolve(act?.()).then(() => {
            this.pending--; if (!free) this.locks--; if (!this.kit.alive()) return;
            if (this.done.length >= this.part.of && !this.pending) void this.next(); else this.kit.changed();
        });
    }
    private async next() {
        if (this.turning) return;
        if (this.at === this.parts.length - 1) { await this.kit.wait(500); if (this.kit.alive()) this.kit.done(); return; }
        this.turning = true; const was = this.part.view; this.at++; this.done = []; this.part.begin(); this.kit.changed();
        if (was !== this.part.view) await this.kit.scene.frame(this.part.view);
        this.turning = false; if (!this.kit.alive()) return; if (this.done.length >= this.part.of && !this.pending) void this.next(); else this.kit.changed();
    }
    run(parts: Part[], saved: unknown): Run {
        this.parts = parts; const x = saved as { at?: unknown; done?: unknown } | undefined, tops = this.tops;
        if (parts.length !== tops.length || parts.some((p, i) => p.of !== tops[i])) throw new Error('parts');
        if (x && Number.isInteger(x.at) && (x.at as number) >= 0 && (x.at as number) < tops.length && Array.isArray(x.done)) {
            const at = x.at as number, done = x.done as unknown[];
            if (done.every(v => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 64) && new Set(done).size === done.length && done.length <= tops[at]!) {
                this.at = at; this.done = [...done as number[]];
                if (done.length === tops[at]) { if (at < tops.length - 1) { this.at++; this.done = []; } else this.done.pop(); }
            }
        }
        const p = () => this.part, sum = tops.reduce((a, b) => a + b, 0);
        return {
            begin: () => p().begin(), subject: () => p().view, ref: () => p().ref!,
            pieces: () => this.busy ? [] : p().pieces?.() ?? [], targets: id => p().targets?.(id) ?? [], tags: () => p().tags?.() ?? [],
            mark: () => this.busy ? undefined : p().mark?.(), own: () => this.busy ? undefined : p().own?.(), refuse: id => p().refuse?.(id), lift: id => p().lift?.(id), back: id => p().back?.(id),
            drop: (a, b) => { if (!this.busy) p().drop?.(a, b); }, tap: a => { if (!this.busy) p().tap?.(a); },
            task: () => { const w = p().task; return typeof w === 'function' ? w() : w; },
            count: () => ({ n: tops.slice(0, this.at).reduce((a, b) => a + b, 0) + this.done.length, of: sum }),
            hint: () => { if (this.busy) return undefined; if (p().hint) return p().hint!(); if (p().own?.()) return { own: true }; const q = p().pieces?.()[0]; return q && { piece: q.id, target: q.tap ? undefined : p().targets?.(q.id)[0]?.id }; },
            state: () => ({ at: this.at, done: this.done }),
        };
    }
}
/** A road through the picture, measured along itself. */
export class Road {
    readonly far: number[] = [0]; readonly pts: readonly (readonly [number, number])[];
    constructor(pts: readonly (readonly [number, number])[]) { this.pts = pts; for (let i = 1; i < pts.length; i++) this.far.push(this.far[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1])); }
    get length() { return this.far.at(-1)!; }
    at(s: number): [number, number] { const i = Math.max(1, this.far.findIndex(f => f >= s)); if (s >= this.length) return [...this.pts.at(-1)!] as [number, number]; const a = this.pts[i - 1]!, b = this.pts[i]!, t = Math.max(0, (s - this.far[i - 1]!) / (this.far[i]! - this.far[i - 1]!)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    /** The place on the road nearest to a point, looked for only between two distances. */
    near(p: readonly [number, number], from: number, to: number) { let best = from, d0 = 1e9; for (let s = from; s <= Math.min(to, this.length) + .01; s += .4) { const [x, z] = this.at(s), d = Math.hypot(x - p[0], z - p[1]); if (d < d0) { d0 = d; best = s; } } return best; }
    way(from: number, to: number): [number, number][] { return [...this.pts.filter((_, i) => this.far[i]! > from + .05 && this.far[i]! < to - .05).map(p => [...p] as [number, number]), this.at(to)]; }
}
/** Somebody is led along a road by the finger, from one ringed place to the next. He walks after it at his own pace and stays on the road. */
export function lead(told: Told, who: string, name: Words, road: Road, o: { speed?: number; /** he comes to the place with this number */ came?(n: number): unknown; tall?: number; /** who goes with him, each so far from him */ with?: readonly (readonly [string, number, number])[]; /** the ground he walks on stands so high */ y?: number } = {}) {
    const { kit } = told, sc = kit.scene, mark = (n: number) => road.far[Math.min(n, road.pts.length - 1)]!, up = o.y ?? 0; let pos = mark(told.n), goal = pos, going = false;
    const go = async () => {
        if (going) return; going = true;
        while (kit.alive() && told.n < road.pts.length - 1 && (goal > pos + .3 || goal >= mark(told.n + 1) - .01 && pos < mark(told.n + 1) - .01)) {
            const next = mark(told.n + 1), to = Math.min(goal, next); const way = road.way(pos, to); for (const [id, dx, dz] of o.with ?? []) void sc.walk(id, way.map(([x, z]) => [x + dx, z + dz]), o.speed ?? 9); await sc.walk(who, way, o.speed ?? 9); pos = to;
            if (kit.alive() && to >= next - .01) { const n = told.n; kit.sound('take', .8); told.did(n, () => o.came?.(n + 1), !o.came); if (n + 1 >= road.pts.length - 1) break; while (kit.alive() && told.busy) await kit.wait(60); }
        }
        going = false;
    };
    const send = (s: number) => { const n = told.n, top = mark(n + 1); let to = Math.max(goal, Math.min(s, mark(n + 2))); if (to > top - 1.4 && to < top) to = top; if (to > goal + .8 || to === top && goal < top) { goal = to; void go(); } };
    return {
        own: (): Own | undefined => { const p = sc.at(who); if (!p || told.n >= road.pts.length - 1) return undefined; const [x, z] = road.pts[told.n + 1]!; return {
            id: `lead.${who}`, kind: 'lead', name, at: [p[0], up + 2 * (o.tall ?? 1), p[2]], r: 2.6, goal: [x, up + .3, z],
            move: s => send(road.near([s.ground[0] + up * 1.2247, s.ground[1] + up * 1.2247], pos, mark(told.n + 1) + 6)), once: () => send(mark(told.n + 1)),
            trace: () => [[p[0], up + 1, p[2]] as P3, ...road.way(pos, mark(told.n + 1)).map(([a, b]) => [a, up + .3, b] as P3)],
        }; },
        /** where he stands when the part begins */ start: () => road.at(mark(told.n)),
    };
}
/** Rubbing: the finger goes to and fro over a thing until it is clean. */
export function rub(o: { id: string; name: Words; at: P3; r: number; need?: number; done(): void; step?(full: number): void }) {
    let full = 0, over = false; const need = o.need ?? 9, add = (v: number) => { if (over) return; const was = Math.floor(full * 4); full = Math.min(1, full + v); if (Math.floor(full * 4) !== was) o.step?.(full); if (full >= 1) { over = true; o.done(); } };
    return (): Own | undefined => over ? undefined : { id: o.id, kind: 'rub', name: o.name, at: o.at, r: o.r, full, move: s => add(Math.min(1.2, s.path) / need), once: () => add(.34) };
}
/** Gathering: the finger is swept over what lies about, and takes what it passes. What is left when nearly all is taken comes with it. `far` is how near it must pass, in cubits. */
export function gather(o: { id: string; name: Words; spots: readonly (readonly [number, number])[]; /** the share that is enough */ enough?: number; far?: number; at?(ground: [number, number]): void; done(): void; step(left: boolean[], full: number): void }) {
    const left = o.spots.map(() => true), need = Math.ceil(o.spots.length * (o.enough ?? .92)), far = o.far ?? 1.9; let got = 0, over = false, last: [number, number] | undefined;
    const take = (which: (p: readonly [number, number], i: number) => boolean) => { let n = 0; o.spots.forEach((p, i) => { if (left[i] && got + n < need && which(p, i)) { left[i] = false; n++; } }); if (!n) return; got += n; o.step(left, got / need); if (got >= need) { over = true; o.done(); } };
    const next = () => o.spots[Math.max(0, left.indexOf(true))]!, rest = () => o.spots.filter((_, i) => left[i]);
    return (): Own | undefined => over ? undefined : {
        id: o.id, kind: 'pull', name: o.name, at: [next()[0], .3, next()[1]], r: 1.8, about: 26, full: got / need, begin() { last = undefined; },
        move(s) { if (over) return; const [x, z] = s.ground, a = last ?? [x, z], dx = x - a[0], dz = z - a[1], l = dx * dx + dz * dz; last = [x, z]; o.at?.([x, z]); take(p => { const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l)) : 0; return Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1]) < far; }); },
        once() { const p = next(), some = rest().slice(0, Math.ceil(need / 3)); o.at?.([p[0], p[1]]); take(q => some.includes(q)); },
        trace: () => rest().map(p => [p[0], .1, p[1]] as P3),
    };
}
/** Holding on: something goes forward as long as the finger stays. What is gained is not lost when it lets go. A touch does a third of it. */
export function hold(o: { id: string; name: Words; at(): P3; r: number; ms: number; begin?(): void; end?(): void; done(): void; step?(full: number): void }) {
    let full = 0, over = false; const add = (v: number) => { if (over) return; full = Math.min(1, full + v); o.step?.(full); if (full >= 1) { over = true; o.end?.(); o.done(); } };
    return (): Own | undefined => over ? undefined : { id: o.id, kind: 'hold', name: o.name, at: o.at(), r: o.r, full, begin: () => o.begin?.(), move: s => add(Math.min(300, s.ms) / o.ms), end: () => o.end?.(), once: () => add(.34) };
}
/** Pulling: a bolt, a rope, a scroll, a door. It goes only its own way, as far as the finger draws it, and stays where it was left. `far` is the whole way in cubits. */
export function pull(o: { id: string; name: Words; at(): P3; r: number; dir: readonly [number, number]; far: number; done(): void; step?(full: number): void }) {
    let full = 0, over = false, last: [number, number] | undefined; const l = Math.hypot(o.dir[0], o.dir[1]), dx = o.dir[0] / l, dz = o.dir[1] / l;
    const add = (v: number) => { if (over || v <= 0) return; full = Math.min(1, full + v); o.step?.(full); if (full >= .985) { over = true; o.done(); } };
    return (): Own | undefined => over ? undefined : {
        id: o.id, kind: 'pull', name: o.name, at: o.at(), r: o.r, full, begin() { last = undefined; },
        move(s) { const was = last; last = [s.ground[0], s.ground[1]]; if (was) add(((last[0] - was[0]) * dx + (last[1] - was[1]) * dz) / o.far); },
        once: () => add(.34), trace: () => { const p = o.at(), n = Math.max(o.far * (1 - full) + 1, 3); return Array.from({ length: 9 }, (_, i): P3 => [p[0] + dx * n * i / 8, p[1], p[2] + dz * n * i / 8]); },
    };
}
/** Swinging round and letting go. It needs two turns; then it is let go anywhere in a wide arc. At a wrong moment the swing only slackens and is
 *  begun again, and the arc is wider the next time. Touched instead of swung, it goes round by itself and waits in the arc for the second touch. */
export function swing(kit: Kit, o: { id: string; name: Words; at(): P3; r: number; letGo(): number; turn(angle: number, speed: number): void; slack(): void; loose(): void }) {
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); let angle = o.letGo() + Math.PI, turned = 0, misses = 0, over = false, auto = false, waiting = false;
    const wide = () => Math.min(Math.PI, .95 + misses * .5), enough = () => Math.abs(turned) >= Math.PI * 3.6, ready = () => enough() && Math.abs(wrap(angle - o.letGo())) <= wide();
    const go = () => { if (over) return; if (ready()) { over = true; o.loose(); } else { if (enough()) misses++; turned = 0; o.slack(); } };
    return (): Own | undefined => over ? undefined : {
        id: o.id, kind: 'swing', name: o.name, at: o.at(), r: o.r, full: Math.min(1, Math.abs(turned) / (Math.PI * 3.6)), letGo: o.letGo(), wide: wide(), ready: ready(),
        begin() { turned = waiting ? turned : 0; },
        move(s) { if (auto) return; waiting = false; angle = s.angle; turned += s.turned; o.turn(angle, s.turned); },
        end() { if (!auto) go(); },
        once() {
            if (auto) return; if (waiting) { waiting = false; go(); return; }
            auto = true; const from = o.letGo() - Math.PI * 5; void kit.scene.tween(2400, u => { angle = from + u * Math.PI * 5; turned = u * Math.PI * 5; o.turn(angle, .3); }).then(() => { auto = false; waiting = true; if (kit.alive()) kit.changed(); });
        },
    };
}
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
/** Where a place stands on the glass, in cubits. */
export const glass = ([x, y, z]: P3) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2 / 2 - y * Math.sqrt(3) / 2] as const;
export interface Way { id: string; kind: 'lead' | 'pull'; name: Words; point(f: number): P3; r: number; from?: number; /** how near the line the finger must stay, in cubits on the glass */ near?: number; /** how far ahead it may reach at once */ ahead?: number;
    goal?(f: number): P3; /** where a touch alone brings it */ stop?(f: number): number; show(f: number, moving: boolean): void; done?(): void }
/** A thing that goes with the finger along its own line and stays where the finger leaves it. */
export function follow(kit: Kit, o: Way) {
    let f = o.from ?? 0, auto = false, over = false;
    const to = (t: number) => { if (over || t <= f) return; f = t >= .97 ? 1 : t; if (f === 1) over = true; o.show(f, f < 1); if (over) o.done?.(); };
    return (): Own | undefined => over || auto ? undefined : {
        id: o.id, kind: o.kind, name: o.name, at: o.point(f), r: o.r, full: f, goal: o.goal?.(f), trace: () => Array.from({ length: 22 }, (_, i) => o.point(mix(f, 1, i / 21))),
        move(s) {
            const [u, v] = uv(...s.ground); let best = f, d0 = o.near ?? 1.9;
            for (let t = f; t <= Math.min(1, f + (o.ahead ?? .3)) + .001; t += .01) { const [x, y] = glass(o.point(Math.min(1, t))), d = Math.hypot(u - x, v / 2 - y); if (d < d0) { d0 = d; best = Math.min(1, t); } }
            to(best);
        },
        end: () => { if (!over) o.show(f, false); },
        once() { const a = f, b = o.stop?.(f) ?? 1; auto = true; kit.changed(); void kit.scene.tween(Math.max(700, 2600 * (b - a)), t => o.show(mix(a, b, t), t < 1)).then(() => { auto = false; if (kit.alive()) { to(b); kit.changed(); } }); },
    };
}
