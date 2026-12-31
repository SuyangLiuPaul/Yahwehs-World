// The finish of the tailored people (public/models/walkers/cast-*.glb, packed by scripts/pack-cast.mjs): eyes with a cornea over
// a sunken iris, skin that lets light bleed red past the shadow's edge, hair, and cloth dyed part by part. The ideas for skin and
// eye (blood under the skin, refraction at the cornea, a wet lid edge) follow https://github.com/EddizEge/nobody; no code or data of it.
// Everything is a MeshStandardMaterial, so the walk's own light, shadow, probe and grade apply unchanged.
import * as THREE from 'three';
import type { Stage } from './stage.ts';

export type CastName = 'young' | 'elder' | 'priest' | 'father' | 'mason' | 'smith' | 'woman' | 'maid' | 'mother';
/** three models; age, skin, hair and dye tell their wearers apart */
export const CAST_FILE: Record<CastName, string> = { young: 'cast-young', elder: 'cast-elder', priest: 'cast-elder', father: 'cast-elder', mason: 'cast-elder', smith: 'cast-young', woman: 'cast-woman', maid: 'cast-woman', mother: 'cast-woman' };
interface Look {
  skin: THREE.ColorRepresentation; hair: number[]; beard: number[]; grey: number; iris: string; stubble: number; covered: boolean;
  /** tunic, trim, girdle, mantle or veil, cap, sash */
  dye: string[]; bands: boolean;
  /** how much of the picture's colour the skin keeps: sun on a fully coloured skin was orange, and everyone's alike */
  tone: number;
  /** the same head made another man's (FORM below), in metres or shares: [nose forward, nose wider, nose bridge, jaw wider, chin longer, cheeks fuller, brow heavier, beard longer] */
  form?: number[];
  /** 0 to 1: the lines of forehead, eyes and cheeks */
  age?: number;
}
/** What Scripture leaves open (colours of a man's tunic, the bonnet's form) is illustrative. The priest's coat is linen (Ex 39:27),
 *  his girdle blue, purple and scarlet with fine linen (Ex 39:29). */
export const LOOKS: Record<CastName, Look> = {
  young: { skin: '#c6b3a2', hair: [1.15, .86, .68], beard: [1, .8, .62], grey: 0, iris: '#2e190b', stubble: .8, covered: false, dye: ['#a98a62', '#5e3a2c', '#5b4028', '#8a7a5c', '#ffffff', '#5b4028'], bands: false, tone: 0.66 },
  elder: { skin: '#beaa99', hair: [1.2, .95, .8], beard: [.21, .16, .13], grey: .55, iris: '#27160b', stubble: .35, covered: false, dye: ['#f0e9da', '#d3cab6', '#ffffff', '#f0e9da', '#cdc4b1', '#ffffff'], bands: true, tone: 0.58, form: [0.0045, -0.1, 0.0045, -0.07, 0.002, -0.0045, 0.0025, 0.35], age: 1 },
  priest: { skin: '#a58c78', hair: [1.2, .95, .8], beard: [.12, .085, .065], grey: 0, iris: '#27160b', stubble: .5, covered: false, dye: ['#f4eee0', '#d3cab6', '#ffffff', '#f4eee0', '#cdc4b1', '#ffffff'], bands: true, tone: 0.7, form: [-0.0045, 0.34, -0.0015, 0.12, -0.003, 0.0045, -0.001, -0.62], age: 0.12 },
  woman: { skin: '#cdb9aa', hair: [1.1, .8, .62], beard: [1, 1, 1], grey: 0, iris: '#2b170a', stubble: 0, covered: true, dye: ['#7d4c3a', '#c7a878', '#8d7350', '#cdbd9f', '#ffffff', '#8d7350'], bands: false, tone: 0.64 },
  father: { skin: '#b19a86', hair: [1.2, .95, .8], beard: [.21, .16, .13], grey: .75, iris: '#2a180c', stubble: .3, covered: false, dye: ['#8d755a', '#4d392c', '#8b6b44', '#8d755a', '#ffffff', '#8b6b44'], bands: false, tone: 0.62, form: [0.001, 0.22, 0.002, 0.07, 0.004, 0.001, 0.003, 0.1], age: 0.8 },
  mason: { skin: '#9c8370', hair: [1, .74, .58], beard: [.10, .07, .05], grey: .08, iris: '#24140a', stubble: .5, covered: false, dye: ['#8f8472', '#5a4a3a', '#4c3626', '#8f8472', '#ffffff', '#4c3626'], bands: false, tone: 0.72, form: [0.003, 0.02, 0.003, 0.1, 0.003, -0.004, 0.002, -0.35], age: 0.35 },
  smith: { skin: '#ae9683', hair: [.95, .7, .55], beard: [1, .8, .62], grey: 0, iris: '#301b0d', stubble: 1, covered: false, dye: ['#5c6660', '#35302a', '#7a5a38', '#5c6660', '#ffffff', '#7a5a38'], bands: false, tone: 0.74, form: [0.0025, 0.24, 0.0035, 0.1, 0.004, 0.0015, 0.0025, 0], age: 0.15 },
  maid: { skin: '#bfa796', hair: [1.1, .8, .62], beard: [1, 1, 1], grey: 0, iris: '#321c0e', stubble: 0, covered: true, dye: ['#59687a', '#d0bf9a', '#a08a68', '#ddd2bb', '#ffffff', '#a08a68'], bands: false, tone: 0.7, form: [-0.0025, -0.08, -0.001, -0.05, -0.002, 0.0025, -0.001, 0], age: 0 },
  mother: { skin: '#b7a190', hair: [1.1, .8, .62], beard: [1, 1, 1], grey: 0, iris: '#28160a', stubble: 0, covered: true, dye: ['#94805f', '#6c4a34', '#5f4a38', '#8a5646', '#ffffff', '#5f4a38'], bands: false, tone: 0.62, form: [0.002, 0.12, 0.0025, 0.03, 0.001, -0.001, 0.001, 0], age: 0.6 },
};
interface Eye { c: number[]; r: number; front: number[] }

