// Loose utensils are drawn separately from the walk's architectural bake.
import * as THREE from 'three';
import { batchStatic, cord } from './craft.ts';

// The five-by-five faces are the unrounded parameter grid of bevelBox(..., segments=2).
const loafGrid = new THREE.BoxGeometry(1,1,1,5,5,5).toNonIndexed().getAttribute('position');

/** Positions used by the static atlas stay in place. The vertex offset changes the visible
 * loaf into the same rounded, scored shape on the baked table and the nine instanced tables. */
export function dressLoaf(geometry: THREE.BufferGeometry, cubit: number, temple: boolean, batched: boolean, rowX=0) {
  const p=geometry.getAttribute('position'), offsets: number[]=[], crust: number[]=[];
  const base=p.clone(), q=new THREE.Vector3();
  for (let i=0;i<p.count;i++) {
    q.fromBufferAttribute(base,i);
    if (temple) q.fromBufferAttribute(loafGrid,i).normalize();
    else q.divideScalar(.24*cubit);
    const score=Math.exp(-((q.x-.23*q.z)**2)/.012)*Math.max(0,q.y);
    const x=q.x*(temple ? .101 : .24)*cubit, z=q.z*(temple ? .151 : .24)*cubit;
    const y=temple ? (-.055+.112*Math.max(0,q.y)-.011*score)*cubit
      : (.24*q.y-.042*score)*cubit;
    p.setXYZ(i,x,y,z);
    const dx=x-base.getX(i),dy=y-base.getY(i),dz=z-base.getZ(i);
    if (temple && batched) offsets.push(dz,dy,-(dx-rowX/3));
    else offsets.push(dx,temple?dy:.15*dy,dz);
    crust.push(.71+.29*Math.max(0,q.y)-.14*score);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('position',base);
  geometry.setAttribute('loafOffset',new THREE.Float32BufferAttribute(offsets,3));
  geometry.setAttribute('crust',new THREE.Float32BufferAttribute(crust,1));
  return geometry;
}

export function breadFinish(name: string) {
  const mat=new THREE.MeshStandardMaterial({name,color:0xc89358,roughness:.85});
  mat.defines={...mat.defines,WALK_LOAF:''};
  return mat;
}

type Footprint = [x: number, y: number, z: number, radius: number];
const shade = new THREE.MeshBasicMaterial({
  vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
});

/** Soft contact on the support immediately beneath each vessel, in local cubits. */
function contactRings(group: THREE.Group, feet: Footprint[], cubit: number) {
  const positions: number[] = [], colors: number[] = [];
  for (const [x,y,z,radius] of feet) {
    const vertex = (angle: number, outer: boolean) => {
      const r = radius * (outer ? 1.65 : .65);
      positions.push((x+r*Math.cos(angle))*cubit, y*cubit+.0006, (z+r*Math.sin(angle))*cubit);
      colors.push(0, 0, 0, outer ? 0 : .22);
    };
    for (let i=0;i<24;i++) {
      const a=i*Math.PI/12, b=(i+1)*Math.PI/12;
      vertex(a,false); vertex(b,true); vertex(a,true);
      vertex(a,false); vertex(b,false); vertex(b,true);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  const shadow = new THREE.Mesh(geometry,shade);
  shadow.name = 'Utensil contacts';
  shadow.userData.noCast = true;
  group.add(shadow);
}

export function vessels(cubit: number, gold: THREE.Material, temple: boolean) {
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, gold);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  };
  const feet: Footprint[] = [];
  // Profiles run round the foot, outside wall, rolled lip and interior.
  const dish = (radius: number, height: number, x: number, y: number, z: number) => {
    feet.push([x,y,z,radius*.55]);
    return add(new THREE.LatheGeometry([[0,0],[.45,0],[.65,.16],[.96,.84],[1,.95],[.95,1],[.86,.76],[.47,.16],[0,.14]]
      .map(([r,h]) => new THREE.Vector2(r!*radius,h!*height)),32),x,y,z);
  };
  const handle = (length: number,x: number,y: number,z: number) =>
    add(new THREE.BoxGeometry(length,.015,.027),x,y+.008,z);
  if (temple) {
    // Two serving ends flank the loaves. The tools rest on a shelf borne by the four table legs.
    dish(.145,.09,.81,1.50,.23);
    dish(.12,.11,.81,1.50,-.20);
    const jar=add(new THREE.LatheGeometry([[.055,0],[.072,.06],[.064,.14],[.034,.18],[.030,.22],[.021,.22]]
      .map(([r,y])=>new THREE.Vector2(r,y)),24),-.82,1.50,-.18);
    feet.push([jar.position.x,1.50,jar.position.z,.055]);
    const shelf=add(new THREE.BoxGeometry(1.82,.045,.79),0,.79,0);
    const shelfTop=shelf.position.y+.0225;
    dish(.15,.062,.42,shelfTop,0); handle(.33,.66,shelfTop+.02,0);
    add(new THREE.ConeGeometry(.052,.11,20),-.53,shelfTop+.055,0);
    handle(.26,-.35,shelfTop,0); feet.push([-.53,shelfTop,0,.052]);
  } else {
    dish(.085,.10,-.05,1.50,.36); // bowl and shallow pan beside the bread
    dish(.11,.039,.26,1.50,.36);
    handle(.18,.39,1.50,.36);
  }
  group.scale.setScalar(cubit);
  batchStatic(group);
  // batchStatic bakes child transforms including the cubit scale.
  group.scale.setScalar(1);
  contactRings(group,feet,cubit);
  group.traverse(o => {o.userData.dynamic = true;});
  return group;
}

export function lampTools(cubit: number, gold: THREE.Material) {
  const group = new THREE.Group();
  const tray = new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.28,0],[.33,.035],[.34,.054],[.31,.058],[.275,.016],[0,.013]]
    .map(([r,y])=>new THREE.Vector2(r,y)),32),gold);
  tray.scale.z=.63;
  group.add(tray);
  // A short support carries the tray clear of the floor.
  const support=new THREE.Mesh(new THREE.CylinderGeometry(.22,.25,.39,24),gold);
  support.position.y=-.195; group.add(support);
  // Two jaws of a bent strip of gold lie together in the tray.
  const points=[[-.22,.028,-.065],[.10,.029,-.035],[.22,.030,0],[.10,.029,.035],[-.22,.028,.065]]
    .map(([x,y,z])=>new THREE.Vector3(x,y,z));
  group.add(cord(points,.014,gold));
  group.scale.setScalar(cubit);
  batchStatic(group);
  group.scale.setScalar(1);
  contactRings(group,[[0,-.39,0,.20]],cubit);
  group.traverse(o => {o.userData.dynamic=true;});
  return group;
}

