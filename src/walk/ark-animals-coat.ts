import * as THREE from 'three';
import type { AnimalKind } from './ark-animals-data.ts';

// The pack duplicates vertices at flat normals and painted boundaries.
// Join only for shaping and normal accumulation. Keep the colours, index
// order and vertex count intact (lods.bin keys its levels on all three
// index values of every triangle).
const rounded = new Set(['elephant','rhino','hippo','bear','gorilla','panda','wolf','pig','sheep','llama','goat','tiger','koala','emu']);
const markings: Record<string,number> = { giraffe:1, tiger:2, cheetah:3, jaguar:4, snowleopard:6, bobcat:3, hyena:5 };
/** Kinds the pack built of a few flat planes, each in one paint: their planes are joined, and their colours run into one another as in a coat. */
export const faceted = new Set(['gazelle','reindeer','ibex','roedeer','muledeer']);
const quick = new Set(['jerboa','squirrel','mouse','rabbit','hare','partridge','hen','rooster','quail','duck','goose','pigeon','turtledove']);

/** Where the eye sits on kinds the pack gave none: across, up, forward of the middle, radius, in thousandths of the body's length; 1 = a light iris. */
const EYES: Record<string, number[]> = {
  sheep: [56, 656, 393, 5.7], goat: [41, 706, 389, 7.0, 1], llama: [49, 1100, 363, 9.3], pig: [57, 284, 422, 4.6], elephant: [97, 547, 327, 5.3], giraffe: [65, 1422, 321,
  9.9], lion: [29, 367, 450, 4.6, 1], zebra: [43, 685, 386, 4.9], bear: [50, 463, 427, 4.6], hippo: [52, 198, 445, 4.4], gorilla: [49, 830, 441, 7.8], panda: [61, 383,
  484, 4.6], monkey: [25, 480, 443, 5.5], kangaroo: [28, 560, 417, 5.5], ostrich: [33, 1090, 418, 5.8], cheetah: [41, 529, 443, 4.6, 1], cougar: [37, 434, 457, 4.6, 1],
  dingo: [30, 540, 419, 4.6], jaguar: [32, 469, 451, 4.6, 1], antelope: [46, 651, 384, 6.0], bighorn: [43, 669, 397, 5.3], bison: [88, 475, 417, 4.6], ankole: [26, 471,
  413, 5.0], elk: [32, 641, 347, 6.4], reindeer: [51, 857, 341, 7.3], rooster: [17, 911, 449, 5.5], goose: [64, 1346, 336, 7.2], fox: [23, 519, 411, 4.6, 1], raccoon: [54,
  281, 417, 5.5], badger: [51, 271, 386, 4.6], otter: [38, 429, 440, 5.5], hyena: [48, 695, 415, 6.1], snowleopard: [51, 451, 443, 4.6, 1], sloth: [41, 453, 428, 4.6],
  porcupine: [58, 263, 377, 6.6], skunk: [42, 338, 397, 6.6], capybara: [58, 580, 354, 4.6], barnowl: [70, 1266, 429, 16.8], hornedowl: [53, 795, 266, 13.2, 1], hare: [44,
  601, 425, 8.0], heron: [45, 1388, 284, 5.6], pelican: [63, 1189, 223, 8.7], crane: [31, 1280, 279, 5.1], osprey: [51, 782, 417, 6.4, 1], vulture: [53, 916, 418, 6.3],
  hornbill: [15, 629, 382, 4.6], muledeer: [39, 749, 333, 6.5], hawk: [21, 903, 414, 7.4, 1], turtledove: [51, 637, 411, 5.5], wolf: [47, 459, 430, 4.6, 1], polarbear:
  [60, 582, 397, 4.6], stork: [74, 1379, 243, 9.4], macaw: [93, 1753, -287, 11.9], anaconda: [66, 116, 376, 3.7], turtle: [22, 92, 448, 3.7],
};
/** The eye of one kind in the units of its geometry, forward and across exchanged where the beast lies along x (negative radius); null when painted already. */
export function eyeOf(g: THREE.BufferGeometry, id: string): [number, number, number, number] {
  const e = EYES[id]; if (!e) return [0,0,0,0];
  const s = g.boundingBox!.getSize(new THREE.Vector3()), k = Math.max(s.x,s.z)/1000;
  return [e[0]!*k, e[1]!*k, e[2]!*k, (s.x > s.z*1.8 || id==='panda' ? -1 : 1)*(e[3]!*k + (e[4] ? 1000 : 0))];
}