const VERT = /* glsl */`
attribute vec4 castPart; varying vec4 vCast; varying vec3 vBind; varying vec2 vThread;
#ifdef CAST_EYE
varying vec3 vEx; varying vec3 vEy; varying vec3 vEz;
#endif
`;
const NOISE = /* glsl */`
varying vec4 vCast; varying vec3 vBind; varying vec2 vThread;
float castHash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float castNoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(castHash(i),castHash(i+vec2(1,0)),f.x),mix(castHash(i+vec2(0,1)),castHash(i+vec2(1,1)),f.x),f.y); }
float castNoise3(vec3 p){ p=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*p; float k=floor(p.z),f=fract(p.z); return mix(castNoise(p.xy+k*17.3),castNoise(p.xy+(k+1.)*17.3),f*f*(3.-2.*f)); }
// a height in metres, turned into a tilt of the normal
vec3 castBump(vec3 n,float h){ vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g); }
`;
/** diffuse light past the terminator: red travels furthest under skin (r, g, b: how far the light wraps) */
const WRAP = (w: string) => /* glsl */`
void RE_Direct_Cast(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight o){
  RE_Direct_Physical(l,p,n,v,cn,m,o);
  float nl=dot(n,l.direction); vec3 w=${w};
  o.directDiffuse+=(clamp((vec3(nl)+w)/((1.+w)*(1.+w)),0.,1.)-saturate(nl)/(1.+w))*l.color*BRDF_Lambert(m.diffuseColor);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Cast
`;
/** On the ark's decks (no fog, no room probe) a person is lit by the sky's map alone, black on the side away from it: the walls give some light back. */
const INDOORS = /* glsl */`
#if defined( USE_ENVMAP ) && defined( RE_IndirectDiffuse ) && defined( FOG_EXP2 )
if ( walkEnv.enabled > .5 && walkEnv.probeOn < .5 && fogDensity < 1e-5 ) iblIrradiance = max( iblIrradiance, .6 * getIBLIrradiance( - geometryNormal ) );
#endif
`;
/** What moves on a person beyond the clip: the loose cloth and the eyes. */
export interface Flow {
  /** x: how far the shoulders have turned ahead of the skirt (radians); y: how much of a stride (0 to 1); z: where in the stride (radians); w: seconds */
  cloth: THREE.IUniform<THREE.Vector4>;
  /** where the eyes rest, across and up, in radii of the ball */
  gaze: THREE.IUniform<THREE.Vector2>;
}
export const newFlow = (): Flow => ({ cloth: { value: new THREE.Vector4() }, gaze: { value: new THREE.Vector2() } });

/** The skirt from the belt down and the free ends of a veil, in the bind pose (metres, twice the packed units), before the bones carry them:
 *  the hem comes round after the shoulders and swings from side to side with the step, and the back panel trails and clears the calf. */
export const CLOTH = /* glsl */`
{ vec3 b=vBind; float part=floor(castPart.g*255.+.5), veil=step(2.5,part)*step(part,3.5);
  float fall=mix(smoothstep(.95,.12,b.y),.55*smoothstep(1.62,1.10,b.y),veil), back=smoothstep(.02,-.10,b.z);
  float air=sin(flow.w*1.25+b.y*6.+b.x*3.)*.6+sin(flow.w*2.1+b.x*17.+b.y*4.)*.4;
  vec3 m=vec3(b.z,0.,-b.x)*flow.x*.8*fall;
  m.x+=fall*(.005*air+.010*flow.y*sin(flow.z-.7));
  m.z+=fall*(.004*air-flow.y*(.016+.010*sin(2.*flow.z))*mix(back,1.,veil));
  transformed+=.5*m; }
`;

