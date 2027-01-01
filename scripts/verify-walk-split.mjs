// Compare two gallery builds which differ only in code. Retain the old HTML, JS and CSS,
// share the current dist's unchanged models, textures, fonts and other public files.
// node scripts/verify-walk-split.mjs /path/to/baseline /path/to/output
import assert from 'node:assert/strict';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { chromium } from 'playwright';
import { serveDist } from './lib/dist-server.mjs';
import { walkParts } from './lib/pwa-build.mjs';

const baseline = resolve(process.argv[2]), output = resolve(process.argv[3]);
const walks = ['tabernacle', 'temple', 'ark', 'palace', 'nehemiah'];
const screens = [[375, 667], [1280, 800], [375, 812], [768, 1024], [1440, 900]];
const results = [], failures = [];
const record = row => {
  results.push(row);
  console.log(JSON.stringify(row));
  writeFileSync(join(output, 'results.json'), JSON.stringify({ results, failures }, null, 2));
};
mkdirSync(output, { recursive: true });
for (const walk of walks) assert.ok(existsSync(join(baseline, walk + '.html')));
const before = await serveDist('dist', { handler(_req, res, { pathname }) {
  if (!/^\/(?:[a-z]+\.html|assets\/[\w.-]+\.(js|css))$/.test(pathname)) return false;
  const file = join(baseline, pathname);
  if (!existsSync(file)) return false;
  res.writeHead(200, { 'content-type': ({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'})[extname(file)], 'cache-control':'no-store' });
  res.end(readFileSync(file));
  return true;
} });
const after = await serveDist('dist');
let browser;
async function check(name, fn) {
  try { await fn(); }
  catch (e) { failures.push(name); record({ name, error: String(e.stack ?? e).slice(0, 1500) }); }
}

async function visit({ walk, size: [width, height], locale = 'en', old, shot, intercept }, inspect) {
  const touch = width <= 768;
  const ctx = await browser.newContext({ viewport: {width, height}, screen: {width, height},
    deviceScaleFactor: touch ? 2 : 1, isMobile: touch, hasTouch: touch, serviceWorkers: 'block' });
  try {
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(30000);
    await page.addInitScript(lang => {
      localStorage.setItem('ydh.locale', lang);
      performance.setResourceTimingBufferSize(3000);
      new MutationObserver((_, observer) => {
        if (document.querySelector('#loading.done')) {
          window.firstPicture = performance.now();
          observer.disconnect();
        }
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
    }, locale);
    if (intercept) await page.route(/\/assets\/walk-guide-[\w-]+\.js(?:\?.*)?$/, intercept);
    await page.goto((old ? before : after).base + '/' + walk + '.html' + (shot ? '?shot=1' : ''), {waitUntil:'domcontentloaded', timeout:180000});
    await page.waitForFunction(() => window.firstPicture > 0, null, {timeout:240000});
    const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
    const value = await inspect(page, press);
    assert.deepEqual(errors, []);
    return value;
  } finally { await ctx.close(); }
}

// No shot, debug camera, tier override, service worker or warm HTTP cache in the timing run.
async function timing(walk, old) {
  await visit({walk, old, size: screens[0]}, async (page, press) => {
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#loading')).visibility === 'hidden');
    await page.screenshot({path:join(output, walk + (old ? '-before' : '-after') + '-phone-opening.jpg'), quality:80, scale:'css'});
    await press('#tour');
    await page.waitForSelector('#tour-toggle:visible');
    const metrics = await page.evaluate(async () => {
      const times = [];
      for (let i = 0; i < 31; i++) times.push(await new Promise(requestAnimationFrame));
      const frames = times.slice(1).map((t, i) => t - times[i]).sort((a,b) => a-b);
      const entries = performance.getEntriesByType('resource');
      const start = s => entries.find(r => r.name.includes(s))?.startTime;
      return { firstMs: window.firstPicture, medianFrameMs: frames[15], p95FrameMs: frames[28],
        guideMs: start('/assets/walk-guide-'), linesMs: start('/data/walker-lines.json'),
        contactMs: start('/assets/walk-contact-'), exportMs: start('/assets/walk-bake-export-') };
    });
    record({walk, old, ...metrics});
    if (!old) {
      assert.ok(metrics.guideMs >= metrics.firstMs && metrics.linesMs >= metrics.firstMs);
      assert.equal(metrics.contactMs, undefined);
      assert.equal(metrics.exportMs, undefined);
    }
  });
}

async function delayed(walk, mode) {
  let requests = 0;
  const release = Promise.withResolvers();
  try {
    await visit({walk, size: screens[0], shot: mode === 'ask', intercept: async route => {
      requests++;
      if (mode === 'missing' || (mode === 'retry' && requests === 1)) return route.abort('failed');
      await release.promise;
      await route.continue();
    }}, async (page, press) => {
      if (mode === 'missing') {
        await press('#enter');
        await page.waitForSelector('#hud:visible');
        await page.waitForTimeout(1200); // allow the 500 ms retry before checking free exit
        assert.ok(requests >= 2);
        await press('#walk-exit');
        await page.waitForSelector('#enter:visible');
      } else if (mode === 'ask') {
        await press('#enter');
        await page.waitForSelector('#hud:visible');
        const point = await page.evaluate(() => {
          const { stage: { camera }, THREE } = window.__stage;
          camera.updateWorldMatrix(true, false);
          const p = new THREE.Vector3(50 * .445, 2 * .445, 0).project(camera);
          const r = document.querySelector('#stage').getBoundingClientRect();
          return [r.left + (1 - p.x) * r.width / 2,   // the tabernacle's picture is turned (src/walk/compass.ts)
            r.top + (1 - p.y) * r.height / 2];
        });
        await page.touchscreen.tap(...point);
        assert.equal(await page.locator('#walk-ask').count(), 0);
        release.resolve();
        await page.waitForSelector('#walk-ask:visible');
        assert.match(await page.locator('#walk-ask p').innerText(), /Outside the gate/);
      } else {
        await press('#tour');
        assert.ok(await page.locator('#hud').isHidden());
        release.resolve();
        await page.waitForSelector('#tour-toggle:visible');
        assert.equal(await page.locator('#tour-stop').inputValue(), '0');
        assert.ok(requests >= (mode === 'retry' ? 2 : 1));
      }
      record({walk, mode, requests});
    });
  } finally { release.resolve(); }
}

async function scan(walk, size, locale, key, old) {
  return visit({walk, size, locale, old, shot:true}, async (page, press) => {
    if (!old) await page.waitForSelector('body[data-guide="ready"]', {state:'attached'});
    await page.evaluate(async () => { await window.__stage.ready; window.__stage.shotAt(2); });
    const frames = [];
    async function capture(index) {
      const frame = await page.evaluate(async () => {
        const {stage, shotAt} = window.__stage;
        const tick = () => new Promise(requestAnimationFrame);
        await tick(); await tick(); shotAt(2); await tick(); await tick();
        const canvas = document.querySelector('#stage'), thumb = document.createElement('canvas');
        thumb.width = 320; thumb.height = Math.round(canvas.height / canvas.width * thumb.width);
        const ctx = thumb.getContext('2d');
        ctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
        const bytes = ctx.getImageData(0, 0, thumb.width, thumb.height).data;
        let str = '';
        for (let i = 0; i < bytes.length; i += 16384) str += String.fromCharCode(...bytes.subarray(i, i + 16384));
        return { pixels:btoa(str), triangles:stage.stats.triangles, tier:stage.tier,
          camera:[...stage.camera.matrixWorld.elements, stage.camera.fov], caption:document.querySelector('#where').textContent };
      });
      frames.push({...frame, pixels:Buffer.from(frame.pixels, 'base64')});
      await page.screenshot({path:join(output, key + '-' + (old ? 'before' : 'after') + '-' + index + '.jpg'), quality:77, scale:'css'});
    }
    await page.waitForFunction(() => +getComputedStyle(document.querySelector('#loading')).opacity === 0 ||
      getComputedStyle(document.querySelector('#loading')).visibility === 'hidden' ||
      getComputedStyle(document.querySelector('#loading')).display === 'none');
    await capture('gate');
    await press('#tour');
    await page.waitForSelector('#tour-toggle:visible');
    const n = await page.locator('#tour-stop option').count();
    assert.ok(n >= 12);
    await page.locator('#tour-stop').evaluate(el => { el.value = '0'; el.dispatchEvent(new Event('change')); });
    for (let i = 0; i < n; i++) {
      assert.equal(await page.locator('#tour-stop').inputValue(), String(i));
      await capture(i);
      await press('#tour-next');
    }
    await page.waitForSelector('#tour-end[open]');
    return frames;
  });
}

async function compare(walk, size, locale, key) {
  const a = await scan(walk, size, locale, key, true), b = await scan(walk, size, locale, key, false);
  assert.equal(a.length, b.length);
  const diffs = a.map((frame, i) => {
    const other = b[i], p = frame.pixels, q = other.pixels;
    assert.equal(p.length, q.length);
    assert.equal(frame.tier, other.tier);
    let total = 0, changed = 0, peak = 0;
    for (let j = 0; j < p.length; j += 4) {
      const d = Math.max(...[0,1,2].map(k => Math.abs(p[j+k] - q[j+k])));
      total += d; if (d > 10) changed++;
      peak = Math.max(peak, q[j], q[j+1], q[j+2]);
    }
    return { stop:i-1, mean:total*4/p.length, fraction:changed*4/p.length, peak, triangles:other.triangles,
      pose:Math.max(...frame.camera.map((x,k) => Math.abs(x-other.camera[k]))), caption:i===0 || frame.caption===other.caption };
  });
  record({key, tier:b[0].tier, diffs});
  // Wind, crowds and particles may still animate. Surface every difference for review.
  assert.ok(diffs.every(d => d.peak > 0 && d.pose < 1e-5 && d.caption && d.mean < 1 && d.fraction < .01), 'review image pairs and camera/label deltas');
}

async function offline() {
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    await page.goto(after.base + '/index.html');
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, {timeout:90000});
    await ctx.setOffline(true);
    const parts = walkParts('dist');
    const failed = await page.evaluate(async urls => {
      const bad = [];
      for (const url of urls) {
        const r = await fetch(url + '?retry=1').catch(() => null);
        if (!r?.ok || !(await r.arrayBuffer()).byteLength) bad.push(url);
      }
      return bad;
    }, [...parts, '/data/walker-lines.json']);
    assert.deepEqual(failed, []);
    record({offline:parts.length + 1});
  } finally { await ctx.close(); }
}
try {
  browser = await chromium.launch({channel:'chrome', headless:true, args:['--ignore-gpu-blocklist','--enable-gpu-rasterization']});
  await check('offline', offline);
  for (const walk of walks) {
    for (const old of [true,false]) await check(walk + '-timing-' + old, () => timing(walk, old));
    for (const mode of ['hold', 'retry', 'missing', ...(walk === 'tabernacle' ? ['ask'] : [])])
      await check(walk + '-' + mode, () => delayed(walk, mode));
  }
  for (const size of screens) for (const locale of ['en','zh-Hans']) for (const walk of walks) {
    const key = [walk, size.join('x'), locale].join('-');
    await check(key, () => compare(walk, size, locale, key));
  }
} finally {
  await browser?.close(); before.close(); after.close();
}
assert.deepEqual(failures, []);
