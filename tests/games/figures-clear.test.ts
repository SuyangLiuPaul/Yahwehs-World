import test from 'node:test';
import assert from 'node:assert/strict';
import { personBoxes, turn, PERSON_NEAR } from '../../src/games/engine/figures.ts';
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { arkWorld } from '../../src/games/games/ark/world.ts';
import { tabernacleWorld, TABERNACLE_SUBJECTS } from '../../src/games/games/tabernacle/world.ts';
import { quests, correctChoice } from '../../src/games/core/state.ts';
import { read } from './helpers.ts';
import type { Box, GameDef } from '../../src/games/core/contracts.ts';
// the real scene camera, without a DOM, WebGL or a debug camera (as tests/games/framing.test.ts does)
registerHooks({ load(url, context, next) {
    if (url.includes('/src/games/') && url.endsWith('.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' }), shortCircuit: true };
    return next(url, context);
} });
const { GameScene, ARK_SUBJECTS } = await import('../../src/games/scene.ts');
const { templeWorld, TEMPLE_SUBJECTS } = await import('../../src/games/games/temple/world.ts');
const { CameraRig, lookFrame } = await import('../../src/games/engine/camera.ts');

/* The screen this game draws on, at the quarter turn the quests are composed for (engine/camera.ts): u runs across it, v up it, and d is
   how near the camera a point is. A thing with the greater d at the same (u, v) is the one you see. */
const C = Math.SQRT1_2, H = Math.sqrt(3) / 2;
const U = (x: number, z: number) => (x - z) * C;
const V = (x: number, y: number, z: number) => -(x + z) * C / 2 + y * H;
const D = (x: number, y: number, z: number) => (x + z) * C * .866 + y * .5;
function screen(b: Box) {
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, d = -1e9;
    for (let i = 0; i < 8; i++) {
        const x = b[0] + (i & 1 ? b[3] : 0), y = b[1] + (i & 2 ? b[4] : 0), z = b[2] + (i & 4 ? b[5] : 0);
        u0 = Math.min(u0, U(x, z)); u1 = Math.max(u1, U(x, z));
        v0 = Math.min(v0, V(x, y, z)); v1 = Math.max(v1, V(x, y, z)); d = Math.max(d, D(x, y, z));
    }
    return { u0, u1, v0, v1, d };
}
/** The middle of a box in nearness, which tells a face turned to the camera from one turned away. */
const midD = (b: Box) => (b[0] + b[3] / 2 + b[2] + b[5] / 2) * .7071 * .866 + (b[1] + b[4] / 2) * .5;

/* 2026-12-27 and again 2026-12-28, the owner on his iPhone at the ark's first quest: "这是人吗" — is that a man? Part of the answer was that
   a limb set out along x alone, or along z alone, is squarely BEHIND the body at two of the four quarter turns, because in this view those
   two axes pull opposite ways across the screen. A man lost an arm and his legs closed into one post, and the beam he carried ran up the
   picture through his head. The body is built facing the camera and turned back by his own quarter, and this is the check on that. */
