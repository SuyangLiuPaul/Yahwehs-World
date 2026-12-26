// Dev-server check of walker facing in a real free walk (hud visible).
//   npx vite --port 5394 --strictPort &   then   node scripts/verify-walker-facing.mjs [chromium|webkit] [out]
// For each kind: a side view while it walks (face must lead) and a front view while it speaks.
import { chromium, webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
import { loadavg } from 'node:os';
const engine = process.argv[2] ?? 'chromium', out = process.argv[3] ?? 'handoff/walkers/shots/facing';
mkdirSync(out, { recursive: true });
while (loadavg()[0] >= 12) { console.log('gate wait', loadavg()[0]); await new Promise(r => setTimeout(r, 30000)); }
const browser = await (engine === 'webkit' ? webkit : chromium).launch(engine === 'webkit' ? {} : { channel: 'chrome', args: ['--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
await ctx.addInitScript(() => localStorage.setItem('ydh.locale', 'en'));
const page = await ctx.newPage();
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto('http://localhost:5394/tabernacle.html', { timeout: 240000 });
await page.waitForFunction(() => window.__walkers && window.__walk, null, { timeout: 240000 });
await page.evaluate(async () => { await window.__walkers.ready; await window.__walk.ready; });
await page.waitForTimeout(1500);
// Intro card up (hud hidden): a walker 2 m from the camera must neither stop nor show a bubble.
const intro = await page.evaluate(async () => {
  const a = window.__walkers.actors[0], q = a.root.position;
  window.__walk.walker.setPose({ x: q.x + 1.5, z: q.z + 1.5, y: q.y, yaw: 0, pitch: 0 });
  await new Promise(r => setTimeout(r, 3000));
  return { hudHidden: document.getElementById('hud').hidden, bubbleHidden: document.querySelector('.walker-bubble').hidden, near: a.visit.near, action: a.action };
});
console.log('intro', JSON.stringify(intro));
await page.waitForSelector('#loading', { state: 'detached', timeout: 240000 }).catch(() => {});
await page.waitForTimeout(1000);
await page.click('#enter');
await page.waitForTimeout(500);
const hud = await page.evaluate(() => !document.getElementById('hud').hidden);
console.log('hud visible', hud);
const info = {};
await page.evaluate(() => { const p = window.__walkers.actors[0].root.position; window.__walk.walker.setPose({ x: p.x + 60, z: p.z + 60, y: p.y, yaw: 0, pitch: 0 }); });
// Foot test: while a foot is planted (near the ground) it must move BACKWARD relative to the body.
// Mean stance velocity along the heading should be about -clip pace when the feet are right.
for (const kind of ['man', 'woman', 'priest']) {
  info[kind + '-stance'] = await page.evaluate(async (kind) => {
    const W = window.__walkers, s = W.stage, a = W.actors.find(a => a.spec.kind === kind);
    const aim = () => { const q = a.root.position, cx = q.x + 7, cz = q.z + 7; window.__walk.walker.setPose({ x: cx, z: cz, y: q.y, yaw: Math.atan2(-(q.x - cx), -(q.z - cz)), pitch: 0 }); };
    aim();
    while (a.action !== 'walk') { await new Promise(r => setTimeout(r, 200)); aim(); }
    const foot = a.model.getObjectByName('mixamorigLeftFoot'), p = new foot.position.constructor(), S = [];
    let lt = -1; const t0 = s.t;
    while (s.t - t0 < 6) {
      await new Promise(r => setTimeout(r, 30)); if (s.t === lt) continue; lt = s.t; aim();
      if (a.action !== 'walk') { S.push(null); continue; }
      foot.getWorldPosition(p);
      const yaw = a.root.rotation.y;
      S.push({ t: s.t, y: p.y - a.root.position.y, along: (p.x - a.root.position.x) * Math.sin(yaw) + (p.z - a.root.position.z) * Math.cos(yaw) });
    }
    const ys = S.filter(Boolean).map(q => q.y).sort((x, y) => x - y), cut = ys[Math.floor(ys.length * 0.3)], v = [];
    for (let i = 1; i < S.length; i++) if (S[i] && S[i - 1] && S[i].y <= cut && S[i - 1].y <= cut) v.push((S[i].along - S[i - 1].along) / (S[i].t - S[i - 1].t));
    return { n: v.length, meanStanceVelAlongHeading: v.length ? +(v.reduce((x, y) => x + y, 0) / v.length).toFixed(3) : null, pace: +a.speed.toFixed(3) };
  }, kind);
}
if (process.env.STANCE_ONLY) { console.log(JSON.stringify(info)); await browser.close(); process.exit(0); }
for (const kind of ['man', 'woman', 'priest']) {
  // walking side view
  let ok = false;
  for (let tries = 0; tries < 80 && !ok; tries++) {
    ok = await page.evaluate((kind) => {
      const W = window.__walkers, w = window.__walk.walker;
      const a = W.actors.find(a => a.spec.kind === kind);
      if (a.action !== 'walk') return false;
      const p = a.root.position, yaw = a.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
      const cx = p.x + fz * 4.2, cz = p.z - fx * 4.2, dx = p.x - cx, dz = p.z - cz;
      w.setPose({ x: cx, z: cz, y: p.y, yaw: Math.atan2(-dx, -dz), pitch: -0.02 });
      return true;
    }, kind);
    if (!ok) await page.waitForTimeout(500);
  }
  await page.waitForTimeout(250);
  info[kind + '-walk'] = await page.evaluate((kind) => { const a = window.__walkers.actors.find(a => a.spec.kind === kind); return { action: a.action, near: a.visit.near }; }, kind);
  await page.screenshot({ path: `${out}/${engine}-${kind}-walking-side.png` });
  // speaking front view: camera 2.4 m ahead of the actor on its own heading side
  await page.evaluate((kind) => {
    const W = window.__walkers, w = window.__walk.walker;
    const a = W.actors.find(a => a.spec.kind === kind), p = a.root.position;
    const cx = p.x + 1.2, cz = p.z + 2.1;
    w.setPose({ x: cx, z: cz, y: p.y, yaw: Math.atan2(-(p.x - cx), -(p.z - cz)), pitch: 0.03 });
  }, kind);
  await page.waitForTimeout(4500);
  info[kind + '-speak'] = await page.evaluate((kind) => {
    const a = window.__walkers.actors.find(a => a.spec.kind === kind), b = document.querySelector('.walker-bubble');
    return { action: a.action, bubble: !b.hidden, text: b.textContent.slice(0, 40) };
  }, kind);
  await page.screenshot({ path: `${out}/${engine}-${kind}-speaking-front.png` });
  // walk away so the next kind starts fresh
  await page.evaluate(() => { const p = window.__walkers.actors[0].root.position; window.__walk.walker.setPose({ x: p.x + 40, z: p.z + 40, y: p.y, yaw: 0, pitch: 0 }); });
  await page.waitForTimeout(800);
}
console.log(JSON.stringify({ engine, info, errors }, null, 1));
await browser.close();
