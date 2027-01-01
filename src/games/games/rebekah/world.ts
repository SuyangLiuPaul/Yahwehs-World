import type { Box } from '../../core/contracts.ts';
import { SKY_N, darkPlain, type Look } from '../../engine/look.ts';
import { rng } from '../../engine/props.ts';
import { at } from '../../field/land.ts';
import { folkBoxes, type Folk } from '../../field/people.ts';
import type { FieldScene, Ground, P3, Subject } from '../../field/scene.ts';
import { Road } from '../../field/steps.ts';
import { Wild, sized, spin } from '../../field/wild.ts';
import { camel } from './camel.ts';

export { at };
export type Point = [number, number];
export function pos(u: number,v: number,y=0): P3 {
    const [x,z]=at(u,v);
    return [x,y,z];
}
export const shift = (boxes: Box[],[x,y,z]: P3) => spin(boxes,x,z,y);
export const plus = ([x,y,z]: P3,[a,b,c]: P3): P3 => [x+a,y+b,z+c];
export const up = (p: P3,h: number) => plus(p,[0,h,0]);
const view = (a: number,b: number,l: number,h: number,max=36): Subject => ({u:[a,b],y:[l,h],max});
export const ROAD=view(-17,17,-9,12), REST=view(-16,16,-7,12), GATE=view(-11,11,-5,12),
    SPRING=view(-9.6,8,-5,8.4,48), WATER=view(-10,11,-5.2,9), GIFTS=view(-7,7,-4.8,6.1,50),
    ROOM=view(-10,10,-5.6,8.3,40), COVER=view(-9,10,-4,8.4,52);
export const COAST: [number,number,number,number]=[-150,-150,110,110];
const plain=['#e3c397','#d1a575','#bf9069','#ae7e5b'];
export const LOOK: Look = {
    sky:['#777ba5','#b38199','#eb9d7e','#ffc47d','#ffe0a9'],skyN:SKY_N,
    plain,plainN:darkPlain(plain),hillFar:'#b2867b',hillNear:'#9e7966',line:'#815747',mat:1,margin:48,
};
const sand: Ground = {
    tones:['#d7af80','#cda676','#dfbd8f'],dry:['#c49566','#d49c68','#dfaa73'],
    path:['#efd19e','#e4bc8b','#ebc99a'],specks:[['#8c784e',.02],['#ffdfae',.012],['#b6845b',.024]],
};
export const man: Folk = {dress:'tunic',robe:'robeBlue',cloth:'robeOchre',beard:true,grey:true};
export const girl: Folk = {dress:'long',robe:'robeRed',cloth:'linen'};
export const shoulder = pos(-1.12,.15,2.89);
export const hand = pos(1.12,.68,2.22);
export const servant = [2.6,1.36,5.5] as P3;
export const lip: P3 = [3.83,3.56,1.42];
export const dip: P3 = [-4,.49,3.42];

export function jar(full=false,tip=false): Box[] {
    const b: Box[]=[];
    for (const [y,r,h,k] of [[0,.34,.17,'clay@-1'],[.14,.46,.2,'clay'],[.32,.52,.62,'clay'],
        [.54,.53,.12,'tent'],[.77,.53,.08,'robeRed'],[.93,.43,.17,'clay@1'],[1.08,.26,.3,'clay'],
        [1.36,.32,.13,'clay@1'],[1.485,.22,.03,full?'blue@1':'gap']] as const) {
        b.push([-r,y,-r,r*2,h,r*2,k]);
    }
    for (const sign of [-1,1]) b.push([sign*.55-.1,.88,-.1,.2,.42,.2,'clay@-1'],
        [sign*.4-.19,1.21,-.1,.38,.13,.2,'clay@1']);
    return tip?b.map(([x,y,z,w,h,d,k])=>[y-.83,.67-x-w,z,h,w,d,k]):b;
}
export function showJar(sc: FieldScene,p: P3,full=false,tip=false) {
    sc.thing('jar',tip?'pour':full?'full':'empty',()=>jar(full,tip),p);
}
export function person(sc: FieldScene,id: string,w: Folk,[x,y,z]: P3,q=0,step=0) {
    sc.thing(id,id+JSON.stringify(w)+q+step,()=>folkBoxes(w,q,step),[x,y,z]);
}
export function beast(sc: FieldScene,i: number,p: P3,scale=1,angle=0,step=0,fold=0,sip=0) {
    const k = Math.round(angle*8/Math.PI), coat=i%3;
    sc.thing('camel'+i,['pack',coat,scale,k,step,fold,sip].join(':'),()=>sized(camel(coat,k*Math.PI/8,step,fold,sip),scale),p);
}

