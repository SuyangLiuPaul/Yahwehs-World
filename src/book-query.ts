/** Legacy reader URLs use a one-based book or chapter index. */
export function legacyBookQueryNumber(value: string | null, max: number): number | null {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 1 && number <= max ? number : null;
}
