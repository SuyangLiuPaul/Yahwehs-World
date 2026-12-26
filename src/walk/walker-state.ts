// The interaction owns a visit until the reader leaves the outer radius. Cooldown
// survives leaving/re-entering; another close figure cannot steal an active bubble.
export const ENTER = 3.5, LEAVE = 5, COOLDOWN = 24;
export interface Visit { near: boolean; spoken: boolean; cooldown: number }
export const newVisit = (): Visit => ({ near: false, spoken: false, cooldown: 0 });
export function visitStep(v: Visit, distance: number, dt: number, allowed: boolean, available: boolean) {
  v.cooldown = Math.max(0, v.cooldown - dt);
  if (v.near ? distance > LEAVE : distance <= ENTER) {
    v.near = !v.near;
    if (!v.near) v.spoken = false;
  }
  const speak = v.near && !v.spoken && v.cooldown === 0 && allowed && available;
  if (speak) { v.spoken = true; v.cooldown = COOLDOWN; }
  return { stopped: allowed && v.near, speak };
}
export const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const turnToward = (from: number, to: number, dt: number) => from + angleDelta(from, to) * (1 - Math.exp(-5 * dt));
export const headYaw = (body: number, target: number) => Math.max(-Math.PI / 3, Math.min(Math.PI / 3, angleDelta(body, target)));

export interface ColliderBox { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } }
// A 64 cm wide, 1.75 m tall swept body, sampled every 8 cm, including both endpoints.
// The runtime also checks each proposed step against the current boxes (variants/cubit).
export function blocked(x: number, y: number, z: number, boxes: readonly ColliderBox[]) {
  return boxes.some(b => y + 1.75 > b.min.y + .04 && y + .08 < b.max.y
    && x + .32 > b.min.x && x - .32 < b.max.x && z + .32 > b.min.z && z - .32 < b.max.z);
}
export function patrolHits(loop: readonly (readonly [number, number])[], cubit: number,
  ground: (x: number, z: number) => number, boxes: readonly ColliderBox[]) {
  let hits = 0;
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length]!;
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * cubit / .08);
    for (let j = 0; j <= n; j++) {
      const t = j / Math.max(1, n), x = (a[0] + (b[0] - a[0]) * t) * cubit, z = (a[1] + (b[1] - a[1]) * t) * cubit;
      if (blocked(x, ground(x, z), z, boxes)) hits++;
    }
  });
  return hits;
}
