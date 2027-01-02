// The 3D walks of the gallery (owner, 2026-11-22; Herod's temple, Jericho, Mount Sinai, Ezekiel's temple, the crossing of the sea, Babylon, Capernaum, Paul's voyage and the New Jerusalem joined them on 2027-01-01): what the home page's "Walk inside" shelf lists and which
// picture pages point into a walk. One table, so a tile, a link and the build's page list cannot name different walks.
// The pages themselves are tabernacle.html, temple.html, ark.html, palace.html, nehemiah.html, herod.html, jericho.html, sinai.html, ezekiel.html, crossing.html, babylon.html, capernaum.html, voyage.html, new-jerusalem.html, bethlehem.html and egypt.html; the build side of the
// list is WALK_PAGES in scripts/lib/vite-gallery-surface.mjs (a test checks that the two agree).

export interface Walk {
  id: 'tabernacle' | 'temple' | 'ark' | 'palace' | 'nehemiah' | 'herod' | 'jericho' | 'sinai' | 'ezekiel' | 'crossing' | 'babylon' | 'capernaum' | 'bethlehem' | 'egypt' | 'voyage' | 'new-jerusalem';
  href: string;
  /** the still on the tile: a frame rendered from the walk itself (public/walks/<id>.webp, 16:9) */
  still: string;
  title: { en: string; zh: string; ru: string };
  /** the passage the walk is built from, as a reader sees it */
  ref: { en: string; zh: string; ru: string };
  /** the Bible reader's own address for that passage (/bible.html#ref=...) */
  read: string;
  /** picture pages (scene ids) whose subject stands in this walk: they carry a link into it */
  scenes: readonly string[];
}

