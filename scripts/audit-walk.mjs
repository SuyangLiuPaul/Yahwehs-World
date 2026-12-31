// Measures what a visitor on their own feet can actually do: how fast they
// cross the court, how high they jump, and how high they can climb.
//
// The owner walked the temple and reported three things in one sentence —
// too slow, no jump, and "上阶梯也上不了", you cannot go up the stairs. All
// three are numbers. The walker had no vertical axis at all, so the ramp up
// to the bronze altar (Exodus 20:26 forbids steps, so the text implies a
// slope) and the winding stair of 1 Kgs 6:8 were scenery you bumped into.
//
// The climb test drives a bot that only knows one thing: which way is up. Ten
// times a second it looks at twelve headings, asks which one has a surface it
// could step onto, and turns toward the highest. It holds W and nothing else,
// and the climbing itself is done by the walker's own physics. That is a
// reachability test — a scripted path up the spiral would prove only that I
// can write one.
//
// Usage: node scripts/audit-walk.mjs [url]   (dev server must be running)
import { chromium } from 'playwright';

const URL = process.argv[2] ?? 'http://localhost:5175';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
let bad = 0;

const report = async (path, handle, probes) => {
  await page.goto(URL + path, { waitUntil: 'networkidle' });
  await page.waitForFunction((h) => !!globalThis[h], handle, { timeout: 30_000 });
  // The expectations stay on this side of the bridge: a function cannot be
  // serialised into the page, and the page has no business holding the
  // thresholds anyway.
  const plain = probes.map(({ want, ...rest }) => rest);
  const rows = await page.evaluate(([h, probeList]) => {
    const W = globalThis[h];
    const { walker, renderer, CUBIT } = W;
    renderer.setAnimationLoop(null);     // drive the walk deterministically
    const DT = 1 / 60;
    const key = (code, type) => dispatchEvent(new KeyboardEvent(type, { code }));
    const hold = (codes) => codes.forEach((c) => key(c, 'keydown'));
    const release = () => ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space']
      .forEach((c) => key(c, 'keyup'));
    const eye = () => walker.position.y;

    // The walker's own constants, for the steering only: the physics below is
    // the walker's, not a copy of it.
    const EYE = 1.65, R = 0.32, STEP = 0.62, HEAD = 1.78;
    const solids = () => W.colliders;
    const surfaces = () => [...W.colliders, ...W.platforms];
    // The ground is a height field on a page whose house stands on a mountain,
    // and a number on one whose tent stands on the flat.
    const ground = typeof W.floorY === 'function' ? W.floorY : () => (W.floorY ?? 0);
    const supportAt = (x, z, limit) => {
      let top = ground(x, z);
      for (const c of surfaces())
        if (!(c.max.y > limit || x + R < c.min.x || x - R > c.max.x ||
              z + R < c.min.z || z - R > c.max.z)) top = Math.max(top, c.max.y);
      return top;
    };
    const blocked = (x, z, feet) => solids().some((c) =>
      !(c.max.y <= feet + 0.05 || c.min.y >= feet + HEAD ||
        x + R < c.min.x || x - R > c.max.x || z + R < c.min.z || z - R > c.max.z));
    // Look around; head for the highest thing you could step onto.
    const uphill = (x, z, feet, heading) => {
      let best = heading, bestTop = -Infinity, bestTurn = Infinity;
      for (let i = 0; i < 12; i++) {
        const a = heading + (i * Math.PI * 2) / 12;
        const px = x - Math.sin(a) * 0.45, pz = z - Math.cos(a) * 0.45;
        const top = supportAt(px, pz, feet + STEP);
        if (blocked(px, pz, Math.max(top, feet))) continue;
        const turn = Math.abs(Math.atan2(Math.sin(a - heading), Math.cos(a - heading)));
        if (top > bestTop + 0.005 || (Math.abs(top - bestTop) <= 0.005 && turn < bestTurn)) {
          best = a; bestTop = top; bestTurn = turn;
        }
      }
      return best;
    };

    const out = [];
    for (const p of probeList) {
      release();
      walker.moveTo(p.from[0] * CUBIT, p.from[1] * CUBIT, p.face, p.ceiling ?? Infinity);
      const start = { x: walker.position.x, z: walker.position.z, y: eye() };
      let top = start.y, lowest = start.y, heading = p.face;
      let reached = null;
      hold(p.keys);
      const frames = Math.round(p.seconds / DT);
      for (let f = 0; f < frames; f++) {
        if (p.climb && f % 6 === 0) {
          heading = uphill(walker.position.x, walker.position.z, eye() - EYE, heading);
          walker.yaw.rotation.y = heading;
        }
        walker.update(DT);
        top = Math.max(top, eye());
        lowest = Math.min(lowest, eye());
        if (p.target !== undefined && reached === null && eye() - start.y >= p.target * CUBIT) {
          reached = ((f + 1) * DT);
        }
      }
      release();
      const travelled = Math.hypot(walker.position.x - start.x, walker.position.z - start.z);
      out.push({
        name: p.name,
        metres: +travelled.toFixed(2),
        speed: +(travelled / p.seconds).toFixed(2),
        rise: +(top - start.y).toFixed(2),
        riseCubits: +((top - start.y) / CUBIT).toFixed(1),
        sank: +(start.y - lowest).toFixed(2),
        reached: reached === null ? null : +reached.toFixed(1),
      });
    }
    return out;
  }, [handle, plain]);
  return rows.map((r, i) => ({ ...r, want: probes[i].want }));
};

