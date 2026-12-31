import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const {buildArk}=await import('../../src/walk/ark.ts');
const {buildArkAnimals,packFromGltf}=await import('../../src/walk/ark-animals.ts');
const {ANIMAL_KINDS}=await import('../../src/walk/ark-animals-data.ts');
const {ARK_TOUR}=await import('../../src/walk/ark-tour.ts');
const {frameCamera,subjectBox,tourFov,framedStop}=await import('../../src/walk/tour-framing.ts');
const C=.445;
const ark=buildArk(C);await ark.ready;
const bytes=readFileSync(new URL('../../public/models/ark-animals.glb',import.meta.url));
// parseAsync bypasses the fixture's network stub, retaining the actual shipped quantized vertices.
const pack=packFromGltf(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),''));
const {viewPopulation}=await import('./fixtures/ark-visibility.ts');

for(const phone of [false,true]) test(`ark: every stop has varied animals in its actual ${phone?'portrait':'desktop'} frustum`,()=>{
  const animals=buildArkAnimals(pack,ark.animalSpaces(),{phone});const scan=[];
  for(const [i,stop] of ARK_TOUR.entries()) {
    const camera=frameCamera(framedStop('ark',i,stop,phone?390/844:1440/900),subjectBox('ark',i,stop,phone?390/844:1440/900),C,phone?390/844:1440/900,tourFov(phone?390/844:1440/900,'ark',i),ark.colliders);
    scan.push(viewPopulation(animals,camera));

  }
  console.log('ARK_VIEW_SCAN',phone?'phone':'desktop',JSON.stringify(scan));
  for(const [i,row] of scan.entries()) {
    if(i===13)continue;   // the stop looks up into the open hatch (W11; desktop too since 12-31): the pens round it hold only the provisions, no animal within 20 cubits. Its own check is below.
    assert.ok(row.kinds>=3,`stop ${i}: ${row.kinds} distinct kinds (need 3)`);assert.ok(row.animals>=8,`stop ${i}: ${row.animals} animals (need 8)`);}
});

for(const phone of [false,true]) test(`ark: the window stop shows the open hatch, near and in the middle of a ${phone?'portrait':'desktop'} frame`,()=>{
  const aspect=phone?390/844:1440/900,stop=framedStop('ark',13,ARK_TOUR[13]!,aspect);
  const camera=frameCamera(stop,subjectBox('ark',13,stop,aspect),C,aspect,tourFov(aspect,'ark',13),ark.colliders);camera.updateMatrixWorld();
  const hatch=new THREE.Vector3(40*C,27.3*C,-9.2*C),eye=camera.getWorldPosition(new THREE.Vector3());
  assert.ok(eye.distanceTo(hatch)<20*C,`${(eye.distanceTo(hatch)/C).toFixed(1)} cubits off`);
  const seen=hatch.clone().project(camera);assert.ok(Math.abs(seen.x)<.35&&Math.abs(seen.y)<.35&&seen.z<1,`${seen.x},${seen.y}`);
});

test('actual ark pens retain every catalogue count on both tiers, with the centre passage and stairs clear',()=>{
  for(const phone of [false,true]) {
    const animals=buildArkAnimals(pack,ark.animalSpaces(),{phone});
    for(const kind of ANIMAL_KINDS) {
      const mesh=animals.group.children.find(m=>m.userData.animalKind===kind.id);
      const count=kind.id==='ox'?14:kind.id==='camel'?2:kind.legacy?animals.legacy.filter(p=>p.id===kind.id).length:mesh?.count??0;
      assert.equal(count,kind.count,`${phone?'phone':'desktop'} ${kind.id}`);
      if(!mesh||kind.deck==='yard')continue;
      for(let i=0;i<mesh.count;i++) {
        const matrix=new THREE.Matrix4();mesh.getMatrixAt(i,matrix);const box=mesh.geometry.boundingBox.clone().applyMatrix4(matrix);
        assert.ok(box.min.z>.8||box.max.z<-.8,`${kind.id}: central walking lane`);
        const deck=kind.deck,overRamp=deck===0?box.max.x>117.2*C:box.min.x<-117.2*C;
        assert.ok(!overRamp||box.min.z>3.4*C||box.max.z<-3.4*C,`${kind.id}: stair opening`);
      }
    }
  }
});

