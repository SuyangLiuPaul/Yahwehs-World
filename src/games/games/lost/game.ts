import type { GameSpec, Kit, Ref, Run, StageDef } from '../../field/kit.ts';
import type { P3 } from '../../field/scene.ts';
import { hold, Told, type Part } from '../../field/steps.ts';
import { sized, uv } from '../../field/wild.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
import { at, pos, up } from './world.ts';

const ref = (v: number): Ref => ({ b: 42, c: 15, v });
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const along = (a: P3, b: P3, f: number): P3 => [mix(a[0],b[0],f), mix(a[1],b[1],f), mix(a[2],b[2],f)];
const unit = (x: number) => Math.max(0, Math.min(1, x));
// All gestures use the same plane as FieldScene.ground2, even on the sheep's back.
const glass = ([x,y,z]: P3) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2 / 2 - y * Math.sqrt(3) / 2] as const;
const line = (a: P3, b: P3) => Array.from({ length: 13 }, (_,i) => along(a,b,i / 12));
const stride = (f: number) => f >= 1 ? 0 : 1 + Math.floor(f * 12) % 2;

const ROWS = 11, LAST = .6;
function fold(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit,[ROWS]), back = (j: number) => -7.1 + 3.1 * j;
    const tip = (u: number) => pos(u,1.6,2.05), START = -8.2;
    let passed = 0, u = START;
    // three abreast and three deep: nine pass at a stroke
    const spot = (k: number): V.Point => [back(k % 3) + [.35,-.2,.1][Math.floor(k / 3)]!,-.1 + 1.7 * Math.floor(k / 3)];
    const one = (id: string, k: number, [a,b]: V.Point, step = 0) => { const c = k % 3; sc.thing(id,'flock' + c + step,() => sized(V.sheep(step,false,c),.86),pos(a,b)); };
    const flock = (id: string, n: number, d = 0, step = 0) => { for (let k = 0; k < 9; k++) { const [a,b] = spot(k); one(id + k,n + k,[a + d,b],step && 1 + (step + k) % 2); } };
    const lair = (n: number) => { const p = V.LAIR[n]; if (p) one('in' + n,n + 8,p); };
    const keeper = (step = 0) => { sc.move('rod',tip(u)); sc.thing('man','keeper' + step,() => V.keeper(step),pos(u - .95,-2.1)); };
    function sweep(p: number) {
        u = Math.max(u,Math.min(LAST,p)); keeper(u >= LAST ? 0 : 1 + Math.floor((u + 20) * 1.4) % 2);
        const was = passed;
        while (passed < 3 && u >= back(passed) + .36) { passed++; kit.sound('knock',.8 + passed * .12); }
        if (passed !== was && passed < 3) kit.changed();
    }
    function gate() {
        const n = T.n, from = spot(8), lies = V.LAIR[n];
        passed = 0;
        T.did(n,async () => {
            if (n % 3 === 0) kit.sound('sheep',.88 + n % 4 * .06);
            const before = u;
            await sc.tween(1750, f => {
                flock('row',n,20 * f,stride(f));
                // one of each company lies down where it can be seen; it goes in by the gate like the rest
                if (lies) { const g: V.Point = [5.6,2.6], [a,b,t] = f < .5 ? [from,g,f * 2] : [g,lies,f * 2 - 1]; one('row8',n + 8,[mix(a[0],b[0],t),mix(a[1],b[1],t)],stride(f)); }
                if (n < ROWS - 1) flock('next',n + 1,-20 * (1 - f),stride(f));
                u = mix(before,n < ROWS - 1 ? START : before,f); keeper(n < ROWS - 1 ? stride(f) : 0);
            });
            if (!kit.alive()) return;
            lair(n);
            for (let k = 0; k < 9; k++) { sc.drop('row' + k); sc.drop('next' + k); }
            if (n === ROWS - 1) { sc.drop('rod'); await kit.wait(4400); }
            else { u = START; flock('row',n + 1); }
        });
    }
    let automatic = false;
    const run = T.run([{
        get ref() { return ref(T.n ? 4 : 3); }, view: V.FOLD, of: ROWS,
        task: () => T.n === ROWS ? S.missing : S.count,
        begin() { V.fold(sc); for (let n = 0; n < T.n; n++) lair(n); flock('row',T.n); sc.thing('rod','rod',V.rod,tip(u)); keeper(); },
        tags: () => [{ id: 'total', at: pos(7.2,.2,3.9), strong: true, text: String(9 * T.n + 3 * passed) }],
        own: () => ({
            id: 'rod' + T.n, kind: 'pull', name: S.rod, at: tip(u), r: 1.6, full: passed / 3,
            trace: () => line(tip(u),tip(LAST)),
            move(s) {
                if (automatic) return;
                const [a,b] = uv(...s.ground);
                if (Math.abs(b / 2 - glass(tip(u))[1]) > 2.6) return;
                sweep(a); if (passed === 3) gate();
            },
            once() {
                if (automatic) return;
                automatic = true;
                const start = u;
                void sc.tween(910, f => sweep(mix(start,LAST,f))).then(() => {
                    automatic = false; if (kit.alive()) gate();
                });
            },
        }),
    }],saved);
    return { ...run, count: () => ({ n: T.n * 9 + passed * 3, of: 99 }) };
}

