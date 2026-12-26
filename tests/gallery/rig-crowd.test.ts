import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { walkerModel } from './fixtures/walker-models.ts';
const sources=Object.fromEntries(await Promise.all(['man','woman','priest'].map(async k=>[k,await walkerModel(k)])));
(globalThis as any).__crowdSources=sources;
const url=new URL('../../src/walk/rig-crowd.ts',import.meta.url).href;
registerHooks({resolve(specifier,context,nextResolve){
  if(context.parentURL===url&&specifier==='./render/life.ts')return {url:'data:text/javascript,'+encodeURIComponent("export const loadModel=async url=>globalThis.__crowdSources[url.split('/').pop().split('.')[0]];"),shortCircuit:true};
  return nextResolve(specifier,context);
}});
const {snapshotRig,RigCrowd}=await import('../../src/walk/rig-crowd.ts');
test('real walker snapshots retain detailed textured UV geometry, human scale and the source rig',()=>{
  for(const [kind,source] of Object.entries(sources)) {
    const before=source.scene.toJSON();
    for(const clip of ['idle','walk','look','speak'])for(const phase of [0,1/3,2/3]) {
      const parts=snapshotRig(source,clip,phase,kind==='woman'?1.63:1.72);
      const bounds=new THREE.Box3();let vertices=0;
      for(const p of parts) {vertices+=p.geometry.attributes.position.count;assert.ok(p.geometry.attributes.uv);assert.ok(!p.geometry.attributes.skinIndex);bounds.union(p.geometry.boundingBox!);}
      assert.ok(vertices>1000,kind+' is the detailed rig, not a primitive');
      assert.ok(bounds.max.y-bounds.min.y>1.4&&bounds.max.y-bounds.min.y<1.9,kind+' height');
      assert.ok(bounds.min.y>-.15&&bounds.min.y<.15,kind+' feet remain grounded');
      assert.ok(bounds.max.x-bounds.min.x<1.2,kind+' retains an upright pose');
    }
    assert.deepEqual(source.scene.toJSON(),before,'shared source rig is unchanged');
  }
});
test('task poses never tear the body: no triangle of the snapshot is longer than the rig authored it, whatever the activity',()=>{
  const actions=[['haul',['sword']],['carry-basket',['basket','sword']],['carry-stone',['stone']],['pass',['basket']],['trumpet',['trumpet']],['lever',['sword']],['hammer',['mallet','sword']],['guard',['spear','shield','sword']],['set-stone',undefined]] as const;
  for(const [kind,source] of Object.entries(sources)) {
    const bodyParts=snapshotRig(source,'idle',0,kind==='woman'?1.63:1.72).length;
    const longest=(parts:any[])=>{let m=0;for(const p of parts.slice(0,bodyParts)){const a=p.geometry.attributes.position,ix=p.geometry.index;const n=ix?ix.count:a.count;const at=(i:number)=>ix?ix.getX(i):i;const v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
      for(let t=0;t<n;t+=3){for(let k=0;k<3;k++)v[k]!.fromBufferAttribute(a,at(t+k));m=Math.max(m,v[0]!.distanceTo(v[1]!),v[1]!.distanceTo(v[2]!),v[2]!.distanceTo(v[0]!));}}return m;};
    for(const clip of ['idle','walk'])for(const phase of [0,.5]) {
      const rest=longest(snapshotRig(source,clip,phase,kind==='woman'?1.63:1.72));
      for(const [action,props] of actions) {
        const posed=longest(snapshotRig(source,clip,phase,kind==='woman'?1.63:1.72,{action,props} as any));
        assert.ok(posed<=rest*1.05+.01,`${kind} ${clip} ${action}: longest edge ${posed.toFixed(2)} m against ${rest.toFixed(2)} m in the authored clip`);
      }
    }
  }
});
test('crowd reuses the existing props, has no mannequin or shadow-blob meshes, and never enters a bake',async()=>{
  const specs=[{x:0,y:4,z:0,yaw:0,action:'trumpet',props:['trumpet'],kind:'priest',seed:1},
    {x:5,y:0,z:2,yaw:0,action:'carry-stone',props:['stone'],seed:2},
    {x:8,y:0,z:2,yaw:0,action:'walk',path:[[8,0,2],[8,0,22]],pathAt:3,seed:3}];
  const crowd=new RigCrowd(specs as any,{unitsPerMetre:1/.445,keepClear:[{x:8,z:14}],minClear:2});await crowd.ready;
  assert.equal(crowd.specs.length,3,'a camera near one route point does not delete a whole procession');
  assert.ok(crowd.children.length>3,'props are retained alongside the rig meshes');
  crowd.traverse(o=>{assert.equal(o.userData.dynamic,true);assert.equal(o.userData.bakeIgnore,true);assert.doesNotMatch(o.name,/blob|robe-/);});
  const matrices=crowd.children.map((m:any)=>Array.from(m.instanceMatrix.array));crowd.update(10);
  assert.ok(crowd.children.some((m:any,i)=>JSON.stringify(Array.from(m.instanceMatrix.array))!==JSON.stringify(matrices[i])),'procession advances');
});


test('Jerusalem trees reuse the ark leaf-card geometry and follow the cubit root, outside the bake',async()=>{
  const {addWalkWoodland}=await import('../../src/walk/walk-woodland.ts');
  const parent=new THREE.Group();parent.scale.setScalar(.445);
  const stage={walk:'palace',scene:new THREE.Scene(),addStatic(){}};
  const spots=[{x:80,y:2,z:40,species:'olive',seed:1},{x:-80,y:2,z:40,species:'fig',seed:2},{x:70,y:2,z:-80,species:'palm',seed:3}];
  const woodland=addWalkWoodland(stage as any,parent,spots as any,.445);assert.equal(woodland.count,3);
  assert.equal(woodland.group.parent,parent);let leafParts=0,leafVertices=0;
  woodland.group.traverse((o:any)=>{assert.equal(o.userData.dynamic,true);assert.equal(o.userData.bakeIgnore,true);if(o.isMesh&&o.geometry.attributes.aSway){leafParts++;assert.ok(o.geometry.attributes.uv);leafVertices+=o.geometry.attributes.position.count;}});
  assert.equal(leafParts,3,'three leaf-card forms replace the faceted crowns');assert.ok(leafVertices>1000,'the three forms retain the detailed leaf-card geometry');
});
