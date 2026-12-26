import { readFileSync } from 'node:fs';
export const CARD_BANNED=/\bLORD\b|耶和华|耶和華|上帝|Господ\p{L}*/giu;
export const TYPOLOGY=/typology|foreshadow|type of Christ|picture of Christ|预表|預表|象征基督|象徵基督|прообраз/iu;
export const cardAllow=JSON.parse(readFileSync(new URL('../../src/games/data/wording-allow.json',import.meta.url),'utf8'));
/** Only the reviewed ref+edition pair can opt out; reviewer/date are required, never a global regex hole. */
export function allowedCard(ref,edition,allow=cardAllow) {
  return allow.some(a=>a.edition===edition&&a.ref.b===ref.b&&a.ref.c===ref.c&&a.ref.v[0]===ref.v[0]&&a.ref.v[1]===ref.v[1]&&!!a.reviewer&&/^\d{4}-\d{2}-\d{2}$/.test(a.date));
}
export function wordingHits(card,edition) {return allowedCard(card.ref,edition)?[]:[...card.text.matchAll(CARD_BANNED)].map(m=>m[0]);}