test('a man has two arms and two legs, and the log on his shoulder reads as one, at every quarter turn', () => {
    for (const q of [0, 1, 2, 3]) {
        const stood = turn(personBoxes('robeBlue', { carry: true, pose: 1, q }, PERSON_NEAR + 20), q);
        const head = stood.filter(b => b[6] === 'skin' && b[1] >= 2.9 && b[3] > .6).map(screen);   // the skull, not a hand gone up to the load
        assert.ok(head.length, `q${q}: no head`);
        const hu0 = Math.min(...head.map(h => h.u0)), hu1 = Math.max(...head.map(h => h.u1));
        const hv0 = Math.min(...head.map(h => h.v0)), hv1 = Math.max(...head.map(h => h.v1));
        // two arms: skin below the shoulder, one clear of the head's column on each side
        // sleeves aside, what shows at each side is skin: forearm, or the hand where it has gone up to the load
        const arms = stood.filter(b => b[6].startsWith('skin') && b[1] > 1.1 && b[1] < 3.4 && b[3] < .5).map(screen);
        assert.ok(arms.some(a => a.u1 <= hu0), `q${q}: no arm clear of the body on the left`);
        assert.ok(arms.some(a => a.u0 >= hu1), `q${q}: no arm clear of the body on the right`);
        // two legs: skin below the hem, with daylight between them across the screen
        const legs = stood.filter(b => b[6] === 'skin' && b[1] <= .2 + .17 && b[4] > .5).map(screen).sort((a, b) => a.u0 - b.u0);
        assert.equal(legs.length, 2, `q${q}: ${legs.length} legs`);
        assert.ok(legs[1]!.u0 > legs[0]!.u1, `q${q}: the legs close into one post`);
        /* The load is a log on his shoulder, and must read as one at a glance (the owner, 2026-12-28, of a level beam carried behind the
           shoulders: "I still read a man with one arm sticking out sideways, standing in front of a log"). So: it runs front to back
           over the NEAR shoulder, its underside bearing on the top of it; at the shoulder it is nearer the camera than the chest, so it
           is drawn over the body and not behind it; a hand lies on top of it; no arm runs through it; and none of it covers the face. */
        const wood = stood.filter(b => ['gopher', 'trunk', 'beam', 'log'].includes(b[6]));
        assert.ok(wood.length >= 8, `q${q}: the log is ${wood.length} boxes`);
        const over = (a: Box, b: Box, i2: 0 | 1 | 2) => Math.min(a[i2] + a[i2 + 3]!, b[i2] + b[i2 + 3]!) - Math.max(a[i2]!, b[i2]!);
        const chest = stood.find(b => b[1] > 2.1 && b[1] < 2.3 && b[3] > .9)!;
        const shoulder = chest[1] + chest[4];
        const bearing = wood.filter(w => over(w, chest, 0) > .05 && over(w, chest, 2) > .05 && Math.abs(w[1] - shoulder) < .14);
        assert.ok(bearing.length, `q${q}: no part of the log bears on the shoulder`);
        /* and it crosses the man, not the ground behind him: some of it stands over the body on the screen and nearer than the chest, so
           the body is drawn through it rather than it behind the body */
        const c = screen(chest);
        assert.ok(wood.some(w => { const g = screen(w); return g.u1 > c.u0 && g.u0 < c.u1 && g.v1 > c.v0 && g.v0 < c.v1 && g.d > c.d; }),
            `q${q}: no part of the log is drawn over the body`);
        const hs = stood.filter(b => b[6].startsWith('skin') && b[1] > 1.1 && b[1] < 3.4);
        assert.ok(hs.some(h => wood.some(w => over(h, w, 0) > .05 && over(h, w, 2) > .05 && Math.abs(h[1] - (w[1] + w[4])) < .08)),
            `q${q}: no hand rests on the timber`);
        // the arms, not the head: the log passes behind the head, where the head is drawn in front of it and hides it
        const limbs = stood.filter(b => (b[6].startsWith('skin') && b[1] < 2.9 && b[3] < .5) || b[6] === `robeBlue@-1`);
        for (const l of limbs) for (const w of wood)
            assert.ok(!(over(l, w, 0) > .02 && over(l, w, 1) > .02 && over(l, w, 2) > .02),
                `q${q}: an arm runs through the timber (${l.join(',')} in ${w.join(',')})`);
        const face = stood.filter(b => b[6] === 'charcoal' && b[1] > 3).map(screen);
        assert.equal(face.length, 2, `q${q}: ${face.length} eyes`);
        const fu0 = Math.min(...face.map(e => e.u0)), fu1 = Math.max(...face.map(e => e.u1));
        const fv0 = Math.min(...face.map(e => e.v0)), fv1 = Math.max(...face.map(e => e.v1)), fd = Math.min(...face.map(e => e.d));
        const skull = stood.find(b => b[6] === 'skin' && b[1] > 2.9 && b[3] > .6)!;
        if (fd > midD(skull)) for (const w of wood) { const g = screen(w);   // only where the face is turned to us
            assert.ok(!(g.u1 > fu0 && g.u0 < fu1 && g.v1 > fv0 && g.v0 < fv1 && g.d > fd), `q${q}: the log covers his face`); }
        const crown = Math.max(...stood.filter(b => b[1] + b[4] > 3.9).map(b => screen(b).v1));
        assert.ok(Math.max(...wood.map(w => screen(w).v1)) < crown, `q${q}: the log rides up over the crown`);
        assert.ok(hv1 > hv0 && hu1 > hu0, `q${q}: the head has no size`);
    }
});

/* And the other part: a man standing behind the very pile the quest is about cannot be read at all. In the quests the player meets the
   household in, every one of them who the camera actually shows stands on its side of whatever is in his column. */
const LIFE: Record<string, string[]> = {
    ark: ['a1.1', 'a4.1', 'a4.2', 'a4.3', 'a5.1', 'a6.3'],
    tabernacle: ['t1.1', 't1.2'],
    temple: ['s1.1', 's1.2', 's6.2'],
};
/* The quests whose subject IS the household. The rest of the close ones are about the food, the animals walking in, or the stone at the
   quarry: the people in those are bystanders, and the camera is right to look at the beasts. They are still held to the verse-card rule. */
