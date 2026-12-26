import type { Choice, Expect, GameDef, PartDef, Quest, Zone } from './contracts.ts';
export const MECHANICS = ['measure', 'place', 'count', 'order', 'gather', 'orient', 'choose', 'watch'] as const;
export const EDITIONS = ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'] as const;
export const snap = (n: number, step: 1 | 0.5) => Math.round(n / step) * step;
export function footprint(part: Pick<PartDef, 'footprint'>, rot = 0): [
    number,
    number
] { return Math.abs(rot % 2) === 1 ? [part.footprint[1], part.footprint[0]] : [...part.footprint]; }
export function inside(zone: Zone, c: Choice, size: [
    number,
    number
]): boolean {
    const { x = NaN, z = NaN, y = 0 } = c, [w, d] = size, [x0, z0, x1, z1] = zone.rect;
    return x - w / 2 >= x0 && z - d / 2 >= z0 && x + w / 2 <= x1 && z + d / 2 <= z1 && (!zone.y || (y >= zone.y[0] && y <= zone.y[1]));
}
export function overlaps(a: Choice, as: [
    number,
    number
], b: Choice, bs: [
    number,
    number
]): boolean {
    return Math.abs(a.x! - b.x!) < (as[0] + bs[0]) / 2 && Math.abs(a.z! - b.z!) < (as[1] + bs[1]) / 2;
}
/** Coverage keys: face:u:v, one entry per whole-cubit face cell. Duplicate/outside cells never count. */
export function coverage(cells: string[], allowed: Set<string>): number { return allowed.size ? new Set(cells.filter(c => allowed.has(c))).size / allowed.size * 100 : 0; }
export function answer(q: Quest, c: Choice, game: GameDef): boolean {
    const e: Expect = q.expect;
    if (q.mech === 'watch')
        return true;
    if (e.dims && !Object.entries(e.dims).every(([k, v]) => c.dims?.[k] === v))
        return false;
    if (e.count !== undefined && c.count !== e.count)
        return false;
    if (e.pick !== undefined && c.pick !== e.pick)
        return false;
    if (e.facing !== undefined && c.facing !== e.facing)
        return false;
    if (e.order && JSON.stringify(c.order) !== JSON.stringify(e.order))
        return false;
    if (e.set && (new Set(c.set).size !== e.set.length || !e.set.every(k => c.set?.includes(k))))
        return false;
    if (e.zone) {
        const z = game.zones[e.zone], p = game.parts.find(p => p.id === q.part);
        if (!z || !p || !Number.isFinite(c.x) || !Number.isFinite(c.z))
            return false;
        if (![c.x!, c.z!].every(n => n === snap(n, p.snap)))
            return false;
        if (!Number.isInteger(c.rot ?? 0) || (p.rotations === 0 ? c.rot !== undefined && c.rot !== 0 : (c.rot ?? 0) < 0 || (c.rot ?? 0) >= p.rotations))
            return false;
        if (!inside(z, c, footprint(p, c.rot)))
            return false;
    }
    if (e.cover) {
        const p = game.parts.find(p => p.id === q.part);
        if (!p || !p.boxes)
            return false;
        const allowed = new Set<string>();
        for (const [x, y, z, w, h, d] of p.boxes) {
            const faces = e.cover.faces === 'top' ? [['top', w, d]] : e.cover.faces === 'inner' ? [['inner', w, d]] : [['north', w, h], ['south', w, h], ['east', d, h], ['west', d, h]];
            for (const [face, u, v] of faces)
                for (let i = 0; i < Number(u); i++)
                    for (let j = 0; j < Number(v); j++)
                        allowed.add(`${face}:${x},${y},${z}:${i}:${j}`);
        }
        if (coverage(c.cells ?? [], allowed) !== 100)
            return false;
    }
    return true;
}
const words = (w: unknown) => !!w && ['en', 'zh', 'ru'].every(k => typeof (w as Record<string, unknown>)[k] === 'string' && !!(w as Record<string, unknown>)[k]);
/** JSON-schema-like boundary validator: rejects malformed data before rendering or replay. */
export function validateGame(value: unknown): asserts value is GameDef {
    const g = value as GameDef;
    const fail = (s: string): never => { throw new Error(`Game schema: ${s}`); };
    if (!g || !['ark', 'tabernacle', 'temple'].includes(g.id) || !words(g.title))
        fail('id/title');
    if (!g.world || g.world.origin?.length !== 3 || g.world.bounds?.length !== 4 || !g.world.bounds.every(Number.isFinite) || !g.world.placements || !g.zones || !Array.isArray(g.parts) || !Array.isArray(g.stages))
        fail('world/parts/stages');
    for (const z of Object.values(g.zones))
        if (z.rect?.length !== 4 || !z.rect.every(Number.isFinite) || z.rect[0] > z.rect[2] || z.rect[1] > z.rect[3] || !words(z.label))
            fail('zone');
    const parts = new Set<string>();
    for (const p of g.parts) {
        if (!p.id || parts.has(p.id) || (!!p.boxes === !!p.builder) || ![1, .5].includes(p.snap) || ![0, 2, 4].includes(p.rotations) || p.footprint?.length !== 2 || !p.footprint.every(n => n > 0) || !Number.isFinite(p.tri) || !Array.isArray(p.palette) || typeof p.instanced !== 'boolean')
            fail('part');
        parts.add(p.id);
    }
    const ids = new Set<string>();
    for (const s of g.stages) {
        if (!s.id || !words(s.title) || !Array.isArray(s.quests) || !s.quests.length)
            fail('stage');
        for (const q of s.quests) {
            if (!q.id || ids.has(q.id) || !MECHANICS.includes(q.mech) || !parts.has(q.part) || !words(q.title) || !words(q.prompt) || !Array.isArray(q.interp) || q.interp.some(n => !words(n)))
                fail(`quest ${q.id}`);
            ids.add(q.id);
            if (!q.cam || ![1, 2, 3, 4, 6, 8].includes(q.cam.zoom) || q.cam.target?.length !== 2 || !q.cam.target.every(Number.isFinite) || !Number.isFinite(q.cam.yaw))
                fail(`camera ${q.id}`);
            if (!q.refs?.some(r => r.role === 'card') || q.refs.some(r => !Number.isInteger(r.b) || r.b < 1 || r.b > 39 || !Number.isInteger(r.c) || r.c < 1 || r.v?.length !== 2 || r.v[0] < 1 || r.v[0] > r.v[1] || !['card', 'chip', 'next'].includes(r.role)))
                fail(`refs ${q.id}`);
            for (const ed of EDITIONS)
                if (!Array.isArray(q.takes?.[ed]) || q.takes[ed].some(t => !t.text || !t.slot || t.ref !== undefined && !(Number.isInteger(t.ref) && q.refs[t.ref]) || !['number', 'string'].includes(typeof t.value)))
                    fail(`takes ${q.id}/${ed}`);
            const key = { measure: 'dims', place: 'zone', count: 'count', order: 'order', gather: 'set', orient: 'facing|set', choose: 'pick', watch: 'watch' }[q.mech];
            if (key === 'watch' ? !q.watch || q.watch.ms < 0 || q.watch.stills < 1 : !q.expect || !key.split('|').some(k => k in q.expect) && !q.expect.cover)
                fail(`expect ${q.id}`);
            if (q.expect.zone && !g.zones[q.expect.zone])
                fail(`zone ${q.id}`);
            if (q.expect.dims && Object.values(q.expect.dims).some(n => !Number.isFinite(n) || n <= 0))
                fail(`dimensions ${q.id}`);
        }
    }
}
