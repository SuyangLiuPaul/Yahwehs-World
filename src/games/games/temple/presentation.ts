import type { Subject } from '../tabernacle/world.ts';
import { HOUSE, HALL, SEA, PORCH, QUARRY, FINISHED } from './world.ts';
export const TEMPLE_MOMENT_MS: Record<string, number> = { silence: 7000, offsets: 6500, gold: 6500, pillars: 6000, oxen: 6500, procession: 12000 };
export function templeMomentSubject(kind: string, t: number): Subject {
    if (kind === 'silence') return t < .45 ? QUARRY : [-32, -12, 32, 12, 4];
    if (kind === 'offsets') return HOUSE;
    if (kind === 'gold') return HALL;
    if (kind === 'pillars') return PORCH;
    if (kind === 'oxen') return SEA;
    if (kind === 'procession') return t >= .92 ? FINISHED : t < .35 ? HOUSE : HALL;
    return HOUSE;
}
/** Knocks/saws are tools at the quarry, footsteps during the procession, never on site. */
export function templeSoundAllowed(sound: string, moment = '', t = 0) {
    return !['knock', 'saw'].includes(sound) || moment === 'silence' && t < .45 || sound === 'knock' && moment === 'procession' && t < .72;
}