/** Coats the pack coloured wrongly or not at all. Linear colour in, linear colour out. h: height, f: 0 tail to 1 nose, up: which way the hide faces. */
const smooth = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp;
const to = (c: number[], r: number, g: number, b: number, k: number) => { c[0] = mix(c[0]!,r,k); c[1] = mix(c[1]!,g,k); c[2] = mix(c[2]!,b,k); };
/** The open models' palettes are toy-bright: under the ark's lamps the kangaroos were orange, the pigs salmon and the long-horned cattle blood red. Each kind's
 *  colour is drawn toward its own grey by the first number and then tinted, so markings stay and the coat is one an animal has. */
const COAT: Record<string, [number, number, number, number]> = {
  kangaroo: [.42, .70, .60, .50], pig: [.30, .50, .41, .34], ankole: [.25, 4.4, 3.3, 1.7], dingo: [.75, .66, .58, .50], bison: [.60, 1.2, 1.1, 1], cougar: [.70, .55, .50, .40], jerboa: [.62, .72, .67, .58],
  mouse: [.40, .62, .58, .54], hedgehog: [.50, .72, .68, .62], hen: [.62, .95, .95, .95], pigeon: [.40, .85, .88, .92], hare: [.60, .58, .54, .46], duck: [.65, .9, .9, .9], rooster: [.75, 1, 1, 1], lion: [.72, .92, .90, .88], horse: [.75, 1, 1, 1], beaver: [.45, .52, .43, .34], tiger: [.85, 1, 1, 1], fox: [.80, 1, 1, 1],
  jaguar: [.95, .62, .52, .38], bobcat: [.90, .42, .34, .25], crane: [.22, 1, 1, 1], heron: [.18, .8, .8, .8], ibex: [.62, .67, .60, .52], anaconda: [.8, .8, .8, .8],
};
function recolour(id: string, c: number[], h: number, f: number, up: number) {
  const grey = .3*c[0]!+.59*c[1]!+.11*c[2]!;
  switch (id) {
    case 'wolf':        // a grey wolf: dark saddle and tail tip, tawny flanks and legs, pale cheeks and belly
      to(c,.27,.215,.16,1); to(c,.075,.066,.058,smooth(up,-.05,.75)*smooth(h,.45,.75)*(1-smooth(f,.86,.95)*.45));
      to(c,.52,.46,.37,smooth(-up,.1,.7)*.8*smooth(h,.2,.5)); to(c,.50,.44,.35,smooth(f,.82,.92)*smooth(.35-up,0,.5)*.75);
      to(c,.03,.028,.026,smooth(f,.982,.992)+smooth(.14-f,0,.1)); break;
    case 'goat': {      // a pied herd goat: dark head, neck and legs on a pale body
      const body = smooth(f,.10,.2)*(1-smooth(f,.62,.74))*smooth(h,.32,.42);
      to(c,.55,.45,.33,body); to(c,.12,.055,.026,(1-body)*.55*(grey<.15?1:0)); break; }
    case 'raccoon': {   // grizzled, black mask, five dark rings on the tail
      const mask = grey<.05; if (mask) to(c,.012,.011,.011,1);
      else { to(c,.15,.125,.10,1); to(c,.05,.043,.037,smooth(up,.2,.9)*(1-smooth(f,.7,.8))*.8); to(c,.48,.43,.36,smooth(f,.86,.93)*smooth(.6-up,0,.5)); }
      if (f<.27 && Math.sin(f*132)>0) to(c,.02,.017,.015,1); if (f>.985) to(c,.01,.01,.01,1); break; }
    case 'cobra':       // brown over a pale belly, not yellow and white
      if (grey>.05) { if (c[2]!<.4) to(c,.36,.22,.10,1); else to(c,.80,.62,.36,1); to(c,.95,.82,.58,smooth(-up,.25,.7)); } break;
    case 'gorilla':
      if (c[2]!>c[0]!*1.2) to(c,.075,.068,.066,1); else { to(c,.085,.078,.075,1); to(c,.27,.26,.25,smooth(up,.15,.8)*smooth(.62-f,0,.2)*smooth(h,.4,.6)); } break;
    case 'koala': if (grey>.1 && grey<.4) { to(c,.24,.225,.21,1); to(c,.62,.59,.54,smooth(f,.62,.8)*smooth(-up,.0,.7)); } break;
    case 'bear': to(c,.085,.045,.022,.7*(grey<.12?1:0)); break;
    default: { const [keep, ...tint] = COAT[id] ?? [.85, 1, 1, 1]; for (let k=0; k<3; k++) c[k] = mix(grey,c[k]!,keep)*tint[k]!; }
  }
}

