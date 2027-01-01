import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drinks, gideon, watchAway } from '../../src/games/games/gideon/game.ts';
import * as V from '../../src/games/games/gideon/world.ts';
import type { Kit, Run } from '../../src/games/field/kit.ts';
import type { P3, Subject } from '../../src/games/field/scene.ts';
import type { Box } from '../../src/games/core/contracts.ts';
import { folkBoxes, beastBoxes } from '../../src/games/field/people.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';

const cards = JSON.parse(readFileSync('public/data/games/gideon-cards.json', 'utf8'));
const settle = async () => { for (let j = 0; j < 40; j++) await Promise.resolve(); };
type Visible = { boxes: Box[]; p: P3 };
function field() {
    const figures = new Map<string, Visible>(), seen: number[] = [];
    let base = 0, land = 0, done = 0, run: Run;
    const place = (id: string, boxes: Box[], p: P3) => figures.set(id, { boxes, p });
    const scene = {
        clear() { figures.clear(); }, setGround() {}, setDim() {}, setWays() {}, setShade() {}, frame() {}, puff() {},
        setFlames(f: unknown[]) { assert.ok(f.length <= 8); },
        setCountry(b: Box[]) { land = b.length; }, setStatics(b: Box[]) { base = b.length; },
        thing(id: string, _: string, make: () => Box[], p: P3) { place(id, make(), p); },
        person(id: string, w: Parameters<typeof folkBoxes>[0], [x,z]: V.Point, q = 0, h = 0) { place(id, folkBoxes(w, q), [x,h,z]); },
        beast(id: string, w: Parameters<typeof beastBoxes>[0], [x,z]: V.Point, q = 0) { place(id, beastBoxes(w, q), [x,0,z]); },
        move(id: string, p: P3) { figures.get(id)!.p = p; }, at(id: string) { return figures.get(id)?.p; }, drop(id: string) { figures.delete(id); }, act() {},
        async fly(id: string, p: P3) { figures.get(id)!.p = p; },
        async walk(id: string, path: V.Point[]) { const [x,z] = path.at(-1)!; figures.get(id)!.p = [x,0,z]; },
        async tween(_: number, f: (x: number) => void) { f(.5); f(1); },
    };
    const kit = {
        scene, alive: () => true, sound() {}, say() {}, wait: async () => {}, done() { done++; },
        changed() { seen.push(run.ref!().v); },
    } as unknown as Kit;
    return { kit, figures, seen, get finished() { return done; },
        start(i: number, save?: unknown) { run = gideon.stages[i]!.make(kit, save); run.begin(); return run; },
        triangles() { return 2 + 6 * (land + base + [...figures.values()].reduce((n, a) => n + a.boxes.length, 0)); } };
}
function projection(s: Subject, height: number) {
    // playCard at 60 + at most 36dvh + 8. Allow four 18.75px lines, 20px padding/borders, 12px bottom and 8px gap.
    const zoom = Math.min(s.max!, 363 / (s.u[1] - s.u[0]), height / (s.y[1] - s.y[0]));
    return { zoom, screen([x,h,z]: P3) {
        return [187.5 + ((x-z) * Math.SQRT1_2 - (s.u[0]+s.u[1])/2) * zoom,
            height / 2 + ((s.y[0]+s.y[1])/2 + (x+z) * Math.SQRT1_2/2 - h*Math.sqrt(3)/2) * zoom] as const;
    } };
}
test('Gideon at 375×667 • project the figures, gestures and target rings at every saved step', async () => {
    const faults = new Set<string>();
    for (let i = 0; i < 5; i++) {
        const b = field(), r = b.start(i);
        let x0 = 375, x1 = 0, y0 = 667, y1 = 0, tris = 0, moves = 0;
        for (; moves < 90 && !b.finished; moves++) {
            const again = field().start(i, JSON.parse(JSON.stringify(r.state())));
            assert.deepEqual([again.count(), again.hint(), again.task(), again.ref!()], [r.count(), r.hint(), r.task(), r.ref!()]);
            assert.ok(cards['7.7.' + r.ref!().v]);
            tris = Math.max(tris, b.triangles());
            for (const h of [244, 360]) {
                const {screen, zoom} = projection(r.subject(), h);
                const check = (id: string, p: P3, size = 0, top = size, bottom = size) => {
                    const [x, y] = screen(p);
                    if (h === 244) { x0 = Math.min(x0, x-size); x1 = Math.max(x1, x+size); y0 = Math.min(y0, y-top); y1 = Math.max(y1, y+bottom); }
                    if (x-size < 2 || x+size > 373 || y-top < 0 || y+bottom > h) faults.add('g'+(i+1)+' '+id);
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
                for (const p of r.pieces()) {
                    check(p.id, p.at, Math.max(24, p.r * zoom));
                    for (const g of r.targets(p.id)) check('goal', g.at, Math.max(24, g.r * zoom));
                }
                for (const t of r.tags()) check(t.id, t.at, 0, 27, 0);
            }
            const o = r.own?.();
            if (o) {
                o.begin?.();
                for (const [x,y,z] of o.trace?.() ?? Array.from({length: 24}, () => o.at)) {
                    const d = y * Math.sqrt(1.5);
                    o.move?.({ground: [x-d,z-d], ms: 180, turned: 0, path: 0, angle: 0});
                    if (!r.own?.()) break;
                }
            } else {
                const p = r.pieces().at(-1)!;
                if (p.tap) r.tap!(p.id);
                else r.drop(p.id, i === 1 ? r.hint()!.target! : r.targets(p.id)[0]!.id);
            }
            await settle();
            assert.equal(r.count().n, moves + 1, r.task().en);
        }
        console.log('Gideon', i+1, moves, 'steps, x/y bounds in 375×244', [x0,x1,y0,y1].map(a => a.toFixed(1)), 'max triangles', tris);
        assert.equal(b.finished, 1); assert.ok(tris < 120000);
        if (i === 4) assert.deepEqual([...new Set(b.seen)], [19,20,21,22]);
    }
    assert.deepEqual([...faults], []);
});
test('The two ways of drinking stay distinct. Sending either man to the wrong bank keeps his turn.', async () => {
    for (const i of [0,1]) {
        const b = field(), r = b.start(1, {at: 0, done: i ? [0] : []});
        const before = r.state();
        r.drop('drink', drinks[i] ? 'knees' : 'hand'); await settle();
        assert.deepEqual(r.state(), before); assert.equal(r.count().n, i);
        assert.equal(r.hint()!.target, drinks[i] ? 'hand' : 'knees');
    }
});
test('Gideon and Purah freeze mid-step while the watchman faces them, then resume together', () => {
    const original = { window: globalThis.window, performance: globalThis.performance, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };
    let ms = 0, active = false, tick = () => {};
    try {
        Object.assign(globalThis, {
            window: {}, performance: { now: () => ms },
            setInterval(f: () => void) { tick = f; active = true; return 7; },
            clearInterval() { active = false; },
        });
        const b = field(), r = b.start(2);
        const pair = () => ['gideon', 'purah'].map(id => b.figures.get(id)!.p);
        r.own!()!.once();
        const before = pair();
        ms = 3900; tick();
        r.own!()!.once();
        assert.deepEqual(pair(), before);
        ms = 6000; tick();
        r.own!()!.once();
        pair().forEach((p,i) => assert.notDeepEqual(p, before[i]));
        r.dispose!(); assert.equal(active, false);
    } finally { Object.assign(globalThis, original); }
    assert.deepEqual([0, 3599, 3600, 5899, 5900].map(watchAway), [true,true,false,false,true]);
});
test('Judges 7:2 frames the story. No one leaves his post when the camp runs.', async () => {
    assert.equal(gideon.finish.ref.v, 2);
    const b = field(), r = b.start(4, {at: 1, done: [1,3,2,7,4,6,5,8]});
    const places = () => Array.from({length:9}, (_,i) => b.figures.get('rank'+i)!.p);
    const before = places();
    r.tap!('jar0'); await settle();
    assert.deepEqual(places(), before); assert.equal(b.finished, 1);
    assert.ok([...b.figures.keys()].every(id => !id.startsWith('camp')));
    assert.equal(r.ref!().v, 22);
    gideon.finish.draw(b.kit); assert.deepEqual(places(), before);
});
