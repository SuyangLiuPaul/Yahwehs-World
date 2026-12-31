/* Step B: the things in the picture are carried, not only tapped. For every quest that has something to take hold of, this presses the thing
   with a finger, carries it to the place the quest wants, lets it go, and asserts the word of the verse is taken — and that letting it go
   anywhere else takes nothing and leaves the picture where it was. Real touch events, a phone's size.                       node scripts/check-carry.mjs [dir] */
import { gate } from './lib/browser-gate.mjs';
import { launch, locked, phone, ready } from './lib/touch.mjs';
const shots = process.argv[2], URL = process.env.GAMES_URL ?? 'http://127.0.0.1:5198';
const QUESTS = [['ark', 'a1.1'], ['ark', 'a4.1'], ['temple', 's1.1'], ['temple', 's1.2'], ['temple', 's3.1']];
await gate();
const bad = [];
await locked('carry', async () => {
  const b = await launch();
  const { ctx, page, wait, finger, errors } = await phone(b, { width: 393, height: 852, locale: 'zh-Hans' });
  for (const [game, id] of QUESTS) {
    const open = async () => { await page.goto(`${URL}/game-${game}.html?game=capture&quest=${id}`); await ready(page); await wait(1100); };
    const look = () => page.evaluate(() => ({
      spots: [...document.querySelectorAll('.g-spot')].filter(e => e.style.display !== 'none').map(e => ({ x: Math.round(parseFloat(e.style.left)), y: Math.round(parseFloat(e.style.top)) })),
      drop: (d => ({ x: Math.round(d.x), y: Math.round(d.y) }))(window.__game.scene.dropPoint(window.__gameMetrics.quest)),
      taken: document.querySelectorAll('.g-card .take[aria-pressed=true]').length,
      camera: [Math.round(window.__game.scene.rig.target.x), Math.round(window.__game.scene.rig.target.z), window.__game.scene.rig.zoom],
      safe: window.__game.scene.safeRect(),
    }));
    await open();
    const start = await look();
    if (!start.spots.length) { bad.push(`${game} ${id}: nothing in the picture is marked to take hold of`); continue; }
    // carried to the place the quest wants: the word is taken
    await finger.drag(start.spots[0], start.drop, { steps: 14 });
    await wait(800);
    const after = await look();
    if (after.taken !== start.taken + 1) bad.push(`${game} ${id}: carrying the thing to the place took ${after.taken - start.taken} word(s), wanted 1`);
    if (shots) await page.screenshot({ path: `${shots}/${game}-${id}.png` });
    // let go in the wrong place: nothing is taken, and the camera has not wandered
    await open();
    const again = await look();
    /* A place that is plainly not the site: the far corner of the open picture, at least 200 px from the site's generous reach, and clear of
       the card and the buttons. */
    const far = (p, s) => [{ x: s.left + 20, y: s.top + 20 }, { x: s.right - 20, y: s.top + 20 }, { x: s.left + 20, y: s.bottom - 20 }, { x: s.right - 20, y: s.bottom - 20 }]
      .sort((a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y))[0];
    const away = far(again.drop, again.safe);
    if (Math.hypot(away.x - again.drop.x, away.y - again.drop.y) < 200) { bad.push(`${game} ${id}: no corner of the picture is far enough from the site to test a wrong place`); continue; }
    await finger.drag(again.spots[0], away, { steps: 14 });
    await wait(700);
    const miss = await look();
    if (miss.taken !== again.taken) bad.push(`${game} ${id}: letting the thing go in the wrong place took a word`);
    if (Math.abs(miss.camera[0] - again.camera[0]) > 2 || Math.abs(miss.camera[1] - again.camera[1]) > 2) bad.push(`${game} ${id}: the camera moved while a thing was held (${again.camera} -> ${miss.camera})`);
    // bare ground still moves the camera
    /* A stretch of open ground low in the picture, clear of the card above it and of everything that can be taken hold of: the camera still
       follows a finger that holds nothing. */
    const s2 = again.safe, clear = [];
    for (let x = s2.left + 24; x <= s2.right - 24; x += 20) for (const y of [s2.bottom - 24, s2.bottom - 70]) {
      const near = Math.min(...[...again.spots, again.drop].map(p => Math.hypot(p.x - x, p.y - y)));
      if (near > 95) clear.push({ x: Math.round(x), y: Math.round(y), near });
    }
    if (!clear.length) { bad.push(`${game} ${id}: no open ground low in the picture to try the camera on`); continue; }
    const bare = clear.sort((a, b) => b.near - a.near)[0];
    await finger.drag(bare, { x: bare.x + (bare.x > 200 ? -90 : 90), y: bare.y }, { steps: 10 });
    await wait(400);
    const panned = await look();
    if (Math.abs(panned.camera[0] - miss.camera[0]) < 1 && Math.abs(panned.camera[1] - miss.camera[1]) < 1) bad.push(`${game} ${id}: a finger on bare ground no longer moves the camera`);
    console.log(game, id, JSON.stringify({ spots: start.spots.length, carried: after.taken - start.taken, wrongPlace: miss.taken - again.taken, bare, cameraBefore: miss.camera, cameraAfter: panned.camera }));
  }
  for (const e of errors) bad.push(`console: ${e}`);
  await ctx.close(); await b.close();
});
if (bad.length) { console.error('FAIL\n' + bad.join('\n')); process.exit(1); }
console.log('every thing marked can be carried to its place; the wrong place takes nothing; bare ground still moves the camera');
