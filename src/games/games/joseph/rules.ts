/** The sums of Joseph's storehouses, apart from the picture. Scripture gives the fifth (Gen 41:34) and the twice seven years; the number of cities,
 *  of sheaves and of sacks is the game's own, chosen so that the sum comes out: what one good year lays up carries one lean year. */
export const YEARS = 7, CITIES = 3, SHARE = 3, ROWS = 4, ROW = 5;
/** Stage 1: rows of five sheaves; one of each five is the fifth. */
export interface Plan { stored: number[] }   // for each row the place of the sheaf stored, or -1
export const plan = (): Plan => ({ stored: Array(ROWS).fill(-1) });
export const sheafOf = (id: string) => { const [, r, i] = id.split('.'); return { row: Number(r), i: Number(i) }; };
export function storeFifth(s: Plan, row: number, i: number): boolean { if (s.stored[row] !== -1) return false; s.stored[row] = i; return true; }
export const planDone = (s: Plan) => s.stored.every(v => v >= 0);
/** Stage 2: the city whose fields each sheaf of a year stands in. Every city has seven in the end. */
export const HARVEST: readonly (readonly number[])[] = [[0, 1, 2], [1, 2, 0], [2, 2, 0], [1, 0, 1], [0, 2, 1], [2, 0, 0], [1, 2, 1]];
export interface Good { year: number; left: number[]; stores: number[] }
export const good = (): Good => ({ year: 0, left: [0, 1, 2], stores: Array(CITIES).fill(0) });
/** A sheaf brought to a city: only its own takes it (41:48). */
export function lay(s: Good, i: number, city: number): 'no' | 'ok' | 'year' | 'done' {
    if (!s.left.includes(i) || HARVEST[s.year]![i] !== city) return 'no';
    s.left = s.left.filter(v => v !== i); s.stores[city]!++;
    if (s.left.length) return 'ok';
    if (s.year === YEARS - 1) return 'done';
    s.year++; s.left = [0, 1, 2]; return 'year';
}
/** Stage 3: baskets until the count is given up (41:49). */
export const BASKETS = 6, COUNTS = ['', '60', '700', '8 000', '90 000', '1 000 000'] as const;
/** Stage 4. Three households come each year; `asks` is how many baskets each has brought. One sack each is what the store can bear. */
export const ASKS: readonly (readonly number[])[] = [[1, 1, 1], [1, 2, 1], [2, 1, 1], [1, 1, 2], [2, 1, 2], [1, 2, 1], [1, 1, 1]];
export interface Lean { year: number; sacks: number; given: number[] }
export const lean = (): Lean => ({ year: 0, sacks: YEARS * SHARE, given: [0, 0, 0] });
export const outThisYear = (s: Lean) => s.given.reduce((a, b) => a + b, 0);
export const canGive = (s: Lean, who: number) => s.sacks > 0 && s.given[who]! < ASKS[s.year]![who]!;
/** What the years after this one still need. */
export const needAfter = (s: Lean) => (YEARS - 1 - s.year) * SHARE;
export function give(s: Lean, who: number): 'no' | 'ok' | 'year' | 'short' | 'done' {
    if (!canGive(s, who)) return 'no';
    s.sacks--; s.given[who]!++;
    if (s.given.some(v => v === 0)) return 'ok';
    if (s.sacks < needAfter(s)) return 'short';
    if (s.year === YEARS - 1) return 'done';
    s.year++; s.given = [0, 0, 0]; return 'year';
}
/** The year is played again with the store as it stood when the year began. Nobody has gone without. */
export function replayYear(s: Lean) { s.sacks += outThisYear(s); s.given = [0, 0, 0]; }
/** Stage 5: three companies of travellers, two sacks to a beast. */
export const TRAVELLERS = 3, PER_BEAST = 2;
const ints = (a: unknown, n: number, lo: number, hi: number): a is number[] => Array.isArray(a) && a.length === n && a.every(v => Number.isInteger(v) && v >= lo && v <= hi);
export const readPlan = (x: unknown): Plan => { const s = x as Plan; return s && ints(s.stored, ROWS, -1, ROW - 1) && !planDone(s) ? { stored: [...s.stored] } : plan(); };
export const readGood = (x: unknown): Good => {
    const s = x as Good; if (!s || !Number.isInteger(s.year) || s.year < 0 || s.year >= YEARS || !Array.isArray(s.left) || !s.left.length || !s.left.every(v => [0, 1, 2].includes(v)) || new Set(s.left).size !== s.left.length || !ints(s.stores, CITIES, 0, YEARS)) return good();
    return { year: s.year, left: [...s.left], stores: storesAt(s.year, s.left) };
};
export function storesAt(year: number, left: readonly number[]) { const n = Array(CITIES).fill(0) as number[]; for (let y = 0; y <= year; y++) HARVEST[y]!.forEach((c, i) => { if (y < year || !left.includes(i)) n[c]!++; }); return n; }
export const readLean = (x: unknown): Lean => { const s = x as Lean; if (!s || !Number.isInteger(s.year) || s.year < 0 || s.year >= YEARS || !ints(s.given, 3, 0, 2)) return lean(); const l: Lean = { year: s.year, sacks: (YEARS - s.year) * SHARE, given: [0, 0, 0] }; s.given.forEach((n, who) => { for (let i = 0; i < n; i++) if (canGive(l, who)) { l.sacks--; l.given[who]!++; } }); if (l.given.every(v => v > 0)) replayYear(l); return l; };
export const readCount = (x: unknown, n: number, top: number): number[] => { const s = (x as { n?: unknown })?.n; return ints(s, n, 0, top) && (s as number[]).some(v => v < top) ? [...s as number[]] : Array(n).fill(0); };