const SHOW = (rows, title) => {
  console.log(`\n${title}`);
  for (const r of rows) {
    const ok = r.want(r);
    if (!ok) bad++;
    console.log(`${ok ? '   ' : '  ✗'} ${r.name.padEnd(34)} ${String(r.speed).padStart(5)} m/s   ` +
      `rose ${String(r.rise).padStart(5)} m (${r.riseCubits} cubits)` +
      (r.sank > 0.3 ? `   fell ${r.sank} m` : '') +
      (r.reached === null ? '' : `   top in ${r.reached} s`));
  }
};

// Cubit coordinates, matching src/walk/temple.ts and src/walk/tabernacle.ts.
const temple = await report('/temple.html', '__temple', [
  // A clear lane: down the north side of the court, between the lavers and
  // the wall. A speed measured against a laver is a measure of the laver.
  { name: 'crossing the court, walking', from: [60, 31], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 3, ceiling: 0.5, want: (r) => r.speed > 4.2 && r.speed < 5.2 },
  { name: 'crossing the court, running', from: [60, 31], face: Math.PI / 2, keys: ['KeyW', 'ShiftLeft'],
    seconds: 3, ceiling: 0.5, want: (r) => r.speed > 8.4 },
  { name: 'a jump from standing', from: [60, 31], face: 0, keys: ['Space'],
    seconds: 1.2, ceiling: 0.5, want: (r) => r.rise > 0.6 && r.rise < 1.1 },
  // North up the ramp: it rises from the ground at its south end to the
  // altar's ten cubits. Anything over 9 cubits of gain is the top of it.
  { name: 'up the ramp to the altar', from: [61, -33], face: Math.PI, keys: ['KeyW'],
    seconds: 8, ceiling: 0.5, climb: true, target: 9, want: (r) => r.riseCubits >= 9 },
  // In at the chambers' door (6:8) and up the winding stair to the roof of
  // the side chambers, fifteen cubits.
  // From the door of 6:8, on the south side, up the winding stair to the roof
  // of the side chambers at fifteen cubits.
  { name: 'up the winding stair (6:8)', from: [-2.6, -19], face: Math.PI, keys: ['KeyW'],
    seconds: 25, ceiling: 0.5, climb: true, target: 14, want: (r) => r.riseCubits >= 14 },
  // The mount. 2 Chr 3:1 puts the house on a mountain, so there has to be a
  // way down off it and a side that turns you back.
  { name: 'down the road to the valley', from: [92, -81], face: -0.185, keys: ['KeyW'],
    seconds: 34, ceiling: 0.5, want: (r) => r.sank > 20 },
  { name: 'the east scarp turns you back', from: [236, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 12, ceiling: 0.5, want: (r) => r.rise < 12 },
]);
SHOW(temple, '/temple.html — what a visitor can do on their own feet');

// The ark: the ramp to the door, and the ramps between the decks. If these do
// not work a visitor sees one third of a building three hundred cubits long.
const ark = await report('/ark.html', '__ark', [
  // The ramp climbs the cradle's height to the sill — 2.6 cubits — and not the
  // door's full height: a ramp to the lintel is a ramp to nowhere.
  { name: 'up the ramp to the door', from: [0, -62], face: Math.PI, keys: ['KeyW'],
    seconds: 10, ceiling: 0.5, climb: true, target: 2.4, want: (r) => r.riseCubits >= 2.4 },
  // …and in through it. The doorway was a drawing on a solid wall and a stall
  // stood behind it, so this walks the ramp AND the threshold: a visitor who
  // stops at the sill has travelled about 25 m; a clear one covers 38.
  { name: 'in at the door', from: [0, -62], face: Math.PI, keys: ['KeyW'],
    seconds: 9, ceiling: 0.5, want: (r) => r.riseCubits >= 2.4 && r.metres > 32 },
  // The forward ramp climbs from x≈145 (lower deck) to x≈119 (second deck),
  // so the walker starts at the bottom of it, on the lower deck.
  { name: 'up to the second deck', from: [143, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 14, ceiling: 1, climb: true, target: 9, want: (r) => r.riseCubits >= 9 },
  { name: 'along the lower deck', from: [-120, 0], face: -Math.PI / 2, keys: ['KeyW', 'ShiftLeft'],
    seconds: 6, ceiling: 1, want: (r) => r.speed > 8 && r.rise < 1 },
]);
SHOW(ark, '/ark.html — three hundred cubits, three decks');

const tent = await report('/tabernacle.html', '__walk', [
  { name: 'crossing the court, walking', from: [40, 12], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 3, ceiling: 0.5, want: (r) => r.speed > 4.2 && r.speed < 5.2 },
  { name: 'a jump from standing', from: [40, 12], face: 0, keys: ['Space'],
    seconds: 1.2, ceiling: 0.5, want: (r) => r.rise > 0.6 && r.rise < 1.1 },
  { name: 'standing on the sand', from: [40, 12], face: 0, keys: [],
    seconds: 1.5, ceiling: 0.5, want: (r) => r.sank < 0.05 && r.rise < 0.05 },
]);
SHOW(tent, '/tabernacle.html — the same controls, unchanged geometry');

const ezekiel = await report('/ezekiel.html', '__ezekiel', [   // +z is south in this walk (src/walk/herod-compass.ts)
  { name: 'crossing the outer court, walking', from: [150, 150], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 3, ceiling: 0.5, want: (r) => r.speed > 4.2 && r.speed < 5.2 },
  { name: 'seven steps through the outer east gate', from: [257, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 7, ceiling: -3, climb: true, target: 3.2, want: (r) => r.riseCubits >= 3.2 && r.metres > 14 },
  { name: 'eight steps through the inner east gate', from: [116, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 7, ceiling: 0.5, climb: true, target: 3.7, want: (r) => r.riseCubits >= 3.7 && r.metres > 18 },
  { name: 'up the altar from the east', from: [34, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 6, ceiling: 4.5, climb: true, target: 8.5, want: (r) => r.riseCubits >= 8.5 },
  { name: 'ten steps through the porch into the outer sanctuary', from: [-24, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 9, ceiling: 4.5, climb: true, target: 5.7, want: (r) => r.riseCubits >= 5.7 && r.metres > 18 },
]);
SHOW(ezekiel, '/ezekiel.html — east gates, altar steps, porch and house');

const palace = await report('/palace.html', '__palace', [
  { name: 'crossing the great court, walking', from: [68, -40], face: Math.PI, keys: ['KeyW'],
    seconds: 3, ceiling: 0.5, want: (r) => r.speed > 4.2 && r.speed < 5.2 },
  { name: 'crossing the great court, running', from: [68, -40], face: Math.PI, keys: ['KeyW', 'ShiftLeft'],
    seconds: 3, ceiling: 0.5, want: (r) => r.speed > 8.4 },
  { name: 'up the cedar stair to the forest gallery', from: [-38.5, -90.5], face: -Math.PI / 2, keys: ['KeyW'],
    seconds: 8, ceiling: 2, climb: true, target: 14, want: (r) => r.riseCubits >= 14 },
  { name: 'up the porch steps into the hall', from: [0, -36], face: Math.PI, keys: ['KeyW'],
    seconds: 5, ceiling: 1, climb: true, target: 1.7, want: (r) => r.riseCubits >= 1.7 && r.metres > 15 },
  { name: 'up the 6 lion steps to the ivory throne', from: [0, 24], face: Math.PI, keys: ['KeyW'],
    seconds: 4, ceiling: 2, climb: true, target: 2.0, want: (r) => r.riseCubits >= 2.0 },
  { name: 'up the northern temple-vista terrace', from: [0, 88], face: Math.PI, keys: ['KeyW'],
    seconds: 6, ceiling: 1, climb: true, target: 3.3, want: (r) => r.riseCubits >= 3.3 },
]);
SHOW(palace, '/palace.html — House of the Forest, Porch of Pillars & Ivory Throne');

const herod = await report('/herod.html', '__herod', [   // +z is south in this walk (src/walk/herod-compass.ts)
  { name: 'crossing the gentiles court, walking', from: [150, 215], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 3, ceiling: 0.5, want: (r) => r.speed > 4.2 && r.speed < 5.2 },
  { name: 'crossing the gentiles court, running', from: [150, 215], face: Math.PI / 2, keys: ['KeyW', 'ShiftLeft'],
    seconds: 3, ceiling: 0.5, want: (r) => r.speed > 8.4 },
  { name: 'the southern stair up to the double gate', from: [-54, 380], face: 0, keys: ['KeyW'],
    seconds: 6, ceiling: -9, climb: true, target: 4.4, want: (r) => r.riseCubits >= 4.4 && r.metres > 14 },
  { name: 'the tunnel steps up into the outer court', from: [-54, 290], face: 0, keys: ['KeyW'],
    seconds: 6, ceiling: -4, climb: true, target: 4.8, want: (r) => r.riseCubits >= 4.8 && r.metres > 14 },
  { name: 'balustrade and terrace steps through the eastern gate', from: [204, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 7, ceiling: 0.5, climb: true, target: 3.5, want: (r) => r.riseCubits >= 3.5 && r.metres > 18 },
  { name: 'fifteen round steps through the inner gate', from: [54, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 7, ceiling: 4, climb: true, target: 2.8, want: (r) => r.riseCubits >= 2.8 && r.metres > 14 },
  { name: 'up the southern ramp to the altar', from: [-13, 52], face: 0, keys: ['KeyW'],
    seconds: 8, ceiling: 7.6, climb: true, target: 8.5, want: (r) => r.riseCubits >= 8.5 && r.metres > 14 },
  { name: 'twelve steps through the porch into the holy place', from: [-34, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 9, ceiling: 7.6, climb: true, target: 5.5, want: (r) => r.riseCubits >= 5.5 && r.metres > 18 },
  { name: 'the barracks stair to its landing', from: [-185, -111], face: 0, keys: ['KeyW'],
    seconds: 8, ceiling: 0.5, climb: true, target: 7.5, want: (r) => r.riseCubits >= 7.5 && r.metres > 14 },
]);
SHOW(herod, '/herod.html — southern stair, balustrade, inner gate, altar ramp, sanctuary & barracks');

const newJerusalem = await report('/new-jerusalem.html', '__newjerusalem', [
  { name: 'down the golden street, walking', from: [-14, -20], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 3, ceiling: 1, want: (r) => r.speed > 4.2 && r.speed < 5.2 },
  { name: 'down the golden street, running', from: [-14, -20], face: Math.PI / 2, keys: ['KeyW', 'ShiftLeft'],
    seconds: 3, ceiling: 1, want: (r) => r.speed > 8.4 },
  { name: 'up the 30 east steps through pearl gate', from: [60, 0], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 6, ceiling: 1, climb: true, target: 11.5, want: (r) => r.riseCubits >= 11.5 && r.metres > 20 },
  { name: 'over the arched gold-glass footbridge', from: [-52, -10], face: Math.PI, keys: ['KeyW'],
    seconds: 3, ceiling: 1, climb: true, target: 2.0, want: (r) => r.riseCubits >= 2.0 },
  { name: 'up the sapphire stairs to throne forecourt', from: [-214, 17], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 5, ceiling: 1, climb: true, target: 7.5, want: (r) => r.riseCubits >= 7.5 },
  { name: 'up the jasper ramp to 144c wall overlook', from: [-2.5, 16.5], face: Math.PI, keys: ['KeyW', 'ShiftLeft'],
    seconds: 11, ceiling: 1, climb: true, target: 142, want: (r) => r.riseCubits >= 142 },
]);
SHOW(newJerusalem, '/new-jerusalem.html — Pearl Gate, Gold Street, Bridges, Throne Forecourt & 144c Wall');

const nehemiah = await report('/nehemiah.html', '__nehemiah', [
  { name: 'water gate square, walking', from: [46, 16], face: Math.PI, keys: ['KeyW'],
    seconds: 3, ceiling: 0, want: (r) => r.speed > 4.2 && r.speed < 5.2 },
  { name: 'water gate square, running', from: [46, 16], face: Math.PI, keys: ['KeyW', 'ShiftLeft'],
    seconds: 3, ceiling: 0, want: (r) => r.speed > 8.4 },
  { name: 'in through valley gate threshold', from: [-228, 0], face: -Math.PI / 2, keys: ['KeyW'],
    seconds: 4, ceiling: 0, want: (r) => r.metres > 16 && r.rise < 2.5 },
  { name: 'up valley gate stair to wall-walk', from: [-201.8, -12.5], face: 0, keys: ['KeyW'],
    seconds: 10, ceiling: 0, climb: true, target: 10, want: (r) => r.riseCubits >= 10 },
  { name: 'along broad wall rampart, running', from: [-209.5, 136], face: Math.PI, keys: ['KeyW', 'ShiftLeft'],
    seconds: 4, want: (r) => r.speed > 8.0 && r.metres > 32 },
  { name: 'up sheep gate stair to north wall', from: [137.5, 331.8], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 10, ceiling: 0, climb: true, target: 11, want: (r) => r.riseCubits >= 11 },
  { name: 'up city of david steps from siloam', from: [34, -267], face: Math.PI, keys: ['KeyW'],
    seconds: 9, ceiling: 0, climb: true, target: 6.0, want: (r) => r.riseCubits >= 6.0 && r.metres > 32 },
  { name: 'up ezra wooden podium steps', from: [44, 32], face: -Math.PI / 2, keys: ['KeyW'],
    seconds: 4, ceiling: 0, climb: true, target: 3.0, want: (r) => r.riseCubits >= 3.0 },
  { name: 'up zerubbabel temple steps into hekhal', from: [156, 250], face: Math.PI / 2, keys: ['KeyW'],
    seconds: 6, ceiling: 0, climb: true, target: 3.2, want: (r) => r.riseCubits >= 3.2 && r.metres > 18 },
]);
SHOW(nehemiah, "/nehemiah.html — Valley Gate, Broad Wall, Sheep Gate, Siloam Steps, Ezra's Podium & Second Temple");

// A tour can end anywhere, including over the side of a mountain. Whatever
// the last stop was, the visitor must be handed back standing on the summit:
// the owner took control at the closing aerial and was set down on the north
// slope under a scarp, with no way back up.
await page.goto(URL + '/temple.html', { waitUntil: 'networkidle' });
await page.waitForFunction(() => !!globalThis.__temple, null, { timeout: 30_000 });
const handover = await page.evaluate(() => {
  const W = globalThis.__temple;
  const out = [];
  for (const [i, s] of W.TOUR.entries()) {
    if (s.y === undefined) continue;                  // only the stops in the air
    W.startTour();
    W.inspectStop(i);
    W.endTour();
    const p = W.walker.position;
    out.push({ stop: i + 1, x: +(p.x / W.CUBIT).toFixed(0), z: +(p.z / W.CUBIT).toFixed(0), eye: +p.y.toFixed(2) });
  }
  return out;
});
console.log('\n/temple.html — where the visitor stands when an aerial tour hands back');
for (const h of handover) {
  const ok = Math.abs(h.x) < 82 && Math.abs(h.z) < 48 && h.eye < 4;
  if (!ok) bad++;
  console.log(`${ok ? '   ' : '  ✗'} after stop ${String(h.stop).padStart(2)}   x ${String(h.x).padStart(5)}  z ${String(h.z).padStart(5)} cubits   eye ${h.eye} m`);
}

await browser.close();
console.log(bad ? `\n${bad} of the walk's own promises are not kept.` : '\nEvery promise the walk makes is kept.');
process.exit(bad ? 1 : 0);
