// Geometry-only labels for the evenness reader. Output is one byte per input pixel.
// Project the same meshes and camera as the stop, including chest occlusion.
import '../tests/gallery/fixtures/walk-builders.ts';
import { installCherubFiles } from '../tests/gallery/fixtures/cherub-glbs.ts';
import * as THREE from 'three';
const [walk, w, h] = process.argv.slice(2);
const width = Number(w), height = Number(h), cubit = .445;
if (!['temple','tabernacle'].includes(walk) || !Number.isInteger(width) || !Number.isInteger(height) || Math.min(width,height)<1) throw Error('expected walk, width and height');

globalThis.location = {search: width/height < .7 ? "?tier=phone" : "?tier=desktop"};
installCherubFiles();
const temple = walk === 'temple';
const { settledCamera } = await import('../src/walk/tour-framing.ts');
const built = temple ? (await import('../src/walk/temple.ts')).buildTemple(cubit)
  : (await import('../src/walk/tabernacle.ts')).buildTabernacle(cubit);
await built.ready;
const index = Number(process.argv.find(v=>v.startsWith('--stop='))?.slice(7) ?? (temple ? 10 : 11));
const stop = temple ? (await import('../src/walk/temple-tour.ts')).TEMPLE_TOUR[index] : (await import('../src/walk/tour.ts')).TOUR[index];
const aspect = width/height;
// The same function the tour page calls (installTourFraming), so the two cannot drift (round 6 B5 K5).
const camera = settledCamera(walk,index,stop,aspect,cubit,built.colliders);
built.group.updateMatrixWorld(true);
if (process.argv.includes('--camera')) {
  process.stdout.write(JSON.stringify({position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,aspect:camera.aspect,
    projection:camera.projectionMatrix.toArray(),world:camera.matrixWorld.toArray()}));
  process.exit(0);
}
const labels = new Uint8Array(width*height), depth = new Float32Array(width*height).fill(Infinity);
const figures = [], chests = [];
built.group.traverse(node => {
  if (node.children.filter(c=>typeof c.userData.shimmer === 'number').length === 2) chests.push(node);
  if (node.userData.cherub === (temple?'standing':'kneeling')) figures.push(node);
});
if (figures.length !== 2 || chests.length !== 1) throw Error('missing chest or figures for '+walk);
if (figures.some(o=>!o.geometry.userData.modelled)) throw Error('expected packed cherubim for the '+walk+' scan');
const projectedX = o => o.getWorldPosition(new THREE.Vector3()).project(camera).x;
figures.sort((a,b)=>projectedX(a)-projectedX(b));

// Report §5.8 triangle areas from the same settled camera used by the mask.
if (process.argv.includes('--robe-stats')) {
  if (!temple) throw Error('standing robe measurement requires temple 10');
  for(const mesh of figures) {
  const g=mesh.geometry,p=g.attributes.position, idx=g.index.array;
  let area=0,down=0,upper=0,rising=0;
  const a=new THREE.Vector3(),b=a.clone(),c=a.clone(),mid=a.clone(), n=a.clone();
  for(let i=0;i<idx.length;i+=3) {
    // A reconstructed mesh has no garment groups. Sample the robed trunk
    // above the feet and below the collar, inside the two hanging arms.
    if (idx[i]>=g.userData.bodyCount || p.getY(idx[i])<.55*cubit ||
        p.getY(idx[i])>8.15*cubit || Math.abs(p.getZ(idx[i]))>1.07*cubit) continue;
    a.fromBufferAttribute(p,idx[i]).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(p,idx[i+1]).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(p,idx[i+2]).applyMatrix4(mesh.matrixWorld);
    mid.copy(a).add(b).add(c).multiplyScalar(1/3);
    n.crossVectors(b.sub(a),c.sub(a));const ar=n.length()/2;n.normalize();
    area+=ar;if(n.y<Math.sin(-Math.PI/18))down+=ar;
    if(mid.y>5.15*cubit){upper+=ar;if(mid.sub(camera.position).normalize().reflect(n).y>Math.sin(Math.PI/9))rising+=ar;}
  }
  console.log(JSON.stringify({sample: 'modelled trunk box', tri:g.index.count/3,area,down:100*down/area,rising:100*rising/upper}));
}
  process.exit(0);
}

