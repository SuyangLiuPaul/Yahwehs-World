// What grows at Capernaum: date palms, olives and figs, reeds in the shallows, grass on the slopes. Loaded after the page, for a small first load.
import * as THREE from 'three';
import { N, rnd } from './voyage-plan.ts';
import { beach, ground } from './capernaum-plan.ts';
import { land as country } from './capernaum-hills.ts';
import { green, groveOf, PALMS, WIND } from './capernaum-land.ts';
import { buildPalms, type PalmSpot } from './jericho-palms.ts';
import { buildTrees, type TreeSpot } from './jerusalem-flora.ts';
import { type Copy, scatter } from './sinai-kit.ts';

/** a clump of reeds: bent stems, long leaves that hang, and a brown plume on the tall ones */
function reedForm(seed: number, phone: boolean): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], stems = phone ? 9 : 17, tone = new THREE.Color();
  const strip = (pts: THREE.Vector3[], wide: (k: number) => number, side: THREE.Vector3, c: string, k0: number) => { const n = pts.length; pts.forEach((p, i) => { const w = wide(i / (n - 1)) / 2; for (const s of [-1, 1]) { pos.push(p.x + side.x * w * s, p.y, p.z + side.z * w * s); tone.set(c).multiplyScalar(k0 * (0.55 + 0.45 * Math.min(1, p.y / 0.9))); col.push(tone.r, tone.g, tone.b); } if (i) { const b = pos.length / 3 - 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }); };
  for (let i = 0; i < stems; i++) {
    const a = rnd(seed + i, 1) * 6.283, r = 0.42 * Math.sqrt(rnd(seed + i, 2)), x = r * Math.cos(a), z = r * Math.sin(a), h = 1.1 + 1.15 * rnd(seed + i, 3), lean = 0.10 + 0.26 * rnd(seed + i, 4), at = (k: number) => new THREE.Vector3(x + Math.cos(a) * lean * k * k * h * 0.6, h * k, z + Math.sin(a) * lean * k * k * h * 0.6), turn = rnd(seed + i, 5) * 3.14, side = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn)), shade = 0.75 + 0.5 * rnd(seed + i, 6);
    strip([0, 0.5, 1].map(at), (k) => 0.020 - 0.008 * k, side, '#98984e', shade);
    for (let l = 0; l < (phone ? 3 : 5); l++) { const k = 0.22 + 0.15 * l, p = at(k), b = turn + l * 2.5, long = 0.42 + 0.34 * rnd(seed + i * 7 + l, 7), dir = new THREE.Vector3(Math.cos(b), 0, Math.sin(b)); strip([0, 0.4, 0.75, 1].map((t) => new THREE.Vector3(p.x + dir.x * long * t, p.y + long * (0.75 * t - 0.72 * t * t), p.z + dir.z * long * t)), (t) => 0.034 * (1 - t ** 2) + 0.003, new THREE.Vector3(-dir.z, 0, dir.x), l % 2 ? '#7d8a3c' : '#9a9c4c', shade); }
    // the plume: a loose brown brush, its threads falling to one side
    if (rnd(seed + i, 8) > 0.45) { const p = at(1), threads = phone ? 5 : 11; for (let l = 0; l < threads; l++) { const b = a + 2.6 * (rnd(seed + i * 9 + l, 15) - 0.5), from = -0.16 * rnd(seed + l, 16), long = 0.15 + 0.13 * rnd(seed + i + l * 3, 17), dir = new THREE.Vector3(Math.cos(b), 0, Math.sin(b)); strip([0, 0.5, 1].map((t) => new THREE.Vector3(p.x + dir.x * 0.085 * t * (1 + t), p.y + from + long * (t - 0.34 * t * t), p.z + dir.z * 0.085 * t * (1 + t))), (t) => (phone ? 0.022 : 0.013) * Math.sin(Math.PI * (0.16 + 0.80 * t)), new THREE.Vector3(-dir.z, 0, dir.x), l % 3 ? '#8f7450' : '#a98c62', shade * (0.8 + 0.4 * rnd(l, 18))); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal!, v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); if (v.y < 0) v.negate(); v.y += 0.8; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g;
}
/** a tuft of grass */
function tuftForm(seed: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = []; for (let i = 0; i < 11; i++) { const a = rnd(seed + i, 11) * 6.283, r = 0.10 * rnd(seed + i, 12), h = 0.16 + 0.22 * rnd(seed + i, 13), o = 0.10 + 0.16 * rnd(seed + i, 14), x = r * Math.cos(a), z = r * Math.sin(a), b = pos.length / 3; pos.push(x - 0.010 * Math.sin(a), -0.03, z + 0.010 * Math.cos(a), x + 0.010 * Math.sin(a), -0.03, z - 0.010 * Math.cos(a), x + o * Math.cos(a), h, z + o * Math.sin(a)); idx.push(b, b + 1, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g;
}

export function plants(phone: boolean): THREE.Group {
  const land=new THREE.Group(); land.name='What grows by the lake';
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3();
  const flags=(o: THREE.Object3D)=>{ o.traverse(q=>{ q.userData.dynamic=true; }); land.add(o); };
  const copy=(x: number,y: number,z: number,s: number,i: number,tone: number,flat: number,cell: number): Copy=>({m:M.compose(P.set(x,y,z),Q.setFromEuler(E.set(.5*(rnd(i,41)-.5),rnd(i,42)*6.283,.5*(rnd(i,43)-.5))),S.set(s*(.8+.5*rnd(i,44)),s*flat*(.75+.4*rnd(i,45)),s)).clone(),c:new THREE.Color().setRGB(tone*1.04,tone,tone*.95),cell});
  const spots: PalmSpot[]=PALMS.map(([x,z,h],i)=>({x,y:ground(x,z),z,scale:h/8.9,seed:i*7+1}));
  const palms=buildPalms(spots,phone); palms.traverse(o=>{ const m=(o as THREE.Mesh).material as THREE.MeshStandardMaterial|undefined; if(m?.name==='Palm frond'){ m.color.set('#dcdc9c'); m.roughness=1; m.envMapIntensity=.55; } }); land.add(palms);
  const grove: TreeSpot[]=groveOf(phone).map(([x,z,species,scale,seed])=>({x,y:country(x,z),z,species,scale,seed}));
  const trees=buildTrees(grove,{phone}); land.add(trees);

  // reeds in clumps, where the shore is shallow and nobody lands a boat
  const reeds: Copy[]=[]; const leaf=new THREE.MeshStandardMaterial({name:'Reeds',color:0xffffff,vertexColors:true,roughness:.85,side:THREE.DoubleSide}); leaf.userData.noWear=true; leaf.defines={USE_TRANSLUCENCY:'',TRANSLUCENCY:'0.25'};
  leaf.onBeforeCompile=s=>{ s.uniforms.uWind=WIND; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;').replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
      { vec2 at=instanceMatrix[3].xz; float k=transformed.y*transformed.y*.045; transformed.x+=k*(sin(uWind*1.3+at.x*.6+at.y*.4)+.4*sin(uWind*3.1+at.x*2.)); transformed.z+=k*.6*cos(uWind*1.1+at.x*.5); }
    #endif`); }; leaf.customProgramCacheKey=()=>'capernaum-reeds';
  for(let i=0,n=0;n<(phone?90:230)&&i<5000;i++){ const x=100*rnd(i,71)-50; if(x>-12.6&&x<13) continue; const d=1.1+4.2*rnd(i,72); if(N(x*.16,d*.3,71)<-.05) continue; const z=beach(x)+d; if(Math.hypot(x+12,z-17)<2.2) continue; n++; const s=.7+.5*rnd(i,73); reeds.push({...copy(x,ground(x,z)-.05,z,s,i+50,1,1,Math.floor(x/25)),m:new THREE.Matrix4().compose(new THREE.Vector3(x,ground(x,z)-.05,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),rnd(i,74)*6.283),new THREE.Vector3(s,s*(.85+.4*rnd(i,75)),s)),c:new THREE.Color().setScalar(.8+.4*rnd(i,76))}); }
  flags(scatter('Reeds',[reedForm(1,phone),reedForm(101,phone),reedForm(201,phone)],leaf,reeds));
  const blades: Copy[]=[]; const sward=new THREE.MeshStandardMaterial({name:'Grass',color:0xffffff,roughness:.9,side:THREE.DoubleSide}); sward.userData.noWear=true;
  for(let i=0,n=0;n<(phone?700:2600)&&i<30000;i++){ const x=rnd(i,81)*116-58,z=rnd(i,82)*74-62, foot=rnd(i,83); const g0=green(x,z); if(z>beach(x)-.3||Math.abs(x-15)<6.6&&Math.abs(z+12)<6.6) continue; if(g0<.35&&!(foot>.93&&Math.min(Math.abs(z-5.6),Math.abs(x-6.5),Math.abs(x+6.2))>1.6&&Math.abs(x)<36)) continue; n++; const s=.7+.9*rnd(i,84),t=rnd(i,85); blades.push({m:new THREE.Matrix4().compose(new THREE.Vector3(x,country(x,z),z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),t*6.283),new THREE.Vector3(s,s,s)),c:new THREE.Color(t<.55?'#7c8a3a':t<.9?'#a39a52':'#8b7f45').multiplyScalar(.55+.4*rnd(i,86)),cell:Math.floor(x/40)*7+Math.floor(z/40)}); }
  flags(scatter('Grass',[tuftForm(1),tuftForm(51),tuftForm(91)],sward,blades,{cast:false}));
  return land;
}
