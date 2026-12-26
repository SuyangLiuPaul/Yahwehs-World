// Who made the beasts in the ark (public/models/ark-animals.glb, packed by scripts/ark-animals-pack.mjs).
// One row per kind. Only CC0 and CC-BY are accepted here; a CC-BY row must be shown to the reader (CC-BY 3.0 §4(b):
// the author's name, the title, the source, and the licence), which src/gallery/licences.ts does from this table.
// The same rows, with the retrieval dates and the originals' place, are in handoff/MANIFEST-assets.md.
// No AI-generated model is in this table. (The four earlier figures — ox, camel, dove, raven — are AI-generated (Higgsfield/Tripo), the owner allows that; they are not in this table. See handoff/MANIFEST-assets.md.)

export type AnimalLicence = 'CC0 1.0' | 'CC-BY 3.0';

export interface AnimalCredit {
  /** the kind's id in ark-animals-data.ts */
  id: string;
  title: string;
  author: string;
  licence: AnimalLicence;
  /** where it was downloaded from */
  url: string;
}

const PP = (id: string) => `https://poly.pizza/m/${id}`;
const G = 'Poly by Google';

export const ANIMAL_CREDITS: AnimalCredit[] = [
  { id: 'sheep', title: 'Sheep (Farm Animal Pack)', author: 'Quaternius', licence: 'CC0 1.0', url: 'https://opengameart.org/content/lowpoly-animated-farm-animal-pack' },
  { id: 'pig', title: 'Pig (Farm Animal Pack)', author: 'Quaternius', licence: 'CC0 1.0', url: 'https://opengameart.org/content/lowpoly-animated-farm-animal-pack' },
  { id: 'llama', title: 'Llama (Farm Animal Pack)', author: 'Quaternius', licence: 'CC0 1.0', url: 'https://opengameart.org/content/lowpoly-animated-farm-animal-pack' },
  { id: 'horse', title: 'Horse (Ultimate Animated Animal Pack)', author: 'Quaternius', licence: 'CC0 1.0', url: 'https://quaternius.com/packs/ultimateanimatedanimals.html' },
  { id: 'donkey', title: 'Donkey (Ultimate Animated Animal Pack)', author: 'Quaternius', licence: 'CC0 1.0', url: 'https://quaternius.com/packs/ultimateanimatedanimals.html' },
  { id: 'stag', title: 'Stag', author: 'Quaternius', licence: 'CC0 1.0', url: PP('tQdzbZ1Cmw') },
  { id: 'wolf', title: 'Wolf (Animal Pack Vol.2)', author: 'Quaternius', licence: 'CC0 1.0', url: 'https://opengameart.org/content/animated-animales-low-poly' },
  { id: 'zebra', title: 'Zebra', author: 'Quaternius', licence: 'CC0 1.0', url: PP('iclPBR6SBZ') },
  { id: 'goat', title: 'goat', author: G, licence: 'CC-BY 3.0', url: PP('d7dImmjtF8E') },
  { id: 'elephant', title: 'Elephant', author: G, licence: 'CC-BY 3.0', url: PP('a27MA0rXyyj') },
  { id: 'giraffe', title: 'Giraffe', author: G, licence: 'CC-BY 3.0', url: PP('0VkNrGSGXOO') },
  { id: 'lion', title: 'Lion', author: G, licence: 'CC-BY 3.0', url: PP('3XAJojWxSWz') },
  { id: 'bear', title: 'Black bear', author: G, licence: 'CC-BY 3.0', url: PP('56ym_pyVnel') },
  { id: 'hippo', title: 'Hippopotamus', author: G, licence: 'CC-BY 3.0', url: PP('4HNi8dZMdZa') },
  { id: 'tiger', title: 'Tiger', author: G, licence: 'CC-BY 3.0', url: PP('5A3w06FXUup') },
  { id: 'rhino', title: 'Rhinoceros', author: G, licence: 'CC-BY 3.0', url: PP('11qk1uy0YGH') },
  { id: 'kangaroo', title: 'Kangaroo', author: G, licence: 'CC-BY 3.0', url: PP('7uiVArqEC80') },
  { id: 'ostrich', title: 'Ostrich', author: G, licence: 'CC-BY 3.0', url: PP('1LtIviy4khn') },
  { id: 'turtle', title: 'Turtle', author: G, licence: 'CC-BY 3.0', url: PP('bXreDp3oSqy') },
  { id: 'monkey', title: 'monkey', author: G, licence: 'CC-BY 3.0', url: PP('0yRz2AkLuuo') },
  { id: 'panda', title: 'Panda', author: 'elkiotbear', licence: 'CC-BY 3.0', url: PP('Wb5761uiZB') },
  { id: 'crocodile', title: 'Crocodile', author: G, licence: 'CC-BY 3.0', url: PP('2an6E2WjW3z') },
  { id: 'gorilla', title: 'Gorilla', author: 'jeremy', licence: 'CC-BY 3.0', url: PP('1aReOCuu0TY') },
  { id: 'cheetah', title: 'Cheetah', author: G, licence: 'CC-BY 3.0', url: PP('5y59KqZXxWf') },
  { id: 'emu', title: 'Emu', author: G, licence: 'CC-BY 3.0', url: PP('dVhJSddeK67') },
  { id: 'hornbill', title: 'Abyssinian ground hornbill', author: G, licence: 'CC-BY 3.0', url: PP('6oDRcPLTN9R') },
  { id: 'jerboa', title: 'jerboa', author: G, licence: 'CC-BY 3.0', url: PP('3gcaSUNcs9A') },
  { id: 'eagle', title: 'Eagle', author: G, licence: 'CC-BY 3.0', url: PP('d7CSLvsHULY') },
  { id: 'gazelle', title: 'Gazelle', author: G, licence: 'CC-BY 3.0', url: PP('bPYIQ_XQbrj') },
  { id: 'cougar', title: 'Cougar', author: G, licence: 'CC-BY 3.0', url: PP('8nuCN-gn2s-') },
  { id: 'dingo', title: 'Dingo', author: G, licence: 'CC-BY 3.0', url: PP('06erPZAKJ5Z') },
  { id: 'jaguar', title: 'Jaguar', author: G, licence: 'CC-BY 3.0', url: PP('4fb-oMr2uUF') },
  { id: 'koala', title: 'Koala', author: G, licence: 'CC-BY 3.0', url: PP('fzCu8FM0HfB') },
  { id: 'chimpanzee', title: 'Chimpanzee', author: G, licence: 'CC-BY 3.0', url: PP('6m3diqGPysx') },
  { id: 'bobcat', title: 'Bobcat', author: G, licence: 'CC-BY 3.0', url: PP('dKDEjAwfh0I') },
  { id: 'ibex', title: "Goat", author: G, licence: 'CC-BY 3.0', url: PP('bSetPnvQB5G') },
  { id: 'roedeer', title: "Deer", author: G, licence: 'CC-BY 3.0', url: PP('0tJzk22c46S') },
  { id: 'antelope', title: "Antelope", author: G, licence: 'CC-BY 3.0', url: PP('dC2-G-IF8rz') },
  { id: 'bighorn', title: "Bighorn sheep", author: G, licence: 'CC-BY 3.0', url: PP('4kUChlMv8Vp') },
  { id: 'bison', title: "Bison", author: G, licence: 'CC-BY 3.0', url: PP('9sTrha-TxdS') },
  { id: 'ankole', title: "Ankole longhorn", author: G, licence: 'CC-BY 3.0', url: PP('8cntEJ6KEVr') },
  { id: 'elk', title: "Elk", author: G, licence: 'CC-BY 3.0', url: PP('bO8XPdrAb5G') },
  { id: 'muledeer', title: "Mule deer", author: G, licence: 'CC-BY 3.0', url: PP('e6mV6AYvIrE') },
  { id: 'reindeer', title: "Deer", author: G, licence: 'CC-BY 3.0', url: PP('8MAf_vje_-k') },
  { id: 'pigeon', title: "Dove", author: G, licence: 'CC-BY 3.0', url: PP('2jmH3trzPFf') },
  { id: 'turtledove', title: "Mourning dove", author: G, licence: 'CC-BY 3.0', url: PP('1cF8DTp2sAi') },
  { id: 'quail', title: "Quail", author: G, licence: 'CC-BY 3.0', url: PP('0Bde17Sy506') },
  { id: 'partridge', title: "Quail", author: G, licence: 'CC-BY 3.0', url: PP('4A0kLzM65Mg') },
  { id: 'hen', title: "Hen", author: G, licence: 'CC-BY 3.0', url: PP('8Unya0rw9tR') },
  { id: 'rooster', title: "Rooster", author: G, licence: 'CC-BY 3.0', url: PP('6NTegstc5Jy') },
  { id: 'duck', title: "Duck", author: G, licence: 'CC-BY 3.0', url: PP('6HpauUCfIAb') },
  { id: 'goose', title: "Goose", author: G, licence: 'CC-BY 3.0', url: PP('9wn3If7Qgb4') },
  { id: 'pheasant', title: "Pheasant", author: G, licence: 'CC-BY 3.0', url: PP('1wqLCnNFCgv') },
  { id: 'rabbit', title: "Rabbit", author: G, licence: 'CC-BY 3.0', url: PP('0s-PwU4ssMx') },
  { id: 'hare', title: "Jackrabbit", author: G, licence: 'CC-BY 3.0', url: PP('biNOm96olTH') },
  { id: 'fox', title: "Fox", author: G, licence: 'CC-BY 3.0', url: PP('10u8FYPC5Br') },
  { id: 'raccoon', title: "Raccoon", author: G, licence: 'CC-BY 3.0', url: PP('5_mL2EUPZ1N') },
  { id: 'beaver', title: "Beaver", author: G, licence: 'CC-BY 3.0', url: PP('fwtA7VLrXPr') },
  { id: 'squirrel', title: "Squirrel", author: G, licence: 'CC-BY 3.0', url: PP('caxos24uWC9') },
  { id: 'hedgehog', title: "Hedgehog", author: G, licence: 'CC-BY 3.0', url: PP('8UNni5IvK_c') },
  { id: 'mouse', title: "Mouse", author: G, licence: 'CC-BY 3.0', url: PP('cWxdxmp7yaE') },
  { id: 'badger', title: "Badger", author: G, licence: 'CC-BY 3.0', url: PP('8k4cduyRhi4') },
  { id: 'otter', title: "River otter", author: G, licence: 'CC-BY 3.0', url: PP('dJW3JeUWXQ-') },
  { id: 'hyena', title: "Spotted hyena", author: G, licence: 'CC-BY 3.0', url: PP('0yU1LU3Nkpu') },
  { id: 'snowleopard', title: "Snow leopard", author: G, licence: 'CC-BY 3.0', url: PP('26tTvxyxkPC') },
  { id: 'polarbear', title: "Bear", author: G, licence: 'CC-BY 3.0', url: PP('a4hZyH8vVph') },
  { id: 'sloth', title: "Ground sloth", author: G, licence: 'CC-BY 3.0', url: PP('34WS63awSqJ') },
  { id: 'armadillo', title: "Armadillo", author: G, licence: 'CC-BY 3.0', url: PP('37B4Oz7HDqC') },
  { id: 'anteater', title: "Anteater", author: G, licence: 'CC-BY 3.0', url: PP('860UUZE3rIn') },
  { id: 'porcupine', title: "Porcupine", author: G, licence: 'CC-BY 3.0', url: PP('17NdW1sy5PC') },
  { id: 'skunk', title: "Skunk", author: G, licence: 'CC-BY 3.0', url: PP('bf8IDe1qb7u') },
  { id: 'capybara', title: "Capybara", author: G, licence: 'CC-BY 3.0', url: PP('66d-mKAgF17') },
  { id: 'cobra', title: "Cobra", author: G, licence: 'CC-BY 3.0', url: PP('8x5KqsvbHUO') },
  { id: 'anaconda', title: "Anaconda", author: G, licence: 'CC-BY 3.0', url: PP('1pi9DfAbsz0') },
  { id: 'lizard', title: "Lizard", author: "madtrollstudio", licence: 'CC-BY 3.0', url: PP('0z3NJc5zAE') },
  { id: 'gecko', title: "Gecko", author: "jeremy", licence: 'CC-BY 3.0', url: PP('3FxwLOrGiNL') },
  { id: 'frog', title: "Frog", author: G, licence: 'CC-BY 3.0', url: PP('97NtujixdN7') },
  { id: 'treefrog', title: "Tree frog", author: G, licence: 'CC-BY 3.0', url: PP('cwyNyIba6WE') },
  { id: 'alligator', title: "Alligator", author: G, licence: 'CC-BY 3.0', url: PP('dtH7YQkl5qm') },
  { id: 'barnowl', title: "Barn Owl", author: G, licence: 'CC-BY 3.0', url: PP('7BGjfcacWkz') },
  { id: 'hornedowl', title: "Great horned owl", author: G, licence: 'CC-BY 3.0', url: PP('fNkq9CwSG6d') },
  { id: 'stork', title: "White stork", author: "Gwym Hendawyr", licence: 'CC-BY 3.0', url: PP('aRlrdbGgvQC') },
  { id: 'heron', title: "Blue Heron", author: G, licence: 'CC-BY 3.0', url: PP('dMR6NWzjlYT') },
  { id: 'macaw', title: "Macaw", author: G, licence: 'CC-BY 3.0', url: PP('frVFwZAW6z3') },
  { id: 'toucan', title: "Toco Toucan", author: "Anonymous", licence: 'CC-BY 3.0', url: PP('fFVqukPnc62') },
  { id: 'flamingo', title: "Flamingo", author: "Хмара Сергей", licence: 'CC-BY 3.0', url: PP('5hUIvLVFqet') },
  { id: 'pelican', title: "American White Pelican", author: G, licence: 'CC-BY 3.0', url: PP('2J2HY1oq8l2') },
  { id: 'hawk', title: "Red-tailed hawk", author: G, licence: 'CC-BY 3.0', url: PP('9adZAZ2BmGL') },
  { id: 'osprey', title: "Osprey", author: G, licence: 'CC-BY 3.0', url: PP('fBqPJ_8L3H5') },
  { id: 'vulture', title: "Turkey vulture", author: G, licence: 'CC-BY 3.0', url: PP('fvAgunyr1kd') },
  { id: 'crane', title: "Sandhill crane", author: G, licence: 'CC-BY 3.0', url: PP('dazPSSmELaQ') },
];

export const CC_BY_3 = 'https://creativecommons.org/licenses/by/3.0/';
