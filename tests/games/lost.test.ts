import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lost } from '../../src/games/games/lost/game.ts';
import * as V from '../../src/games/games/lost/world.ts';
import type { Kit, Run } from '../../src/games/field/kit.ts';
import type { P3, Subject } from '../../src/games/field/scene.ts';
import type { Box } from '../../src/games/core/contracts.ts';
import { folkBoxes, beastBoxes } from '../../src/games/field/people.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';

const cards = JSON.parse(readFileSync('public/data/games/lost-cards.json', 'utf8'));
const settle = async () => { for (let j = 0; j < 40; j++) await Promise.resolve(); };
type Visible = { boxes: Box[]; p: P3 };
function field() {
    const figures = new Map<string, Visible>(), seen: number[] = [];
    let base: Box[] = [], land = 0, done = 0, run: Run;
    const place = (id: string, boxes: Box[], p: P3) => figures.set(id, { boxes, p });
    const scene = {
        clear() { figures.clear(); }, setGround() {}, setDim() {}, setWays() {}, setShade() {}, frame() {}, puff() {},
        setFlames(f: unknown[]) { assert.ok(f.length <= 8); },
        setCountry(b: Box[]) { land = b.length; }, setStatics(b: Box[]) { base = b; },
        thing(id: string, _: string, make: () => Box[], p: P3) { place(id, make(), p); },
        person(id: string, w: Parameters<typeof folkBoxes>[0], [x,z]: V.Point, q = 0, h = 0) { place(id, folkBoxes(w, q), [x,h,z]); },
        beast(id: string, w: Parameters<typeof beastBoxes>[0], [x,z]: V.Point, q = 0) { place(id, beastBoxes(w, q), [x,0,z]); },
        move(id: string, p: P3) { figures.get(id)!.p = p; }, at(id: string) { return figures.get(id)?.p; }, drop(id: string) { figures.delete(id); }, act() {}, facing() { return 0; },
        async fly(id: string, p: P3) { figures.get(id)!.p = p; },
        async walk(id: string, path: V.Point[]) { const [x,z] = path.at(-1)!; figures.get(id)!.p = [x,0,z]; },
        async tween(_: number, f: (x: number) => void) { f(.5); f(1); },
    };
    const kit = {
        scene, alive: () => true, sound() {}, say() {}, wait: async () => {}, done() { done++; },
        changed() { seen.push(run.ref!().v); },
    } as unknown as Kit;
    return { kit, figures, seen, get scenery() { return base; }, get finished() { return done; },
        start(i: number, save?: unknown) { run = lost.stages[i]!.make(kit, save); run.begin(); return run; },
        triangles() { return 2 + 6 * (land + base.length + [...figures.values()].reduce((n, a) => n + a.boxes.length, 0)); } };
}
function projection(s: Subject, height: number, width = 375) {
    // playCard at 60 + at most 36dvh + 8. Allow four 18.75px lines, 20px padding/borders, 12px bottom and 8px gap.
    const zoom = Math.min(s.max!, (width - 12) / (s.u[1] - s.u[0]), height / (s.y[1] - s.y[0]));
    return { zoom, screen([x,h,z]: P3) {
        return [width / 2 + ((x-z) * Math.SQRT1_2 - (s.u[0]+s.u[1])/2) * zoom,
            height / 2 + ((s.y[0]+s.y[1])/2 + (x+z) * Math.SQRT1_2/2 - h*Math.sqrt(3)/2) * zoom] as const;
    } };
}
test('Lost at 375×667 • project the figures, gestures and target rings at every saved step', async () => {
    const faults = new Set<string>();
    for (let i = 0; i < 5; i++) {
        const b = field(), r = b.start(i);
        let x0 = 375, x1 = 0, y0 = 667, y1 = 0, tris = 0, moves = 0;
        for (; moves < 90 && !b.finished; moves++) {
            const again = field().start(i, JSON.parse(JSON.stringify(r.state())));
            assert.deepEqual([again.count(), again.hint(), again.task(), again.ref!()], [r.count(), r.hint(), r.task(), r.ref!()]);
            assert.ok(cards['42.15.' + r.ref!().v]);
            tris = Math.max(tris, b.triangles());
            for (const [width,h] of [[375,244],[375,360],[375,440],[768,570],[876,604],[1036,704]] as const) {
                const {screen, zoom} = projection(r.subject(), h,width);
                const check = (id: string, p: P3, size = 0, top = size, bottom = size) => {
                    const [x, y] = screen(p);
                    if (h === 244) { x0 = Math.min(x0, x-size); x1 = Math.max(x1, x+size); y0 = Math.min(y0, y-top); y1 = Math.max(y1, y+bottom); }
                    if (x-size < 2 || x+size > width - 2 || y-top < 0 || y+bottom > h) faults.add('l'+(i+1)+' '+id+' '+width+'×'+h);
                };
                for (const [id, {boxes, p}] of b.figures) for (const [x,y,z,w,l,d,k] of boxes) {
                    assert.ok(PALETTE[k.split('@')[0]!], k);
                    for (const dx of [x,x+w]) for (const dz of [z,z+d]) for (const dy of [y,y+l])
                        check(id, [p[0]+dx,p[1]+dy,p[2]+dz]);
                }
                const o = r.own?.();
                if (o) {
                    check(o.id, o.at, Math.max(24, o.r * zoom) * (o.goal ? 1 : 1.12));
                    if (o.goal) check('ring', o.goal, Math.max(24, zoom*1.9));
                }
                for (const p of o?.trace?.() ?? []) check(o!.id,p);
                for (const p of r.pieces()) {
                    check(p.id, p.at, Math.max(24, p.r * zoom));
                    for (const g of r.targets(p.id)) check('goal', g.at, Math.max(24, g.r * zoom));
                }
                for (const t of r.tags()) check(t.id, t.at, 0, 27, 0);
            }
            const own = r.own?.();
            if (own) {
                own.begin?.();
                const {screen,zoom} = projection(r.subject(),244);
                const [cx,cy] = screen(own.at), [ox,oy] = screen([0,0,0]);
                const radius = Math.max(24,own.r * zoom);
                const path = own.kind === 'rub' ? Array.from({length:9},(_,j)=>[cx + (j % 2 ? .6 : -.6) * radius,cy + (j / 8 - .5) * .7 * radius] as const)
                    : own.trace?.().map(screen) ?? Array.from({length:50},()=>[cx,cy] as const);
                let [lx,ly] = path[0]!;
                assert.ok(Math.hypot(cx-lx,cy-ly) <= radius*1.4);
                for (const [px,py] of path.slice(1)) {
                    const step = r.own?.();
                    if (step?.id !== own.id) break;
                    const ground = V.at((px-ox)/zoom,(py-oy)*2/zoom);
                    step.move?.({ground,ms:90,path:Math.hypot(px-lx,py-ly)/radius,angle:Math.atan2(py-cy,px-cx),turned:0});
                    lx=px; ly=py;
                }
            } else {
                const h = r.hint()!, p = r.pieces().find(p=>p.id === h.piece)!;
                if (p.tap) r.tap!(p.id);
                else r.drop(p.id,h.target!);
            }
            await settle();
            assert.equal(r.count().n,(moves + 1) * (i ? 1 : 9), r.task().en);
        }
        console.log('Lost',i+1,moves,'steps, x/y bounds in 375×244', [x0,x1,y0,y1].map(a=>a.toFixed(1)), 'max triangles',tris);
        assert.equal(b.finished,1); assert.ok(tris < 120000);
        if (i === 0) assert.equal(r.tags()[0]!.text,'99');
        if (i === 2) assert.deepEqual([...new Set(b.seen)], [5,6]);
        if (i === 4) assert.equal([...b.figures.keys()].filter(id=>id.startsWith('friend')).length,3);
    }
    assert.deepEqual([...faults],[]);
});
test('The rod counts each back once. Turning away shrinks the sound ring. A tilted load stops and recovers.', () => {
    const move = (r: Run,u: number,v: number,angle = 0) =>
        r.own!()!.move!({ground:V.at(u,v),ms:90,path:1,angle,turned:0});
    const fold = field().start(0);
    for (const u of [-6,-7,-6]) move(fold,u,-1.7);
    assert.equal(fold.count().n,3);
    move(fold,-3,-1.7); assert.equal(fold.count().n,6);
    const hill = field().start(1,{at:0,done:[0,1,2]});
    move(hill,6,-5,.4);
    const near = hill.own!()!.full!;
    move(hill,2,-5,Math.PI); assert.ok(near > hill.own!()!.full!);
    const b = field(), path = b.start(2,{at:1,done:[]});
    const start = b.figures.get('man')!.p;
    move(path,-3,3); assert.deepEqual(b.figures.get('man')!.p,start);
    assert.equal(path.count().n,1);
    move(path,-2.7,-5.1); assert.equal(path.count().n,2);
});
test('The tenth coin joins exactly nine. Two readings lead to a choice of complete verses from Luke.', () => {
    const b = field(), r = b.start(4);
    const coins = [...b.figures.keys()].filter(id=>id.startsWith('coin'));
    assert.equal(coins.length,9); assert.ok(b.figures.has('tenth'));
    r.drop('tenth','elsewhere'); assert.equal(r.count().n,0);
    assert.deepEqual(lost.stages[4]!.reading?.map(r => r.v),[7,10]);
    const q = JSON.parse(readFileSync('src/checks/checks.json','utf8')).find((q: {id:string})=>q.id === 'lost.l5');
    for (const [lang,ed] of Object.entries({en:'bsb-yhwh','zh-Hans':'cuvs-yhwh','zh-Hant':'cuvs-yhwh-tr',ru:'rst-yhwh'})) {
        assert.deepEqual(q.choices.map((c: Record<string,string>)=>c[lang]),[4,5,6].map(v=>cards['42.15.'+v][ed]));
    }
});

test('The coin and the reflected light have a clear sight line past the room furnishings', () => {
    const b = field();
    b.start(3,{ at:9, done:[] });
    const [x,y,z] = b.figures.get('tenth')!.p;
    // Look from the centre of the coin to the field camera at 30° elevation and 45° yaw.
    for (const h of [.21,.8]) {
        const blocked = b.scenery.filter(([a,b,c,w,l,d]) => {
            const rise = Math.sqrt(2 / 3);
            const enter = Math.max(0,a-x,(b-y-h)/rise,c-z);
            return enter < Math.min(a+w-x,(b+l-y-h)/rise,c+d-z);
        });
        assert.deepEqual(blocked,[]);
    }
});
