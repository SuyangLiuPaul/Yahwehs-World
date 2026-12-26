// GPU-free before/after scan. `before` is a read-only git object, never a checkout or reset.
// Usage: node scripts/audit-walk-framing.mjs <before-commit>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import '../tests/gallery/fixtures/walk-builders.ts';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const before=process.argv[2]??'HEAD';
const {ANIMAL_KINDS,PACK_KINDS,PACK_URL}=await import('../src/walk/ark-animals-data.ts');
const {nehemiahPlan,ringS}=await import('../src/walk/nehemiah.ts');
function original(path,names) {
  const text=execFileSync('git',['show',`${before}:src/walk/${path}`],{encoding:'utf8'});
  const js=stripTypeScriptTypes(text,{mode:'transform'}).replace(/^import .*;\s*$/gm,'').replace(/export /g,'');
  return new Function('THREE','GLTFLoader','MeshoptDecoder','mergeGeometries','ANIMAL_KINDS','PACK_KINDS','PACK_URL','nehemiahPlan','ringS',js+`;return {${names}};`)(THREE,GLTFLoader,MeshoptDecoder,mergeGeometries,ANIMAL_KINDS,PACK_KINDS,PACK_URL,nehemiahPlan,ringS);
}
const {Tour:OldTour,TOUR:oldTab}=original('tour.ts','Tour,TOUR');
const oldTours={tabernacle:oldTab,temple:original('temple-tour.ts','TEMPLE_TOUR').TEMPLE_TOUR,ark:original('ark-tour.ts','ARK_TOUR').ARK_TOUR,palace:original('palace-tour.ts','PALACE_TOUR').PALACE_TOUR,nehemiah:original('nehemiah-tour.ts','NEHEMIAH_TOUR').NEHEMIAH_TOUR};
const {TOUR}=await import('../src/walk/tour.ts');const {TEMPLE_TOUR}=await import('../src/walk/temple-tour.ts');const {ARK_TOUR}=await import('../src/walk/ark-tour.ts');const {PALACE_TOUR}=await import('../src/walk/palace-tour.ts');const {NEHEMIAH_TOUR}=await import('../src/walk/nehemiah-tour.ts');
const tours={tabernacle:TOUR,temple:TEMPLE_TOUR,ark:ARK_TOUR,palace:PALACE_TOUR,nehemiah:NEHEMIAH_TOUR};
const {subjectBox,corners,frameCamera,framedStop,tourFov}=await import('../src/walk/tour-framing.ts');
const {buildArk}=await import('../src/walk/ark.ts');const {packFromGltf,buildArkAnimals}=await import('../src/walk/ark-animals.ts');
const {viewPopulation}=await import('../tests/gallery/fixtures/ark-visibility.ts');
const ark=buildArk(.445);await ark.ready;
const bytes=readFileSync(new URL('../public/models/ark-animals.glb',import.meta.url));
const pack=packFromGltf(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),''));
const oldAnimals=original('ark-animals.ts','buildArkAnimals').buildArkAnimals;
const oldCam=(walk,i,aspect)=>{
  const stop=oldTours[walk][i],pose=new OldTour(.445,oldTours[walk]).poseOf(stop);
  const indoors=walk==='tabernacle'?i>=7:walk==='temple'?i>=6&&i<=10:walk==='ark'?i>=3&&i<=13:walk==='palace'?i>=3&&i<=10:false;
  const fov=aspect<1?Math.min(78,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(indoors?46:44)/2)/aspect))):indoors?56:50;
  const camera=new THREE.PerspectiveCamera(fov,aspect,.04,10000);
  camera.position.set(pose.x,pose.y,pose.z);camera.quaternion.setFromEuler(new THREE.Euler(pose.pitch,pose.yaw,0,'YXZ'));camera.updateMatrixWorld(true);return camera;
};
const nextCam=(walk,i,aspect)=>frameCamera(framedStop(walk,i,tours[walk][i],aspect),subjectBox(walk,i,tours[walk][i]),.445,aspect,tourFov(aspect,walk,i));
const outside=(camera,box)=>corners(box).some(p=>{p.multiplyScalar(.445).project(camera);return Math.abs(p.x)>1||Math.abs(p.y)>1||p.z< -1||p.z>1;});
const result={beforeCommit:before,framing:{},ark:{}};
for(const [w,h]of [[390,844],[1440,900],[375,812],[768,1024]]) {
  const aspect=w/h,key=`${w}x${h}`;result.framing[key]={};
  for(const [walk,stops]of Object.entries(tours))result.framing[key][walk]={before:stops.flatMap((_,i)=>outside(oldCam(walk,i,aspect),subjectBox(walk,i,stops[i]))?[i]:[]),after:stops.flatMap((_,i)=>outside(nextCam(walk,i,aspect),subjectBox(walk,i,stops[i]))?[i]:[])};
  const phone=Math.min(w,h)<768;
  const old=oldAnimals(pack,ark.animalSpaces(),{phone:false,drawM:phone?36:55}); // shipped HALVE_SEVENS_ON_PHONE was false
  const next=buildArkAnimals(pack,ark.animalSpaces(),{phone});
  result.ark[key]={before:ARK_TOUR.map((_,i)=>viewPopulation(old,oldCam('ark',i,aspect))),after:ARK_TOUR.map((_,i)=>viewPopulation(next,nextCam('ark',i,aspect)))};
}
console.log(JSON.stringify(result,null,2));
