// What a member of a crowd does beyond the one moment he is a picture of (rig-crowd.ts): his step, his breath, the turn of his head. All of it in the vertex shader.
// The people who are met close to have clips for that (render/cast.ts).

/** Seconds for every crowd on the page. */
export const crowdClock = { value: 0 };
/** Members of a crowd: position in metres, facing +z, feet at 0. Nothing is kept per member: the number comes from the dye, so it stays with him through sorting
 *  and levels. `crPace` 1: he walks, and his legs, skirt and arms go with it (`crHold` 1: his hands are full and stay still). `crBeard` 1: a grown man with a beard.
 *  In turn: one head for several people, longer or broader, and beards of several lengths; a look to a neighbour now and then, and the breath in the chest;
 *  the step, about 0.4 m a second, as fast as they are moved along, first the legs with the skirt, then the arms. */
export const CROWD = /* glsl */`
#ifdef USE_INSTANCING_COLOR
{ vec3 q=position; float own=fract(dot(instanceColor,vec3(37.7,91.3,53.9))), who=own*6.2832, skin=1.-step(.5,vFigure.a);
  vec4 lot=fract(sin(vec4(1.,2.3,3.7,5.1)*(own*91.7+3.1))*4375.8545);
  float up=smoothstep(1.42,1.50,q.y), dark=1.-smoothstep(.02,.07,dot(vFigure.rgb,vec3(.33)));
  transformed.x*=1.+up*.11*(lot.x-.5); transformed.y+=up*.10*(lot.y-.5)*(q.y-1.50);
  float beard=crBeard*skin*dark*smoothstep(1.56,1.50,q.y)*step(1.30,q.y)*step(0.,q.z); transformed.y+=beard*(lot.z-.35)*.75*(1.56-q.y);
  float look=(1.-crPace)*.26*smoothstep(-.2,.7,sin(crTime*.37+who*3.))*sin(crTime*.21+who)*smoothstep(1.36,1.50,q.y);
  transformed.xz+=look*vec2(transformed.z,-transformed.x);
  transformed.z+=.004*sin(crTime*1.5+who)*smoothstep(1.05,1.2,q.y)*(1.-smoothstep(1.32,1.42,q.y))*step(0.,q.z);
  float beat=crTime*4.5+who*7., reach=mix(.115,.03,skin), side=smoothstep(-reach,reach,q.x)*2.-1., leg=1.-smoothstep(.10,.90,q.y);
  transformed.z+=crPace*leg*side*.135*sin(beat);
  transformed.y+=crPace*leg*.045*max(0.,side*cos(beat))+crPace*.008*cos(2.*beat);
  transformed.x+=smoothstep(.95,.2,q.y)*(1.-skin)*(.007*sin(crTime*1.4+who+q.y*5.)+crPace*.014*sin(beat-.65));
  float arm=crPace*(1.-crHold)*mix(smoothstep(.17,.24,abs(q.x))*smoothstep(.84,.92,q.y),step(.12,abs(q.x))*step(.60,q.y),skin)*max(0.,1.40-q.y);
  transformed.z-=arm*sign(q.x)*.30*sin(beat); }
#endif
`;