/** The larger tier rounds the silhouettes the pack left in facets: one split of every triangle, new corners raised to the curve the normals describe.
 *  Works on corners joined by place, so a painted seam cannot open. Kinds that are already fine enough are left, and
 *  of the herds of fourteen all but the coarsest, the goats and the faceted kinds. */
export function refineCoats(pack: Map<string, THREE.BufferGeometry>, herds: Set<string>) {
  for (const [id,g] of pack) {
    const ix = g.index!.array, p = g.getAttribute('position'), n = g.getAttribute('normal');
    if (ix.length/3 >= (herds.has(id) && id!=='goat' && !faceted.has(id) ? 700 : id==='reindeer' ? 2600 : 1500) || id==='porcupine') continue;
    const names = Object.keys(g.attributes), old = names.map(k => g.getAttribute(k)), base = p.count;
    const box = g.boundingBox!.getSize(new THREE.Vector3()), unit = 30000/Math.max(box.x,box.y,box.z);
    const join = new Map<number, number>(), at = new Uint32Array(base), N = new Float32Array(base*3), soft = new Float32Array(base).fill(1);
    for (let i=0; i<base; i++) {
      const key = (Math.round(p.getX(i)*unit+32768)*65536+Math.round(p.getY(i)*unit))*65536+Math.round(p.getZ(i)*unit+32768), j = at[i] = join.get(key) ?? i;
      if (i===j) join.set(key,j);
      N[j*3]! += n.getX(i); N[j*3+1]! += n.getY(i); N[j*3+2]! += n.getZ(i);
    }
    const a = new THREE.Vector3(), b = new THREE.Vector3(), na = new THREE.Vector3(), nb = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i=0; i<base; i++) if (at[i]===i) { na.fromArray(N,i*3).normalize().toArray(N,i*3); }
    for (let i=0; i<base; i++) { const j = at[i]!; soft[j] = Math.min(soft[j]!, smooth(na.fromArray(N,j*3).dot(nb.fromBufferAttribute(n,i)),faceted.has(id)?-.1:.35,faceted.has(id)?.45:.85)); }
    const edges = new Map<number, number>(), pairs: number[] = [], out: number[] = [];
    const middle = (i: number, j: number) => { const key = i<j ? i*base+j : j*base+i; let m = edges.get(key); if (m===undefined) { m = base+pairs.length/2; pairs.push(i,j); edges.set(key,m); } return m; };
    for (let t=0; t<ix.length; t+=3) {
      const i = ix[t]!, j = ix[t+1]!, k = ix[t+2]!, ij = middle(i,j), jk = middle(j,k), ki = middle(k,i);
      out.push(i,ij,ki, ij,j,jk, ki,jk,k, ij,jk,ki);
    }
    const count = base+pairs.length/2;
    names.forEach((name,q) => {
      const o = old[q]!, size = o.itemSize, A = new (o.array.constructor as Float32ArrayConstructor)(count*size);
      A.set(o.array as Float32Array);
      for (let m=0; m<pairs.length; m+=2) for (let s=0; s<size; s++) A[(base+m/2)*size+s] = (o.array[pairs[m]!*size+s]!+o.array[pairs[m+1]!*size+s]!)/2;
      if (name==='position') for (let m=0; m<pairs.length; m+=2) {
        const i = pairs[m]!, j = pairs[m+1]!, u = at[i]!, v = at[j]!;
        a.fromBufferAttribute(p,i); b.fromBufferAttribute(p,j); na.fromArray(N,u*3); nb.fromArray(N,v*3); d.subVectors(b,a);
        // the cubic through both ends, square to both normals, at its middle: an eighth of what each end's tangent plane leaves out
        const bow = Math.min(soft[u]!,soft[v]!)*.9, e = (base+m/2)*3, x = d.dot(na)/8*bow, y = -d.dot(nb)/8*bow;
        A[e] = A[e]!-na.x*x-nb.x*y; A[e+1] = Math.max(0,A[e+1]!-na.y*x-nb.y*y); A[e+2] = A[e+2]!-na.z*x-nb.z*y;
      }
      g.setAttribute(name,new THREE.BufferAttribute(A,size,o.normalized));
    });
    g.setIndex(out); g.computeBoundingBox();
  }
}

