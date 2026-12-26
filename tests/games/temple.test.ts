import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import type { Cards, GameDef } from '../../src/games/core/contracts.ts';
import { initial, reduce, quests, correctChoice, replay } from '../../src/games/core/state.ts';
import { freshSave, save, load, SAVE_KEY, MAX_SAVE_BYTES } from '../../src/games/core/save.ts';
import { templeWorld, QUEST_ORDER, TEMPLE_SUBJECTS, STILL_QUESTS } from '../../src/games/games/temple/world.ts';
import { templePart } from '../../src/games/games/temple/parts.ts';
import { templeMomentSubject, templeSoundAllowed, TEMPLE_MOMENT_MS } from '../../src/games/games/temple/presentation.ts';
import { CameraRig, fitZoom, targetFor } from '../../src/games/engine/camera.ts';
import { PALETTE } from '../../src/games/engine/palette.ts';
import { ReplayPlayback } from '../../src/games/engine/playback.ts';
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const g = read('src/games/data/temple.json') as GameDef, cards = read('public/data/games/temple-cards.json') as Cards;
const all = quests(g), full = all.map(q => ({quest:q.id,choice:correctChoice(q,g)}));
const prefix = (id: string) => full.slice(0, full.findIndex(q => q.quest === id) + 1);
for (const ed of ['bsb-yhwh', 'cuvs-yhwh', 'cuvs-yhwh-tr', 'rst-yhwh'] as const) {
    test(`P2c ${ed}: all 18 quests complete by actual takes; every saved prefix resumes the same scene`, async () => {
        let state = reduce(g, initial(g), {type:'start'}).state;
        const values = new Map<string,string>(), db = {get:async(k:string)=>values.get(k)??null,set:async(k:string,v:string)=>{values.set(k,v);}};
        for (const q of all) {
            assert.equal(all[state.at]!.id,q.id);
            for (const c of cards[q.id]![ed]) for (const t of c.takes) state = reduce(g,state,{type:'take',take:t,slot:t.slot}).state;
            state = reduce(g,state,{type:'check'}).state;
            assert.equal(state.at,all.indexOf(q)+1,q.id);
            const snapshot = freshSave(); snapshot.games.temple = state.progress; await save(db,snapshot);
            const restored = replay(g,(await load(db)).games.temple!);
            assert.deepEqual(templeWorld(restored.progress.replay),templeWorld(state.progress.replay));
            assert.ok(Buffer.byteLength(values.get(SAVE_KEY)!) < MAX_SAVE_BYTES);
            assert.doesNotMatch(JSON.stringify([q,cards[q.id]![ed]]),/TODO[_-]CONTENT/);
            if(state.phase==='reveal') state=reduce(g,state,{type:'next'}).state;
        }
        assert.equal(state.phase,'finished'); assert.deepEqual(state.progress.replay.map(e=>e.quest),QUEST_ORDER);
        assert.equal(cards.final![ed].length,1); assert.ok(cards.final![ed].every(c=>c.takes.length===0));
    });
}
test('P2c: measured parts and automatic chip-counted furnishings replace every placeholder', () => {
    const w=templeWorld(full);
    assert.deepEqual(w.counts,{storeys:3,cherubim:2,pillars:2,pomegranates:400,oxen:12,lavers:10,lampstands:10,tables:10});
    assert.deepEqual(w.oxFacings,['n','n','n','w','w','w','s','s','s','e','e','e']);
    assert.equal(w.furnishings.filter(p=>p.kind==='ark').length,1);
    assert.ok(w.furnishings.find(p=>p.kind==='ark')!.hidden);
    for(const e of full){const scene=templeWorld(prefix(e.quest));
        assert.ok(scene.props.length>=150,e.quest);
        for(const b of [...scene.structure,...scene.near,...scene.props,...scene.water]){
            assert.ok(b.slice(0,6).every(Number.isFinite),e.quest);
            assert.ok(b[3]>0&&b[4]>0&&b[5]>0,e.quest);
            assert.ok(b[6].split('@')[0]! in PALETTE,b[6]);
        }
        assert.ok(scene.flames.every(f=>f.x>40),'no indoor flame/pool (the altar fire and the hearths are all in the court, east of the house)');
    }
    assert.ok(w.structure.length+w.near.length>1000);
});
test('P2c: wrong measures/counts/orientations visibly change their own parts',()=>{
    const i=full.findIndex(e=>e.quest==='s2.1');
    assert.equal(templeWorld(full.slice(0,i),{quest:'s2.1',choice:{dims:{length:30,width:20,height:10}}}).structure.some(b=>b[0]>1),false);
    const j=full.findIndex(e=>e.quest==='s4.3');
    assert.equal(templeWorld(full.slice(0,j),{quest:'s4.3',choice:{count:12}}).counts.pomegranates,12);
    const k=full.findIndex(e=>e.quest==='s5.2');
    assert.deepEqual(templeWorld(full.slice(0,k),{quest:'s5.2',choice:{count:6,set:['n']}}).oxFacings,['n','n','n','e','e','e']);
    assert.notDeepEqual(templeWorld(prefix('s3.3')),templeWorld(full.slice(0,7),{quest:'s3.3',choice:{count:2,dims:{height:10},facing:0}}));
});
test('P2c: six moments have changed geometry, final stills and exact camera subjects',()=>{
    for(const [id,kind] of [['s1.2','silence'],['s2.3','offsets'],['s3.4','gold'],['s4.4','pillars'],['s5.2','oxen'],['s6.3','procession']]){
        const r=prefix(id!),a=templeWorld(r,undefined,{kind:kind!,t:.05}),b=templeWorld(r,undefined,{kind:kind!,t:.999});
        assert.notDeepEqual(a,b,kind); assert.ok(TEMPLE_MOMENT_MS[kind!]!>3000);
        if(kind==='gold'){assert.equal(b.figs.length,0);assert.ok(!b.structure.some(v=>v[0]< -10 && v[2]>=-10 && v[2]+v[5]<=10));}
        if(kind==='procession'){assert.ok(!b.forceCut);assert.equal(b.furnishings.filter(p=>p.kind==='ark'&&!p.hidden).length,0);}
    }
    assert.equal(STILL_QUESTS.length,4);
    const skip = new ReplayPlayback(); let calls=0; let restore=full.slice(0,2);
    skip.start(full,()=>calls++);skip.finish(r=>{restore=r;});skip.finish(()=>assert.fail());
    assert.deepEqual(restore,full);assert.equal(calls,1);
    const source=readFileSync('src/games/scene.ts','utf8');
    assert.match(source,/m === 'procession' \? \(i \? .999 : .65\)/);
    assert.match(source,/STILL_QUESTS/);
});
test('P2c: on-site silence allows only quarry tools and procession footsteps',()=>{
    for(const id of all.map(q=>q.id)) for(const tool of ['saw','knock']) assert.equal(templeSoundAllowed(tool,id,.5),false);
    for(const t of [0,.1,.4]) assert.equal(templeSoundAllowed('saw','silence',t),true);
    for(const t of [.45,.5,1]) assert.equal(templeSoundAllowed('knock','silence',t),false);
    assert.equal(templeSoundAllowed('knock','procession',.5),true);
    assert.equal(templeSoundAllowed('knock','procession',.8),false);
});
test('P2c: Readings use the six reviewed edition excerpts exactly; only pillar height has a wire comparison',()=>{
    const readings=read('src/games/games/temple/readings.json');
    const content=readFileSync('handoff/games/CONTENT.md','utf8');
    assert.equal(readings.length,3);
    for(const entry of readings){for(const value of Object.values(entry.label)) assert.ok(content.includes(value as string));
        for(const ed of Object.keys(entry.cards)) for(const card of entry.cards[ed]) assert.ok(content.includes('`'+ed+'` '+card.text));}
    const code=readFileSync('src/games/games/temple/readings.ts','utf8');
    assert.match(code,/height of \[18, 35\]/);assert.match(code,/if \(i === 1\)/);
});
test('P2c: actual subject corners and moment/quest end subjects fit all required aspect ratios',()=>{
    const subjects=[...Object.values(TEMPLE_SUBJECTS),...Object.keys(TEMPLE_MOMENT_MS).flatMap(k=>[0,.5,.999].map(t=>templeMomentSubject(k,t)))];
    for(const [width,height,dpr] of [[390,844,3],[375,667,3],[375,812,3],[768,1024,2],[1440,900,1],[844,390,3]]){
        let k=2;while((Math.ceil(width!*dpr!/k)+4)*(Math.ceil(height!*dpr!/k)+4)>(width!<768?200000:250000))k++;
        const [left,top,right,bottom]=width!>=768&&height!>540?[430,76,0,110]:width!>height!?[324,56,0,74]:[0,Math.min(360,height!*.43),0,100];
        const f=dpr!/k,sw=(width!-left!-right!)*f,sh=(height!-top!-bottom!)*f,ex=(left!-right!)/2*f,ey=(bottom!-top!)/2*f;
        for(const s of subjects){const box=s.slice(0,4) as [number,number,number,number],yaw=Math.PI/4,zoom=fitZoom(box,s[4],yaw,sw,sh),rig=new CameraRig(g.world.bounds);
            rig.frame(targetFor(box,s[4],yaw,zoom,ex,ey),zoom,yaw);rig.update(Math.ceil(width!*f)+4,Math.ceil(height!*f)+4,k,dpr!);
            for(let n=0;n<8;n++){const v=new Vector3(n&1?s[2]:s[0],n&4?s[4]:0,n&2?s[3]:s[1]).project(rig.camera),px=(v.x+1)/2*(Math.ceil(width!*f)+4)/f,py=(1-v.y)/2*(Math.ceil(height!*f)+4)/f;
                assert.ok(px>=left!-5&&px<=width!-right!+5&&py>=top!-5&&py<=height!-bottom!+5,`${width}×${height}: ${px},${py}`);}
        }
    }
});
test('P2c: compact unchanged-builder forms stay under the geometry budget',()=>{
    const sizes=Object.fromEntries(['pillar','sea','laver','cherub','ox'].map(k=>[k,templePart(k as Parameters<typeof templePart>[0]).length]));
    assert.ok(sizes.cherub!*2+sizes.sea!+sizes.laver!*10+sizes.pillar!*2+sizes.ox!*12<8000, 'B4R1: the Sea is a 4000-box cup of 1/8-cubit cells; the 120k-triangle test below is the real budget');
});