/** Once a frame: `t` the person's own clock, `turned` radians since the last frame, `walk` 0 to 1, `stride` 0 to 1 through the clip; `met`: someone stands before them. */
export function flowOn(f: Flow, t: number, who: number, dt: number, turned: number, walk: number, stride: number, met: boolean) {
  const c = f.cloth.value;
  c.set(THREE.MathUtils.clamp((c.x + turned) * Math.exp(-5 * dt), -.4, .4), walk, stride * Math.PI * 2, t % 1000);
  // Eyes rest on a thing for a second or two and then go to the next, quickly. With someone before them they stay near his.
  const beat = 1.7 + who * .13 % .9, n = Math.floor(t / beat), dart = (k: number) => { const h = Math.sin((n + k * 57) * 12.9898 + who * 78.233) * 43758.5453; return (h - Math.floor(h)) * 2 - 1; };
  const k = 1 - Math.exp(-28 * dt), reach = met ? .05 : .2;
  f.gaze.value.x += (dart(1) * reach - f.gaze.value.x) * k;
  f.gaze.value.y += ((dart(2) - .4) * reach * .4 - f.gaze.value.y) * k;
}

type Shader = THREE.WebGLProgramParametersWithUniforms;
/** The upper lid turned down over the ball: `lid` 0 (as packed) to 1 (shut). The same turn as scripts/pack-cast.mjs restLids. */
const LID = (lash: boolean) => /* glsl */`
{ vec3 b=transformed*2.; int n=b.x<0.?0:1; vec3 c=eyeAt[n].xyz; float r=eyeAt[n].w; vec3 q=b-c; float d=length(q.yz)/r, side=abs(q.x)/r, e=atan(q.y,q.z);
  if(lid>0.&&q.z>0.&&side<1.15&&d>.5&&d<${lash ? '1.9' : '1.5'}&&e>-.05){
    float k=clamp((side-.35)/.8,0.,1.), w=${lash ? '1.' : 'clamp((e+.05)/.12,0.,1.)*(1.-clamp((e-.3)/.8,0.,1.))*(1.-clamp((d-1.14)/.2,0.,1.))'}, a=lid*.62*w*(1.-k*k);
    transformed.yz=.5*(c.yz+vec2(q.y*cos(a)-q.z*sin(a),q.z*cos(a)+q.y*sin(a))); } }
`;
/** One head, several men: the nose, jaw, chin, cheeks, brow and beard moved in the bind pose, the eyes left where they are. All that lies on the
 *  face (skin, brows, lashes, beard) is moved alike. The normals follow by differences. */
const FORM = /* glsl */`
uniform float form[8]; uniform float formEye; uniform float formBeard;
vec3 castForm(vec3 b){
  float x=b.x, a=abs(b.x), y=b.y-formEye, front=smoothstep(.02,.10,b.z);
  if(y<-.24||y>.05||b.z<-.02) return b;
  float tip=exp(-pow((y+.040)/.015,2.)), ridge=exp(-pow(x/.0125,2.))*smoothstep(.125,.150,b.z), wing=exp(-pow((y+.047)/.011,2.))*exp(-pow(x/.022,4.))*smoothstep(.115,.140,b.z);
  b.z+=form[0]*tip*exp(-pow(x/.016,2.))*smoothstep(.13,.155,b.z)+form[2]*ridge*exp(-pow((y+.016)/.012,2.));
  b.x+=x*form[1]*wing+x*form[3]*exp(-pow((y+.092)/.034,2.))*front;
  float chin=smoothstep(-.080,-.112,y)*exp(-pow(x/.040,2.))*front; b.y-=form[4]*chin; b.z+=.5*form[4]*chin;
  float cheek=exp(-pow((a-.046)/.020,2.)-pow((y+.046)/.022,2.))*front; b+=form[5]*cheek*vec3(sign(x)*.75,0.,.65);
  b.z+=form[6]*exp(-pow((a-.026)/.024,2.)-pow((y-.017)/.008,2.))*front;
  if(formBeard>.5){ float low=max(0.,-.100-y); b.y-=low*form[7]; b.x*=1.+min(0.,form[7])*.25*smoothstep(0.,.05,low); b.z-=low*max(0.,-form[7])*.25; }
  return b;
}
`;
const FORM_NORMAL = /* glsl */`
{ vec3 b0=position*2., t1=normalize(cross(objectNormal,abs(objectNormal.y)<.9?vec3(0,1,0):vec3(1,0,0))), t2=cross(objectNormal,t1);
  if(abs(b0.y-formEye)<.24){ vec3 f0=castForm(b0); objectNormal=normalize(cross(castForm(b0+t1*.0015)-f0,castForm(b0+t2*.0015)-f0)); } }
`;
function patch(mat: THREE.MeshStandardMaterial, key: string, uniforms: Record<string, THREE.IUniform>, o: { pars?: string; colour?: string; rough?: string; normal?: string; lit?: string; wrap?: string; lid?: string; form?: boolean; flow?: boolean }) {
  mat.onBeforeCompile = (s: Shader) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = VERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCast=castPart; vBind=position*2.; vThread=uv*8.;' + (o.lid ?? ''));
    if (o.form) s.vertexShader = FORM + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + FORM_NORMAL).replace('vBind=position*2.;', 'vBind=position*2.; transformed=.5*castForm(vBind);');
    if (o.flow) s.vertexShader = 'uniform vec4 flow;\n' + s.vertexShader.replace('vThread=uv*8.;', 'vThread=uv*8.;' + CLOTH);
    if (o.lid) s.vertexShader = 'uniform vec4 eyeAt[2]; uniform float lid;\n' + s.vertexShader;
    if (key === 'eye') s.vertexShader = s.vertexShader.replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
