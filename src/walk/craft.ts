import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Small edge radii catch light; the overall stated dimensions stay fixed. */
export function bevelBox(w:number,h:number,d:number,material:THREE.Material,r=.008){
  const geo=new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/5,h/5,d/5));
  const p=geo.attributes.position!,n=geo.attributes.normal!,uv=geo.attributes.uv!;
  // Metre-based texture coordinates stop a tall board stretching one hammer
  // mark into a four-metre stripe. Same density on every face and edge.
  for(let i=0;i<p.count;i++){
    const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
    uv.setXY(i,(nx>ny&&nx>nz?p.getZ(i):p.getX(i))*2,(ny>nz&&ny>nx?p.getZ(i):p.getY(i))*2);
  }
  return new THREE.Mesh(geo,material);
}
export function cord(points:THREE.Vector3[],radius:number,material:THREE.Material){
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.max(8,points.length*3),radius,5,false),material);
}

/** An interpretive swept horn profile. The four horns are specified; their
 * curvature and dimensions are not. Continuous rings avoid cone-like spikes. */
export function altarHorn(height:number,radius:number,material:THREE.Material){
  const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(),new THREE.Vector3(0,height*.45,0),
    new THREE.Vector3(height*.10,height*.78,0),new THREE.Vector3(height*.32,height,0));
  const p:number[]=[],uv:number[]=[],ix:number[]=[];
  for(let j=0;j<=24;j++){
    const t=j/24,c=curve.getPoint(t),tangent=curve.getTangent(t),n=new THREE.Vector3(tangent.y,-tangent.x,0);
    const r=radius*(1-t)**.75;
    for(let k=0;k<=24;k++){
      const a=k/24*Math.PI*2;
      p.push(c.x+n.x*Math.cos(a)*r,c.y+n.y*Math.cos(a)*r,c.z+Math.sin(a)*r);uv.push(k/24,t);
      if(j<24&&k<24){const q=j*25+k;ix.push(q,q+25,q+1,q+1,q+25,q+26);}
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  return new THREE.Mesh(geo,material);
}
/** Vertical hanging with real folds. Opening narrows at the top: fabric is
 * gathered aside for this educational display, not erased from the scene. */
export function hanging(width:number,height:number,material:THREE.Material,opening=0){
  const g=new THREE.Group();
  for(const side of (opening>0?[-1,1]:[0])){
    const half=side===0?width:width/2;
    const geo=new THREE.PlaneGeometry(half,height,Math.ceil(half*18),24);
    const p=geo.attributes.position as THREE.BufferAttribute;
    for(let i=0;i<p.count;i++){
      const v=(p.getY(i)+height/2)/height;
      const u=(p.getX(i)+half/2)/half;
      let x=p.getX(i)+(side*width/4);
      if(side){
        const inner=side<0?u:1-u;
        x+=side*opening*.5*inner*(.8+.2*Math.sin(v*Math.PI));
      }
      const waves=Math.sin(u*half*20)*.043+Math.sin(u*half*8+.5)*.022;
      p.setXYZ(i,x,p.getY(i)+.018*Math.cos(u*half*18)*(1-v),waves*(.7+.3*v));
    }
    geo.computeVertexNormals();const panel=new THREE.Mesh(geo,material);panel.position.y=height/2;g.add(panel);
    // Keep the rest shape, so anything that deforms this cloth can let go of
    // it again.
    panel.userData.rest=(geo.attributes.position as THREE.BufferAttribute).array.slice();
  }
  return g;
}

/** Presses a hanging toward the viewer, as a hand or a lens pressed into it
 *  would: a bell of displacement along the cloth's own facing, centred on the
 *  point of contact and falling away from it.
 *
 *  Passing the veil used to be a picture of cloth faded over the screen, which
 *  is what a scene change looks like and not what a curtain looks like. The
 *  camera now goes THROUGH the cloth, and the cloth gives where it meets it —
 *  it does not part, because 幔子 is a barrier the text keeps shut (Lev 16:2),
 *  and a curtain that opens by itself for a visitor says something the text
 *  does not. */
export function pressCloth(group:THREE.Group,atY:number,atZ:number,depth:number,radius=.55){
  group.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const rest=o.userData.rest as Float32Array|undefined;
    if(!rest)return;
    const p=o.geometry.attributes.position as THREE.BufferAttribute;
    const local=atY-o.position.y;
    for(let i=0;i<p.count;i++){
      const y=rest[i*3+1]!,x=rest[i*3]!;
      // The panel is built in its own XY plane and turned into place by the
      // group, so "across" is x and "up" is y; the bulge runs along z.
      const d2=((y-local)/radius)**2+((x-atZ)/radius)**2;
      p.setZ(i,rest[i*3+2]!+depth*Math.exp(-d2));
    }
    p.needsUpdate=true;
    o.geometry.computeVertexNormals();
  });
}