function country(sc: FieldScene,road=false,open=false) {
    sc.clear(); sc.setGround(sand,LOOK); sc.setShade(1.35); sc.setWays([]);
    const far=new Wild(), w=new Wild();
    far.hills(-68,68,-72,-17,(u,v)=>3+(-v-17)*.23+3*Math.sin(u/6)+Math.cos(v/3),
        {cell:3,keys:['robeGrey','roof','hide','camel']});
    far.scatter(733,420,56,-34,46,(u,v)=>Math.abs(u)<24 && v>-23,.08);   // nothing tall stands before the phone's picture
    sc.setCountry(far.boxes);
    const used=(u: number,v: number)=>Math.abs(u)<(road?16:13) && Math.abs(v)<(road?17:13);
    w.scatter(442,230,31,-22,0,(u,v)=>used(u,v) || open && Math.abs(u)<17 && v>-21,.09); w.scatter(97,90,31,0,26,(u,v)=>used(u,v) || Math.abs(u)<17,.1);
    w.clearOf(0);   // the long evening shade of the trees would lie over the people and the road
    w.scatter(443,70,17,road?17:13,26,()=>false,0);
    return w;
}

// Wind four times across the plain. Arc length, not frame count, sets each animal's place.
export const bends: Point[]=[[-13,-14],[10,-14],[13,-11],[13,-8],[10,-5],[-10,-5],[-13,-2],[-13,2],[-10,5],[10,5],[13,8],[13,11],[10,14]];
export const route=new Road(bends);
export const marks=[45,51,route.far[5]!,route.far[6]!,route.far[7]!,route.far[8]!,route.far[8]!+6,route.far[8]!+13,...route.far.slice(9)];
export const trail = (s: number,h=0) => pos(...route.at(s),h);
export function road(sc: FieldScene) {
    const w=country(sc,true);
    sc.setWays([bends.map(p=>at(...p))]);
    for (const v of [-9.5,0,9.4]) {
        for (let i=0;i<13;i++) {
            const [x,z]=at(-8.6+i*1.45,v+Math.sin(i)*.48);
            if ((i+v)%4<1) w.rock(x,z,.38+(i%3)*.29);
            else w.grass(x,z,0,i%2?'hay':'acacia');
        }
    }
    w.palm(...at(-15.5,-16.5),6.4,3).palm(...at(-12.6,-17.6),4.6,4);
    w.hills(-24,24,-22,-17,(u,v)=>(-v-17)*.78+Math.sin(u/3),{cell:1.5,keys:['stone','camel','hide','ashlar']});
    sc.setStatics(w.boxes);
}
export function train(sc: FieldScene,s: number,step=0,lag=0) {
    for (let i=0;i<10;i++) {
        const d=s-3.65-i*4.26-lag*(i+1)/10;
        const [u,v]=route.at(d-.9),[a,b]=route.at(d+.9);
        beast(sc,i,trail(d),.71,Math.atan2(b-v,a-u),step?1+(i+step)%2:0);
    }
    person(sc,'man',{...man,tool:'staff',tall:.82},trail(s),route.at(s-.5)[0]>route.at(s)[0]?0:3,step);
}