test('P2c: separate 44px side-storey handles fit the same UI-safe rectangles without overlap', async()=>{
    const {templeHandlePositions}=await import('../../src/games/games/temple/handles.ts');
    for(const [width,height,safe] of [[375,667,{left:0,top:320,right:0,bottom:100}],[390,844,{left:0,top:360,right:0,bottom:100}],[768,1024,{left:410,top:76,right:0,bottom:110}],[1440,900,{left:430,top:76,right:0,bottom:110}]] as const){
        const points=templeHandlePositions(3,safe,width,height);
        for(const [i,p] of points.entries()){
            assert.ok(p.x-p.width/2>=safe.left&&p.x+p.width/2<=width-safe.right);
            assert.ok(p.y-22>=safe.top&&p.y+22<=height-safe.bottom);
            if(i)assert.ok(p.y-points[i-1]!.y>=52);
        }
    }
});
test('P2c: actual scene Skip and reduced-motion methods keep the ending, restore the save and complete once',()=>{
    execFileSync(process.execPath,['--experimental-transform-types','--input-type=module','-e', `
        import assert from 'node:assert/strict';
        import {readFileSync} from 'node:fs';
        import {GameScene} from './src/games/scene.ts';
        import {quests,correctChoice} from './src/games/core/state.ts';
        import {templeWorld} from './src/games/games/temple/world.ts';
        import {ReplayPlayback} from './src/games/engine/playback.ts';
        const g=JSON.parse(readFileSync('src/games/data/temple.json'));
        const full=quests(g).map(q=>({quest:q.id,choice:correctChoice(q,g)}));
        const scene=Object.create(GameScene.prototype);
        scene.game=g;scene.moTimer=0;scene.replay=full;scene.current=undefined;scene.hooks={reduced:()=>true};
        scene.recompute=()=>{scene.world=templeWorld(scene.replay,scene.current,scene.mo);};
        scene.applyMoment=(kind,t)=>{scene.mo={kind,t};scene.recompute();};
        scene.showMomentStill('procession',0);assert.equal(scene.mo.t,.65);
        assert.equal(scene.world.furnishings.filter(p=>p.kind==='ark'&&!p.hidden).length,1);
        scene.showMomentStill('procession',1);assert.equal(scene.mo.t,.999);assert.equal(scene.world.forceCut,false);
        let done=0;scene.moDone=()=>done++;scene.skipMoment();scene.skipMoment();assert.equal(done,1);
        assert.equal(scene.world.furnishings.filter(p=>p.kind==='ark'&&!p.hidden).length,0);
        scene.playback=new ReplayPlayback();scene.playback.start(full,()=>done++);scene.replay=full.slice(0,4);
        scene.skipTimelapse();scene.skipTimelapse();assert.deepEqual(scene.replay,full);assert.equal(done,2);
    `],{stdio:'pipe'});
});

