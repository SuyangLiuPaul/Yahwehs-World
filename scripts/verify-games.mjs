#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inlineEventAttributes } from './lib/shell-csp.mjs';
import { GAME_PAGES } from './lib/game-pages.mjs';
export const BASE='e21955f', GAME_MAX=1024*1024;
export function protectedCheck(){const paths=['src/structures','src/walk','public/walks','scripts/bake-walk.mjs'];execFileSync('git',['diff','--exit-code',BASE,'--',...paths],{stdio:'pipe'});const untracked=execFileSync('git',['status','--short','--untracked-files=all','--',...paths],{encoding:'utf8'});if(untracked.trim())throw new Error(`Protected paths changed: ${untracked}`);}
const files=dir=>existsSync(dir)?readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]):[];
export function gameBudget(dist='dist-shell'){
  const report=JSON.parse(readFileSync(`${dist}/games-bundle.json`,'utf8'));
  if(!report.entry||!report.chunks.some(c=>c.file===report.entry))throw new Error('Missing game engine entry in emitted ownership report');
  for(const g of GAME_PAGES)if(!readFileSync(`${dist}/${g.file}`,'utf8').includes(`/${report.entry}`))throw new Error(`Game engine entry not linked: ${g.file}`);
  const paths=new Set([...report.chunks.map(c=>`${dist}/${c.file}`),...(report.css??[]).map(file=>`${dist}/${file}`),...GAME_PAGES.map(g=>`${dist}/${g.file}`),...files(`${dist}/data/games`),...files(`${dist}/games`)]);
  let total=0;for(const path of paths){if(!existsSync(path))throw new Error(`Missing game asset ${path}`);total+=statSync(path).size;}
  if(total>GAME_MAX)throw new Error(`Games ${total} bytes > ${GAME_MAX}`);
  const css=(report.css??[]).reduce((n,file)=>n+statSync(`${dist}/${file}`).size,0);if(css>30*1024)throw new Error(`Game CSS ${css} > 30 KiB`);
  const js=report.chunks.reduce((n,c)=>n+statSync(`${dist}/${c.file}`).size,0);if(js>380*1024)throw new Error(`Game JS ${js} > 380 KiB`);
  return {bytes:total,KiB:Number((total/1024).toFixed(2)),jsBytes:js,cssBytes:css,files:paths.size};
}
/** Run on supervisor's browser host: real walks must report lightmap ready, games no errors/over-budget frames. */
async function browserCheck(){
  const {chromium,webkit}=await import('playwright');
  const url=process.env.GAMES_URL??'http://127.0.0.1:5173';
  for(const type of [chromium,webkit]){
    const browser=await type.launch({headless:true});
    try {
      for(const id of ['ark','tabernacle','temple']){const page=await browser.newPage();await page.goto(`${url}/${id}.html`);await page.waitForFunction(()=>document.body.dataset.lightmap==='ready',null,{timeout:180000});await page.close();}
      for(const game of GAME_PAGES){const page=await browser.newPage({viewport:{width:375,height:812}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await page.goto(`${url}/${game.file}`);await page.waitForFunction(()=>document.body.dataset.gameReady==='true');
        const metrics=await page.evaluate(()=>window.__gameMetrics);if(metrics.calls>60||metrics.triangles>150000||metrics.internalPixels>200000)throw new Error(`Phone render budget: ${JSON.stringify(metrics)}`);if(errors.length)throw new Error(errors.join('\n'));await page.close();}
    }finally{await browser.close();}
  }
}
/** LOOK-SPEC §10.20: at four layouts every control is inside the viewport and at least 44 px, the card has no number input and no edition code,
 *  and the subject box lies inside the safe rectangle. Needs the dev server (the capture flag). */
export async function layoutCheck(type,url){
  const sizes=[[390,844],[844,390],[820,1180],[1440,900]],bad=[];
  const browser=await type.launch({headless:true});
  try{for(const [w,h] of sizes)for(const q of ['a1.2','a4.2']){
    const page=await browser.newPage({viewport:{width:w,height:h}});
    await page.goto(`${url}/game-ark.html?game=capture&quest=${q}`);await page.waitForFunction(()=>document.body.dataset.gameReady==='true',null,{timeout:180000});await page.waitForTimeout(1200);
    const r=await page.evaluate(({q})=>{const out=[],W=innerWidth,H=innerHeight;
      for(const e of document.querySelectorAll('.g-ui button, .g-ui a, .g-ui summary, .g-ui input, .g-ui select')){
        if(e.closest('[hidden]')||e.matches('.take,.yr-fn,.g-handle,.sheet-close'))continue;const b=e.getBoundingClientRect();if(!b.width&&!b.height)continue;
        const name=(e.getAttribute('aria-label')||e.textContent||e.className).trim().slice(0,24);
        if(b.left<-.5||b.top<-.5||b.right>W+.5||b.bottom>H+.5)out.push(`outside ${name} ${JSON.stringify([b.left|0,b.top|0,b.right|0,b.bottom|0])}`);
        if(b.width<43.5||b.height<43.5)out.push(`small ${name} ${b.width|0}x${b.height|0}`);}
      if(document.querySelector('.g-card input[type=number]'))out.push('number input in the card');
      if(/(bsb|cuvs|rst)-yhwh/.test(document.querySelector('.g-card')?.textContent??''))out.push('edition code in the card');
      if(window.__game?.scene?.subjectInSafe&&!window.__game.scene.subjectInSafe(q))out.push('subject outside the safe rectangle');
      return out;},{q});
    for(const m of r)bad.push(`${w}x${h} ${q}: ${m}`);await page.close();}
  }finally{await browser.close();}
  if(bad.length)throw new Error('Layout check:\n'+bad.join('\n'));
  console.log('PASS layout check: 4 layouts x 2 quests');
}
export async function verify(){protectedCheck();console.log('PASS M4: protected source/assets unchanged against '+BASE);
  for(const g of GAME_PAGES){const html=readFileSync(`dist-shell/${g.file}`,'utf8');if(!/<script[^>]+type="module"[^>]+src=/.test(html))throw new Error(`Missing built game entry: ${g.file}`);if(inlineEventAttributes(html).length)throw new Error(`Inline event attribute ${g.file}`);if(!html.includes('id="loading-cancel"')||!html.includes('id="game-home"'))throw new Error(`Missing first-paint escape: ${g.file}`);}
  console.log('PASS games bundle:',JSON.stringify(gameBudget()));
  execFileSync(process.execPath,['scripts/check-shell-csp.mjs','--static'],{stdio:'inherit'});
  if(process.argv.includes('--browser')){await browserCheck();const {chromium,webkit}=await import('playwright');await layoutCheck(chromium,process.env.GAMES_URL??'http://127.0.0.1:5173');await layoutCheck(webkit,process.env.GAMES_URL??'http://127.0.0.1:5173');}else console.log('Browser checks DEFERRED: supervisor runs --browser (Chromium + WebKit, real walk bake matching).');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await verify();
