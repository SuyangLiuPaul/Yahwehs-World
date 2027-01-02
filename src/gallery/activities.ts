// Order by the first passage on each card. Keep the name, link and picture in the original catalogues.
import { WALKS, isOpenWalk, type Walk } from './walks.ts';
import { GAMES, isOpenGame } from './games.ts';

type Line = [en: string, zh: string, ru: string];
/** read by the build too: the page of a walk that is not open yet has its line already */
export const places: Record<Walk['id'], Line> = {
  ark: ['Explore all three decks.', '走进方舟，看看三层船舱。', 'Осмотрите три палубы.'],
  egypt: ['See the grain stored and sold.', '看粮食怎样积存，又怎样粜出。', 'Посмотрите, как хранили хлеб.'],
  crossing: ['Walk through the sea.', '从两道水墙之间走过。', 'Пройдите сквозь море.'],
  sinai: ['Look up from the camp.', '站在营中仰望西乃山。', 'Взгляните на гору из стана.'],
  tabernacle: ['Walk past the altar.', '走过祭坛，进入帐幕。', 'Войдите в шатёр.'],
  jericho: ['Follow the wall to the gate.', '沿着城墙走到城门。', 'Дойдите до ворот.'],
  bethlehem: ['From Ruth’s field to the manger.', '从路得的麦田走到马槽旁。', 'От поля Руфи до яслей.'],
  temple: ['See the carvings in gold.', '进殿看金饰和雕刻。', 'Рассмотрите резьбу.'],
  palace: ['Walk among cedar pillars.', '在香柏木柱之间穿行。', 'Идите между колоннами.'],
  nehemiah: ['Find the city gates.', '在修好的城墙上找城门。', 'Найдите городские ворота.'],
  babylon: ['Go from the gate to the river.', '从蓝色城门走到河边。', 'Идите от ворот к реке.'],
  ezekiel: ['Follow the temple stream.', '沿着从殿里流出的水走。', 'Идите вдоль потока.'],
  capernaum: ['Walk from boats to synagogue.', '从渔船边走到会堂。', 'Идите от лодок к синагоге.'],
  herod: ['Cross the temple courts.', '穿过圣殿的院子。', 'Пройдите через дворы.'],
  voyage: ['Stand on deck in the storm.', '在风浪中走上甲板。', 'Выйдите на палубу в бурю.'],
  'new-jerusalem': ['Find the tree of life.', '找生命水的河与生命树。', 'Найдите дерево жизни.'],
};
const games: Record<typeof GAMES[number]['id'] | 'camp', Line> = {
  ark: ['Build the ark plank by plank.', '一块块铺上木板，造出方舟。', 'Соберите ковчег из досок.'],
  rebekah: ['Draw water for the servant and his ten camels.', '为仆人和十匹骆驼打水。', 'Напоите слугу и десять верблюдов.'],
  joseph: ['Store grain for the famine.', '为荒年储存粮食。', 'Сделайте запас зерна.'],
  passover: ['Help a family get ready to leave Egypt.', '帮一家人准备出埃及。', 'Помогите семье приготовиться к выходу из Египта.'],
  manna: ['Gather manna for everyone.', '按人数收取吗哪。', 'Соберите манну для всех.'],
  tabernacle: ['Set up the tent and court.', '支起帐幕，围好院子。', 'Поставьте шатёр и ограду.'],
  camp: ['Place the tribes in camp.', '把各支派安置在会幕四周。', 'Разбейте стан у скинии.'],
  gideon: ['Lead the three companies around the camp.', '带三队人围住营地。', 'Проведите три отряда вокруг стана.'],
  ruth: ['Gather leftover grain.', '跟在收割的人身后捡麦穗。', 'Подберите колосья.'],
  david: ['Pick stones for the sling.', '为大卫的机弦挑选石子。', 'Найдите камни для пращи.'],
  temple: ['Lay the temple stones.', '用石头建起圣殿。', 'Возведите храм из камней.'],
  elijah: ['Build an altar of 12 stones.', '用十二块石头重修祭坛。', 'Сложите жертвенник.'],
  nehemiah: ['Repair Jerusalem’s wall.', '修补耶路撒冷的城墙。', 'Восстановите стену.'],
  esther: ['Help Esther plead her case.', '帮助以斯帖向王求情。', 'Помогите Есфири у царя.'],
  daniel: ['Choose food for Daniel.', '为但以理和朋友挑选食物。', 'Выберите пищу.'],
  jonah: ['Follow Jonah to Nineveh.', '跟约拿从船上一路到尼尼微。', 'Идите с Ионой в Ниневию.'],
  builder: ['Build on rock and on sand, then see the storm.', '在磐石上和沙土上各盖一座房子，再看风雨来到。', 'Постройте дома на камне и на песке и дождитесь бури.'],
  sower: ['Sow seed on four soils.', '跟着撒种的人，看种子落在哪里。', 'Посейте на четырёх землях.'],
  samaritan: ['Help a wounded traveller.', '在路边照应一个受伤的人。', 'Помогите раненому в пути.'],
  lost: ['Find the lost sheep and the silver coin.', '找回迷失的羊和失落的银币。', 'Найдите пропавшую овцу и серебряную монету.'],
  loaves: ['Carry bread to five thousand people.', '把饼和鱼送到五千人那里。', 'Разнесите хлеб пяти тысячам.'],
  voyage: ['Help the crew in the storm.', '在风暴中帮水手们脱险。', 'Помогите морякам в бурю.'],
};
const camp = {
  id: 'camp', href: '/camp.html', still: '/pictures/thumb/numbers-1-1.webp',
  title: { en: 'The camp of Israel', zh: '以色列的营', ru: 'Стан Израиля' },
  ref: { en: 'Numbers 2–3', zh: '民数记 2–3', ru: 'Числа 2–3' },
};
export type Activity = Pick<Walk, 'href' | 'still' | 'title' | 'ref'> & { id: string; line: Line; kind: 'places' | 'games' };
function ordered(kind: Activity['kind'], rows: readonly Omit<Activity, 'kind' | 'line'>[], lines: Record<string, Line>): Activity[] {
  const order = Object.keys(lines);
  return rows.map(row => ({ ...row, kind, line: lines[row.id]! })).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
export const activities = [
  ...ordered('places', WALKS.filter(w => isOpenWalk(w.id)), places),
  ...ordered('games', [...GAMES.filter(g => isOpenGame(g.id)), camp], games),
];
