// The same tailored people as render/walkers.ts, each as one mesh whose colours are painted on it (scripts/pack-cast.mjs, crowd-*.glb), frozen at varied moments of their authored clips and instanced.
// Crowds do not need hundreds of skeleton mixers; snapshotting preserves faces, robes and grounded bind poses.
import { compass } from './compass.ts';
import * as THREE from 'three';
import { bindCavity } from './figures.ts';
import { CONTACT } from './quality.ts';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadModel } from './render/life.ts';
import { holdLevel, ownLevels } from './phone-lod.ts';
import { CROWD, crowdClock, crowdShadow, footOf, shadowOf } from './figure-motion.ts';
import { alikeDye, alikeHead, outFromBehind, ownNumber, unlike } from './neighbours.ts';
import { RobedCrowd, type CrowdOpts, type FigureSpec } from './robed-figures.ts';
type Rig = 'young' | 'elder' | 'woman' | 'priest';
// two men in turn; the choice hangs on the same seed as the pose, so it makes no more batches
const kindOf = (s: Pick<FigureSpec,'kind'|'seed'>): Rig => s.kind === 'woman' ? 'woman' : s.kind === 'priest' || s.kind === 'levite' ? 'priest' : s.kind === 'elder' ? 'elder' : s.kind === 'youth' || s.kind === 'child' || s.seed % 2 === 0 ? 'young' : 'elder';
type Stance = { position: THREE.Vector3; yaw: number; k: number; fixed?: boolean };
// A standing crowd is not one pose: standers alternate between idle and looking about, listeners between looking and idle
const clipOf = (s: FigureSpec) => s.path || s.to ? 'walk' : ['sing','read','trumpet'].includes(s.action) ? 'speak' : s.action === 'listen' ? (s.seed % 3 === 0 ? 'idle' : 'look') : s.action === 'stand' || s.action === 'walk' ? (['look','idle','speak','idle','look','idle'] as const)[s.seed % 6]! : 'idle';
const random = (n: number) => { const h = Math.sin(n*127.1+311.7)*43758.5453; return h-Math.floor(h); };
export interface RigPart { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; feet?: THREE.Vector3[] }
// Every phase of a given immutable source starts from the same bind box.
// Avoid skinning all its vertices again just to find the same height.
const bindBounds = new WeakMap<THREE.Group, THREE.Box3>();
/** Points that lie on one another (a file splits them where paint or picture coordinates change), by the first of them; one list per source mesh. */
const twins = new WeakMap<THREE.BufferGeometry, Uint32Array>();
/** Light falls on a posed figure by the shape it has now: normals worked out afresh, in full numbers (the file's are packed in bytes, and what is computed
 *  into those rounds to a few directions, which made faces and folds coarse), and one normal for all the points that share a place. */
