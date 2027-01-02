// The beasts of each time: cattle at the river in the good years; asses that carry the grain away in the lean ones; Israel's sheep, cattle and asses in Goshen.
// Written: cattle among the reeds (in the dream, Gen 41:2), asses (42:26), flocks and herds (47:1). How many, and where they stand, is ours.
import * as THREE from 'three';
import type { Stage } from './render/stage.ts';
import { addAnimals, type AnimalSpot } from './render/life.ts';
import { Bag, hang, put, round, sack, type shipStuffs } from './voyage-kit.ts';
import { rnd } from './voyage-plan.ts';
import { ground, PEN, type WalkState } from './egypt-plan.ts';

const SHEEP = '/walks/assets/oga-sheep.glb', OX = '/walks/assets/qt-ox.glb', ASS = '/walks/assets/qt-donkey.glb';
type Place = readonly [x: number, z: number, yaw: number];
const at = ([x, z, yaw]: Place): AnimalSpot => ({ x, y: ground(x, z), z, yaw });
const flock = (n: number, seed: number, clear: readonly Place[], where: (i: number) => readonly [number, number]): AnimalSpot[] => { const out: AnimalSpot[] = []; for (let i = 0; i < 600 && out.length < n; i++) { const [x, z] = where(i + seed); if ([...out, ...clear.map(([a, b]) => ({ x: a, z: b }))].some((o) => Math.hypot(o.x - x, o.z - z) < 1.1)) continue; out.push({ x, y: ground(x, z), z, yaw: rnd(i + seed, 301) * 6.283 }); } return out; };
/** where the shepherds stand in the lean years and after */
const MEN: Place[] = [[191.2, 13.2, 0], [200.5, 9.6, 0], [205.2, 15.8, 0], [196.6, 0.4, 0], [198.2, -0.6, 0], [197.6, 1.6, 0]];
const LADEN: Place[] = [[33.2, 6.4, 2.6], [36.2, 6.9, 2.9], [17.4, 5.2, -1.5], [6.2, 2.9, -1.5], [207.5, 1.6, -1.9], [211.4, 3.0, -1.6]];
export const CATTLE: readonly Place[] = [[-56.2, 2.6, -1.9], [-55.2, 6.0, -2.4], [-56.9, 7.6, -1.3], [-54.9, 11.6, -2.0], [-56.5, 10.6, 1.1], [-53.9, 0.4, -0.8], [-52.2, 4.4, 2.5]];
export async function beasts(stage: Stage, stuffs: ReturnType<typeof shipStuffs>, phone: boolean) {
  const came = flock(phone ? 24 : 52, 0, MEN, (i) => { const a = rnd(i, 302) * 6.283, r = 1.2 + 9 * rnd(i, 303) ** 1.3; return [197.5 + r * 1.15 * Math.cos(a), 10.5 + r * 0.62 * Math.sin(a)]; });
  const later = [...flock(phone ? 24 : 52, 900, MEN, (i) => { const a = rnd(i, 304) * 6.283, r = 1.2 + 9.5 * rnd(i, 305) ** 1.2; return [203.5 + r * 1.2 * Math.cos(a), 9 + r * 0.72 * Math.sin(a)]; }), ...flock(phone ? 7 : 14, 1900, [], (i) => { const a = rnd(i, 306) * 6.283, r = (PEN.r - 1.3) * Math.sqrt(rnd(i, 307)); return [PEN.x + r * Math.cos(a), PEN.z + r * Math.sin(a)]; })];
  const sheep = (spots: AnimalSpot[], name: string) => addAnimals(stage, { url: SHEEP, spots, height: 0.86, tint: '#c4ae88', tintAmount: 0.45, name }), many = (url: string, list: readonly Place[], height: number, tint: string, name: string, clips = ['Idle', 'Eating']) => addAnimals(stage, { url, spots: list.map(at), height, tint, tintAmount: 0.35, clips, name });
  const [river, dun, white, flock1, herd1, flock2, herd2, asses] = await Promise.all([
    many(OX, CATTLE.slice(0, 3), 1.42, '#8a5a38', 'Cattle at the river (illustrative)'), many(OX, CATTLE.slice(3, 5), 1.38, '#5b4030', 'Cattle at the river (illustrative)'), many(OX, CATTLE.slice(5), 1.4, '#c6a987', 'Cattle at the river (illustrative)'),
    sheep(came, 'The flocks that came from Canaan (Gen 47:1)'), many(OX, [[186.5, 4.5, 0.7], [184.2, 7.6, 2.2], [212.6, 12.6, -2.4], [215.8, 14.8, -1.1]], 1.36, '#7c5136', 'The herds that came from Canaan (Gen 47:1)'),
    sheep(later, 'The flocks in Goshen'), many(OX, [[190.4, 6.5, 0.9], [187.0, 9.8, 2.0], [192.2, 15.0, -0.6], [184.5, 2.6, 1.4], [218.8, 20.4, -2.0], [181.4, 12.4, 0.3]], 1.38, '#80553a', 'The herds in Goshen'),
    many(ASS, LADEN, 1.28, '#8a7a68', 'Asses with loads (illustrative)', ['Idle']),
  ]);
  // a sack on each side of an ass, and a cord over its back
  const pack = new Bag(); for (const [x, z, yaw] of LADEN) { const y = ground(x, z), turn = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); for (const s of [-1, 1]) { pack.add('sack', put(sack(0.72, s + 5 + Math.round(x), phone), [0.27 * s, 0.74, 0], [0, Math.PI / 2, 0], [1, 1.5, 1]).applyMatrix4(turn), s > 0 ? '#a98d62' : '#b59a6e'); for (const q of [-0.2, 0.2]) pack.add('rope', round(hang([0.27 * s, 0.96, q], [-0.05 * s, 1.01, q], -0.03, 4), 0.012, 5).applyMatrix4(turn)); } }
  const load = pack.join('The asses’ loads', stuffs); asses.add(load);
  return { set(s: WalkState) { river.visible = dun.visible = white.visible = s === 'plenty'; flock1.visible = herd1.visible = asses.visible = s === 'famine'; flock2.visible = herd2.visible = s === 'after'; } };
}