export const WALKS: readonly Walk[] = [
  {
    id: 'tabernacle', href: '/tabernacle.html', still: '/walks/tabernacle.webp',
    title: { en: 'The tabernacle', zh: '会幕', ru: 'Скиния' },
    ref: { en: 'Exodus 25–27', zh: '出埃及记 25–27', ru: 'Исход 25–27' },
    read: '/bible.html#ref=Exodus%2026:1',
    scenes: ['exodus-25-1', 'exodus-35-1', 'exodus-40-1'],
  },
  {
    id: 'temple', href: '/temple.html', still: '/walks/temple.webp',
    title: { en: "Solomon's temple", zh: '所罗门的圣殿', ru: 'Храм Соломона' },
    ref: { en: '1 Kings 6–7', zh: '列王纪上 6–7', ru: '3 Царств 6–7' },
    read: '/bible.html#ref=1%20Kings%206:2',
    scenes: ['1-kings-6-1', '1-kings-8-1', '2-chronicles-3-1', '2-chronicles-5-1'],
  },
  {
    id: 'ark', href: '/ark.html', still: '/walks/ark.webp',
    title: { en: "Noah's ark", zh: '挪亚方舟', ru: 'Ноев ковчег' },
    ref: { en: 'Genesis 6–8', zh: '创世记 6–8', ru: 'Бытие 6–8' },
    read: '/bible.html#ref=Genesis%206:15',
    scenes: ['genesis-6-9', 'genesis-7-1', 'genesis-8-1'],
  },
  {
    id: 'palace', href: '/palace.html', still: '/walks/palace.webp',
    title: { en: "Solomon's royal precinct", zh: '所罗门的王宫', ru: 'Дворец Соломона' },
    ref: { en: '1 Kings 7; 10', zh: '列王纪上 7；10', ru: '3 Царств 7; 10' },
    read: '/bible.html#ref=1%20Kings%207:2',
    scenes: ['1-kings-7-1', '1-kings-10-1'],
  },
  {
    id: 'nehemiah', href: '/nehemiah.html', still: '/walks/nehemiah.webp',
    title: { en: "Nehemiah's Jerusalem", zh: '尼希米的耶路撒冷', ru: 'Иерусалим Неемии' },
    ref: { en: 'Nehemiah 3; 8; 12', zh: '尼希米记 3；8；12', ru: 'Неемия 3; 8; 12' },
    read: '/bible.html#ref=Nehemiah%203:1',
    scenes: ['nehemiah-2-11', 'nehemiah-3-1', 'nehemiah-6-1', 'nehemiah-8-1', 'nehemiah-12-27'],
  },
  {
    id: 'herod', href: '/herod.html', still: '/walks/herod.webp',
    title: { en: "Herod's temple", zh: '希律的圣殿', ru: 'Храм Ирода' },
    ref: { en: 'Mark 13; Acts 3; 21', zh: '马可福音 13；使徒行传 3；21', ru: 'Марк 13; Деяния 3; 21' },
    read: '/bible.html#ref=Mark%2013:1',
    scenes: ['john-2-13', 'mark-12-41', 'mark-13-1', 'john-10-22', 'acts-3-1', 'acts-21-27'],
  },
  {
    id: 'jericho', href: '/jericho.html', still: '/walks/jericho.webp',
    title: { en: 'Jericho', zh: '耶利哥', ru: 'Иерихон' },
    ref: { en: 'Joshua 2–6', zh: '约书亚记 2–6', ru: 'Иисус Навин 2–6' },
    read: '/bible.html#ref=Joshua%206:1',
    scenes: ['joshua-2-1', 'joshua-4-1', 'joshua-6-1'],
  },
  {
    id: 'sinai', href: '/sinai.html', still: '/walks/sinai.webp',
    title: { en: 'Mount Sinai', zh: '西乃山', ru: 'Гора Синай' },
    ref: { en: 'Exodus 19–24; 32–34', zh: '出埃及记 19–24；32–34', ru: 'Исход 19–24; 32–34' },
    read: '/bible.html#ref=Exodus%2019:1',
    scenes: ['exodus-19-1', 'exodus-24-1', 'exodus-32-1'],
  },
  {
    id: 'ezekiel', href: '/ezekiel.html', still: '/walks/ezekiel.webp',
    title: { en: "Ezekiel's temple", zh: '以西结圣殿', ru: 'Храм Иезекииля' },
    ref: { en: 'Ezekiel 40–47', zh: '以西结书 40–47', ru: 'Иезекииль 40–47' },
    read: '/bible.html#ref=Ezekiel%2040:1',
    scenes: ['ezekiel-40-1', 'ezekiel-47-1'],
  },
  {
    id: 'crossing', href: '/crossing.html', still: '/walks/crossing.webp',
    title: { en: 'The crossing of the sea', zh: '过海', ru: 'Переход через море' },
    ref: { en: 'Exodus 14', zh: '出埃及记 14', ru: 'Исход 14' },
    read: '/bible.html#ref=Exodus%2014:21',
    scenes: ['exodus-14-1'],
  },
  {
    id: 'babylon', href: '/babylon.html', still: '/walks/babylon.webp',
    title: { en: 'Babylon of the exiles', zh: '被掳之地巴比伦', ru: 'Вавилон времён плена' },
    ref: { en: 'Psalm 137; Jeremiah 29; Daniel 1–6', zh: '诗篇 137；耶利米书 29；但以理书 1–6', ru: 'Псалом 137; Иеремия 29; Даниил 1–6' },
    read: '/bible.html#ref=Daniel%201:1',
    scenes: ['2-kings-24-1', 'jeremiah-29-1', 'psalms-137-1', 'daniel-1-1', 'daniel-3-1', 'daniel-5-1', 'daniel-6-1'],
  },
  {
    id: 'capernaum', href: '/capernaum.html', still: '/walks/capernaum.webp',
    title: { en: 'Capernaum by the lake', zh: '湖边的迦百农', ru: 'Капернаум у озера' },
    ref: { en: 'Mark 1–2, 4', zh: '马可福音 1–2、4', ru: 'От Марка 1–2, 4' },
    read: '/bible.html#ref=Mark%201:16',
    scenes: ['mark-1-16', 'mark-2-13', 'mark-4-35', 'luke-5-1'],
  },
  {
    id: 'bethlehem', href: '/bethlehem.html', still: '/walks/bethlehem.webp',
    title: { en: 'Bethlehem', zh: '伯利恒', ru: 'Вифлеем' },
    ref: { en: 'Ruth 1–4; 1 Samuel 16; Luke 2', zh: '路得记 1–4；撒母耳记上 16；路加福音 2', ru: 'Руфь 1–4; 1 Царств 16; От Луки 2' },
    read: '/bible.html#ref=Ruth%201:22',
    scenes: ['ruth-2-1', 'ruth-3-1', 'ruth-4-1', '1-samuel-16-1', 'luke-2-1'],
  },
  {
    id: 'egypt', href: '/egypt.html', still: '/walks/egypt.webp',
    title: { en: 'Joseph’s Egypt', zh: '约瑟时代的埃及', ru: 'Египет при Иосифе' },
    ref: { en: 'Genesis 41; 47', zh: '创世记 41；47', ru: 'Бытие 41; 47' },
    read: '/bible.html#ref=Genesis%2041:46',
    scenes: ['genesis-41-1', 'genesis-41-38', 'genesis-47-13', 'genesis-47-28'],
  },
  {
    id: 'voyage', href: '/voyage.html', still: '/walks/voyage.webp',
    title: { en: 'Paul’s voyage', zh: '保罗的航程', ru: 'Плавание Павла' },
    ref: { en: 'Acts 27', zh: '使徒行传 27', ru: 'Деяния 27' },
    read: '/bible.html#ref=Acts%2027:14',
    scenes: ['acts-27-13'],
  },
  {
    id: 'new-jerusalem', href: '/new-jerusalem.html', still: '/walks/new-jerusalem.webp',
    title: { en: 'The New Jerusalem', zh: '新耶路撒冷', ru: 'Новый Иерусалим' },
    ref: { en: 'Revelation 21–22', zh: '启示录 21–22', ru: 'Откровение 21–22' },
    read: '/bible.html#ref=Revelation%2021:1',
    scenes: ['revelation-21-9', 'revelation-22-1'],
  },
];

/** THE ONE LIST of walks a visitor can open (Paul, 2026-12-26: everything that works, breaks no church rule and says nothing false).
 *  A walk left out: its page answers with a redirect to Home, it is not in the sitemap, no picture page points into it, and Home shows
 *  its tile as "In the making", without a link. To open one, add its id here and build; nothing else changes. */
export const OPEN_WALKS: readonly Walk['id'][] = ['tabernacle', 'temple', 'ark', 'palace', 'nehemiah', 'herod', 'jericho', 'sinai', 'ezekiel', 'crossing', 'babylon', 'capernaum', 'bethlehem', 'egypt', 'voyage', 'new-jerusalem'];
export const isOpenWalk = (id: string): boolean => (OPEN_WALKS as readonly string[]).includes(id);

/** The walk a picture page points into, or null (also when that walk is not open yet). */
export const walkForScene = (id: string): Walk | null => WALKS.find((w) => w.scenes.includes(id) && isOpenWalk(w.id)) ?? null;
