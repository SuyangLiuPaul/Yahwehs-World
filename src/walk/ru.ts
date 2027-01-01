// Russian for the first-person walks (tabernacle, temple, ark, palace, nehemiah).
//
// The walks' own strings are written `en` / `zh` and, for Russian, `ru` beside them; `t(en, zh, ru)` in locale.ts
// picks one, and a missing `ru` falls back to ENGLISH, never to Chinese. The language is the site's one locale
// (localStorage 'ydh.locale', or a shared link's `#lang=ru`), read by locale.ts.
//
// This module holds what is shared by the five: how a verse reference is written in Russian, and the one-line
// helpers the pages use for it.
import { fullLocale, type Locale } from '../locale.ts';

export const isRu = (): boolean => fullLocale() === 'ru';

// Book names as the Synodal Bible gives them. Short forms are the conventional ones (Исх 26:1, 3 Цар 6:2);
// the long forms are used where the source wrote the book out (a card's "Exodus 25:10"). Note 1-2 Kings are
// 3-4 Царств and 1-2 Samuel are 1-2 Царств in the Synodal; Chronicles are Паралипоменон; Nehemiah is Неемия.
// [English spellings found in the walks' data] → [short, long]
const BOOKS: [string[], string, string][] = [
  [['Gen', 'Genesis'], 'Быт', 'Бытие'],
  [['Ex', 'Exod', 'Exodus'], 'Исх', 'Исход'],
  [['Lev', 'Leviticus'], 'Лев', 'Левит'],
  [['Num', 'Numbers'], 'Числ', 'Числа'],
  [['Deut', 'Deuteronomy'], 'Втор', 'Второзаконие'],
  [['Josh', 'Joshua'], 'Нав', 'Иисус Навин'],
  [['Judg', 'Judges'], 'Суд', 'Судей'],
  [['Ruth'], 'Руф', 'Руфь'],
  [['1 Sam', '1 Samuel'], '1 Цар', '1 Царств'],
  [['2 Sam', '2 Samuel'], '2 Цар', '2 Царств'],
  [['1 Kgs', '1 Kings'], '3 Цар', '3 Царств'],
  [['2 Kgs', '2 Kings'], '4 Цар', '4 Царств'],
  [['1 Chr', '1 Chronicles'], '1 Пар', '1 Паралипоменон'],
  [['2 Chr', '2 Chronicles'], '2 Пар', '2 Паралипоменон'],
  [['Ezra'], 'Езд', 'Ездра'],
  [['Neh', 'Nehemiah'], 'Неем', 'Неемия'],
  [['Esth', 'Esther'], 'Есф', 'Есфирь'],
  [['Job'], 'Иов', 'Иов'],
  [['Ps', 'Pss', 'Psalm', 'Psalms'], 'Пс', 'Псалом'],
  [['Prov', 'Proverbs'], 'Притч', 'Притчи'],
  [['Eccl', 'Ecclesiastes'], 'Еккл', 'Екклесиаст'],
  [['Song', 'Songs'], 'Песн', 'Песнь песней'],
  [['Isa', 'Isaiah'], 'Ис', 'Исаия'],
  [['Jer', 'Jeremiah'], 'Иер', 'Иеремия'],
  [['Lam'], 'Плач', 'Плач Иеремии'],
  [['Ezek', 'Ezekiel'], 'Иез', 'Иезекииль'],
  [['Dan', 'Daniel'], 'Дан', 'Даниил'],
  [['Hos'], 'Ос', 'Осия'],
  [['Joel'], 'Иоил', 'Иоиль'],
  [['Amos'], 'Ам', 'Амос'],
  [['Obad'], 'Авд', 'Авдий'],
  [['Jonah'], 'Иона', 'Иона'],
  [['Mic', 'Micah'], 'Мих', 'Михей'],
  [['Nah'], 'Наум', 'Наум'],
  [['Hab'], 'Авв', 'Аввакум'],
  [['Zeph'], 'Соф', 'Софония'],
  [['Hag', 'Haggai'], 'Агг', 'Аггей'],
  [['Zech'], 'Зах', 'Захария'],
  [['Mal'], 'Мал', 'Малахия'],
  [['Matt', 'Matthew'], 'Мф', 'От Матфея'],
  [['Mark'], 'Мк', 'От Марка'],
  [['Luke'], 'Лк', 'От Луки'],
  [['John'], 'Ин', 'От Иоанна'],
  [['Acts'], 'Деян', 'Деяния'],
  [['Rom', 'Romans'], 'Рим', 'Римлянам'],
  [['1 Cor'], '1 Кор', '1 Коринфянам'],
  [['2 Cor'], '2 Кор', '2 Коринфянам'],
  [['Gal'], 'Гал', 'Галатам'],
  [['Eph'], 'Еф', 'Ефесянам'],
  [['Phil'], 'Флп', 'Филиппийцам'],
  [['Col'], 'Кол', 'Колоссянам'],
  [['1 Thess'], '1 Фес', '1 Фессалоникийцам'],
  [['2 Thess'], '2 Фес', '2 Фессалоникийцам'],
  [['1 Tim'], '1 Тим', '1 Тимофею'],
  [['2 Tim'], '2 Тим', '2 Тимофею'],
  [['Titus'], 'Тит', 'Титу'],
  [['Heb'], 'Евр', 'Евреям'],
  [['Jas'], 'Иак', 'Иакова'],
  [['1 Pet', '1 Peter'], '1 Пет', '1 Петра'],
  [['2 Pet', '2 Peter'], '2 Пет', '2 Петра'],
  [['1 John'], '1 Ин', '1 Иоанна'],
  [['Jude'], 'Иуд', 'Иуды'],
  [['Rev', 'Revelation'], 'Откр', 'Откровение'],
];

