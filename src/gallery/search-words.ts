// Other words a reader may type for a walk or a game: the people and things in it. Titles are matched already.
// Keyed by kind and id; en, zh and ru run together, matched after the same normalising as the query.
import type { Activity } from './activities.ts';

const WORDS: Record<string, string> = {
  'games:ark': '挪亚 洪水 Noah flood Ной потоп',
  'games:rebekah': '以撒 骆驼 打水 Isaac camels well Исаак верблюды колодец',
  'games:joseph': '法老 埃及 荒年 Pharaoh Egypt famine фараон Египет голод',
  'games:passover': '摩西 羔羊 出埃及 Moses lamb exodus Моисей агнец исход',
  'games:manna': '摩西 旷野 Moses wilderness Моисей пустыня',
  'games:tabernacle': '摩西 帐幕 Moses tent Моисей скиния шатер',
  'games:camp': '支派 会幕 tribes колена стан',
  'games:gideon': '米甸 Midian Гедеон Мадиам',
  'games:ruth': '波阿斯 麦穗 拾穗 Boaz gleaning barley Вооз колосья',
  'games:david': '歌利亚 机弦 Goliath sling Голиаф праща',
  'games:temple': '所罗门 Solomon Соломон',
  'games:elijah': '巴力 祭坛 Baal altar Ваал жертвенник',
  'games:nehemiah': '城墙 wall стена',
  'games:esther': '末底改 哈曼 Mordecai Haman Мардохей Аман',
  'games:daniel': '尼布甲尼撒 沙得拉 Nebuchadnezzar Shadrach Навуходоносор Седрах',
  'games:jonah': '大鱼 whale great fish большая рыба кит',
  'games:sower': '比喻 种子 parable seed soils притча семя',
  'games:samaritan': '好邻舍 比喻 neighbour neighbor parable ближний притча',
  'games:lost': '迷羊 失羊 亡羊 失钱 比喻 lost sheep lost coin parable заблудшая овца потерянная драхма притча',
  'games:loaves': '五饼二鱼 五千人 loaves fish five thousand хлеба рыбы пять тысяч',
  'games:voyage': '保罗 风暴 船 Paul storm shipwreck ship Павел буря корабль',
  'places:ark': '挪亚 洪水 动物 Noah flood animals Ной потоп животные',
  'places:egypt': '约瑟 法老 粮仓 歌珊 尼罗河 雅各 Joseph Pharaoh Goshen Nile Jacob famine granary Иосиф фараон Гесем Нил Иаков житницы',
  'places:crossing': '红海 摩西 Red Sea Moses Красное море Моисей',
  'places:sinai': '摩西 十诫 Moses commandments Моисей заповеди',
  'places:tabernacle': '摩西 约柜 Moses ark of the covenant Моисей ковчег завета',
  'places:jericho': '约书亚 喇合 Joshua Rahab Иисус Навин Раав',
  'places:bethlehem': '路得 波阿斯 大卫 马槽 Ruth Boaz David manger Руфь Вооз Давид ясли',
  'places:temple': '约柜 列王 Solomon Соломон',
  'places:palace': '宝座 throne престол',
  'places:nehemiah': '城墙 wall стена',
  'places:babylon': '但以理 以西结 Daniel Ezekiel Даниил Иезекииль',
  'places:capernaum': '彼得 会堂 渔船 Peter synagogue boats Петр синагога лодки',
  'places:herod': '美门 外邦人院 Beautiful Gate courts Красные ворота',
  'places:voyage': '保罗 风暴 船 Paul storm shipwreck ship Павел буря корабль',
  'places:new-jerusalem': '启示录 生命树 Revelation tree of life Откровение древо жизни',
};

export const otherWords = (a: Pick<Activity, 'kind' | 'id'>) => WORDS[a.kind + ':' + a.id] ?? '';
