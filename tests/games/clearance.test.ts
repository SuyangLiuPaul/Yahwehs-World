import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { read } from './helpers.ts';
import type { Box } from '../../src/games/engine/mesh.ts';
import type { GameDef, Quest, State } from '../../src/games/core/contracts.ts';
registerHooks({ load(url, context, next) {
    if (url.includes('/src/games/') && url.endsWith('.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }) as string, shortCircuit: true };
    return next(url, context);
} });
const { initial, reduce, quests, correctChoice } = await import('../../src/games/core/state.ts');
const { arkWorld } = await import('../../src/games/games/ark/world.ts');
const { tabernacleWorld } = await import('../../src/games/games/tabernacle/world.ts');
const { templeWorld } = await import('../../src/games/games/temple/world.ts');
const { figPose, cycleTicks } = await import('../../src/games/engine/motion.ts');
const { figRect, solidRects, bite } = await import('../../src/games/engine/motion.ts');
type Fig = { kind: string; x: number; z: number; y?: number; q?: number; scale?: number; pose?: number; role: string; path?: [number, number]; opts?: Record<string, unknown>; seed: number; id?: string };
type Rect = { x0: number; z0: number; x1: number; z1: number };

/* 2026-12-27, Paul: 人穿过木头了 — the people pass through the timber. The figure's own footprint, the solid test and the overlap
   measure all come from engine/motion.ts, the same code the world builders use to step a figure out of a pile, so this test can only
   pass when the thing the player sees is clear. A hand's breadth of overlap is allowed where a figure leans on its work. */
const SLACK = .4;
/** Two living things may stand shoulder to shoulder, and a crowd drawn larger than life at a wide zoom overlaps as any crowd does, so
 *  bodies are measured here at life size and by their core — trunk, tail, horns, the timber on a shoulder left out — and then neither
 *  may be inside the other by more than a hand's breadth. */
const touch = .4;
function statesOf(g: GameDef) {
    const out: { id: string; state: State }[] = [];
    let s = reduce(g, initial(g), { type: 'start' }).state, guard = 0;
    while (s.phase !== 'finished' && ++guard < 300) {
        if (s.phase === 'reveal') { s = reduce(g, s, { type: 'next' }).state; continue; }
        const q = quests(g)[s.at] as Quest;
        const choice = correctChoice(q, g);
        out.push({ id: q.id, state: { ...s, choice } as State });
        s = reduce(g, reduce(g, s, { type: 'choose', choice }).state, { type: 'check' }).state;
    }
    return out;
}
const worldOf = (g: GameDef, id: string, st: State) => g.id === 'ark' ? arkWorld(st.progress.replay, { quest: id, choice: st.choice })
    : g.id === 'tabernacle' ? tabernacleWorld(st.progress.replay, { quest: id, choice: st.choice }, undefined, { near: { x: 1, z: 1 } })
    : templeWorld(st.progress.replay, { quest: id, choice: st.choice }, undefined, { dark: false, near: { x: 1, z: 1 } });

const GAMES = ['ark', 'tabernacle', 'temple'].map(id => read(`src/games/data/${id}.json`) as GameDef);
test('no person or animal passes through a solid thing, at any tick of its walk, in any quest of the three games', () => {
    const bad: string[] = [];
    for (const g of GAMES) for (const { id, state } of statesOf(g)) {
        const w = worldOf(g, id, state) as { structure: Box[]; props: Box[]; near?: Box[]; solid?: Box[]; figs: Fig[] };
        for (const f of w.figs) {
            if (!f.kind || f.role === 'fly') continue;
            const hard = solidRects(w.solid ?? [...w.structure, ...w.props], f.y ?? 0);   // the gold furniture counts too (2026-12-27)
            for (let t = 0; t < cycleTicks(f as never); t++) {
                const p = figPose(f as never, t);
                const r = figRect(f as never, p.pose, p.q, p.x, p.z);
                for (const s of hard) { const d = bite(r, s); if (d > SLACK) { bad.push(`${g.id}/${id} ${f.kind}@${f.x.toFixed(0)},${f.z.toFixed(0)} role=${f.role} t=${t} into ${d.toFixed(1)} cubits of [${s.x0.toFixed(0)},${s.z0.toFixed(0)}..${s.x1.toFixed(0)},${s.z1.toFixed(0)}]`); t = 1e9; break; } }
            }
        }
    }
    assert.deepEqual(bad, [], `${bad.length} figures pass through solid things:\n${bad.slice(0, 40).join('\n')}`);
});
test('no two living things stand inside each other', () => {
    const bad: string[] = [];
    for (const g of GAMES) for (const { id, state } of statesOf(g)) {
        const w = worldOf(g, id, state) as { figs: Fig[] };
        const live = w.figs.filter(f => f.kind && f.role !== 'fly');
        for (let t = 0; t < 64; t += 4) {
            const rs = live.map(f => { const p = figPose(f as never, t); return { f, r: figRect(f as never, p.pose, p.q, p.x, p.z, true, 1) }; });
            for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
                const d = bite(rs[i]!.r, rs[j]!.r);
                if (d > touch) { bad.push(`${g.id}/${id} ${rs[i]!.f.kind}@${rs[i]!.f.x.toFixed(0)},${rs[i]!.f.z.toFixed(0)} and ${rs[j]!.f.kind}@${rs[j]!.f.x.toFixed(0)},${rs[j]!.f.z.toFixed(0)} overlap ${d.toFixed(1)} cubits at t=${t}`); i = j = 1e9; }
            }
        }
    }
    assert.deepEqual(bad, [], `${bad.length} quests have living things inside each other:\n${bad.slice(0, 40).join('\n')}`);
});

/** Every moment of every game, sampled the whole way through: a procession or a parade is where a figure is most likely to walk into
 *  something, and where a nudge from standClear would show as a jump. 2026-12-27, after Paul: 人穿过木头了. */
const MOMENTS: Record<string, [string, string][]> = {
    ark: [['a1.3', 'scale'], ['a2.3', 'pitch'], ['a3.2', 'daylight'], ['a4.3', 'parade'], ['a5.2', 'hush'], ['a6.4', 'bow']],
    tabernacle: [['t1.2', 'overflow'], ['t2.2', 'bars'], ['t3.3', 'colour'], ['t4.5', 'lamps'], ['t5.5', 'court']],
    temple: [['s1.2', 'silence'], ['s2.3', 'offsets'], ['s3.4', 'gold'], ['s4.4', 'pillars'], ['s5.2', 'oxen'], ['s6.3', 'procession']],
};
const atMoment = (g: GameDef, id: string, st: State, mo: { kind: string; t: number }) => g.id === 'ark' ? arkWorld(st.progress.replay, { quest: id, choice: st.choice }, mo)
    : g.id === 'tabernacle' ? tabernacleWorld(st.progress.replay, { quest: id, choice: st.choice }, mo, { near: { x: 1, z: 1 } })
    : templeWorld(st.progress.replay, { quest: id, choice: st.choice }, mo, { dark: false, near: { x: 1, z: 1 } });
test('nobody walks into anything during a moment, nobody jumps, and the ark stays on the priests\u2019 shoulders', () => {
    const bad: string[] = [];
    for (const g of GAMES) {
        const states = new Map(statesOf(g).map(s => [s.id, s.state]));
        for (const [id, kind] of MOMENTS[g.id]!) {
            const st = states.get(id); if (!st) { bad.push(`${g.id}: no state for ${id}`); continue; }
            let before: Map<string, [number, number]> | undefined;
            for (let i = 0; i <= 24; i++) {
                const t = i / 24;
                const w = atMoment(g, id, st, { kind, t }) as { solid?: Box[]; structure: Box[]; props: Box[]; figs: Fig[] };
                const now = new Map<string, [number, number]>();
                for (const f of w.figs) {
                    if (!f.kind || f.role === 'fly') continue;
                    const hard = solidRects(w.solid ?? [...w.structure, ...w.props], f.y ?? 0);
                    const p = figPose(f as never, 0), r = figRect(f as never, p.pose, p.q, p.x, p.z);
                    for (const s of hard) { const d = bite(r, s); if (d > SLACK) { bad.push(`${g.id}/${kind} t=${t.toFixed(2)} ${f.kind} at ${f.x.toFixed(0)},${f.z.toFixed(0)} is ${d.toFixed(1)} cubits into [${s.x0.toFixed(0)},${s.z0.toFixed(0)}..${s.x1.toFixed(0)},${s.z1.toFixed(0)}]`); break; } }
                    const key = `${f.seed}|${f.kind}|${f.role}|${f.robe ?? ''}`;
                    if (!now.has(key)) now.set(key, [f.x, f.z]);
                }
                /* A figure that is in both frames may not be somewhere else in the next one: a nudge out of a pile must hold still from
                   one frame to the next, or the eye sees a jump. A moment's own walkers move on their own, so only the still roles are
                   measured. */
                if (before) for (const [key, [x, z]] of now) {
                    if (!key.includes('|walk') && !key.includes('|carry') && !key.includes('|fly')) {
                        const was = before.get(key); if (!was) continue;
                        const d = Math.hypot(x - was[0], z - was[1]);
                        if (d > 1.5) bad.push(`${g.id}/${kind} t=${t.toFixed(2)}: ${key} jumps ${d.toFixed(1)} cubits between frames`);
                    }
                }
                before = now;
                /* The ark of the covenant is carried by its poles, four priests to it, and nothing may move one of them off his corner
                   (Exod 25:14-15; church rule). The four stand on a square of 2.8 cubits. */
                if (g.id === 'temple' && kind === 'procession') {
                    const bearers = w.figs.filter(f => f.role === 'walk' && (f.opts as { load?: string } | undefined)?.load === 'none');
                    /* While the ark is on the way it is on four shoulders, and each priest keeps his own corner of it, measured from
                       the ark itself, not from the middle of wherever the four happen to be. */
                    if (t < .72) {
                        const ark = (w as { furnishings?: { kind: string; x: number; z: number; hidden?: boolean }[] }).furnishings?.find(p2 => p2.kind === 'ark');
                        if (bearers.length !== 4) bad.push(`${g.id}/${kind} t=${t.toFixed(2)}: ${bearers.length} bearers, not four`);
                        else if (!ark) bad.push(`${g.id}/${kind} t=${t.toFixed(2)}: four bearers and no ark between them`);
                        else for (const f of bearers) { const dx = Math.abs(Math.abs(f.x - ark.x) - 1.4), dz = Math.abs(Math.abs(f.z - ark.z) - 1.4);
                            if (dx > .3 || dz > .3) bad.push(`${g.id}/${kind} t=${t.toFixed(2)}: a bearer stands ${(f.x - ark.x).toFixed(1)},${(f.z - ark.z).toFixed(1)} from the ark, not on his corner`); }
                    } else if (bearers.length) bad.push(`${g.id}/${kind} t=${t.toFixed(2)}: the ark is in its place and ${bearers.length} are still carrying it`);
                }
            }
        }
    }
    assert.deepEqual(bad.slice(0, 40), [], `${bad.length} findings over the moments:\n${bad.slice(0, 20).join('\n')}`);
});