/** The reindeer's planes are the largest of all: split once more. */
export const refineAgain = (pack: Map<string, THREE.BufferGeometry>) => { const g = pack.get('reindeer'); if (g) refineCoats(new Map([['reindeer', g]]), new Set()); };
/** The phone: the faceted kinds alone, drawn from the lists scripts/figure-lods.mjs made of these very triangles. Change one and run the other. */
export function roundFaceted(pack: Map<string, THREE.BufferGeometry>) { refineCoats(new Map([...pack].filter(([id]) => faceted.has(id))), new Set()); refineAgain(pack); }

export function finishCoat(g: THREE.BufferGeometry, kind: AnimalKind) {
  const {id} = kind, p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color');
  const box = g.boundingBox!, size = box.getSize(new THREE.Vector3());
  const alongX = size.x > size.z*1.8;
  const scale = kind.h ? kind.h/size.y : kind.len!/Math.max(size.x,size.z);
  const count = p.count, map = new Map<number, number>(), shared = new Uint32Array(count);
  const normal = new Float32Array(count*3), neighbours = rounded.has(id) ? new Float32Array(count*4) : null;
  const unit = 65534/Math.max(...size.toArray());
  // Integer grid at the source precision. No string keys or per-corner objects.
  for (let i=0; i<count; i++) {
    const key = (Math.round(p.getX(i)*unit)*65536+Math.round(p.getY(i)*unit))*65536+Math.round(p.getZ(i)*unit);
    const j = shared[i] = map.get(key) ?? i;
    if (i===j) map.set(key,j);
    normal[j*3]! += n.getX(i); normal[j*3+1]! += n.getY(i); normal[j*3+2]! += n.getZ(i);
  }
  if (neighbours) {
    const ix = g.index!.array;
    for (let i=0; i<ix.length; i+=3) for (let k=0; k<3; k++) {
      const a = 4*shared[ix[i+k]!]!, b = ix[i+(k+1)%3]!;
      neighbours[a]! += p.getX(b); neighbours[a+1]! += p.getY(b); neighbours[a+2]! += p.getZ(b); neighbours[a+3]!++;
    }
  }
  const N = new THREE.Int8BufferAttribute(count*3,3,true), C = new THREE.Uint8BufferAttribute(count*3,3,true);
  const habit = new THREE.Uint8BufferAttribute(count*4,4,true);
  const paint = faceted.has(id) ? new Float32Array(count*4) : null;
  if (paint) for (let i=0; i<count; i++) { const a = 4*shared[i]!; for (let k=0; k<3; k++) paint[a+k]! += c.getComponent(i,k); paint[a+3]!++; }
  const dye = [0,0,0];
  const v = new THREE.Vector3(), orig = new THREE.Vector3();
  for (let i=0; i<count; i++) {
    const j = shared[i]!, a = 4*j;
    const x = p.getX(i), y = p.getY(i)-box.min.y, z = p.getZ(i);
    const h = y/size.y, front = .5+(alongX ? x/size.x : z/size.z);
    // One restrained relaxation pass on bulky bodies. Protect hooves,
    // horn tips, tails and the outline of the muzzle from shrinkage.
    v.set(x,y,z);
    if (neighbours && neighbours[a+3]) {
      const k = (id==='gorilla' ? .46 : .28)*smooth(h,.03,.22)*(1-smooth(front,.8,.99))*(id==='gorilla' ? 1 : 1-smooth(h,.86,1));
      orig.fromArray(neighbours,a).multiplyScalar(1/neighbours[a+3]!);
      orig.y -= box.min.y;
      v.lerp(orig,k);
    }
    if (id==='goat') {   // the pack's goat has an antelope's neck and no beard
      v.y -= .10*size.y*smooth(front,.55,.78)*smooth(h,.55,.8);
      if (Math.abs(x)<.02*size.z && y>.7*size.y && y<.77*size.y && front>.88 && front<.945) { v.y -= .085*size.y; v.z -= .02*size.z; }
    }
    p.setXYZ(i,v.x,v.y,v.z);
    orig.fromBufferAttribute(n,i);
    v.fromArray(normal,j*3).normalize();
    // Keep the crease where a horn, ear, beak or sole turns back on itself.
    v.lerp(orig,1-.94*(paint ? smooth(orig.dot(v),-.25,.2) : smooth(orig.dot(v),.08,.52))).normalize();
    N.setXYZ(i,v.x,v.y,v.z);
    const lift = id === 'elephant' ? 1.48 : 1;
    for (let k=0; k<3; k++) dye[k] = lift*(paint ? mix(c.getComponent(i,k),paint[a+k]!/paint[a+3]!,id==='gazelle' ? .4 : .85) : c.getComponent(i,k));
    recolour(id,dye,h,front,orig.y);
    C.setXYZ(i,Math.min(1,dye[0]!),Math.min(1,dye[1]!),Math.min(1,dye[2]!));
    // Height, neck mask, physical size and marking. Small birds look about
    // faster than a large quadruped. A tall neck follows the head gradually.
    const neck = smooth(front,.57,.9)*smooth(h,.16,.53);
    const head = Math.max(neck,smooth(h,.63,.96)*(kind.perch || kind.deck===2 || id==='giraffe' ? 1 : .22));
    habit.setXYZW(i,h,head,Math.min(1,scale*size.y/3.5),((markings[id]??0)+(quick.has(id)||kind.perch ? 8 : 0))/255);
  }
  g.setAttribute('normal',N).setAttribute('color',C).setAttribute('habit',habit);
  g.computeBoundingBox();
}

