// The beasts aboard the ark (Gen 6:19–20; 7:2–3, 8–9, 14–16): every kind, how many, and how big. No three.js here,
// so the catalogue, the gallery tests and the credits page can read it without loading the engine.
//
// Counts are the text's: a male and a female of every kind (6:19), seven and seven of the clean beasts and birds
// (7:2–3, owner's ruling 2026-11-25: unclean birds such as raven, eagle, ostrich come in one pair). Which species stand for a "kind" is a display choice (handoff/FIGURES.md). The four kinds
// in the first block are the earlier figures (public/models/{ox,camel,dove,raven}.glb); the rest are the open
// models packed by scripts/ark-animals-pack.mjs into public/models/ark-animals.glb (handoff/MANIFEST-assets.md).

export type ArkDeck = 0 | 1 | 2 | 'yard';

export interface AnimalKind {
  /** the node name in ark-animals.glb, or the file name in public/models for a legacy kind */
  id: string;
  en: string; zh: string; ru: string;
  /** animals of this kind aboard (2 = a male and a female; 14 = seven and seven) */
  count: 2 | 14;   // 14 exactly when clean (tests/gallery/ark-animals.test.ts)
  /** where it stands: 0 lower, 1 second, 2 third deck; 'yard' = outside, walking up the gangway (Gen 7:8–9, 7:15) */
  deck: ArkDeck;
  /** stands this tall in metres (nose to hoof for a long-necked beast: the head held up) … */
  h?: number;
  /** … or this long (nose to rump) for a low or level body */
  len?: number;
  /** a model of the earlier figures, placed by ark.ts as before */
  legacy?: boolean;
  /** stands on a roosting bar, not on the floor */
  perch?: boolean;
  /** stands in the open nave beside the stalls (a pair nose to tail, the flock in the aisle), where the walk's eye can see it */
  aisle?: boolean;
  /** clean in Leviticus 11 / Deuteronomy 14 (beasts that chew the cud and split the hoof; the birds not named unclean): seven and seven
   *  (Gen 7:2–3). Every other kind is one pair (a male and a female, 6:19). */
  clean?: boolean;
  /** a small animal housed on the stall fronts: 'crate' and 'cage' stand on a shelf plank on the rail, 'low' is a low fenced pen on the
   *  floor (a pair of the small, or a whole flock of a clean bird) */
  pen?: 'crate' | 'cage' | 'low';
}

