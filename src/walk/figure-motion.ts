// What a member of a crowd does beyond the one moment he is a picture of (rig-crowd.ts): his step, his breath, the turn of his head. All of it in the vertex shader,
// for the picture and for the shadow alike. The people who are met close to have clips for that (render/cast.ts).
import * as THREE from 'three';

/** Seconds for every crowd on the page. */
export const crowdClock = { value: 0 };
/** How far before and behind the hip a foot is set down (metres): the ground passes under it at the pace he is moved along, so it stands still on it. */
export const REACH = .15, LIFT = .05;
const RATE = Math.PI / (2 * REACH);
/** One foot of a walker: metres before his hip, and above the ground. `side` -1 his right, 1 his left; `own` his number, `scale` his size. The shader below does the same. */
export function footOf(side: number, own: number, pace: number, scale: number, t = crowdClock.value): [ahead: number, up: number] {
  const beat = t * pace / scale * RATE + own * 6.2832 * 7, u = ((beat / 6.2832 + (side > 0 ? .5 : 0)) % 1 + 1) % 1;
  if (u < .5) return [REACH * (1 - 4 * u), 0];
  const q = 2 * u - 1; return [REACH * (2 * q * q * (3 - 2 * q) - 1), LIFT * Math.sin(Math.PI * q)];
}
/** Members of a crowd: position in metres, facing +z, feet at 0. Nothing is kept per member: the number comes from the dye, so it stays with him through sorting
 *  and levels. `crPace` metres a second he is moved along (0: he stands), and his legs, skirt and arms go with it (`crHold` 1: his hands are full and stay still).
 *  `crBeard` 1: a grown man with a beard. In turn: one head for several people, longer or broader, and beards of several lengths; a look to a neighbour now and
 *  then, and the breath in the chest; the step, first the legs with the skirt, then the arms. */
export const CROWD = /* glsl */`
#ifdef USE_INSTANCING_COLOR
{ vec3 q=position; float own=fract(dot(instanceColor,vec3(37.7,91.3,53.9))), who=own*6.2832, skin=1.-step(.5,vFigure.a), walks=step(.01,crPace);
  vec4 lot=fract(sin(vec4(1.,2.3,3.7,5.1)*(own*91.7+3.1))*4375.8545);
  float up=smoothstep(1.42,1.50,q.y), dark=1.-smoothstep(.02,.07,dot(vFigure.rgb,vec3(.33)));
  transformed.x*=1.+up*.11*(lot.x-.5); transformed.y+=up*.10*(lot.y-.5)*(q.y-1.50);
  float beard=crBeard*skin*dark*smoothstep(1.56,1.50,q.y)*step(1.30,q.y)*step(0.,q.z); transformed.y+=beard*(lot.z-.35)*.75*(1.56-q.y);
  float look=(1.-walks)*.26*smoothstep(-.2,.7,sin(crTime*.37+who*3.))*sin(crTime*.21+who)*smoothstep(1.36,1.50,q.y);
  transformed.xz+=look*vec2(transformed.z,-transformed.x);
  transformed.z+=.004*sin(crTime*1.5+who)*smoothstep(1.05,1.2,q.y)*(1.-smoothstep(1.32,1.42,q.y))*step(0.,q.z);
  transformed.x+=smoothstep(.95,.2,q.y)*(1.-skin)*.007*sin(crTime*1.4+who+q.y*5.);
  if(walks>.5){
    float beat=crTime*crPace/length((modelMatrix*instanceMatrix)[1].xyz)*${RATE.toFixed(5)}+who*7., reach=mix(.115,.03,skin), side=smoothstep(-reach,reach,q.x), leg=1.-smoothstep(.10,.90,q.y);
    vec2 u=fract(vec2(beat/6.2832,beat/6.2832+.5)), air=step(.5,u), w=max(2.*u-1.,0.);                                   // his right foot, his left
    vec2 ahead=${REACH.toFixed(3)}*mix(1.-4.*u,2.*w*w*(3.-2.*w)-1.,air), lift=${LIFT.toFixed(3)}*sin(3.14159*w);
    transformed.z+=leg*mix(ahead.x,ahead.y,side);
    transformed.y+=leg*mix(lift.x,lift.y,side)-(1.-leg)*.05*abs(ahead.x-ahead.y);
    transformed.x+=smoothstep(.95,.2,q.y)*(1.-skin)*.014*sin(beat-.65);
    float arm=(1.-crHold)*mix(smoothstep(.17,.24,abs(q.x))*smoothstep(.84,.92,q.y),step(.12,abs(q.x))*step(.60,q.y),skin)*max(0.,1.40-q.y);
    transformed.z-=arm*1.9*(q.x<0.?ahead.x:ahead.y);
  } }
#endif
`;

/** The finish of a crowd's shadow: the same people moved the same way, so a man's shadow steps with him. `more` is what the finish itself adds to the shape. */
const shadows = new WeakMap<THREE.Material, THREE.MeshDepthMaterial>();
export function crowdShadow(finish: THREE.Material, uniforms: Record<string, THREE.IUniform>, key = '', pars = '', more = ''): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial(); m.name = 'Crowd shadow';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 figure; uniform float crTime, crPace, crHold, crBeard;${pars}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${more}\nvec4 vFigure=vec4(figure.rgb*figure.rgb,figure.a*255.);\n${CROWD}`);
  };
  m.customProgramCacheKey = () => 'crowd-shadow' + key;
  shadows.set(finish, m); return m;
}
/** What a mesh of this finish casts with; undefined for anything that is not one of a crowd. */
export const shadowOf = (finish: THREE.Material | THREE.Material[]) => Array.isArray(finish) ? undefined : shadows.get(finish);
