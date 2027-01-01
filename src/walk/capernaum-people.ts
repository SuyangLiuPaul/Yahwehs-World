// The villagers have no biblical identities. Those who carry, walk and stand are the site's shared crowd; those whose hands are at work near the
// visitor are in capernaum-hands.ts, and those who sit on the benches of the hall in capernaum-sitters.ts.
import * as THREE from 'three';
import { RigCrowd } from './rig-crowd.ts';
import type { Action, FigureSpec, Kind } from './robed-figures.ts';
import type { Stage } from './render/stage.ts';
import { HALL, OTHERS, SEA, VILLAGERS } from './capernaum-plan.ts';
import type { Seat } from './capernaum-sitters.ts';
import { rnd } from './voyage-plan.ts';

export const feet = (z: number) => z > 13 ? .09 : 0;
/** who sits in the hall: along both sides and at the far end, on the lower bench with the feet on the floor or on the upper with the feet on the lower */
export function seats(phone: boolean): Seat[] {
  const out: Seat[] = [], who: Seat['model'][] = ['elder','young','elder','elder','young'];
  const sit = (x: number, z: number, yaw: number, high: boolean, i: number) => { if (rnd(i, 121) < (phone ? .42 : .18)) return; out.push({ x, y: high ? .42 : 0, z, yaw: yaw + .5*(rnd(i,122)-.5), model: who[i%5]!, seed: i*13+5 }); };
  for (const s of [-1,1]) for (let k=0;k<7;k++) { const high = (k+(s>0?1:0))%3===1; sit(HALL.x+s*(high?5.10:4.56), -15.3+k*1.05+.2*(rnd(k+(s>0?9:0),123)-.5), -s*Math.PI/2, high, k+(s>0?20:0)); }
  for (let k=0;k<6;k++) { const high=k%3===2, x=HALL.x-3.3+k*1.2; if (Math.abs(x-HALL.x)<.5) continue; sit(x, high?-17.10:-16.56, 0, high, 40+k); }
  return out;
}
export async function villagers(stage: Stage, phone: boolean, still: boolean, evening: THREE.Object3D, far: readonly THREE.Group[]) {
  const group = new THREE.Group(), helpers: FigureSpec[] = [];
  for(const [seed,[x,z,yaw,job]] of VILLAGERS.entries()) if (job==='basket'||job==='jar')
    helpers.push({ x, y:feet(z), z, yaw:yaw+Math.PI, fixed:true, seed:seed+52, kind:job==='jar'?'woman':seed===3?'youth':'man', action:job==='basket'?'carry-basket':'water-jar', props:[job] });
  OTHERS.forEach(([x,y,z,yaw,kind,action],i)=>helpers.push({ x, y, z, yaw:yaw+Math.PI, fixed:true, seed:i*7+211, kind:kind as Kind, action:action as Action, ...(action==='water-jar'?{props:['jar' as const]}:action==='carry-basket'?{props:['basket' as const]}:{}) }));
  const make = (l: FigureSpec[], cell: number) => new RigCrowd(l,{phone,unitsPerMetre:1,cell,poses:2,keepClear:[],minClear:0});
  const crowd = make(helpers,24), crews = [false,true].map(late => { const l: FigureSpec[]=[]; far.filter(b=>b.userData.late===late).forEach((b,i)=>{ b.updateMatrixWorld(true); for (const [u,a] of [[-2.2,'stand'],[1.7,'haul']] as const) { const p=b.localToWorld(new THREE.Vector3(u,.07,0)); l.push({ x:p.x, y:SEA+.07, z:p.z, yaw:b.userData.yaw-Math.PI/2, fixed:true, seed:i*9+u*10+400, kind:'man', action:a }); } }); return make(l,80); });
  const [{ addHands }, { addSeated }] = await Promise.all([import('./capernaum-hands.ts'), import('./capernaum-sitters.ts')]);
  const [hands, seated] = await Promise.all([addHands(stage, evening, still, phone), addSeated(seats(phone), phone ? 2 : 1), crowd.ready, ...crews.map(c=>c.ready)]);
  group.add(crowd,...crews,seated);
  group.traverse(o=>{o.userData.dynamic=true;});
  return { group, hands, crowd, set(late: boolean) { crews.forEach((c,i)=>{ c.visible=Boolean(i)===late; }); far.forEach(b=>{ b.visible=b.userData.late===late; }); },
    update(time: number, camera: THREE.Camera) { crowd.update(time,camera); for (const c of crews) if (c.visible) c.update(time,camera); hands.update(time,camera); } };
}