function brickwork(w: Wild,x: number,z: number,width: number,d: number,h: number,y=0) {
    const r=rng(Math.round(411+17*x+5*z));
    w.add([x,y,z,width,h,d,'tentB'],[x-.12,y+h,z-.12,width+.24,.27,d+.24,'ashlar@1'],
        [x+.15,y+h+.27,z+.15,width-.3,.09,d-.3,'tentB@-1']);
    for (let j=0;j<h-.35;j+=.52) {
        for (let i=0;i<width-1;i+=1.19) if (r()<.49)
            w.add([x+i+r()*.24,y+j,z+d-.02,.82,.44,.09,r()<.5?'ashlar@-1':'ashlar']);
        for (let i=0;i<d-1;i+=1.12) if (r()<.52)
            w.add([x+width-.02,y+j,z+i,.09,.44,.93,'tentB@-1']);
    }
    for (let i=0;i<width;i+=1.6) w.add([x+i,y+h-.54,z+d,.28,.24,.34,'beam']);
}
function town(w: Wild) {
    // The through gate has a continuous sill. The women start under the lintel.
    for (const x of [-20,-1.95]) {
        brickwork(w,x,-11,14,2,4.7,1.36);
        for (let j=0;j<9;j++) w.add([x+j*1.58,6.32,-10.4,.9,.75,1.46,'tentB']);
        const a=x===-20?-9.8:x;
        brickwork(w,a,-11.3,3.8,4,6.5,1.36);
        w.add([a+1.36,5.3,-7.26,.84,1.38,.1,'gap'],[a+1.15,5.2,-7.24,1.27,.16,.24,'beam']);
    }
    w.add([-6.1,6.12,-10.7,4.3,.43,3.5,'beam'],[-6,6.54,-10.6,4.1,1.1,3.2,'ashlar'],
        [-6,1.36,-10,.3,4.76,2.5,'door'],[-2.36,1.36,-10,.3,4.76,2.5,'door']);
    for (let i=0;i<5;i++) w.house(-21+6*i,-18,5,6+i%3,5,'ashlar',i%2?'robeRed':'robeBlue');
    w.palm(-10.7,-5.4,7.2,6).palm(3,-6,6,1);
}
export function steps(z: number) {
    return Math.min(1.36,Math.max(.24,1.36-.28*Math.ceil((z+.2)/.6)));
}
export const foot = (x: number,z: number): P3 => [x,steps(z),z];
export const path: P3[] = [foot(-4,-2.6),foot(-4,-.2),foot(-4,2.2)];
export const meet=foot(.2,-.5);
export const pourAt=foot(2.42,-.45);
export const runPath: P3[]=[path[2]!,path[1]!,pourAt];
function spring(w: Wild) {
    w.add([-18,0,-13,35,1.36,12.8,'ashlar@-1'],[-2.7,0,-.2,16,1.36,6.6,'tentB'],
        [-10,0,-.2,4.66,1.36,6.6,'ashlar'],[-5.34,0,-.2,2.64,.24,6.6,'stone']);
    for (let j=0;j<4;j++) {
        const z=-.2+j*.6,y=1.36-.28*(j+1);
        w.add([-5.34,.05,z,2.64,y-.05,.6,j%2?'stoneL':'stone'],[-5.34,y,z+.49,2.64,.043,.11,'ashlar']);
    }
    for (const x of [-5.92,-2.7]) for (let j=0;j<5;j++) {
        w.add([x,1.36,-.2+j*1.18,.58,.33,1.16,j%2?'stoneL':'ashlar@-1']);
    }
    w.add([-5.34,.24,2.6,2.64,.16,3.8,'blue'],[-5.38,0,6.36,2.76,.6,.46,'stoneL']);
    for (let i=0;i<20;i++) w.add([-5.29+(i*1.24%2),.4,2.76+(i*2.6%3.42),.22+i%3*.12,.03,.09,i%4?'blue@1':'silver']);
    for (let i=0;i<8;i++) w.grass(-6.6-i*.22,1.3+(i%4)*.82,1.36,'leafBL');
    for (let j=0;j<3;j++) w.rock(-6.85-j*.85,4.4+j*.31,.47+j*.17);
    for (let i=0;i<15;i++) w.add([-2.7+i,0,6.37,.97,1.24,.14,i%3?'ashlar@-1':'stoneL']);
    // A stone trough, hollow all the way to its floor.
    w.add([3.4,1.36,-1.55,2.14,.24,4.88,'stone'],[3.4,1.6,-1.55,2.14,.77,.3,'stoneL'],
        [3.4,1.6,3,2.14,.77,.33,'stoneL']);
    for (const x of [3.4,5.23]) for (let j=0;j<4;j++) {
        w.add([x,1.59,-1.26+j*1.06,.31,.77,1.05,j%2?'ashlar@-1':'stoneL'],[x-.04,2.34,-1.26+j*1.06,.39,.13,1.05,'ashlar']);
    }
    const r=rng(711);
    for (let j=0;j<126;j++) {
        const x=r()*21-10,z=r()*12-6;
        if (x < -2 && z>-.2 || x>3.2 && x<5.7 && z>-1.7 && z<3.6) continue;
        w.add([x,1.36,z,.29+r()*.53,.024,.2+r()*.3,j%4?'ashlar':'tentB@-1']);
    }
}
export function well(sc: FieldScene) {
    const w=country(sc); town(w); spring(w); sc.setStatics(w.boxes);
}
export const post = (i: number) => pos(-10.45+5.15*(i%5),i<5?-2.2:7.8);
export function camp(sc: FieldScene,n: number) {
    const w=country(sc,false,true);
    w.put((()=>{ const b=new Wild();town(b);spring(b);return b.boxes; })(),...at(0,-19));
    sc.setStatics(w.boxes);
    for (let i=0;i<10;i++) beast(sc,i,post(i),.86,0,0,i%5<n?2:0);
}