if (process.argv.includes('--bounds')) {
  const bounds=figures.map(figure=>{
    const geometry=figure.geometry, p=geometry.getAttribute('position'), ndc=new THREE.Box3(), world=new THREE.Box3();
    for (let i=0;i<p.count;i++) {
      const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(figure.matrixWorld);
      if (i>=geometry.userData.bodyCount && Math.abs(v.z)>.005*cubit) continue;
      world.expandByPoint(v); ndc.expandByPoint(v.project(camera));
    }
    return {min:ndc.min.toArray(),max:ndc.max.toArray(),sole:world.min.y/cubit,count:geometry.userData.bodyCount};
  });
  process.stdout.write(JSON.stringify({eye:camera.position.y/cubit,bounds})); process.exit(0);
}

// Low four bits identify figure 1/2, wall 3, floor 4, plate 5, inset side 6,
// contact/control 7/8, socket top/upper/lower/tarnish/joint 9..13, linen 15.
// Higher bits on figures distinguish lower robe, vane, recess and feather edge.
const projection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
const frustum=new THREE.Frustum().setFromProjectionMatrix(projection);
const eye=camera.position, ray=new THREE.Vector3(), clip=new THREE.Vector4();
// main.ts adds a separate Sinai terrain. Inside this rectangle its height is exactly zero.
if (!temple) {
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(30*cubit,10*cubit).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial());
  ground.material.defines={WALK_GROUND:''};
  ground.position.x=-20*cubit;
  built.group.add(ground);
  ground.updateMatrixWorld();
}
const {arkTermOf}=await import('../src/walk/render/ark-term.ts');
const chestFoot=arkTermOf(built.group,cubit).foot;
const foot=temple ? built.anchors.figureFeet : [];
const figureId=new Map(figures.map((m,i)=>[m,i+1]));
const chestParts=new Set();
chests[0].traverse(o=>chestParts.add(o));

function clipDepth(vertices, sign) {
  if (!vertices.length) return [];
  const result=[];
  let a=vertices.at(-1), da=a[3]+sign*a[2];
  for (const b of vertices) {
    const db=b[3]+sign*b[2];
    if ((da<0)!==(db<0)) result.push(a.map((v,k)=>v+(b[k]-v)*da/(da-db)));
    if (db>=0) result.push(b);
    a=b; da=db;
  }
  return result;
}

function floorLabel(x,z) {
  for (const f of foot) {
    if (!(f.z>0 && f.w>0)) continue;
    const dx=x-f.x,dz=z-f.y, r=Math.hypot(dx/f.z,dz/f.w);
    // Matched bands on the camera-facing half of the fitted ellipse.
    if ((eye.x-f.x)*dx+(eye.z-f.y)*dz<=0 || r<1) continue;
    const gap=Math.hypot(dx,dz)*(1-1/r)/cubit;
    if (gap>=.01 && gap<=.07) return 7;
    if (gap>=.36 && gap<=.42) return 8;
  }
  const dx=x-chestFoot.x,dz=z-chestFoot.y;
  if (dx*(eye.x-chestFoot.x)+dz*(eye.z-chestFoot.y)>0) {
    const gap=Math.hypot(Math.max(0,Math.abs(dx)-chestFoot.z),Math.max(0,Math.abs(dz)-chestFoot.w))/cubit;
    if (gap>.01 && gap<.07) return 19;
    if (gap>.67 && gap<.73) return 20;
    if (gap>.78 && gap<.84) return 21;
  }
  return 4;
}

function draw(a,b,c, label, side, mirrored) {
  const wa=1/a[3],wb=1/b[3],wc=1/c[3];
  const ax=(1+a[0]*wa)*width/2,ay=(1-a[1]*wa)*height/2;
  const bx=(1+b[0]*wb)*width/2,by=(1-b[1]*wb)*height/2;
  const cx=(1+c[0]*wc)*width/2,cy=(1-c[1]*wc)*height/2;
  const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  const back=(det>0)!==mirrored;
  if (Math.abs(det)<1e-9 || (side===THREE.FrontSide && back) || (side===THREE.BackSide && !back)) return;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
  for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
    const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/det;
    const v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/det;
    const w=1-u-v;
    if(Math.min(u,v,w)<0) continue;
    const z=u*a[2]*wa+v*b[2]*wb+w*c[2]*wc,i=y*width+x;
    if(z>=depth[i]) continue;
    depth[i]=z;
    if(label===4 || label===10 || label===42 || label===81 || label===82) {
      const A=u*wa,B=v*wb,D=w*wc,den=A+B+D;
      const attr=k=>(A*a[k]+B*b[k]+D*c[k])/den;
      if(label===4) labels[i]=floorLabel(attr(4),attr(6));
      else if(label===81 || label===82) {
        const cavity=attr(7);
        labels[i]=(label&15)+(cavity>=.68?48:cavity<=.18?32:64);
      } else {
        const h=attr(5)/(.22*cubit);
        labels[i]=label+(h<.15?2:h<1/3?1:h>=2/3?0:4);
      }
    } else labels[i]=label;
  }
}