export const FLAME_CORE_GAIN = 5.4;

export function oilFlame(cubit: number) {
  const height=.09;
  const geometry=new THREE.LatheGeometry([[0,0],[.010,.004],[.018,.022],[.015,.041],[.008,.064],[.003,.081],[0,height]]
    .map(([r,y])=>new THREE.Vector2(r,y)),20);
  const p=geometry.attributes.position!, colors=[];
  const edge=new THREE.Color(0xff9a3c), core=new THREE.Color(0xffe9b0);
  for(let i=0;i<p.count;i++){
    const t=p.getY(i)/height;
    colors.push(...edge.clone().lerp(core,1-THREE.MathUtils.smoothstep(t,.12,.62)).toArray());
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const material=new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color().setScalar(FLAME_CORE_GAIN)});
  // Bend only the tip. The wick stays exactly on the rim and the base stays upright.
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float wickPhase = modelMatrix[3].x;
      #ifdef USE_INSTANCING
        wickPhase += instanceMatrix[3].z + instanceMatrix[3].x;
      #endif
      transformed.x += ${(.1*cubit).toFixed(5)}*pow(position.y/.09,2.5)*sin(4.1*walkEnv.time+wickPhase);
    `);
  };
  return {geometry,material};
}

/** A thin translucent curl over the coals, in three overlapping turns. */
export function incenseThreads(cubit: number) {
  const mat=new THREE.MeshBasicMaterial({name:'Incense wisps', color:0x77716a, transparent:true, opacity:.055,
    blending:THREE.NormalBlending, depthTest:true, depthWrite:false});
  const group=new THREE.Group();
  for(let j=0;j<3;j++){
    const points=Array.from({length:8},(_,i)=>{
      const u=(j+i/7)/3;
      return new THREE.Vector3(.08*u*Math.sin(9*u),1.4*u,.055*u*Math.cos(8*u)).multiplyScalar(cubit);
    });
    const mesh=cord(points,cubit*(.014+.004*j),mat);
    mesh.userData.dynamic=true; mesh.userData.noCast=true;
    group.add(mesh);
  }
  return group;
}

export function basinWater() {
  const mat=new THREE.MeshPhysicalMaterial({name:'Basin water',color:0x263632,ior:1.333,
    roughness:.085,metalness:0,transparent:true,opacity:.92,depthWrite:false});
  mat.defines={...mat.defines,WALK_BASIN_WATER:''};
  return mat;
}
