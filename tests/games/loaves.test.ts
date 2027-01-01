import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loaves } from '../../src/games/games/loaves/game.ts';
import * as V from '../../src/games/games/loaves/world.ts';
import { S } from '../../src/games/games/loaves/strings.ts';
import type { Kit, Run } from '../../src/games/field/kit.ts';
import type { P3, Subject } from '../../src/games/field/scene.ts';
import type { Box } from '../../src/games/core/contracts.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';

const cards = JSON.parse(readFileSync('public/data/games/loaves-cards.json', 'utf8'));
const settle = async () => { for (let j = 0; j < 160; j++) await Promise.resolve(); };
function field() {
    const figures = new Map<string, { boxes: Box[]; p: P3 }>(); let base: Box[] = [], land = 0, done = 0, most = 0, calls = 0, run: Run; const seen: string[] = [];
    const count = () => { most = Math.max(most, 2 + 6 * (land + base.length + [...figures.values()].reduce((n, a) => n + a.boxes.length, 0))); calls = Math.max(calls, figures.size + 3); };
    const scene = {
        clear() { figures.clear(); }, setGround() {}, setDim() {}, setWays() {}, setShade() {}, async frame() {}, puff() {}, setFlames() {},
        setCountry(b: Box[]) { land = b.length; }, setStatics(b: Box[]) { base = b; count(); },
        thing(id: string, _: string, make: () => Box[], p: P3) { const boxes = make(); for (const b of boxes) assert.ok(PALETTE[b[6].split('@')[0]!] !== undefined, b[6]); figures.set(id, { boxes, p }); count(); },
        move(id: string, p: P3) { figures.get(id)!.p = p; }, at: (id: string) => figures.get(id)?.p, drop: (id: string) => figures.delete(id), has: (id: string) => figures.has(id),
        async fly(id: string, p: P3) { assert.ok(figures.has(id), id); figures.get(id)!.p = p; }, async tween(_: number, f: (x: number) => void) { f(.5); f(1); },
    };
    const kit = { scene, alive: () => true, sound() {}, say() {}, wait: async () => {}, done() { done++; }, changed() { const r = run.ref!(); seen.push(`${r.b}.${r.c}.${r.v}`); } } as unknown as Kit;
    return { kit, figures, seen, get finished() { return done; }, get most() { return most; }, get calls() { return calls; }, start(i: number, save?: unknown) { run = loaves.stages[i]!.make(kit, save); run.begin(); return run; } };
}
function projection(s: Subject, height: number, width = 375) {
    const zoom = Math.min(s.max!, (width - 12) / (s.u[1] - s.u[0]), height / (s.y[1] - s.y[0]));
    return { zoom, screen: ([x, h, z]: P3) => [width / 2 + ((x - z) * Math.SQRT1_2 - (s.u[0] + s.u[1]) / 2) * zoom, height / 2 + ((s.y[0] + s.y[1]) / 2 + (x + z) * Math.SQRT1_2 / 2 - h * Math.sqrt(3) / 2) * zoom] as const };
}
test('Five loaves and two fish: what the hand shows does it, at every saved step, inside the phone\'s picture', async () => {
    const faults = new Set<string>(), read = new Set<string>();
    for (let i = 0; i < 5; i++) {
        const b = field(), r = b.start(i); let moves = 0; const r0 = r.ref!(); read.add(`${r0.b}.${r0.c}.${r0.v}`);
        for (; moves < 60 && !b.finished; moves++) {
            const again = field().start(i, JSON.parse(JSON.stringify(r.state())));
            assert.deepEqual([again.count(), again.task(), again.ref!()], [r.count(), r.task(), r.ref!()]); assert.ok(again.hint());
            for (const [width, h] of [[375, 244], [375, 360], [768, 570], [876, 604]] as const) {
                const { screen, zoom } = projection(r.subject(), h, width), check = (id: string, p: P3, size = 0) => { const [x, y] = screen(p); if (x - size < 2 || x + size > width - 2 || y - size < -6 || y + size > h + 6) faults.add(`f${i + 1} ${id} ${width}x${h} ${x.toFixed(0)},${y.toFixed(0)} r${size.toFixed(0)}`); };
                const o = r.own?.(); if (o) { check(o.id, o.at, Math.max(24, o.r * zoom * .9)); if (o.goal) check('goal', o.goal, 20); for (const p of o.trace?.() ?? []) check(o.id + ' way', p); }
                for (const p of r.pieces()) { check(p.id, p.at, 22); if (!p.tap) for (const g of r.targets(p.id)) check('to ' + g.id, g.at, 22); }
            }
            const own = r.own?.();
            if (own) {
                own.begin?.(); const { screen, zoom } = projection(r.subject(), 300), [cx, cy] = screen(own.at), [ox, oy] = screen([0, 0, 0]), path = own.trace?.().map(screen) ?? Array.from({ length: 60 }, () => [cx, cy] as const); let a0 = Math.atan2(path[0]![1] - cy, path[0]![0] - cx);
                assert.ok(own.about || Math.hypot(cx - path[0]![0], cy - path[0]![1]) <= Math.max(24, own.r * zoom) * 1.4, own.id);
                for (const [px, py] of path) { const step = r.own?.(); if (step?.id !== own.id) break; const a = Math.atan2(py - cy, px - cx), d = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)); a0 = a; step.move!({ ground: V.at((px - ox) / zoom, (py - oy) * 2 / zoom), ms: 90, path: 1, angle: a, turned: d }); }
                r.own?.()?.end?.({ ground: [0, 0], ms: 0, path: 0, angle: 0, turned: 0 }); await settle();
                assert.notEqual(r.own?.()?.id, own.id, own.id + ': the shown movement does not finish it');
            } else { const h = r.hint()!, p = r.pieces().find(p => p.id === h.piece)!; if (p.tap) r.tap!(p.id); else r.drop(p.id, h.target!); }
            await settle();
        }
        console.log('Loaves', i + 1, moves, 'moves, triangles at most', b.most, 'things', b.calls);
        assert.equal(b.finished, 1); assert.ok(b.most < 120000, `${b.most}`); for (const x of b.seen) { assert.ok(cards[x], x); read.add(x); }
    }
    assert.deepEqual([...faults], []); assert.deepEqual([...read].sort(), Object.keys(cards).sort());
});
test('five thousand are drawn, and thirty-six pieces fill twelve baskets of three', () => {
    assert.equal(V.thousands().length, 2 * V.COUNT); assert.equal(V.LEFT.flat().length, 36);
    assert.deepEqual(V.GROUPS.map(g => g.n).sort(), [100, 100, 100, 50, 50]); assert.deepEqual([...V.LEGS.flat()].sort((a, b) => a - b), V.CLUMPS.map((_, i) => i));
});
test('he is not in the picture: no figure, place or task line stands for him', () => {
    const game = readFileSync('src/games/games/loaves/game.ts', 'utf8') + readFileSync('src/games/games/loaves/world.ts', 'utf8'); assert.doesNotMatch(game, /jesus|halo|glow/i);
    for (const [k, w] of Object.entries(S)) if (!/^(says|likely|ours|finds)\d|^end$/.test(k)) assert.doesNotMatch(w.en + w.zh + w.ru, /Jesus|耶稣|Иисус/, k);
});
