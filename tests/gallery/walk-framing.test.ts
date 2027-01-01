import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWalks } from './fixtures/walk-builders.ts';
import * as THREE from 'three';
const { SUBJECTS, corners, subjectBox, framedStop, installTourFraming, clearDolly, CAMERA_CLEARANCE, MAX_RETREAT_CUBITS } = await import('../../src/walk/tour-framing.ts');
const { TOUR, Tour } = await import('../../src/walk/tour.ts');
const { TEMPLE_TOUR } = await import('../../src/walk/temple-tour.ts');
const { ARK_TOUR } = await import('../../src/walk/ark-tour.ts');
const { PALACE_TOUR } = await import('../../src/walk/palace-tour.ts');
const { NEHEMIAH_TOUR } = await import('../../src/walk/nehemiah-tour.ts');
const { JERICHO_TOUR } = await import('../../src/walk/jericho-tour.ts');
const { BABYLON_TOUR } = await import('../../src/walk/babylon-tour.ts');
const { SINAI_TOUR } = await import('../../src/walk/sinai-tour.ts');
const { CROSSING_TOUR } = await import('../../src/walk/crossing-tour.ts');
const { CROSSING_SUBJECTS, CROSSING_PHONE, CROSSING_WIDE } = await import('../../src/walk/crossing-views.ts');
(await import('../../src/walk/tour-framing.ts')).bringFraming('crossing', CROSSING_SUBJECTS, CROSSING_PHONE, CROSSING_WIDE);
const { BABYLON_SUBJECTS, BABYLON_PHONE, BABYLON_WIDE } = await import('../../src/walk/babylon-views.ts');
(await import('../../src/walk/tour-framing.ts')).bringFraming('babylon', BABYLON_SUBJECTS, BABYLON_PHONE, BABYLON_WIDE);
const { VOYAGE_TOUR } = await import('../../src/walk/voyage-tour.ts');
const { VOYAGE_SUBJECTS, VOYAGE_PHONE, VOYAGE_WIDE } = await import('../../src/walk/voyage-views.ts');
(await import('../../src/walk/tour-framing.ts')).bringFraming('voyage', VOYAGE_SUBJECTS, VOYAGE_PHONE, VOYAGE_WIDE);
const tours={babylon:BABYLON_TOUR,voyage:VOYAGE_TOUR,crossing:CROSSING_TOUR,sinai:SINAI_TOUR,tabernacle:TOUR,temple:TEMPLE_TOUR,ark:ARK_TOUR,palace:PALACE_TOUR,nehemiah:NEHEMIAH_TOUR,jericho:JERICHO_TOUR};
const walks=await buildWalks();
const viewports=[[390,844],[1440,900],[375,812],[768,1024]];
for(const [walk,stops] of Object.entries(tours)) test(`${walk}: subjects fill at least 35% at the reader's actual FOV, with bounded collision-safe framing`,()=>{
  assert.equal(SUBJECTS[walk].length,stops.length);
  for(const [width,height] of viewports) for(const cubit of [.4,.445,.6]) for(const [i,stop] of stops.entries()) {
    const solids=walks[walk].colliders.map(b=>new THREE.Box3(b.min.clone().multiplyScalar(cubit/.445),b.max.clone().multiplyScalar(cubit/.445)));
    const bounds=subjectBox(walk,i,stop,width/height),camera=new THREE.PerspectiveCamera(50,width/height,.04,10000), tour=new Tour(cubit,stops);
    installTourFraming(tour,camera,walk,stops,()=>cubit,()=>solids);
    const pose=tour.goTo(i);camera.position.set(pose.x,pose.y,pose.z);camera.quaternion.setFromEuler(new THREE.Euler(pose.pitch,pose.yaw,0,'YXZ'));camera.updateMatrixWorld(true);
    const projected=corners(bounds).map(c=>c.multiplyScalar(cubit).project(camera)),ys=projected.map(p=>p.y);
    const visibleHeight=(Math.min(1,Math.max(...ys))-Math.max(-1,Math.min(...ys)))/2;
    assert.ok(visibleHeight>=.35-1e-6,`${walk} ${i} ${width}x${height} c=${cubit}: height=${visibleHeight}`);
    if (walk==='temple' && i===10 && width<height) assert.ok(camera.fov>=24 && camera.fov<=96);
    else assert.ok(camera.fov>=24&&camera.fov<=78);
    const centre=bounds.getCenter(new THREE.Vector3()).multiplyScalar(cubit),screen=centre.clone().project(camera);
    assert.ok(Math.abs(screen.x)<1e-5&&Math.abs(screen.y)<1e-5&&screen.z>-1&&screen.z<1,'subject centre is visible, ahead of the camera');
    assert.ok(!solids.some(b=>b.clone().expandByScalar(CAMERA_CLEARANCE-.001).containsPoint(camera.position)),`${walk} ${i}: solid at ${camera.position.toArray()}`);
    const authored=framedStop(walk,i,stop,width/height),origin=new THREE.Vector3(authored.x*cubit,authored.y===undefined?1.65:authored.y*cubit,authored.z*cubit);
    const retreat=camera.position.clone().sub(origin).dot(origin.clone().sub(centre).setY(0).normalize());
    assert.ok(retreat<=MAX_RETREAT_CUBITS*cubit+.4,`${walk} ${i}: retreat=${retreat/cubit}`);
    tour.pause();assert.deepEqual(tour.update(0),pose,'paused stop uses the same framed pose');
    const fittedFov=camera.fov;tour.update(0);assert.equal(camera.fov,fittedFov,'cached framing restores its FOV');
    camera.aspect=height/width;camera.updateProjectionMatrix();const resized=tour.update(0)!;
    assert.deepEqual(resized,tour.poseOf(stop),'resize refreshes a paused framing');
  }
});
test('explicit camera override bypasses automatic subject framing',()=>{
  const tour=new Tour(.445,ARK_TOUR),camera=new THREE.PerspectiveCamera(50,.5);
  installTourFraming(tour,camera,'ark',ARK_TOUR,()=>.445,()=>walks.ark.colliders);
  const stop={...ARK_TOUR[0]!,x:500};assert.equal(tour.poseOf(stop).x,500*.445);
  tour.goTo(0);tour.pause();tour.hold(stop);assert.equal(tour.update(0)!.x,500*.445);
  tour.goTo(1);assert.deepEqual(tour.update(0),tour.poseOf(ARK_TOUR[1]!));
});
test('a dolly cannot tunnel through a wall even when its destination is outside every solid',()=>{
  const wall=new THREE.Box3(new THREE.Vector3(-2,-2,2),new THREE.Vector3(2,2,2.1));
  const origin=new THREE.Vector3(),end=new THREE.Vector3(0,0,10);
  const result=clearDolly(origin,end,[wall]);
  assert.ok(result.z<2-CAMERA_CLEARANCE&&result.z>1.6);
  assert.deepEqual(clearDolly(origin,end,[]),end);
});
test('oracle and palace stops stay in their own rooms in portrait and landscape',()=>{
  for(const aspect of [390/844,1440/900]) {
    const pose=(walk,index)=>{const stops=tours[walk],tour=new Tour(.445,stops),camera=new THREE.PerspectiveCamera(50,aspect);installTourFraming(tour,camera,walk,stops,()=>.445,()=>walks[walk].colliders);return tour.poseOf(stops[index]);};
    assert.ok(pose('temple',9).x>-10*.445,'veil stop remains outside the oracle');
    assert.ok(pose('temple',10).x<-10*.445&&pose('temple',10).x>-30*.445,'ark stop is inside the oracle');
    assert.ok(pose('palace',9).z>8.2*.445&&pose('palace',9).z<42.4*.445,'throne stop stays in its lit zone');
    assert.ok(pose('palace',12).z>100*.445,'terrace stop stays outside by the north stair');
  }
  const eastern=walks.nehemiah.works.crowds.dedication.specs.filter(s=>s.x>186&&s.x<192&&s.z>=308&&s.z<=330);
  assert.equal(eastern.length,18,'eastern dedication procession survives the camera-clearance filter');
});
// Round 6 N1: a pose 'passed' the contrast gate while the camera stood in the door screen (phone tabernacle 7), because cloth has
// contrast. A ray from every interior stop's camera to the subject centre must meet no surface (cloth included, both faces) in its first
// 60 %, at both aspects, and the camera itself must keep a cubit clear of every surface.
const inside={tabernacle:[7,8,9,10,11],temple:[6,7,8,9,10]};
test('interior stops: nothing (cloth included) stands between the camera and the subject centre in the first 60 % of the ray',()=>{
  const raycaster=new THREE.Raycaster();
  for(const walk of ['tabernacle','temple']) {
    const stops=tours[walk],root=walks[walk].group,saved=[];
    root.updateMatrixWorld(true);
    root.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){saved.push([m,m.side]);m.side=THREE.DoubleSide;}});
    const cubit=.445;
    for(const aspect of [375/812,1440/900,768/1024]) for(const i of inside[walk]) {
      const camera=new THREE.PerspectiveCamera(50,aspect,.04,10000),tour=new Tour(cubit,stops);
      const solids=walks[walk].colliders;
      installTourFraming(tour,camera,walk,stops,()=>cubit,()=>solids);
      const pose=tour.poseOf(stops[i]),from=new THREE.Vector3(pose.x,pose.y,pose.z);
      const centre=subjectBox(walk,i,stops[i]).getCenter(new THREE.Vector3()).multiplyScalar(cubit);
      const total=from.distanceTo(centre);
      raycaster.set(from,centre.clone().sub(from).normalize());raycaster.near=0;raycaster.far=total*.6;
      const hits=raycaster.intersectObject(root,true).filter(h=>h.object.visible);
      assert.equal(hits.length,0,`${walk} ${i} aspect ${aspect.toFixed(2)}: camera ${from.toArray().map(v=>(v/cubit).toFixed(1))} meets ${hits[0]?.object.name||hits[0]?.object.parent?.name||'a mesh'} (material ${hits[0]?.object.material?.name}) at ${(hits[0]?.distance/cubit).toFixed(1)} cubits of ${(total/cubit).toFixed(1)}`);
    }
    for(const [m,side] of saved)m.side=side;
  }
});
export { tours };

