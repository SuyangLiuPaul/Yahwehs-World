#!/usr/bin/env node
// Supervisor browser host only. No WebGL inside npm run build. Outputs evidence, never publishes it.
import { mkdirSync } from 'node:fs';
import { chromium,webkit } from 'playwright';
const base=process.env.GAMES_URL??'http://127.0.0.1:5173';
const output='handoff/evidence/games-p1';mkdirSync(output,{recursive:true});
for(const [browserName,type]of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch({headless:true});
 try {
  for(const [width,height]of [[375,812],[844,390],[768,1024],[1440,900]])for(const lang of ['en','zh-Hans','zh-Hant','ru'])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',deviceScaleFactor:width===375?3:2});
   await page.addInitScript(({lang,theme})=>{localStorage.setItem('ydh.locale',lang);localStorage.setItem('yr.prefs.v1',JSON.stringify({theme}));},{lang,theme});
   for(const id of ['ark','tabernacle','temple']){
    await page.goto(`${base}/game-${id}.html`);await page.waitForFunction(()=>document.body.dataset.gameReady==='true');
    await page.screenshot({path:`${output}/${browserName}-${id}-${width}x${height}-${lang}-${theme}-title.png`});
    if(id!=='ark')continue;
    await page.goto(`${base}/game-ark.html?game=capture&quest=a1.2`);await page.waitForFunction(()=>document.body.dataset.gameReady==='true');
    await page.screenshot({path:`${output}/${browserName}-${id}-${width}x${height}-${lang}-${theme}-playing.png`});
    await page.locator('.card-expand').click();await page.screenshot({path:`${output}/${browserName}-${id}-${width}x${height}-${lang}-${theme}-card.png`});
    await page.locator('.game-header button').first().click();await page.screenshot({path:`${output}/${browserName}-${id}-${width}x${height}-${lang}-${theme}-quests.png`});
    await page.locator('.sheet-close').click();await page.locator('.game-header button').last().click();await page.screenshot({path:`${output}/${browserName}-${id}-${width}x${height}-${lang}-${theme}-settings.png`});
   }
   await page.close();
  }
 }finally{await browser.close();}
}
console.log(`Screenshots written to ${output}; review these images, not only the script exit status.`);
