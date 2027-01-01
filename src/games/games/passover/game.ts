import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Own, StageDef } from '../../field/kit.ts';
import type { P3, Subject } from '../../field/scene.ts';
import { Told, hold, pull, rub, type Part } from '../../field/steps.ts';
import { uv } from '../../field/wild.ts';
import { at } from '../../field/land.ts';
import { t } from '../../../locale.ts';
import * as V from './world.ts';
import { p } from './world.ts';
import { S } from './strings.ts';

const ex=(v:number,c=12)=>({b:2,c,v});
const glass=([x,y,z]:P3)=>[uv(x,z)[0],uv(x,z)[1]/2-y*Math.sqrt(3)/2] as const;
const between=(a:P3,b:P3,f:number)=>a.map((x,i)=>x+(b[i]!-x)*f) as P3;
const word=(w:Words)=>t(w.en,w.zh,w.ru);
const up=([x,y,z]:P3,h:number):P3=>[x,y+h,z];

function playStage(stage:number,kit:Kit,saved?:unknown){
    const sc=kit.scene;
    let T:Told;
    const step=(v:number,view:Subject,task:Words,begin:()=>void):Part=>({ref:ex(v),view,task,begin,of:1});
    /** The finger draws along a line, and what is drawn stays. A touch draws the rest by itself. */
    function trace(v:number,view:Subject,task:Words,begin:()=>void,a:P3,b:P3,draw:(f:number)=>void,lead=false):Part{
        let f=0,auto=false;
        const [u,y]=glass(a),[r,h]=glass(b),dx=r-u,dy=h-y;
        function advance(x:number){
            if(x<=f||f===1)return;
            f=x>.94?1:x;draw(f);
            if(f===1){kit.sound('take',.8);T.did(0,()=>kit.wait(lead?900:600))}
        }
        return {...step(v,view,task,begin),own:()=>auto?undefined:{
            id:'path'+T.at,kind:lead?'lead':'pull',at:between(a,b,f),goal:b,r:1.8,name:task,full:f,
            trace:()=>Array.from({length:17},(_,i)=>between(a,b,f+(1-f)*i/16)),
            move(s){
                const [x,z]=uv(...s.ground),k=((x-u)*dx+(z/2-y)*dy)/(dx*dx+dy*dy);
                if(Math.hypot(x-u-k*dx,z/2-y-k*dy)<2.4)advance(Math.min(f+.28,k));
            },
            once(){auto=true;const start=f;void sc.tween(1400,k=>draw(start+(1-start)*k)).then(()=>{if(kit.alive())advance(1)})},
        }};
    }
    function carry(v:number,view:Subject,task:Words,begin:()=>void,id:string,name:Words,a:P3,b:P3,to:Words,after?:()=>Promise<void>):Part{
        return {...step(v,view,task,begin),pieces:()=>[{id,at:a,name,r:1.7}],targets:()=>[{id:'to',name:to,at:b,r:2}],
            mark:()=>({piece:id,target:'to'}),drop(key,where){if(key===id&&where==='to')T.did(0,async()=>{
                await sc.fly(id,b,520,.65);kit.sound('take',.9);if(kit.alive())await after?.();
            })}};
    }
    const animals=[0,1,2].map(i=>({id:'animal'+i,at:p(V.STALL[i]!,.6,1.2),r:1.9,name:[S.ram,S.goat,S.lamb][i]!}));
    const inspect=[S.old,S.lame,S.sound];
    const ages=()=>[S.two,S.hurt,S.one].map((w,i)=>({id:'age'+i,text:word(w),at:p(V.STALL[i]!,2.9,0)}));

    const doorway=(n:number)=>{
        V.door(sc,{open:true,tools:true,family:true});
        for(let i=0;i<n;i++)V.stroke(sc,i,1);
        sc.move('sprig',V.brush[n]!);
    };
    const inside=()=>{V.door(sc,{open:false});for(let i=0;i<3;i++)V.stroke(sc,i,1)};

    const knead=rub({id:'knead',name:S.press,at:up(V.DOUGH,.7),r:1.7,need:10,step:f=>V.dough(sc,f),done:()=>T.did(0,()=>kit.wait(500))});
    let angle=0;
    const turn:Own={id:'turn',kind:'pull',name:S.turn,at:up(V.DOUGH,.7),r:2,
        move(s){rotate(Math.abs(s.turned))},once(){rotate(2.2)},
        trace:()=>Array.from({length:25},(_,i):P3=>[V.DOUGH[0]+2*Math.cos(i*Math.PI/12),.9,V.DOUGH[2]+2*Math.sin(i*Math.PI/12)])};
    function rotate(d:number){if(angle>=2*Math.PI)return;angle=Math.min(2*Math.PI,angle+d);V.dough(sc,1,false,angle);if(angle>=2*Math.PI)T.did(0,()=>kit.wait(500))}

    const lampHold=(id:string,task:Words,v:number,ms:number):Part=>{
        const own=hold({id,name:task,r:2,at:()=>up(V.LAMP,.5),ms,step:f=>V.lamp(sc,f),done:()=>T.did(0,()=>kit.wait(900))});
        return {...step(v,V.ROOM,task,()=>V.room(sc)),own};
    };
    const cloakPart=(i:number):Part=>{
        const from=p(i?1.7:-5.1,2.8,1),own=pull({id:'cloak'+i,name:S.bind,at:()=>from,r:1.9,dir:[Math.SQRT1_2,-Math.SQRT1_2],far:3.4,step:f=>V.cloak(sc,i,f),done:()=>{kit.sound('take',.8);T.did(0,()=>kit.wait(600))}});
        return {...step(34,V.PACK,S.bind,()=>V.pack(sc,i,0)),own};
    };
    const parts:Part[][]=[
        [
            {...step(3,V.FLOCK,S.inspect,()=>V.flock(sc)),of:3,pieces:()=>T.left(3).map(i=>({...animals[i]!,tap:true})),tags:()=>T.done.map(i=>ages()[i]!),
                tap(id){const i=Number(id.at(-1));kit.say(inspect[i]!);T.did(i,()=>kit.wait(2200))}},
            {...step(5,V.FLOCK,S.choose,()=>V.flock(sc)),pieces:()=>[2,0,1].map(i=>animals[i]!),tags:ages,
                targets:()=>[{id:'home',name:S.family,at:V.FAMILY(),r:2.4}],mark:()=>({piece:'animal2',target:'home'}),
                refuse:id=>id==='animal2'?undefined:inspect[Number(id.at(-1))],
                drop(id,to){if(id==='animal2'&&to==='home')T.did(0,async()=>{kit.sound('take',.9);await sc.walk('animal2',[at(.4,8.8)],6);if(kit.alive())await kit.wait(700)})}},
            trace(4,V.HOUSES,S.join,()=>V.houses(sc),V.HOME_A,V.HOME_B,f=>{V.join(sc,f);if(f===1){
                void sc.walk('neighbour',[at(1.6,3.4),at(-2.2,3.2)],5);void sc.walk('elder',[at(3,4),at(-.6,3.8)],5);}}),
        ],
        [
            carry(22,V.DOOR,S.dip,()=>V.door(sc,{open:true,tools:true,family:true}),'sprig',S.hyssop,up(V.SPRIG,1),up(V.BASIN,.9),S.basin,()=>kit.wait(500)),
            ...[S.left,S.top,S.right].map((task,i)=>trace(i===1?7:22,V.DOOR,task,()=>doorway(i),V.brush[i]!,V.brush[i+1]!,f=>{
                V.stroke(sc,i,f);sc.move('sprig',between(V.brush[i]!,V.brush[i+1]!,f));
            })),
            {...step(22,V.DOOR,S.enter,()=>doorway(3)),pieces:()=>[{id:'home',name:S.door,tap:true,at:p(0,0,2.4),r:2.4}],
                tap(){T.did(0,async()=>{sc.drop('sprig');sc.drop('basin');sc.drop('mat');
                    for(const i of [2,3,0,1]){await sc.walk('in'+i,[[0,3],[0,.9]],9);if(!kit.alive())return;sc.drop('in'+i);await kit.wait(160)}
                    inside();kit.sound('knock',.8);kit.say(S.stay);await kit.wait(2800)})}},
        ],
        [
            {...step(8,V.MEAL,S.press,()=>V.meal(sc,0)),own:knead},
            {...step(39,V.MEAL,S.turn,()=>V.meal(sc,1)),own:()=>({...turn,full:angle/(Math.PI*2)})},
            carry(39,V.MEAL,S.bake,()=>V.meal(sc,2),'bread',S.dough,up(V.DOUGH,.6),V.OVEN_TOP,S.oven_,async()=>{
                await kit.wait(1300);if(!kit.alive())return;V.dough(sc,1,true,6.28,V.OVEN_TOP);await kit.wait(700);if(kit.alive())await sc.fly('bread',V.DOUGH,600,1.5);
            }),
            {...step(8,V.MEAL,S.herbs,()=>V.meal(sc,3)),pieces:()=>[{id:'greens',at:up(V.GREENS,.6),name:S.bitter,tap:true,r:1.8}],
                tap(){T.did(0,async()=>{kit.sound('take',.9);await sc.fly('greens',V.BESIDE,700,1.4);if(kit.alive())await kit.wait(1300)})}},
            ...[S.belt,S.shoes,S.staff].map((w,i)=>carry(11,V.DRESS,w,()=>V.dress(sc,i),'gear'+i,[S.beltName,S.sandals,S.staffName][i]!,up(V.LIES[i]!,.3),up(V.WAIST[i]!,.2),[S.man,S.child,S.elder][i]!,async()=>{
                V.dress(sc,i+1);await kit.wait(i===2?1600:600);
            })),
        ],
        [
            lampHold('watch',S.watch,13,10000),
            lampHold('watch2',S.watch2,42,10000),
            lampHold('word',S.word,31,7000),
        ],
        [
            cloakPart(0),cloakPart(1),
            ...[0,1].map(i=>({...step(34,V.PACK,S.wake,()=>V.pack(sc,2,i)),pieces:()=>[{id:'kid'+i,at:V.KIDS[i]!,tap:true,r:2,name:S.child}],
                tap(){T.did(0,async()=>{V.pack(sc,2,i+1);kit.sound('take',1);await kit.wait(1100)})}})),
            ...[37,38,51].map((v,i)=>({...trace(v,V.ROAD,S.lead,()=>V.road(sc,i),V.ROAD_FROM(i),V.ROAD_TO(i),f=>V.caravan(sc,i,f),true),
                tags:()=>[{id:'from',text:word(S.rameses),at:p(-6.6,-5,0)},{id:'toward',text:word(S.succoth),at:p(6.6,6.6,0)}]})),
        ],
    ];
    const row=parts[stage-1]!;T=new Told(kit,row.map(x=>x.of));return T.run(row,saved);
}
const stage=(i:1|2|3|4|5,v:number,reading:number[]):StageDef=>({
    id:'p'+i,title:S[`t${i}`],lead:S[`lead${i}`],ref:ex(v),reading:reading.map(n=>ex(n)),
    says:S[`text${i}`],finds:i===1?S.brick:i===3?S.oven:undefined,likely:S[`note${i}`],ours:S[`ours${i}`],
    make:(kit,saved)=>playStage(i,kit,saved),
});
export const passover:GameSpec={
    id:'passover',book:'Exodus',title:S.title,chapter:S.chapter,intro:S.intro,how:S.how,
    look:V.LOOK,coast:V.COAST,stages:[stage(1,3,[4,5]),stage(2,7,[6,22,23]),stage(3,8,[11,34,39]),stage(4,13,[42,31]),
        {...stage(5,34,[]),reading:[ex(37),ex(38),ex(51),ex(8,13)]}],
    title_:kit=>{V.houses(kit.scene);return V.HOUSES},
    finish:{title:S.end,line:S.tell,ref:ex(8,13),draw:kit=>{V.road(kit.scene,3);return V.ROAD}},
};