// ── the stalls: animals or provisions in every stall the camera sees; nobody in the walkway; a pair shares its stall ──────────
const spaces=ark.animalSpaces();
const PEN_HALF=1.11;
const slotOf=(pens,x,y,z)=>pens.find(p=>Math.abs(x-p.cx)<=PEN_HALF+.1&&Math.sign(z)===p.side&&Math.abs(y-p.y)<2.2);
const footprint=(p)=>new THREE.Box3(new THREE.Vector3(p.cx-PEN_HALF,p.y,Math.min(p.frontZ,p.backZ)),new THREE.Vector3(p.cx+PEN_HALF,p.y+2.2,Math.max(p.frontZ,p.backZ)));

for(const phone of [false,true]) test(`ark: at least 70% of the stalls in each stop's ${phone?'portrait':'desktop'} view hold animals or provisions`,()=>{
  const animals=buildArkAnimals(pack,ark.animalSpaces(),{phone});
  const aspect=phone?390/844:1440/900;
  const holds=(p)=>{const box=footprint(p);const k=`${p.deck}:${p.side}:${p.k}`;const use=animals.penUse.get(k);
    if(use==='other')return true;
    if(use==='animals')return animals.items.some(it=>box.containsPoint(new THREE.Vector3(it.x,it.y+.3,it.z)))||animals.legacy.some(it=>box.containsPoint(new THREE.Vector3(it.x,it.y+.1,it.z)));
    if(use==='stores')return animals.props.some(it=>['bales','sacks','jars','trough'].includes(it.shape)&&box.containsPoint(new THREE.Vector3(it.x,it.y+.1,it.z)));
    return false;};
  const report=[];
  for(const [i,stop] of ARK_TOUR.entries()) {
    if(stop.x===undefined||Math.abs(stop.x)>150||Math.abs(stop.z)>24.4||stop.cut)continue;   // interior stops
    const camera=frameCamera(framedStop('ark',i,stop,aspect),subjectBox('ark',i,stop,aspect),C,aspect,tourFov(aspect,'ark',i),ark.colliders);
    const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const floor=Math.min(2,Math.floor((camera.position.y/C+3)/10));
    const seen=spaces.pens.filter(p=>p.deck===floor&&frustum.intersectsBox(footprint(p)));
    const full=seen.filter(holds).length;
    report.push([i,seen.length,full]);
    assert.ok(seen.length===0||full/seen.length>=.7,`stop ${i}: ${full} of ${seen.length} stalls in view hold animals or stores`);
    if([7,9,10].includes(i)) {
      const nearest=[...seen].sort((a,b)=>footprint(a).distanceToPoint(camera.position)-footprint(b).distanceToPoint(camera.position)).slice(0,4);
      assert.equal(nearest.length,4,`stop ${i}: four nearby stalls in frame`);
      assert.ok(nearest.every(holds),`stop ${i}: each of the four nearest stalls holds animals or provisions`);
    }
  }
  console.log('ARK_STALL_SCAN',phone?'phone':'desktop',JSON.stringify(report));
});

test('ark: no animal stands in the walkway, on either tier',()=>{
  for(const phone of [false,true]) {
    const animals=buildArkAnimals(pack,ark.animalSpaces(),{phone});
    const rail=Math.min(...spaces.pens.map(p=>Math.abs(p.frontZ)));
    for(const it of animals.items) {
      if(it.motion===1)continue;                                   // the gangway, outside the hull
      const mesh=animals.group.children.find(m=>m.userData.animalKind===it.id);
      const half=Math.max(mesh.geometry.boundingBox.max.x-mesh.geometry.boundingBox.min.x,mesh.geometry.boundingBox.max.z-mesh.geometry.boundingBox.min.z)/2;
      assert.ok(Math.abs(it.z)>=rail-0.35,`${it.id} at z ${it.z.toFixed(2)} stands inside the walkway (rails at ${rail.toFixed(2)})`);
      assert.ok(half>0);
    }
  }
});

test('ark: the two of every unclean kind stand in the same stall',()=>{
  const animals=buildArkAnimals(pack,ark.animalSpaces(),{phone:false});
  const stall=new Map();
  for(const it of animals.items) { if(it.motion===1)continue;const p=slotOf(spaces.pens,it.x,it.y,it.z);assert.ok(p,`${it.id} at ${it.x.toFixed(2)},${it.z.toFixed(2)} is in no stall`);
    const list=stall.get(it.id)??[];list.push(`${p.deck}:${p.side}:${p.k}`);stall.set(it.id,list); }
  for(const kind of ANIMAL_KINDS) {
    if(kind.clean||kind.legacy||kind.deck==='yard')continue;
    const where=stall.get(kind.id);assert.equal(where?.length,2,`${kind.id}: ${where?.length} animals`);
    assert.equal(where[0],where[1],`${kind.id}: the pair stands in two stalls (${where})`);
  }
});