export const breathe = `
  vEyeP = eyeAt.w<0. ? position.zyx : position; vEye = eyeAt.xyz;
  float eyeR = abs(eyeAt.w); vEyeR = eyeR; if (eyeR>=1000.) eyeR -= 1000.;
  vEyeP /= max(eyeR,1e-5); vEye /= max(eyeR,1e-5);
  vPattern = floor(habit.w*255.+.5);
  #ifdef USE_INSTANCING
    vec3 anchor = (modelViewMatrix * instanceMatrix[3]).xyz;
    if (dot(anchor,anchor) < 625.) {
      // World position gives each animal a stable rhythm even when the
      // phone compacts visible copies into different instance slots.
      float seed = dot(instanceMatrix[3].xyz,vec3(4.13,1.7,2.91));
      float t = arkClock * (1.54 - habit.z*.82 + step(7.,vPattern)*1.1) + seed;
      float ease = smoothstep(.05,.42,habit.x);
      float breath = sin(t)*.007*ease;
      float glance = smoothstep(.15,.96,sin(.61*t+seed));
      float turn = sin(t*.83)*glance*habit.y;
      transformed.x += .026*turn*habit.z/beS.x;
      transformed.x *= 1.+breath;
      transformed.y += (breath - .024*habit.y*glance)*habit.z/beS.y;
      transformed.z += habit.y*glance*.015*habit.z/beS.z;
    }
  #endif`;

