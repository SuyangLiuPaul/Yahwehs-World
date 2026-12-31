// The key a model's shorter triangle lists are filed under (public/walks/assets/lods.bin; made by scripts/figure-lods.mjs, read by lod.ts).

/** vertex count, triangle count, and a checksum over the triangles */
export function lodKey(vertices: number, index: ArrayLike<number>): string {
  let h = 2166136261;
  for (let i = 0; i < index.length; i++) h = Math.imul(h ^ index[i]!, 16777619);
  return `${vertices}:${index.length / 3}:${(h >>> 0).toString(36)}`;
}