// ── can the nave see in? Ray-cast from each interior stop to the body centre of every animal and store in the frustum; stall
// geometry (partitions, rails, gates, posts) is what may block it. ───────────────────────────────────────────────────────────
for(const phone of [false,true]) test(`ark: unoccluded animals and stores in the ${phone?'portrait':'desktop'} view reach 30% at the stairs and 50% elsewhere`,()=>{
  const animals=buildArkAnimals(pack,ark.animalSpaces(),{phone});
  const aspect=phone?390/844:1440/900;
  const occluders=[];
  ark.group.updateMatrixWorld(true);
  // The builder batches whole decks by material. Partition those same triangles into 5 m cells for ray tests;
  // each cell's bounds include its complete triangles (including any reaching outside the cell).
  ark.group.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh)return;
    const geometry=o.geometry,position=geometry.attributes.position,index=geometry.index,cells=new Map();
    const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    for(let i=0;i<(index?.count??position.count);i+=3) {
      const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);
      a.fromBufferAttribute(position,ids[0]);b.fromBufferAttribute(position,ids[1]);c.fromBufferAttribute(position,ids[2]);
      const key=[a.x+b.x+c.x,a.y+b.y+c.y,a.z+b.z+c.z].map(v=>Math.floor(v/15)).join(':');
      const list=cells.get(key)??[];list.push(...ids);cells.set(key,list);
    }
    for(const indices of cells.values()) {
      const cell=new THREE.BufferGeometry();cell.setAttribute('position',position);cell.setIndex(indices);
      // BufferGeometry's bounds use all shared vertices; compute bounds over this cell's index instead.
      const box=new THREE.Box3();for(const i of indices)box.expandByPoint(a.fromBufferAttribute(position,i));
      cell.boundingBox=box;cell.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
      const mesh=new THREE.Mesh(cell,o.material);mesh.matrixWorld.copy(o.matrixWorld);occluders.push(mesh);
    }
  });
  const bounds=occluders.map(mesh=>({mesh,box:mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)}));
  const ray=new THREE.Raycaster();const report=[];
  const targets=[];
  const dims=new Map();for(const m of animals.group.children)if(m.userData.animalKind)dims.set(m.userData.animalKind,m.geometry.boundingBox);
  // an animal is seen when a ray from the eye reaches the middle of its body, or its back, or its head (the stall geometry in front is what may block it)
  for(const it of animals.items){if(it.motion===1)continue;const bb=dims.get(it.id),h=bb.max.y*it.scale;targets.push({p:new THREE.Vector3(it.x,it.y+h*.5,it.z),alt:[-.6,-.3,.3,.6].flatMap(dx=>[h*.9,h*.6].map(hh=>new THREE.Vector3(it.x+dx,it.y+hh,it.z)))});}
  for(const pr of animals.props){if(!['bales','sacks','jars','trough'].includes(pr.shape))continue;targets.push({p:new THREE.Vector3(pr.x,pr.y+.45,pr.z),alt:[-.5,.5].map(dx=>new THREE.Vector3(pr.x+dx,pr.y+.8,pr.z))});}
  for(const [i,stop] of ARK_TOUR.entries()) {
    if(Math.abs(stop.x)>150||Math.abs(stop.z)>24.4||stop.cut)continue;
    const camera=frameCamera(framedStop('ark',i,stop,aspect),subjectBox('ark',i,stop,aspect),C,aspect,tourFov(aspect,'ark',i),ark.colliders);
    const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const floor=Math.min(2,Math.floor((camera.position.y/C+3)/10));
    let seen=0,clear=0;
    for(const t of targets) {
      if(Math.min(2,Math.floor(t.p.y/(10*C)))!==floor)continue;
      if(!frustum.containsPoint(t.p)||t.p.distanceTo(camera.position)>(phone?36:55))continue;
      seen++;
      const see=(p)=>{const dir=p.clone().sub(camera.position),dist=dir.length();ray.set(camera.position,dir.normalize());ray.far=dist-.15;
        const candidates=bounds.filter(({box})=>ray.ray.intersectsBox(box)).map(({mesh})=>mesh);
        return ray.intersectObjects(candidates,false).length===0;};
      if(see(t.p)||t.alt.some(see))clear++;
    }
    report.push([i,seen,clear]);
    const minClear=i===7||i===10 ? .3 : .5; // stop 9 retains its stronger 50% threshold
    const required=i===7||i===9||i===10;
    assert.ok((seen===0&&!required)||(seen>0&&clear/seen>=minClear),`stop ${i}: ${clear} of ${seen} animals and stores have a clear line from the camera`);
  }
  console.log('ARK_RAY_SCAN',phone?'phone':'desktop',JSON.stringify(report));
});
