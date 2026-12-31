// The same tailored people as render/walkers.ts, each as one mesh whose colours are painted on it (scripts/pack-cast.mjs, crowd-*.glb), frozen at varied moments of their authored clips and instanced.
// Crowds do not need hundreds of skeleton mixers; snapshotting preserves faces, robes and grounded bind poses.
import * as THREE from 'three';
import { bindCavity } from './figures.ts';
import { CONTACT } from './quality.ts';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadModel } from './render/life.ts';
import { holdLevel, ownLevels } from './phone-lod.ts';
import { CROWD, crowdClock } from './figure-motion.ts';
import { RobedCrowd, type CrowdOpts, type FigureSpec } from './robed-figures.ts';
type Rig = 'young' | 'elder' | 'woman' | 'priest';
// two men in turn; the choice hangs on the same seed as the pose, so it makes no more batches
const kindOf = (s: Pick<FigureSpec,'kind'|'seed'>): Rig => s.kind === 'woman' ? 'woman' : s.kind === 'priest' || s.kind === 'levite' ? 'priest' : s.kind === 'elder' ? 'elder' : s.kind === 'youth' || s.kind === 'child' || s.seed % 2 === 0 ? 'young' : 'elder';
type Stance = { position: THREE.Vector3; yaw: number; k: number; fixed?: boolean };
// A standing crowd is not one pose: standers alternate between idle and looking about, listeners between looking and idle
const clipOf = (s: FigureSpec) => s.path || s.to || s.action === 'walk' ? 'walk' : ['sing','read','trumpet'].includes(s.action) ? 'speak' : s.action === 'listen' ? (s.seed % 3 === 0 ? 'idle' : 'look') : s.action === 'stand' ? (['look','idle','speak','idle','look','idle'] as const)[s.seed % 6]! : 'idle';
const random = (n: number) => { const h = Math.sin(n*127.1+311.7)*43758.5453; return h-Math.floor(h); };
export interface RigPart { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; feet?: THREE.Vector3[] }
// Every phase of a given immutable source starts from the same bind box.
// Avoid skinning all its vertices again just to find the same height.
const bindBounds = new WeakMap<THREE.Group, THREE.Box3>();
/** Bake skin deformation into ordinary geometry in metres; leave source materials and the shared rig untouched. */
export function snapshotRig(source: { scene: THREE.Group; animations: THREE.AnimationClip[] }, clipName: string, phase: number, height: number, activity?: Pick<FigureSpec,'action'|'props'>): RigPart[] {
  const model = clone(source.scene) as THREE.Group;
  let bindBox = bindBounds.get(source.scene);
  if (!bindBox) {
    model.updateMatrixWorld(true);
    model.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).computeBoundingBox(); });
    bindBox = new THREE.Box3().setFromObject(model);
    bindBounds.set(source.scene, bindBox);
  }
  const centre = bindBox.getCenter(new THREE.Vector3());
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
    if (CONTACT.self > 0) geo.setAttribute('walkCavity', bindCavity(mesh.geometry));
    const positions = new Float32Array(geo.getAttribute('position').count*3);
    for (let i=0;i<positions.length/3;i++) { mesh.getVertexPosition(i,v); v.applyMatrix4(mesh.matrixWorld).applyMatrix4(normalize); v.toArray(positions,i*3); }
    geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight');
    geo.morphAttributes = {}; // deformation has already been evaluated into position
    geo.deleteAttribute('tangent'); // source tangents belong to the undeformed skin
    if (geo.attributes.color) { geo.setAttribute('figure', mesh.geometry.attributes.color!); geo.deleteAttribute('color'); geo.deleteAttribute('uv'); }
    geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    // Keep the posed toes with the body, never the props. No second scan
    // over the snapshot vertices, even for a long procession.
    const feet = ['LeftToeBase','RightToeBase'].map(name => bone(name)?.matrixWorld)
      .flatMap(m => m ? [new THREE.Vector3().setFromMatrixPosition(m).applyMatrix4(normalize)] : []);
    parts.push({ geometry:geo,material:mesh.material,feet:feet.length === 2 ? feet : undefined });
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
/** One finish for every crowd: painted skin and hair as they are, cloth in its wearer's dye, trim, girdle and mantle each a step from the tunic. */
const finish: THREE.MeshStandardMaterial[] = [];
export function crowdFinish(walks = false, holds = false, bearded = false): THREE.MeshStandardMaterial {
  const which = (walks ? holds ? 2 : 1 : 0) + (bearded ? 3 : 0); if (finish[which]) return finish[which];
  const m = finish[which] = new THREE.MeshStandardMaterial({ name: 'Crowd person', roughness: .82, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { crTime: crowdClock, crPace: { value: walks ? 1 : 0 }, crHold: { value: holds ? 1 : 0 }, crBeard: { value: bearded ? 1 : 0 } });
    // vHair: the packed colours are few and exact: iris .013, lips and brows .026, hair .039, beard .051, skin above .09
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 figure; uniform float crTime, crPace, crHold, crBeard; varying vec4 vFigure; varying float vHair; varying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFigure=vec4(figure.rgb*figure.rgb,figure.a*255.); vBody=position; { float l=dot(vFigure.rgb,vec3(1./3.)); vHair=step(.02,l)*step(l,.06)*step(vFigure.a,.5)*step(1.3,position.y)*(l<.031?.55*crBeard*(1.-step(1.555,position.y)*step(position.y,1.665)):1.); }' + CROWD);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float crBeard; varying vec4 vFigure; varying float vHair; varying vec3 vBody;
float crHash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float crNoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(crHash(i),crHash(i+vec2(1,0)),f.x),mix(crHash(i+vec2(0,1)),crHash(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `
	float crPart=floor(vFigure.a+.5), crCloth=step(.5,crPart); vec3 crDye=vec3(1.);
	#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
	  crDye=vColor.rgb;
	#endif
	float crOwn=fract(dot(crDye,vec3(37.7,91.3,53.9)));   // one number per wearer
	vec3 crStep=crPart<1.5?vec3(1.):crPart<2.5?mix(vec3(.42,.36,.30),vec3(1.5,1.4,1.2),step(.6,crOwn)):crPart<3.5||crPart>5.5?mix(vec3(.55,.42,.30),vec3(.40,.38,.42),crOwn):crPart<4.5?mix(vec3(1.25,1.18,1.02),vec3(.62,.58,.52),crOwn):vec3(1.1);
	float crAge=fract(crOwn*17.3);   // some hair brown, and a grown man's may be grey
	vec3 crHead=crBeard*crAge>.72?mix(vec3(.13,.125,.12),vec3(.23,.222,.21),fract(crOwn*41.)):vec3(.058,.038,.028)*mix(vec3(1.),vec3(1.9,1.45,1.15),crAge);
	diffuseColor.rgb*=mix(vFigure.rgb*mix(.72,1.08,crOwn)*(1.-vHair)+crHead*vHair,min(vFigure.rgb*vec3(.47,.41,.32)*crDye*crStep*mix(.86,1.08,crNoise(vec2(vBody.y*90.,vBody.x*9.+vBody.z*9.))),vec3(.72)),crCloth);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.6,.92,crCloth);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	if(crCloth>.5&&crPart<4.5){ float girth=atan(vBody.x,vBody.z)*2.2, near=1.-smoothstep(.004,.02,length(fwidth(vBody)));
	  float h=(crNoise(vec2(girth*4.+.9*crNoise(vBody.xy*7.),vBody.y*2.6))*.007+crNoise(vec2(girth*11.,vBody.y*7.))*.0032)*near;
	  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1); normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)); }`);
  };
  m.customProgramCacheKey = () => 'crowd-person-2';
  return m;
}
/** Metres up to which each level of a figure is drawn (phone-lod-pack.mjs), and the level its shadow takes. */
const PICTURE=[5,12,25,50,Infinity], SHADOW: [number,number][]=[[6,2],[11,3],[Infinity,4]];
/** one triangle list per model, shared by all its poses */
const lists = new Map<Rig,THREE.BufferAttribute>();
const templates = new Map<string,Promise<RigPart[]>>();
function template(kind: Rig, clip: string, phase: number, activity: FigureSpec) {
  const key = `${kind}:${clip}:${phase}:${activity.props?.length?activity.action:''}:${(activity.props??[]).join(",")}`;
  if (!templates.has(key)) templates.set(key,loadModel(`/models/walkers/crowd-${kind}.glb`).then(src => {
    const parts=snapshotRig(src,clip==='walk'?'idle':clip,phase,kind==='woman'?1.63:1.72,activity), body=parts[0]!, lods=body.geometry.userData.lodIndex as THREE.BufferAttribute[]|undefined;
    body.material=crowdFinish(clip==='walk',!!activity.props?.length,kind==='elder'||kind==='priest');
    if(lods&&body.geometry.index) { const all=ownLevels(body.geometry,[body.geometry.index,...lods].map(a=>a.array),PICTURE.slice(0,-1),lists.get(kind)); lists.set(kind,all); }
    return parts;
  }));
  return templates.get(key)!;
}
export class RigCrowd extends THREE.Group {
  readonly ready: Promise<void>;
  readonly specs: readonly FigureSpec[];
  private paths = new Map<FigureSpec,{lengths:number[];total:number}>();
  private batches: { mesh:THREE.InstancedMesh; specs:FigureSpec[]; tiers?:THREE.InstancedMesh[] }[]=[];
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
    for (const s of this.specs) { const cell=(this.options.cell??25)*this.options.unitsPerMetre, held=(s.props??[]).join(","), pose=s.seed%6-(s.seed%6)%(6/(this.options.poses??6));
      const key=`${kindOf(s)}:${clipOf(s)}:${pose}:${held&&s.action}:${held}:${Math.floor(s.x/cell)}:${Math.floor(s.z/cell)}`; const list=groups.get(key)??[];list.push(s);groups.set(key,list); }
    await Promise.all([...groups].map(async ([key,specs])=>{
      const [kind,clip,p]=key.split(':');
      const parts=await template(kind as Rig,clip!,Number(p)/6,specs[0]!);
      for(const part of parts) {
        const mesh=new THREE.InstancedMesh(part.geometry,part.material,specs.length);
        if (part.feet) {
          mesh.userData.contactPerson = true;
          mesh.userData.contactFeet = part.feet;
        }
        mesh.name=key; mesh.userData.dynamic=true;mesh.userData.bakeIgnore=true;
        mesh.castShadow=mesh.receiveShadow=true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        specs.forEach((s,i)=>mesh.setColorAt(i,clothTint(s)));
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        this.batches.push({mesh,specs}); this.add(mesh);
      }
    }));
    this.update(0);
  }
  /** The phone's way to draw the crowd, once the models have lighter levels (phone-lod.ts): each figure is drawn at the level its own distance asks
   *  for and only if it can be on the picture; shadows come from separate, lighter copies of all of them, so a cached shadow map stays whole when the eye turns. */
  thin() {
    const weave=new Map<string,THREE.BufferAttribute|THREE.InterleavedBufferAttribute>();   // every pose of one rig wears one set of picture coordinates
    for(const b of this.batches) {
      if(b.tiers||b.specs.length===0)continue;
      const g=b.mesh.geometry,uv=g.attributes.uv,key=b.mesh.name.split(':')[0]+':'+uv?.count;
      if(uv&&g.index){if(weave.has(key))g.setAttribute('uv',weave.get(key)!);else weave.set(key,uv);}
      b.tiers=[...PICTURE.map((_,i)=>[i,null] as const),...SHADOW.map((s)=>[null,s[1]] as const)].map(([picture,shadow])=>{
        const m=new THREE.InstancedMesh(b.mesh.geometry,b.mesh.material,b.specs.length);
        m.name=b.mesh.name;m.userData={...b.mesh.userData};m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.setColorAt(0,new THREE.Color());m.instanceColor!.setUsage(THREE.DynamicDrawUsage);m.count=0;m.visible=false;
        // Only the visible copy supplies the soles. A second copy casts into the sun maps.
        if (picture === null) { delete m.userData.contactPerson; delete m.userData.contactFeet; }
        holdLevel(m,picture,shadow);this.add(m);return m;
      });
      b.mesh.visible=false;b.mesh.removeFromParent();
    }
  }
  private sort(tiers: THREE.InstancedMesh[], specs: FigureSpec[], states: Map<FigureSpec,Stance>, eye: THREE.Vector3, camera: THREE.Camera) {
    const metre=this.options.unitsPerMetre, e=camera.projectionMatrix.elements, lens=1.235/Math.max(e[5]!,.1), up=new THREE.Vector3(0,1,0), q=new THREE.Quaternion(), size=new THREE.Vector3(), matrix=new THREE.Matrix4(), at=new THREE.Vector3(), tint=new THREE.Color();
    const put=(m: THREE.InstancedMesh, s: FigureSpec)=>{m.setMatrixAt(m.count,matrix);if(m.castShadow===false)m.setColorAt(m.count,tint.copy(clothTint(s)));m.count++;};
    for(const m of tiers)m.count=0;
    for(const s of specs) {
      const st=states.get(s)!;q.setFromAxisAngle(up,st.yaw);matrix.compose(st.position,q,size.setScalar(st.k));
      const d=eye.distanceTo(st.position)/metre*lens; at.copy(st.position).applyMatrix4(this.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      put(tiers[PICTURE.length+Math.max(0,SHADOW.findIndex(([to])=>d<to))]!,s);
      if(at.z<2&&Math.abs(at.x)<-at.z/e[0]!+2.5)put(tiers[PICTURE.findIndex(to=>d<to)]!,s);
    }
    for(const m of tiers) { m.visible=m.count>0;if(!m.visible)continue;m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true;m.computeBoundingSphere(); }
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
    // (people who listen or stand about: some lean into the talk, by up to 0.43 m and half a radian, others hang back; those at work keep to their place)
    if(!s.fixed&&!s.path?.length&&!s.to&&s.action!=='guard') {
      const social=s.action==='listen'||s.action==='stand', m=(social?.16+.27*random(s.seed+62):.32)*this.options.unitsPerMetre;
      position.x+=(random(s.seed+51)-.5)*2*m;position.z+=(random(s.seed+52)-.5)*2*m;yaw+=(random(s.seed+53)-.5)*(social?1.04:.6);
    }
    const k=this.options.unitsPerMetre*(.915+.165*random(s.seed+3))*(s.kind==='child'?.72:s.kind==='youth'?.91:1);
    return { position, yaw, k, fixed: s.fixed };
  }
  /** Two figures never stand in one body (REVIEW3 new 9: two walkers read as one two-headed man at palace 1 and 7): any
   *  pair closer than `separation` metres is pushed apart along the line between them, half each, a few relaxation passes. */
  private separate(states: Map<FigureSpec,Stance>) {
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
          if(a.fixed&&b.fixed)continue;
          if(Math.abs(a.position.y-b.position.y)>1.5*this.options.unitsPerMetre)continue;
          let ox=b.position.x-a.position.x,oz=b.position.z-a.position.z;const d=Math.hypot(ox,oz);
          if(d>=sep)continue;
          if(d<1e-4){ox=1;oz=0.37;}else{ox/=d;oz/=d;}
          const push=(sep-d)/(a.fixed||b.fixed?1:2);
          if(!a.fixed){a.position.x-=ox*push;a.position.z-=oz*push;}
          if(!b.fixed){b.position.x+=ox*push;b.position.z+=oz*push;}
          moved=true;
        }
      });
      if(!moved)break;
    }
  }
  update(t: number, camera?: THREE.Camera) {
    crowdClock.value=t;
    const matrix=new THREE.Matrix4(), rotation=new THREE.Quaternion(), scale=new THREE.Vector3();
    const eye=camera?this.worldToLocal(camera.getWorldPosition(new THREE.Vector3())):null;
    const states=new Map<FigureSpec,Stance>();
    const shown:typeof this.batches=[];
    for(const b of this.batches) {
      const {mesh,specs}=b;
      if(eye&&mesh.boundingSphere) {
        const sphere=mesh.boundingSphere;
        mesh.visible=eye.distanceTo(sphere.center)-sphere.radius<(this.options.animateRadius??90)*this.options.unitsPerMetre;
        if(!mesh.visible)for(const m of b.tiers??[])m.visible=false;
      }
      if(!mesh.visible)continue;
      shown.push(b);
      for(const s of specs)if(!states.has(s))states.set(s,this.stateAt(s,t));
    }
    this.separate(states);
    const up=new THREE.Vector3(0,1,0);
    for(const {mesh,specs,tiers} of shown) {
      if(tiers&&eye){this.sort(tiers,specs,states,eye,camera!);continue;}
      specs.forEach((s,i)=>{
        const st=states.get(s)!;
        rotation.setFromAxisAngle(up,st.yaw);scale.setScalar(st.k);matrix.compose(st.position,rotation,scale);mesh.setMatrixAt(i,matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
    }
  }
}
