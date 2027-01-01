import type { Words } from '../../core/contracts.ts';
import type { GameSpec, Kit, Own, Ref, Run, StageDef } from '../../field/kit.ts';
import type { P3 } from '../../field/scene.ts';
import { hold, Told, type Part } from '../../field/steps.ts';
import { uv } from '../../field/wild.ts';
import { S } from './strings.ts';
import * as V from './world.ts';
import { plus, pos, up } from './world.ts';

const ref = (v: number): Ref => ({b:1,c:24,v});
const unit = (n: number) => Math.max(0,Math.min(1,n));
const lerp = (a: number,b: number,f: number) => a+(b-a)*f;
const mix = (a: P3,b: P3,f: number): P3 => [lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];
const stride = (f: number) => f<=0 || f>=1?0:1+Math.floor(f*12)%2;
const glass = ([x,y,z]: P3) => [(x-z)*Math.SQRT1_2,(x+z)*Math.SQRT1_2/2-y*Math.sqrt(3)/2] as const;
const trace = (point: (f: number)=>P3,from=0) => Array.from({length:13},(_,i)=>point(lerp(from,1,i/12)));

// A partial stroke stays where the player stopped. Measure on the glass so a jar
// high on a shoulder has the very same hit point as the hand demonstrating it.
function draw(id: string,name: Words,point: (f: number)=>P3,show: (f: number)=>void,done: ()=>void,lead=false) {
    let f=0;
    function advance(t: number) {
        f=Math.max(f,unit(t)); show(f);
        if (f>=.94) { show(1); done(); }
    }
    return (): Own => ({
        id,name,at:point(f),r:1.65,kind:lead?'lead':'pull',goal:lead?point(1):undefined,
        full:f,trace:()=>trace(point,f),once:()=>advance(1),
        move(s) {
            const [u,v]=uv(...s.ground), [x,y]=glass(point(0)), [a,b]=glass(point(1));
            const t=unit(((u-x)*(a-x)+(v/2-y)*(b-y))/((a-x)**2+(b-y)**2));
            const [m,n]=glass(point(t));
            if (Math.hypot(u-m,v/2-n)<1.68) advance(t);
        },
    });
}
function road(kit: Kit,saved?: unknown) {
    const sc=kit.scene, legs=V.marks.length-1, T=new Told(kit,[legs,5]);
    let pulled=0,waiting=false;
    function lead(): Own {
        const n=T.n, a=V.marks[n]!, b=V.marks[n+1]!;
        const grip=(f: number)=>V.trail(lerp(a,b,f),1.65);
        const go=(f: number)=>{
            pulled=Math.max(pulled,unit(f));
            V.train(sc,lerp(a,b,pulled),stride(pulled),pulled*1.36);
            if (pulled<.93) return;
            pulled=0; waiting=false;
            T.did(n,async()=>{
                kit.sound(n%4===0?'camel':'stone',.85+n*.02);
                // The servant waits at every bend while the rear of the file catches up.
                await sc.tween(900,t=>V.train(sc,b,stride(t),1.36*(1-t)));
                if (kit.alive()) await kit.wait(n===legs-1?1500:160);
            });
        };
        return {id:'road'+n,name:S.man,kind:'lead',at:grip(pulled),goal:grip(1),r:2.2,
            trace:()=>trace(grip,pulled),once:()=>go(1),
            move(s) {
                const [u,v]=uv(...s.ground),[x,y]=glass(grip(0)),[m,l]=glass(grip(1));
                const t=unit(((u-x)*(m-x)+(v/2-y)*(l-y))/((m-x)**2+(l-y)**2));
                const [gx,gy]=glass(grip(t));
                const off=Math.hypot(u-gx,v/2-gy)>1.42;
                if (waiting!==off) { waiting=off; kit.changed(); }
                if (!off) go(t);
            }};
    }
    // one behind the other they go down together: the foreknees first, then the hindquarters
    const kneel=Array.from({length:5},(_,i)=>{
        const down=(fold: number,late=0)=>{ for (const j of [i,i+5]) V.beast(sc,j,V.post(j),.86,0,0,j>4?Math.max(0,fold-late):fold); };
        return draw('kneel'+i,S.camel,t=>up(V.post(i+5),3.14-2.6*t),t=>down(t>.4?1:0),
            ()=>T.did(i,async()=>{
                kit.sound('cloth');
                await sc.tween(1000,t=>down(t<.35?1:2,t>.35&&t<.6?1:0));
                if (kit.alive()) { kit.sound('camel',.9+i*.05); if (i===4) await kit.wait(1700); }
            }));
    });
    return T.run([{
        view:V.ROAD,ref:ref(10),of:legs,task:()=>waiting?S.wait:S.lead,
        begin() { V.road(sc); V.train(sc,V.marks[T.n]!); },own:lead,
    },{
        view:V.REST,ref:ref(11),of:5,task:S.kneel,
        begin() { V.camp(sc,T.n); },own:()=>kneel[T.n]!(),
    }],saved);
}