// Drawn after the shade and the grain of the coat: a dark rim, the iris, the pupil and one small light, the same on both sides of the head.
export const eyes = `
  if (vEyeR>0.) {
    vec3 e = vec3(abs(vEyeP.x),vEyeP.yz)-vEye;
    float d = length(e*vec3(.5,1.,.7)), w = max(fwidth(d),.02);
    if (d<2.2) {
      diffuseColor.rgb *= mix(.42,1.,smoothstep(1.,1.9,d));
      vec3 iris = mix(vEyeR>=1000. ? vec3(.40,.21,.035) : vec3(.05,.024,.012),vec3(.006),1.-smoothstep(.46-w,.46+w,d));
      iris = mix(iris,vec3(.75),(1.-smoothstep(.16,.16+w,length(e.yz-vec2(.36,.2))))*.9);
      diffuseColor.rgb = mix(iris,diffuseColor.rgb,smoothstep(1.-w,1.+w,d));
    }
  }`;

// Coordinates in metres on the resting hide. A staggered field of six-sided
// patches, tapered dark bands, solid spots and open rosettes respectively.
export const pattern = `
  if (vPattern > .5 && vPattern < 6.5) {
    vec2 hide = vec2(vBe.z+vBe.x*.42,vBe.y+abs(vBe.x)*.48);
    hide += (coat-.5)*.024;
    float flank = smoothstep(.10,.33,vBe.y);
    if (vPattern < 1.5) {
      vec2 q = hide*4.6 + .14*sin(21.*hide.yx);
      vec2 cell = vec2(1.,1.732);
      vec2 a = mod(q,cell)-.5*cell, b = mod(q+.5*cell,cell)-.5*cell;
      vec2 d = abs(dot(a,a)<dot(b,b)?a:b);
      float seam = smoothstep(.393,.478,max(d.x,dot(d,vec2(.5,.866))));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.235,.073,.018),vec3(.88,.59,.285),seam),.88*flank*(1.-smoothstep(3.,3.22,vBe.y)));
    } else if (vPattern < 2.5) {
      float stripe = sin(hide.x*34.+sin(11.*hide.y+hide.x*7.)*1.35+.55*sin(17.*hide.x));
      float tip = .61+.27*sin(14.*hide.x+hide.y*6.);
      diffuseColor.rgb *= 1.-.94*smoothstep(tip-.14,tip+.13,stripe)*flank;
    } else {
      vec2 q = hide*(vPattern<3.5 ? 13. : vPattern<4.5 ? 8.5 : vPattern<5.5 ? 15. : 11.5);
      q += .23*sin(q.yx*2.3);
      float r = length(fract(q)-.5);
      float spot = 1.-smoothstep(.17,.30,r);
      if (vPattern>3.5 && vPattern<4.5) spot = smoothstep(.09,.19,r)*(1.-smoothstep(.27,.39,r));
      if (vPattern>5.5) spot = (.35+.65*smoothstep(.04,.24,r))*(1.-smoothstep(.20,.44,r));   // smoky rosettes that fade into the fur
      diffuseColor.rgb *= 1.-(vPattern>5.5 ? .60 : vPattern>4.5 ? .42 : .86)*spot*flank;   // 5: the hyena's spots are small and faded; 6: the snow leopard
    }
  }`;

