// data/gallery/index-pack.json: index.json's rows turned into columns, which compresses to 60 KB where the rows take 77.
// The pages fetch this; index.json stays beside it, row by row, for the build, the checks and any tab opened before this
// format. scripts/build-gallery-data.mjs writes both from one object, and tests/gallery/index-pack.test.ts holds them equal.

export type IndexRow = [string, number, number, number, string, string, string, number, string?, string?];
export type RawIndex = { v: number; n: number; ok: number; books: number[]; jr: Record<string, string>; ev: IndexRow[] };

/** Columns in the order of a row. `id`: the part before "-chapter-verse" of the first verse, or "=" and the whole id where
 *  the id is not made that way. `s`: the step from the row before. `e`: the distance from `s`. `ok`: one digit a row. */
export type PackedIndex = Omit<RawIndex, 'ev'> & {
  c: [id: string[], b: number[], s: number[], e: number[], zh: string[], en: string[], q: string, ok: string, ru: string[], pv: string];
};

const tail = (s: number) => `-${Math.floor((s % 1_000_000) / 1000)}-${s % 1000}`;

export function packIndex({ ev, ...rest }: RawIndex): PackedIndex {
  let prev = 0;
  return {
    ...rest,
    c: [
      ev.map(([id, , s]) => (id.endsWith(tail(s)) ? id.slice(0, -tail(s).length) : `=${id}`)),
      ev.map((r) => r[1]),
      ev.map((r) => { const d = r[2] - prev; prev = r[2]; return d; }),
      ev.map((r) => r[3] - r[2]),
      ev.map((r) => r[4]),
      ev.map((r) => r[5]),
      ev.map((r) => r[6]).join(','),
      ev.map((r) => (r[7] === 1 ? '1' : '0')).join(''),
      ev.map((r) => r[8] ?? ''),
      ev.map((r) => r[9] ?? '').join(','),
    ],
  };
}

export function unpackIndex({ c, ...rest }: PackedIndex): RawIndex {
  const [id, b, step, len, zh, en, q, ok, ru, pv] = c;
  const qs = q.split(','), pvs = pv.split(',');
  let s = 0;
  return {
    ...rest,
    ev: id.map((head, i): IndexRow => {
      s += step[i]!;
      return [head.startsWith('=') ? head.slice(1) : head + tail(s), b[i]!, s, s + len[i]!, zh[i]!, en[i]!, qs[i]!, ok[i] === '1' ? 1 : 0, ru[i]!, pvs[i]!];
    }),
  };
}
