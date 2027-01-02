/** Page ownership is independent of the five approved walk pages. */
export const GAME_PAGES = [
  {id:'ark',file:'game-ark.html',title:["Noah's Ark",'挪亚方舟','Ноев ковчег']},
  {id:'tabernacle',file:'game-tabernacle.html',title:['The Tabernacle','会幕','Скиния']},
  {id:'temple',file:'game-temple.html',title:["Solomon’s Temple",'所罗门的圣殿','Храм Соломона']},
  {id:'joseph',file:'game-joseph.html',title:["Joseph’s Storehouses",'约瑟的粮仓','Житницы Иосифа'],still:'/games/joseph.webp'},
  {id:'ruth',file:'game-ruth.html',title:['Ruth in the Field','路得在田间','Руфь на поле'],still:'/games/ruth.webp'},
  {id:'david',file:'game-david.html',title:['David in the Valley','大卫在以拉谷','Давид в долине дуба'],still:'/games/david.webp'},
  {id:'jonah',file:'game-jonah.html',title:['Jonah and Nineveh','约拿与尼尼微','Иона и Ниневия'],still:'/games/jonah.webp'},
  {id:'nehemiah',file:'game-nehemiah.html',title:['Nehemiah’s Wall','尼希米与城墙','Стена Неемии'],still:'/games/nehemiah.webp'},
  {id:'daniel',file:'game-daniel.html',title:['Daniel in Babylon','但以理在巴比伦','Даниил в Вавилоне'],still:'/games/daniel.webp'},
  {id:'elijah',file:'game-elijah.html',title:['Elijah on Carmel','以利亚在迦密山','Илия на Кармиле'],still:'/games/elijah.webp'},
  {id:'manna',file:'game-manna.html',title:['Bread from heaven','天降吗哪','Хлеб с неба'],still:'/games/manna.webp'},
  {id:'esther',file:'game-esther.html',title:['Esther the queen','王后以斯帖','Царица Есфирь'],still:'/games/esther.webp'},
  {id:'voyage',file:'game-voyage.html',title:['Paul’s voyage','保罗的航程','Плавание Павла'],still:'/games/voyage.webp'},
  {id:'sower',file:'game-sower.html',title:['The sower','撒种的人','Сеятель'],still:'/games/sower.webp'},
  {id:'samaritan',file:'game-samaritan.html',title:['The good Samaritan','好撒玛利亚人','Добрый самарянин'],still:'/games/samaritan.webp'},
  {id:'gideon',file:'game-gideon.html',title:['Gideon’s three hundred','基甸的三百人','Триста воинов Гедеона'],still:'/games/gideon.webp'},
  {id:'lost',file:'game-lost.html',title:['Lost and found','失而又得','Пропали и нашлись'],still:'/games/lost.webp'},
  {id:'rebekah',file:'game-rebekah.html',title:['Rebekah at the well','井旁的利百加','Ревекка у колодца'],still:'/games/rebekah.webp'},
  {id:'loaves',file:'game-loaves.html',title:['Five loaves and two fish','五饼二鱼','Пять хлебов и две рыбы'],still:'/games/loaves.webp'},
  {id:'passover',file:'game-passover.html',title:['Passover night','逾越节之夜','Пасхальная ночь'],still:'/games/passover.webp'},
  {id:'builder',file:'game-builder.html',title:['The wise builder','聪明人盖房子','Дом на камне'],still:'/games/builder.webp'},
].map(g=>({...g,load:['Opening the game…','正在打开游戏…','正在打開遊戲…','Открываем игру…']}));
const readings=(v)=>`<i class="l-en">${v[0]}</i><i class="l-hans">${v[1]}</i><i class="l-hant">${v[2]}</i><i class="l-ru">${v[3]}</i>`;
/** Same shell guard, progress and first-paint still as walks; plain exit anchors exist before all scripts. */
export function gameShell(game,{START,END,GUARD,WALK_NAVIGATION}) {
  return `${START}
  <a id="game-home" class="game-home walk-leave" href="/"><span class="tri">${readings(['Home','首页','首頁','Главная'])}</span></a>
  <div id="loading" role="status" aria-live="polite" aria-busy="true">
    <div class="ld-walk" aria-hidden="true"><img src="${game.still ?? `/walks/${game.id}.webp`}" alt="" width="960" height="540" fetchpriority="high"></div>
    <progress id="loading-progress" max="1" value="0" aria-labelledby="loading-text"></progress>
    <p id="loading-text" class="tri">${readings(game.load)}</p>
    <a id="loading-cancel" class="walk-leave" href="/"><span class="tri">${readings(['Cancel','取消','取消','Отмена'])}</span></a>
    <div id="loading-error" role="alert"><p class="tri">${readings(['Loading did not finish. Check your connection and try again.','加载没有完成。请检查网络后重试。','載入沒有完成。請檢查網路後重試。','Загрузка не завершилась. Проверьте подключение и попробуйте снова.'])}</p><button type="button" id="loading-retry" class="tri">${readings(['Try again','重试','重試','Повторить'])}</button></div>
  </div>
  <script>${GUARD}</script>
  <script>${WALK_NAVIGATION}</script>
  <noscript><style>#loading{display:none}</style><a href="/" class="tri">${readings(['Home','首页','首頁','Главная'])}</a></noscript>
${END}`;
}
