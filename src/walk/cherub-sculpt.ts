// Model units are fractions of the standing height. The local origin is between the soles.
import * as THREE from 'three';

const tau = 2*Math.PI;
const ease = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;
type RingPoint = (t: number, a: number) => [number,number,number];

/** Rings go from top to bottom. Wrap by index so normals are continuous across the seam. */
function rings(rows: number, segments: number, point: RingPoint) {
  const vertices: number[] = [], indices: number[] = [];
  for (let j=0; j<=rows; j++) for (let k=0; k<segments; k++) {
    vertices.push(...point(j/rows,k*tau/segments));
    if (j===rows) continue;
    const a=j*segments+k, b=j*segments+(k+1)%segments;
    indices.push(a,b,a+segments,b,b+segments,a+segments);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

export const ROBE_PROFILE = [
  [.862,.040,.036,0],[.845,.075,.052,0],[.815,.112,.064,.001],
  [.76,.108,.065,.002],[.72,.108,.065,.003],[.60,.110,.068,.006],
  [.45,.118,.074,.009],[.30,.128,.082,.011],[.15,.138,.090,.013],
  [.03,.146,.095,.014],[0,.150,.097,.014],
] as const;

export function standingRobe(seed: number, upperOnly = false) {
  const sections = ROBE_PROFILE.flatMap((row,i) => {
    const next = ROBE_PROFILE[i+1];
    if (!next) return [[...row]];
    const count=Math.ceil((row[0]-next[0])/.020);
    return Array.from({length:count},(_,j)=>row.map((v,k)=>mix(v,next[k]!,j/count)));
  });
  if (upperOnly) sections.splice(sections.findIndex(row=>row[0]! < .60));
  else sections.push([-.0003,.146,.093,.014]);
  const phases: number[] = [];
  const folds = seed % 2 ? 11 : 10;
  const centres = Array.from({length:folds},(_,i)=>(i+.16*Math.sin(i*2.3+seed))*tau/folds);
  const g = rings(sections.length-1,128,(t,a)=>{
    const [h,rz,rx,depth] = sections[Math.round(t*(sections.length-1))]! as [number,number,number,number];
    const angle = a + .33*(1-h)*Math.sin(a+seed);
    let valley=0, scale=1;
    centres.forEach((c,i)=>{
      const distance = Math.abs(Math.atan2(Math.sin(angle-c),Math.cos(angle-c)));
      const v = Math.exp(-((distance*folds/1.67)**2));
      if (v>valley) {valley=v; scale=1+.33*Math.sin(2.6*i+seed);}
    });
    const strength=1-ease(h,.60,.72);
    const relief=depth*strength*scale*(.28-valley);
    phases.push(valley*strength);
    const footArc=Math.exp(-(((Math.abs(Math.sin(a))-.2)/.12)**2));
    const lift = Math.cos(a)>0 ? .012*footArc*(1-ease(h,0,.035)) : 0;
    const hemBreak=.003*Math.cos(4*a+seed)*(1-ease(h,0,.045));
    return [.025*(1-h)+Math.cos(a)*(rx+relief+hemBreak),h+lift,Math.sin(a)*(rz+relief+hemBreak)];
  });
  g.setAttribute('foldValley', new THREE.Float32BufferAttribute(phases,1));
  return g;
}

export function sleeve(side: number) {
  return rings(12,32,(t,a)=>{
    const underside = .5-.5*side*Math.sin(a);
    const relief = .003*t*underside*Math.cos(6*a+.3*t);
    const radius = mix(.031,.040,t*t)+relief;
    return [-.003+radius*Math.cos(a), .822-.301*t-.035*t**4*underside,
      side*(.09+.054*t)+radius*Math.sin(a)];
  });
}

export const HEAD_HEIGHT = .133;
const radius=.048;
const centreY=1-radius;
const gaussian = (v: number) => Math.exp(-v*v);

/** Continuous relief on an oval. Facial coordinates are measured down from the crown in head heights. */
export function codedHead() {
  const h=HEAD_HEIGHT;
  const g = rings(48,64,(t,a)=>{
    const y=(1-Math.cos(Math.PI*t))*.5, arc=Math.sin(Math.PI*t);
    const z=.36*arc*Math.sin(a), front=Math.cos(a);
    let x=.33*arc*front;
    if (front>0) {
      const eye=(Math.abs(z)-.151)/.085;
      const aperture = Math.max(0,1-eye*eye);
      const upper=.499-.019*aperture, lower=.50+.028*aperture;
      // Recess, upper/lower eyelids and the arched supraorbital ridge, all continuous with the cheek.
      const dy=(y-.50)/.043;
      x-=.006/h*gaussian(eye*1.2)*gaussian(dy);
      x+=aperture*(.021*gaussian((y-upper)/.011)+.013*gaussian((y-lower)/.009));
      x+=.004/h*gaussian(eye)*gaussian((y-(.45-.025*aperture))/.017);
      const bridge = ease(y,.24,.43)*(1-ease(y,.665,.69));
      const noseLine=.33*Math.sqrt(1-(2*.68-1)**2)+.07+.18*(y-.68);
      x=mix(x,noseLine,bridge*gaussian(z/(.039+.012*ease(y,.53,.68))));
      x+=.023*gaussian((Math.abs(z)-.194)/.080)*gaussian((y-.62)/.092);
      const lips = Math.max(0,1-(z/.11)**2);
      x+=lips*(.021*gaussian((y-.765)/.014)+.025*gaussian((y-.797)/.015)-.009*gaussian((y-.781)/.008));
    }
    return [x*h,1-y*h,z*h];
  });

  const dome = rings(32,48,(t,a)=>{
    const theta=t*Math.PI/2;
    const wave=.0015*Math.sin(16*Math.PI*t+.55*Math.sin(3*a))*Math.sin(Math.PI*t)**2;
    const r=(radius+wave)*Math.sin(theta);
    return [r*Math.cos(a),centreY+(radius+wave)*Math.cos(theta),r*Math.sin(a)];
  });
  // Forehead band follows the skull beneath the equator. The straight edge turns back into the head.
  const band = rings(3,48,(t,a)=>{
    const radii=[.046,.048,.0478,.0458], heights=[.949,.949,.937,.937];
    const i=Math.round(t*3);
    return [radii[i]!*Math.cos(a),heights[i]!,radii[i]!*Math.sin(a)];
  });
  const nape = rings(10,48,(t,a)=>{
    const w=mix(.044,.040,t), depth=mix(.037,.023,t);
    const curl=.0013*Math.cos(10*a)*(ease(t,.66,1));
    return [-.01-(1-Math.cos(a))*.5*(depth+curl),mix(.952,.855,t),w*Math.sin(a)];
  });
  const neck = rings(4,40,(t,a)=>[.033*Math.cos(a),mix(.895,.842,t),.04*Math.sin(a)]);
  return [g,dome,band,nape,neck];
}

/** The underside closes on a plane. Five rounded toe ends share a continuous forefoot. */
export function footFront(side: number) {
  const n=40, toeWidth=.040;
  return rings(10,n,(t,a)=>{
    const z=Math.sin(a), across=(1+side*z)*.5;
    const toe=across*5, groove=Math.sin(Math.PI*toe)**2;
    const length=.092+.002*groove-.004*across;
    const upper=Math.cos(a) >= 0;
    const taper=Math.sqrt(Math.max(0,1-ease(t,.93,1)**2));
    const y=upper ? (.003+(1-t)*length*Math.tan(Math.PI/9))*Math.abs(Math.cos(a))*taper
      -.0015*(1-groove)*ease(t,.78,.91)*taper*Math.cos(a) : 0;
    return [.065+t*length,y,side*.030+z*toeWidth*.5*(.91+.09*t)*taper];
  });
}

/** Across the lap the front edge splits into two knees, then turns under onto the folded shins. */
export function kneelingLap() {
  const profile=[
    [.245,-.078,.079,.102],[.228,-.090,.122,.117],[.210,-.108,.139,.125],
    [.184,-.122,.173,.139],[.147,-.128,.211,.149],[.121,-.132,.224,.151],
    [.091,-.138,.216,.150],[.046,-.148,.201,.151],[.010,-.158,.202,.155],[0,-.160,.208,.160],
  ];
  return rings(36,96,(t,a)=>{
    const row=t*(profile.length-1), j=Math.min(Math.floor(row),profile.length-2);
    const [y,back,front,width]=profile[j]!.map((v,k)=>mix(v,profile[j+1]![k]!,row-j)) as [number,number,number,number];
    const ca=Math.cos(a),sa=Math.sin(a), knees=Math.exp(-(((Math.abs(sa)-.43)/.25)**2));
    const fold=.004*Math.sin(7*a+4*t)*Math.sin(Math.PI*t), crease=.009*Math.exp(-(((y-.217)/.009)**2));
    return [ca>0 ? front*(.86+.14*knees)*Math.sqrt(ca)-crease : -back*ca,
      y+.008*knees*Math.sin(Math.PI*t), (width+fold)*sa];
  });
}
