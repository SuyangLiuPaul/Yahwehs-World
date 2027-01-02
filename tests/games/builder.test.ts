import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { builder } from '../../src/games/games/builder/game.ts';
import * as V from '../../src/games/games/builder/world.ts';
import { S } from '../../src/games/games/builder/strings.ts';
import type { Kit, Run } from '../../src/games/field/kit.ts';
import type { P3, Subject } from '../../src/games/field/scene.ts';
import type { Box } from '../../src/games/core/contracts.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';

const cards = JSON.parse(readFileSync('public/data/games/builder-cards.json', 'utf8'));
const settle = async () => { for (let j = 0; j < 160; j++) await Promise.resolve(); };
function field() {
    const figures = new Map<string, { boxes: Box[]; p: P3 }>(); let base: Box[] = [], land = 0, done = 0, most = 0, run: Run; const seen: string[] = [], said: string[] = [];
    const count = () => { most = Math.max(most, 2 + 6 * (land + base.length + [...figures.values()].reduce((n, a) => n + a.boxes.length, 0))); };
    const scene = {
        clear() { figures.clear(); }, setGround() {}, setDim() {}, setWays() {}, setShade() {}, setRain() {}, async frame() {}, puff() {}, setFlames() {},
        setCountry(b: Box[]) { land = b.length; }, setStatics(b: Box[]) { base = b; count(); },
        thing(id: string, _: string, make: () => Box[], p: P3) { const boxes = make(); assert.ok(boxes.length, id); for (const b of boxes) { assert.ok(PALETTE[b[6].split('@')[0]!] !== undefined, b[6]); assert.ok(b.slice(0, 6).every(Number.isFinite), id); } figures.set(id, { boxes, p }); count(); },
        person(id: string, _: unknown, [x, z]: [number, number], _q = 0, y = 0) { figures.set(id, { boxes: [], p: [x, y, z] }); }, beast(id: string, _: unknown, [x, z]: [number, number]) { figures.set(id, { boxes: [], p: [x, 0, z] }); },
        async walk(id: string, way: [number, number][]) { const e = way.at(-1)!; figures.get(id)!.p = [e[0], 0, e[1]]; },
        move(id: string, p: P3) { assert.ok(figures.has(id), id); figures.get(id)!.p = p; }, at: (id: string) => figures.get(id)?.p, drop: (id: string) => figures.delete(id), has: (id: string) => figures.has(id),
        async fly(id: string, p: P3) { assert.ok(figures.has(id), id); figures.get(id)!.p = p; }, async tween(_: number, f: (x: number) => void) { f(.5); f(1); },
    };
    const kit = { scene, alive: () => true, sound() {}, say(w: { en: string }) { said.push(w.en); }, wait: async () => {}, done() { done++; }, changed() { const r = run.ref!(); seen.push(`${r.b}.${r.c}.${r.v}`); } } as unknown as Kit;
    return { kit, figures, seen, said, get finished() { return done; }, get most() { return most; }, start(i: number, save?: unknown) { run = builder.stages[i]!.make(kit, save); run.begin(); return run; } };
}
function projection(s: Subject, height: number, width = 375) {
    const zoom = Math.min(s.max!, (width - 12) / (s.u[1] - s.u[0]), height / (s.y[1] - s.y[0]));
    return { zoom, screen: ([x, h, z]: P3) => [width / 2 + ((x - z) * Math.SQRT1_2 - (s.u[0] + s.u[1]) / 2) * zoom, height / 2 + ((s.y[0] + s.y[1]) / 2 + (x + z) * Math.SQRT1_2 / 2 - h * Math.sqrt(3) / 2) * zoom] as const };
}
test('The wise builder: what the hand shows does it, at every saved step, inside the phone\'s picture', async () => {
    const faults = new Set<string>(), read = new Set<string>();
    for (let i = 0; i < 5; i++) {
        const b = field(), r = b.start(i); let moves = 0; const r0 = r.ref!(); read.add(`${r0.b}.${r0.c}.${r0.v}`);
        for (; moves < 60 && !b.finished; moves++) {
            const again = field().start(i, JSON.parse(JSON.stringify(r.state())));
            assert.deepEqual([again.count(), again.task(), again.ref!()], [r.count(), r.task(), r.ref!()]); assert.ok(again.hint());
            for (const [width, h] of [[375, 244], [375, 360], [768, 570], [876, 604]] as const) {
                const { screen, zoom } = projection(r.subject(), h, width), check = (id: string, p: P3, size = 0) => { const [x, y] = screen(p); if (x - size < 2 || x + size > width - 2 || y - size < -6 || y + size > h + 6) faults.add(`h${i + 1} ${id} ${width}x${h} ${x.toFixed(0)},${y.toFixed(0)} r${size.toFixed(0)}`); };
                const o = r.own?.(); if (o) { check(o.id, o.at, Math.max(24, o.r * zoom * .9)); for (const p of o.trace?.() ?? []) check(o.id + ' way', p); }
                for (const p of r.pieces()) { check(p.id, p.at, 22); if (!p.tap) for (const g of r.targets(p.id)) check('to ' + g.id, g.at, 22); }
            }
            const own = r.own?.();
            if (own) {
                own.begin?.(); const { screen, zoom } = projection(r.subject(), 300), [cx, cy] = screen(own.at), [ox, oy] = screen([0, 0, 0]), path = own.trace?.().map(screen) ?? Array.from({ length: 90 }, () => [cx, cy] as const);
                assert.ok(own.about || Math.hypot(cx - path[0]![0], cy - path[0]![1]) <= Math.max(24, own.r * zoom) * 1.4, own.id);
                for (const [px, py] of path) { const step = r.own?.(); if (step?.id !== own.id) break; step.move!({ ground: V.at((px - ox) / zoom, (py - oy) * 2 / zoom), ms: 90, path: 1, angle: 0, turned: 0 }); }
                r.own?.()?.end?.({ ground: [0, 0], ms: 0, path: 0, angle: 0, turned: 0 }); await settle();
                assert.notEqual(r.own?.()?.id, own.id, own.id + ': the shown movement does not finish it');
            } else { const h = r.hint()!, p = r.pieces().find(p => p.id === h.piece)!; if (p.tap) r.tap!(p.id); else r.drop(p.id, h.target!); }
            await settle();
        }
        console.log('Builder', i + 1, moves, 'moves, triangles at most', b.most);
        assert.equal(b.finished, 1, `h${i + 1}`); assert.ok(b.most < 120000, `${b.most}`); for (const x of b.seen) { assert.ok(cards[x], x); read.add(x); }
    }
    assert.deepEqual([...faults], []); assert.deepEqual([...read].sort(), Object.keys(cards).sort());
});
test('both houses are one and the same house; only what they stand on differs', () => {
    const { cloth: a, ...rock } = V.BLUE, { cloth: b, ...sand } = V.OCHRE; assert.notEqual(a, b); assert.deepEqual(rock, sand);
    assert.ok(V.ground(V.ROCK[0], V.ROCK[2]) === V.ROCK[1] && V.ground(V.SAND[0], V.SAND[2]) === 0);
});
test('when the house falls nothing is left above a few courses, and no stone goes into the ground', () => {
    const before = V.house(V.SHUT), fallen = V.house({ ...V.SHUT, lamp: false, fall: 1, sag: 1 }), top = (b: Box[]) => Math.max(...b.map(x => x[1] + x[4]));
    assert.ok(top(before) > 6.5); assert.ok(top(fallen) < 4.6, String(top(fallen))); assert.ok(fallen.every(b => b[1] >= 0));
});
test('a board goes only to the house its verse speaks of', async () => {
    const b = field(), r = b.start(4, { at: 3, done: [] }); r.drop('board0', 'house1'); await settle(); assert.equal(r.count().n, 4); assert.equal(b.said.length, 1); r.drop('board0', 'house0'); await settle(); assert.equal(r.count().n, 5);
});
test('the words of the storm are quoted from each edition; he is not drawn, and no line of the game stands for him', () => {
    const quoted = (w: { en: string; zh: string; ru: string }, v: number) => { const c = cards[`40.7.${v}`], low = (s: string) => s.toLowerCase();
        for (const [line, text, q] of [[w.en, c['bsb-yhwh'], /“([^”]+?)\.?”/], [w.zh, c['cuvs-yhwh'], /“([^”]+)”/], [w.ru, c['rst-yhwh'], /«([^»]+)»/]] as const) assert.ok(low(text).includes(low(line.match(q)![1]!)), line); };
    for (const w of [S.rain, S.rivers, S.winds]) for (const v of [25, 27]) quoted(w, v);
    quoted({ en: '“and great was its collapse”', zh: '“并且倒塌得很大”', ru: '«и было падение его великое»' }, 27);
    const code = readFileSync('src/games/games/builder/game.ts', 'utf8') + readFileSync('src/games/games/builder/world.ts', 'utf8'); assert.doesNotMatch(code, /jesus|halo|glow/i);
    for (const [k, w] of Object.entries(S)) if (!/^(says|likely|ours|finds)\d|^end$|^intro$/.test(k)) assert.doesNotMatch(w.en + w.zh + w.ru, /Jesus|耶稣|Иисус/, k);
});