const LOOKUP = new Map<string, { short: string; long: string; isLong: boolean }>();
for (const [names, short, long] of BOOKS) {
  // Five letters or more (Exodus, Genesis, 1 Kings, Romans) is a book written out; Ex, Exod, Gen, 1 Kgs are abbreviations.
  for (const n of names) LOOKUP.set(n, { short, long, isLong: n.replace(/^\d /, '').length >= 5 });
}
const NAME_RE = new RegExp(
  `(?<![A-Za-z])(${[...LOOKUP.keys()].sort((a, b) => b.length - a.length).join('|')})(?=\\.? ?\\d)`,
  'g',
);

/** An English-book reference ("1 Kgs 6:3, 7:21; 2 Chr 3:1", "Exodus 25:10") written the Synodal way
 *  ("3 Цар 6:3, 7:21; 2 Пар 3:1", "Исход 25:10"). A book spelled out in the source stays spelled out;
 *  an abbreviation stays an abbreviation. Chapter and verse numbers are carried over unchanged. */
export function refRu(ref: string): string {
  // The walks write a reference as "<Chinese> · <English>" or as English alone; Russian reads the English half.
  const en = (ref.includes(' · ') ? ref.slice(ref.lastIndexOf(' · ') + 3) : ref);
  return en.replace(NAME_RE, (name) => {
    const b = LOOKUP.get(name);
    return b ? (b.isLong ? b.long : b.short) : name;
  });
}

/** What the HUD shows under a stop or a place: the site's usual bilingual line for every language but Russian,
 *  and a Russian one for Russian — never the Chinese half. */
export const verseText = (ref: string): string => (isRu() ? refRu(ref) : ref);

/** A walk reference ("王上 7:15 · 1 Kgs 7:15") in one language, before any Traditional conversion: the English half
 *  in English, the Chinese half in Chinese, the English half in Synodal form in Russian. A reference written in
 *  English only has no Chinese to give and comes back unchanged; tests/gallery/walk-refs.test.ts keeps the five
 *  walks from writing one. */
export function refIn(ref: string, loc: Locale): string {
  if (loc === 'ru') return refRu(ref);
  const parts = ref.split(' · ');
  if (parts.length < 2) return ref;
  return loc === 'en' ? parts[parts.length - 1]! : parts[0]!;
}