function search(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit,[4,4,4,6]);
    function hillside(route: V.Point[], i: number): Part {
        const point = (j: number) => pos(...route[j]!);
        let strength = 0;
        const ring = () => sc.thing('sound','wave' + strength,() => V.soundRing(strength),up(point(4),1.75));
        return {
            ref: ref(4), view: V.HILL, of: 4,
            task: () => T.n >= 3 ? S.turn : T.n === 1 ? S.tuft : S.tracks,
            begin() {
                V.hills(sc,i); sc.person('man',{...V.man,tool:'staff'},at(...route[T.n]!),i === 1 ? 0 : 3);
                if (T.n === 3) ring();
            },
            own() {
                const n = T.n, start = up(point(n),1.85), goal = up(point(n + 1),.35);
                const arrive = () => T.did(n, async () => {
                    if (n === 3) { strength = 7; ring(); kit.sound('sheep'); await kit.wait(950); if (kit.alive()) sc.drop('sound'); }
                    if (!kit.alive()) return;
                    await sc.walk('man',[at(...route[n + 1]!)],2.45);
                    if (!kit.alive()) return;
                    if (n === 2) { ring(); kit.sound('sheep',1.15); }
                    await kit.wait(n === 3 ? 1100 : 460);
                });
                if (n < 3) return {
                    id: 'trail' + i + n, kind: 'lead', name: S.man, at: start, goal, r: 2.1, once: arrive,
                    trace: () => line(start,goal),
                    move(s) {
                        const [u,v] = uv(...s.ground), [x,y] = glass(goal);
                        if (Math.hypot(u - x,v / 2 - y) < 1.35) arrive();
                    },
                };
                const [x,y] = glass(start), [a,b] = glass(up(point(4),1.75));
                const angle = Math.atan2(b - y,a - x), sign = i === 1 ? -1 : 1;
                const arc = (f: number) => {
                    const t = angle + sign * 1.8 * (1 - f);
                    return pos(x + Math.cos(t) * 2.08,2 * (y + Math.sin(t) * 2.08));
                };
                return {
                    id: 'listen' + i, kind: 'pull', name: S.man, at: start, r: 2.35, full: strength / 7,
                    trace: () => Array.from({length: 18},(_,j) => arc(j / 17)), once: arrive,
                    move(s) {
                        const [u,v] = uv(...s.ground);
                        if (Math.hypot(u - x,v / 2 - y) < .7) return;
                        const delta = Math.acos(Math.cos(s.angle - angle));
                        strength = Math.round(7 * unit(1 - delta / 1.9)); ring();
                        sc.act('man',{},sc.facing(s.ground[0] - at(x,2 * y)[0],s.ground[1] - at(x,2 * y)[1]));
                        if (delta < .29) arrive();
                    },
                };
            },
        };
    }
    let opened = 0;
    return T.run([...V.routes.map(hillside), {
        ref: ref(4), view: V.BUSH, of: 6, task: () => T.n === 6 ? S.free : T.n % 2 ? S.freeR : S.freeL,
        begin() {
            V.bush(sc); sc.person('man',{...V.man,pose:'give'},at(-5.75,1.3),3);
            for (let j = T.n; j < 6; j++) sc.thing('branch' + j,'thorn' + j,() => V.branch(j),V.twig(j));
        },
        own() {
            const n = T.n, id = 'branch' + n, a = V.twig(n), b = up(pos(V.side(n) * 4.2,2),.3);
            const pull = (f: number) => {
                opened = Math.max(opened,unit(f)); sc.move(id,along(a,b,opened));
                if (opened < .96) return;
                opened = 0;
                T.did(n,async () => {
                    kit.sound('cloth'); await sc.fly(id,pos(V.side(n) * 4.5,3.5),480,.3);
                    if (!kit.alive()) return;
                    sc.drop(id);
                    if (n === 5) { kit.sound('sheep'); await sc.fly('sheep',pos(.3,2.6),840,.46); await kit.wait(2400); }
                });
            };
            return { id, kind: 'pull', name: S.branch, at: along(a,b,opened), r: 1.5, full: opened,
                trace: () => line(along(a,b,opened),b), once: () => pull(1),
                move: s => pull((uv(...s.ground)[0] - glass(a)[0]) / (glass(b)[0] - glass(a)[0])) };
        },
    }],saved);
}

