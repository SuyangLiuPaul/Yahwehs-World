// Reuse the ark's leaf-card woodland in the two cubit-scaled Jerusalem walks.
import * as THREE from 'three';
import { buildWoodland, type TreeForm } from './library/trees.ts';
import type { TreeSpot } from './jerusalem-flora.ts';
import type { Stage } from './render/stage.ts';
export function addWalkWoodland(stage: Stage, parent: THREE.Object3D, spots: readonly TreeSpot[], cubit: number) {
  const forms: Record<TreeSpot['species'],TreeForm> = { olive:'spreading',fig:'round',pomegranate:'round',palm:'tall',thorn:'spreading' };
  const heights = { olive:.65,fig:.6,pomegranate:.42,palm:.9,thorn:.16 };
  const positions=new Map(spots.map(s=>[`${s.x}:${s.z}`,s.y]));
  const woodland=buildWoodland(stage,{
    spots:spots.map(s=>({x:s.x,z:s.z,form:forms[s.species],scale:(s.scale??1)*heights[s.species]/cubit,yaw:s.seed*2.399})),
    ground:(x,z)=>(positions.get(`${x}:${z}`)??0)+.1,
    // Both LODs use the same model; full trees within 80 metres of the actual tour cameras.
    fullWithin:(x,z)=>stage.walk==='palace' ? Math.abs(x)<200 && Math.abs(z)<250 : Math.abs(x)<260 && Math.abs(z)<400,
  });
  woodland.group.traverse(o=>{o.userData.dynamic=true;o.userData.bakeIgnore=true;});
  parent.add(woodland.group);
  return woodland;
}