function prayer(kit: Kit,saved?: unknown) {
    const sc=kit.scene,T=new Told(kit,[1,1,1,1]);
    function scene() {
        V.well(sc); V.person(sc,'man',V.man,V.watch,2);
        if (T.at===3) V.women.forEach((p,i)=>V.woman(sc,i,p));
    }
    const turn=(v: number): Part=>({
        view:V.GATE,ref:ref(v),of:1,task:S.read,begin:scene,
        pieces:()=>[{id:'man',tap:true,at:up(V.watch,2.2),name:S.man,r:2.25}],
        tap(id) { if (id==='man') T.did(0,()=>kit.sound('page')); },
    });
    // Keep the last words on the card while the women come out. The next
    // verse names the woman who has just walked down the middle of the road.
    const see=hold({id:'watch',name:S.gate,r:2.22,at:()=>up(V.gate,2.1),ms:2200,
        done:()=>T.did(0,async()=>{
            await sc.tween(6600,t=>V.women.forEach((p,i)=>{
                const f=unit(t*2.25-i*.625);
                if (f<=0) return;
                const start=mix(V.gate,[-4,1.36,-5.3],unit(f*2.6));
                V.woman(sc,i,mix(start,p,unit((f-.385)/.615)),stride(f));
            }));
            await kit.wait(900);
        }),
    });
    return T.run([turn(12),turn(13),{
        view:V.GATE,ref:ref(14),of:1,task:()=>T.n?S.watch:S.hold,begin:scene,own:see,
    },{
        view:V.GATE,ref:ref(15),of:1,task:S.find,begin:scene,
        pieces:()=>[{id:'pot2',tap:true,name:S.jar,r:1.8,at:up(plus(V.path[0]!,V.shoulder),.7)}],
        tap(id) { if (id==='pot2') T.did(0,()=>kit.wait(1600)); },
    }],saved);
}