function home(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit,[1,3,3,3,1]);
    const sheep = pos(2.65,3), shoulders = pos(-2.45,0,3.55);
    function crossing(i: number): Part {
        const foot = (u: number) => pos(u,2,V.stepHeight(u,i));
        const show = (u: number, step = 0, tilt = 0) => sc.thing('man','walk' + step + '.' + tilt,() => V.carrier(step,tilt),foot(u));
        let progress = 0, leaning = false;
        return {
            ref: ref(5), view: V.ROAD, of: 3, task: () => leaning ? S.level : i === 1 ? S.ford : S.carry,
            begin() { V.road(sc,i); void sc.frame(V.ROAD,true); show(-8.1 + T.n * 5.4); },
            own() {
                const n = T.n, start = -8.1 + n * 5.4, end = start + 5.4;
                const hand = (u: number) => pos(u,2,4.1);
                function travel(f: number) {
                    progress = Math.max(progress,unit(f)); show(mix(start,end,progress),stride(progress));
                    if (progress < .96) return;
                    progress = 0;
                    T.did(n,async () => {
                        show(end); kit.sound('stone',.73 + n * .1);
                        await kit.wait(n === 2 ? 1750 : 720);
                    });
                }
                const steady = (off: boolean) => { if (leaning !== off) { leaning = off; kit.changed(); } };
                return {
                    id: 'carry' + i + n, kind: 'lead', name: S.sheep, at: hand(mix(start,end,progress)), r: 2.15, goal: hand(end),
                    trace: () => line(hand(mix(start,end,progress)),hand(end)),
                    move(s) {
                        const [u,v] = uv(...s.ground), delta = v / 2 - glass(hand(u))[1];
                        steady(Math.abs(delta) > 1.08);
                        if (leaning) show(mix(start,end,progress),0,-Math.sign(delta));
                        else travel((u - start) / 5.4);
                    },
                    end() { steady(false); show(mix(start,end,progress)); },
                    once() { steady(false); travel(1); },
                };
            },
        };
    }
    return T.run([{
        ref: ref(5), view: V.LIFT, of: 1, task: S.lift,
        begin() {
            V.bush(sc); sc.person('man',{...V.man,pose:'raise'},at(-2.45,0),3);
            sc.thing('sheep','loose',V.sheep,sheep);
        },
        pieces: () => [{ id: 'sheep', name: S.sheep, at: up(sheep,1.36), r: 2.1 }],
        targets: () => [{ id: 'shoulders', name: S.man, at: shoulders, r: 1.88 }],
        mark: () => ({ piece: 'sheep', target: 'shoulders' }),
        drop(id,to) {
            if (id !== 'sheep' || to !== 'shoulders') return;
            T.did(0,async () => {
                await sc.fly(id,pos(-2.45,-.76,2.63),780,.7);
                if (!kit.alive()) return;
                sc.thing('sheep','across',V.load,pos(-2.45,0)); kit.sound('sheep'); await kit.wait(2300);
            });
        },
    }, ...[0,1,2].map(crossing), {
        ref: ref(6), view: V.YARD, of: 1, task: () => T.n ? S.came : S.welcome,
        begin() { V.yard(sc); },
        pieces: () => [{ id: 'man', name: S.man, tap: true, at: pos(0,3,2.5), r: 2.6 }],
        tap(id) {
            if (id !== 'man') return;
            T.did(0,async () => {
                await Promise.all([-1,1].map(async (s,i) => {
                    const who = 'friend' + i;
                    sc.person(who,{...V.neighbour(i),pose:'stand'},at(s * 9,6),s > 0 ? 0 : 3);
                    await sc.walk(who,[at(s * 4.3,5.7),at(s * 3.6,2.8)],2.45);
                    if (kit.alive()) sc.act(who,{pose:'raise'},s > 0 ? 0 : 3);
                }));
                await kit.wait(4300);
            });
        },
    }],saved);
}