test('phone oracle pose contains every placed body vertex and both inner tips', async () => {
  const {execFileSync}=await import('node:child_process');
  for (const [width,height] of [[375,812],[390,844],[768,1024]]) {
    const data=JSON.parse(execFileSync(process.execPath,['scripts/walk-figure-mask.mjs','temple',String(width),String(height),'--bounds'],
      {encoding:'utf8',stdio:['ignore','pipe','pipe']}));
    assert.ok(data.eye<=4.5+1e-6);
    assert.equal(data.bounds.length,2);
    for(const b of data.bounds) {
      assert.ok(b.count>5000);
      assert.ok(Math.abs(b.sole-.15)<=.005);
      assert.ok(b.min[2]>-1 && b.max[2]<1);
      assert.ok([...b.min.slice(0,2),...b.max.slice(0,2)].every(v=>Math.abs(v)<=.97),JSON.stringify(b));
    }
  }
});

test('capture midpoint follows the guided route around its via and a held yaw survives subsequent ticks',()=>{
  const [a,b]=ARK_TOUR;
  const stops=[{...a,x:0,z:0},{...b,x:10,z:10,cut:false,via:[{x:0,z:10}]}];
  const tour=new Tour(1,stops), mid=tour.pathMidpoint(0);
  assert.deepEqual([mid.x,mid.z],[0,10]);
  assert.deepEqual(tour.pathMidpoint(1),mid);  // final stop uses its only adjoining segment
  tour.goTo(0); tour.pause(); mid.yaw+=35*Math.PI/180; tour.hold(stops[0],mid);
  assert.deepEqual(tour.update(.1),mid);
});