#ifdef USE_SKINNING
vEx=normalMatrix*(skinMatrix*vec4(1,0,0,0)).xyz; vEy=normalMatrix*(skinMatrix*vec4(0,1,0,0)).xyz; vEz=normalMatrix*(skinMatrix*vec4(0,0,1,0)).xyz;
#endif`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + (o.pars ?? ''));
    const after = (chunk: string, code?: string) => { if (code) f = f.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
    after('map_fragment', o.colour); after('roughnessmap_fragment', o.rough); after('normal_fragment_maps', o.normal);
    after('lights_fragment_maps', INDOORS); after('lights_physical_pars_fragment', o.wrap); after('lights_physical_fragment', o.lit);
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => `cast-${key}${o.lid ? '-lid' : ''}${o.form ? '-form' : ''}`;
  return mat;
}
const times = (t: THREE.Texture | null) => { if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); t.anisotropy = 8; } return t; };   // the packer halves the UVs thrice (UV_SCALE)

function finishOf(name: string, look: Look, src: THREE.MeshStandardMaterial, lid: THREE.IUniform<number>, far: THREE.IUniform<number>, flow: Flow, eyes?: Eye[]): THREE.MeshStandardMaterial {
  const eyeAt = { value: (eyes ?? []).map((e) => new THREE.Vector4(e.c[0], e.c[1], e.c[2], e.r)) }, lids: Record<string, THREE.IUniform> = eyes ? { eyeAt, lid } : {}, eyeY = eyes ? (eyes[0]!.c[1]! + eyes[1]!.c[1]!) / 2 : 1.63;
  const form = !!look.form, forms: Record<string, THREE.IUniform> = look.form ? { form: { value: look.form }, formEye: { value: eyeY }, formBeard: { value: name === 'beard' || name === 'wisps' ? 1 : 0 } } : {};
  const map = times(src.map), normalMap = times(src.normalMap);
  const base = { map, normalMap, metalness: 0, side: THREE.DoubleSide };
  if (name === 'skin') return patch(new THREE.MeshStandardMaterial({ ...base, name: 'Cast skin', color: look.skin, side: THREE.FrontSide, roughness: .5, normalScale: new THREE.Vector2(.5, .5) }), 'skin',
    { ...lids, ...forms, tone: { value: look.tone }, greying: { value: look.grey }, capped: { value: look.bands ? 1 : 0 }, age: { value: look.age ?? 0 }, eyeY: { value: eyeY }, stubble: { value: look.stubble }, covered: { value: look.covered ? 1 : 0 }, far, browY: { value: look.covered ? .0135 : .0075 }, eyeAt2: { value: eyeAt.value.length ? eyeAt.value : [new THREE.Vector4(0, -9, 0, 1), new THREE.Vector4(0, -9, 0, 1)] } }, {
    pars: 'uniform float tone; uniform float greying; uniform float capped; uniform float age; uniform float far; uniform float browY; uniform vec4 eyeAt2[2]; uniform float eyeY; uniform float stubble; uniform float covered;',
    colour: /* glsl */`
      vec3 fp=vec3(vBind.x,vBind.y-eyeY,vBind.z); float onHead=smoothstep(-.17,-.14,fp.y), front=smoothstep(.02,.07,vBind.z);
      diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,tone);
      // crevices keep the red of light that has been through the skin, instead of going grey
      diffuseColor.rgb*=pow(vec3(clamp(vCast.r,.3,1.)),vec3(.92,1.08,1.14));
      // blood and melanin are uneven: patches of a centimetre or two, freckles of a millimetre
      float blotch=castNoise3(vBind*62.), fleck=castNoise3(vBind*640.), fleck2=castNoise3(vBind*1500.);
      diffuseColor.rgb*=mix(vec3(1.05,.93,.90),vec3(.95,1.03,1.04),blotch)*(.90+.12*fleck+.08*fleck2);
      float warm=onHead*(exp(-dot(fp-vec3(sign(fp.x)*.043,-.040,.12),fp-vec3(sign(fp.x)*.043,-.040,.12))/.0006)+exp(-dot(fp.xy-vec2(0,-.045),fp.xy-vec2(0,-.045))/.00018)*front);
      diffuseColor.rgb*=mix(vec3(1),vec3(1.05,.86,.84),.6*warm);
      // sun and tiredness round the eye sockets
      float socket=onHead*front*exp(-pow((abs(fp.x)-.030)/.017,2.)-pow((fp.y+.004)/.013,2.)); diffuseColor.rgb*=mix(vec3(1),vec3(.80,.72,.72),.55*socket);
      float lines=0.;
      if(age>0.){   // forehead, the corners of the eyes, the bags under them, and the fold from the nose to the mouth
        float ax=abs(fp.x), wob=.003*castNoise(vec2(fp.x*38.,fp.y*18.));
        lines=pow(.5+.5*sin((fp.y+wob+.5*ax*ax)*628.),5.)*smoothstep(.022,.032,fp.y)*(1.-smoothstep(.060,.070,fp.y))*(1.-smoothstep(.030,.050,ax))*.5;
        vec2 crow=vec2(ax-.043,fp.y+.001); lines+=.42*pow(.5+.5*sin(atan(crow.y,crow.x)*9.+4.*wob*40.),3.)*smoothstep(.003,.007,length(crow))*(1.-smoothstep(.012,.022,length(crow)))*step(0.,crow.x);
        lines+=.8*exp(-pow((fp.y+.017-.55*(ax-.030)*(ax-.030)/.030+wob*.4)/.0014,2.))*smoothstep(.014,.020,ax)*(1.-smoothstep(.038,.046,ax));
        vec2 fa=vec2(.019,-.040), fb=vec2(.034,-.074), fd=fb-fa; float ft=clamp(dot(vec2(ax,fp.y)-fa,fd)/dot(fd,fd),0.,1.);
        lines+=exp(-pow(length(vec2(ax+wob*.4,fp.y)-fa-fd*ft-vec2(.003*sin(ft*3.14),0.))/.0021,2.))*(1.-.6*ft);
        lines*=age*onHead*front; diffuseColor.rgb*=1.-.26*min(1.,lines);
      }
      if(stubble>0.){
        float ax=abs(fp.x), top=mix(-.054,-.030,smoothstep(.022,.062,ax))-.012*smoothstep(.030,.010,ax)*smoothstep(-.02,.0,fp.y);
        float lips=length(vec2(fp.x/.027,(fp.y+.070)/.0095));
        float jaw=(1.-smoothstep(top-.024,top+.010,fp.y+.010*(blotch-.5)))*smoothstep(-.158,-.098,fp.y)*smoothstep(.85,1.25,lips)*smoothstep(-.005,.03,vBind.z);
        float px=length(fwidth(vBind)); float hairs=mix(smoothstep(.35,.75,castNoise3(vBind*1700.)),.5,smoothstep(.0002,.0006,px));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.021,.016),jaw*stubble*mix(.50,1.,hairs)*mix(.8,1.,blotch));
      }
      { // hair thins out over a centimetre of skin instead of ending at a cut edge: short single hairs, no two at one slant, following the jaw where it is a beard
        float low=smoothstep(.005,-.018,fp.y), rim=castNoise(fp.xy*170.)*.6+castNoise(fp.xy*430.)*.4, near=vCast.b+.30*(rim-.5);
        vec2 rp=vec2(atan(vBind.x,vBind.z-.02)*.085,vBind.y), rd=normalize(mix(vec2(sign(fp.x)*(.25+6.*abs(fp.x)),-1.),vec2(sign(fp.x)*(1.1-9.*abs(fp.x)),-1.),low));
        float roots=0.; for(int k=0;k<3;k++){ float t=(float(k)-1.)*.42+.5*(castNoise(rp*90.+float(k)*7.)-.5); vec2 d=mat2(cos(t),sin(t),-sin(t),cos(t))*rd;
          roots=max(roots,smoothstep(mix(.50,.62,low),mix(.74,.86,low),castNoise(vec2(dot(rp,vec2(-d.y,d.x))*1150.+float(k)*31.,dot(rp,d)*210.+float(k)*13.)))); }
        float mouth=smoothstep(.95,1.45,length(vec2(fp.x/.027,(fp.y+.070)/.0105))), skinny=smoothstep(.00035,.0009,length(fwidth(vBind)));
        roots=mix(roots,mix(.62,.42,low),skinny);
        float dense=smoothstep(.72,1.,near), thin=mix(smoothstep(.12,.66,near),smoothstep(.42,.92,near)*mouth,low);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.035,.024,.018),vec3(.075,.062,.054),low*greying),thin*mix(mix(.30,.10,low)+mix(.64,.80,low)*roots,.92,dense*mix(1.,.55,low))); }
      { if(capped>.5){ vec3 cq=vBind-vec3(0.,1.655,.035); float cu=atan(cq.x,cq.z), under=.16*cos(cu)-.07-atan(cq.y,length(cq.xz)); diffuseColor.rgb*=mix(.36,1.,smoothstep(-.02,.16,under)); } }   // the soft shadow under the rolled edge of a priest's cap (scripts/pack-cast.mjs cap)
      if(far>.5&&vBind.z>.06){   // past the distance where the eyes and brows are drawn as hairs and balls: painted on, or the sockets gape
        vec4 ball=eyeAt2[vBind.x<0.?0:1]; vec2 q=(vBind.xy-ball.xy)/ball.w; float open=1.-smoothstep(.75,1.05,length(q*vec2(1.,2.3)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.022,.013,.009),vec3(.24,.19,.16),smoothstep(.36,.50,length(q))),open);
        float bx=abs(fp.x), band=1.-smoothstep(.0022,.0048,abs(fp.y-browY-.002*smoothstep(.010,.030,bx)+.003*smoothstep(.040,.060,bx)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.030,.022),.75*band*smoothstep(.008,.014,bx)*(1.-smoothstep(.050,.060,bx)));
      }
      if(covered>.5){   // the parted hair under a woman's veil, drawn on the head (the model has none there)
        float edge=.060-.55*fp.x*fp.x/.09-.9*max(0.,abs(fp.x)-.045); float strands=castNoise(vec2(atan(fp.x,fp.y+.02)*160.,length(fp.xy)*14.));
        float h=smoothstep(edge-.004,edge+.006,fp.y+.006*(strands-.5))+(1.-smoothstep(.045,.06,vBind.z))*onHead*step(.056,abs(fp.x)); h=clamp(h,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.014,.010)*(.5+1.3*strands)*(1.-.5*exp(-fp.x*fp.x/.000004)),h);
      }`,
    rough: 'roughnessFactor=clamp(roughnessFactor+.14*(fleck-.5)+.16*(1.-vCast.r)-.07*warm+.1*(blotch-.5)+.05,.46,.85);',
    normal: 'normal=castBump(normal,(castNoise3(vBind*1150.)+.5*castNoise3(vBind*2300.))*.00016+castNoise3(vBind*vec3(170.,330.,170.))*.00022-.0011*lines);',
    lit: 'material.specularColor*=.7; material.specularColorBlended*=.7;', wrap: WRAP('vec3(.19,.095,.065)'), lid: eyes && LID(false), form,
  });
  if (name === 'eye' && eyes) {
    const ax = eyes.map((e) => new THREE.Vector2((e.front[0]! - e.c[0]!) / e.r, (e.front[1]! - e.c[1]!) / e.r));
    const m = new THREE.MeshStandardMaterial({ name: 'Cast eye', color: 0xffffff, roughness: .07, metalness: 0, side: THREE.FrontSide }); m.defines = { ...m.defines, CAST_EYE: '' };
    return patch(m, 'eye', { eyeAt, eyeAxis: { value: ax }, gaze: flow.gaze, irisColour: { value: new THREE.Color(look.iris) } }, {
      pars: 'uniform vec4 eyeAt[2]; uniform vec2 eyeAxis[2]; uniform vec2 gaze; uniform vec3 irisColour; varying vec3 vEx; varying vec3 vEy; varying vec3 vEz;',
      colour: /* glsl */`
        int eyeN=vBind.x<0.?0:1; vec3 eq=(vBind-eyeAt[eyeN].xyz)/eyeAt[eyeN].w; vec2 ed=eq.xy-eyeAxis[eyeN]-gaze; const float IR=.395;
        vec3 ev=normalize(vViewPosition); vec3 ee=vec3(dot(ev,normalize(vEx)),dot(ev,normalize(vEy)),dot(ev,normalize(vEz)));
        float er=length(ed)/IR, inIris=1.-smoothstep(.93,1.06,er);
        vec2 ei=ed-ee.xy/1.376/max(ee.z,.35)*.17*max(0.,1.-er*er); float ir=length(ei)/IR, ia=atan(ei.y,ei.x);
        float fibre=castNoise(vec2(ia*21.,ir*2.5))*.6+castNoise(vec2(ia*57.,ir*5.+7.))*.4;
        // the iris is lit from the far side of the cornea: brighter opposite the light above
        vec3 iris=irisColour*(.45+1.5*fibre)*mix(1.5,.75,smoothstep(.35,.95,ir))*(1.+.55*smoothstep(.2,-.9,ei.y/IR));
        iris*=1.-.72*smoothstep(.74,1.,ir); iris=mix(vec3(.004),iris,smoothstep(.34,.41,ir));
        float vein=smoothstep(.62,.9,castNoise(vec2(atan(ed.y,ed.x)*14.,er*4.)))*smoothstep(1.3,2.3,er);
        vec3 sclera=mix(vec3(.33,.295,.26),vec3(.27,.16,.125),smoothstep(1.35,2.35,abs(ed.x)/IR)); sclera=mix(sclera,vec3(.45,.13,.09),.28*vein);
        diffuseColor.rgb=mix(sclera,iris,inIris);
        // the lids and lashes shade the ball, most under the upper one
        diffuseColor.rgb*=mix(.30,1.,smoothstep(.62,.12,eq.y-eyeAxis[eyeN].y))*mix(.55,1.,smoothstep(-.62,-.30,eq.y-eyeAxis[eyeN].y))*mix(.5,1.,smoothstep(.95,.5,abs(eq.x)));`,
      rough: 'roughnessFactor=mix(.16,.06,1.-smoothstep(1.,1.25,length(ed)/.395));',
    });
  }
  const hair = name === 'hair' || name === 'beard' || name === 'brow' || name === 'lash';
  if (hair) {
    const fine = name === 'brow' || name === 'lash';
    const k = name === 'beard' ? look.beard : name === 'hair' ? look.hair : [1, 1, 1];
    const m = new THREE.MeshStandardMaterial({ ...base, name: `Cast ${name}`, roughness: .58, alphaTest: fine ? .06 : .36, alphaToCoverage: !fine, transparent: fine, depthWrite: !fine });   // brows and lashes: single hairs, blended
    if (name === 'brow') { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; }
    m.color.setRGB(k[0]!, k[1]!, k[2]!);
    return patch(m, fine ? 'fine' : name, { ...(name === 'lash' ? lids : {}), ...forms, greying: { value: name === 'lash' ? 0 : look.grey }, capped: { value: look.bands ? 1 : 0 } }, {
      pars: 'uniform float greying; uniform float capped;',
      colour: 'diffuseColor.rgb=clamp(diffuseColor.rgb,vec3(.006,.004,.003),vec3(.10,.072,.052)); float strand=dot(diffuseColor.rgb,vec3(.6,.3,.1)); float side=smoothstep(.02,.075,abs(vBind.x))*.6+.4; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.188,.175)*clamp(strand*26.,.25,1.8),greying*side*smoothstep(.012,.05,strand)); diffuseColor.rgb*=.8+.4*castNoise3(vBind*vec3(300.,60.,300.)); diffuseColor.rgb*=mix(.45,1.,vCast.r);'
        // the edge of the picture breaks up into locks instead of ending in one line
        + (fine ? '' : 'float rim=1.-smoothstep(.45,.98,diffuseColor.a), lock=castNoise(vec2(atan(vBind.x,vBind.z-.02)*230.,vBind.y*55.+vBind.z*40.)); diffuseColor.a*=mix(1.,.2+1.35*lock,rim);{ if(capped>.5){ vec3 cq=vBind-vec3(0.,1.655,.035); float cu=atan(cq.x,cq.z), under=.16*cos(cu)-.07-atan(cq.y,length(cq.xz)); diffuseColor.rgb*=mix(.36,1.,smoothstep(-.02,.16,under)); } }'),
      lit: name === 'beard' ? 'vec3 dry=vec3(.42,.36,.30); material.specularColor*=dry; material.specularColorBlended*=dry;' : 'material.specularColor*=.8; material.specularColorBlended*=.8;', wrap: WRAP('vec3(.22,.18,.15)'), lid: name === 'lash' && eyes ? LID(true) : undefined, form,
    });
  }
  if (name === 'wisps') {
    const m = new THREE.MeshStandardMaterial({ name: 'Cast wisps', roughness: .6, side: THREE.DoubleSide }); m.color.setRGB(.034, .021, .014);
    return patch(m, 'wisps', { ...forms, greying: { value: look.grey } }, { form, pars: 'uniform float greying;', colour: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.29),greying*step(.6,castNoise(vBind.xy*600.)));' });
  }
  const cloth = new THREE.MeshStandardMaterial({ ...base, name: 'Cast cloth', roughness: .9, normalScale: new THREE.Vector2(.45, .45) });
  return patch(cloth, 'cloth', { flow: flow.cloth, dye: { value: look.dye.map((c) => new THREE.Color(c)) }, bands: { value: look.bands ? 1 : 0 } }, {
    flow: true, pars: 'uniform vec3 dye[6]; uniform float bands;',
    colour: /* glsl */`
      int part=int(vCast.g*255.+.5); vec3 yarn=dye[part];
      if(bands>.5&&(part==2||part==5)){ float t=part==2?vThread.y*3.95:vThread.x*2.94, b=fract(t), e=fwidth(t);
        vec3 blue=vec3(.030,.050,.170),purple=vec3(.110,.022,.105),scarlet=vec3(.300,.026,.020),white=vec3(.62,.56,.45);
        yarn=mix(blue,white,smoothstep(.30-e,.30+e,b)); yarn=mix(yarn,purple,smoothstep(.33-e,.33+e,b)); yarn=mix(yarn,white,smoothstep(.64-e,.64+e,b)); yarn=mix(yarn,scarlet,smoothstep(.67-e,.67+e,b)); yarn=mix(yarn,white,smoothstep(.97-e,.97+e,b)); }
      if(part==3&&!gl_FrontFacing) diffuseColor.rgb*=.62;   // the inside of a veil, seen past the face
      // hand-spun yarn takes dye unevenly; dust lies on the hem
      float slub=castNoise(vec2(vBind.y*260.,vBind.x*9.+vBind.z*9.))*.5+castNoise(vBind.xy*13.+vBind.z*7.)*.5;
      vec3 weave=bands>.5?mix(vec3(.56),diffuseColor.rgb,.55):diffuseColor.rgb; if(bands<.5) yarn=mix(vec3(dot(yarn,vec3(.3,.6,.1))),yarn,.85); diffuseColor.rgb=yarn*weave*(bands>.5?1.55:2.35)*mix(.84,1.1,slub)*mix(.42,1.,smoothstep(.36,.95,vCast.r));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.20,.13),.34*smoothstep(.34,.10,vBind.y)*(.5+.5*castNoise(vBind.xz*40.)));`,
    normal: 'if(part!=2&&part!=4){ float girth=atan(vBind.x,vBind.z-.04)*2.2+abs(vBind.x)*4.; float fold=castNoise(vec2(girth*4.+.9*castNoise(vBind.xy*7.),vBind.y*2.6))*.007+castNoise(vec2(girth*11.+2.*castNoise(vBind.xy*9.),vBind.y*7.))*.0032; normal=castBump(normal,fold); } diffuseColor.rgb*=1.+.45*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);',   // the nap catches light at the edge
    lit: 'material.specularColor*=.45; material.specularColorBlended*=.45;', wrap: WRAP('vec3(.14,.12,.10)'),
  });
}