export const ANIMAL_KINDS: AnimalKind[] = [
  // ── the earlier figures ────────────────────────────────────────────────
  { id: 'ox', en: 'cattle', zh: '牛', ru: 'крупный скот', count: 14, deck: 0, h: 1.45, legacy: true, clean: true },
  { id: 'camel', en: 'camel', zh: '骆驼', ru: 'верблюд', count: 2, deck: 0, h: 2.05, legacy: true },
  { id: 'dove', en: 'dove', zh: '鸽子', ru: 'голубь', count: 14, deck: 2, h: 0.3, legacy: true, pen: 'low', clean: true },
  { id: 'raven', en: 'raven', zh: '乌鸦', ru: 'ворон', count: 2, deck: 2, h: 0.5, legacy: true, perch: true },
  // ── lower deck: the large and the livestock ───────────────────────────
  { id: 'elephant', en: 'elephant', zh: '大象', ru: 'слон', count: 2, deck: 0, h: 2.6 },
  { id: 'giraffe', en: 'giraffe', zh: '长颈鹿', ru: 'жираф', count: 2, deck: 0, h: 3.4 },
  { id: 'hippo', en: 'hippopotamus', zh: '河马', ru: 'бегемот', count: 2, deck: 0, len: 3.0, aisle: true },
  { id: 'rhino', en: 'rhinoceros', zh: '犀牛', ru: 'носорог', count: 2, deck: 0, len: 3.2, aisle: true },
  { id: 'horse', en: 'horse', zh: '马', ru: 'лошадь', count: 2, deck: 0, h: 1.9, aisle: true },
  { id: 'donkey', en: 'donkey', zh: '驴', ru: 'осёл', count: 2, deck: 0, h: 1.35, aisle: true },
  { id: 'zebra', en: 'zebra', zh: '斑马', ru: 'зебра', count: 2, deck: 0, h: 1.6, aisle: true },
  { id: 'llama', en: 'llama', zh: '美洲驼', ru: 'лама', count: 2, deck: 0, h: 1.5, aisle: true },
  { id: 'pig', en: 'pig', zh: '猪', ru: 'свинья', count: 2, deck: 0, len: 1.4, aisle: true },
  { id: 'sheep', en: 'sheep', zh: '绵羊', ru: 'овца', count: 14, deck: 0, len: 1.1, clean: true },
  { id: 'goat', en: 'goat', zh: '山羊', ru: 'коза', count: 14, deck: 0, len: 1.0, clean: true },
  // ── second deck: hoofed game, the great cats, the bears, the apes, the low-bodied ───────
  { id: 'gazelle', en: 'gazelle', zh: '羚羊', ru: 'газель', count: 14, deck: 1, h: 1.0, clean: true },
  { id: 'stag', en: 'deer', zh: '鹿', ru: 'олень', count: 14, deck: 1, h: 1.7, clean: true },
  { id: 'lion', en: 'lion', zh: '狮子', ru: 'лев', count: 2, deck: 1, len: 2.2, aisle: true },
  { id: 'tiger', en: 'tiger', zh: '老虎', ru: 'тигр', count: 2, deck: 1, len: 2.4, aisle: true },
  { id: 'bear', en: 'bear', zh: '熊', ru: 'медведь', count: 2, deck: 1, len: 1.9, aisle: true },
  { id: 'wolf', en: 'wolf', zh: '狼', ru: 'волк', count: 2, deck: 1, len: 1.3, aisle: true },
  { id: 'cheetah', en: 'cheetah', zh: '猎豹', ru: 'гепард', count: 2, deck: 1, len: 1.4, aisle: true },
  { id: 'kangaroo', en: 'kangaroo', zh: '袋鼠', ru: 'кенгуру', count: 2, deck: 1, h: 1.5, aisle: true },
  { id: 'gorilla', en: 'gorilla', zh: '大猩猩', ru: 'горилла', count: 2, deck: 1, h: 1.3, aisle: true },
  { id: 'panda', en: 'panda', zh: '大熊猫', ru: 'панда', count: 2, deck: 1, len: 1.4, aisle: true },
  { id: 'crocodile', en: 'crocodile', zh: '鳄鱼', ru: 'крокодил', count: 2, deck: 1, len: 3.0 },
  { id: 'turtle', en: 'tortoise', zh: '陆龟', ru: 'черепаха', count: 2, deck: 1, len: 0.9 },
  { id: 'monkey', en: 'monkey', zh: '猴', ru: 'обезьяна', count: 2, deck: 1, h: 0.9 },
  // ── third deck: the birds, and the small ──────────────────────────────
  { id: 'eagle', en: 'eagle', zh: '鹰', ru: 'орёл', count: 2, deck: 2, h: 0.85, perch: true },
  { id: 'hornbill', en: 'ground hornbill', zh: '地犀鸟', ru: 'рогатый ворон', count: 2, deck: 2, h: 1.0, aisle: true },
  { id: 'ostrich', en: 'ostrich', zh: '鸵鸟', ru: 'страус', count: 2, deck: 2, h: 2.1, aisle: true },
  { id: 'emu', en: 'emu', zh: '鸸鹋', ru: 'эму', count: 2, deck: 2, h: 1.7, aisle: true },
  { id: 'jerboa', en: 'jerboa', zh: '跳鼠', ru: 'тушканчик', count: 2, deck: 2, h: 0.22, perch: true },
  // ── round 2 (owner's ruling 2026-11-25): more kinds; clean beasts and clean birds seven and seven, everything else one pair ──────────────
  // clean hoofed game: a herd in the stalls (7 males in one run of rooms, 7 females in the next)
  { id: 'ibex', en: 'wild goat (ibex)', zh: '野山羊', ru: 'козерог', count: 14, deck: 1, h: 0.95, clean: true },
  { id: 'roedeer', en: 'roe deer', zh: '狍', ru: 'косуля', count: 14, deck: 1, h: 0.85, clean: true },
  { id: 'antelope', en: 'sable antelope', zh: '羚羊（黑马羚）', ru: 'чёрная антилопа', count: 14, deck: 1, h: 1.55, clean: true },
  { id: 'bighorn', en: 'mountain sheep', zh: '大角羊', ru: 'снежный баран', count: 14, deck: 1, h: 1.0, clean: true },
  { id: 'muledeer', en: 'mule deer', zh: '长耳鹿', ru: 'чернохвостый олень', count: 14, deck: 1, h: 1.35, clean: true },
  { id: 'reindeer', en: 'reindeer', zh: '驯鹿', ru: 'северный олень', count: 14, deck: 1, h: 1.45, clean: true },
  { id: 'bison', en: 'bison', zh: '野牛', ru: 'бизон', count: 14, deck: 0, len: 2.3, clean: true },
  { id: 'ankole', en: 'Ankole cattle', zh: '安科勒牛', ru: 'ватусси', count: 14, deck: 0, len: 2.2, clean: true },
  { id: 'elk', en: 'elk (moose)', zh: '麋鹿', ru: 'лось', count: 14, deck: 0, h: 2.1, clean: true },
  // clean birds: a flock of fourteen in a low pen
  { id: 'pigeon', en: 'pigeon', zh: '家鸽', ru: 'сизый голубь', count: 14, deck: 2, h: 0.3, clean: true, pen: 'low' },
  { id: 'turtledove', en: 'turtledove', zh: '斑鸠', ru: 'горлица', count: 14, deck: 2, h: 0.26, clean: true, pen: 'low' },
  { id: 'quail', en: 'quail', zh: '鹌鹑', ru: 'перепел', count: 14, deck: 2, h: 0.2, clean: true, pen: 'low' },
  { id: 'partridge', en: 'partridge', zh: '鹧鸪', ru: 'куропатка', count: 14, deck: 2, h: 0.3, clean: true, pen: 'low' },
  { id: 'hen', en: 'hen', zh: '母鸡', ru: 'курица', count: 14, deck: 2, h: 0.4, clean: true, pen: 'low' },
  { id: 'rooster', en: 'rooster', zh: '公鸡', ru: 'петух', count: 14, deck: 2, h: 0.55, clean: true, pen: 'low' },
  { id: 'duck', en: 'duck', zh: '鸭', ru: 'утка', count: 14, deck: 2, h: 0.4, clean: true, pen: 'low' },
  { id: 'goose', en: 'goose', zh: '鹅', ru: 'гусь', count: 14, deck: 2, h: 0.7, clean: true, pen: 'low' },
  { id: 'pheasant', en: 'pheasant', zh: '雉', ru: 'фазан', count: 14, deck: 2, len: 0.8, clean: true, pen: 'low' },
  // unclean mammals, one pair: the middling in their own stalls …
  { id: 'hyena', en: 'hyena', zh: '鬣狗', ru: 'гиена', count: 2, deck: 1, len: 1.3, aisle: true },
  { id: 'snowleopard', en: 'snow leopard', zh: '雪豹', ru: 'снежный барс', count: 2, deck: 1, len: 1.6, aisle: true },
  { id: 'polarbear', en: 'polar bear', zh: '北极熊', ru: 'белый медведь', count: 2, deck: 0, len: 2.4 },
  { id: 'sloth', en: 'ground sloth', zh: '地懒', ru: 'ленивец', count: 2, deck: 0, len: 1.5 },
  { id: 'anteater', en: 'anteater', zh: '食蚁兽', ru: 'муравьед', count: 2, deck: 1, len: 1.1 },
  { id: 'capybara', en: 'capybara', zh: '水豚', ru: 'капибара', count: 2, deck: 0, len: 1.1, aisle: true },
  // … the small in low pens on the stall fronts …
  { id: 'rabbit', en: 'rabbit', zh: '兔', ru: 'кролик', count: 2, deck: 1, h: 0.4, pen: 'low' },
  { id: 'hare', en: 'hare', zh: '野兔', ru: 'заяц', count: 2, deck: 1, h: 0.55, pen: 'low' },
  { id: 'fox', en: 'fox', zh: '狐狸', ru: 'лиса', count: 2, deck: 1, len: 0.9, pen: 'low' },
  { id: 'raccoon', en: 'raccoon', zh: '浣熊', ru: 'енот', count: 2, deck: 1, len: 0.7, pen: 'low' },
  { id: 'beaver', en: 'beaver', zh: '河狸', ru: 'бобр', count: 2, deck: 1, len: 0.8, pen: 'low' },
  { id: 'badger', en: 'badger', zh: '獾', ru: 'барсук', count: 2, deck: 1, len: 0.75, pen: 'low' },
  { id: 'otter', en: 'otter', zh: '水獭', ru: 'выдра', count: 2, deck: 1, len: 0.9, pen: 'low' },
  { id: 'porcupine', en: 'porcupine', zh: '豪猪', ru: 'дикобраз', count: 2, deck: 1, len: 0.75, pen: 'low' },
  { id: 'skunk', en: 'skunk', zh: '臭鼬', ru: 'скунс', count: 2, deck: 1, len: 0.55, pen: 'low' },
  { id: 'cobra', en: 'cobra', zh: '眼镜蛇', ru: 'кобра', count: 2, deck: 0, len: 0.43, pen: 'cage' },
  { id: 'anaconda', en: 'anaconda', zh: '森蚺', ru: 'анаконда', count: 2, deck: 0, len: 0.8, pen: 'low' },
  { id: 'alligator', en: 'alligator', zh: '短吻鳄', ru: 'аллигатор', count: 2, deck: 0, len: 1.9 },
  // … the smallest in slatted crates on shelves along the rails
  { id: 'mouse', en: 'mouse', zh: '鼠', ru: 'мышь', count: 2, deck: 1, len: 0.22, pen: 'crate' },
  { id: 'squirrel', en: 'squirrel', zh: '松鼠', ru: 'белка', count: 2, deck: 1, len: 0.4, pen: 'crate' },
  { id: 'hedgehog', en: 'hedgehog', zh: '刺猬', ru: 'ёж', count: 2, deck: 1, len: 0.34, pen: 'crate' },
  { id: 'armadillo', en: 'armadillo', zh: '犰狳', ru: 'броненосец', count: 2, deck: 1, len: 0.5, pen: 'crate' },
  { id: 'lizard', en: 'lizard', zh: '蜥蜴', ru: 'ящерица', count: 2, deck: 0, len: 0.5, pen: 'crate' },
  { id: 'gecko', en: 'gecko', zh: '壁虎', ru: 'геккон', count: 2, deck: 0, len: 0.4, pen: 'crate' },
  { id: 'frog', en: 'frog', zh: '青蛙', ru: 'лягушка', count: 2, deck: 0, len: 0.26, pen: 'crate' },
  { id: 'treefrog', en: 'tree frog', zh: '树蛙', ru: 'квакша', count: 2, deck: 0, len: 0.2, pen: 'crate' },
  // unclean birds, one pair: cages, perches on the rails, and the tall in the open nave
  { id: 'barnowl', en: 'barn owl', zh: '仓鸮', ru: 'сипуха', count: 2, deck: 2, h: 0.4, pen: 'cage' },
  { id: 'hornedowl', en: 'great horned owl', zh: '大雕鸮', ru: 'филин', count: 2, deck: 2, h: 0.5, pen: 'cage' },
  { id: 'toucan', en: 'toucan', zh: '巨嘴鸟', ru: 'тукан', count: 2, deck: 2, h: 0.5, pen: 'cage' },
  { id: 'macaw', en: 'macaw (parrot)', zh: '金刚鹦鹉', ru: 'ара', count: 2, deck: 2, h: 0.8, perch: true },
  { id: 'hawk', en: 'hawk', zh: '鹰（红尾鹰）', ru: 'ястреб', count: 2, deck: 2, h: 0.6, perch: true },
  { id: 'osprey', en: 'osprey', zh: '鹗', ru: 'скопа', count: 2, deck: 2, h: 0.6, perch: true },
  { id: 'vulture', en: 'vulture', zh: '秃鹫', ru: 'гриф', count: 2, deck: 2, h: 0.8, perch: true },
  { id: 'stork', en: 'stork', zh: '鹳', ru: 'аист', count: 2, deck: 2, h: 1.1, aisle: true },
  { id: 'heron', en: 'heron', zh: '苍鹭', ru: 'цапля', count: 2, deck: 2, h: 1.0, aisle: true },
  { id: 'crane', en: 'crane', zh: '鹤', ru: 'журавль', count: 2, deck: 2, h: 1.25, aisle: true },
  { id: 'flamingo', en: 'flamingo', zh: '火烈鸟', ru: 'фламинго', count: 2, deck: 2, h: 1.2, aisle: true },
  { id: 'pelican', en: 'pelican', zh: '鹈鹕', ru: 'пеликан', count: 2, deck: 2, h: 1.0, aisle: true },
  // ── outside: the pairs still coming up the gangway (Gen 7:8–9, 15); a pair of the cattle, the fuller model, comes last and nearest the eye (ark.ts) ──
  { id: 'cougar', en: 'cougar', zh: '美洲狮', ru: 'пума', count: 2, deck: 'yard', len: 1.7 },
  { id: 'dingo', en: 'dingo', zh: '澳洲野犬', ru: 'динго', count: 2, deck: 'yard', len: 1.2 },
  { id: 'jaguar', en: 'jaguar', zh: '美洲虎', ru: 'ягуар', count: 2, deck: 'yard', len: 1.7 },
  { id: 'bobcat', en: 'bobcat', zh: '山猫', ru: 'рысь', count: 2, deck: 'yard', len: 1.0 },
  { id: 'chimpanzee', en: 'chimpanzee', zh: '黑猩猩', ru: 'шимпанзе', count: 2, deck: 1, h: 0.95 },
  { id: 'koala', en: 'koala', zh: '树袋熊', ru: 'коала', count: 2, deck: 1, h: 0.55 },
];

/** The legacy figures stay as ark.ts placed them; everything else comes from the pack. */
export const PACK_KINDS = ANIMAL_KINDS.filter((k) => !k.legacy);
export const DRAW_M = 55;
export const PACK_URL = '/models/ark-animals.glb';

/** A tally for the page: kinds, and animals, aboard and in the yard. */
export function animalTally() {
  const inside = ANIMAL_KINDS.filter((k) => k.deck !== 'yard');
  const yard = ANIMAL_KINDS.filter((k) => k.deck === 'yard');
  const sum = (a: AnimalKind[]) => a.reduce((n, k) => n + k.count, 0);
  return { kindsInside: inside.length, animalsInside: sum(inside), kindsYard: yard.length, animalsYard: sum(yard) };
}