/** Set by the phone's stage: batchStatic then marks the faces of every bevelBox for render/slim.ts. `boxRadii`: each marked box's edge radius. */
export const marking={on:false};
export const boxRadii:number[]=[];
/** A `face` number per vertex, for a bevelBox's 900: box*6+face+1 on the two triangles of the face's flat middle, the same negative on its rounded
 * edge, and 0 for every other shape (and for a box squashed by an uneven scale). */
function markFaces(o:THREE.Mesh,geo:THREE.BufferGeometry){
  const n=geo.attributes.position!.count,out=new Float32Array(n),box=o.geometry as RoundedBoxGeometry,e=o.matrixWorld.elements,k=[0,4,8].map(i=>Math.hypot(e[i]!,e[i+1]!,e[i+2]!));
  if(box.type==='RoundedBoxGeometry'&&n===900&&Math.max(...k)-Math.min(...k)<1e-4*k[0]!){
    const id=boxRadii.push((box.parameters as unknown as {radius:number}).radius*k[0]!)-1;
    for(let i=0;i<900;i++){const f=id*6+Math.floor(i/150)+1;out[i]=Math.floor(i%150/6)===12?f:-f;}
  }
  geo.setAttribute('face',new THREE.BufferAttribute(out,1));
}

/** Static authored meshes become one GPU draw per material. Colliders and
 * semantic bounds are computed before batching; moving/loaded assets opt out. */
export function batchStatic(root:THREE.Group){
  root.updateMatrixWorld(true);
  const buckets=new Map<string,{material:THREE.Material;cast:boolean;receive:boolean;geos:THREE.BufferGeometry[];off:boolean[];retired:boolean[]}>();
  const originals:THREE.Mesh[]=[];
  root.traverse(o=>{
    if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||o.userData.dynamic)return;
    if(o instanceof THREE.InstancedMesh)return;
    const cast=o.userData.noCast!==true;
    const key=o.material.uuid+String(cast);
    if(!buckets.has(key))buckets.set(key,{material:o.material,cast,receive:true,geos:[],off:[],retired:[]});
    const cloned=o.geometry.clone().applyMatrix4(o.matrixWorld);
    const geo=cloned.index?cloned.toNonIndexed():cloned;
    if(geo!==cloned)cloned.dispose();
    // All static geometry is PBR position/normal/uv, with no morph attributes.
    for(const name of Object.keys(geo.attributes))if(!['position','normal','uv','socketOrigin','loafOffset','crust'].includes(name))geo.deleteAttribute(name);
    if(!geo.attributes.uv)geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(geo.attributes.position!.count*2),2));
    if(marking.on)markFaces(o,geo);
    buckets.get(key)!.geos.push(geo);buckets.get(key)!.off.push(o.userData.lightmapOff===true);buckets.get(key)!.retired.push(o.userData.retired===true);originals.push(o);
  });
  for(const {material,cast,geos,off,retired} of buckets.values()){
    // userData.lightmapOff (lightmap.ts): the mesh stays in the batch, so a bake's layout and hashes over the batch still
    // hold, and its triangles are marked per vertex; applyLightmap() takes them out of the atlas. Only a bucket holding
    // such a mesh carries the attribute.
    if(off.some(Boolean))geos.forEach((g,i)=>g.setAttribute('lightmapOff',new THREE.BufferAttribute(new Uint8Array(g.attributes.position!.count).fill(off[i]?1:0),1)));
    // userData.retired: a form that has been replaced since the bake. It stays in the batch so the bake's layout still matches, and
    // dropRetired() folds its triangles away once the bake is on (or has failed to load): it is never drawn.
    if(retired.some(Boolean))geos.forEach((g,i)=>g.setAttribute('retired',new THREE.BufferAttribute(new Uint8Array(g.attributes.position!.count).fill(retired[i]?1:0),1)));
    if (geos.some(g=>g.hasAttribute('socketOrigin'))) {
      for (const g of geos) if (!g.hasAttribute('socketOrigin'))
        g.setAttribute('socketOrigin',new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count*2),2));
    }
    const geometry=mergeGeometries(geos);if(!geometry)throw Error('Static scene geometry mismatch');
    const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=cast;mesh.receiveShadow=true;mesh.userData.noCast=!cast;
    mesh.name='Batched · '+(material.name||material.type);root.add(mesh);
    geos.forEach(g=>g.dispose());
  }
  originals.forEach(o=>{o.removeFromParent();o.geometry.dispose();});
}

