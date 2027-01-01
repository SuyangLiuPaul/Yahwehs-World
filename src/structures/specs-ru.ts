// Russian for the measurement cards of the walks (tabernacle, temple, ark, palace, nehemiah, herod, ezekiel, new-jerusalem).
//
// Kept beside specs.ts, not inside it: specs.ts is one 3,700-line file whose Chinese and English fields other tools
// audit, and a card with no entry here simply shows English (panel.ts `tx`). Everything is keyed by card id, and the
// lists are read by index in the order specs.ts gives them (counts, unstated, compare) or by key (dims, options).
// The verse references on a card are not here (bar CardRu.ref): panel.ts writes them from the English reference with refRu().
import { RU_CARDS_ARK } from './specs-ru/ark.ts';
import { RU_CARDS_EZEKIEL } from './specs-ru/ezekiel.ts';
import { RU_CARDS_HEROD } from './specs-ru/herod.ts';
import { RU_CARDS_NEHEMIAH } from './specs-ru/nehemiah.ts';
import { RU_CARDS_NEW_JERUSALEM } from './specs-ru/new-jerusalem.ts';
import { RU_CARDS_PALACE } from './specs-ru/palace.ts';
import { RU_CARDS_TABERNACLE_A } from './specs-ru/tabernacle-a.ts';
import { RU_CARDS_TABERNACLE_B } from './specs-ru/tabernacle-b.ts';
import { RU_CARDS_TEMPLE } from './specs-ru/temple.ts';

export interface CardRu {
  /** The card's title (Structure.en). */
  name: string;
  /** The quoted passage (Structure.textEn / textZh): Synodal wording where it is the Synodal's own. */
  text: string;
  /** English reference of the passage, only where the Russian card quotes another verse than Structure.ref. */
  ref?: string;
  /** Dimension labels by Dim.key. */
  dims?: Record<string, string>;
  /** Count labels, in the order of Structure.counts. */
  counts?: string[];
  /** The variant switch: its label, and each option's label and note by option id. */
  variants?: { label: string; options: Record<string, { label: string; note: string }> };
  /** "What Scripture leaves unstated", in the order of Structure.unstated. */
  unstated?: string[];
  /** The punch line; **bold** is kept as in the English. */
  punch: string;
  /** Comparison labels, in the order of Structure.compare. */
  compare?: string[];
  /** A unit other than the cubit: its name and note (Structure.unit). */
  unit?: { name: string; note: string };
}

export const CARDS_RU: Record<string, CardRu> = {
  ...RU_CARDS_ARK,
  ...RU_CARDS_EZEKIEL,
  ...RU_CARDS_HEROD,
  ...RU_CARDS_NEW_JERUSALEM,
  ...RU_CARDS_NEHEMIAH,
  ...RU_CARDS_PALACE,
  ...RU_CARDS_TABERNACLE_A,
  ...RU_CARDS_TABERNACLE_B,
  ...RU_CARDS_TEMPLE,
};

/** The three cubit standards, by CUBITS id. */
export const CUBITS_RU: Record<string, { name: string; note: string }> = {
  common: {
    name: 'Обычный локоть',
    note: 'От локтя до кончика среднего пальца, около 44,5 см — обычная бытовая мера.',
  },
  long: {
    name: 'Длинный (священный) локоть',
    note: '«Локоть и ладонь» (Иез 40:5; 2 Пар 3:3), около 51,8 см.',
  },
  royal: {
    name: 'Египетский царский локоть',
    note: 'Около 52,3 см. Моисей вырос в Египте и мог пользоваться этой мерой в книге Исход.',
  },
};