/** Give a freshly cloned person its finish and its simpler forms. */
export function dressCast(root: THREE.Object3D, name: CastName) {
  const look = LOOKS[name], lid = { value: 0 }, far = { value: 0 }, flow = newFlow(), parts: { mesh: THREE.Mesh; forms: THREE.BufferGeometry[] }[] = [];
  let eyes: Eye[] | undefined; root.traverse((o) => { eyes ??= o.userData.eyes as Eye[] | undefined; });
  root.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    if (mesh.name === 'cap' && !look.bands) { mesh.visible = false; mesh.userData.off = true; mesh.castShadow = false; return; }   // the priests' alone
    const from = mesh.geometry, src = mesh.material as THREE.MeshStandardMaterial;
    const form = (index: THREE.BufferAttribute | null) => {
      const g = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(from.attributes)) g.setAttribute(k === 'color' ? 'castPart' : k, a);
      if (index) g.setIndex(index); g.boundingBox = from.boundingBox; g.boundingSphere = from.boundingSphere; return g;
    };
    const lods = (from.userData.lodIndex ?? []) as THREE.BufferAttribute[], forms = [from.index, ...lods].map(form);
    if (forms.length === 2) forms.unshift(forms[0]!);   // the phone's file starts at the second form
    mesh.material = finishOf(mesh.name, look, src, lid, far, flow, eyes);
    mesh.geometry = forms[0]!; mesh.receiveShadow = true; mesh.castShadow = !['eye', 'lash', 'brow', 'wisps'].includes(mesh.name);
    parts.push({ mesh, forms });
  });
  return Object.assign(parts, { lid, far, flow });
}
export type Dressed = ReturnType<typeof dressCast>;

