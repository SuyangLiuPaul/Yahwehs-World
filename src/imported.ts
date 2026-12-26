export function checkedId(id: unknown): string {
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)) throw Error('Invalid content ID');
  return id;
}

export function count(n: unknown): number {
  if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) throw Error('Invalid count');
  return n;
}

export const journeyHref = (id: string) => '/#journey=' + encodeURIComponent(checkedId(id));

export function textElement<K extends keyof HTMLElementTagNameMap>(tag: K, text: string, cls = '', doc = document) {
  const el = doc.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
}