function rasterize(mesh, matrix) {
  const geo=mesh.geometry, mat=mesh.material, defs=mat.defines??{};
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  if (!frustum.intersectsSphere(geo.boundingSphere.clone().applyMatrix4(matrix))) return;
  const p=geo.getAttribute('position'),feather=geo.getAttribute('featherRecess'), indices=geo.index?.array;
  const vertices=Array.from({length:p.count},(_,i)=>{
    ray.fromBufferAttribute(p,i).applyMatrix4(matrix);
    clip.set(ray.x,ray.y,ray.z,1).applyMatrix4(projection);
    return [clip.x,clip.y,clip.z,clip.w,ray.x,ray.y,ray.z,feather?.getX(i)??0];
  });
  const fig=figureId.get(mesh), mirrored=matrix.determinant()<0;
  const base=fig??('WALK_EVEN_PLANE' in defs?3:'WALK_GROUND' in defs?4:
    'WALK_LINEN_FILL' in defs?15:'WALK_SOCKET' in defs?10:mat.name==='Interior silver joint'?13:
    chestParts.has(mesh)?(mesh.userData.arkPart==='body'?5:mesh.userData.arkPart==='recess'?6:0):0);
  for(let t=0;t<(indices?.length??p.count);t+=3) {
    const i=indices?.[t]??t,j=indices?.[t+1]??t+1,k=indices?.[t+2]??t+2;
    const a=vertices[i],b=vertices[j],c=vertices[k];
    if(a[3]<=0 && b[3]<=0 && c[3]<=0) continue;
    let label=base;
    if(fig) {
      if(i>=geo.userData.bodyCount) label=fig+80;
      else if(temple ? p.getY(i)/cubit>.25 && p.getY(i)/cubit<2.4 : i<geo.userData.lapCount && p.getY(i)/cubit>.03 && p.getY(i)/cubit<.14) label=fig+16;
    } else if ([3,4,5,6,10,13].includes(base)) {
      const ux=b[4]-a[4],uy=b[5]-a[5],uz=b[6]-a[6],vx=c[4]-a[4],vy=c[5]-a[5],vz=c[6]-a[6];
      const ny=uz*vx-ux*vz, elevation=ny/Math.max(1e-12,Math.hypot(uy*vz-uz*vy,ny,ux*vy-uy*vx));
      if(base===3 && Math.abs(elevation)>.25 || base===6 && Math.abs(elevation)>.15 || (base===4 || base===5) && elevation<.85) label=0;
      if(base===10 || base===13) {
        const rear=a[4]<-34.74*cubit;
        label=(base===13?13:elevation>.8?9:10)+(rear?32:0);
      }
    }
    if (a[2]>=-a[3] && b[2]>=-b[3] && c[2]>=-c[3] && a[2]<=a[3] && b[2]<=b[3] && c[2]<=c[3])
      draw(a,b,c,label,mat.side,mirrored);
    else {
      const poly=clipDepth(clipDepth([a,b,c],1),-1);
      for(let n=1;n+1<poly.length;n++) draw(poly[0],poly[n],poly[n+1],label,mat.side,mirrored);
    }
  }
}
built.group.traverseVisible(mesh=>{
  if(!mesh.isMesh || !mesh.material.visible || mesh.material.transparent && mesh.material.opacity<.5) return;
  if(mesh.isInstancedMesh) {
    const local=new THREE.Matrix4();
    for(let i=0;i<mesh.count;i++) { mesh.getMatrixAt(i,local); rasterize(mesh,local.premultiply(mesh.matrixWorld)); }
  } else rasterize(mesh,mesh.matrixWorld);
});
if ((index===10 && temple || index===11 && !temple) && [1,2].some(id=>!labels.some(v=>(v&15)===id)))
  throw Error('empty visible figure');
process.stdout.write(labels);
