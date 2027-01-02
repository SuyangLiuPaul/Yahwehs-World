// Frame-time and counter measurement for a walk's full guided tour (walks spec §2.11, §6 fps.json).
//
//   node scripts/walk-perf.mjs --url http://127.0.0.1:PORT --walk tabernacle [--tier phone] [--cpu 4] [--out fps.json]
//
// Headless Chrome on this Mac with the CPU slowed --cpu times (CDP Emulation.setCPUThrottlingRate) at a phone viewport and
// the phone tier: NOT device evidence — a number to compare before/after and between walks, not a claim about an iPhone.
// Records every frame's time over the whole tour, the stage's dynamic pixel ratio, and per stop the triangles, draw calls
// and shadow passes the stage counted.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const URL0 = arg('--url', 'http://127.0.0.1:5391');
const WALK = arg('--walk', 'tabernacle');
const TIER = arg('--tier', 'phone');
const CPU = Number(arg('--cpu', 4));
const OUT = arg('--out');
const handle = { ark: '__ark', temple: '__temple', palace: '__palace', nehemiah: '__nehemiah', herod: '__herod', jericho: '__jericho', sinai: '__sinai', ezekiel: '__ezekiel', crossing: '__crossing', babylon: '__babylon', capernaum: '__capernaum', bethlehem: '__bethlehem', egypt: '__egypt', voyage: '__voyage', 'new-jerusalem': '__newjerusalem' }[WALK] ?? '__walk';
const vp = TIER === 'phone' ? { width: 440, height: 956, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { width: 1440, height: 900, deviceScaleFactor: 2 };

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
try {
  const ctx = await browser.newContext(vp);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  await page.goto(`${URL0}/${WALK}.html?tier=${TIER}`, { timeout: 240000 });
  await page.waitForFunction((h) => window[h] && window.__stage, handle, { timeout: 240000 });
  await page.evaluate((h) => Promise.all([window[h].ready, window[h].materialsReady, window.__stage.ready]), handle);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const result = await page.evaluate(async (h) => {
    const w = window[h], st = window.__stage.stage;
    const frames = [], dpr = [], perStop = [];
    let last = performance.now();
    let running = true;
    const spikes = [];
    const tick = (t) => { frames.push(t - last); if (t - last > 50) spikes.push({ ms: +(t - last).toFixed(0), stop: w.tour.currentIndex + 1, at: +((t - t0) / 1000).toFixed(1) }); last = t; dpr.push(st.stats.dpr); if (running) requestAnimationFrame(tick); };
    const t0 = performance.now();
    requestAnimationFrame(tick);
    w.startTour();
    let lastStop = -1;
    await new Promise((resolve) => {
      const poll = () => {
        const i = w.tour.currentIndex;
        if (i !== lastStop) { lastStop = i; perStop.push({ stop: i + 1, triangles: st.stats.triangles, calls: st.stats.calls, shadowPasses: st.stats.shadowPasses }); }
        else if (perStop.length) { const p = perStop[perStop.length - 1]; p.triangles = Math.max(p.triangles, st.stats.triangles); p.calls = Math.max(p.calls, st.stats.calls); }
        if (!w.tour.running && !w.tour.paused && performance.now() - t0 > 3000) return resolve();
        if (performance.now() - t0 > 240000) return resolve();
        setTimeout(poll, 100);
      };
      poll();
    });
    running = false;
    const mem = st.renderer.info.memory;
    return { frames: frames.slice(5), spikes, dpr, perStop, memory: { geometries: mem.geometries, textures: mem.textures } };
  }, handle);
  const ms = [...result.frames].sort((a, b) => a - b);
  const q = (p) => ms[Math.min(ms.length - 1, Math.floor(ms.length * p))];
  const fps = (m) => +(1000 / m).toFixed(1);
  const lowest = ms.slice(Math.floor(ms.length * 0.99));
  const summary = {
    walk: WALK, tier: TIER, cpuSlowdown: CPU, viewport: vp, frames: ms.length,
    medianMs:q(.5), p95Ms:q(.95), medianFps: fps(q(0.5)), onePercentLowFps: fps(lowest.reduce((a, b) => a + b, 0) / Math.max(1, lowest.length)), minFps: fps(ms[ms.length - 1]),
    dprStart: result.dpr[0], dprEnd: result.dpr[result.dpr.length - 1], dprMin: Math.min(...result.dpr),
    spikes: result.spikes, perStop: result.perStop, memory: result.memory,
    note: 'headless Chrome on a Mac with CPU throttling — not device evidence',
  };
  if (arg('--baseline')) {
    const b=JSON.parse(readFileSync(arg('--baseline'),'utf8'));
    if (b.walk!==WALK || b.tier!==TIER || b.cpuSlowdown!==CPU || b.viewport.width!==vp.width || b.viewport.height!==vp.height)
      throw Error('frame-time baseline settings differ');
    const baseline=b.medianMs ?? 1000/b.medianFps;
    if (!(baseline>0 && ms.length>0)) throw Error('missing frame-time samples');
    summary.b1Ratio=summary.medianMs/baseline;
    if (summary.b1Ratio>1.10) process.exitCode=1;
  }
  console.log(JSON.stringify({ ...summary, perStop: undefined }, null, 1));
  console.log('per stop:', summary.perStop.map((p) => `${p.stop}:${(p.triangles / 1000).toFixed(0)}k/${p.calls}`).join(' '));
  if (OUT) writeFileSync(OUT, JSON.stringify({ ...summary, dprTrace: result.dpr.filter((_, i) => i % 30 === 0) }, null, 1));
} finally {
  await browser.close();
}
