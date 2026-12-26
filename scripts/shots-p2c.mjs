#!/usr/bin/env node
// On the browser-capable host: start Vite, then GAMES_URL=http://localhost:5190 node scripts/shots-p2c.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const out='handoff/games/shots-p2c';
for(const locale of ['en','zh-Hans','zh-Hant','ru']) for(const size of ['phone','tablet','desk','short','iphone390']){
    const dir=`${out}/${locale}-${size}`;mkdirSync(dir,{recursive:true});
    const sizeArgs=size==='desk'?['--desktop']:size==='tablet'?['--tablet']:size==='short'?['--short']:size==='iphone390'?['--iphone390']:[];
    execFileSync(process.execPath,['scripts/play-ark.mjs','--game=temple',`--locale=${locale}`,`--shots=${dir}`,...sizeArgs,'--natural'],{stdio:'inherit'});
}
for(const mode of ['reduced','demo']) for(const desktop of [false,true]){
    const dir=`${out}/en-${desktop?'desk':'phone'}-${mode}`;mkdirSync(dir,{recursive:true});
    execFileSync(process.execPath,['scripts/play-ark.mjs','--game=temple',`--${mode}`,`--shots=${dir}`,...(desktop?['--desktop']:[])],{stdio:'inherit'});
}
