// The shore at Capernaum: trodden earth between the houses, grass and dark boulders beyond them, a stony beach of basalt cobbles, reeds in the
// shallows, date palms, olives and figs. The plants are of kinds that grow by this lake; where each stands is illustration.
import * as THREE from 'three';
import type { shipStuffs } from './voyage-kit.ts';
import { N, rnd } from './voyage-plan.ts';
import { beach, ground, solid, VILLAGERS } from './capernaum-plan.ts';
import { buildHills, land as country } from './capernaum-hills.ts';
import { type Copy, scatter, stoneForm } from './sinai-kit.ts';
import { libraryMaterial } from './library/materials.ts';

const ss = THREE.MathUtils.smoothstep;
/** reeds bend a little in the wind off the water */
export const WIND = { value: 0 };
export const PALMS = [[-14,9,5.2],[12,8,6.5],[-16,-3,5.9],[8,-4,5.3],[-5,-15,6.4],[-23,6,6],[18,5,5.3],[25,-4,5.9],[33,4,6],[7,-20,6.4],[-23,-14,6],[-35,4,5],[25,-18,6],[-11,-23,5],[-32,-24,6],[33,-16,4.8],[-29,-34,6],[1,-29,5.4]] as const;
/** every olive, thorn and fig: x, z, kind, size, seed. The list stands here because each trunk must also stop a walker. */
export function groveOf(phone: boolean) {
  const out: [number, number, 'olive' | 'thorn' | 'fig', number, number][] = [];
  for(let i=0;out.length<(phone?30:64)&&i<900;i++){ const x=rnd(i,31)*230-115,z=-30-rnd(i,32)*95; if(Math.hypot(x+13,z+49)<15||Math.abs(x+2)<17&&z>-66||PALMS.some(p=>Math.hypot(p[0]-x,p[1]-z)<4)) continue; out.push([x,z,i%7===0?'thorn':'olive',.55+.35*rnd(i,33),i]); }
  for(const [x,z,s] of [[-24.5,11,.6],[30,8.6,.62],[-38,-3,.75],[40,-6,.8],[-41,7,.7],[39,9,.6]] as const) out.push([x,z,'fig',s,Math.round(x*3+500)]);
  return out;
}
export const green = (x: number, z: number) => ss(Math.max(Math.abs(x)-31,-z-22,(z-5)*.9*ss(Math.abs(x),15,22))+N(x*.13,z*.13)*7,0,7);

