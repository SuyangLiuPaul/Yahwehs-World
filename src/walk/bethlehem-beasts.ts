// The beasts of each time: Jesse's sheep on the slope; the flocks of the night, in the fold and by it; an ass in the square; in the house an ox, an ass and
// two sheep. Luke names the flocks (2:8) and a manger (2:7); he does not say which beasts ate from it.
import type { Stage } from './render/stage.ts';
import { addAnimals, type AnimalSpot } from './render/life.ts';
import { FOLD, ground, type WalkState } from './bethlehem-plan.ts';
import { rnd } from './voyage-plan.ts';

const SHEEP = '/walks/assets/oga-sheep.glb';
const herd = (n: number, seed: number, at: (i: number) => readonly [number, number]): AnimalSpot[] => { const out: AnimalSpot[] = []; for (let i = 0; i < 400 && out.length < n; i++) { const [x, z] = at(i + seed); if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.05)) continue; out.push({ x, y: ground(x, z), z, yaw: rnd(i + seed, 301) * 6.283 }); } return out; };
export async function beasts(stage: Stage, phone: boolean) {
  const day = herd(phone ? 17 : 34, 0, (i) => { const a = rnd(i, 302) * 6.283, r = 1.7 + 11 * rnd(i, 303) ** 1.5; return [38 + r * Math.cos(a), -46.5 + r * 0.6 * Math.sin(a)]; }).filter((o) => Math.hypot(o.x - 41.4, o.z + 46.6) > 1.2 && Math.hypot(o.x - 45.6, o.z + 51.6) > 3.2);
  const night = [...herd(phone ? 15 : 30, 900, (i) => { const a = rnd(i, 304) * 6.283, r = (FOLD.r - 1.1) * Math.sqrt(rnd(i, 305)); return [FOLD.x + r * Math.cos(a), FOLD.z + r * Math.sin(a)]; }), ...[[106.0, 20.4, 1.1], [105.1, 22.3, 2.0], [113.6, 20.1, -1.6], [104.6, 19.0, 0.4]].map(([x, z, yaw]) => ({ x: x!, y: ground(x!, z!), z: z!, yaw: yaw! }))];
  const many = (spots: AnimalSpot[], name: string, tint: string) => addAnimals(stage, { url: SHEEP, spots, height: 0.86, tint, tintAmount: 0.25, name });
  const [flock, fold, ass, byres, stall, ewes] = await Promise.all([
    many(day, 'Jesse’s sheep (1 Sam 16:11)', '#e9dcc0'), many(night, 'The flocks by night (Luke 2:8)', '#d8ccb4'),
    addAnimals(stage, { url: '/walks/assets/qt-donkey.glb', tint: '#8a7a68', tintAmount: 0.2, clips: ['Idle'], spots: [{ x: 18.4, y: 0, z: 5.6, yaw: 1.9 }], height: 1.3, name: 'An ass in the square (illustrative)' }),
    addAnimals(stage, { url: '/walks/assets/qt-ox.glb', tint: '#8c6a4a', tintAmount: 0.3, clips: ['Idle', 'Eating'], spots: [{ x: -7.75, y: 0, z: 6.9, yaw: 0.05 }], height: 1.45, name: 'An ox in the lower room (illustrative)' }),
    addAnimals(stage, { url: '/walks/assets/qt-donkey.glb', tint: '#857565', tintAmount: 0.25, clips: ['Idle'], spots: [{ x: -13.35, y: 0, z: 7.4, yaw: 2.5 }], height: 1.25, name: 'An ass in the lower room (illustrative)' }),
    many([{ x: -11.35, y: 0, z: 7.95, yaw: 0.9 }, { x: -8.6, y: 0, z: 5.75, yaw: 2.4 }], 'Sheep in the lower room (illustrative)', '#e0d4bc'),
  ]);
  return { set(s: WalkState) { flock.visible = s !== 'night'; fold.visible = s === 'night'; ass.visible = s === 'harvest'; byres.visible = stall.visible = ewes.visible = s === 'night'; } };
}