test('P2c: materialized island geometry, including all repeated furnishings, stays below 120k triangles',async()=>{
    const {templeFurnishing}=await import('../../src/games/games/temple/parts.ts');
    const original=globalThis.document;
    const context=new Proxy({getImageData:(_x:number,_y:number,w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(target,key)=>Reflect.get(target,key)??(()=>{})});
    Object.assign(globalThis,{document:{createElement:()=>({width:128,height:128,getContext:()=>context})}});
    try{
        const w=templeWorld(full);
        const furniture=w.furnishings.reduce((n,p)=>n+templeFurnishing(p.kind).length,0);
        const boxes=w.structure.length+w.near.length+w.props.length+furniture;
        // Three visible quad faces per box (six triangles), plus a conservative 40 boxes per figure.
        const triangles=(boxes+w.figs.length*40)*6+w.water.length*6;
        assert.ok(triangles<=120000,`${triangles} triangles`);
        console.log(`temple island: ${boxes} boxes, ${triangles} conservative triangles`);
    }finally{globalThis.document=original;}
});

test('Learn opens its sheet on the tap itself: no await may come before sheet.open in openLearn (the temple readings load lazily afterwards)', () => {
    const src = readFileSync(new URL('../../src/games/main.ts', import.meta.url), 'utf8');
    const body = src.slice(src.indexOf('async function openLearn'), src.indexOf('function openSettings'));
    const open = body.indexOf("sheet.open(label('learn')"), lazy = body.indexOf('await import');
    assert.ok(open > 0, 'openLearn opens the sheet');
    assert.ok(lazy > open, 'the lazy readings import comes after the sheet is open');
});

test('the bronze pillar stands from the ground: its shaft is drawn, not only the capital', () => {
    const boxes = templePart('pillar');
    assert.ok(Math.min(...boxes.map(b => b[1])) < .5, 'the base ring reaches the floor');
    const shaft = boxes.filter(b => b[1] >= 1 && b[1] + b[4] <= 17);
    assert.ok(shaft.length >= 3, `the shaft (18 cubits) has boxes between the base and the capital: ${shaft.length}`);  // flat shafts merge into tall boxes since B4 P1-11; the no-gap loop below is the real check
    const filled = new Set(boxes.flatMap(b => { const a: number[] = []; for (let y = Math.floor(b[1]); y < Math.ceil(b[1] + b[4]); y++) a.push(y); return a; }));
    for (let y = 0; y < 23; y++) assert.ok(filled.has(y), `no gap in the pillar at ${y} cubits`);
});