export function buildLand(_stuffs: ReturnType<typeof shipStuffs>, phone: boolean) {
  const land = new THREE.Group(), solids: THREE.Box3[] = []; land.name = 'The shore and the hills';
  // Finer rows beside the water, and the far edge lies under the hills.
  const axis = (k: number) => k > 56 ? 56+(k-56)**1.68 : k < -56 ? -56-(-56-k)**1.68 : k;
  const xs: number[] = [], zs: number[] = []; for (let k=-72;k<=72;k+=phone?1:.75) xs.push(axis(k)); for (let k=-75;k<8;k++) zs.push(axis(k)); for (let z=8;z<=56;z+=z<18?.5:z<32?1:3) zs.push(z);
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), path = new THREE.Color('#d6c9b0'), yardC = new THREE.Color('#b3a088'), grass = new THREE.Color('#8f9a4a'), dry = new THREE.Color('#b8a566'), shore = new THREE.Color('#9c8f7c');
  xs.forEach((x,i)=>zs.forEach((z,j)=>{
    const y=country(x,z), trail=Math.min(Math.abs(z-5.6),Math.abs(x-6.5),Math.abs(x+6.2),Math.abs(z+13.2)), n=N(x*.13,z*.13)*.8+N(x*1.3,z*1.3)*.26, g=green(x,z);
    c.copy(yardC).lerp(path,Math.max(0,1-trail*.45)*.85).lerp(grass.clone().lerp(dry,ss(N(x*.05,z*.05,61)+n*.3,-.2,.5)),g*.88).lerp(shore,ss(z-beach(x),-1.5,1)*.7*(1-g*.5)).multiplyScalar(.98+n*.30);
    pos.push(x,y,z); col.push(c.r,c.g,c.b); if(i&&j){ const r=zs.length,a=(i-1)*r+j-1; idx.push(a,a+1,a+r,a+1,a+r+1,a+r); }
  }));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  const soil=libraryMaterial('desert-ground',{tile:3.1,albedo:'#ab9a82',roughness:[.9,1],normalScale:.85,name:'Earth and sand'}); soil.vertexColors=true; soil.userData.noWear=true;
  soil.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 earthP;').replace('#include <begin_vertex>','#include <begin_vertex>\nearthP=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 earthP; float eWet=0.; float eh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.y); } float en(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(eh(i),eh(i+vec2(1,0)),f.x),mix(eh(i+vec2(0,1)),eh(i+1.),f.x),f.y); }')
      .replace('#include <color_fragment>',`#include <color_fragment>
      { vec2 e=earthP.xz; float a=en(e*1.1+3.),b=en(e*4.7+9.),fp=length(fwidth(e)),near=smoothstep(.12,.01,fp);
        diffuseColor.rgb*=.84+.20*a+.14*b; float grit=eh(floor(e*120.)); diffuseColor.rgb*=1.+.22*(grit-.5)*smoothstep(.012,.003,fp);
        // small stones trodden into the earth
        vec2 q=e*9.,i=floor(q),f=fract(q)-.5; vec2 o=vec2(eh(i),eh(i+7.))-.5; float r=.10+.20*eh(i+13.),st=smoothstep(r,r*.7,length((f-o*.5)*vec2(1.,1.3)))*step(.62,eh(i+21.)*.6+.5*a)*near; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.115,.10)*(.7+.9*eh(i+5.)),.75*st);
        // where the lake has wetted it
        eWet=smoothstep(-.24,-.46,earthP.y+.14*(a-.5)); diffuseColor.rgb*=1.-.52*eWet; }`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.34,eWet);');
  }; soil.customProgramCacheKey=()=>'capernaum-soil';
  const earth=new THREE.Mesh(g,soil); earth.name='The ground at Capernaum'; earth.receiveShadow=true; earth.userData={noCast:true,dynamic:true,bakeIgnore:true,noLightmap:true}; land.add(earth,buildHills(phone));

  for(const [x,z,h] of PALMS) solids.push(solid(x,ground(x,z)-.2,z,.6,h+.2,.54));
  for(const [x,z,,k] of groveOf(phone)) if(Math.abs(x)<50&&z>-52) solids.push(solid(x,country(x,z)-.4,z,.85*k,3.4,.85*k));

  // stones of the beach and boulders in the grass: lake basalt, dark, and rounded where the water works on them
  const stone=new THREE.MeshStandardMaterial({name:'Basalt cobbles',color:0xffffff,roughness:.86}); stone.userData.noWear=true; const list: Copy[]=[], rocks: Copy[]=[], M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3();
  const copy=(x: number,y: number,z: number,s: number,i: number,tone: number,flat: number,cell: number): Copy=>({m:M.compose(P.set(x,y,z),Q.setFromEuler(E.set(.5*(rnd(i,41)-.5),rnd(i,42)*6.283,.5*(rnd(i,43)-.5))),S.set(s*(.8+.5*rnd(i,44)),s*flat*(.75+.4*rnd(i,45)),s)).clone(),c:new THREE.Color().setRGB(tone*1.04,tone,tone*.95),cell});
  const walked=(x: number,z: number)=>Math.abs(x-1)<1.5&&z>9.4||x>-9.4&&x<-3.4&&z<12.4||VILLAGERS.some(q=>Math.hypot(q[0]-x,q[1]-z)<.7);
  for(let i=0,n=0;n<(phone?760:2300)&&i<9000;i++){ const k=rnd(i,51),x=(k<.72?rnd(i,52)*44-22:rnd(i,52)*130-65),d=-1.0+5.2*rnd(i,53)**.8,z=beach(x)+d,s=.045+.20*rnd(i,54)**3.2*(d>1?1.25:.8); if(walked(x,z)&&(s>.07||rnd(i,55)>.3)) continue; n++; const wet=d>1.0?.55:1; list.push(copy(x,ground(x,z)+s*.10,z,s*1.5,i,(.095+.11*rnd(i,56))*wet,.58,Math.floor(x/22))); }
  for(let i=0,n=0;n<(phone?26:60)&&i<600;i++){ const x=(rnd(i,57)<.5?-1:1)*(15+34*rnd(i,58)),z=beach(x)+.4+4.5*rnd(i,59),s=.45+.75*rnd(i,60)**2; if(Math.hypot(x+15,z-17)<1) continue; n++; rocks.push(copy(x,ground(x,z)+.02,z,s,i+900,.10+.05*rnd(i,61),.66,Math.floor(x/30))); solids.push(solid(x,ground(x,z)-.3,z,s*1.0,s*.66+.5,s*1.0)); }
  for(let i=0,n=0;n<(phone?150:420)&&i<4000;i++){ const x=rnd(i,62)*220-110,z=-24-rnd(i,63)*110; if(Math.abs(x)<33&&z>-30||Math.hypot(x+13,z+49)<7) continue; n++; const s=.3+1.3*rnd(i,64)**3; rocks.push(copy(x,country(x,z)+s*.12,z,s,i+1900,.11+.07*rnd(i,65),.7,20+Math.floor(x/60)+9*Math.floor(z/50))); if(Math.abs(x)<49&&z>-51&&s>.45) solids.push(solid(x,country(x,z)-.3,z,s*.95,s*.7+.4,s*.95)); }
  const flags=(o: THREE.Object3D)=>{ o.traverse(q=>{ q.userData.dynamic=true; }); land.add(o); };
  flags(scatter('Cobbles of the beach',phone?[stoneForm(3,.05,1,.15),stoneForm(8,.1,1,.15)]:[stoneForm(3,.05,2,.1),stoneForm(8,.1,2,.1),stoneForm(15,.0,2,.1)],stone,list,{cast:false}));
  flags(scatter('Basalt boulders',[stoneForm(21,.35,phone?2:3,.45),stoneForm(34,.3,phone?2:3,.45),stoneForm(55,.45,phone?2:3,.45)],stone,rocks));

  return { land, solids };
}
