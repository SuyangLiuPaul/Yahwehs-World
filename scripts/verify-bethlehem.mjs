// After the gallery build: node scripts/verify-bethlehem.mjs [outside-repo-shot-directory]
// Exercise the reader controls, including Next at the last stop. No capture camera or debug tier.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { serveDist } from './lib/dist-server.mjs';

const shots = process.argv[2];
if (shots) mkdirSync(shots, {recursive:true});
const browser = await chromium.launch({channel:'chrome', headless:true, args:['--ignore-gpu-blocklist','--enable-gpu-rasterization']});
let server;
try {
  server = await serveDist(resolve('dist'));
  for (const [width,height] of [[375,667],[375,812],[768,1024],[1280,800],[1440,900]]) {
    for (const lang of ['en','zh-Hans','zh-Hant','ru']) {
      const touch = width<=768;
      const context = await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
      try {
        await context.addInitScript(l => localStorage.setItem('ydh.locale',l),lang);
        await context.route('**/*',route=>route.request().url().startsWith(server.base+'/') ? route.continue() : route.abort());
        const page = await context.newPage(), errors = [];
        page.on('pageerror',error=>errors.push(error.message));
        page.on('console',m=>{if (/THREE.WebGLProgram|Shader Error/.test(m.text())) errors.push(m.text());});
        await page.goto(server.base+'/bethlehem.html');
        await page.waitForSelector('#loading.done',{state:'attached',timeout:120000});
        await page.evaluate(()=>document.fonts.ready);
        const press = id => touch ? page.locator(id).tap() : page.locator(id).click();
        await press('#tour');
        await page.waitForFunction(()=>document.body.dataset.guide==='ready' && window.__walk.tour.running);
        await press('#tour-toggle');
        for(let i=0;i<8;i++) {
          await page.waitForFunction(index=>window.__walk.tour.paused && window.__walk.tour.currentIndex===index &&
            window.__walk.walkState===(index>5?'night':index===2?'evening':'harvest') && document.querySelector('#said').textContent.length>0,i);
          await page.waitForTimeout(650);
          const stats = await page.evaluate(()=>{
            const el=document.querySelector('#said'), r=el.getBoundingClientRect();
            return {lang:document.documentElement.lang,triangles:window.__walk.stage.stats.triangles,
              fits:r.height>0 && r.top>=0 && r.bottom<=innerHeight+1 && r.left>=-1 && r.right<=innerWidth+1 && el.scrollHeight<=el.clientHeight+1};
          });
          console.log(width,height,lang,i+1,stats);
          if(shots) await page.screenshot({path:join(shots,[width+'x'+height,lang,i+1].join('-')+'.jpg'),quality:88});
          assert.equal(stats.lang,lang);
          assert.ok(stats.fits,'caption cut off at stop '+(i+1));
          await press('#tour-next');
        }
        await page.locator('#tour-end[open]').waitFor();
        assert.deepEqual(errors,[]);
      } finally { await context.close(); }
    }
  }
} finally {
  await browser.close();
  await server?.close();
}
