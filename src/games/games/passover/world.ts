import type { Box } from '../../core/contracts.ts';
import { SKY, SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { Land, at } from '../../field/land.ts';
import type { FieldScene, Ground, P3, Subject } from '../../field/scene.ts';
import { spin, sized, uv } from '../../field/wild.ts';
import { folkBoxes, type Folk } from '../../field/people.ts';

export const p = (u:number,v:number,y=0):P3 => {const [x,z]=at(u,v);return [x,y,z]};
const win=(w:number,lo:number,hi:number,max=34):Subject=>({u:[-w,w],y:[lo,hi],max});
export const FLOCK=win(7.2,-7.4,4,40), HOUSES=win(8.4,-5,8.4,36), DOOR=win(6.4,-5,7,40), MEAL=win(6.6,-4.8,5.6,42),
    DRESS=win(7.4,-5.4,5.4,42), ROOM=win(6.2,-3.6,7.6,40), PACK=win(7,-4.4,5,44), ROAD=win(9.4,-6,8,34);
export const COAST: [number,number,number,number]=[-150,-150,110,110];
const plain=['#e6cd96','#dcc188','#d3b77f','#c8ab74'];
export const LOOK: Look={sky:SKY,skyN:SKY_N,plain,plainN:darkPlain(plain),hillFar:'#cdb48e',hillNear:'#b3976d',line:'#9c815b',mat:1,margin:48};
const evening: Look={...LOOK,sky:['#5f6fa8','#8c7fae','#c58e98','#efa877','#ffd28c']};
const dawn: Look={...LOOK,sky:['#4f6b9c','#7d8fb4','#bda7ad','#eebf94','#ffe2a8']};
const earth: Ground={tones:['#d2ac74','#c8a06a','#dab67f'],dry:['#c99c66','#bf935f','#d3a870'],path:['#ecd29e','#e0c38e','#f3dcaa'],
    specks:[['#a87a4c',.03],['#fbe4b0',.02],['#8f9a4a',.008]],water:['#3b82a6','#559dbd','#86c1d3'],bank:'#7f9a48'};
const dusk: Ground={...earth,tones:['#c9935f','#bd8856','#d29d68'],dry:['#bd8554','#b27c4e','#c68e5b'],path:['#e2b57f','#d6a973','#ebc08a']};

// ── the village of the eastern Delta ────────────────────────────────
const CANAL=[at(-60,-19),at(-18,-17),at(4,-21),at(28,-16),at(60,-20)];
/** Mud-brick houses, date palms, plots of green by a branch of the river, jars and tufts. Nothing stands where a stage is played. */
function village(keep:(u:number,v:number)=>boolean,seed=5):Box[]{
    const l=new Land(),r=rng(seed);
    for(const [u,v,w,h,d,k] of [[-15,-9,7,5,6,'camel'],[-7,-14,6,4,5,'hide@1'],[3,-13,7,5,5,'camel@1'],[14,-10,6,4.5,6,'camel'],[-22,1,6,4,6,'hide@1'],[21,0,7,5,6,'camel'],[-18,14,6,4,5,'camel@1'],[19,14,6,4,5,'hide@1'],[12,-15,5,3.5,4,'camel']] as const){
        if(keep(u,v))continue;const [x,z]=at(u,v);l.house(x-w/2,z-d/2,w,h,d,k,r()>.6?'linen':undefined);
    }
    for(let i=0;i<46;i++){const u=(r()-.5)*56,v=-18+r()*40;if(keep(u,v)||Math.abs(v+15)<2.5)continue;const [x,z]=at(u,v);
        if(i%5===0&&(Math.abs(u)>15||v<-11))l.palm(x,z,7+r()*3,i);else if(i%5<3)l.add([x,0,z,.24,.6,.24,'leaf'],[x+.36,0,z+.18,.22,.85,.22,'leafL'],[x+.1,0,z+.5,.22,.45,.22,'bush']);
        else l.add([x,0,z,.9,.28,.7,'camel@-1'],[x+.2,.26,z+.1,.45,.18,.4,'stoneL']);}
    for(const [u,v] of [[-27,-24],[-9,-25],[11,-25],[29,-22],[-30,-8],[31,-6]] as const){const [x,z]=at(u,v);l.palm(x,z,9,Math.abs(u));}
    for(const [u,v,n] of [[-24,-13,1],[19,-22,2],[-1,-26,3],[25,8,4],[-26,11,5]] as const){const [x,z]=at(u,v);l.crop(x-4,z-4,x+4,z+4,'green',n);}
    return l.boxes;
}
function base(sc:FieldScene,o:{ground?:Ground;look?:Look;night?:boolean;shade?:number;seed?:number;paths?:number[][][];keep?:(u:number,v:number)=>boolean}={},statics:Box[]=[]){
    sc.clear();sc.setGround(o.ground??earth,o.look??LOOK);sc.setWays(o.paths??[],CANAL);sc.setCountry([]);sc.setDim(!!o.night);sc.setShade(o.shade??1);
    sc.setStatics([...village(o.keep??((u,v)=>Math.abs(u)<11&&v>-9&&v<13),o.seed),...statics]);
}
export function put(sc:FieldScene,id:string,b:Box[],pos:P3,key=id){sc.thing(id,key,()=>b,pos)}
const shift=(b:Box[],[x,y,z]:P3)=>spin(b,x,z,y);
const folk=(sc:FieldScene,id:string,w:Folk,u:number,v:number,q=0)=>sc.person(id,w,at(u,v),q);
export const jarBoxes:Box[]=[[-.5,0,-.5,1,.25,1,'clay@-1'],[-.75,.2,-.75,1.5,1.1,1.5,'clay'],[-.55,1.25,-.55,1.1,.35,1.1,'clay@1'],[-.3,1.55,-.3,.6,.4,.6,'clay'],[-.42,1.9,-.42,.84,.18,.84,'clay@-1']];

// ── stage one: the flock, and the two houses ────────────────────────
export const STALL=[-4.7,0,4.7] as const, FAMILY=():P3=>p(3,9.6,1.5);
export function flock(sc:FieldScene){
    const b:Box[]=[];
    // a fold of wattle behind the animals
    for(let i=-14;i<=14;i++){const [x,z]=at(i*.55,-2.6);b.push([x-.14,0,z-.14,.28,1.9+(i%3?0:.4),.28,'trunk']);b.push([x-.3,.55,z-.3,.6,.22,.6,'wicker@-1'],[x-.3,1.25,z-.3,.6,.22,.6,'wicker']);}
    for(const [u,v] of [[-6.6,3.4],[6.8,-.4]] as const)b.push(...shift(jarBoxes,p(u,v)));
    base(sc,{seed:5},b);
    for(let i=0;i<3;i++)sc.beast('animal'+i,{kind:i===1?'goat':'sheep',scale:[1.5,1.2,1.15][i]},at(STALL[i]!,.6),i===2?0:1);
    put(sc,'band',[[-.34,0,-.34,.68,.34,.68,'linen'],[-.36,.12,-.36,.72,.08,.72,'tentB']],p(.45,1.25,.45));
    folk(sc,'father',{dress:'tunic',robe:'robeBlue',cloth:'linen',beard:true},2,9.8);folk(sc,'mother',{dress:'long',robe:'robeRed',cloth:'linen'},4.2,9.4);
}
export const HOME_A:P3=p(-4,6.4), HOME_B:P3=p(4,6.4);
export function houses(sc:FieldScene,joined=false){
    const l=new Land(),[ax,az]=at(-4.8,-2.4),[bx,bz]=at(4.8,-2.4);
    l.house(ax-3,az-2.5,6,5,5,'camel','linen');l.house(bx-2,bz-1.8,4,3.8,3.6,'camel@1');
    for(const [u,v] of [[-7.4,2],[7,1.2],[-.4,-3]] as const)l.add(...shift(jarBoxes,p(u,v)));
    base(sc,{seed:8},l.boxes);
    folk(sc,'host',{dress:'tunic',robe:'robeBlue',cloth:'linen',beard:true},-5.4,3.4,3);folk(sc,'wife',{dress:'long',robe:'robeRed',cloth:'linen'},-6.8,4.4);
    folk(sc,'boy',{dress:'tunic',robe:'robeOchre',child:true},-3.8,4.8);
    if(joined){folk(sc,'neighbour',{dress:'long',robe:'robeGreen',cloth:'tent'},-2.2,3.2,1);folk(sc,'elder',{dress:'tunic',robe:'robeGrey',cloth:'linen',beard:true,grey:true,tool:'stick'},-.6,3.8,1);}
    else{folk(sc,'neighbour',{dress:'long',robe:'robeGreen',cloth:'tent'},4.6,3);folk(sc,'elder',{dress:'tunic',robe:'robeGrey',cloth:'linen',beard:true,grey:true,tool:'stick'},6.2,3.8);}
    sc.beast('lamb',{kind:'sheep',scale:1},at(-.6,2.6),1);
}
/** A line drawn on the ground from house to house, as far as the finger has gone. */
export function join(sc:FieldScene,f:number){
    const b:Box[]=[];for(let i=0;i<=Math.round(f*22);i++){const [x,z]=at(-4+8*i/22,6.4);b.push([x-.16,0,z-.16,.32,.16,.32,'gold']);}
    put(sc,'join',b,[0,0,0],'join'+Math.round(f*22));
}

// ── stage two: the door ──────────────────────────────────────────────
// The doorway is in the +z face of a house, which the eye sees aslant: posts upright, the lintel rising to the left.
const FACE=.5;
export const brush:P3[]=[[-3,.5,1],[-3,5.6,1],[3,5.6,1],[3,.5,1]];
function front(open:boolean):Box[]{
    const b:Box[]=[[-7,0,-6,4.4,7,6,'camel'],[2.9,0,-6,3.6,7,6,'camel'],[-2.6,5.9,-6,5.5,1.1,6,'camel'],[-2.6,0,-6,5.5,5.9,5.6,'post']];
    // courses of brick
    for(let j=0;j<9;j++)for(let i=0;i<9;i++){const x=-7+i*1.5+(j%2)*.7;if(x>6||x+1.3>-3.4&&x<3.4&&j<8)continue;b.push([x,j*.78,0,1.3,.64,.06,(i+j*3)%4?'camel@1':'hide@1']);}
    b.push([-7.2,7,-6.2,13.9,.4,6.4,'camel@1']);
    for(let i=0;i<8;i++)b.push([-6.4+i*1.65,6.35,0,.4,.4,.5,'beam']);
    b.push([-3.4,0,0,.9,5.3,FACE,'log'],[2.5,0,0,.9,5.3,FACE,'log'],[-3.6,5.3,0,7.2,.9,FACE,'log'],[-2.6,0,0,5.2,.14,.9,'stoneL']);
    if(!open)for(let i=0;i<6;i++)b.push([-2.5+i*.84,0,-.1,.8,5.3,.16,i%2?'gopherDark':'gopher']);
    if(!open)b.push([-2.5,1.2,.04,5,.3,.1,'beam'],[-2.5,3.8,.04,5,.3,.1,'beam'],[1.6,2.5,.08,.35,.35,.12,'bronze']);
    return b;
}
export const hyssop:Box[]=[[-.12,0,-.12,.24,1,.24,'trunk'],[-.5,.8,-.3,.5,.6,.5,'leaf'],[0,1,-.2,.55,.55,.5,'leafL'],[-.25,1.4,0,.5,.55,.45,'leaf'],[-.35,.9,.2,.4,.4,.35,'bushL'],[.2,1.5,-.25,.25,.3,.25,'linen']];
export const basin:Box[]=[[-.8,0,-.8,1.6,.3,1.6,'clay@-1'],[-1.15,.25,-1.15,2.3,.5,2.3,'clay'],[-.9,.75,-.9,1.8,.08,1.8,'scarlet@-1']];
export const SPRIG:P3=p(4,4.2,.1), BASIN:P3=p(-3.8,4.2,.05);
export function door(sc:FieldScene,o:{open?:boolean;family?:boolean;tools?:boolean;night?:boolean}={}){
    base(sc,{ground:dusk,look:evening,shade:2.2,seed:11,keep:(u,v)=>Math.abs(u)<13&&v>-14&&v<13},front(!!o.open));
    if(o.tools){put(sc,'basin',basin,BASIN);put(sc,'mat',[[-1,0,-1,2,.06,2,'wicker']],p(4,4.2));put(sc,'sprig',hyssop,SPRIG);}
    if(o.family){
        folk(sc,'in0',{dress:'tunic',robe:'robeBlue',cloth:'linen',beard:true},-5,3.4);folk(sc,'in1',{dress:'long',robe:'robeRed',cloth:'linen'},4,6.6);
        folk(sc,'in2',{dress:'tunic',robe:'robeOchre',child:true},-1,6);folk(sc,'in3',{dress:'long',robe:'robeGreen',child:true},1,7.4);
    }
}
export function stroke(sc:FieldScene,i:number,f:number){
    const b:Box[]=[],z=FACE+.01,r=rng(31+i);
    const n=Math.round(f*20);
    for(let k=0;k<n;k++){const t=k/20,j=(r()-.5)*.09,thin=k>17?.07:0;
        if(i===1)b.push([-3.3+t*6.6,5.55+j+thin/2,z,.38,.44-thin,.05,'scarlet@-1']);
        else{const y=i===0?.4+t*5:5.4-t*5-.26;b.push([(i?2.74:-3.18)+j+thin/2,y,z,.44-thin,.29,.05,'scarlet@-1']);}
    }
    put(sc,'mark'+i,b,[0,0,0],'mark'+i+'/'+n);
}

// ── stage three: the meal, and dressing for the road ─────────────────
function court(extra:Box[]):Box[]{
    const b:Box[]=[];
    // a courtyard wall of sun-dried brick, course over course
    for(let i=-13;i<=13;i++){const [x,z]=at(i*.72,-6.2);for(let j=0;j<4;j++)b.push([x-.55,j*.68,z-.55,1.1,.62,1.1,(i+j*2)%5?j%2?'camel':'camel@1':'hide@1']);b.push([x-.65,2.72,z-.65,1.3,.18,1.3,'log@1']);}
    for(const [u,v] of [[-7.6,-3.4],[7.6,-3.8],[-8.2,1.6],[-5,6.2],[-3.6,7]] as const)b.push(...shift(jarBoxes,p(u,v)));
    return [...b,...extra];
}
export const OVEN:P3=p(3.6,-1.6), DOUGH:P3=p(-2.2,2,.14), OVEN_TOP:P3=p(3.6,-1.6,2.6), GREENS:P3=p(1.2,5,.1), BESIDE:P3=p(.2,2,.14);
const oven:Box[]=[[-1.7,0,-1.7,3.4,.9,3.4,'clay@-1'],[-1.55,.9,-1.55,3.1,.8,3.1,'clay'],[-1.25,1.7,-1.25,2.5,.55,2.5,'clay@1'],[-.8,2.25,-.8,1.6,.22,1.6,'charcoal'],[-.6,.1,1.65,1.2,.9,.1,'gap'],[-.4,.1,1.7,.5,.5,.12,'fire'],[.05,.1,1.7,.3,.35,.12,'flame']];
export const greens:Box[]=[[-.7,0,-.5,1.4,.22,1,'wicker@-1'],[-.6,.2,-.4,.5,.5,.4,'leafL'],[0,.2,-.2,.55,.7,.45,'leaf'],[-.3,.2,.05,.45,.45,.4,'leafD'],[.25,.2,.1,.35,.4,.35,'leafL'],[-.5,.7,-.3,.22,.2,.22,'linen']];
export function meal(sc:FieldScene,n:number){
    base(sc,{seed:3,keep:(u,v)=>Math.abs(u)<12&&v>-10&&v<13},court(shift(oven,OVEN)));
    put(sc,'mat',[[-2.4,0,-1.8,4.8,.1,3.6,'wicker'],[-2.4,.1,-1.8,4.8,.02,.3,'robeRed'],[-2.4,.1,1.5,4.8,.02,.3,'robeRed']],p(-1,2));
    put(sc,'greens',greens,n>=4?BESIDE:GREENS);
    folk(sc,'cook',{dress:'long',robe:'robeRed',cloth:'linen',pose:'kneel'},-4.6,-1.4);folk(sc,'helper',{dress:'tunic',robe:'robeOchre',child:true},-1.4,-2.6);
    dough(sc,n>=1?1:0,n>=3,n>=2?6.28:0);
}
export function dough(sc:FieldScene,f:number,baked=false,turn=0,at_:P3=DOUGH){
    const k=Math.round(f*6),w=.6+k*.16,h=1-k*.13,b:Box[]=[],skin=baked?'log':'linen';
    // a round cake
    for(const [a,c] of [[1,.4],[.88,.66],[.66,.88],[.4,1]] as const)b.push([-w*a,0,-w*c,w*a*2,h,w*c*2,skin]);
    for(let i=0;i<5;i++){const a=turn+i*1.26,r=i?w*.62:0;b.push([Math.cos(a)*r-.13,h,Math.sin(a)*r-.13,.26,.04,.26,baked?'hide':i===1?'gopher':'tentB']);}
    put(sc,'bread',b,at_,'loaf'+k+'/'+baked+'/'+Math.round(turn*5));
}
export const gear:Box[][]=[
    [[-1.2,0,-.3,2.4,.24,.6,'hide@-1'],[-.28,.02,-.34,.56,.34,.68,'bronze']],
    [-1,1].flatMap((s):Box[]=>[[s*.46-.32,0,-.6,.64,.2,1.25,'hide'],[s*.46-.35,.2,-.05,.7,.2,.24,'post']]),
    [[-1.9,0,-.16,3.8,.26,.32,'trunk'],[1.6,0,-.16,.3,.28,.9,'trunk']],
];
/** Who wears what: the belt on the man, the sandals on the boy, the staff in the old man's hand. */
export const WAIST:P3[]=[p(-4.4,-.9,1.75),p(0,-.9,0),p(5.4,-1.1,0)], LIES:P3[]=[p(-4.4,3.8,.05),p(0,3.8,.05),p(4.4,3.8,.05)];
export function dress(sc:FieldScene,n:number){
    base(sc,{seed:3,keep:(u,v)=>Math.abs(u)<12&&v>-10&&v<13},court([]));
    folk(sc,'traveller0',{dress:'tunic',robe:'robeBlue',cloth:'linen',beard:true},-4.4,-1.6);
    folk(sc,'traveller1',{dress:'tunic',robe:'robeOchre',child:true,tall:1.15},0,-1.6);
    folk(sc,'traveller2',{dress:'tunic',robe:'robeGreen',cloth:'tent',beard:true,grey:true,tool:n>=3?'staff':undefined},4.4,-1.6);
    for(let i=0;i<3;i++){
        if(i>=n){put(sc,'rug'+i,[[-1.3,0,-.9,2.6,.05,1.8,'tentB']],p((i-1)*4.4,3.8));put(sc,'gear'+i,gear[i]!,LIES[i]!);}
        else if(i<2)put(sc,'worn'+i,gear[i]!,WAIST[i]!);
    }
}

// ── stage four: inside, the door shut, one small lamp ────────────────
export const LAMP:P3=p(.4,1,.64);
/** A room seen from inside: only the two far walls stand, their corner at the top of the picture. The door is in one of them, shut or open. */
function interior(half:number,open:boolean):Box[]{
    const e=-half,b:Box[]=[[e,0,e,half*2,.05,half*2,'hide@1']];
    for(let j=0;j<7;j++)for(let i=0;i*1.4<half*2;i++){
        const a=e+i*1.4+(j%2)*.5,k=(i+j*3)%4?'camel':'camel@1';
        b.push([e-.8,j*.72,a,.8,.68,1.34,k]);
        if(a+1.34<-1.9||a>2.9||j>5)b.push([a,j*.72,e-.8,1.34,.68,.8,k]);
    }
    b.push([e-.9,5.04,e-.9,1,.3,half*2+.9,'beam'],[e,5.04,e-.9,half*2,.3,1,'beam']);
    // the doorway in the far wall, from the side the family sees: posts, lintel, planks and the bar across
    b.push([-2,0,e-.6,.6,4.7,.8,'log'],[2.4,0,e-.6,.6,4.7,.8,'log'],[-2,4.5,e-.6,5,.55,.8,'log']);
    if(open)b.push([-1.4,0,e-.7,3.8,4.5,.1,'post']);
    else{for(let i=0;i<5;i++)b.push([-1.4+i*.76,0,e-.5,.72,4.5,.3,i%2?'gopherDark':'gopher']);b.push([-1.4,1.9,e-.2,3.8,.36,.2,'beam'],[1.6,1.7,e,.3,.76,.14,'bronze']);}
    for(const [x,z] of [[e+.9,e+1],[e+2.4,e+.9],[e+1,e+2.6]] as const)b.push(...shift(jarBoxes,[x,0,z]));
    return b;
}
function indoors(sc:FieldScene,half:number,o:{open?:boolean;night?:boolean;look?:Look},extra:Box[]=[]){
    sc.clear();sc.setGround(dusk,o.look??LOOK);sc.setWays([]);sc.setCountry([]);sc.setDim(!!o.night);sc.setShade(o.night?0:1);
    sc.setStatics([...interior(half,!!o.open),...extra]);
}
export function room(sc:FieldScene){
    indoors(sc,5,{night:true},[...shift([[-.6,0,-.6,1.2,.5,1.2,'stone'],[-.75,.5,-.75,1.5,.14,1.5,'stoneL']],p(.4,1)),[-3.6,.06,-1,6.4,.06,4.6,'wicker@-1']]);
    folk(sc,'w0',{dress:'tunic',robe:'robeBlue',cloth:'linen',beard:true,tool:'staff'},-3.6,.6,3);
    folk(sc,'w1',{dress:'long',robe:'robeRed',cloth:'linen',pose:'sit'},-2.4,3,3);
    folk(sc,'w2',{dress:'tunic',robe:'robeOchre',child:true,pose:'sit'},3,2.6,1);
    folk(sc,'w3',{dress:'long',robe:'robeGreen',child:true,pose:'sit'},4.2,.6,1);
    lamp(sc,0);
}
export function lamp(sc:FieldScene,f:number){
    const k=Math.floor(f*40)%3;
    // a saucer of clay with a pinched spout, and the flame standing over it
    put(sc,'lamp',[[-.35,0,-.35,.7,.16,.7,'clay@-1'],[-.6,.16,-.42,1.2,.26,.84,'clay'],[-.42,.16,-.6,.84,.26,1.2,'clay'],[-.3,.42,-.3,.6,.05,.6,'charcoal'],[.55,.18,-.2,.35,.24,.4,'clay'],
        [.3-k*.03,.42,-.24,.5+k*.06,.6+k*.08,.48,'fire'],[.38,1+k*.08,-.15,.32,.5+k*.1,.3,'flame'],[.46,1.5+k*.18,-.07,.16,.26,.14,'flame'],[-.9,.18,-.12,.3,.26,.24,'clay@1']],LAMP,'lamp'+k);
    sc.setFlames([{x:LAMP[0],y:LAMP[1]+1,z:LAMP[2],bare:true}]);
}

// ── stage five: bowls in cloaks, children, the road ──────────────────
export const BOWLS:P3[]=[p(-3.4,2.8,.05),p(3.4,2.8,.05)], KIDS:P3[]=[p(-3.4,-2,1),p(3.4,-2,1)];
export const bowl:Box[]=[[-.75,0,-.75,1.5,.5,1.5,'log@-1'],[-1,.45,-1,2,.3,2,'log'],[-.75,.75,-.75,1.5,.14,1.5,'linen'],[-.45,.86,-.45,.9,.14,.9,'linen@1']];
export function cloak(sc:FieldScene,i:number,f:number){
    const k=Math.round(f*12),t=k/12,b:Box[]=[];
    b.push([-1.9,0,-1.5,3.8,.07,3,i?'robeGreen':'robeBlue']);
    if(k)b.push([-1.9,.08,-1.5,3.8*t,1.15,3,i?'robeGreen@1':'robeBlue@1']);
    if(k===12)b.push([-.4,1.2,-.4,.8,.4,.8,i?'robeGreen':'robeBlue'],[-.5,1.2,-.5,1,.12,1,'hay']);
    put(sc,'wrap'+i,k===12?[[-1.3,0,-1.3,2.6,1.2,2.6,i?'robeGreen@1':'robeBlue@1'],[-1.4,.4,-1.4,2.8,.18,2.8,'hay'],[-.35,1.2,-.35,.7,.5,.7,i?'robeGreen':'robeBlue']]:[...b,...bowl],BOWLS[i]!,'wrap'+i+'/'+k);
}
export function pack(sc:FieldScene,tied:number,woken:number){
    indoors(sc,6.4,{look:dawn});
    for(const i of [0,1]){
        cloak(sc,i,i<tied?1:0);
        const up=i<woken,u=i?3.4:-3.4;
        put(sc,'bed'+i,[[-1.5,0,-1.1,3,.16,2.2,'wicker'],[-1.4,.16,-1,.8,.3,2,'linen'],...(up?[] as Box[]:[[-.5,.16,-.9,1.8,.34,1.8,i?'robeRed':'robeOchre']] as Box[])],p(u,-2));
        folk(sc,'kid'+i,{dress:'tunic',child:true,robe:i?'robeRed':'robeOchre',pose:up?'raise':'sit',glad:up},u,up?-.4:-2);
    }
}
export const ROAD_FROM=(i:number):P3=>p(-7.6+i*1.4,4.6-i*3.4,1.4), ROAD_TO=(i:number):P3=>p(2.8+i*1.4,4.6-i*3.4,1.4);
const kinds:Folk[]=[{dress:'tunic',robe:'robeBlue',cloth:'linen',beard:true,load:'bundle',tool:'staff'},{dress:'long',robe:'robeRed',cloth:'linen',load:'sack'},{dress:'tunic',robe:'robeOchre',child:true},{dress:'tunic',robe:'robeGreen',cloth:'tent',beard:true,load:'sack'},{dress:'long',robe:'purple',cloth:'wool'}];
/** One household on the road, `f` of its way. */
export function caravan(sc:FieldScene,i:number,f:number){
    const s=f>0&&f<1?1+Math.floor(f*24)%2:0;
    for(let j=0;j<3;j++){
        const who=kinds[(i*2+j)%5]!,P=p(-7.6+i*1.4+10.4*f+(j-1)*1.7,4.6-i*3.4+(j===2?.6:0));
        put(sc,'family'+i+j,folkBoxes(who,3,s),P,'walk'+((i*2+j)%5)+'/'+s);
    }
}
export function road(sc:FieldScene,n:number){
    const l=new Land(),[x,z]=at(-13,-7);l.house(x-3,z-3,6,6,6,'camel','linen');l.house(x+4,z-5,5,4.5,5,'camel@1');
    for(const [u,v,h] of [[-10.6,-6,9],[12,-5,8],[10.8,7.6,7]] as const){const [a,c]=at(u,v);l.palm(a,c,h,h);}
    const paths=[0,1,2].map(i=>[at(-26,4.8-i*3.4),at(26,4.8-i*3.4)]);
    base(sc,{ground:earth,look:dawn,shade:1.6,seed:7,paths,keep:(u,v)=>Math.abs(u)<17&&v>-10&&v<13},l.boxes);
    for(let i=0;i<3;i++)caravan(sc,i,i<n?1:0);
    // many others go up with them, with flocks and herds (12:38)
    for(let i=0;i<4+n*4;i++){const u=-9+(i*5.3)%19,v=-7.4-(i%3)*1.3;folk(sc,'other'+i,kinds[i%5]!,u,v,3);}
    for(let i=0;i<2+n*2;i++)sc.beast('flock'+i,{kind:i%3===2?'ox':i%2?'goat':'sheep'},at(-8+(i*4.7)%18,8+(i%2)*1.2),2);
}
export { uv, sized };