// Round 6 B5 K5: the figure-mask script and the tour page must settle on one camera. The phone masks were misregistered (about 0.73 of the
// page's scale) because the page's field of view was overwritten after the frame was set; the script now calls the same settledCamera().
test('walk-figure-mask.mjs projects the tour\'s own settled camera (temple 10, tabernacle 11, 440 x 956)',async()=>{
  const {execFileSync}=await import('node:child_process');
  const [width,height]=[440,956],aspect=width/height,cubit=.445;
  const pageCamera=(walk,index,a)=>{
    const stops=tours[walk],camera=new THREE.PerspectiveCamera(50,a,.04,10000),tour=new Tour(cubit,stops);
    installTourFraming(tour,camera,walk,stops,()=>cubit,()=>walks[walk].colliders);
    const pose=tour.goTo(index);
    camera.position.set(pose.x,pose.y,pose.z);camera.quaternion.setFromEuler(new THREE.Euler(pose.pitch,pose.yaw,0,'YXZ'));
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return camera;
  };
  const near=(a,b,tag)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<=1e-4,`${tag}[${i}]: ${v} vs ${b[i]}`));
  for(const [walk,index] of [['temple',10],['tabernacle',11]]) {
    const mask=JSON.parse(execFileSync(process.execPath,['scripts/walk-figure-mask.mjs',walk,String(width),String(height),'--camera',`--stop=${index}`],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
    const page=pageCamera(walk,index,aspect);
    near(mask.position,page.position.toArray(),`${walk} ${index} position`);
    near(mask.quaternion,page.quaternion.toArray(),`${walk} ${index} quaternion`);
    near([mask.fov,mask.aspect],[page.fov,page.aspect],`${walk} ${index} fov, aspect`);
    near(mask.projection,page.projectionMatrix.toArray(),`${walk} ${index} projection`);
    // Sensitivity: the comparison above must notice a portrait aspect that is out by 0.002 (the 440 x 956 against 375 x 812 mix-up was 0.0015).
    const off=pageCamera(walk,index,aspect+.002).projectionMatrix.toArray();
    assert.ok(mask.projection.some((v,i)=>Math.abs(v-off[i])>1e-4),`${walk} ${index}: a 0.002 aspect error must show`);
  }
});