export const drinker: P3=[7.22,1.36,-.94];
export const watch: P3=servant;
export const gate: P3=[-4,1.36,-7.2];
export const women: P3[]=[[-7.46,1.36,-2.4],[-.4,1.36,-3.1],path[0]!];
export function woman(sc: FieldScene,i: number,p: P3,step=0) {
    const dress: Folk=i===2?girl:{dress:'long',robe:i?'robeGreen':'purple',cloth:i?'tent':'robeOchre',tall:.93};
    person(sc,'woman'+i,{...dress,pose:'carry'},p,0,step);
    sc.thing('pot'+i,'pot'+i,()=>sized(jar(),i===2?1:.86),plus(p,shoulder));
}
export function stream(frame: number,strong: boolean) {
    const b: Box[]=[];
    for (let i=0;i<10;i++) {
        const s=(strong?.27:.17)+.045*Math.sin(i+frame);
        b.push([.53+i*.045,.6-i*.21,-.13,s,.29,s,(i+frame)%4?'blue@1':'silver']);
    }
    for (let i=0;i<7;i++) {
        const a=i*2.4+frame;
        b.push([.93+Math.sin(a)*.32,-1.26+Math.cos(a*2)*.27,Math.cos(a)*.5,.12,.16,.13,'silver']);
    }
    return b;
}
export function water(sc: FieldScene,level: number) {
    if (!level) { sc.drop('water'); return; }
    sc.thing('water','pool',()=>[[0,0,0,1.52,.08,4.24,'blue@1'],[.12,.08,1,.72,.035,.12,'silver'],
        [.66,.08,2.2,.66,.035,.09,'linen'],[.36,.08,3.4,.44,.035,.1,'silver']],[3.71,1.56+.68*level,-1.25]);
}
function lamp(sc: FieldScene,id: string,p: P3) {
    sc.thing(id,'lamp',()=>[[-.32,0,-.32,.64,.26,.64,'clay'],[-.4,.24,-.4,.8,.12,.8,'bronze'],
        [-.14,.36,-.14,.28,.36,.28,'fire'],[-.09,.63,-.09,.18,.22,.18,'flame']],p);
    return {x:p[0],y:p[1]+.6,z:p[2],bare:true};
}
export function dusk(sc: FieldScene,n: number) {
    const evening=n>=6;
    sc.setShade(1.45+n*.13);
    sc.setGround({...sand,tones:n<3?sand.tones:['#bf8d65','#ae7858','#d4a378']},LOOK);
    sc.setDim(evening);
    if (evening) sc.setFlames([lamp(sc,'west',[-5.66,1.69,2.2]),lamp(sc,'east',[5.35,2.47,-1.25])]);
}
export function cover(sc: FieldScene) {
    well(sc); water(sc,.82);
    person(sc,'girl',{...girl,pose:'carry'},meet,3);
    showJar(sc,plus(meet,shoulder),true);
    beast(sc,0,drinker,1.12,Math.PI);
    person(sc,'man',man,[-5.9,1.36,-2.55],3);
    return COVER;
}

