// Requires a local DEV server and Chrome. Keeps the reader's FOV and actual
// tour stops; writes screenshots for all five walks, three sizes, both locales.
// node scripts/verify-walkers.mjs --url http://127.0.0.1:5175 --out handoff/walkers/browser
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const arg = (name, fallback) => process.argv.includes(name) ? process.argv[process.argv.indexOf(name)+1] : fallback;
const base=arg('--url','http://127.0.0.1:5175'), out=arg('--out','handoff/walkers/browser');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist']});
mkdirSync(out,{recursive:true});
const results=[];
try {
  for(const [walk,handle] of Object.entries({tabernacle:'__walk',temple:'__temple',ark:'__ark',palace:'__palace',nehemiah:'__nehemiah',herod:'__herod',jericho:'__jericho',ezekiel:'__ezekiel'})) {
    for(const [width,height] of [[375,812],[768,1024],[1440,900]]) for(const locale of ['en','zh-Hans']) {
      const tier=width===375?'phone':width===768?'tablet':'desktop';
      const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
      await context.addInitScript(l=>localStorage.setItem('ydh.locale',l),locale);
      const page=await context.newPage();
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      const cdp=await context.newCDPSession(page);
      if(tier==='phone') await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
      await page.goto(`${base}/${walk}.html`,{timeout:240000});
      await page.waitForFunction(h=>window[h]&&window.__stage&&window.__walkers,handle,{timeout:240000});
      await page.evaluate(async h=>{await Promise.all([window.__stage.ready,window.__walkers.ready,window[h].materialsReady]);},handle);
      const selected=await page.evaluate(h=>{
        const w=window[h], actors=window.__walkers.actors;
        const stops=w.TOUR ?? w.PALACE_TOUR ?? w.NEHEMIAH_TOUR ?? w.ARK_TOUR ?? w.TEMPLE_TOUR;
        // Use the existing selector, which enumerates every actual tour stop.
        const n=document.querySelector('#tour-stop')?.options.length ?? stops?.length ?? 1;
        let best=0,distance=Infinity;
        for(let i=0;i<n;i++) {
          w.inspectStop(i);
          const camera=window.__stage.stage.camera;
          const d=Math.min(...actors.map(a=>a.root.position.distanceTo(camera.position)));
          if(d<distance){best=i;distance=d;}
        }
        w.inspectStop(best);return {stop:best,distance};
      },handle);
      await page.waitForTimeout(1200);
      const file=`${walk}-${width}x${height}-${locale}-s${selected.stop}.png`;
      await page.screenshot({path:join(out,file)}); // forces a real frame before querying
      const sample=await page.evaluate(async()=>{
        const s=window.__stage.stage,w=window.__walkers;
        // Same camera/frame time: incremental geometry cost of the walker group.
        s.render(0);const visible={...s.renderer.info.render};
        w.root.visible=false;s.render(0);const hidden={...s.renderer.info.render};
        w.root.visible=true;s.render(0);
        const memory={...s.renderer.info.memory};
        const start=performance.now();let frames=0;
        await new Promise(resolve=>{
          const frame=()=>{frames++;if(performance.now()-start<5000)requestAnimationFrame(frame);else resolve();};
          requestAnimationFrame(frame);
        });
        const fps=frames*1000/(performance.now()-start);
        const b=document.querySelector('.walker-bubble');
        const r=b&&!b.hidden?b.getBoundingClientRect():null;
        return {patrolHits:w.validate(),stats:{...w.stats},rendererInfo:{visible,hidden,memory},fps,
          bubbleFits:!r||(r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight),
          camera:{fov:s.camera.fov,position:s.camera.position.toArray()}};
      });
      const row={walk,width,height,locale,tier,cpuRate:tier==='phone'?4:1,selected,file,errors,...sample};
      results.push(row);console.log(JSON.stringify(row));
      await context.close();
    }
  }
} finally {
  writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
  await browser.close();
}
if(results.some(r=>r.patrolHits||!r.bubbleFits||r.errors.length))process.exitCode=1;
