// WebXR spike measurement (duet/webxr-spike). NOT RUN YET: written in an
// environment with no Chrome; run it on a machine that has one.
//
//   npm run dev -- --port 5175 --strictPort          (DEV: needs window.__walk)
//   npm i --no-save iwer@2                            (Meta's WebXR emulation runtime)
//   node scripts/measure-xr.mjs                       → handoff/evidence/webxr-spike/
//
// 1. Desktop 1440×900, real desktop Chrome with no headset (navigator.xr exists,
//    immersive-vr unsupported, so the VR button must NOT appear): screenshot of the gate and of the walk,
//    5 s frame-time sample, renderer.info calls/triangles. Run once on main and
//    once on this branch; the two gate screenshots should match pixel for pixel.
// 2. With IWER's Meta Quest 3 profile installed before the page loads: the
//    "Walk it in VR" button must appear; enter, sample 5 s of XR frames,
//    renderer.info per XR frame (both eyes), screenshot of the emulated view.
// Frame times from a desktop GPU or a software renderer are NOT headset frame
// times; the draw-call and triangle counts are the numbers that carry over.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const url = process.env.TEST_URL ?? 'http://127.0.0.1:5175/tabernacle.html';
const dir = process.env.EVIDENCE_DIR ?? 'handoff/evidence/webxr-spike';
const tag = process.env.TAG ?? 'branch';
await mkdir(dir, { recursive: true });

async function sample(page, seconds = 5) {
  return page.evaluate(async (s) => {
    const r = window.__walk.renderer;
    const times = [];
    let last = performance.now();
    const end = last + s * 1000;
    await new Promise((done) => {
      const tick = () => {
        const now = performance.now(); times.push(now - last); last = now;
        if (now < end) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    });
    times.sort((a, b) => a - b);
    const q = (p) => +times[Math.floor(p * (times.length - 1))].toFixed(2);
    return { frames: times.length, fps: +(times.length / s).toFixed(1), p50: q(.5), p95: q(.95),
      calls: r.info.render.calls, triangles: r.info.render.triangles, presenting: r.xr.isPresenting };
  }, seconds);
}

const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--enable-features=WebXR'] });
const out = {};
try {
  // ── 1. desktop, no WebXR ────────────────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url); await page.waitForSelector('#loading.done', { state: 'attached' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${dir}/desktop-1440-gate-${tag}.png` });
    out.vrButtonWithoutXR = await page.locator('#enter-vr').count();
    await page.click('#enter'); await page.waitForTimeout(800);
    await page.screenshot({ path: `${dir}/desktop-1440-walk-${tag}.png` });
    out.desktop = await sample(page);
    await ctx.close();
  }
  // ── 2. emulated Quest 3 (IWER) ──────────────────────────────────────────
  let iwer = null;
  try {
    const r = await build({ stdin: { contents: "import { XRDevice, metaQuest3 } from 'iwer'; const d = new XRDevice(metaQuest3); d.installRuntime(); window.__xrDevice = d;", resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' });
    iwer = r.outputFiles[0].text;
  } catch (e) { out.emulator = `skipped: iwer not installed (${e.message.split('\n')[0]})`; }
  if (iwer) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(iwer);
    const page = await ctx.newPage();
    await page.goto(url); await page.waitForSelector('#loading.done', { state: 'attached' });
    await page.waitForSelector('#enter-vr', { timeout: 15000 });
    await page.screenshot({ path: `${dir}/emulator-gate-with-vr-button.png` });
    await page.click('#enter-vr'); await page.waitForTimeout(2000);
    out.emulator = await sample(page);
    await page.screenshot({ path: `${dir}/emulator-quest3-view.png` });
    await ctx.close();
  }
} finally {
  await browser.close();
}
await writeFile(`${dir}/measure-${tag}.json`, JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