const PEOPLE_LED: Record<string, Set<string>> = { ark: new Set(['a1.1', 'a4.1', 'a6.3']), tabernacle: new Set(['t1.1', 't1.2']), temple: new Set(['s1.2', 's6.2']) };
const GROW = 2.2;   // the largest a living thing is ever drawn: the hull the check measures
test('in the quests about the people, nobody the camera shows stands hidden behind a pile', () => {
    const games: Record<string, GameDef> = { ark: read('src/games/data/ark.json'), tabernacle: read('src/games/data/tabernacle.json'), temple: read('src/games/data/temple.json') };
    const subjects: Record<string, unknown> = { ark: ARK_SUBJECTS, tabernacle: TABERNACLE_SUBJECTS, temple: TEMPLE_SUBJECTS };
    const build = (game: string, id: string, g: GameDef) => {
        const current = { quest: id, choice: correctChoice(quests(g).find(v => v.id === id)!, g) }, mo = { kind: '', t: 0 } as never;
        return (game === 'ark' ? arkWorld([], current, mo)
            : game === 'tabernacle' ? tabernacleWorld([], current, mo, { near: { x: 1, z: 1 } })
            : templeWorld([], current, mo, { near: { x: 1, z: 1 }, dark: false })) as never as { figs: { kind?: string; x: number; z: number; y?: number }[]; structure: Box[]; props: Box[]; near?: Box[] };
    };
    const width = 393, height = 852, dpr = 3, bad: string[] = [];
    let seen = 0;
    for (const [game, ids] of Object.entries(LIFE)) for (const id of ids) {
        const g = games[game]!, w = build(game, id, g);
        const p = lookFrame(width, height, dpr, false);
        const scene = Object.create(GameScene.prototype);
        Object.assign(scene, { game: g, rig: new CameraRig(g.world.bounds), cssW: width, cssH: height,
            safe: { left: 0, right: 0, top: 177, bottom: 139 }, hooks: { reduced: () => false, sound() {} },
            pipeline: { ...p, internal: p, resize() {}, prepare: (r: { update: (a: number, b: number, c: number, d: number) => void }) => r.update(p.viewW, p.viewH, p.snapK, p.dpr) }, questSubjects: subjects[game], world: w, figs: w.figs,
            fx: { set() {} }, requestRender() {}, recompute() {},
            canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) } });
        scene.pipeline.resize = () => {};
        scene.frame({ quest: id, instant: true });
        scene.rig.update(p.viewW, p.viewH, p.snapK, p.dpr);
        const solid = [...w.structure, ...w.props, ...(w.near ?? [])].map(b => ({ b, s: screen(b) }));
        for (const f of w.figs.filter(f => f.kind === 'person')) {
            const at = scene.project(f.x, (f.y ?? 0) + 2, f.z);
            // in the picture means in the picture: a man whose middle is past an edge is already cut in half, and one under the verse card is not shown at all
            if (at.x < 0 || at.x > width || at.y < scene.safe.top || at.y > height - scene.safe.bottom) continue;
            seen++;
            const me = screen([f.x - .9 * GROW, f.y ?? 0, f.z - .9 * GROW, 1.8 * GROW, 4 * GROW, 1.8 * GROW, 'skin']);
            const area = (me.u1 - me.u0) * (me.v1 - me.v0);
            for (const { b, s } of solid) {
                if (s.u1 <= me.u0 || s.u0 >= me.u1 || s.v1 <= me.v0 || s.v0 >= me.v1) continue;
                /* How near the camera the box comes IN THE MAN'S OWN COLUMNS, not at its own nearest corner: a bank of timber that runs
                   from behind him to in front of him is nearer than he is somewhere along its length, and that tells you nothing about
                   whether it stands between him and the camera where he is. */
                let d = -1e9, vlo = 1e9, vhi = -1e9, ulo = 1e9, uhi = -1e9;
                for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
                    const x = b[0] + b[3] * i / 12, z = b[2] + b[5] * j / 12, u = U(x, z);
                    if (u < me.u0 || u > me.u1) continue;
                    d = Math.max(d, D(x, b[1] + b[4], z));
                    vlo = Math.min(vlo, V(x, b[1], z)); vhi = Math.max(vhi, V(x, b[1] + b[4], z));
                    ulo = Math.min(ulo, u); uhi = Math.max(uhi, u);
                }
                if (d <= me.d + .01 || vhi <= me.v0 || vlo >= me.v1) continue;
                const over = (Math.min(uhi, me.u1) - Math.max(ulo, me.u0)) * (Math.min(vhi, me.v1) - Math.max(vlo, me.v0)) / area;
                if (over > .25) { bad.push(`${game} ${id}: a person at (${f.x.toFixed(0)}, ${f.z.toFixed(0)}), on screen at ${at.x.toFixed(0)},${at.y.toFixed(0)}, is ${(over * 100).toFixed(0)}% behind ${b[6]} (x${b[0].toFixed(0)} y${b[1].toFixed(1)} z${b[2].toFixed(0)} ${b[3].toFixed(0)}x${b[4].toFixed(1)}x${b[5].toFixed(0)})`); break; }
            }
        }
    }
    assert.ok(seen >= 12, `only ${seen} people are in the picture across all the quests about people`);
    assert.equal(bad.length, 0, bad.slice(0, 8).join('\n'));
});

