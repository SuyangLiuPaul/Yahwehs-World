import test from 'node:test';
import assert from 'node:assert/strict';
const { houseShellParts, massingParts } = await import('../../src/walk/jerusalem-surfaces.ts');

for (const [name, parts, w, h, d, front] of [
  ['house', houseShellParts(12, 9, 10), 12, 9, 10, -1],
  ['precinct block', massingParts(100, 31.2, 50), 100, 31.2, 50, 1],
] as const) {
  test(`${name}: a masonry shell with a roof, a parapet and real openings, no pasted black rectangles`, () => {
    const names = new Set(parts.map((p) => p.name));
    for (const need of ['rear masonry', 'front masonry', 'roof parapet']) assert.ok(names.has(need), need);
    assert.ok(parts.some((p) => p.finish === 'roof'));
    const shutters = parts.filter((p) => p.finish === 'timber');
    assert.ok(shutters.length >= 3, 'a door and windows');
    // every opening is a hole in the front wall, and its shutter sits behind the wall's outer face
    const frontFace = front * d / 2;
    const walls = parts.filter((p) => p.name === 'front masonry');
    for (const s of shutters) {
      assert.ok(Math.abs(s.z) < Math.abs(frontFace) - .1, `${s.name} is recessed`);
      for (const wall of walls) {
        const overlapX = Math.min(s.x + s.w / 2, wall.x + wall.w / 2) - Math.max(s.x - s.w / 2, wall.x - wall.w / 2);
        const overlapY = Math.min(s.y + s.h, wall.y + wall.h) - Math.max(s.y, wall.y);
        assert.ok(overlapX <= 1e-6 || overlapY <= 1e-6, `${s.name} is a hole, not stuck on the wall`);
      }
    }
    for (const p of parts) assert.ok(Math.abs(p.x) <= w / 2 + 1 && p.y >= 0 && p.y + p.h <= h + 2 && Math.abs(p.z) <= d / 2 + 1, `${p.name} stays inside the block`);
  });
}
