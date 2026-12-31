// The camp of Israel as Numbers 2 and 3 give it. Numbers and names are the text's; nothing here is reconstructed.
// Chinese names follow the Union Version; Russian the Synodal forms.

export type Side = 'east' | 'south' | 'west' | 'north';
export type Text = readonly [en: string, zh: string, ru: string];

export interface Tribe { id: string; side: Side; name: Text; count: number; verse: string }
export interface House { id: string; side: Side; name: Text; verse: string }

export const SIDES: Record<Side, { name: Text; camp: Text; verse: string; total: number; order: number }> = {
  east: { name: ['East, toward the sunrise', '东边，向日出之地', 'К востоку, к восходу'], camp: ['Camp of Judah', '犹大营', 'Стан Иуды'], verse: 'Numbers 2:3-9', total: 186_400, order: 1 },
  south: { name: ['South', '南边', 'К югу'], camp: ['Camp of Reuben', '流便营', 'Стан Рувима'], verse: 'Numbers 2:10-16', total: 151_450, order: 2 },
  west: { name: ['West', '西边', 'К западу'], camp: ['Camp of Ephraim', '以法莲营', 'Стан Ефрема'], verse: 'Numbers 2:18-24', total: 108_100, order: 4 },
  north: { name: ['North', '北边', 'К северу'], camp: ['Camp of Dan', '但营', 'Стан Дана'], verse: 'Numbers 2:25-31', total: 157_600, order: 5 },
};
/** The tent of meeting sets out third, between the second camp and the third (Numbers 2:17). */
export const TENT_ORDER = 3;
export const TOTAL = 603_550;   // Numbers 2:32

export const TRIBES: readonly Tribe[] = [
  { id: 'judah', side: 'east', name: ['Judah', '犹大', 'Иуда'], count: 74_600, verse: 'Numbers 2:3-4' },
  { id: 'issachar', side: 'east', name: ['Issachar', '以萨迦', 'Иссахар'], count: 54_400, verse: 'Numbers 2:5-6' },
  { id: 'zebulun', side: 'east', name: ['Zebulun', '西布伦', 'Завулон'], count: 57_400, verse: 'Numbers 2:7-8' },
  { id: 'reuben', side: 'south', name: ['Reuben', '流便', 'Рувим'], count: 46_500, verse: 'Numbers 2:10-11' },
  { id: 'simeon', side: 'south', name: ['Simeon', '西缅', 'Симеон'], count: 59_300, verse: 'Numbers 2:12-13' },
  { id: 'gad', side: 'south', name: ['Gad', '迦得', 'Гад'], count: 45_650, verse: 'Numbers 2:14-15' },
  { id: 'ephraim', side: 'west', name: ['Ephraim', '以法莲', 'Ефрем'], count: 40_500, verse: 'Numbers 2:18-19' },
  { id: 'manasseh', side: 'west', name: ['Manasseh', '玛拿西', 'Манассия'], count: 32_200, verse: 'Numbers 2:20-21' },
  { id: 'benjamin', side: 'west', name: ['Benjamin', '便雅悯', 'Вениамин'], count: 35_400, verse: 'Numbers 2:22-23' },
  { id: 'dan', side: 'north', name: ['Dan', '但', 'Дан'], count: 62_700, verse: 'Numbers 2:25-26' },
  { id: 'asher', side: 'north', name: ['Asher', '亚设', 'Асир'], count: 41_500, verse: 'Numbers 2:27-28' },
  { id: 'naphtali', side: 'north', name: ['Naphtali', '拿弗他利', 'Неффалим'], count: 53_400, verse: 'Numbers 2:29-30' },
];

export const HOUSES: readonly House[] = [
  { id: 'aaron', side: 'east', name: ['Moses and Aaron', '摩西、亚伦', 'Моисей и Аарон'], verse: 'Numbers 3:38' },
  { id: 'kohath', side: 'south', name: ['Kohathites', '哥辖族', 'Каафовы'], verse: 'Numbers 3:29' },
  { id: 'gershon', side: 'west', name: ['Gershonites', '革顺族', 'Гирсоновы'], verse: 'Numbers 3:23' },
  { id: 'merari', side: 'north', name: ['Merarites', '米拉利族', 'Мерарины'], verse: 'Numbers 3:35' },
];
