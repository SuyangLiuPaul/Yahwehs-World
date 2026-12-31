// One question at the end of each stage (owner, 31 Dec 2026). Every correct answer is a QUOTATION from its verse in all four
// editions, and no wrong answer occurs in that verse, so the test can hold both and the card can mark the words.
// Each row is [English, 简体, 繁體, Русский]. `right` first; the card shuffles.
const q = (game, stage, b, c, v, ask, right, wrong1, wrong2) => ({ id: `${game}.${stage}`, game, stage, b, c, v, ask, right, wrong: [wrong1, wrong2] });
export default [
  q('ark', 'a1', 1, 6, 14, ['What wood was Noah to make the ark of?', '挪亚要用什么木造方舟？', '挪亞要用什麼木造方舟？', 'Из какого дерева Ной должен был сделать ковчег?'],
    ['gopher', '歌斐木', '歌斐木', 'гофер'], ['cedar', '香柏木', '香柏木', 'кедр'], ['acacia', '皂荚木', '皂莢木', 'ситтим']),
  q('ark', 'a2', 1, 6, 16, ['Which decks was the ark to have?', '方舟要分几层？', '方舟要分幾層？', 'Какие жилья должны были быть в ковчеге?'],
    ['lower, middle, and upper', '上、中、下三层', '上、中、下三層', 'нижнее, второе и третье'], ['one deck only', '只有一层', '只有一層', 'только одно'], ['seven decks', '七层', '七層', 'семь']),
  q('ark', 'a3', 1, 6, 16, ['Where was the door of the ark to be?', '方舟的门要开在哪里？', '方舟的門要開在哪裏？', 'Где в ковчеге должна быть дверь?'],
    ['in the side', '旁边', '旁邊', 'с боку'], ['in the floor', '底下', '底下', 'на дне'], ['at the bow', '船头', '船頭', 'на носу']),
  q('ark', 'a4', 1, 6, 21, ['What was Noah to gather for himself and the animals?', '挪亚要为自己和活物积蓄什么？', '挪亞要為自己和活物積蓄什麼？', 'Что Ной должен был собрать для себя и для животных?'],
    ['food', '各样食物', '各樣食物', 'пищи'], ['silver and gold', '金银', '金銀', 'серебра и золота'], ['weapons', '兵器', '兵器', 'оружия']),
  q('ark', 'a5', 1, 7, 13, ['Which sons of Noah entered the ark with him?', '和挪亚一起进方舟的是哪三个儿子？', '和挪亞一起進方舟的是哪三個兒子？', 'Какие сыновья Ноя вошли с ним в ковчег?'],
    ['Shem, Ham, and Japheth', '闪、含、雅弗', '閃、含、雅弗', 'Сим, Хам и Иафет'], ['Cain, Abel, and Seth', '该隐、亚伯、塞特', '該隱、亞伯、塞特', 'Каин, Авель и Сиф'], ['Abraham, Isaac, and Jacob', '亚伯拉罕、以撒、雅各', '亞伯拉罕、以撒、雅各', 'Авраам, Исаак и Иаков']),
  q('ark', 'a6', 1, 8, 11, ['What did the dove bring back in the evening?', '晚上鸽子嘴里叼回来什么？', '晚上鴿子嘴裏叼回來什麼？', 'Что принёс голубь в вечернее время?'],
    ['olive leaf', '橄榄叶子', '橄欖葉子', 'масличный лист'], ['fig leaf', '无花果叶子', '無花果葉子', 'смоковный лист'], ['cluster of grapes', '一挂葡萄', '一掛葡萄', 'кисть винограда']),

  q('tabernacle', 't1', 2, 25, 2, ['From whom was the offering to be received?', '什么样的人送来的礼物可以收下？', '什麼樣的人送來的禮物可以收下？', 'От какого человека принимать приношения?'],
    ['every man whose heart compels him', '甘心乐意的', '甘心樂意的', 'у которого будет усердие'], ['only the richest men', '最富足的', '最富足的', 'у которого много серебра'], ['only the oldest men', '最年长的', '最年長的', 'который старше всех']),
  q('tabernacle', 't2', 2, 26, 18, ['How many frames were to stand on the south side?', '帐幕的南面要做板多少块？', '帳幕的南面要做板多少塊？', 'Сколько брусьев на полуденной стороне?'],
    ['twenty', '二十块', '二十塊', 'двадцать'], ['twelve', '十二块', '十二塊', 'двенадцать'], ['fifty', '五十块', '五十塊', 'пятьдесят']),
  q('tabernacle', 't3', 2, 26, 2, ['How long was each of these curtains to be?', '这些幔子每幅要长多少？', '這些幔子每幅要長多少？', 'Какой длины должно быть каждое из этих покрывал?'],
    ['twenty-eight cubits', '二十八肘', '二十八肘', 'двадцать восемь локтей'], ['fifty cubits', '五十肘', '五十肘', 'пятьдесят локтей'], ['ten cubits', '十肘', '十肘', 'десять локтей']),
  q('tabernacle', 't4', 2, 25, 10, ['What wood was the ark of the Testimony made of?', '柜要用什么木头做？', '櫃要用什麼木頭做？', 'Из какого дерева сделать ковчег?'],
    ['acacia', '皂荚木', '皂莢木', 'ситтим'], ['cedar', '香柏木', '香柏木', 'кедр'], ['olive', '橄榄木', '橄欖木', 'маслин']),
  q('tabernacle', 't5', 2, 40, 30, ['Where was the basin set?', '洗濯盆安在哪里？', '洗濯盆安在哪裏？', 'Где был поставлен умывальник?'],
    ['between the Tent of Meeting and the altar', '会幕和坛的中间', '會幕和壇的中間', 'между скиниею собрания и жертвенником'], ['inside the Most Holy Place', '至圣所里', '至聖所裏', 'во Святом Святых'], ['outside the camp', '营外', '營外', 'за станом']),

  q('temple', 's1', 11, 6, 7, ['What was not heard while the house was being built?', '建殿的时候，听不见什么响声？', '建殿的時候，聽不見什麼響聲？', 'Чего не было слышно при строении храма?'],
    ['hammer or chisel', '锤子、斧子', '錘子、斧子', 'молота, ни тесла'], ['trumpet or horn', '号角', '號角', 'труб и рогов'], ['harp or lyre', '琴瑟', '琴瑟', 'гуслей и арф']),
  q('temple', 's2', 11, 6, 2, ['How long was the house that Solomon built?', '所罗门所建的殿长多少？', '所羅門所建的殿長多少？', 'Какой длины был храм, построенный Соломоном?'],
    ['sixty cubits', '六十肘', '六十肘', 'шестьдесят локтей'], ['one hundred cubits', '一百肘', '一百肘', 'сто локтей'], ['eighty cubits', '八十肘', '八十肘', 'восемьдесят локтей']),
  q('temple', 's3', 11, 6, 23, ['What wood were the two cherubim made of?', '两个基路伯是用什么木头做的？', '兩個基路伯是用什麼木頭做的？', 'Из какого дерева сделаны два херувима?'],
    ['olive', '橄榄木', '橄欖木', 'масличного'], ['acacia', '皂荚木', '皂莢木', 'ситтим'], ['cypress', '松木', '松木', 'кипарисового']),
  q('temple', 's4', 11, 7, 21, ['What names were given to the two pillars?', '两根柱子起名叫什么？', '兩根柱子起名叫什麼？', 'Какие имена получили два столба?'],
    ['Jachin|Boaz', '雅斤|波阿斯', '雅斤|波阿斯', 'Иахин|Воаз'], ['Moses|Aaron', '摩西|亚伦', '摩西|亞倫', 'Моисей|Аарон'], ['Caleb|Joshua', '迦勒|约书亚', '迦勒|約書亞', 'Халев|Иисус Навин']),
  q('temple', 's5', 11, 7, 25, ['What did the Sea stand on?', '铜海由什么驮着？', '銅海由什麼馱著？', 'На чём стояло это «море»?'],
    ['twelve oxen', '十二只铜牛', '十二隻銅牛', 'на двенадцати волах'], ['four lions', '四只铜狮子', '四隻銅獅子', 'на четырёх львах'], ['two pillars', '两根铜柱', '兩根銅柱', 'на двух столбах']),
  q('temple', 's6', 11, 8, 6, ['Where did the priests put the ark of the covenant?', '祭司把约柜抬到哪里？', '祭司把約櫃抬到哪裏？', 'Куда священники внесли ковчег завета?'],
    ['the Most Holy Place', '至圣所', '至聖所', 'во Святое Святых'], ['the outer court', '外院', '外院', 'во внешний двор'], ['the portico', '殿前的廊子', '殿前的廊子', 'в притвор']),

  q('camp', 'tribes', 4, 2, 3, ['On which side did the camp of Judah stay?', '犹大营安在哪一边？', '猶大營安在哪一邊？', 'С какой стороны ставил стан Иуда?'],
    ['east side', '东边', '東邊', 'к востоку'], ['west side', '西边', '西邊', 'к западу'], ['north side', '北边', '北邊', 'к северу']),
  q('camp', 'houses', 4, 3, 38, ['Who camped to the east, in front of the tabernacle?', '谁在帐幕前东边安营？', '誰在帳幕前東邊安營？', 'Кто ставил стан перед скиниею, к востоку?'],
    ['Moses, Aaron, and Aaron’s sons', '摩西、亚伦', '摩西、亞倫', 'Моисей и Аарон'], ['Reuben and Simeon', '流便和西缅', '流便和西緬', 'Рувим и Симеон'], ['Dan and Asher', '但和亚设', '但和亞設', 'Дан и Асир']),
  q('camp', 'march', 4, 2, 9, ['Which camp was to set out first?', '哪一营要作第一队往前行？', '哪一營要作第一隊往前行？', 'Чей стан должен отправляться первым?'],
    ['Judah', '犹大营', '猶大營', 'Иуды'], ['Reuben', '流便营', '流便營', 'Рувима'], ['Dan', '但营', '但營', 'Дана']),
];
