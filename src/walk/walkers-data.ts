// Illustrative patrols, hand placed in cubits. No scripture asserts these routes.
import type { CastName } from './render/cast.ts';
export type WalkerKind = 'man' | 'woman' | 'priest';
export type PatrolPoint = readonly [number, number];
export interface Patrol { id: string; kind: WalkerKind; verse: string; loop: readonly PatrolPoint[]; deck?: number;
  /** one of the tailored people (render/cast.ts) instead of the plain figure of this kind */
  cast?: CastName }
export const WALKER_VERSES = {
  basin: [2, 30, 19], altar: [2, 29, 38], spinning: [2, 35, 26], dwelling: [2, 25, 8],
  praise: [14, 5, 13], stones: [11, 6, 7], courts: [19, 84, 1],
  obey: [1, 6, 22], enter: [1, 7, 1],
  report: [11, 10, 6], gold: [11, 10, 21], wisdom: [11, 3, 9],
  glad: [19, 122, 1], prayer: [19, 100, 4],
  crossed: [6, 4, 22], mighty: [6, 4, 24], courage: [6, 1, 9],
  rebuild: [16, 2, 18], work: [16, 4, 6], joy: [16, 8, 10],
  near: [26, 44, 15], living: [26, 47, 9],
} as const;
/** The other four of the eight in the ark (Gen 7:13), who stand and talk: x and z in cubits on the second deck. */
export const ARK_STANDING: readonly (readonly [number, number, CastName])[] = [[0,-3.4,'woman'],[1.2,3.3,'smith'],[4.5,-2,'maid'],[5.8,2.1,'mason']];
export const PATROLS: Record<string, readonly Patrol[]> = {
  tabernacle: [
    { id: 'basin', kind: 'priest', cast: 'priest', verse: 'basin', loop: [[9,-6.5],[13,-6.5],[13,-8.5],[9,-8.5]] },
    { id: 'altar', kind: 'priest', cast: 'elder', verse: 'altar', loop: [[23,7.5],[31,7.5],[31,10],[23,10]] },
    { id: 'spinning', kind: 'woman', cast: 'woman', verse: 'spinning', loop: [[57,5],[65,5],[65,9],[57,9]] },
    { id: 'dwelling', kind: 'man', cast: 'young', verse: 'dwelling', loop: [[55,-6],[64,-6],[64,-10],[55,-10]] },
  ],
  temple: [
    { id: 'praise', kind: 'priest', cast: 'elder', verse: 'praise', loop: [[65.5,-15],[69.5,-15],[69.5,-20],[65.5,-20]] },
    { id: 'stones', kind: 'man', cast: 'mason', verse: 'stones', loop: [[62,15],[68,15],[68,21],[62,21]] },
    { id: 'courts', kind: 'woman', cast: 'woman', verse: 'courts', loop: [[84,18],[92,18],[92,24],[84,24]] },
  ],
  ark: [
    { id: 'family-man', kind: 'man', cast: 'father', verse: 'obey', deck: 10.5, loop: [[11,5.4],[18,5.4],[18,3.8],[11,3.8]] },
    { id: 'family-woman', kind: 'woman', cast: 'mother', verse: 'enter', deck: 10.5, loop: [[18,-5.4],[11,-5.4],[11,-3.8],[18,-3.8]] },
    { id: 'family-son', kind: 'man', cast: 'young', verse: 'obey', deck: 10.5, loop: [[29,2.2],[22,2.2],[22,4.2],[29,4.2]] },
    { id: 'family-wife', kind: 'woman', cast: 'maid', verse: 'enter', deck: 10.5, loop: [[21,-4.2],[28,-4.2],[28,-2.2],[21,-2.2]] },
  ],
  palace: [
    { id: 'report', kind: 'woman', cast: 'maid', verse: 'report', loop: [[29,-112],[38,-112],[38,-106],[29,-106]] },
    { id: 'gold', kind: 'man', cast: 'smith', verse: 'gold', loop: [[-36,-112],[-27,-112],[-27,-105],[-36,-105]] },
    { id: 'wisdom', kind: 'man', cast: 'father', verse: 'wisdom', loop: [[-39,-32],[-32,-32],[-32,-27],[-39,-27]] },
  ],
  herod: [
    { id: 'glad', kind: 'man', cast: 'father', verse: 'glad', loop: [[227,-32],[237,-32],[237,-40],[227,-40]] },
    { id: 'courts', kind: 'woman', cast: 'mother', verse: 'courts', loop: [[231,60],[241,60],[241,69],[231,69]] },
    { id: 'prayer', kind: 'man', cast: 'elder', verse: 'prayer', loop: [[131,-14],[143,-14],[143,-21],[131,-21]] },
  ],
  ezekiel: [
    { id: 'near', kind: 'priest', cast: 'priest', verse: 'near', loop: [[-36,-20],[-26,-20],[-26,-25],[-36,-25]] },
    { id: 'courts', kind: 'woman', cast: 'woman', verse: 'courts', loop: [[150,-24],[160,-24],[160,-33],[150,-33]] },
    { id: 'living', kind: 'man', cast: 'elder', verse: 'living', loop: [[322,2],[332,2],[332,-5],[322,-5]] },
  ],
  // metres: this walk is built one to one. Two in the camp by the twelve stones, one on the way to the city, outside the ring the column walks
  jericho: [
    { id: 'crossed', kind: 'man', cast: 'father', verse: 'crossed', loop: [[206,22],[212,22],[212,18.5],[206,18.5]] },
    { id: 'mighty', kind: 'woman', cast: 'mother', verse: 'mighty', loop: [[205,35],[205,41],[201.5,41],[201.5,35]] },
    { id: 'courage', kind: 'man', cast: 'young', verse: 'courage', loop: [[150,14],[158,16],[157,20],[149,18]] },
  ],
  nehemiah: [
    { id: 'rebuild', kind: 'man', cast: 'mason', verse: 'rebuild', loop: [[126,350],[136,350],[136,356],[126,356]] },
    { id: 'work', kind: 'man', cast: 'young', verse: 'work', loop: [[-195,95],[-185,95],[-185,102],[-195,102]] },
    { id: 'joy', kind: 'woman', cast: 'woman', verse: 'joy', loop: [[115,48],[125,48],[125,55],[115,55]] },
  ],
};