function drink(kit: Kit,saved?: unknown) {
    const sc=kit.scene,T=new Told(kit,[1,1,1,1,1,1,1]);
    const p=V.path[2]!, high=plus(p,V.shoulder), ready=plus(V.meet,V.shoulder), offered=plus(V.meet,V.hand);
    const near: P3=[2.7,1.36,-2.3];
    function carriage(f: number) {
        const q=f<.38?mix(p,V.path[1]!,f/.38):mix(V.path[1]!,V.meet,(f-.38)/.62);
        return V.foot(q[0],q[2]);
    }
    function begin() {
        V.well(sc);
        const i=T.at, feet=i===0?V.path[0]!:i<5?p:V.meet;
        V.person(sc,'girl',{...V.girl,pose:i===2||i===3?'bend':i===6?'give':'carry'},feet,i>=4?3:0);
        V.person(sc,'man',V.man,i===6?near:V.servant,i===6?0:2);
        V.showJar(sc,i===2||i===3?V.dip:plus(feet,V.shoulder),i>=3);
    }
    const part=(task: Words,own: Part['own'],v=16): Part=>({view:V.SPRING,ref:ref(v),of:1,task,own,begin});
    const walk=(uphill: boolean)=>{
        const feet=(f: number)=>uphill?carriage(f):V.foot(-4,lerp(-2.6,2.2,f));
        const pot=(f: number)=>plus(feet(f),V.shoulder);
        return draw(uphill?'climb':'down',S.girl,f=>up(feet(f),1.86),f=>{
            V.person(sc,'girl',{...V.girl,pose:'carry'},feet(f),uphill?3:0,stride(f));
            V.showJar(sc,pot(f),uphill);
        },()=>T.did(0,()=>kit.wait(880)),true);
    };
    const lower=(id: string,a: P3,b: P3,full: boolean)=>draw(id,S.jar,f=>up(mix(a,b,f),.72),f=>{
        V.showJar(sc,mix(a,b,f),full);
        const pose=id==='offer'?'give':(full?1-f:f)>.46?'bend':'carry';
        V.person(sc,'girl',{...V.girl,pose},id==='offer'?V.meet:p,id==='offer'?3:0);
    },()=>T.did(0,async()=>{
        if (id==='offer') {
            V.person(sc,'man',{...V.man,pose:'eat'},near);
            kit.sound('water'); await kit.wait(3000);
        } else await kit.wait(620);
    }));
    const fill=hold({id:'fill',name:S.jar,r:1.65,at:()=>up(V.dip,.7),ms:2750,
        step:f=>V.showJar(sc,up(V.dip,-Math.sin(Math.PI*f)*.32),f>.78),
        done:()=>T.did(0,async()=>{ kit.sound('water'); await kit.wait(1000); })});
    return T.run([part(S.down,walk(false)),part(S.dip,lower('dip',high,V.dip,false)),part(S.fill,fill),
        part(S.raise,lower('lift',V.dip,high,true)),part(S.climb,walk(true)),{
            view:V.SPRING,ref:ref(17),of:1,task:S.run,begin,
            pieces:()=>[{id:'man',at:up(V.servant,2),tap:true,r:2,name:S.man}],
            tap(id) { if (id==='man') T.did(0,async()=>{
                await sc.tween(1650,f=>V.person(sc,'man',V.man,mix(V.servant,near,f),0,stride(f)));
                await kit.wait(1300);
            }); },
        },part(S.offer,lower('offer',ready,offered,true),18)],saved);
}

