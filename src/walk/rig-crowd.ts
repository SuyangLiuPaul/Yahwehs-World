// The same textured rigs as render/walkers.ts, frozen at varied moments of their authored clips and instanced.
// Crowds do not need hundreds of skeleton mixers; snapshotting preserves faces, robes and grounded bind poses.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadModel } from './render/life.ts';
import { RobedCrowd, type CrowdOpts, type FigureSpec } from './robed-figures.ts';
type Rig = 'man' | 'woman' | 'priest';
const kindOf = (s: FigureSpec): Rig => s.kind === 'woman' ? 'woman' : s.kind === 'priest' || s.kind === 'levite' ? 'priest' : 'man';
// A standing crowd is not one pose: standers alternate between idle and looking about, listeners between looking and idle
const clipOf = (s: FigureSpec) => s.path || s.to || s.action === 'walk' ? 'walk' : ['sing','read','trumpet'].includes(s.action) ? 'speak' : s.action === 'listen' ? (s.seed % 3 === 0 ? 'idle' : 'look') : s.action === 'stand' && s.seed % 2 ? 'look' : 'idle';
const random = (n: number) => { const h = Math.sin(n*127.1+311.7)*43758.5453; return h-Math.floor(h); };
export interface RigPart { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] }
/** Bake skin deformation into ordinary geometry in metres; leave source materials and the shared rig untouched. */
export function snapshotRig(source: { scene: THREE.Group; animations: THREE.AnimationClip[] }, clipName: string, phase: number, height: number, activity?: Pick<FigureSpec,'action'|'props'>): RigPart[] {
  const model = clone(source.scene) as THREE.Group;
  model.updateMatrixWorld(true);
  model.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).computeBoundingBox(); });
  const bindBox = new THREE.Box3().setFromObject(model), centre = bindBox.getCenter(new THREE.Vector3());
  const scale = height/(bindBox.max.y-bindBox.min.y);
  const normalize = new THREE.Matrix4().makeScale(scale,scale,scale).multiply(new THREE.Matrix4().makeTranslation(-centre.x,-bindBox.min.y,-centre.z));
  const mixer = new THREE.AnimationMixer(model), clip = source.animations.find(c => c.name === clipName) ?? source.animations.find(c => c.name === 'idle');
  if (!clip) throw Error('Crowd rig has no idle clip');
  mixer.clipAction(clip).play(); mixer.setTime(phase*clip.duration); model.updateMatrixWorld(true);
  // These scanned robes have weights authored for the supplied clips, not arbitrary IK.
  // Aiming the arm bones separated neighbouring robe vertices by up to 1.13 m.
  // Keep the clip's whole pose and put the load at its hands instead.
  const bone = (name: string) => model.getObjectByName('mixamorig'+name) as THREE.Bone | undefined;
  model.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).skeleton.update(); });
  const parts: RigPart[] = [], v = new THREE.Vector3();
  model.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geo = mesh.geometry.clone();
    const positions = new Float32Array(geo.getAttribute('position').count*3);
    for (let i=0;i<positions.length/3;i++) { mesh.getVertexPosition(i,v); v.applyMatrix4(mesh.matrixWorld).applyMatrix4(normalize); v.toArray(positions,i*3); }
    geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight');
    geo.morphAttributes = {}; // deformation has already been evaluated into position
    geo.deleteAttribute('tangent'); // source tangents belong to the undeformed skin
    geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    parts.push({ geometry:geo,material:mesh.material });
  });
  if(activity?.props?.length) {
    const props=new RobedCrowd([{x:0,y:0,z:0,yaw:0,seed:0,...activity}],{unitsPerMetre:1});
    const left=bone('LeftHand')?.getWorldPosition(new THREE.Vector3()).applyMatrix4(normalize)??new THREE.Vector3(.2,1,0);
    const right=bone('RightHand')?.getWorldPosition(new THREE.Vector3()).applyMatrix4(normalize)??new THREE.Vector3(-.2,1,0);
    for(const part of props.propParts()) {
      const matrix=part.matrix.clone().premultiply(new THREE.Matrix4().makeRotationY(Math.PI));
      const at=part.prop==='sword'?new THREE.Vector3(.2,.9,0):['shield','basket','jar','bow'].includes(part.prop)?left:part.prop==='stone'||part.prop==='scroll'?left.clone().lerp(right,.5):right;
      matrix.setPosition(at);
      parts.push({geometry:part.geometry.clone().applyMatrix4(matrix),material:part.material});
    }
    // Only the prop geometries/materials above survive. Dispose the temporary procedural body and blob resources.
    const kept=new Set(parts.flatMap(p=>Array.isArray(p.material)?p.material:[p.material]));
    props.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;m.geometry.dispose();for(const mat of Array.isArray(m.material)?m.material:[m.material])if(!kept.has(mat))mat.dispose();});
  }
  mixer.stopAllAction(); mixer.uncacheRoot(model);
  return parts;
}
// Cloth as a street of that time wore it: mostly undyed wool and flax, cream to dark fleece, and about one in three in a plant dye gone soft with washing
// (indigo, madder, olive leaf, weld). Multiplied on the rig's own oat-coloured cloth. A crowd in one khaki read as an army (2026-12-22).
export const UNDYED: readonly (readonly [number,number,number])[] = [[1.34,1.34,1.32],[1.16,1.13,1.06],[.98,.94,.86],[.74,.67,.58],[.52,.43,.35],[.56,.55,.54]];
export const DYED: readonly (readonly [number,number,number])[] = [[.42,.56,.86],[.60,.72,.95],[.88,.44,.36],[.74,.55,.48],[.60,.68,.46],[1.05,.82,.46]];
export function clothTint(s: Pick<FigureSpec,'seed'|'kind'>): THREE.Color {
  const v=.86+.26*random(s.seed+8);
  if (kindOf(s as FigureSpec)==='priest') return new THREE.Color(v*1.12,v*1.11,v*1.08);          // white linen, all of them
  const list=random(s.seed+21)<.34?DYED:UNDYED, c=list[Math.floor(random(s.seed+34)*list.length)]!;
  return new THREE.Color(c[0]*v,c[1]*v,c[2]*v);
}
/** The rig's one atlas holds skin, hair and cloth; the dye may touch only the cloth (pale and little saturated), or a blue mantle came with blue hands. */
const dyeable = new WeakMap<THREE.Material,THREE.Material>();
export function clothOnly<T extends THREE.Material>(source: T): T {
  if(!(source as unknown as THREE.MeshStandardMaterial).map) return source;
  let m=dyeable.get(source) as T|undefined;
  if(!m) {
    m=source.clone() as T;
    m.onBeforeCompile=(sh)=>{ sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`
#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	float dyMax = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), dyMin = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
	float dyCloth = smoothstep( 0.10, 0.22, dyMax ) * ( 1.0 - smoothstep( 0.58, 0.74, ( dyMax - dyMin ) / max( dyMax, 1e-3 ) ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, min( diffuseColor.rgb * vColor.rgb, vec3( 0.80 ) ), dyCloth );
#endif`); };
    m.customProgramCacheKey=()=>'rig-dye-1';
    dyeable.set(source,m);
  }
  return m;
}
const templates = new Map<string,Promise<RigPart[]>>();
function template(kind: Rig, clip: string, phase: number, activity: FigureSpec) {
  const key = `${kind}:${clip}:${phase}:${activity.action}:${(activity.props??[]).join(",")}`;
  if (!templates.has(key)) templates.set(key,loadModel(`/models/walkers/${kind}.glb`).then(src => snapshotRig(src,clip,phase,kind==='woman'?1.63:1.72,activity)));
  return templates.get(key)!;
}
export class RigCrowd extends THREE.Group {
  readonly ready: Promise<void>;
  readonly specs: readonly FigureSpec[];
  private paths = new Map<FigureSpec,{lengths:number[];total:number}>();
  private batches: { mesh:THREE.InstancedMesh; specs:FigureSpec[] }[]=[];
  constructor(specs: FigureSpec[], private readonly options: CrowdOpts) {
    super(); this.name='Walker-rig crowd (illustrative)'; this.userData.dynamic=true; this.userData.bakeIgnore=true;
    // Filter individual positions, not an entire procession's route just because one point passes a tour camera.
    const clearance = (options.minClear ?? 3)*options.unitsPerMetre;
    this.specs = specs.filter(s => !options.keepClear?.some(c => Math.hypot(s.x-c.x,s.z-c.z)<clearance && !s.path));
    for(const s of this.specs)if(s.path?.length) {
      const lengths=s.path.slice(1).map((p,i)=>new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...s.path![i]!)));
      this.paths.set(s,{lengths,total:lengths.reduce((a,b)=>a+b,0)});
    }
    this.ready=this.load();
    // The page awaits ready and reports failures; collider-only fixtures intentionally have no asset I/O.
    void this.ready.catch(()=>{});
  }
  private async load() {
    const groups=new Map<string,FigureSpec[]>();
    for (const s of this.specs) { const key=`${kindOf(s)}:${clipOf(s)}:${s.seed%6}:${s.action}:${(s.props??[]).join(",")}:${Math.floor(s.x/(25*this.options.unitsPerMetre))}:${Math.floor(s.z/(25*this.options.unitsPerMetre))}`; const list=groups.get(key)??[];list.push(s);groups.set(key,list); }
    await Promise.all([...groups].map(async ([key,specs])=>{
      const [kind,clip,p]=key.split(':');
      const parts=await template(kind as Rig,clip!,Number(p)/6,specs[0]!);
      for(const part of parts) {
        const mesh=new THREE.InstancedMesh(part.geometry,Array.isArray(part.material)?part.material.map(clothOnly):clothOnly(part.material),specs.length);
        mesh.name=key; mesh.userData.dynamic=true;mesh.userData.bakeIgnore=true;
        mesh.castShadow=mesh.receiveShadow=true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        specs.forEach((s,i)=>mesh.setColorAt(i,clothTint(s)));
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        this.batches.push({mesh,specs}); this.add(mesh);
      }
    }));
    this.update(0);
  }
  /** Where a figure stands at time t (before separation): its place, heading and scale. */
  private stateAt(s: FigureSpec, t: number) {
    const position=new THREE.Vector3(s.x,s.y,s.z);let yaw=s.yaw+Math.PI;
    if(s.path?.length) {
      const {lengths,total}=this.paths.get(s)!;
      let at=((s.pathAt??0)+t*(s.speed??0.35)*this.options.unitsPerMetre)%Math.max(total,.001);
      for(let j=0;j<lengths.length;j++) {const len=lengths[j]!;if(at<=len||j===lengths.length-1) {const a=new THREE.Vector3(...s.path[j]!),b=new THREE.Vector3(...s.path[j+1]!);position.lerpVectors(a,b,len?at/len:0);yaw=Math.atan2(b.x-a.x,b.z-a.z);break;}at-=len;}
    } else if(s.to) {
      const end=new THREE.Vector3(...s.to), distance=position.distanceTo(end);
      const progress=(t*.45*this.options.unitsPerMetre/Math.max(distance,.001)+random(s.seed))%2;
      const start=position.clone();position.lerp(end,progress<1?progress:2-progress);
      yaw=Math.atan2(end.x-start.x,end.z-start.z)+(progress<1?0:Math.PI);
    }
    // not on a lattice: a standing figure is scattered by up to 0.32 m and turned by up to 0.3 rad, deterministically per figure
    if(!s.path?.length&&!s.to&&s.action!=='guard') {
      const m=.32*this.options.unitsPerMetre;
      position.x+=(random(s.seed+51)-.5)*2*m;position.z+=(random(s.seed+52)-.5)*2*m;yaw+=(random(s.seed+53)-.5)*.6;
    }
    const k=this.options.unitsPerMetre*(.92+.15*random(s.seed+3))*(s.kind==='child'?.72:s.kind==='youth'?.91:1);
    return { position, yaw, k };
  }
  /** Two figures never stand in one body (REVIEW3 new 9: two walkers read as one two-headed man at palace 1 and 7): any
   *  pair closer than `separation` metres is pushed apart along the line between them, half each, a few relaxation passes. */
  private separate(states: Map<FigureSpec,{position:THREE.Vector3;yaw:number;k:number}>) {
    const sep=(this.options.separation??0.85)*this.options.unitsPerMetre;
    if(sep<=0||states.size<2)return;
    const list=[...states.values()];
    for(let pass=0;pass<3;pass++) {
      const grid=new Map<string,number[]>();
      list.forEach((st,i)=>{const key=`${Math.floor(st.position.x/sep)}:${Math.floor(st.position.z/sep)}`;const l=grid.get(key)??[];l.push(i);grid.set(key,l);});
      let moved=false;
      list.forEach((a,i)=>{
        const cx=Math.floor(a.position.x/sep),cz=Math.floor(a.position.z/sep);
        for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const j of grid.get(`${cx+dx}:${cz+dz}`)??[]) {
          if(j<=i)continue;
          const b=list[j]!;
          if(Math.abs(a.position.y-b.position.y)>1.5*this.options.unitsPerMetre)continue;
          let ox=b.position.x-a.position.x,oz=b.position.z-a.position.z;const d=Math.hypot(ox,oz);
          if(d>=sep)continue;
          if(d<1e-4){ox=1;oz=0.37;}else{ox/=d;oz/=d;}
          const push=(sep-d)/2;
          a.position.x-=ox*push;a.position.z-=oz*push;b.position.x+=ox*push;b.position.z+=oz*push;moved=true;
        }
      });
      if(!moved)break;
    }
  }
  update(t: number, camera?: THREE.Camera) {
    const matrix=new THREE.Matrix4(), rotation=new THREE.Quaternion(), scale=new THREE.Vector3();
    const eye=camera?this.worldToLocal(camera.getWorldPosition(new THREE.Vector3())):null;
    const states=new Map<FigureSpec,{position:THREE.Vector3;yaw:number;k:number}>();
    const shown:{mesh:THREE.InstancedMesh;specs:FigureSpec[]}[]=[];
    for(const b of this.batches) {
      const {mesh,specs}=b;
      if(eye&&mesh.boundingSphere) {
        const sphere=mesh.boundingSphere;
        mesh.visible=eye.distanceTo(sphere.center)-sphere.radius<(this.options.animateRadius??90)*this.options.unitsPerMetre;
      }
      if(!mesh.visible)continue;
      shown.push(b);
      for(const s of specs)if(!states.has(s))states.set(s,this.stateAt(s,t));
    }
    this.separate(states);
    const up=new THREE.Vector3(0,1,0);
    for(const {mesh,specs} of shown) {
      specs.forEach((s,i)=>{
        const st=states.get(s)!;
        rotation.setFromAxisAngle(up,st.yaw);scale.setScalar(st.k);matrix.compose(st.position,rotation,scale);mesh.setMatrixAt(i,matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
    }
  }
}
