import * as T from 'three';
import { showLost } from '../../walk/render/lost.ts';
import { CameraRig, lookFrame } from './camera.ts';
import { hexRGB, NIGHT_HILL, SKY_N, type Look } from './look.ts';
import { WATER_GLSL, WATERLINE, STILL } from './water.ts';
import { rampFor, OUTLINE_GOLD } from './mesh.ts';
const v3 = (h: string) => new T.Vector3(...hexRGB(h));
const arr3 = (hs: string[]) => hs.map(v3);
/** Ground materials (LOOK-SPEC §2.1): three tones A/B/C, specks, trodden earth, water. */
export interface GroundSet { tones: string[]; dry: string[]; path: string[]; specks: [string, number][]; joints?: string }
export const GROUND: Record<number, GroundSet> = {
    0: { tones: ['#93b44c', '#8aac47', '#9cbc54'], dry: ['#a9b955', '#a0b150', '#b3c25e'], path: ['#cfa970', '#c6a068', '#d8b47c'], specks: [['#6c963c', .014], ['#f6efd9', .004], ['#edc346', .0025]] },
    1: { tones: ['#e3c48b', '#dab87c', '#ecd29e'], dry: ['#e3c48b', '#dab87c', '#ecd29e'], path: ['#d8b97d', '#cfae72', '#e0c58c'], specks: [['#b89a6c', .02], ['#9a9a5a', .006], ['#9a9a5a', 0]] },
    2: { tones: ['#e0cfa6', '#d6c59b', '#e8d9b3'], dry: ['#c9b07a', '#bfa670', '#d3bb86'], path: ['#e0cfa6', '#d6c59b', '#e8d9b3'], specks: [['#8a9a54', .01], ['#8a9a54', 0], ['#8a9a54', 0]], joints: '#c9b78d' },
};
/** B4R3 item 9. A depth step must exceed this many texels to draw an edge line: above the 2 x cot(30 deg) = 3.46 a crease can reach. */
export const EDGE_T = 3.6;
/** B4R4 item 4: the outline of a cast figure is the darkest step of its metal (`bronze@-3`, `gold@-3`). */
export const CAST_INK = { bronze: rampFor('bronze').ramp[0]!, gold: rampFor('gold').ramp[0]! };
/** Width of a ground joint in texels of ground. A band along a ground axis is w x sqrt(2)/2 texels high in every screen column, so w >= sqrt(2) is solid. */
export const JOINT_T = 1.45;
const COMMON = `precision highp float; precision highp int; precision highp sampler2D;
float cls(sampler2D s,vec2 p){return mod(floor(texture(s,p).r*255.+.5),8.);}
float oid(sampler2D s,vec2 p){return floor(floor(texture(s,p).r*255.+.5)/8.);}
float bayerAt(ivec2 p){int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(b[(p.y&3)*4+(p.x&3)])+.5)/16.;}
vec3 recon(mat4 ivp,vec2 p,float d){vec4 w=ivp*vec4(p*2.-1.,d*2.-1.,1.);return w.xyz/w.w;}`;
const VERT = `precision highp float;in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position,1.);}`;
const SHADOW_FRAG = `${COMMON}
uniform sampler2D classes;uniform sampler2D depths;uniform sampler2D heights;uniform vec2 size;uniform mat4 inverseVP;uniform vec2 sun;uniform vec2 hmOrigin;uniform vec2 hmSize;uniform float hmCell;uniform float maxH;
in vec2 uv;out vec4 o;
void main(){vec2 p=floor(uv*size)/size+.5/size;float d=texture(depths,p).r;o=vec4(0.,0.,0.,1.);if(d>=.99999)return;
vec4 cl=texture(classes,p);float c=mod(floor(cl.r*255.+.5),8.),f=mod(floor(cl.g*255.+.5),4.);if(c==5.||c==4.||(c!=1.&&f<.5))return;
vec3 w=recon(inverseVP,p,d);float y=max(0.,w.y);
for(float t=.6;t<115.;t+=(t<14.?.5:1.)){float ry=y+.5317*t;if(ry>maxH)break;vec2 q=(w.xz+sun*t-hmOrigin)/hmCell;ivec2 iq=ivec2(floor(q));if(iq.x<0||iq.y<0||iq.x>=int(hmSize.x)||iq.y>=int(hmSize.y))break;if(texelFetch(heights,iq,0).r>ry+.06){o.r=1.;return;}}}`;
const FINAL_FRAG = `${COMMON}
uniform sampler2D colour;uniform sampler2D classes;uniform sampler2D depths;uniform sampler2D shadows;uniform sampler2D overlay;
uniform vec2 size;uniform mat4 inverseVP;uniform float zoom;uniform float cell;uniform float night;uniform float time;uniform float grid;uniform float hasOverlay;
uniform vec4 coast;uniform float matType;uniform vec2 stream[8];uniform float streamN;uniform vec4 pathSeg[12];uniform float pathN;uniform vec4 site;uniform vec4 noPool;uniform vec4 room;
uniform vec3 tones[3];uniform vec3 dryTones[3];uniform vec3 pathTones[3];uniform vec4 speck[3];uniform vec3 joints;uniform vec3 waterTones[3];uniform vec3 bank;uniform vec3 sparkle;uniform float streamOn;
uniform float floodOn;uniform float brook;uniform float wet;uniform float rain;
uniform mat4 viewProj;uniform vec3 segA[16];uniform vec3 segB[16];uniform vec4 segC[16];uniform float segN;uniform vec3 pegC;
uniform vec3 sky[5];uniform vec3 plain[4];uniform vec3 hillFar;uniform vec3 hillNear;uniform vec3 lineC;uniform float horizon;uniform vec3 bow;uniform vec3 bowI;uniform vec3 still;uniform float swellOn;uniform vec3 flames[8];
in vec2 uv;out vec4 outColor;
const vec3 SHADOW=vec3(.54,.52,.72),SIL=vec3(.68,.66,.76),LRD=vec3(.74,.72,.82),INK=vec3(.34,.32,.40),NIGHT=vec3(.46,.52,.78),NIGHTFIG=vec3(.70,.74,.92);
float h2(vec2 c){uvec2 v=uvec2(ivec2(c)+ivec2(32768));uint h=v.x*1597334677u^v.y*3812015801u;h^=h>>15;h*=2246822519u;h^=h>>13;h*=3266489917u;h^=h>>16;return float(h&0xffffffu)/16777216.;}
float vn(vec2 p,float s){vec2 q=p/s,i=floor(q),f=q-i,u=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x),u.y);}
float fbm1(float x){return vn(vec2(x,3.3),1.)*.65+vn(vec2(x*2.3,9.1),1.)*.35;}
float segD(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float t=clamp(dot(p-a,d)/max(dot(d,d),1e-4),0.,1.);return length(p-a-d*t);}
vec3 pick3(vec3 a[3],float h){return h<.7?a[0]:h<.92?a[1]:a[2];}
const vec3 BOWC[7]=vec3[7](vec3(.851,.439,.369),vec3(.941,.635,.29),vec3(.929,.765,.275),vec3(.545,.722,.298),vec3(.337,.639,.769),vec3(.302,.388,.659),vec3(.463,.341,.49));
/* B4R2 item 5: one flood-water pattern in screen space for the backdrop, the island's water plane and the drowned ground, so no island edge shows (N-P1-1).
   B4R3 item 8: that pattern is swell (long bands, crests on some of them), and the rain is drawn here so a still shows it (engine/water.ts). */${WATER_GLSL}
/* B4R4 item 7 (R3-P1-6): the bow is a half circle that stands inside the safe rectangle (scene.ts setBowUniform, camera.ts bowPlace): bow = centre
   column, feet row, inner radius. It is laid over the sky, the hills, the plain and the island's ground and water alike, and behind everything that
   stands on the ground (the ark, trees, people, beasts): nothing of it is drawn under the row of its feet, and its last six rows fade out. */
vec3 bowOn(vec3 c,ivec2 px){float fx=float(px.x),fy=float(px.y);if(bow.z<=0.||fy>bow.y)return c;float d=length(vec2(fx-bow.x,(fy-bow.y)*1.05))-bow.z;float th=bowI.y;
 if(d>=0.&&d<th*bowI.x){int b=int(floor(d/th));int ci=bowI.z>.5?b:int(vec4(0.,2.,3.,4.)[min(b,3)]);if(bowI.z<.5&&b==4)ci=6;vec3 bc=BOWC[ci];if(night>.5)bc*=vec3(.80,.86,1.);/* N-P3-9: at night the bow is dimmed by the scene's own multiply */
  float foot=bow.y-fy;if(foot>6.||bayerAt(px)<foot/6.)c=mix(c,bc,night>.5?.82:.62);}
 return c;}
vec3 backdrop0(ivec2 px){vec3 nightK=night>.5?NIGHT:vec3(1.);float H=size.y,W=size.x,hz=horizon*H,fx=float(px.x),fy=float(px.y);float bz=bayerAt(px);
if(fy>=hz){float v=min(.999,(fy-hz)/(H*.42))*3.;float i=floor(v);float idx=min(3.,i+(((v-i-.25)/.5)>bz?1.:0.));vec3 c=plain[int(idx)];
 // The plain continues below the diorama edge at every camera/viewport, including the bottom third.
 // Close 70/22/8 tones, a winding footpath, pebbles and clustered tufts: no flat-colour cutoff.
 vec2 land=vec2(fx,fy-hz),cc=floor(land/2.);float h=h2(cc);
 if(wet>.5&&floodOn<.15){/* a6.2: the plain outside the island is wet earth with standing water, no tufts, no flowers (Gen 8:11); at night it takes the island's own multiply */float pud=vn(land,22.)+(vn(land,7.)-.5)*.2;return (pud>.6?(pud>.67?waterTones[2]:waterTones[1]):pathTones[int(h*2.99)]*.92)*nightK;}
 if(floodOn>.15){/* N-P1-1: the flood covers the plain to the horizon, in the water material: no path, no tufts, no pebbles; at night the island's own multiply */return floodWater(px)*nightK;}
 c*=h<.7?1.:h<.92?.97:1.035;
 float path=abs(fx-(W*.18+sin(land.y/58.+1.)*W*.13+land.y*.18));
 if(matType<.5&&path<2.+land.y/H*3.){vec3 pt=pathTones[int(h*2.99)];if(night>.5)pt*=vec3(.34,.42,.62);c=mix(c,pt,.38);}
 float pebble=h2(floor(land)+vec2(87.,13.));if(pebble>.987)c=mix(c,lineC,.32);
 vec2 tuftCell=floor(land/vec2(11.,8.)),local=mod(land,vec2(11.,8.));float tuft=h2(tuftCell+vec2(9.,63.));
 if(tuft>.80&&local.y>4.&&local.y<7.&&abs(local.x-5.)<(local.y<5.?1.:2.))c=mix(c,lineC,matType<.5?.48:.28);
 return c;}
float v=fy/hz*4.;float i=floor(v);float idx=min(4.,i+(((v-i-.3)/.4)>bz?1.:0.));vec3 c=sky[int(idx)];
float oc=smoothstep(.2,.6,floodOn);if(night<.5&&oc>0.){vec3 o0=vec3(.498,.549,.588),o1=vec3(.725,.757,.769);c=mix(c,mix(o0,o1,clamp((fy/hz*4.-.3)/3.4,0.,1.)),oc);}
if(night>.5){if(h2(vec2(fx,fy))>.9965&&fy<hz*.8)c=vec3(.957,.941,.875);}
else if(oc<.5){vec4 cl[4]=vec4[4](vec4(.12,.3,34.,0.),vec4(.44,.16,26.,0.),vec4(.7,.42,40.,0.),vec4(.93,.22,22.,0.));float wd[5]=float[5](1.,.92,.62,.34,.16);
 for(int k=0;k<4;k++){float cx=cl[k].x*W,cy=floor(cl[k].y*hz),dy=cy-fy;if(dy>=0.&&dy<5.&&abs(fx-cx)<cl[k].z*wd[int(dy)]/2.)c=dy<.5?vec3(.902,.937,.914):vec3(.992,.973,.918);}}
float hs=1.-smoothstep(.1,.7,floodOn);float far=hz-(5.+15.*fbm1(fx/58.+3.))*hs,near=hz-(2.+9.*fbm1(fx/26.+11.))*hs;
if(fy>=hz-1.-floor(h2(vec2(floor(fx/2.),5.))*2.2))return floodOn>.5?waterTones[0]*nightK:lineC;if(fy>=near)return hillNear;if(fy>=far)return hillFar;return c;}
vec3 backdrop(ivec2 px){return bowOn(backdrop0(px),px);}
vec3 groundCol(vec2 xz,ivec2 px,vec3 wp){
float cs=cell;vec2 g=floor(xz/cs);float h=h2(g),dummy=0.;vec3 c;
float ds=1e9;if(streamOn>.5){for(int k=0;k<7;k++){if(float(k)>=streamN-1.)break;ds=min(ds,segD(xz,stream[k],stream[k+1]));}ds+=(vn(xz,9.)-.5)*3.;}
float dp=1e9;for(int k=0;k<12;k++){if(float(k)>=pathN)break;dp=min(dp,segD(xz,pathSeg[k].xy,pathSeg[k].zw));}dp+=(vn(xz,5.)-.5)*3.;
float hull=max(max(site.x-xz.x,xz.x-site.z),max(site.y-xz.y,xz.y-site.w))+(vn(xz,7.)-.5)*7.;float bz=bayerAt(px);
if(streamOn>.5&&ds<(brook>.5?2.:5.5)){float band=brook>.5?(ds<1.?1.:2.):ds<2.?0.:ds<4.?(((ds-2.)/2.>bz)?1.:0.):(((ds-4.)/1.5>bz)?2.:1.);float sp=h2(vec2(g.x*3.+1.,g.y+(ds<4.?7.+floor(time/4.)*13.:0.)));c=sp>(brook>.5?.99:.965)?sparkle:waterTones[int(band)];}
else if(streamOn>.5&&ds<(brook>.5?4.:7.))c=bank;
else if(dp<2.6||hull<3.||(hull<9.&&(9.-hull)/6.>bz)){float pb=h2(g+vec2(9.,0.));c=pb>.97?speck[0].rgb*.0+vec3(.66,.54,.37):pick3(pathTones,h);/* B4R1 P2-3: the footpath takes exactly the ground's own night multiply, no extra green tint */}
else if(wet>.5){float pud=vn(xz,16.)+(vn(xz,5.)-.5)*.25;c=pud>.56?(pud>.64?waterTones[2]:waterTones[1]):pick3(pathTones,h);if(pud>.56&&h2(vec2(g.x*3.+1.,g.y+7.+floor(time/4.)*13.))>.99)c=sparkle;}
else{float dry=vn(xz,34.)>.6?1.:0.;c=dry>.5?pick3(dryTones,h):pick3(tones,h);vec2 gs=floor(xz/(cs*.5))+vec2(31.,0.);float f=h2(gs);
 if(f>1.-speck[0].a)c=speck[0].rgb;else if(f<speck[1].a)c=speck[1].rgb;else if(f<speck[1].a+speck[2].a)c=speck[2].rgb;
 if(matType>1.5){float t=${JOINT_T}/zoom;vec2 m=mod(xz,4.);if(m.x<t||m.y<t)c*=.86;/* N-P2-3: a joint is one step darker than its slab, lit or shadowed. B4R3 item 9: it is ${JOINT_T} texels of ground wide, the least that is a solid line on the screen (1 texel wide it met a texel centre in two columns of three: a dotted line) */}}
if(grid>.5){vec2 m=mod(xz+.5,5.);if(m.x<${JOINT_T}/zoom||m.y<${JOINT_T}/zoom)c*=.85;}
return c;}
/* The depth-edge rule for one texel of architecture: 0 none, 1 the lower-right shade, 2 the upper-left highlight. a and b are how much farther the
   upper-left and lower-right neighbours lie, in cubits. On one flat face a+b is 0. Across a crease between a top and a side face it reaches
   2 x cot(30 deg) = 3.46 texels of depth at the worst sub-texel phase and far less at others, which is what drew dotted highlights along every
   crease at the old threshold of 3. EDGE_T is above that bound, so only a true step in depth draws a line. (Straight up and down a crease
   reaches cot(30) + tan(30) = 2.31, under the same bound.) */
const float EDGE_T=${EDGE_T.toFixed(1)};
const float SAME_FACE=.0004; /* two texels of one face differ by less than this in depth at every zoom of the ladder */
const vec3 CAST_INK_BRONZE=vec3(${CAST_INK.bronze.map(v => v.toFixed(4)).join(',')}),CAST_INK_GOLD=vec3(${CAST_INK.gold.map(v => v.toFixed(4)).join(',')});
float edgeK(vec2 q){float dq=texture(depths,q).r;if(dq>=.99999)return 0.;vec4 cq=texture(classes,q);if(mod(floor(cq.r*255.+.5),8.)!=2.||mod(floor(floor(cq.g*255.+.5)/4.),2.)>.5)return 0.;
 vec2 pq=1./size;float a=(texture(depths,q+vec2(-pq.x,pq.y)).r-dq)*2999.9,b=(texture(depths,q+vec2(pq.x,-pq.y)).r-dq)*2999.9;
 /* the same test straight up and down: along an edge that falls to the right the diagonal pair alone meets the step at every other texel (a dotted line) */
 float a2=(texture(depths,q+vec2(0.,pq.y)).r-dq)*2999.9,b2=(texture(depths,q+vec2(0.,-pq.y)).r-dq)*2999.9;if(a2+b2>a+b){a=a2;b=b2;}
 if(a+b<=EDGE_T/zoom)return 0.;return b>=a?1.:2.;}
void main(){
vec2 pp=1./size;vec2 p=floor(uv*size)/size+.5/size;ivec2 px=ivec2(int(gl_FragCoord.x),int(size.y)-1-int(gl_FragCoord.y));ivec2 fragI=ivec2(gl_FragCoord.xy);
float d=texture(depths,p).r;float c=cls(classes,p);vec4 cl=texture(classes,p);vec3 rgb=texture(colour,p).rgb;vec3 wp=vec3(0.);
if(d>=.99999){outColor=vec4(rainOn(backdrop(px),px),1.);if(hasOverlay>.5){vec4 ov=texture(overlay,p);if(ov.a>.5)outColor=vec4(ov.rgb,1.);}return;}
wp=recon(inverseVP,p,d);
float dissolve=0.;
bool fl=floodOn>.15&&(c==1.||c==4.); /* above 3 cubits of flood the ground and the water plane are the one water of the backdrop */
if(!fl&&(c==1.||c==4.)){float dd=max(max(coast.x-wp.x,wp.x-coast.z),max(coast.y-wp.z,wp.z-coast.w))+(vn(wp.xz,26.)-.5)*16.;if(dd>0.&&dd/12.>bayerAt(fragI)){outColor=vec4(rainOn(backdrop(px),px),1.);return;}}
float sh=texture(shadows,p).r;
/* B4R4 item 6 (R3-P1-5 fix 5): inside a cut-away room a shadow is one flat step with a solid edge. The dithered edge of an outdoor shadow, laid over ten thin stands and their floor, was a field of dots. room is the open room's rectangle on the ground (x0, z0, x1, z1); all zero when no room is open. */
bool inRoom=wp.x>room.x&&wp.x<room.z&&wp.z>room.y&&wp.z<room.w;
/* B4R4 item 6 (after looking): inside an open room a shadow's edge is clean. The height map's half-cubit cells left single texels standing out of
   the edge (a comb along the nave floor): a shadowed texel with at most one shadowed neighbour is lit, a lit one with three or more is shadowed. */
if(inRoom){float ns=0.;for(int k=0;k<4;k++){vec2 o=k==0?vec2(-pp.x,0.):k==1?vec2(pp.x,0.):k==2?vec2(0.,-pp.y):vec2(0.,pp.y);if(texture(shadows,p+o).r>.5)ns+=1.;}if(sh>.5&&ns<=1.)sh=0.;else if(sh<.5&&ns>=3.)sh=1.;}
/* B4R4 item 8 (after looking): the dithered edge belongs to a shadow lying on one surface. Where a shadowed face met a lit one of another thing
   (a wall behind a pillar's shaft) or its own lit neighbour face (an elephant's flank and chest) every other texel of the boundary was lit: a
   dotted light line. Off the ground the lit neighbour must be the same face of the same thing (class bytes equal) at the same depth. */
if(sh>.5&&!inRoom&&bayerAt(fragI)>.5){bool g1=c==1.||c==4.;for(int k=0;k<4;k++){vec2 o=k==0?vec2(-pp.x,0.):k==1?vec2(pp.x,0.):k==2?vec2(0.,-pp.y):vec2(0.,pp.y);vec2 q=p+o;float cq=cls(classes,q);bool gq=cq==1.||cq==4.;float dq=texture(depths,q).r;
 if(dq<.99999&&gq==g1&&texture(shadows,q).r<.5&&(g1||(texture(classes,q).rg==cl.rg&&abs(dq-d)<SAME_FACE))){sh=0.;break;}}}
if(fl){rgb=floodWater(px);
 /* the waterline: 2 texels of water two steps down round whatever stands in the flood (the hull, a tree top) */
 for(int k=1;k<=2;k++){float fk=float(k);if(cls(classes,p+vec2(0.,fk*pp.y))==2.||cls(classes,p+vec2(fk*pp.x,0.))==2.||cls(classes,p-vec2(fk*pp.x,0.))==2.){rgb=waterTones[0]*vec3(${WATERLINE.join(',')});break;}}}
else if(c==1.){rgb=groundCol(wp.xz,fragI,wp);if(sh>.5)rgb*=(matType>.5?vec3(.62,.55,.62):SHADOW);}
else if(c==4.){/* B4R4 item 13 (R3-P3-3): water that is not the flood. Still water in a vessel is one tone with at most three short crest runs
 (still: the vessel's centre and half-width in texels; under ${STILL.min} texels no crest); a flood tile of the collection is the swell. */
 if(swellOn>.5)rgb=floodWater(px);else{rgb=waterTones[1];if(still.z>=${STILL.min}.){float len=clamp(floor(still.z*${STILL.len}),${STILL.lenMin}.,${STILL.lenMax}.),sway=mod(floor(time/${STILL.sway}.),2.);
  for(int k=0;k<${STILL.runs.length};k++){vec2 o=k==0?vec2(${STILL.runs[0]}):k==1?vec2(${STILL.runs[1]}):vec2(${STILL.runs[2]});float y0=floor(still.y+o.y*still.z*.5),x0=floor(still.x+o.x*still.z)+(k==1?1.-sway:sway);if(float(px.y)==y0&&float(px.x)>=x0&&float(px.x)<x0+len)rgb=sparkle;}}}}
else if(c!=5.){float f=mod(floor(cl.g*255.+.5),4.);if(sh>.5&&mod(floor(cl.g*255.+.5/1.),8.)<3.5){if(f>1.5)rgb*=cl.b;else if(f>.5)rgb*=(floor(cl.g*255.+.5)>7.5?vec3(.62,.55,.62):SHADOW);}}
// asymmetric depth edges on discontinuities only (architecture and props), ink outside figures
float dz=(1.-0.)*2999.9;
vec3 base=rgb;
float gflag=floor(cl.g*255.+.5);bool smoothM=mod(floor(gflag/4.),2.)>.5,warmM=gflag>7.5; /* B4R1 step 6: cast metal (face flag + 4) is toned by the angle of its true circle and gets no staircase edges */
/* B4R3 item 9 (R2-P2-2 b): an edge line is solid or absent. edgeK() no longer fires on a crease (see EDGE_T), and a texel keeps its edge only when
   at least two of its eight neighbours carry the same edge: a line continues through it. A lone texel or a dotted run is dropped. */
if(c==2.&&!smoothM){float ek=edgeK(p);if(ek>.5){float n=0.;for(int k=0;k<8;k++){vec2 o=vec2(k==0||k==3||k==5?-1.:(k==1||k==6?0.:1.),k<3?1.:(k<5?0.:-1.))*pp;if(edgeK(p+o)==ek)n+=1.;}
 /* B4R4 item 8 (R3-P2-1): the light edge (a warm highlight on the upper side of a step) is gone. It broke into dots on every stepped or thin form: robes, wings, flutes, legs, the edge of a shadow. One edge treatment is left on architecture, the dark line under a step; figures keep their ink. */
 if(n>=2.&&ek<1.5){float cq=cls(classes,p+vec2(pp.x,-pp.y));rgb*=(cq==1.||cq==4.)?SIL:LRD;}}}
if(c!=3.&&zoom>=2.){for(int k=0;k<4;k++){if(zoom<3.&&k>1)break;vec2 o=k==0?vec2(-pp.x,0.):k==1?vec2(0.,pp.y):k==2?vec2(pp.x,0.):vec2(0.,-pp.y);vec2 q=p+o;if(cls(classes,q)==3.&&texture(depths,q).r<d+.00017){rgb=texture(colour,q).rgb*INK;break;}}}
/* B4R4 item 4 (R3-P1-2): a cast figure with an outline id (an ox under the Sea, a lampstand) carries the solid one-texel outline the people have,
   drawn per id: a texel is inked when a neighbour belongs to another id and stands before it. So two oxen that overlap keep a line between
   them, and an ox parts from the cup behind it. Ids 1..15 are inked in the darkest bronze, 16..31 in the darkest gold. */
if(c!=5.&&zoom>=2.){float my=oid(classes,p);for(int k=0;k<4;k++){vec2 o=k==0?vec2(-pp.x,0.):k==1?vec2(0.,pp.y):k==2?vec2(pp.x,0.):vec2(0.,-pp.y);vec2 q=p+o;float iq=oid(classes,q);
 if(iq>.5&&iq!=my&&texture(depths,q).r<d+(my>.5?-.00002:.00017)){rgb=iq<${OUTLINE_GOLD}.?CAST_INK_BRONZE:CAST_INK_GOLD;break;}}}
/* B4R3 item 10: world lines drawn exactly one texel wide at any zoom (a cord, a hem, the shadow under an eave): one texel in every column of a
   line that runs mostly across, one in every row of a line that runs mostly up, so the line is solid; hidden where the scene stands in front
   of it. A line whose colour has alpha 1 ends in a peg: one texel of bronze with one texel of shade beside it. */
{vec2 fc=floor(gl_FragCoord.xy);for(int k=0;k<16;k++){if(float(k)>=segN)break;vec4 ca=viewProj*vec4(segA[k],1.),cb=viewProj*vec4(segB[k],1.);
 vec2 sa=(ca.xy*.5+.5)*size,sb=(cb.xy*.5+.5)*size,dl=sb-sa;float t=-1.;
 if(abs(dl.x)>=abs(dl.y)){if(abs(dl.x)>.01){float tt=(fc.x+.5-sa.x)/dl.x;if(tt>=0.&&tt<=1.&&floor(sa.y+dl.y*tt)==fc.y)t=tt;}}
 else{float tt=(fc.y+.5-sa.y)/dl.y;if(tt>=0.&&tt<=1.&&floor(sa.x+dl.x*tt)==fc.x)t=tt;}
 if(t>=0.&&mix(ca.z,cb.z,t)*.5+.5<=d+.00008)rgb=segC[k].rgb;
 if(segC[k].a>.5&&cb.z*.5+.5<=d+.00008){vec2 pe=floor(sb);if(fc==pe)rgb=pegC;else if(fc==pe+vec2(1.,0.))rgb*=vec3(.62,.55,.62);}}}
if(night>.5&&c!=5.){float lit=0.;bool pool=true;if(wp.x>noPool.x&&wp.x<noPool.z&&wp.z>noPool.y&&wp.z<noPool.w)pool=false;
 if(pool)for(int k=0;k<8;k++){if(flames[k].z<.5)continue;float dd=length(wp.xz-flames[k].xy)/11.;if(dd<1.&&1.-dd>bayerAt(fragI)*.8){lit=dd<.45?2.:max(lit,1.);}}
 if(fl)lit=0.;vec3 tint=lit>1.5?vec3(1.,.86,.62):lit>.5?vec3(.78,.68,.62):((c==1.&&matType>.5)?vec3(.38,.48,.82):(c==3.?NIGHTFIG:NIGHT));rgb*=tint;}
/* 2026-12-27, Paul: zoom out 外面就是一片地了. The country laid out beyond the site (engine/surroundings.ts) used to stop dead where
   the ground met the sky. The camera looks from +x and +z, so (x+z) is how near a thing is: beyond seventy cubits back of the middle
   a face fades into the far hill tone of the backdrop, two thirds of the way at the furthest, and the land goes into haze instead of
   ending at a line. Nothing within the site is touched, and the fade is dithered like every other blend here, not smooth. */
float into=-(wp.x+wp.z)*.7071;
if(c!=5.&&into>70.){
 /* The country stands on the painted plain, which ends at the horizon row: anything of it drawn above that row would hang in the sky
    (2026-12-27, seen on the title screens), so there it gives way to the backdrop, dithered over fourteen texels so the summits break
    the line rather than being sliced off it, and so a tree or a rock standing in the far haze band dissolves into it instead of
    hanging over the painted plain (2026-12-28: the ground mesh ends at the island, the painted plain carries on past it). */
 float hzR=horizon*size.y,above=hzR+14.-float(px.y);
 if(above>0.&&above/14.>bayerAt(fragI)*.9){outColor=vec4(rainOn(backdrop(px),px),1.);return;}
 float hz2=clamp((into-70.)/150.,0.,1.)*.66;vec3 far2=hillFar*(night>.5?NIGHT:vec3(1.));rgb=mix(rgb,far2,floor(hz2*8.+bayerAt(fragI))/8.);}
if(c==1.||c==4.)rgb=bowOn(rgb,px);
rgb=rainOn(rgb,px);
if(hasOverlay>.5){vec4 ov=texture(overlay,p);if(ov.a>.5)rgb=ov.rgb;}
outColor=vec4(rgb,1.);}`;
/** WebGL2 MRT; no data in alpha, including the class attachment and the final sky. */
export class PixelPipeline {
    renderer: T.WebGLRenderer;
    target: T.WebGLRenderTarget;
    shadowTarget: T.WebGLRenderTarget;
    private quad: T.Mesh;
    private shadowQuad: T.Mesh;
    private post = new T.Scene();
    private shadowScene = new T.Scene();
    private postCamera = new T.Camera();
    shader: T.RawShaderMaterial;
    private shadowShader: T.RawShaderMaterial;
    heights = new T.DataTexture(new Float32Array(1), 1, 1, T.RedFormat, T.FloatType);
    overlayCanvas = document.createElement('canvas');
    private overlayTex = new T.CanvasTexture(this.overlayCanvas);
    w = 1;
    h = 1;
    k = 4;
    dpr = 1;
    private viewW = 1;
    private viewH = 1;
    private snapK = 4;
    /** Dioramas only: a fixed horizon row (share of the height from the top) for one painting; the game scene never sets it. */
    horizonOverride: number | undefined;
    /** How long the shadows are: 1 as everywhere, more when the sun is low (the sower's day, field/scene.ts setShade). */
    shade = 1;
    /** Last canvas translate in CSS px (for projecting to the page). */
    slide = { x: 0, y: 0 };
    constructor(readonly canvas: HTMLCanvasElement, readonly smooth = false) {
        try { this.renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: smooth, premultipliedAlpha: false, powerPreference: 'low-power' }); } catch (error) { if (canvas.isConnected) showLost(); throw error; }
        if (canvas.isConnected) canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); showLost(); });
        this.renderer.info.autoReset = false;
        this.renderer.setPixelRatio(1);
        this.renderer.setClearColor(0, 1);
        this.renderer.autoClear = true;
        this.target = new T.WebGLRenderTarget(1, 1, { count: 2, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true });
        this.target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
        for (const tex of this.target.textures) { tex.colorSpace = T.NoColorSpace; tex.generateMipmaps = false; }
        this.shadowTarget = new T.WebGLRenderTarget(1, 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
        this.shadowTarget.texture.colorSpace = T.NoColorSpace;
        this.heights.minFilter = this.heights.magFilter = T.NearestFilter;
        this.heights.needsUpdate = true;
        this.overlayTex.minFilter = this.overlayTex.magFilter = T.NearestFilter;
        this.overlayTex.generateMipmaps = false; this.overlayTex.colorSpace = T.NoColorSpace;
        this.overlayCanvas.width = this.overlayCanvas.height = 1;
        const [t0, t1, t2] = this.target.textures;
        void t2;
        const U = (value: unknown) => ({ value });
        const look = LOOK0;
        this.shadowShader = new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, vertexShader: VERT, fragmentShader: SHADOW_FRAG, uniforms: { classes: U(t1), depths: U(this.target.depthTexture), heights: U(this.heights), size: U(new T.Vector2(1, 1)), inverseVP: U(new T.Matrix4()), sun: U(new T.Vector2(-.7071, .7071)), hmOrigin: U(new T.Vector2()), hmSize: U(new T.Vector2(1, 1)), hmCell: U(.5), maxH: U(0) } });
        const ground = GROUND[0]!;
        this.shader = new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, vertexShader: VERT, fragmentShader: FINAL_FRAG, uniforms: {
            colour: U(t0), classes: U(t1), depths: U(this.target.depthTexture), shadows: U(this.shadowTarget.texture), overlay: U(this.overlayTex), hasOverlay: U(0),
            size: U(new T.Vector2(1, 1)), inverseVP: U(new T.Matrix4()), zoom: U(1), cell: U(2), night: U(0), time: U(0), grid: U(0),
            coast: U(new T.Vector4(-200, -90, 200, 110)), matType: U(0), brook: U(0), wet: U(0), stream: U(Array.from({ length: 8 }, () => new T.Vector2())), streamN: U(0), streamOn: U(0), pathSeg: U(Array.from({ length: 12 }, () => new T.Vector4())), pathN: U(0), site: U(new T.Vector4(-152, -27, 152, 29)), noPool: U(new T.Vector4(0, 0, 0, 0)), room: U(new T.Vector4(0, 0, 0, 0)),
            tones: U(arr3(ground.tones)), dryTones: U(arr3(ground.dry)), pathTones: U(arr3(ground.path)), speck: U(ground.specks.map(([c, p]) => new T.Vector4(...hexRGB(c), p))), joints: U(v3('#c9b78d')),
            waterTones: U(arr3(['#3a86ad', '#56a3c4', '#84c4d9'])), bank: U(v3('#8d7a52')), sparkle: U(v3('#e6f4ee')), floodOn: U(0), still: U(new T.Vector3()), swellOn: U(0), rain: U(0),
            viewProj: U(new T.Matrix4()), segA: U(Array.from({ length: 16 }, () => new T.Vector3())), segB: U(Array.from({ length: 16 }, () => new T.Vector3())), segC: U(Array.from({ length: 16 }, () => new T.Vector4())), segN: U(0), pegC: U(new T.Vector3(.56, .33, .15)),
            sky: U(arr3(look.sky)), plain: U(arr3(look.plain)), hillFar: U(v3(look.hillFar)), hillNear: U(v3(look.hillNear)), lineC: U(v3(look.line)), horizon: U(.13), bow: U(new T.Vector3()), bowI: U(new T.Vector3(7, 2, 1)), flames: U(Array.from({ length: 8 }, () => new T.Vector3())),
        } });
        this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.shader);
        this.shadowQuad = new T.Mesh(new T.PlaneGeometry(2, 2), this.shadowShader);
        this.quad.frustumCulled = this.shadowQuad.frustumCulled = false;
        this.post.add(this.quad);
        this.shadowScene.add(this.shadowQuad);
    }
    u(name: string) { return this.shader.uniforms[name]!; }
    resize(width: number, height: number) {
        const size = lookFrame(width, height, devicePixelRatio || 1, this.smooth);
        this.dpr = size.dpr; this.k = size.k; this.w = size.w; this.h = size.h;
        this.viewW = size.viewW; this.viewH = size.viewH; this.snapK = size.snapK;
        this.renderer.setSize(this.w + 4, this.h + 4, false);
        this.target.setSize(this.w + 4, this.h + 4);
        this.shadowTarget.setSize(this.w + 4, this.h + 4);
        for (const m of [this.shader, this.shadowShader]) m.uniforms.size!.value.set(this.w + 4, this.h + 4);
        this.overlayCanvas.width = this.w + 4; this.overlayCanvas.height = this.h + 4;
        this.canvas.style.width = `${(this.w + 4) * this.k / this.dpr}px`;
        this.canvas.style.height = `${(this.h + 4) * this.k / this.dpr}px`;
    }
    /** Backdrop colours for the theme and game (LOOK-SPEC §2.3, §8). */
    setLook(look: Look, night: boolean, matType = look.mat) {
        const s = this.shader.uniforms;
        s.sky!.value = arr3(night ? SKY_N : look.sky); s.plain!.value = arr3(night ? look.plainN : look.plain);
        s.hillFar!.value = v3(night ? NIGHT_HILL.far : look.hillFar); s.hillNear!.value = v3(night ? NIGHT_HILL.near : look.hillNear); s.lineC!.value = v3(night ? NIGHT_HILL.line : look.line);
        s.night!.value = night ? 1 : 0; s.matType!.value = matType;
        const g = GROUND[matType]!;
        s.tones!.value = arr3(g.tones); s.dryTones!.value = arr3(g.dry); s.pathTones!.value = arr3(g.path);
        s.speck!.value = g.specks.map(([c, p]) => new T.Vector4(...hexRGB(c), p)); s.joints!.value = v3(g.joints ?? '#c9b78d');
        s.horizon!.value = this.viewW < this.viewH ? .24 : .13;
    }
    prepare(rig: CameraRig) { return rig.update(this.viewW, this.viewH, this.snapK, this.dpr); }
    get internal() { return { w: this.w, h: this.h, k: this.k, dpr: this.dpr, viewW: this.viewW, viewH: this.viewH }; }
    render(scene: T.Scene, rig: CameraRig, fxDirty = false) {
        const slide = this.prepare(rig);
        const off = 2 * this.k / this.dpr;
        this.slide = { x: slide.x - off, y: slide.y - off };
        this.canvas.style.transform = `translate(${this.slide.x}px,${this.slide.y}px)`;
        const vp = rig.camera.projectionMatrix.clone().multiply(rig.camera.matrixWorldInverse), ivp = vp.clone().invert();
        this.shader.uniforms.viewProj!.value.copy(vp);
        this.shadowShader.uniforms.inverseVP!.value.copy(ivp);
        this.shader.uniforms.inverseVP!.value.copy(ivp);
        this.shader.uniforms.zoom!.value = rig.zoom;
        this.shader.uniforms.cell!.value = rig.zoom <= 1.5 ? 2 : rig.zoom <= 4 ? 1 : .5;
        this.shader.uniforms.horizon!.value = this.horizonOverride ?? (this.viewW < this.viewH ? .24 : .13);
        const sun = new T.Vector2(-Math.cos(rig.yaw), Math.sin(rig.yaw));
        this.shadowShader.uniforms.sun!.value.copy(sun).multiplyScalar(this.shade);
        if (fxDirty) this.overlayTex.needsUpdate = true;
        this.renderer.info.reset();
        this.renderer.setRenderTarget(this.target);
        this.renderer.render(scene, rig.camera);
        this.renderer.setRenderTarget(this.shadowTarget);
        this.renderer.render(this.shadowScene, this.postCamera);
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.post, this.postCamera);
    }
    /** B4R3 item 10: up to 16 world lines, each one texel wide on the screen. `peg` ends the line in a one-texel peg with its shade. */
    setLines(lines: { a: number[]; b: number[]; colour: number[]; peg?: boolean }[], peg: number[] = [.56, .33, .15]) {
        const u = this.shader.uniforms, n = Math.min(16, lines.length);
        for (let i = 0; i < n; i++) { const l = lines[i]!; u.segA!.value[i].set(l.a[0], l.a[1], l.a[2]); u.segB!.value[i].set(l.b[0], l.b[1], l.b[2]); u.segC!.value[i].set(l.colour[0], l.colour[1], l.colour[2], l.peg ? 1 : 0); }
        u.segN!.value = n; u.pegC!.value.set(peg[0], peg[1], peg[2]);
    }
    /** Re-bake the height map (0.5-cubit cells) the shadow pass marches. */
    setHeights(data: Float32Array, w: number, d: number, x0: number, z0: number, maxH: number) {
        this.heights.dispose();
        this.heights = new T.DataTexture(data, w, d, T.RedFormat, T.FloatType);
        this.heights.minFilter = this.heights.magFilter = T.NearestFilter;
        this.heights.needsUpdate = true;
        const u = this.shadowShader.uniforms;
        u.heights!.value = this.heights; u.hmSize!.value.set(w, d); u.hmOrigin!.value.set(x0, z0); u.maxH!.value = maxH;
    }
    dispose() { this.target.dispose(); this.shadowTarget.dispose(); this.shader.dispose(); this.shadowShader.dispose(); this.quad.geometry.dispose(); this.renderer.dispose(); }
}
const LOOK0: Look = { sky: ['#86c2ea', '#a2d2ee', '#bfe1ef', '#dcedde', '#f5e9c4'], skyN: [], plain: ['#d6e2a4', '#c9da96', '#bdd28a', '#b3cb80'], plainN: [], hillFar: '#a8c7c4', hillNear: '#8fb98a', line: '#5f9a52', mat: 0, margin: 48 };