// Neither a litre nor a jar count is given. Carry unused water on to the next
// animal. Only the number of camels that have finished is shown to the player.
export const thirst=[3,3,3,5,3,3,3,5,3,3];
const ALL=thirst.reduce((a,b)=>a+b,0);
const thresholds=thirst.map((_,i)=>thirst.slice(0,i+1).reduce((a,b)=>a+b,0));
function watering(kit: Kit,saved?: unknown): Run {
    const sc=kit.scene, data=saved as {water?:number; full?:boolean}|undefined;
    let water=Number.isInteger(data?.water) && data!.water!>0 && data!.water!<ALL?data!.water!:0;
    let full=water===0 || data?.full===true, busy=false, f=0, arc=false, pouring=false;
    const finished=()=>thresholds.filter(v=>water>=v).length;
    const portion=()=>finished()===10?0:(water-(thresholds[finished()-1]??0))/thirst[finished()]!;
    const first=V.foot(-1.72,-.48), initial=plus(first,V.shoulder);
    const start=()=>!water?initial:full?V.dip:V.lip;
    const aim=()=>full?V.lip:V.dip;
    const pot=(t: number,curve: boolean)=>up(mix(start(),aim(),t),curve?Math.sin(Math.PI*t)*2.54:0);
    const handle=(t: number)=>up(pot(t,full),.69);
    const camel=(i: number,sip=0,move=0,step=0)=>{
        const p=plus(V.drinker,pos(move,0));
        V.beast(sc,i,p,1,Math.PI,step,0,sip);
    };
    function set(t: number,curve: boolean) {
        const s=full?t:1-t;
        const q=!water?mix(first,V.pourAt,t):s<.34?mix(V.runPath[0]!,V.runPath[1]!,s/.34):mix(V.runPath[1]!,V.pourAt,(s-.34)/.66);
        V.person(sc,'girl',{...V.girl,pose:water&&s<.2?'bend':s>.8?'give':'carry'},V.foot(q[0],q[2]),s<.18?0:3,stride(t));
        V.showJar(sc,pot(t,curve),full);
    }
    async function complete(strong: boolean) {
        if (busy) return;
        busy=true; kit.changed();
        const from=f, i=finished();
        if (from<1) await sc.tween(1150*(1-from),t=>set(lerp(from,1,t),strong && full));
        if (!kit.alive()) return;
        if (full) {
            pouring=true; kit.changed(); kit.sound('water',strong?.83:1.12);
            V.showJar(sc,V.lip,true,true);
            await sc.tween(strong?1150:850,t=>{
                const frame=Math.floor(t*12)%4;
                sc.thing('stream','stream'+frame+strong,()=>V.stream(frame,strong),V.lip);
                V.water(sc,lerp(portion(),strong?1:.72,t));
                camel(i,Math.round(unit(t*1.48)*6)/6);
            });
            if (!kit.alive()) return;
            sc.drop('stream'); V.showJar(sc,V.lip);
            const next=Math.min(ALL,water+(strong?3:2)), over=next>=thresholds[i]!;
            await sc.tween(780,t=>{
                camel(i,over?Math.round(unit(1.65-t*1.65)*6)/6:t<.5?1:5/6);
                V.water(sc,lerp(strong?1:.72,(next-thresholds[i]!+thirst[i]!)%thirst[i]!/thirst[i]!,t));
            });
            if (!kit.alive()) return;
            if (over) {
                kit.sound('camel',.9+i*.025);
                await kit.wait(i<9?260:900);
                if (!kit.alive()) return;
                if (i<9) {
                    await sc.tween(1250,t=>{
                        if (t<.5) camel(i,0,13*t,stride(t));
                        else { sc.drop('camel'+i); camel(i+1,0,13*(1-t),stride(t)); }
                    });
                }
            }
            if (!kit.alive()) return;
            water=next; V.dusk(sc,finished());
        } else {
            kit.sound('water',1.18);
            await sc.tween(600,t=>V.showJar(sc,up(V.dip,-.34*Math.sin(t*Math.PI)),t>.62));
            if (!kit.alive()) return;
        }
        full=!full; f=0; arc=false; pouring=false;
        if (water===ALL) { kit.changed(); await kit.wait(2900); if (kit.alive()) kit.done(); return; }
        busy=false; kit.changed();
    }
    function own(): Own|undefined {
        if (busy) return;
        return {
            id:'run'+water+full,name:S.jar,kind:'lead',at:up(pot(f,arc),.69),goal:handle(1),r:1.8,
            trace:()=>trace(handle,f),once:()=>void complete(false),
            move(s) {
                const [u,v]=uv(...s.ground),[x,y]=glass(handle(0)),[a,b]=glass(handle(1));
                const t=unit((u-x)/(a-x)), rise=lerp(y,b,t)-v/2;
                if (full && t>.22 && t<.8 && rise>1.26 && rise<3.8) arc=true;
                if (t<f || rise< -2 || rise>4.2) return;
                f=t; set(f,arc);
                if (f>=.93 && Math.abs(v/2-b)<1.86) void complete(arc);
            },
        };
    }
    return {
        begin() {
            V.well(sc); V.dusk(sc,finished()); V.water(sc,portion());
            V.person(sc,'man',V.man,V.watch,2); camel(finished(),portion()?5/6:0); set(0,false);
        },
        subject:()=>V.WATER,ref:()=>ref(water===ALL?21:water?20:19),
        task:()=>water===ALL?S.silent:pouring?arc?S.strong:S.sip:full?S.swing:S.back,
        pieces:()=>[],targets:()=>[],tags:()=>[],drop() {},own,hint:()=>busy?undefined:{own:true},
        count:()=>({n:finished(),of:10}),state:()=>({water,full}),
    };
}

