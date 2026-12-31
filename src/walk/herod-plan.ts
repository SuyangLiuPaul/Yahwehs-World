// Levels and ground of the Temple Mount in the time of the Gospels, in cubits: +x east, +z north, the pavement of the outer court at 0.
//
// Where the numbers come from. Scripture names the courts, gates and porches but gives none of their measures. The measures here are from two
// writers outside Scripture, the Mishnah (tractate Middot) and Josephus (Jewish War 5, Antiquities 15); where they differ the walk's Evidence
// page says so. The valleys are drawn closer than they lie: from the wall to the top of the Mount of Olives is about 350 metres here.
import { fbm, smoothstep } from './jerusalem-terrain.ts';

export const LEVEL = {
  plaza: -10, passage: -5.2, outer: 0, terrace: 2.8, women: 3.8, israel: 6.8, priests: 7.55, altar: 16.55, house: 13.55, antonia: 8,
} as const;
/** The Mount's outer faces. */
export const MOUNT = { x0: -234, x1: 302, z0: -346, z1: 192 } as const;
export const COURT_TOP = LEVEL.women + 25;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The hills round the Mount: the Kidron and the Mount of Olives east, the Tyropoeon and the upper city west, Ophel south, Bezetha north. */
export function hillsCubits(x: number, z: number): number {
  const south = Math.max(0, -346 - z);
  const kidronX = 446 - 0.24 * south, kidronY = -104 + Math.max(-60, Math.min(46, (z + 340) * 0.075));
  const valleyX = -306 + 0.3 * south, valleyY = -40 + Math.max(-108, Math.min(34, z < 0 ? z * 0.085 : z * 0.09));
  const ridge = z > 192 ? mix(-13, 34, smoothstep(212, 620, z)) - 9 * smoothstep(192, 206, z) * (1 - smoothstep(214, 246, z)) : mix(-14, -138, smoothstep(-440, -1220, z)) - (z > -346 ? 6 : 0);
  let h: number;
  if (x >= kidronX) {
    const d = x - kidronX;
    h = mix(kidronY, 132 - 26 * smoothstep(120, 700, Math.abs(z + 40)), smoothstep(6, 590, d) ** 1.12) - 60 * smoothstep(640, 1500, d);
  } else if (x <= valleyX) {
    const d = valleyX - x;
    h = mix(valleyY, 38 - 46 * smoothstep(-420, -900, z), smoothstep(4, 300, d)) - 50 * smoothstep(520, 1300, d);
  } else {
    const wide = Math.min(176, (kidronX - valleyX) * 0.46);
    const fromEast = smoothstep(4, wide, kidronX - x), fromWest = smoothstep(4, wide * 0.6, x - valleyX);
    h = mix(kidronY, mix(valleyY, ridge, fromWest), fromEast);
  }
  h += (fbm(x * 0.011, z * 0.011, 3) - 0.5) * 15;
  // The broad pavement before the southern gates, and the street below it.
  const plaza = smoothstep(150, 108, Math.abs(x)) * smoothstep(-496, -428, z) * (z < -330 ? 1 : 0);
  return mix(h, LEVEL.plaza - 0.4, plaza);
}

/** The ground a walker's foot finds where no floor is laid: the hills outside, the pavement inside, and down in the two gate passages. */
export function footing(x: number, z: number): number {
  if (x < MOUNT.x0 || x > MOUNT.x1 || z < MOUNT.z0 || z > MOUNT.z1) {
    if (z >= -376 && z < MOUNT.z0 && Math.abs(x) <= 86) return LEVEL.plaza + ((z + 376) / 30) * (LEVEL.passage - LEVEL.plaza);
    return z >= -430 && z < MOUNT.z0 && Math.abs(x) <= 108 ? LEVEL.plaza : hillsCubits(x, z);
  }
  if (z <= -250) {
    const lane = Math.max(smoothstep(-68, -59, x) * (1 - smoothstep(-37, -28, x)), smoothstep(24, 33, x) * (1 - smoothstep(67, 76, x)));
    if (lane > 0) return LEVEL.passage * lane * (z > -284 ? 1 - Math.min(1, (z + 284) / 26) : 1);
  }
  return LEVEL.outer;
}
