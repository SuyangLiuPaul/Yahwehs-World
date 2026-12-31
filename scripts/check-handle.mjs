/* Step B: what is set in its place can be pushed about by a finger, and a group that must be turned can be turned by sweeping a hand across it
   — and the buttons still do the whole of it, so no quest ever needs a drag. Real touch events, a phone's size.   node scripts/check-handle.mjs */
import { gate } from './lib/browser-gate.mjs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const URL = process.env.GAMES_URL ?? 'http://127.0.0.1:5198';
const PLACE = [['ark', 'a2.2'], ['ark', 'a3.1'], ['ark', 'a6.3'], ['tabernacle', 't4.2'], ['tabernacle', 't4.3'], ['tabernacle', 't4.4'], ['tabernacle', 't4.5'],
    ['tabernacle', 't5.2'], ['temple', 's4.4'], ['temple', 's6.2']];
const TURN = [['temple', 's3.3'], ['temple', 's5.2']];
await gate();
const bad = [];
await locked('handle', async () => {
    const b = await launch();
    const { ctx, page, wait, finger, errors } = await phone(b, { width: 393, height: 852, locale: 'zh-Hans' });
    const open = async (game, id) => { await page.goto(`${URL}/game-${game}.html?game=capture&quest=${id}`); await ready(page); await wait(1100); };
    for (const [game, id] of PLACE) {
        await open(game, id);
        const spot = await page.evaluate(() => {
            const g = window.__game, c = g.state.choice, zone = g.zone?.rect ?? [0, 0, 0, 0], st = g.quest?.start;
            const x = c.x ?? st?.x ?? (zone[0] + zone[2]) / 2, zz = c.z ?? st?.z ?? (zone[1] + zone[3]) / 2;
            const p = g.scene.project(x, c.y ?? 0, zz);
            return { at: { x: Math.round(p.x), y: Math.round(p.y) }, x, z: zz, zone, safe: g.scene.safeRect() };
        });
        const read = () => page.evaluate(() => { const g = window.__game, c = g.state.choice, r = g.zone?.rect ?? [0, 0, 0, 0], st = g.quest?.start;
            return { x: c.x ?? st?.x ?? (r[0] + r[2]) / 2, z: c.z ?? st?.z ?? (r[1] + r[3]) / 2, set: c.x !== undefined }; });
        // a tap on the thing does not shift it
        await finger.tap(spot.at); await wait(400);
        const tapped = await read();
        if (tapped.x !== spot.x || tapped.z !== spot.z) bad.push(`${game} ${id}: a tap on the thing moved it (${spot.x},${spot.z} -> ${tapped.x},${tapped.z})`);
        // a finger drags it, and never out of its zone
        const to = { x: Math.min(spot.safe.right - 20, Math.max(spot.safe.left + 20, spot.at.x + 70)), y: Math.min(spot.safe.bottom - 20, Math.max(spot.safe.top + 20, spot.at.y + 40)) };
        await finger.drag(spot.at, to, { steps: 12 }); await wait(500);
        const moved = await read();
        if (moved.x === undefined || moved.z === undefined) { bad.push(`${game} ${id}: a finger on the thing set nothing`); continue; }
        if (moved.x === tapped.x && moved.z === tapped.z) bad.push(`${game} ${id}: a finger on the thing did not move it`);
        if (moved.x < spot.zone[0] || moved.x > spot.zone[2] || moved.z < spot.zone[1] || moved.z > spot.zone[3]) bad.push(`${game} ${id}: a finger pushed it out of its zone (${moved.x},${moved.z} not in ${spot.zone})`);
        // and the arrow still does the whole thing by itself
        const arrow = await page.$('[data-k=east]') ?? await page.$('[data-k=west]');
        if (!arrow) { bad.push(`${game} ${id}: no arrow button to set it without a drag`); continue; }
        await arrow.click({ force: true }); await wait(400);
        const clicked = await read();
        if (clicked.x === moved.x && clicked.z === moved.z) bad.push(`${game} ${id}: the arrow button no longer moves it`);
        console.log(game, id, JSON.stringify({ tapped, dragged: moved, afterArrow: clicked }));
    }
    for (const [game, id] of TURN) {
        await open(game, id);
        const g0 = await page.evaluate(() => {
            const g = window.__game, pts = g.scene.handlePoints(window.__gameMetrics.quest, g.state.choice);
            const sides = (g.scene.groupSides?.(window.__gameMetrics.quest) ?? []).filter(s => pts[s]);
            const side = sides[0];
            const at = side ? pts[side] : g.scene.subjectPoint(window.__gameMetrics.quest);
            return { side: side ?? '(one group)', at: { x: Math.round(at.x), y: Math.round(at.y) }, set: g.state.choice.set ?? [], facing: g.state.choice.facing ?? 0 };
        });
        /* The hand is laid on the beasts themselves, a little off the pill that names them: the pill is a button of its own and swallows a
           press, as it should. */
        const from = { x: g0.at.x, y: g0.at.y + 50 };
        await finger.drag(from, { x: from.x + 80, y: from.y + 10 }, { steps: 12 }); await wait(500);
        const after = await page.evaluate(() => ({ set: window.__game.state.choice.set ?? [], facing: window.__game.state.choice.facing ?? 0 }));
        const turnedOne = g0.side === '(one group)' ? after.facing !== g0.facing : after.set.length === g0.set.length + 1;   // whichever group the hand lay on
        if (!turnedOne) bad.push(`${game} ${id}: sweeping a hand across it turned nothing (set ${g0.set} -> ${after.set}, facing ${g0.facing} -> ${after.facing})`);
        if (!(await page.$('[data-k=turn]')) && !(await page.$('.g-handle--group'))) bad.push(`${game} ${id}: no button to turn it without a drag`);
        console.log(game, id, JSON.stringify({ side: g0.side, before: { set: g0.set, facing: g0.facing }, after }));
    }
    for (const e of errors) bad.push(`console: ${e}`);
    await ctx.close(); await b.close();
});
if (bad.length) { console.error('FAIL\n' + bad.join('\n')); process.exit(1); }
console.log('every placed thing follows a finger inside its zone, a tap does not shift it, groups turn by a sweep, and the buttons still do all of it');
