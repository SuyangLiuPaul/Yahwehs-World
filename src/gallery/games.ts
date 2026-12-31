/** B4R4 item 16 (R3-P3-5): a tile's still is the finished build in the pixel game itself, 960 x 540, lossless webp
 *  (scripts/capture-game-stills.mjs, scripts/game-stills-webp.py). They were the 3D walks' plates. */
export const GAMES = [
  {id:'ark',href:'/game-ark.html',still:'/games/ark.webp',title:{en:"Noah's Ark",zh:'挪亚方舟',ru:'Ноев ковчег'},ref:{en:'Genesis 6–9',zh:'创世记 6–9',ru:'Бытие 6–9'},read:'/bible.html#ref=Genesis%206:14',walk:'/ark.html'},
  {id:'tabernacle',href:'/game-tabernacle.html',still:'/games/tabernacle.webp',title:{en:'The Tabernacle',zh:'会幕',ru:'Скиния'},ref:{en:'Exodus 25–40',zh:'出埃及记 25–40',ru:'Исход 25–40'},read:'/bible.html#ref=Exodus%2025:2',walk:'/tabernacle.html'},
  {id:'temple',href:'/game-temple.html',still:'/games/temple.webp',title:{en:'Solomon’s Temple',zh:'所罗门的圣殿',ru:'Храм Соломона'},ref:{en:'1 Kings 5–8',zh:'列王纪上 5–8',ru:'3 Царств 5–8'},read:'/bible.html#ref=1%20Kings%206:2',walk:'/temple.html'},
  // made by hand on src/games/field, each with a save of its own (src/games/field/save.ts). No walk of its own: `walk` is where the game itself opens.
  {id:'joseph',href:'/game-joseph.html',still:'/games/joseph.webp',title:{en:'Joseph’s Storehouses',zh:'约瑟的粮仓',ru:'Житницы Иосифа'},ref:{en:'Genesis 41',zh:'创世记 41',ru:'Бытие 41'},read:'/bible.html#ref=Genesis%2041:33',walk:'/game-joseph.html'},
  {id:'ruth',href:'/game-ruth.html',still:'/games/ruth.webp',title:{en:'Ruth in the Field',zh:'路得在田间',ru:'Руфь на поле'},ref:{en:'Ruth 2',zh:'路得记 2',ru:'Руфь 2'},read:'/bible.html#ref=Ruth%202:1',walk:'/game-ruth.html'},
] as const;

/** The games a visitor can open, the same rule as OPEN_WALKS (./walks.ts). With none open, Home has
 *  no Games shelf and the pages redirect to Home. To open one, add its id. */
export const OPEN_GAMES: readonly (typeof GAMES)[number]['id'][] = ['ark', 'tabernacle', 'temple', 'joseph', 'ruth'];
/** The same as IMPROVING_WALKS, for the games. */
export const IMPROVING_GAMES: readonly (typeof GAMES)[number]['id'][] = ['ark', 'tabernacle', 'temple'];
export const isOpenGame = (id: string): boolean => (OPEN_GAMES as readonly string[]).includes(id);