function house(kit: Kit,saved?: unknown) {
    const sc=kit.scene,T=new Told(kit,[3,1,1,1,1,1,1,1,1]);
    const gift=(i: number)=>'gold'+i;
    const near: P3=[2.7,1.36,-2.3], low: P3=[1.3,1.36,2.5];   // he bows on the open stones, not behind the trough
    function words(v: number,task: Words,her=false): Part {
        const id=her?'girl':'man', spot=v>25?low:near;
        return {
            view:V.SPRING,ref:ref(v),of:1,task,
            begin() {
                V.well(sc); V.dusk(sc,10);
                V.person(sc,'girl',V.girl,V.meet,3);
                V.person(sc,'man',{...V.man,pose:v===27?'bow':'stand'},spot);
                V.showJar(sc,[-1.25,1.36,.65]);
            },
            pieces:()=>[{id,tap:true,at:up(her?V.meet:spot,v===27?.55:2.1),name:her?S.girl:S.man,r:2}],
            tap(key) {
                if (key!==id) return;
                T.did(0,async()=>{
                    if (v===26) V.person(sc,id,{...V.man,pose:'bow'},spot);
                    kit.sound('page'); await kit.wait(v===26?1750:750);
                });
            },
        };
    }
    const roll=draw('roll',S.mat,t=>[4.96-4*t,.95,2.15],t=>{
        const k=Math.round(t*16);
        sc.thing('blanket','roll'+k,()=>[[0,0,0,.38+k*.24,.25,1.78,'linen'],[0,.24,0,.48,.24,1.78,'tent']],
            [4.76-k*.24,.32,1.22]);
    },()=>T.did(0,async()=>{ V.house(sc,2); kit.sound('cloth'); await kit.wait(1600); }));
    return T.run([{
        view:V.GIFTS,ref:ref(22),of:3,task:()=>T.n?S.bracelet:S.ring,
        begin() { V.gifts(sc,T.n); },
        pieces:()=>[{id:gift(T.n),at:V.jewel(T.n),r:1.53,name:T.n?S.band:S.gold}],
        targets:()=>[{id:'cloth',at:V.jewel(T.n,true),r:1.5,name:S.cloth}],
        mark:()=>({piece:gift(T.n),target:'cloth'}),
        drop(id,to) {
            const n=T.n;
            if (id!==gift(n)||to!=='cloth') return;
            T.did(n,async()=>{
                kit.sound('take',.95+n*.12); await sc.fly(id,V.jewel(n,true),650,.44);
                await kit.wait(n===2?2000:430);
            });
        },
    },words(23,S.ask),words(24,S.reply,true),words(25,S.room,true),words(26,S.bow),words(27,S.thanks),{
        view:V.ROOM,ref:ref(32),of:1,task:S.feed,
        begin() {
            V.house(sc,0);
            sc.thing('feed','bundle',()=>[[0,0,0,1.8,.82,1.3,'hay'],[.65,0,-.04,.3,.9,1.38,'hide']],[-1.6,.2,3.52]);
        },
        pieces:()=>[{id:'feed',at:[-.7,.62,4.17],name:S.straw,r:1.6}],
        targets:()=>[{id:'basket',name:S.basket,at:up(V.straw,1),r:1.58}],
        mark:()=>({piece:'feed',target:'basket'}),
        drop(id,to) {
            if (id==='feed' && to==='basket') T.did(0,async()=>{
                await sc.fly(id,[-5.93,1.04,2.1],930,1.1); kit.sound('cloth'); await kit.wait(1100);
            });
        },
    },{
        view:V.ROOM,ref:ref(32),of:1,task:S.unroll,begin() { V.house(sc,1); },own:roll,
    },{
        view:V.ROOM,ref:ref(58),of:1,task:S.answer,begin() { V.house(sc,2,true); },
        pieces:()=>[{id:'girl',name:S.girl,at:up(V.host,2.2),r:2.05,tap:true}],
        tap(id) { if (id==='girl') T.did(0,()=>kit.wait(1300)); },
    }],saved);
}
const stage=(n:1|2|3|4|5,v:number,make:StageDef['make']):StageDef=>({
    id:'k'+n,ref:ref(v),title:S[`t${n}`],lead:S[`lead${n}`],make,
    says:S[`says${n}`],likely:S[`likely${n}`],ours:S[`ours${n}`],
});
export const rebekah: GameSpec={
    id:'rebekah',book:'Genesis',title:S.title,chapter:S.chapter,intro:S.intro,how:S.how,
    look:V.LOOK,coast:V.COAST,title_:kit=>V.cover(kit.scene),
    stages:[{...stage(1,10,road),finds:S.finds1},stage(2,12,prayer),{...stage(3,16,drink),finds:S.finds3},
        stage(4,19,watering),{...stage(5,22,house),finds:S.finds5}],
    finish:{title:S.done,line:S.end,ref:ref(58),draw:kit=>V.leave(kit.scene)},
};
