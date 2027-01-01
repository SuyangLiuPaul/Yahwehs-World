/** B4R4 item 16 (R3-P3-5): a tile's still is the finished build in the pixel game itself, 960 x 540, lossless webp
 *  (scripts/capture-game-stills.mjs, scripts/game-stills-webp.py). They were the 3D walks' plates. */
export const GAMES = [
  {id:'ark',href:'/game-ark.html',still:'/games/ark.webp',title:{en:"Noah's Ark",zh:'挪亚方舟',ru:'Ноев ковчег'},ref:{en:'Genesis 6–9',zh:'创世记 6–9',ru:'Бытие 6–9'},read:'/bible.html#ref=Genesis%206:14',walk:'/ark.html'},
  {id:'tabernacle',href:'/game-tabernacle.html',still:'/games/tabernacle.webp',title:{en:'The Tabernacle',zh:'会幕',ru:'Скиния'},ref:{en:'Exodus 25–40',zh:'出埃及记 25–40',ru:'Исход 25–40'},read:'/bible.html#ref=Exodus%2025:2',walk:'/tabernacle.html'},
  {id:'temple',href:'/game-temple.html',still:'/games/temple.webp',title:{en:'Solomon’s Temple',zh:'所罗门的圣殿',ru:'Храм Соломона'},ref:{en:'1 Kings 5–8',zh:'列王纪上 5–8',ru:'3 Царств 5–8'},read:'/bible.html#ref=1%20Kings%206:2',walk:'/temple.html'},
  // made by hand on src/games/field, each with a save of its own (src/games/field/save.ts). No walk of its own: `walk` is where the game itself opens.
  {id:'joseph',href:'/game-joseph.html',still:'/games/joseph.webp',title:{en:'Joseph’s Storehouses',zh:'约瑟的粮仓',ru:'Житницы Иосифа'},ref:{en:'Genesis 41',zh:'创世记 41',ru:'Бытие 41'},read:'/bible.html#ref=Genesis%2041:33',walk:'/game-joseph.html'},
  {id:'ruth',href:'/game-ruth.html',still:'/games/ruth.webp',title:{en:'Ruth in the Field',zh:'路得在田间',ru:'Руфь на поле'},ref:{en:'Ruth 2',zh:'路得记 2',ru:'Руфь 2'},read:'/bible.html#ref=Ruth%202:1',walk:'/game-ruth.html'},
  {id:'david',href:'/game-david.html',still:'/games/david.webp',title:{en:'David in the Valley',zh:'大卫在以拉谷',ru:'Давид в долине дуба'},ref:{en:'1 Samuel 17',zh:'撒母耳记上 17',ru:'1 Царств 17'},read:'/bible.html#ref=1%20Samuel%2017:1',walk:'/game-david.html'},
  {id:'jonah',href:'/game-jonah.html',still:'/games/jonah.webp',title:{en:'Jonah and Nineveh',zh:'约拿与尼尼微',ru:'Иона и Ниневия'},ref:{en:'Jonah 1–4',zh:'约拿书 1–4',ru:'Иона 1–4'},read:'/bible.html#ref=Jonah%201:1',walk:'/game-jonah.html'},
  {id:'nehemiah',href:'/game-nehemiah.html',still:'/games/nehemiah.webp',title:{en:'Nehemiah’s Wall',zh:'尼希米与城墙',ru:'Стена Неемии'},ref:{en:'Nehemiah 2–8',zh:'尼希米记 2–8',ru:'Неемия 2–8'},read:'/bible.html#ref=Nehemiah%202:1',walk:'/game-nehemiah.html'},
  {id:'daniel',href:'/game-daniel.html',still:'/games/daniel.webp',title:{en:'Daniel in Babylon',zh:'但以理在巴比伦',ru:'Даниил в Вавилоне'},ref:{en:'Daniel 1, 3, 6',zh:'但以理书 1、3、6',ru:'Даниил 1, 3, 6'},read:'/bible.html#ref=Daniel%201:1',walk:'/game-daniel.html'},
  {id:'elijah',href:'/game-elijah.html',still:'/games/elijah.webp',title:{en:'Elijah on Carmel',zh:'以利亚在迦密山',ru:'Илия на Кармиле'},ref:{en:'1 Kings 17–19',zh:'列王纪上 17–19',ru:'3 Царств 17–19'},read:'/bible.html#ref=1%20Kings%2017:1',walk:'/game-elijah.html'},
  {id:'manna',href:'/game-manna.html',still:'/games/manna.webp',title:{en:'Bread from heaven',zh:'天降吗哪',ru:'Хлеб с неба'},ref:{en:'Exodus 16',zh:'出埃及记 16',ru:'Исход 16'},read:'/bible.html#ref=Exodus%2016:1',walk:'/game-manna.html'},
  {id:'esther',href:'/game-esther.html',still:'/games/esther.webp',title:{en:'Esther the queen',zh:'王后以斯帖',ru:'Царица Есфирь'},ref:{en:'Esther 4–9',zh:'以斯帖记 4–9',ru:'Есфирь 4–9'},read:'/bible.html#ref=Esther%204:1',walk:'/game-esther.html'},
  {id:'voyage',href:'/game-voyage.html',still:'/games/voyage.webp',title:{en:'Paul’s voyage',zh:'保罗的航程',ru:'Плавание Павла'},ref:{en:'Acts 27–28:10',zh:'使徒行传 27–28:10',ru:'Деяния 27–28:10'},read:'/bible.html#ref=Acts%2027:1',walk:'/voyage.html'},
  {id:'sower',href:'/game-sower.html',still:'/games/sower.webp',title:{en:'The sower',zh:'撒种的人',ru:'Сеятель'},ref:{en:'Matthew 13:3–23',zh:'马太福音 13:3–23',ru:'Матфея 13:3–23'},read:'/bible.html#ref=Matthew%2013:3',walk:'/game-sower.html'},
  {id:'samaritan',href:'/game-samaritan.html',still:'/games/samaritan.webp',title:{en:'The good Samaritan',zh:'好撒玛利亚人',ru:'Добрый самарянин'},ref:{en:'Luke 10:25–37',zh:'路加福音 10:25–37',ru:'Луки 10:25–37'},read:'/bible.html#ref=Luke%2010:25',walk:'/game-samaritan.html'},
  {id:'gideon',href:'/game-gideon.html',still:'/games/gideon.webp',title:{en:'Gideon’s three hundred',zh:'基甸的三百人',ru:'Триста воинов Гедеона'},ref:{en:'Judges 7:1–22',zh:'士师记 7:1–22',ru:'Судей 7:1–22'},read:'/bible.html#ref=Judges%207:1',walk:'/game-gideon.html'},
  {id:'lost',href:'/game-lost.html',still:'/games/lost.webp',title:{en:'Lost and found',zh:'失而又得',ru:'Пропали и нашлись'},ref:{en:'Luke 15:3–10',zh:'路加福音 15:3–10',ru:'Луки 15:3–10'},read:'/bible.html#ref=Luke%2015:3',walk:'/game-lost.html'},
  {id:'rebekah',href:'/game-rebekah.html',still:'/games/rebekah.webp',title:{en:'Rebekah at the well',zh:'井旁的利百加',ru:'Ревекка у колодца'},ref:{en:'Genesis 24:10–27, 58',zh:'创世记 24:10–27、58',ru:'Бытие 24:10–27, 58'},read:'/bible.html#ref=Genesis%2024:10',walk:'/game-rebekah.html'},
  {id:'loaves',href:'/game-loaves.html',still:'/games/loaves.webp',title:{en:'Five loaves and two fish',zh:'五饼二鱼',ru:'Пять хлебов и две рыбы'},ref:{en:'John 6:1–14 · Mark 6:30–44',zh:'约翰福音 6:1–14 · 马可福音 6:30–44',ru:'Иоанна 6:1–14 · Марка 6:30–44'},read:'/bible.html#ref=John%206:1',walk:'/game-loaves.html'},
] as const;

/** The games a visitor can open, the same rule as OPEN_WALKS (./walks.ts). With none open, Home has
 *  no Games shelf and the pages redirect to Home. To open one, add its id. */
export const OPEN_GAMES: readonly (typeof GAMES)[number]['id'][] = ['ark', 'tabernacle', 'temple', 'joseph', 'ruth', 'david', 'jonah', 'nehemiah', 'daniel', 'elijah', 'manna', 'esther', 'voyage', 'sower', 'samaritan', 'gideon', 'lost', 'rebekah', 'loaves'];
export const isOpenGame = (id: string): boolean => (OPEN_GAMES as readonly string[]).includes(id);