// The jewellery is brought out on a dark textile, enlarged for the hand.
export function gold(i: number) {
    const b: Box[]=[], r=i?.93:.61;
    for (let j=0;j<26;j++) {
        const a=Math.PI*j/13, [x,z]=at(Math.sin(a)*r,Math.cos(a)*r*1.45);
        const d=j%13===0?.35:.26;
        b.push([x-d/2,0,z-d/2,d,.23,d,j%7<2?'gold@1':j%7===6?'bronze':'gold']);
    }
    return b;
}
export const jewel = (i: number,laid=false) => pos((i-1)*4.05,laid?-2.76:4.14,1.18);
export function gifts(sc: FieldScene,n: number) {
    const w=country(sc);
    for (const x of [-8.2,7.3]) for (const z of [-7.4,6.4]) w.add([x,0,z,.88,1,.88,'beam']);
    w.add([-8.4,.72,-7.6,16.8,.29,15.2,'gopher'],[-7.9,1,-7.3,15.8,.07,14.6,'robeBlue']);
    for (let i=-7;i<8;i++) for (const s of [-1,1]) {
        w.add([i,1.07,6.75*s,.88,.045,.23,i%2?'linen':'robeRed'],[7.48*s,1.07,i,.23,.045,.88,i%2?'linen':'robeRed']);
    }
    for (let i=-12;i<=12;i++) w.add(...shift([[0,0,0,.38,.045,.38,i%3?'robeRed':'linen']],pos(i*.51,.7,1.08)));
    sc.setStatics(w.boxes);
    for (let i=0;i<3;i++) sc.thing('gold'+i,'gold'+i,()=>gold(i),jewel(i,i<n));
    sc.setDim(true); sc.setFlames([lamp(sc,'oil',pos(0,-7.7,1.1)),lamp(sc,'wick',pos(-6.36,2.7,1.1))]);
}
/** Morning outside the town: the camels stand loaded and she goes with the servant. */
export function leave(sc: FieldScene) {
    const w=country(sc), back=new Wild();
    town(back); back.add([-20,0,-13,37,1.36,7,'ashlar@-1']); w.put(back.boxes,...at(4,-11));
    sc.setWays([[at(-24,4.6),at(24,4.6)]]); sc.setStatics(w.boxes); sc.setShade(1);
    for (let i=0;i<4;i++) beast(sc,i,pos(4.6-5.6*i,i%2?1.9:2.9),.94);
    person(sc,'man',{...man,tool:'staff'},pos(8.3,5.2),3);
    person(sc,'girl',{...girl,pose:'give'},pos(4.7,7.3),3);
    return view(-10.5,11.2,-5.4,8.6,40);
}
export const host: P3=pos(-3.4,.8,.18), guest: P3=pos(3.4,.8,.18);
export const straw: P3=[-5.1,.21,2.75];
/** The yard and the roofs round the opened house. */
function outside(w: Wild) {
    const r=rng(903);
    w.house(-5,-18,9,5,7,'ashlar','robeBlue'); w.house(-19,-5,7,4.4,9,'tentB','robeRed');
    w.house(-20,-20,9,6,8,'ashlar'); w.house(9,-21,8,4.2,7,'tentB','robeOchre'); w.house(-25,8,7,4.2,8,'ashlar');
    w.palm(...at(-14.5,5),6,2);
    for (const [x0,x1,z0,z1] of [[7.6,17,-6,17],[-6,7.6,6.6,17]] as const)
        for (let x=x0;x<x1;x+=1.02) for (let z=z0;z<z1;z+=1.02) if (r()<.42) w.add([x+r()*.2,0,z+r()*.2,.84,.06,.84,r()<.5?'ashlar':'tentB@1']);
    for (let j=0;j<2;j++) for (let t=-7;t<17.4;t+=1.02) {
        const k=r()<.4?'stoneL':'ashlar@-1';
        w.add([17.5,j*.52,t+j*.4,.9,.52+r()*.12,.98,k],[t+j*.4,j*.52,17.5,.98,.52+r()*.12,.9,k]);
    }
    w.add([9.6,0,10.6,3.1,.3,1.7,'stone'],[9.8,.3,10.8,2.7,.34,1.3,'hay'],[10.5,.64,11,1.4,.2,.8,'logEnd']);
    w.jar(-3.6,8.2);
    // their packs and cloths, set down beside the door
    for (const [x,z,c] of [[9.1,1.1,'robeRed'],[9.5,2.9,'robeBlue'],[1.6,9.3,'purple']] as const)
        w.add([x,0,z,1.5,.7,1.1,'tentB'],[x+.1,.7,z+.1,1.3,.2,.9,c],[x+.3,.9,z+.15,.9,.5,.8,'tentB'],[x+.62,.02,z-.03,.2,.9,1.16,'hide']);
}
export function house(sc: FieldScene,made: number,morning=false) {
    sc.clear(); sc.setGround(sand,LOOK); sc.setWays([]); sc.setCountry([]);
    const w=new Wild();
    w.add([-7,0,-6,14,.14,12,'tentB']);
    for (let x=-7;x<7;x++) for (let z=-6;z<6;z++)
        w.add([x,.13,z,.98,.05,.98,(x+z*3)%4?'ashlar':'tentB@1']);
    brickwork(w,-7.68,-6.7,15,.7,4.8);
    brickwork(w,-7.68,-6,.68,4.7,4.8);
    brickwork(w,-7.68,1.4,.68,4.6,4.8);
    w.add([-7.68,3.72,-1.3,.68,1.08,2.7,'beam'],[-7.68,0,-1.3,.18,3.72,2.7,'door']);
    for (const x of [-4.1,2]) {
        w.add([x,1.82,-6,2,2,.09,morning?'blue@1':'gap'],[x-.21,1.62,-6,2.45,.26,.42,'beam']);
        for (let j=0;j<3;j++) w.add([x+.38+j*.52,1.82,-5.92,.13,2,.16,'beam']);
    }
    // The room is open to the eye at the front. Folded bedding unrolls over the mat.
    w.add([.5,.18,1.03,5.6,.04,2.4,'robeRed'],[.78,.22,1.26,5,.04,1.94,'robeOchre']);
    for (let j=0;j<6;j++) w.add([.68+j*.88,.26,1.27,.11,.04,1.9,'robeRed']);
    if (made>=2) w.add([.87,.3,1.28,4.9,.21,1.88,'tent'],[4.52,.51,1.39,1.04,.28,1.61,'wool']);
    else w.add([4.52,.3,1.39,1.04,.76,1.61,'wool'],[4.92,1.06,1.39,.16,.06,1.61,'robeRed']);
    w.basket(-5.9,2.02);
    if (made) {
        const r=rng(511);
        for (let i=0;i<44;i++) w.add([-6+r()*1.52,1+r()*.48,1.96+r()*1.55,.1,.12,.48+r()*.68,i%3?'hay':'logEnd']);
    }
    w.jar(4.75,-5.75); w.jar(-6.46,-5.3);
    w.add([-.85,.18,-4.84,1.7,1.52,1.56,'gopherDark'],[-1,1.7,-5,2,.22,1.9,'beam']);
    outside(w);
    sc.setStatics(w.clearOf(0).boxes); sc.setDim(!morning);
    // the camels are unloaded and lie in the yard (24:32)
    ([[13.6,-3.4],[12,4.2],[1.4,13.6]] as const).forEach(([x,z],i)=>
        sc.thing('rest'+i,'rest'+i,()=>sized(camel(i,i===2?0:Math.PI,0,2,0,false),.86),[x,0,z]));
    if (!morning) sc.setFlames([lamp(sc,'lamp',[0,1.92,-4])]);
    person(sc,'girl',girl,host,3);
    person(sc,'man',man,guest);
    if (morning) person(sc,'family',{dress:'long',robe:'robeGreen',cloth:'tent',grey:true},pos(0,-2.7,.18));
    return ROOM;
}
