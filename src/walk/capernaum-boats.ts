import * as THREE from 'three';
import { Bag, box, curve, hang, jar, put, round, sheet, turned, v, type shipStuffs, type V3 } from './voyage-kit.ts';
import { rnd } from './voyage-plan.ts';
import { BOATS, SEA, solid } from './capernaum-plan.ts';

export const LENGTH = 8.2, BEAM = 2.3;
type Stuffs = ReturnType<typeof shipStuffs>;
const rope = (b: Bag, a: V3, end: V3, drop = .05, r = .019) => b.add('rope',round(hang(a,end,drop),r,5));
function coil(b: Bag, x: number, y: number, z: number) {
  b.add('rope',round(Array.from({length:91},(_,i)=>{
    const a=i*Math.PI/9, r=.31-i*.0023;
    return v([x+r*Math.cos(a),y+.023,z+r*Math.sin(a)*.81]);
  }),.021,5));
}
// The meshes are knotted cords. For every slant, clip to the two selvages,
// then sample the same sag at each crossing on the opposite slant.
function net(b: Bag, x: number, y: number, z: number, w: number, h: number, phone: boolean, draped = false) {
  const at = (u: number,t: number) => v([x+w*u,y-.15*4*u*(1-u)-t*h*(1+.05*Math.sin(u*11)),z+.05*Math.sin(9*u+3*t)+.02*Math.sin(23*u+5*t)*t+(draped?t*t*.43:0)]);
  const mesh=phone?.115:.075, n=Math.round(w/mesh), rows=Math.round(h/mesh), step=phone?2:1;
  for (const side of [-1,1]) for(let i=1-rows;i<n;i++) {
    const points=[];
    for(let j=0;j<=rows;j+=step) {
      const a=(i+j)/n;
      if(a>=0 && a<=1) points.push(at(side===1?a:1-a,j/rows));
    }
    if(points.length>1) b.add('plain',round(points,phone?.0042:.0029,3),i%3?'#8d7350':'#7b6241');
  }
  for(const t of [0,1]) {
    b.add('rope',round(Array.from({length:41},(_,i)=>at(i/40,t)),.011,5));
    const many=Math.round(w/.30);
    for(let i=0;i<=many;i++) { const q=at(i/many,t); if(t) b.add('plain',put(turned([[.007,-.03],[.019,-.024],[.021,.02],[.007,.03]],8),q.toArray(),[0,0,Math.PI/2+.2*Math.sin(i*3)]),'#4a4540'); else b.add('beam',put(new THREE.CylinderGeometry(.034,.034,.03,10),[q.x,q.y,q.z],[Math.PI/2,0,0]),'#b08d58'); }
  }
  // the tear that is being mended hangs a little open, with the end of new twine
  if(!draped) b.add('rope',round(curve([[x+w*.24,y-.30,z],[x+w*.235,y-.42,z-.03],[x+w*.25,y-.60,z-.02],[x+w*.24,y-.78,z-.05]],8),.0035,4),'#d9c08c');
}
/** nets drawn together in a heap, with their floats */
function heap(b: Bag, x: number, y: number, z: number, r: number, seed: number, phone: boolean) {
  const high=(a: number,k: number)=>.42*r*(1-k*k)*(1+.22*Math.sin(a*3+seed)+.12*Math.sin(a*7+k*6)), at=(a: number,k: number)=>v([x+r*k*Math.cos(a)*(1+.13*Math.sin(a*2+seed)),y+high(a,k)+.012*Math.sin(a*23+k*40),z+r*k*Math.sin(a)*.8]);
  b.add('plain',sheet(phone?18:30,5,(u,t)=>at(-u*6.2832,t).toArray()),'#6f583a');
  for(let i=0;i<(phone?30:84);i++) { const a=rnd(i+seed,1)*6.283, t=rnd(i+seed,2), d=rnd(i+seed,3)<.5?1:-1, n=9; b.add('rope',round(Array.from({length:n},(_,j)=>{ const q=at(a+d*j*.13,Math.min(1,Math.abs(t-.5+j*.10*(rnd(i,4)-.3)))); q.y+=.006; return q; }),.0055,3),i%3?'#b39a6c':'#8f7549'); }
  for(let i=0;i<9;i++) b.add('beam',put(new THREE.CylinderGeometry(.034,.034,.03,9),at(i*.7+seed,.55+.4*rnd(i,5)).add(new THREE.Vector3(0,.03,0)).toArray(),[rnd(i,6)*3,0,rnd(i,7)*3]),'#b08d58');
}
/** a flat basket of fish: musht and sardine, as the lake gives them */
function catchOf(b: Bag, x: number, y: number, z: number, r: number, n: number, seed: number) {
  for(let j=0;j<6;j++) b.add('rope',round(Array.from({length:25},(_,i)=>{const a=i/24*6.283,q=r*(.80+.045*j);return v([x+q*Math.cos(a),y+.02+j*.032+.006*Math.sin(a*12+j*3.14),z+q*Math.sin(a)]);}),.018,5),j%2?'#a98856':'#c4a268');
  b.add('plain',new THREE.CircleGeometry(r*.9,20).rotateX(-Math.PI/2).translate(x,y+.10,z),'#5c4a30');
  for(let i=0;i<n;i++) { const g=new THREE.SphereGeometry(1,8,6).scale(.105,.018,.036),p=g.attributes.position!; for(let k=0;k<p.count;k++) if(p.getX(k)<-.085) { p.setZ(k,(p.getZ(k)>=0?1:-1)*.036); p.setX(k,p.getX(k)-.03); } g.computeVertexNormals(); const a=rnd(i+seed,8)*6.283,q=r*.62*Math.sqrt(rnd(i+seed,9)); b.add('plain',put(g,[x+q*Math.cos(a),y+.125+.055*rnd(i+seed,10)*(1-q/r),z+q*Math.sin(a)],[0,rnd(i+seed,11)*6.283,.3*(rnd(i,12)-.5)],.85+.5*rnd(i+seed,13)),(_x,yy)=>{ const t=yy>y+.13+.02*Math.sin(i)?.42:.66; return [t*.92,t*.98,t]; }); }
}
export function fishingBoat(stuffs: Stuffs, rig: boolean, phone = false, oars = true) {
  const b = new Bag();
  // Pinched stem, flatter run aft, a shallow bottom with the sheer sweeping up at both ends.
  function hull(u: number,t: number,side: number): V3 {
    const s=2*u-1, end=Math.abs(s);
    return [s*(LENGTH/2-.78*(1-t)), -.41+.99*t+(.34+.13*s)*end**3,
      side*BEAM/2*(1-Math.pow(end,s>0?2.05:2.65))*(.34+.66*Math.sin(t*1.54)**.59)];
  }
  for(const side of [-1,1]) {
    const g=sheet(phone?28:40,phone?10:15,(u,t)=>hull(u,t,side),(u,t)=>[u*LENGTH,t*6],side<0);
    b.add('plank',g,(_x,y)=>{ const k=y<.02?.52:y<.12?.72:1; return [.40*k,.235*k,.125*k]; });
    for(const t of [.82,1]) b.add('beam',round(Array.from({length:25},(_,i)=>v(hull(i/24,t,side))),t===1?.065:.037,7),t===1?'#5f4026':'#a97e4b');
    for(let j=2;j<15;j++) {
      const points=Array.from({length:7},(_,i)=>v(hull(j/16,i/6,side)).multiply(new THREE.Vector3(1,1,.965)));
      b.add('beam',round(points,.036,6),'#7b5533');
    }
  }
  b.add('plank',sheet(24,1,(u,t)=>hull(u,0,2*t-1),(u,t)=>[u*7,t*4]),'#4b3521');
  b.add('plank',box(-2.35,2.35,.018,.065,-.58,.58),'#8a6238');
  for(const x of [-2.48,-1.16,.28,1.73,2.64]) {
    const r=hull(.5+x/LENGTH,.82,1)[2];
    b.add('beam', box(x-.145,x+.145,.394,.479,-r,r),'#a17646');
  }
  for (const s of [-1,1]) {
    const tip=hull(s===1?1:0,1,1);
    b.add('beam',round([v(hull(s===1?1:0,0,1)),v(tip),v([tip[0],tip[1]+.22,0])],.08,8,true),'#694128');
  }
  if(oars) for(const s of [-1,1]) {
    const p=curve([[-.9,.51,.48*s],[-2.7,.73,.81*s],[-4.37,.21,1.52*s]],10);
    b.add('beam',round(p,.038,6,true),'#a97c49');
    b.add('beam',put(new THREE.SphereGeometry(1,9,5),[-4.24,.26,1.46*s],[0,.38*s,.32],[.57,.044,.135]),'#956b3e');
  }
  coil(b,-1.96,.065,.12);
  heap(b,-3.0,.10,.02,.55,3,phone); heap(b,1.02,.07,-.25,.40,8,phone); catchOf(b,2.16,.07,.20,.29,phone?12:22,1);
  b.add('plain',put(jar(phone),[1.9,.07,-.42],[0,0,0],.52),'#a9633c');
  b.add('plain',put(turned([[.03,-.10],[.14,-.10],[.17,-.03],[.16,.07],[.10,.11],[.03,.11]],12),[3.05,.62,0],[Math.PI/2,.4,0]),'#55504a'); // the anchor: a pierced stone
  if(rig) {
    b.add('beam',round([v([.61,.06,0]),v([.61,5.3,0])],t=>.09-.042*t,9,true),'#8d6337');
    const yard = (u: number,t: number): V3 => [.61+1.04*(u-.5)+.58*Math.sin(t*Math.PI)*Math.sin(u*Math.PI),4.93-3.32*t+.25*u+.1*Math.sin(3.14*u)*t,4.18*(u-.5)*(1+.14*t)];
    b.add('beam',round([v(yard(-.04,0)),v(yard(1.04,0))],.059,8,true),'#7d5830');
    for(let i=0;i<9;i++) b.add('sail',sheet(2,phone?8:14,(u,t)=>yard((i+u)/9,t),(u,t)=>[u*.48,t*3.4]),i===1||i===7?'#a5664b':i%2?'#efe2c6':'#e4d3b0');
    for(const s of [-1,1]) {
      const u=s>0?1:0;
      rope(b,[.61,5.22,0],[s*3.74,.83,0],.09,.023);
      rope(b,yard(u,1),[-2.8,.67,s*.72],.19);
      rope(b,yard(u,0),[-1.7,.62,s*.94],.17);
    }
  }
  return b.join('Fishing boat',stuffs);
}
export function harbour(stuffs: Stuffs, phone = false) {
  const b=new Bag(), solids = [solid(1,-3,15.1,2.35,3.09,10)];
  for(let j=0;j<28;j++) b.add('beam',box(-.175,2.175,-.09,.09,10.1+j*10/28,10.1+(j+1)*10/28-.009),['#8f7350','#7d6343','#9a7d58','#857049'][j%4]);
  for(const x of [0,2]) for(const z of [10.5,13.4,16.5,19.8]) {
    b.add('beam',round([v([x,-3,z]),v([x,.66,z])],.128,8,true),'#5f4a31');
    solids.push(solid(x,-3,z,.26,3.66,.26));
    for(let i=0;i<4;i++) b.add('rope',new THREE.TorusGeometry(.14,.022,5,11).rotateX(Math.PI/2).translate(x,.42+i*.04,z));
  }
  coil(b,.53,.09,16.58);
  for(const x of [-7.84,-4.05]) {
    b.add('beam',round([v([x,-.13,10]),v([x,1.66,10])],.059,7,true),'#785c3a');
    solids.push(solid(x,0,10,.13,1.66,.13));
  }
  net(b,-7.84,1.46,10,3.79,1.16,phone); net(b,-10.9,1.18,9.0,1.9,.9,phone); heap(b,-3.0,0,8.9,.62,5,phone); heap(b,.45,.09,18.2,.5,9,phone); catchOf(b,1.72,.09,11.6,.27,phone?12:22,4); catchOf(b,-8.55,.0,10.35,.30,phone?14:26,7);
  for(const x of [-10.9,-9.0]) { b.add('beam',round([v([x,-.13,9]),v([x+.02,1.36,9])],.05,7,true),'#785c3a'); solids.push(solid(x,0,9,.11,1.36,.11)); } solids.push(solid(-9.95,0,9,1.9,1.1,.05),solid(-3.0,0,8.9,1.0,.5,.9));
  solids.push(solid(-5.945,0,10,3.8,1.47,.05));
  coil(b,-7.48,0,9.33);
  const boats=BOATS.map(({x,z,yaw,rig},i)=>{
    const boat=fishingBoat(stuffs,rig,phone,i<2); boat.position.set(x,SEA,z); boat.rotation.y=yaw;
    if(i<2) {
      const to=boat.localToWorld(v([i?-4.1:4.1,i?1:1.2,0]));
      rope(b,[i?2:0,.49,i?16.5:19.8],to.toArray(),.38,.026);
    }
    return boat;
  });
  // other little boats (Mark 4:36), far off: one shape, lent to each
  const far=[] as THREE.Group[], form=fishingBoat(stuffs,true,true,false), AWAY: [number,number,number,boolean][]=[[62,118,.4,false],[-88,150,2.7,false],[150,310,-.3,false],[-46,128,-.35,true],[22,176,-.9,true]];
  for(const [x,z,yaw,late] of phone?AWAY.filter((_,i)=>i!==2):AWAY) { const o=form.clone(); o.name='Another little boat (Mark 4:36)'; o.position.set(x,SEA,z); o.rotation.y=yaw; o.userData={...o.userData,late,yaw}; far.push(o); }
  return { pier:b.join('Landing and nets',stuffs), boats, far, solids };
}