/** Folds away every triangle marked `retired` (see batchStatic). Call after the lightmap's layout has been matched. Returns how many. */
export function dropRetired(roots:THREE.Object3D[]):number{
  let n=0;
  for(const root of roots)root.traverse(o=>{
    const geo=(o as THREE.Mesh).geometry as THREE.BufferGeometry|undefined,flag=geo?.attributes.retired;if(!geo||!flag)return;
    const p=geo.attributes.position as THREE.BufferAttribute;
    for(let i=0;i+2<flag.count;i+=3)if(flag.getX(i)){for(let j=1;j<3;j++)p.setXYZ(i+j,p.getX(i),p.getY(i),p.getZ(i));n++;}
    p.needsUpdate=true;geo.deleteAttribute('retired');
  });
  return n;
}

/** The altar of incense's crafted gold (Exod 30:1-5), for a body one cubit square and two high: a plinth, corner stiles,
 * raised rails round recessed panels on all four faces, the zer (a bead and cove crown) round the top, and the two
 * gold rings under the crown with their carrying poles (30:4). Code, not texture. `C` is the cubit in metres. */
export function incenseAltarDetail(C:number,material:THREE.Material){
  const g=new THREE.Group();
  const add=(w:number,h:number,d:number,x:number,y:number,z:number,r=.008)=>{const m=bevelBox(w,h,d,material,r);m.position.set(x,y,z);g.add(m);return m;};
  const half=C/2;
  add(C*1.1,C*.07,C*1.1,0,C*.035,0,.012*C);                              // plinth
  const st=C*.09;
  for(const sx of[-1,1])for(const sz of[-1,1])add(st,C*1.78,st,sx*(half-st/2+.004),C*.96,sz*(half-st/2+.004),.02*C);
  const rd=C*.03,rail=C*.05,pw=C-st*2,y0=C*.2,y1=C*1.72;
  for(const sg of[-1,1]){
    for(const ax of['x','z'] as const){
      const at=(u:number,y:number,w:number,h:number)=>{
        if(ax==='z')add(w,h,rd,u,y,sg*(half+rd/2-.006),.008*C);else add(rd,h,w,sg*(half+rd/2-.006),y,u,.008*C);
      };
      at(0,y1-rail/2,pw,rail);at(0,y0+rail/2,pw,rail);
      at(-pw/2+rail/2,(y0+y1)/2,rail,y1-y0-rail*2);at(pw/2-rail/2,(y0+y1)/2,rail,y1-y0-rail*2);
    }
  }
  // the zer: bead over cove over an overhanging fillet
  add(C*1.04,C*.035,C*1.04,0,C*1.80,0,.008*C);
  add(C*.99,C*.03,C*.99,0,C*1.84,0,.006*C);
  add(C*1.12,C*.05,C*1.12,0,C*1.885,0,.014*C);
  // two rings and poles
  const ring=new THREE.TorusGeometry(C*.06,C*.016,8,20);
  for(const sg of[-1,1]){
    const r=new THREE.Mesh(ring,material);r.rotation.y=Math.PI/2;r.position.set(sg*(half+C*.07),C*1.62,0);g.add(r);
    add(C*.05,C*.11,C*.11,sg*(half+C*.01),C*1.62,0,.01*C);
  }
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(C*.03,C*.03,C*2.05,12),material);
  pole.rotation.x=Math.PI/2;pole.position.set(half+C*.07,C*1.62,0);g.add(pole);
  const pole2=pole.clone();pole2.position.x=-(half+C*.07);g.add(pole2);
  for(const sx of[-1,1])for(const sz of[-1,1]){const k=new THREE.Mesh(new THREE.SphereGeometry(C*.04,10,8),material);k.position.set(sx*(half+C*.07),C*1.62,sz*C*1.025);g.add(k);}
  // added after the atlases were baked: drawn lit by the room's probe, like the ark's parts (lightmap.ts userData.dynamic)
  g.traverse(o=>{o.userData.dynamic=true;});
  return g;
}
