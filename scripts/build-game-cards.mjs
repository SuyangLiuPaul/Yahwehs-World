#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
export const EDITIONS = ['bsb-yhwh','cuvs-yhwh','cuvs-yhwh-tr','rst-yhwh'];
export function verse(ref,edition,root='.') {
  const book=JSON.parse(readFileSync(`${root}/public/data/reader/text/${edition}/${ref.b}.json`,'utf8'));
  const verses=book[ref.c-1]?.slice(ref.v[0]-1,ref.v[1]);
  if(!verses?.length||verses.length!==ref.v[1]-ref.v[0]+1||verses.some(v=>typeof v!=='string'||!v))throw new Error(`Missing verse ${edition}/${JSON.stringify(ref)}`);
  return verses.join('\n');
}
export function resolveTake(text,take) {
  let start=-1;
  for(let i=0;i<=(take.occurrence??0);i++){start=text.indexOf(take.text,start+1);if(start<0)throw new Error(`Missing Take match: ${take.slot}/${take.text}`);}
  if(take.occurrence===undefined&&text.indexOf(take.text,start+1)>=0)throw new Error(`Ambiguous Take: ${take.text}`);
  return {...take,start,end:start+take.text.length};
}
export function cardsFor(game,root='.') {
  const cards=Object.fromEntries(game.stages.flatMap(s=>s.quests).map(q=>[q.id,Object.fromEntries(EDITIONS.map(ed=>[ed,q.refs.map((ref,i)=>{
    const text=verse(ref,ed,root),mine=q.takes[ed].filter(t=>(t.ref??0)===i);
    if(ref.role==='chip'&&mine.length)throw new Error(`Takes on a chip: ${q.id}/${ed}`);
    const takes=mine.map(t=>{const {ref:_r,...rest}=t;return {...resolveTake(text,rest),...(i?{ref:i}:{})};});
    takes.sort((a,b)=>a.start-b.start);if(takes.some((t,k)=>k&&t.start<takes[k-1].end))throw new Error(`Overlapping Takes: ${q.id}/${ed}`);
    return {ref,text,takes};
  })]))]));
  // Text-only final card: the edition's verses, nothing else (no takes, no caption).
  if(game.final)cards.final=Object.fromEntries(EDITIONS.map(ed=>[ed,game.final.map(ref=>({ref,text:verse(ref,ed,root),takes:[]}))]));
  return cards;
}
export function buildCards(root='.') {
  mkdirSync(`${root}/public/data/games`,{recursive:true});
  for(const id of ['ark','tabernacle','temple']){const g=JSON.parse(readFileSync(`${root}/src/games/data/${id}.json`,'utf8'));const cards=cardsFor(g,root);writeFileSync(`${root}/public/data/games/${id}-cards.json`,JSON.stringify(cards)+'\n');console.log(`game cards: ${id}, ${Object.keys(cards).length} quests × ${EDITIONS.length} editions`);}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))buildCards();
