import * as THREE from 'three';
import { Bag, box, curve, hang, jar, put, round, sack, sheet, turned, v, type shipStuffs } from './voyage-kit.ts';
import { N, rnd } from './voyage-plan.ts';
import { drum, mudSheet, mudTone, stoneBox, stoneStuffs } from './capernaum-stone.ts';
import { buildMill } from './capernaum-mill.ts';
import { ASS, HALL, OTHERS, ROOF, STAIR, solid, VILLAGERS } from './capernaum-plan.ts';

const px0 = (side: number) => HALL.x + side*3.3;
export function buildVillage(stuffs: ReturnType<typeof shipStuffs>, phone: boolean) {
  const buildings = new THREE.Group(), solids: THREE.Box3[] = [], { rubble, dressed, mud } = stoneStuffs(phone);
  /** timber, cloth and clay; fieldstone; worked stone; mud and straw */
  const bag = new Bag(), walls = new Bag(), cut = new Bag(), earth = new Bag(); let serial = 0;
  const wood = (x: number, y: number, z: number, w: number, h: number, d: number, color = '#845f3a') =>
    bag.add('beam', box(x-w/2,x+w/2,y,y+h,z-d/2,z+d/2),color);
  const hard = (x: number, y: number, z: number, w: number, h: number, d: number) => solids.push(solid(x,y,z,w,h,d));
  const block = (x: number, y: number, z: number, w: number, h: number, d: number, c: THREE.ColorRepresentation = '#ffffff', shift = 0) => { walls.add('plain', stoneBox(x,y,z,w,h,d,undefined,shift), c); hard(x,y,z,w,h,d); };
  const hewn = (x: number, y: number, z: number, w: number, h: number, d: number, c: THREE.ColorRepresentation = '#6d6760', tilt = 0) => cut.add('plain', stoneBox(x,y,z,w,h,d,0.8,rnd(++serial,61),tilt), c, 0.84+0.34*rnd(serial,62));
  const post = (x: number, z: number, h: number, r = .09, base = 0) => {
    bag.add('beam', round([v([x,base,z]),v([x+r*.3,base+h*.5,z+r*.2]),v([x,base+h,z])],t=>r*(1.06-.16*t),9,true),'#7d5a36');
    solids.push(solid(x,base,z,r*2,h,r*2));
  };
  const clay = ['#b0683f','#c08253','#a5603a','#b88a62'];
  function pot(x: number, y: number, z: number, size: number, i: number) {
    const fat = 1.0+.3*rnd(i,23), tone = clay[i%4]!;
    bag.add('plain',put(jar(phone),[x,y,z],[0,0,0],[size*fat,size,size*fat]),(_a,h)=>{ const c=new THREE.Color(tone).multiplyScalar(.80+.16*Math.sin((h-y)*46+i)+.22*Math.min(1,(h-y)/size*1.4)); return [c.r,c.g,c.b]; });
    for (const s of [-1,1]) bag.add('plain',put(round(curve([[.05,.82,0],[.15,.80,0],[.175,.70,0],[.14,.62,0]],6),.014,5),[x,y,z],[0,i*1.3+(s>0?0:Math.PI),0],[size*fat,size,size*fat]),tone);
    bag.add('plain',new THREE.CylinderGeometry(.044*size,.044*size,.01,8).translate(x,y+.87*size,z),'#2a1b13');
  }
  function pots(x: number, z: number, n: number, y = 0) {
    for (let i=0;i<n;i++) { const size = .62 + .34*rnd(i+Math.round(x*7),21), u=x+i*.46, w=z+.16*(rnd(i+Math.round(z*5),22)-.5); pot(u,y,w,size,i+Math.round(Math.abs(x*3))); hard(u,y,w,.38*size,.9*size,.38*size); }
  }
  /** a low rim finished with a rounded ridge of mud, uneven along its top */
  function coping(x0: number, x1: number, z0: number, z1: number, y: number) {
    const along = x1-x0>z1-z0, L = along?x1-x0:z1-z0, half=(along?z1-z0:x1-x0)/2+.035, mid=along?(z0+z1)/2:(x0+x1)/2, n=Math.max(2,Math.round(L/(phone?.7:.34)));
    earth.add('plain',sheet(n,4,(u,t)=>{ const q=[-1,-1,0,1,1][Math.round(t*4)]!, up=[-.07,.012,.055,.012,-.07][Math.round(t*4)]!, a=(along?x0:z0)+u*L, k=N(a*1.7,mid*3.1,45), c=mid+q*(half+.018*k), h=y+up+.03*k; return along?[a,h,c]:[c,h,a]; },undefined,along),mudTone(.94));
  }
  /** the edge of a roof seen from below: round poles, reeds laid across them, and the mud pressed down on both */
  function eaves(x0: number, x1: number, z: number, y: number, out: number) {
    const w=x1-x0; for (let i=0,n=Math.round(w/.62);i<=n;i++) { serial++; const u=x0+.2+(w-.4)*i/n+.06*(rnd(serial,63)-.5), l=.20+.16*rnd(serial,64); bag.add('beam',round([v([u,y-.10,z-out*.1]),v([u+.02,y-.105,z+out*l])],.055+.022*rnd(serial,65),7,true),'#6e4e2f'); }
    for (let i=0,n=Math.round(w*(phone?7:15));i<n;i++) { const u=x0+(i+rnd(i,66))*w/n; bag.add('plain',round([v([u,y-.022+.02*rnd(i,67),z-out*.05]),v([u+.02*(rnd(i,68)-.5),y-.03+.02*rnd(i,67),z+out*(.05+.10*rnd(i,69))])],.0105,3),i%3?'#b79a61':'#8c7144'); }
  }
  /** corner stones, long and short by turns */
  const corner = (x: number, z: number, sx: number, sz: number, h: number, base = 0) => { for (let y=base,i=0;y<h-.06;i++) { const t=Math.min(h-y,.24+.10*rnd(++serial,70)), long=i%2; const a=long?.50:.27, b=long?.27:.50; hewn(x-sx*(a/2-.022),y+.006,z-sz*(b/2-.022),a,t-.012,b,'#6a645d',.012*(rnd(serial,71)-.5)); y+=t; } };
  /** a small high window: its stones stand out from the wall, and the opening lies deep between them */
  function slot(x: number, y: number, z: number, out: number, w=.44, h=.46) {
    hewn(x,y-.13,z+out*.035,w+.34,.13,.13); hewn(x,y+h,z+out*.04,w+.42,.17,.15); for (const s of [-1,1]) hewn(x+s*(w/2+.075),y,z+out*.032,.15,h,.12);
    bag.add('plain',box(x-w/2,x+w/2,y,y+h,z+out*.001-.004,z+out*.001+.004),(_x,q)=>{ const k=.012+.03*Math.max(0,1-(q-y)/h*1.6); return [k*1.15,k,k*.85]; }); for (const s of [-.33,0,.33]) bag.add('beam',round([v([x+s*w,y-.01,z+out*.045]),v([x+s*w+.01,y+h+.01,z+out*.045])],.016,5),'#6d4e2e');
  }
  function home(x: number, z: number, w: number, d: number, h: number, open = false) {
    const front=z+d/2, back=z-d/2, l=x-w/2, r=x+w/2, door=x-1.25, top=h-.27, me=Math.abs(Math.round(x*3+z*7)), shift=rnd(me,72);
    const color = new THREE.Color('#ffffff').multiplyScalar(.84+.30*rnd(me,73)).multiply(new THREE.Color().setRGB(1,.975+.02*rnd(me,74),.93+.08*rnd(me,75)));
    if (open) {
      block(x,0,back+.21,w,top,.42,color,shift);
      for (const u of [l+.21,r-.21]) block(u,0,z,.42,top,d-.84,color,shift);
      block((l+door-.7)/2,0,front-.21,door-.7-l,top,.42,color,shift);
      block((r+door+.7)/2,0,front-.21,r-door-.7,top,.42,color,shift);
      block(door,2.08,front-.21,1.4,top-2.08,.42,color,shift);
      // Two intact spans and the two ends of the opened span. The collision
      // surface follows the opening, with solid joists supporting the earth.
      for (const [a,b,c,e] of [[l,-.64,back,front],[.64,r,back,front],[-.64,.64,back,-7.2],[-.64,.64,-5,front]] as const) {
        hard((a+b)/2,top+.09,(c+e)/2,b-a,.18,e-c);
        for (const [x0,x1,z0,z1] of [[a,b,c-.0,c+.02],[a,b,e-.02,e],[a,a+.02,c,e],[b-.02,b,c,e]] as const) earth.add('plain',stoneBox((x0+x1)/2,top+.085,(z0+z1)/2,x1-x0,.18,z1-z0),mudTone(.92));
        earth.add('plain',mudSheet(a,b,c,e,h-.008,phone?.6:.32),mudTone());
        for (let i=0;i<Math.floor((e-c)*(phone?10:17));i++) { const q=c+.03+i/(phone?10:17); bag.add('plain',round([v([a-.05-.07*rnd(i,76),top+.05+.025*rnd(i,77),q]),v([b+.05+.07*rnd(i,78),top+.05+.025*rnd(i,79),q])],.021,4,true),i%3?'#b99a60':'#94784a'); }
      }
      for (const u of [-3.6,-2.6,-1.68,-.7,.7,1.68,2.6,3.6]) {
        bag.add('beam',round([v([u,top-.08,back+.02]),v([u+.02,top-.08,z]),v([u,top-.08,front+.26])],.117,9,true),'#77542f');
        solids.push(solid(u,top-.197,z,.22,.23,d+.42));
      }
      // what was taken up: clods of mud, pulled reeds, and the stick they were prised with
      for (let i=0;i<(phone?26:54);i++) {
        const a=rnd(i,1)*6.283, q=.62*Math.sqrt(rnd(i,2)), s=.05+.15*rnd(i,4)**2;
        earth.add('plain', put(new THREE.DodecahedronGeometry(s),[1.35+q*Math.cos(a),h+.02+.24*(1-q/.62)*rnd(i,5),-6.05+1.35*q*Math.sin(a)],[i,i*2,0],[1,.72,.9]),mudTone(.9));
      }
      for (let i=0;i<(phone?30:64);i++) { const u=-1.52+.62*rnd(i,6), q=-6+.25*(rnd(i,7)-.5), t=.16*(rnd(i,8)-.5); bag.add('plain',round([v([u-t,h+.02+.09*rnd(i,9),q-.9]),v([u+t,h+.03+.09*rnd(i,10),q+.9])],.0115,3),i%3?'#c2a468':'#987c4b'); }
      bag.add('beam',round([v([1.62,h+.03,-4.35]),v([.52,h+.07,-5.05])],.028,6,true),'#8c6a40');
      // below: a mat, a lamp shelf, jars against the wall
      bag.add('sail',box(-3.2,-1.5,.006,.018,-9.3,-7.3),'#a98a5c'); pots(1.6,-9.3,4); hewn(3.3,0,-7.4,.52,.42,2.4,'#6d6760');
      pots(-3.35, -4+ .37,2);
    } else {
      block(x,-.12,z,w,top+.12,d,color,shift);
      hard(x,top,z,w+.2,.27,d+.2);
      for (const [x0,x1,z0,z1] of [[l-.1,r+.1,back-.1,back],[l-.1,r+.1,front,front+.1],[l-.1,l,back,front],[r,r+.1,back,front]] as const) earth.add('plain',stoneBox((x0+x1)/2,top,(z0+z1)/2,x1-x0,.27,z1-z0),mudTone(.92));
      earth.add('plain',mudSheet(l+.14,r-.14,back+.14,front-.14,h,phone?1:.6),mudTone());
      eaves(l,r,front+.1,top,1); eaves(l,r,back-.1,top,-1);
      for (const [cx,cz,sx,sz] of [[l,front,-1,1],[r,front,1,1],[l,back,-1,-1],[r,back,1,-1]] as const) corner(cx,cz,sx,sz,top-.16);
      wood(door,0,front-.03,1.06,1.98,.08,'#20160e');
      for(let i=0;i<6;i++) wood(door-.44+i*.176,.03,front+.026,.166,1.9,.04,['#73552f','#806038','#6a4d2b'][i%3]);
      for(const y of [.36,1.60]) wood(door,y,front+.055,1,.10,.035,'#5f4427');
      for (const s of [-1,1]) for (let y=0,i=0;y<1.98;i++) { const t=Math.min(1.98-y,.36+.2*rnd(++serial,80)); hewn(door+s*(.66+.03*(i%2)),y+.005,front+.02,.26+.06*(i%2),t-.01,.16); y+=t; }
      hewn(door,-.05,front+.12,1.3,.11,.36,'#77716a');
    }
    if (open) { for (const [cx,cz,sx,sz] of [[l,front,-1,1],[r,front,1,1],[l,back,-1,-1],[r,back,1,-1]] as const) corner(cx,cz,sx,sz,top-.02); }
    hewn(door,1.98,front+.005,1.92,.27,.20,'#5f5a54');
    if (!open) {
      if (w>5.5) slot(x+w*.24,1.32,front,1);
      for(const u of [x-w*.22,x+w*.22]) slot(u,1.5,back,-1);
      // the things of every day on the terraces: mats with what is drying, a stone roller for the mud, jars, a booth of boughs
      const kind=me%4;
      if (kind!==2) { const mx=x+.5,mz=z+.1; bag.add('sail',sheet(4,3,(u,t)=>[mx+(u-.5)*2.3,h+.035+.012*Math.sin(u*9+t*5),mz+(t-.5)*1.5],undefined,true),'#b2935f'); const fruit=kind===0?'#6a3b22':kind===1?'#8f7d4a':'#a0935e'; for(let i=0;i<(phone?30:80);i++) bag.add('plain',put(new THREE.IcosahedronGeometry(.034,0),[mx+2.0*(rnd(i+me,81)-.5),h+.07,mz+1.2*(rnd(i+me,82)-.5)],[i,i,0],[1,.6,1.2]),fruit,.7+.6*rnd(i,83)); }
      if (me%3===0) { bag.add('plain',put(new THREE.CylinderGeometry(.13,.13,.72,12).rotateZ(Math.PI/2),[x-w*.28,h+.15,z+d*.16],[0,.7,0]),'#a79c86'); bag.add('beam',put(round([v([-.5,0,0]),v([.5,0,0])],.022,5),[x-w*.28,h+.15,z+d*.16],[0,.7,0]),'#7a5936'); }
      if (kind===2) { // four poles and a roof of cut boughs: a place of shade
        const bx=x+w*.16,bz=z-d*.1; for (const a of [-1,1]) for (const b of [-1,1]) bag.add('beam',round([v([bx+a*1.1,h,bz+b*.8]),v([bx+a*1.06,h+1.9,bz+b*.77])],.04,6,true),'#7d5c38');
        for (let i=0;i<(phone?40:110);i++) { const q=rnd(i+me,84)*2.7-1.35, e=rnd(i+me,85)*.6; bag.add('plain',round([v([bx+q,h+1.9+.05*rnd(i,86),bz-1.0-e*.3]),v([bx+q+.2*(rnd(i,87)-.5),h+1.96+.07*rnd(i,88),bz+.9+e*.4])],.016,3),i%4?'#8c8450':'#6f6a3c'); } }
      for(let j=0;j<2+me%3;j++) pot(l+.55+.05*(j%2),h,back+.6+j*.5,.42+rnd(j+me,89)*.3,j+me);
    }
    // Low rim, with the entrance from the stair left open.
    const rim = (a: number, y: number, c: number, e: number, f: number) => { walls.add('plain',stoneBox(a,y,c,e,.36,f,undefined,shift),color); hard(a,y,c,e,open ? 1.05 : .43,f); coping(a-e/2,a+e/2,c-f/2,c+f/2,y+.36); };
    for (const u of [l+.09,r-.09]) rim(u,h,z,.18,d); 
    rim(x,h,back+.09,w-.36,.18); rim(open?-1:x,h,front-.09,open?5.8:w-.36,.18);
  }
  home(0,-7,8,6,ROOF,true);
  for(const [x,z,w,d,h] of [
    [-12,-8,8,6,3],[-19,-8,5.8,6,3.55],[-20,1,7,6,3.1],[.1,-16,8,7,3.5],[-9,-16,6,7,3.1],
    [14,0,7,5,3.4],[22,1,7,6,2.95],[29,-1,6,7,3.7],[-27,1,6,6,3.7],[-33,-3,5,5,3],
    [28,-12,8,7,3.35],[-28,-11,9,6,3.4],[-18,-18,7,6,3.75],[-29,-19,8,6,3.2],
    [31,-21,7,5,3],[22,-22,7,5,3.4],[11,-22,9,5,3.2],[-5,-23,9,5,3.2],
  ] as const) home(x,z,w,d,h);

  // Each step is solid down to grade. No pass-through platforms or hollow landing.
  const {x,front,run,n,w} = STAIR, step = run/n;
  for(let i=0;i<n;i++) {
    const top=ROOF*(i+1)/n, z=front-(i+.5)*step; hard(x,0,z,w,top,step);
    walls.add('plain',stoneBox(x,0,z,w,top-.15,step),'#ffffff');
    const a=.55+.5*rnd(i,91); hewn(x-w/2+a/2-.02,top-.15,z+.02,a-.008,.15,step+.05,'#736d65'); hewn(x+a/2+.02,top-.15,z+.02,w-a-.004,.15,step+.05,'#736d65');
  }
  for (const u of [x-w/2,x+w/2]) {
    for (const i of [0,5,10,15]) post(u,front-(i+.5)*step,ROOF*(i+1)/n+.78,.042);
    bag.add('beam',round([v([u,.875,front]),v([u+.015,(1.75+ROOF)/2,front-run/2]),v([u,ROOF+.875,front-run])],.036,7,true),'#8b6a42');
    for(let i=0;i<n;i++) solids.push(solid(u,0,front-(i+.5)*step,.11,ROOF*(i+1)/n+.8,step));
  }

  // Yard walls of loose stones: they join the houses into courts. None stands on the ways one walks.
  function yard(x0: number, z0: number, x1: number, z1: number, h: number) {
    const along=x1-x0>z1-z0, cx=(x0+x1)/2, cz=(z0+z1)/2, W=along?x1-x0:.44, D=along?.44:z1-z0; block(cx,-.1,cz,W,h+.1,D,'#ffffff',rnd(++serial,92));
    for (let q=.15,L=along?W:D;q<L-.1;) { const e=.24+.2*rnd(++serial,93), o=-L/2+q+e/2; if (rnd(serial,94)>.16) hewn(cx+(along?o:.04*(rnd(serial,95)-.5)),h-.03,cz+(along?.04*(rnd(serial,95)-.5):o),along?e:.34+.1*rnd(serial,96),.11+.13*rnd(serial,97),along?.34+.1*rnd(serial,96):e,'#6b655d',.16*(rnd(serial,98)-.5)); q+=e+.02; }
  }
  for (const [a,b,c,d,h] of [[-5.9,-4.0,-5.46,.6,1.15],[-6,-13.3,-3.9,-12.9,1.5],[-.5,-24.2,6.5,-23.8,1.3],[16.4,8.2,23.5,8.64,.85],[-25,7.5,-18.4,7.94,.85],[-16.55,-4.8,-16.1,-2.1,1.6],[20.6,-5.0,25.6,-4.56,1.2],[-24.6,-3.0,-24.1,-.9,1.4],[4.1,-15.6,8.6,-15.16,1.35],[-13.9,-19.6,-12.1,-19.2,1.3],[19.5,-20.6,19.95,-18.0,1.2],[-28,-5.2,-23.2,-4.76,1.3]] as const) yard(a,b,c,d,h);

  // A clay oven in the court, black at its mouth, with the day's wood beside it.
  function oven(x: number, z: number, turn: number) {
    earth.add('plain',put(turned([[.50,0],[.52,.10],[.49,.34],[.38,.56],[.22,.68],[.17,.70],[.15,.66],[.10,.60]],phone?14:22),[x,0,z]),mudTone(.95));
    bag.add('plain',put(new THREE.SphereGeometry(.19,12,8).scale(1,.9,.30),[x+Math.sin(turn)*.475,.17,z+Math.cos(turn)*.475],[0,turn,0]),'#0f0b08'); bag.add('plain',new THREE.CircleGeometry(.155,14).rotateX(-Math.PI/2).translate(x,.665,z),'#15100c'); hard(x,0,z,1.04,.95,1.04);
  }
  oven(-4.55,-2.35,1.3); oven(18.9,-6.4,.6); oven(-26,-6.4,2);
  function firewood(x: number, z: number, n: number) { for (let i=0;i<n;i++) { const a=.35*(rnd(i+n,101)-.5), l=.34+.2*rnd(i,102), y=.04+.075*Math.floor(i/6), q=(i%6-2.5)*.09; bag.add('beam',round([v([x-l,y,z+q-a*l]),v([x,y+.02*rnd(i,103),z+q]),v([x+l,y+.02,z+q+a*l])],.022+.02*rnd(i,104),5,true),i%2?'#6b5136':'#7f6547'); } hard(x,0,z,1,.5,.6); }
  firewood(-4.75,-.75,26); firewood(19.2,-8.0,22);
  // washing on a line over one of the terraces, and nets hung over a wall to dry
  for (const [x0,x1,z,h,c] of [[-22.3,-17.7,.2,3.1,['#c9b68e','#9a4a38','#d8ccb0']],[19.6,24.4,0,2.95,['#d8ccb0','#4f6a7c','#b98b4c']]] as const) {
    for (const u of [x0,x1]) bag.add('beam',round([v([u,h,z]),v([u+.03,h+1.75,z])],.035,6,true),'#7a5a38'); bag.add('rope',round(hang([x0,h+1.68,z],[x1,h+1.68,z],.10,8),.008,4));
    c.forEach((k,i)=>{ const a=x0+.5+i*1.45; bag.add('sail',sheet(7,6,(u,t)=>[a+u*1.05,h+1.62-.10*4*((a+u*1.05-x0)/(x1-x0))*(1-(a+u*1.05-x0)/(x1-x0))*.9-t*(1.0+.16*i),z+.05*Math.sin(u*9+i*2)*t+.10*t*Math.sin(u*3+i)],undefined,true),k); });
  }

  // Plain hall, open doorway and high windows. The white building is deliberately absent.
  const {x:cx,z:cz} = HALL;
  block(cx,0,-17.73,12,4.64,.54);
  for (const side of [-1,1]) {
    const u=cx+side*5.73;
    block(u,0,cz,.54,2.36,10.92);
    block(u,3.91,cz,.54,.73,10.92);
    for (let i=0;i<5;i++) block(u,2.36,cz-5+i*2.5,.54,1.55,.92);
    for (let i=0;i<4;i++) { const z=cz-3.75+i*2.5; hewn(u,2.30,z,.62,.09,1.66); hewn(u,3.84,z,.60,.16,1.9); }
    block(cx+side*3.55,0,-6.27,4.9,4.64,.54);
    for (let j=0;j<2;j++) {
      hard(cx+side*(4.61+j*.55),0,cz,.55,.42+j*.4,9);
      for (let i=0;i<9;i++) hewn(cx+side*(4.61+j*.55),0,cz-4+i,.55,.42+j*.4,.985,'#8a837a');
      if(side===1) { hard(cx,0,-16.61-j*.55,8.64,.42+j*.4,.55); for (let i=0;i<8;i++) hewn(cx-3.78+i*1.08,0,-16.61-j*.55,1.065,.42+j*.4,.55,'#8a837a'); }
    }
    for (const a of [-15.4,-12,-8.6]) {
      // columns of three drums, each a little narrower, a square foot and a plain cushion at the head
      const px=cx+side*3.3; hewn(px,0,a,.66,.20,.66,'#77716a'); cut.add('plain',put(drum([[.31,0],[.315,.05],[.285,.10]],phone?16:26),[px,.20,a]),'#77716a');
      for (let k=0,y=.29;k<3;k++,y+=1.16) cut.add('plain',put(drum([[0,0],[.272-.009*k,.0],[.278-.009*k,.02],[.270-.009*(k+1),1.135],[.262-.009*(k+1),1.155],[0,1.155]],phone?16:26),[px,y,a],[0,k*2.1+a,0]),['#736c64','#7e776e','#6e675f'][k]);
      cut.add('plain',put(drum([[.245,0],[.27,.03],[.36,.17],[.36,.22]],phone?16:26),[px,3.77,a]),'#7d766d'); hewn(px,3.98,a,.74,.15,.74,'#7d766d');
      solids.push(solid(px,0,a,.66,4.13,.66));
    }
    bag.add('beam',box(px0(side)-.19,px0(side)+.19,4.13,4.47,cz-5.9,cz+5.9),'#6f4c2a');
  }
  block(cx,2.84,-6.27,2.2,1.8,.54); hewn(cx,2.62,-6.27,2.9,.30,.62,'#77716a'); for (const s of [-1,1]) for (let k=0;k<4;k++) hewn(cx+s*(1.1+.14),k*.655,-6.27,.30+.05*(k%2),.65,.62,'#77716a');
  hard(cx,4.64,cz,12.4,.29,12.4);
  earth.add('plain',mudSheet(cx-6.2,cx+6.2,cz-6.2,cz+6.2,4.93,phone?1:.6),mudTone()); for (const [a,b,c,d] of [[cx-6.2,cx+6.2,cz-6.2,cz-6.1],[cx-6.2,cx+6.2,cz+6.1,cz+6.2],[cx-6.2,cx-6.1,cz-6.1,cz+6.1],[cx+6.1,cx+6.2,cz-6.1,cz+6.1]] as const) earth.add('plain',stoneBox((a+b)/2,4.64,(c+d)/2,b-a,.29,d-c),mudTone(.92));
  for(let j=0;j<17;j++) bag.add('beam',round([v([cx-6.45,4.55,-17.75+j*.72]),v([cx,4.57,-17.73+j*.72]),v([cx+6.45,4.55,-17.75+j*.72])],.085+.02*rnd(j,105),phone?6:9,true),'#77532f');
  for(let i=0,m=phone?110:230;i<m;i++) { const q=cz-5.95+11.9*i/m; bag.add('plain',round([v([cx-6.0,4.66,q]),v([cx+6.0,4.665,q+.05*(rnd(i,106)-.5)])],phone?.045:.026,4),i%3?'#a88c58':'#86693e'); }
  // a floor of flat basalt slabs, fitted as they came
  for(let i=0;i<8;i++) for(let j=0;j<11;j++) { const sx=8.3/8, sz=9.6/11, a=cx-4.15+(i+.5)*sx+.05*(rnd(i*13+j,107)-.5), b=cz-4.45+(j+.5)*sz; cut.add('plain',stoneBox(a,-.06,b,sx-.03,.064+.008*rnd(i*13+j,108),sz-.03,.8,rnd(i*13+j,109)),'#8a8176',.78+.42*rnd(i*13+j,110)); }
  // Reading table, spindle ends and the open sheet, without invented lettering.
  for(const u of [14.38,15.62]) for(const a of [-14.6,-13.9]) wood(u,0,a,.085,1,.085);
  wood(15,1.03,-14.25,1.6,.10,1,'#8b6238'); wood(15,.93,-14.25,1.4,.10,.06); solids.push(solid(15,0,-14.25,1.6,1.13,1));
  bag.add('sail',sheet(12,3,(u,t)=>[14.55+u*.9,1.142+.012*Math.sin(u*6.283)**2,-14.55+t*.62],undefined,true),'#ffeec8');
  for(const u of [14.52,15.48]) { bag.add('sail',round([v([u,1.185,-14.57]),v([u,1.185,-13.91])],.052,14,true),'#f2dcae'); bag.add('beam',round([v([u,1.185,-14.68]),v([u,1.185,-13.80])],.015,7,true),'#5d3d22'); }
  // a lamp on a stand in each far corner; a chest for the scrolls
  for (const s of [-1,1]) { bag.add('beam',round([v([cx+s*2.6,0,-15.75]),v([cx+s*2.6,1.35,-15.75])],.028,7,true),'#6a4a2a'); bag.add('plain',put(turned([[0,0],[.10,.01],[.12,.05],[.07,.075],[0,.07]],14),[cx+s*2.6,1.35,-15.75]),'#b06f45'); solids.push(solid(cx+s*2.6,0,-15.75,.2,1.45,.2)); }

  // Toll table with a wax tablet, scale, balance pans and coins under a striped awning.
  for(const u of [4.43,7.68]) for(const a of [2.8,5.25]) post(u,a,2.81,.055);
  for(const a of [2.8,5.25]) bag.add('beam',round([v([4.24,2.76,a]),v([6.05,2.74,a]),v([7.87,2.76,a])],.045,7,true),'#85613a');
  for(let i=0;i<13;i++) bag.add('sail',sheet(2,12,(u,t)=>[4.3+(i+u)*.27,2.82-.20*Math.sin(Math.PI*t)+.02*Math.sin((i+u)*1.9)*Math.sin(Math.PI*t),2.61+t*2.83],(u,t)=>[u*.27,t*2.83],true),i%4===0?'#a0533c':'#e6d9ba');
  for(let i=0;i<13;i++) bag.add('sail',sheet(2,2,(u,t)=>[4.3+(i+u)*.27,2.81-t*(.17+.05*Math.sin(u*Math.PI)),5.44+.02*Math.sin(i+u*5)*t],undefined,true),i%4===0?'#a0533c':'#e6d9ba');
  for(const u of [4.43,7.68]) for (const s of [-1,1]) { const e=u<6?-.9:.9; bag.add('rope',round(hang([u,2.74,s<0?2.8:5.25],[u+e,.06,(s<0?2.8:5.25)+s*.7],.04,4),.011,4)); bag.add('beam',round([v([u+e*1.03,.22,(s<0?2.8:5.25)+s*.74]),v([u+e*.98,-.1,(s<0?2.8:5.25)+s*.66])],.02,5,true)); }
  for(const u of [5.13,6.9]) for(const a of [4.05,4.65]) wood(u,0,a,.085,.86,.085);
  for(let i=0;i<4;i++) wood(6,.86,4.035+i*.21,2.1,.075,.204,['#8a6238','#7c5630','#94703f','#805a34'][i]); for(const a of [4.05,4.65]) wood(6,.76,a,1.76,.09,.05); solids.push(solid(6,0,4.35,2.1,.955,.84));
  wood(5.74,.935,4.41,.49,.04,.31,'#b0824a'); wood(5.74,.972,4.41,.43,.01,.25,'#3a2116'); bag.add('beam',round([v([5.96,.985,4.55]),v([5.83,.99,4.34])],.006,5,true),'#c9a35c');
  bag.add('plain',put(turned([[0,0],[.085,.005],[.075,.02],[.02,.03],[.016,.56],[0,.575]],12),[6.55,.935,4.46]),'#8f6a35'); bag.add('plain',round([v([6.24,1.50,4.46]),v([6.55,1.515,4.46]),v([6.86,1.50,4.46])],.009,6,true),'#a57b3c');
  for(const u of [6.27,6.83]) {
    for(let s=0;s<3;s++) bag.add('rope',round(hang([u,1.5,4.46],[u+.10*Math.cos(s*2.1),1.15,4.46+.10*Math.sin(s*2.1)],0,1),.003,3));
    bag.add('plain',put(turned([[0,0],[.08,.008],[.115,.036],[.119,.04],[.10,.022],[0,.012]],18),[u,1.118,4.46]),'#c29443');
  }
  for(let i=0;i<5;i++) bag.add('plain',put(turned([[0,0],[.03,0],[.033,.012],[.033,.03],[.02,.045],[0,.046]],10),[6.95-.085*(i%3),.935,4.16+.09*Math.floor(i/3)],[0,0,0],1.1-.13*i),'#4d4a47');
  for(let i=0;i<34;i++) { const heap=i<20; bag.add('plain',put(new THREE.CylinderGeometry(.0125,.0125,.0035,9),[5.28+(heap?.045*Math.floor(i/5):.2*rnd(i,1)-.03),.9375+(heap?.0036*(i%5):0),4.60+(heap?0:.1*rnd(i,2)-.17)],[0,i,0]),i%5?'#a8a49b':'#b98f45'); }
  // the strong-box, sacks of grain and a crate of dried fish that wait to be taxed
  wood(5.0,0,3.25,.62,.36,.36,'#6b4828'); wood(5.0,.36,3.25,.64,.07,.38,'#7a5430'); for(const u of [4.82,5.18]) wood(u,0,3.25,.035,.44,.40,'#3c3632'); solids.push(solid(5,0,3.25,.66,.45,.42));
  for(const [u,y,a,t,i] of [[7.15,.19,3.25,.3,1],[7.1,.19,2.85,-.1,2],[7.12,.53,3.05,.15,3]] as const) bag.add('sack',put(sack(.86,i,phone),[u,y,a],[0,t,0]),'#b59a6e'); solids.push(solid(7.12,0,3.05,1,.75,.85));
  pots(4.61,2.95,1); pots(8.1,2.1,1);

  // A shallow tray of olives at the worker's hands.
  wood(-12.04,.85,-1.23,.57,.03,.64,'#8b6840'); for (const u of [-12.315,-11.765]) wood(u,.85,-1.23,.025,.10,.64,'#7b5933'); for (const a of [-1.545,-.915]) wood(-12.04,.85,a,.57,.10,.025,'#7b5933');
  for(const u of [-12.25,-11.85]) for(const a of [-1.47,-.99]) wood(u,0,a,.06,.85,.06);
  solids.push(solid(-12.04,0,-1.23,.57,.96,.64));
  for (let j=0;j<(phone?90:190);j++) { const ripe=rnd(j,17); bag.add('plain',put(new THREE.IcosahedronGeometry(.0165,1),[-12.28+.48*rnd(j,15),.893+.03*rnd(j,18),-1.5+.54*rnd(j,16)],[0,j,0],[1,.88,1.35]),ripe<.45?'#2f2620':ripe<.75?'#5a5a28':'#4a2f31'); }
  buildMill(cut,bag,phone,solids);
  pots(-13.9,1.2,3); pots(10.91,3,3); pots(-15.1,-4.38,3); pots(-5.0,-14.1,2); pots(25.2,-7.3,3);
  hard(ASS.x,0,ASS.z,.56,1.3,1.5); for (const [x,y,z] of OTHERS) hard(x,y,z,.5,1.75,.46);
  // (the people are always the last boxes of the list)
  for (const [u,a] of VILLAGERS) solids.push(solid(u,0,a,.58,1.77,.48));
  buildings.add(walls.join('Basalt courts',{...stuffs,plain:rubble}),cut.join('Worked basalt',{...stuffs,plain:dressed}),earth.join('Mud roofs',{...stuffs,plain:mud}),bag.join('Timber, clay and linen',stuffs));
  return { buildings, solids };
}