function house(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit,[1,1,3,1,3,1,3,1,3,1]);
    const pile = (j: number, n: number) => sc.thing('straw' + j,'straw' + j + '.' + n,() => V.straw(j,n),V.strawAt[j]!);
    const lamp = (p: P3, lit = true) => {
        sc.thing('lamp',lit ? 'lit' : 'unlit',() => V.lamp(lit),p);
        sc.setFlames(lit ? [V.light(p)] : []);
    };
    function scene(corner: number, sweeping = false, lit = true) {
        V.search(sc,Math.min(3,sweeping || !corner ? corner : corner - 1));
        V.strawAt.forEach((_,j) => pile(j,j < corner ? V.STROKES * 2 : j === corner && sweeping ? T.n * 2 : 0));
        lamp(V.wickAt[corner + Number(sweeping)]!,lit);
    }
    const light = hold({
        id: 'wick', name: S.lamp, r: 1.74, ms: 2650, at: () => up(V.wickAt[0]!, .6),
        done: () => T.did(0,async () => { lamp(V.wickAt[0]!); kit.sound('take'); await kit.wait(1650); }),
    });
    function corner(j: number): Part[] {
        const a = V.wickAt[j]!, b = V.wickAt[j + 1]!, p = V.strawAt[j]!;
        const [x,y] = glass(a), [u,v] = glass(b), length = (u - x) ** 2 + (v - y) ** 2;
        let held = a, last = 0, rubbed = 0; const side = j === 2 ? -1 : 1, by = V.stands[j]!;
        const broom = (offset = 0) => {
            const [cx,cy] = uv(p[0],p[2]);
            sc.thing('broom','broom' + side,() => V.broom(side),pos(cx + offset,cy + .4,.32));
        };
        function sweep(by: number) {
            const before = rubbed;
            rubbed = unit(rubbed + by);
            if (before < .5 && rubbed >= .5) pile(j,T.n * 2 + 1);
            if (rubbed < 1) return;
            rubbed = 0;
            T.did(T.n,async () => {
                kit.sound('cloth',.83 + T.n * .06); pile(j,T.n * 2);
                sc.puff(p); await kit.wait(320);
                if (!kit.alive()) return;
                if (T.n < V.STROKES) { broom(); return; }
                if (j === 1) { const [cx,cy] = uv(p[0],p[2]); sc.thing('sherd','sherd',V.sherd,pos(cx - .3,cy + .2,.24)); kit.sound('stone',1.3); }
                if (j < 3) { kit.say(j === 1 ? S.sherd : S.notHere); await kit.wait(1700); }
            });
        }
        const deliver = () => T.did(0,async () => {
            const start = held; void sc.walk('woman',[at(...by)],5);
            await sc.tween(790,f => lamp(up(along(start,b,f),.7 * Math.sin(f * Math.PI))));
            await kit.wait(640);
        });
        return [{
            ref: ref(8), view: V.ROOM, of: 1, task: S.move, begin() { scene(j); },
            own: () => ({
                id: 'lamp' + j, kind: 'lead', name: S.lamp, at: up(held,.5), goal: up(b,.5), r: 1.8,
                once: deliver, trace: () => line(up(held,.5),up(b,.5)),
                move(s) {
                    const [m,n] = uv(...s.ground), t = n / 2 + .433;
                    const f = unit(((m - x) * (u - x) + (t - y) * (v - y)) / length);
                    held = up(along(a,b,f),Math.sin(Math.PI * f) * .64); lamp(held);
                    if (j) { const was = V.stands[j - 1]!; void sc.walk('woman',[at(mix(was[0],by[0],f),mix(was[1],by[1],f))],5); }
                    if (Math.hypot(m - u,t - v) < 1.08) deliver();
                },
            }),
        }, {
            ref: ref(8), view: V.ROOM, of: V.STROKES, task: S.sweep,
            begin() { scene(j,true); broom(); },
            own: () => ({
                id: 'sweep' + j + '.' + T.n, kind: 'rub', name: S.broom, at: up(p,.33), r: 2.15, full: rubbed,
                begin() { last = 0; },
                move(s) {
                    const [m,n] = uv(...s.ground), [a,b] = glass(up(p,.33));
                    if (Math.abs(n / 2 - b) > 1.86) return;
                    const dx = Math.max(-1.72,Math.min(1.72,m - a));
                    broom(dx); const went = Math.abs(dx - last); last = dx; sweep(went / 9);
                },
                once: () => sweep(1),
            }),
        }];
    }
    const coin = V.strawAt[3]!; let shining = false;
    return T.run([{
        ref: ref(8), view: V.ROOM, of: 1, task: S.light, begin() { scene(0,false,false); }, own: light,
    }, ...[0,1,2,3].flatMap(corner), {
        ref: ref(8), view: V.ROOM, of: 1, task: S.glint,
        begin() {
            scene(4); sc.thing('tenth','silver',V.coin,coin);
            shining = true; sc.thing('glint','glint0',V.glint,coin);
            void sc.tween(90000,f => { if (shining) { const big = Math.floor(f * 180) % 2 === 1; sc.thing('glint',big ? 'glint1' : 'glint0',() => V.glint(big),coin); } });
        },
        pieces: () => [{ id: 'tenth', name: S.coin, tap: true, at: up(coin,.38), r: 1.7 }],
        tap(id) {
            if (id !== 'tenth') return;
            T.did(0,async () => {
                shining = false; sc.drop('glint'); kit.sound('take'); await sc.fly(id,up(coin,2.7),920,.55); await kit.wait(2100);
            });
        },
    }],saved);
}