export function poseNormals(g: THREE.BufferGeometry, source: THREE.BufferGeometry) {
  g.deleteAttribute('normal'); g.computeVertexNormals();
  let one = twins.get(source);
  if (!one) {
    const p = source.attributes.position!, seen = new Map<string, number>(); one = new Uint32Array(p.count);
    for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`, f = seen.get(k); if (f === undefined) { seen.set(k, i); one[i] = i; } else one[i] = f; }
    twins.set(source, one);
  }
  const n = g.attributes.normal!.array as Float32Array;
  for (let i = 0; i < one.length; i++) { const f = one[i]!; if (f !== i) for (let c = 0; c < 3; c++) n[f * 3 + c]! += n[i * 3 + c]!; }
  for (let i = 0; i < one.length; i++) { const f = one[i]! * 3; if (one[i] === i) { const l = Math.hypot(n[f]!, n[f + 1]!, n[f + 2]!) || 1; n[f]! /= l; n[f + 1]! /= l; n[f + 2]! /= l; } else { n[i * 3] = n[f]!; n[i * 3 + 1] = n[f + 1]!; n[i * 3 + 2] = n[f + 2]!; } }
}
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
    poseNormals(geo, mesh.geometry); geo.computeBoundingBox(); geo.computeBoundingSphere();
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
export const DYED: readonly (readonly [number,number,number])[] = [[.42,.56,.86],[.60,.72,.95],[.60,.28,.18],[.66,.50,.36],[.60,.68,.46],[1.05,.82,.46]];
/** the dye each wears once his neighbours are known (RigCrowd dresses its people when they load); everybody who draws them asks clothTint */
const worn = new WeakMap<object, THREE.Color>();
export function clothTint(s: Pick<FigureSpec,'seed'|'kind'>): THREE.Color {
  return worn.get(s) ?? dyeOf(s);
}
function dyeOf(s: Pick<FigureSpec,'seed'|'kind'>): THREE.Color {
  const v=.86+.26*random(s.seed+8);
  if (kindOf(s as FigureSpec)==='priest') return new THREE.Color(v*1.12,v*1.11,v*1.08);          // white linen, all of them
  const list=random(s.seed+21)<.34?DYED:UNDYED, c=list[Math.floor(random(s.seed+34)*list.length)]!;
  return new THREE.Color(c[0]*v,c[1]*v,c[2]*v);
}
/** One finish for every crowd: painted skin and hair as they are, cloth in its wearer's dye, trim, girdle and mantle each a step from the tunic. */
const finish = new Map<string, THREE.MeshStandardMaterial>();
export function crowdFinish(pace = 0, holds = false, bearded = false): THREE.MeshStandardMaterial {
  const which = `${pace}:${pace > 0 && holds}:${bearded}`, made = finish.get(which); if (made) return made;
  const uniforms = { crTime: crowdClock, crPace: { value: pace }, crHold: { value: holds ? 1 : 0 }, crBeard: { value: bearded ? 1 : 0 } };
  const m = new THREE.MeshStandardMaterial({ name: 'Crowd person', roughness: .82, metalness: 0, side: THREE.DoubleSide });
  finish.set(which, m); crowdShadow(m, uniforms); m.userData.uniforms = uniforms;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    // vHair: the packed colours are few and exact: iris .013, lips and brows .026, hair .039, beard .051, skin above .09
    // `centroid`: a triangle smaller than a pixel is otherwise read outside itself, where its paint runs below nothing: black specks on far faces
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 figure; uniform float crTime, crPace, crHold, crBeard; centroid varying vec4 vFigure; varying float vHair; varying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFigure=vec4(figure.rgb*figure.rgb,figure.a*255.); vBody=position; { float l=dot(vFigure.rgb,vec3(1./3.)); vHair=step(.02,l)*step(l,.06)*step(vFigure.a,.5)*step(1.3,position.y)*(l<.031?.55*crBeard*(1.-step(1.555,position.y)*step(position.y,1.665)):1.); }' + CROWD);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float crBeard; centroid varying vec4 vFigure; varying float vHair; varying vec3 vBody;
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
  m.customProgramCacheKey = () => 'crowd-person-3';
  return m;
}
const WHITE = new THREE.Color(1,1,1);
/** Metres a second a walker is moved along. */
const paceOf = (s: FigureSpec) => s.path?.length ? s.speed ?? .35 : s.to ? .45 : 0;
/** Metres from the middle of his way at which he goes out and comes back: at its end he walks round, he does not spin. */
const BEND = .36;
/** Metres up to which each level of a figure is drawn (phone-lod-pack.mjs), and the level its shadow takes. */
const PICTURE=[5,12,25,50,Infinity], SHADOW: [number,number][]=[[6,2],[11,3],[Infinity,4]];
/** one triangle list per model, shared by all its poses */
const lists = new Map<Rig,THREE.BufferAttribute>();
const templates = new Map<string,Promise<RigPart[]>>();
function template(kind: Rig, clip: string, phase: number, activity: FigureSpec) {
  const key = `${kind}:${clip}:${phase}:${activity.props?.length?activity.action:''}:${(activity.props??[]).join(",")}:${clip==='walk'?paceOf(activity):0}`;
  if (!templates.has(key)) templates.set(key,loadModel(`/models/walkers/crowd-${kind}.glb`).then(src => {
    const parts=snapshotRig(src,clip==='walk'?'idle':clip,phase,kind==='woman'?1.63:1.72,activity), body=parts[0]!, lods=body.geometry.userData.lodIndex as THREE.BufferAttribute[]|undefined;
    body.material=crowdFinish(clip==='walk'?paceOf(activity):0,!!activity.props?.length,kind==='elder'||kind==='priest');
    if(lods&&body.geometry.index) { const all=ownLevels(body.geometry,[body.geometry.index,...lods].map(a=>a.array),PICTURE.slice(0,-1),lists.get(kind)); lists.set(kind,all); }
    return parts;
  }));
  return templates.get(key)!;
}
/** In a walk whose picture is turned (compass.ts) each of them is turned back, on his own feet, or a guard would hold his spear in the left hand:
 *  the mesh is reflected across x, and each place in it is given reflected too, so he stands and faces where the plan puts him. */
const turnBack = (m: THREE.Matrix4) => { if (compass.side < 0) { const e = m.elements; for (const i of [1, 2, 4, 8, 12]) e[i] = -e[i]!; } return m; };
export class RigCrowd extends THREE.Group {
  readonly ready: Promise<void>;
  readonly specs: readonly FigureSpec[];
  readonly walking = { near: Infinity, far: 0 };
  private paths = new Map<FigureSpec,{lengths:number[];total:number}>();
  /** the ground under a walker's way, every `step` from one bend to the other, and what a standing one was moved up or down by */
  private ways = new Map<FigureSpec,{at:number[][];step:number}>();
  private stands = new Map<FigureSpec,number>();
  private aside = new Map<FigureSpec,{x:number;z:number}>();
  /** the moment (0 to 5) each is shown at, once his neighbours are known */
  private moment = new Map<FigureSpec,number>();
  private batches: { mesh:THREE.InstancedMesh; specs:FigureSpec[]; tiers?:THREE.InstancedMesh[] }[]=[];
  constructor(specs: FigureSpec[], private readonly options: CrowdOpts) {
    super(); this.name='Walker-rig crowd (illustrative)'; this.userData.dynamic=true; this.userData.bakeIgnore=true; this.userData.walking=this.walking;
    // Filter individual positions, not an entire procession's route just because one point passes a tour camera.
    const clearance = (options.minClear ?? 3)*options.unitsPerMetre;
    this.specs = specs.filter(s => !options.keepClear?.some(c => Math.hypot(s.x-c.x,s.z-c.z)<clearance && !s.path));
    for(const s of this.specs)if(s.path?.length) {
      const lengths=s.path.slice(1).map((p,i)=>new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...s.path![i]!)));
      this.paths.set(s,{lengths,total:lengths.reduce((a,b)=>a+b,0)});
    }
    // those who stand together before one of the tour's eyes are all to be seen from it
    const still=this.specs.filter(s=>!s.fixed&&!s.path&&!s.to), metre=options.unitsPerMetre;
    if(options.keepClear)outFromBehind(still.map(s=>this.stateAt(s,0).position),options.keepClear,{reach:15*metre,room:.5*metre,most:1.1*metre,crowd:16,apart:(options.separation??.85)*metre}).forEach((by,i)=>{if(by.x||by.z)this.aside.set(still[i]!,by);});
    this.ready=this.load();
    // The page awaits ready and reports failures; collider-only fixtures intentionally have no asset I/O.
    void this.ready.catch(()=>{});
  }
  private readonly cast = (s: FigureSpec) => `${kindOf(s)}:${clipOf(s)}`;
  private readonly hold = (s: FigureSpec) => { const held=(s.props??[]).join(","); return `:${held&&s.action}:${held}`; };
  private readonly cellOf = (s: FigureSpec) => { const cell=(this.options.cell??25)*this.options.unitsPerMetre; return `${Math.floor(s.x/cell)}:${Math.floor(s.z/cell)}`; };
  /** Nobody beside a man in the same cloth, at the same moment of the same clip, or with the same head. The moments are those his cell already draws, so it costs no more draws. */
  private dress() {
    const own=(s: FigureSpec)=>s.seed%6-(s.seed%6)%(6/(this.options.poses??6)), group=(s: FigureSpec)=>this.cast(s)+this.hold(s)+this.cellOf(s), drawn=new Map<string,Set<number>>();
    for(const s of this.specs){const k=group(s),l=drawn.get(k);if(l)l.add(own(s));else drawn.set(k,new Set([own(s)]));}
    const states=new Map(this.specs.map(s=>[s,this.stateAt(s,0)] as const));this.separate(states);
    const people=this.specs.map(s=>({s,x:states.get(s)!.position.x,z:states.get(s)!.position.z})), metre=this.options.unitsPerMetre;
    const wears=unlike(people,3.2*metre,({s})=>{
      const cast=this.cast(s),plain=s.kind==='priest'||s.kind==='levite',moments=[own(s),...[...drawn.get(group(s))!].filter(m=>m!==own(s))];
      return Array.from({length:9},(_,k)=>dyeOf(k?{...s,seed:s.seed+k*101}:s)).flatMap(dye=>moments.map(moment=>({cast,plain,moment,dye})));
    },(a,b,d)=>{
      const beside=1.4-d/(3.2*metre), one=a.cast.split(':')[0]===b.cast.split(':')[0];
      return beside*((a.cast===b.cast&&a.moment===b.moment?2:0)+(a.plain||b.plain?0:2*alikeDye(a.dye,b.dye))+(one?alikeHead(a.dye,b.dye):0));
    });
    this.specs.forEach((s,i)=>{worn.set(s,wears[i]!.dye);this.moment.set(s,wears[i]!.moment);});
  }
  private async load() {
    this.dress();
    const groups=new Map<string,FigureSpec[]>();
    for (const s of this.specs) { const key=`${this.cast(s)}:${this.moment.get(s)}${this.hold(s)}:${this.cellOf(s)}`, list=groups.get(key)??[];list.push(s);groups.set(key,list); }
    await Promise.all([...groups].map(async ([key,specs])=>{
      const [kind,clip,p]=key.split(':');
      const parts=await template(kind as Rig,clip!,Number(p)/6,specs[0]!);
      for(const part of parts) {
        const mesh=new THREE.InstancedMesh(part.geometry,part.material,specs.length);
        if (part.feet) {
          mesh.userData.contactPerson = true;
          mesh.userData.contactFeet = part.feet;
          if(clip==='walk'){const pace=paceOf(specs[0]!);mesh.userData.contactStep=(dye: THREE.Color,side: number,scale: number)=>footOf(side,ownNumber(dye),pace,scale);}
        }
        mesh.scale.x=compass.side; mesh.name=key; mesh.userData.dynamic=true;mesh.userData.bakeIgnore=true;
        mesh.castShadow=mesh.receiveShadow=true; mesh.customDepthMaterial=shadowOf(part.material); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        // a basket is not dyed with its bearer's coat
        mesh.userData.plain=!part.feet; specs.forEach((s,i)=>mesh.setColorAt(i,part.feet?clothTint(s):WHITE));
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
        m.scale.x=compass.side;m.name=b.mesh.name;m.customDepthMaterial=b.mesh.customDepthMaterial;m.userData={...b.mesh.userData};m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.setColorAt(0,new THREE.Color());m.instanceColor!.setUsage(THREE.DynamicDrawUsage);m.count=0;m.visible=false;
        // Only the visible copy supplies the soles. A second copy casts into the sun maps.
        if (picture === null) { delete m.userData.contactPerson; delete m.userData.contactFeet; }
        holdLevel(m,picture,shadow);this.add(m);return m;
      });
      b.mesh.visible=false;b.mesh.removeFromParent();
    }
  }
  private sort(tiers: THREE.InstancedMesh[], specs: FigureSpec[], states: Map<FigureSpec,Stance>, eye: THREE.Vector3, camera: THREE.Camera) {
    const metre=this.options.unitsPerMetre, e=camera.projectionMatrix.elements, lens=1.235/Math.max(e[5]!,.1), up=new THREE.Vector3(0,1,0), q=new THREE.Quaternion(), size=new THREE.Vector3(), matrix=new THREE.Matrix4(), at=new THREE.Vector3();
    const put=(m: THREE.InstancedMesh, s: FigureSpec)=>{m.setMatrixAt(m.count,matrix);m.setColorAt(m.count,m.userData.plain?WHITE:clothTint(s));m.count++;};
    for(const m of tiers)m.count=0;
    for(const s of specs) {
      const st=states.get(s)!;q.setFromAxisAngle(up,st.yaw);turnBack(matrix.compose(st.position,q,size.setScalar(st.k)));
      const d=eye.distanceTo(st.position)/metre*lens; at.copy(st.position).applyMatrix4(this.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      put(tiers[PICTURE.length+Math.max(0,SHADOW.findIndex(([to])=>d<to))]!,s);
      if(at.z<2&&Math.abs(at.x)<-at.z/e[0]!+2.5)put(tiers[PICTURE.findIndex(to=>d<to)]!,s);
    }
    for(const m of tiers) { m.visible=m.count>0;if(!m.visible)continue;m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true;m.computeBoundingSphere(); }
  }
  /** The ground as his body follows it: over a stair he rises steadily, not by whole steps. Only for people whose place was given at the ground. */
  private wayOf(s: FigureSpec, D: number, fx: number, fz: number, R: number) {
    let way=this.ways.get(s); if(way!==undefined)return way.at.length?way:null;
    const ground=this.options.ground, u=this.options.unitsPerMetre; way={at:[],step:.2*u}; this.ways.set(s,way);
    if(!ground||Math.abs(ground(s.x,s.z)-s.y)>.05*u)return null;
    const n=Math.ceil((D+2*R)/way.step)+1, floor=this.options.drawn??ground, raw=[-R,R].map(q=>Array.from({length:n+4},(_,i)=>floor(s.x+fx*((i-2)*way!.step-R)-fz*q,s.z+fz*((i-2)*way!.step-R)+fx*q)));
    for(let i=0;i<n;i++)way.at.push(raw.map(l=>(l[i]!+l[i+1]!+l[i+2]!+l[i+3]!+l[i+4]!)/5));
    return way;
  }
  /** Where a figure stands at time t (before separation): its place, heading and scale. */
  stateAt(s: FigureSpec, t: number) {
    const position=new THREE.Vector3(s.x,s.y,s.z);let yaw=s.yaw+Math.PI;
    if(s.path?.length) {
      const {lengths,total}=this.paths.get(s)!;
      let at=((s.pathAt??0)+t*(s.speed??0.35)*this.options.unitsPerMetre)%Math.max(total,.001);
      for(let j=0;j<lengths.length;j++) {const len=lengths[j]!;if(at<=len||j===lengths.length-1) {const a=new THREE.Vector3(...s.path[j]!),b=new THREE.Vector3(...s.path[j+1]!);position.lerpVectors(a,b,len?at/len:0);break;}at-=len;}
      // he faces along the way a little before and after him, so a corner is a bend
      const near=(d: number)=>{let w=Math.max(0,Math.min(total-.001,((s.pathAt??0)+t*(s.speed??.35)*this.options.unitsPerMetre)%Math.max(total,.001)+d));for(let j=0;j<lengths.length;j++){if(w<=lengths[j]!||j===lengths.length-1){const a=s.path![j]!,b=s.path![j+1]!,k=lengths[j]?w/lengths[j]!:0;return [a[0]+(b[0]-a[0])*k,a[2]+(b[2]-a[2])*k] as const;}w-=lengths[j]!;}return [position.x,position.z] as const;}, h=.6*this.options.unitsPerMetre, [ax,az]=near(-h),[bx,bz]=near(h);
      if(Math.hypot(bx-ax,bz-az)>1e-3)yaw=Math.atan2(bx-ax,bz-az);
    } else if(s.to) {
      // out on one side of the way and back on the other, round at each end in a small bend, at one pace, so his feet always have ground passing under them
      const u=this.options.unitsPerMetre, dx=s.to[0]-s.x, dz=s.to[2]-s.z, D=Math.max(Math.hypot(dx,dz),.001), fx=dx/D, fz=dz/D, R=Math.min(BEND*u,D), bend=Math.PI*R;
      const at=(t*paceOf(s)*u+(s.phase??random(s.seed))*2*(D+bend))%(2*(D+bend)), back=at>=D+bend, d=back?at-D-bend:at, a=Math.max(0,d-D)/R, turn=back?-1:1;
      const along=Math.min(d,D)+R*Math.sin(a), side=R*Math.cos(a), go=back?D-along:along;
      position.set(s.x+fx*go-fz*side*turn, s.y+(s.to[1]-s.y)*Math.max(0,Math.min(1,go/D)), s.z+fz*go+fx*side*turn);
      yaw=Math.atan2(fx*turn,fz*turn)+a;
      const way=this.wayOf(s,D,fx,fz,R); if(way) { const q=Math.max(0,Math.min(way.at.length-1.001,(go+R)/way.step)), i=Math.floor(q), across=(side*turn/R+1)/2, a0=way.at[i]!, a1=way.at[i+1]!; position.y=(a0[0]!+(a1[0]!-a0[0]!)*(q-i))*(1-across)+(a0[1]!+(a1[1]!-a0[1]!)*(q-i))*across; }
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
    for(const [s,by] of this.aside){const st=states.get(s);if(st){st.position.x+=by.x;st.position.z+=by.z;}}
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
        mesh.visible=Math.hypot(eye.x*compass.side-sphere.center.x,eye.y-sphere.center.y,eye.z-sphere.center.z)-sphere.radius<(this.options.animateRadius??90)*this.options.unitsPerMetre;
        if(!mesh.visible)for(const m of b.tiers??[])m.visible=false;
      }
      if(!mesh.visible)continue;
      shown.push(b);
      for(const s of specs)if(!states.has(s))states.set(s,this.stateAt(s,t));
    }
    this.separate(states);
    // scattered over a slope or a step, a standing man goes up or down with the ground he came to
    const ground=this.options.ground, floor=this.options.drawn??ground;
    if(ground&&floor)for(const [s,st] of states)if(!s.to&&!s.path?.length&&!s.fixed) {
      let by=this.stands.get(s);if(by===undefined)this.stands.set(s,by=Math.abs(ground(s.x,s.z)-s.y)<.05*this.options.unitsPerMetre?floor(st.position.x,st.position.z)-s.y:0);
      st.position.y+=by;
    }
    if(eye) {   // how near and how far off anybody walks before the eye, in metres: the sun's shadows of those places are drawn again (render/shadows.ts follow)
      const walking=this.walking;walking.near=Infinity;walking.far=0;
      for(const [s,st] of states)if(s.to||s.path?.length){const d=eye.distanceTo(st.position)/this.options.unitsPerMetre;walking.near=Math.min(walking.near,d);walking.far=Math.max(walking.far,d);}
    }
    const up=new THREE.Vector3(0,1,0);
    for(const {mesh,specs,tiers} of shown) {
      if(tiers&&eye){this.sort(tiers,specs,states,eye,camera!);continue;}
      specs.forEach((s,i)=>{
        const st=states.get(s)!;
        rotation.setFromAxisAngle(up,st.yaw);scale.setScalar(st.k);mesh.setMatrixAt(i,turnBack(matrix.compose(st.position,rotation,scale)));
      });
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
    }
  }
}
