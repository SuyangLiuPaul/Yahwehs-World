import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rebekah, thirst } from '../../src/games/games/rebekah/game.ts';
import * as V from '../../src/games/games/rebekah/world.ts';
import type { Kit, Run } from '../../src/games/field/kit.ts';
import type { P3, Subject } from '../../src/games/field/scene.ts';
import type { Box } from '../../src/games/core/contracts.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';

const cards = JSON.parse(readFileSync('public/data/games/rebekah-cards.json', 'utf8'));
const settle = async () => { for (let j = 0; j < 120; j++) await Promise.resolve(); };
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
        move(id: string, p: P3) { figures.get(id)!.p = p; }, at(id: string) { return figures.get(id)?.p; }, drop(id: string) { figures.delete(id); }, has(id: string) { return figures.has(id); },
        async fly(id: string, p: P3) { figures.get(id)!.p = p; },
        async tween(_: number, f: (x: number) => void) { f(.5); f(1); },
    };
    const kit = {
        scene, alive: () => true, sound() {}, say() {}, wait: async () => {}, done() { done++; },
        changed() { seen.push(run.ref!().v); },
    } as unknown as Kit;
    return { kit, figures, seen, get scenery() { return base; }, get finished() { return done; },
        start(i: number, save?: unknown) { run = rebekah.stages[i]!.make(kit, save); run.begin(); return run; },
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
test('Rebekah at 375×667 • figures, gestures and rings at every saved step, played to the end', async () => {
    const faults = new Set<string>();
    for (let i = 0; i < 5; i++) {
        const b = field(), r = b.start(i);
        let tris = 0, moves = 0;
        for (; moves < 90 && !b.finished; moves++) {
            const again = field().start(i, JSON.parse(JSON.stringify(r.state())));
            assert.deepEqual([again.count(), again.hint(), again.task(), again.ref!()], [r.count(), r.hint(), r.task(), r.ref!()]);
            assert.ok(cards['1.24.' + r.ref!().v]);
            tris = Math.max(tris, b.triangles());
            for (const [width,h] of [[375,244],[375,360],[375,440],[768,570],[876,604],[1036,704]] as const) {
                const {screen, zoom} = projection(r.subject(), h,width);
                const check = (id: string, p: P3, size = 0) => {
                    const [x, y] = screen(p);
                    if (x-size < 2 || x+size > width - 2 || y-size < -2 || y+size > h + 2) faults.add('k'+(i+1)+' '+id+' '+width+'×'+h);
                };
                for (const {boxes} of b.figures.values()) for (const box of boxes) assert.ok(PALETTE[box[6].split('@')[0]!], box[6]);
                const o = r.own?.();
                if (o) { check(o.id, o.at, Math.max(24, o.r * zoom)); if (o.goal) check('ring', o.goal, Math.max(24, zoom*1.9)); }
                for (const p of o?.trace?.() ?? []) check(o!.id,p);
                for (const p of r.pieces()) {
                    check(p.id, p.at, Math.max(24, p.r * zoom));
                    for (const g of r.targets(p.id)) check('goal', g.at, Math.max(24, g.r * zoom));
                }
            }
            const own = r.own?.();
            if (own) {
                own.begin?.();
                const {screen,zoom} = projection(r.subject(),244);
                const [cx,cy] = screen(own.at), [ox,oy] = screen([0,0,0]);
                const path = own.trace?.().map(screen) ?? Array.from({length:60},()=>[cx,cy] as const);
                assert.ok(Math.hypot(cx-path[0]![0],cy-path[0]![1]) <= Math.max(24,own.r * zoom)*1.4);
                for (const [px,py] of path.slice(1)) {
                    const step = r.own?.();
                    if (step?.id !== own.id) break;
                    step.move?.({ground:V.at((px-ox)/zoom,(py-oy)*2/zoom),ms:90,path:1,angle:0,turned:0});
                }
                await settle();
                if (r.own?.()?.id === own.id) assert.fail(own.id + ': the shown movement does not finish it');
            } else {
                const h = r.hint()!, p = r.pieces().find(p=>p.id === h.piece)!;
                if (p.tap) r.tap!(p.id); else r.drop(p.id,h.target!);
            }
            await settle();
        }
        console.log('Rebekah',i+1,moves,'steps, max triangles',tris);
        assert.equal(b.finished,1,'stage '+(i+1)); assert.ok(tris < 120000);
    }
    assert.deepEqual([...faults],[]);
});
test('A high swing brings more water than a flat one, and every camel drinks its fill', async () => {
    assert.equal(thirst.length,10);
    const trips = async (high: boolean) => {
        const b = field(), r = b.start(3); let n = 0;
        while (!b.finished && n < 200) {
            const o = r.own?.(); if (!o) { await settle(); continue; }
            if (high) { const {screen,zoom} = projection(r.subject(),244), [ox,oy] = screen([0,0,0]);
                for (const [px,py] of o.trace!().map(screen)) r.own?.()?.move?.({ground:V.at((px-ox)/zoom,(py-oy)*2/zoom),ms:90,path:1,angle:0,turned:0}); }
            else o.once();
            n++; await settle();
        }
        assert.equal(r.count().n,10); return n;
    };
    assert.ok(await trips(true) < await trips(false));
});
test('Her answer is chosen from the verse itself', () => {
    const q = JSON.parse(readFileSync('src/checks/checks.json','utf8')).find((q: {id:string})=>q.id === 'rebekah.k5');
    for (const [lang,ed] of Object.entries({en:'bsb-yhwh','zh-Hans':'cuvs-yhwh','zh-Hant':'cuvs-yhwh-tr',ru:'rst-yhwh'}))
        assert.ok(cards['1.24.58'][ed].toLowerCase().includes(q.choices[0][lang].toLowerCase()), lang);
});