/* "In full view" is the other half of the owner's complaint, and the half a count of heads on the screen hides: at the close framing the
   picture is only a dozen cubits wide, and a man who is in it by his x can still have his head under the verse card or his feet off the
   bottom. Nobody is shown in halves: each of the company is either whole inside the safe rectangle or not in the picture at all, and at
   least two of them are in it (2026-12-28, after a4.1 and s1.1 framed the food and the stone with the people above the card). */
test('in the quests about the people, nobody is shown in halves, and at least two are shown whole', () => {
    const games: Record<string, GameDef> = { ark: read('src/games/data/ark.json'), tabernacle: read('src/games/data/tabernacle.json'), temple: read('src/games/data/temple.json') };
    const subjects: Record<string, unknown> = { ark: ARK_SUBJECTS, tabernacle: TABERNACLE_SUBJECTS, temple: TEMPLE_SUBJECTS };
    const build = (game: string, id: string, g: GameDef) => {
        const current = { quest: id, choice: correctChoice(quests(g).find(v => v.id === id)!, g) }, mo = { kind: '', t: 0 } as never;
        return (game === 'ark' ? arkWorld([], current, mo)
            : game === 'tabernacle' ? tabernacleWorld([], current, mo, { near: { x: 1, z: 1 } })
            : templeWorld([], current, mo, { near: { x: 1, z: 1 }, dark: false })) as never as
            { figs: { kind?: string; x: number; z: number; y?: number }[]; structure: Box[]; props: Box[]; near?: Box[] };
    };
    const width = 393, height = 852, bad: string[] = [];
    let cuts: string[] = [];
    /* Both of the states the player meets: the verse card rolled up, and the card open on a long verse with its reading arrows, which is
       how a6.3 and s6.2 open and which leaves a quarter of the screen for the world (measured on the phone, 2026-12-28). */
    for (const top of [177, 467]) for (const [game, ids] of Object.entries(LIFE)) for (const id of ids) {
        cuts = [];
        const g = games[game]!, w = build(game, id, g), p = lookFrame(width, height, 3, false);
        const safe = { left: 0, right: 0, top, bottom: 139 };
        const scene = Object.create(GameScene.prototype);
        Object.assign(scene, { game: g, rig: new CameraRig(g.world.bounds), cssW: width, cssH: height, safe,
            hooks: { reduced: () => false, sound() {} }, pipeline: { ...p, internal: p, resize() {}, prepare: (r: { update: (a: number, b: number, c: number, d: number) => void }) => r.update(p.viewW, p.viewH, p.snapK, p.dpr) }, questSubjects: subjects[game],
            world: w, figs: w.figs, fx: { set() {} }, requestRender() {}, recompute() {},
            current: { quest: id, choice: correctChoice(quests(g).find(v => v.id === id)!, g) }, replay: [], growing: 0,
            canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) } });
        scene.pipeline.resize = () => {};
        scene.frame({ quest: id, instant: true });
        scene.rig.update(p.viewW, p.viewH, p.snapK, p.dpr);
        const grow = scene.growFor(), manPx = 4 * grow * scene.rig.zoom * p.k / p.dpr * Math.sqrt(3) / 2;
        /* Only where the close frame engaged. Further out the people are part of the country, and a figure clipped by an edge at a
           twentieth of the screen is not what the owner was looking at. */
        if (manPx < 60) continue;
        let whole = 0;
        const boxes = [...w.structure, ...w.props, ...(w.near ?? [])];
        for (const f of w.figs.filter(f => f.kind === 'person')) {
            const y = f.y ?? 0;
            const feet = scene.project(f.x, y, f.z), head = scene.project(f.x, y + 4 * grow, f.z);
            // a man is about 2.7 cubits across the screen at his elbows: .94 of a cubit out along each of the two ground axes
            const l = scene.project(f.x - .94 * grow, y, f.z + .94 * grow).x, r = scene.project(f.x + .94 * grow, y, f.z - .94 * grow).x;
            /* And standing in the ground is not standing whole. The camps are drawn as single slabs two cubits high and up to 24 by 114,
               far wider than anything solidRects keeps out of a walkable floor, so a figure placed on one has his shins inside it and
               would be drawn cut off at the knee. The occlusion check cannot see this: a slab a man stands in is never nearer the camera
               than his own head. Forty-nine of the temple's figures are placed like that today, in s1.1, s1.2 and s6.2 — every one of them
               outside the glass in both card states, which is why nobody has seen it. This holds the line at what the camera shows: let one
               of them into a frame and the quest fails here (2026-12-28). */
            const sunk = boxes.some(b => b[1] < .8 && b[1] + b[4] > .6 && Math.min(b[3], b[5]) >= 4
                && f.x > b[0] && f.x < b[0] + b[3] && f.z > b[2] && f.z < b[2] + b[5]);
            // shown means shown: a man whose middle is off the glass contributes a sliver at the edge, not a figure to look at
            const onGlass = feet.x > 0 && feet.x < width && feet.y > safe.top && head.y < height - safe.bottom;
            if (sunk) {
                if (onGlass) bad.push(`${game} ${id} (card ${top}): a person at (${f.x.toFixed(0)}, ${f.z.toFixed(0)}) is shown at ${feet.x.toFixed(0)},${feet.y.toFixed(0)} standing with his legs inside the ground`);
                continue;
            }
            if (l >= 0 && r <= width && head.y >= safe.top && feet.y <= height - safe.bottom) whole++;
            /* The verse card is not the edge of the picture: it is a panel laid over it, and a man whose legs stick out below it while
               his head and chest are behind it is the worst way to show a person. Only the card is held to this. The toast and the
               build buttons along the bottom are panels too, but a man cropped there still shows his head and reads as a man, and the
               sides of the glass are ordinary cropping; neither is counted. */
            else if (head.y < safe.top && feet.y > safe.top + 8 && r > 0 && l < width)
                cuts.push(`${game} ${id}: a person at (${f.x.toFixed(0)}, ${f.z.toFixed(0)}) is cut in half by the verse card — head ${head.y.toFixed(0)}, feet ${feet.y.toFixed(0)}, card to ${safe.top}`);
        }
        /* Only where the quest has a company of its own to show: a4.2 and a4.3 are the animals walking in, and nobody is asked to stand
           and watch them. The camera's own rule is people inside the quest's subject box, so this holds it to the same ground. */
        const sub = (subjects[game] as Record<string, number[]>)[id]!;
        const company = w.figs.filter(f => f.kind === 'person' && f.x >= sub[0]! - 3 && f.x <= sub[2]! + 3 && f.z >= sub[1]! - 3 && f.z <= sub[3]! + 3);
        /* Nobody may be cut, with one named exception. s1.2 is the quarry with fifty men in it, and with the card open on a long verse the
           world is 246 px high while a man is 109: the rows of that crowd are some 50 px apart on the screen, so no slide puts the card's
           edge in a gap. There the camera shows the company and clips one man at (-48,45) rather than emptying the picture to spare him
           (measured 2026-12-28; it shows four whole in that state). Every other quest, in both states, cuts nobody. */
        bad.push(...(top > 400 && game === 'temple' && id === 's1.2' ? cuts.slice(1) : cuts));
        /* Two whole men, except in the temple's second quest with the card open on a long verse: a card to 467 leaves a strip 246 px
           tall, a man stands 109, and that company works up the quarry slope, so the frame that keeps every one of them clear of the
           card holds only one of them whole. Named, like the cut allowance below, so the two quests that really open in that state —
           a6.3 and s6.2 — keep the full bar, and so this says out loud where it has been let go (2026-12-28). */
        const want = top > 400 && game === 'temple' && id === 's1.2' ? 1 : 2;
        if (PEOPLE_LED[game]!.has(id) && company.length >= 2 && whole < want) bad.push(`${game} ${id} (card to ${top}): ${company.length} of the company stand in this quest's own ground and only ${whole} of the ${want} wanted are shown whole (zoom ${scene.rig.zoom.toFixed(1)}, a man ${(4 * grow * scene.rig.zoom * p.k / p.dpr * Math.sqrt(3) / 2).toFixed(0)} px)`);
    }
    assert.equal(bad.length, 0, bad.slice(0, 10).join('\n'));
});