/** How far the lids are down at time `t` (seconds): a blink of a fifth of a second every three to six, now and then twice. */
export function blink(t: number, who: number): number {
  const beat = 4.3 + (who * .37) % 1.3, n = Math.floor(t / beat), h = Math.abs(Math.sin(n * 12.9898 + who * 78.233) * 43758.5453) % 1;
  const one = (at: number) => { const u = (t - n * beat - at) / .2; return u <= 0 || u >= 1 ? 0 : u < .35 ? u / .35 : (1 - u) / .65; };
  return Math.max(one(.2 + h * (beat - 1.2)), h > .78 ? one(.5 + h * (beat - 1.2)) : 0);
}

/** Scale a person to `height` with the feet at the origin; the bones first, or the bind scale is counted twice (3 m tall). */
export function standUp(model: THREE.Object3D, height: number) {
  model.updateMatrixWorld(true);
  model.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).computeBoundingBox(); });
  const box = new THREE.Box3().setFromObject(model); model.scale.multiplyScalar(height / (box.max.y - box.min.y));
  const scaled = new THREE.Box3().setFromObject(model), centre = scaled.getCenter(new THREE.Vector3());
  model.position.set(-centre.x, -scaled.min.y, -centre.z);
}

/** Which form at which distance (metres). A phone starts at the second: at arm's length its screen gives the face 500 pixels. */
export function castLevel(distance: number, phone: boolean, was = 0) {
  const near = phone ? 0 : 7, far = phone ? 9 : 20, slack = .6;
  const level = distance < near ? 0 : distance < far ? 1 : 2;
  return level < was && distance > (was === 1 ? near : far) - slack ? was : level;
}
export function showLevel(parts: Dressed, level: number) {
  parts.far.value = level > 1 ? 1 : 0;
  for (const { mesh, forms } of parts) {
    mesh.visible = !(level > 1 && ['lash', 'brow', 'wisps', 'eye'].includes(mesh.name));
    mesh.geometry = forms[Math.min(level, forms.length - 1)]!;
  }
}
export function castShadows(stage: Stage, parts: Dressed) {
  for (const { mesh, forms } of parts) if (forms.length > 1) stage.cascades?.castWith(mesh, forms[forms.length - 1]!);
}