function friends(kit: Kit, saved?: unknown): Run {
    const sc = kit.scene, T = new Told(kit,[1,1,3]);
    const latch = (f: number): P3 => [-6.12 - f * 2.3,2.22,3.38 - f * 2.1];
    const door = (n: number) => sc.thing('door','door' + n,() => V.door(n),V.hinges);
    let opened = 0;
    function open(f: number) {
        opened = Math.max(opened,unit(f)); door(Math.round(opened * 12));
        if (opened >= .95) T.did(0,async () => { kit.sound('knock',.75); door(12); await kit.wait(1250); });
    }
    const come = (i: number) => sc.person('friend' + i,V.neighbour(i,true),V.guests[i]!,3,.23);
    // she calls three times, and each time one of them comes in
    const calls = V.guests.map((_,i) => hold({
        id: 'call' + i, name: S.woman, r: 1.85, at: () => pos(2.05,-1.7,2.48), ms: 1150,
        begin() { sc.act('woman',{pose:'raise'}); },
        done: () => T.did(i,async () => {
            const who = 'friend' + i;
            kit.sound('knock',1 + i * .1);
            sc.person(who,{ ...V.neighbour(i,true),pose:'stand' },[-7.55,2.55],3,.23);
            // Pass the sill. Go round the left end of the cloth before turning towards the host.
            const way: V.Point[] = [[-5,2.55],at(-5.22,-.25),V.guests[i]!];
            await sc.walk(who,way,4.2);
            if (!kit.alive()) return;
            sc.act(who,{pose:'raise'},3); if (i === 2) { kit.sound('chime',.8); await kit.wait(3700); } else sc.act('woman',{pose:'give'});
        }),
    }));
    return T.run([{
        ref: ref(9), view: V.MONEY, of: 1, task: S.lay,
        begin() { V.coins(sc,false); },
        pieces: () => [{ id:'tenth', name:S.coin, at:V.found, r:1.42 }],
        targets: () => [{ id:'place', name:S.place, at:V.place(9), r:1.46 }],
        mark: () => ({piece:'tenth',target:'place'}),
        drop(id,to) {
            if (id !== 'tenth' || to !== 'place') return;
            T.did(0,async () => { await sc.fly(id,V.place(9),620,.4); kit.sound('take'); await kit.wait(2000); });
        },
    },{
        ref: ref(9), view: V.ROOM, of: 1, task: S.door,
        begin() { V.coins(sc,true); door(0); void sc.frame(V.ROOM,true); },
        own: () => ({
            id: 'door', kind: 'pull', at: latch(opened), name: S.latch, r: 1.68, full: opened,
            trace: () => line(latch(opened),latch(1)), once: () => open(1),
            move(s) { open((glass(latch(0))[1] - uv(...s.ground)[1] / 2) / (glass(latch(0))[1] - glass(latch(1))[1])); },
        }),
    },{
        ref: ref(9), view: V.ROOM, of: 3, task: () => T.n === 3 ? S.all : S.call,
        begin() { V.coins(sc,true); door(12); for (let i = 0; i < T.n; i++) come(i); }, own: () => calls[T.n]?.(),
    }],saved);
}
const stage = (n: 1 | 2 | 3 | 4 | 5, v: number, make: StageDef['make']): StageDef => ({
    id: 'l' + n, ref: ref(v), title: S[`t${n}`], lead: S[`lead${n}`], make,
    says: S[`says${n}`], likely: S[`likely${n}`], ours: S[`ours${n}`],
});
export const lost: GameSpec = {
    id: 'lost', book: 'Luke', title: S.title, chapter: S.chapter, intro: S.intro, how: S.how,
    look: V.LOOK, coast: V.COAST,
    stages: [{ ...stage(1,4,fold), finds: S.finds1 }, stage(2,4,search), stage(3,5,home),
        { ...stage(4,8,house), finds: S.finds4 },
        { ...stage(5,9,friends), reading: [ref(7),ref(10)] }],
    title_: kit => V.cover(kit.scene),
    finish: { title: S.done, line: S.end, ref: ref(10), draw: kit => V.gathering(kit.scene) },
};
