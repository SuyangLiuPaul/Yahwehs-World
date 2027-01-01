import { applyStatic, t } from '../locale.ts';
import { openSheet } from './sheet.ts';

export function openAbout(from: HTMLElement) {
  openSheet({
    title: t('About', '关于', 'О сайте'), returnFocus: from,
    render(body) {
      body.innerHTML = `<footer class="hm-footer">
  <div>
    <h3 data-en="About the pictures" data-zh="关于这些画" data-ru="О картинах">About the pictures</h3>
    <p data-en="Artist's impressions drawn with AI tools and reviewed verse by verse; not reconstructions. The pictures carry no text; every word is on the page." data-zh="画家的想象，用 AI 工具绘制，逐节对照经文审核；不是考古复原。画里没有文字，说明都在页面上。" data-ru="Художественные образы, созданные с помощью ИИ-инструментов и проверенные стих за стихом; это не реконструкции. На картинах нет текста: все слова — на странице.">Artist's impressions drawn with AI tools and reviewed verse by verse; not reconstructions.</p>
  </div>
  <div>
    <h3 data-en="Editions and licences" data-zh="译本与授权" data-ru="Издания и лицензии">Editions and licences</h3>
    <button type="button" class="hm-link" id="hm-all-licences" data-en="All editions and licences" data-zh="全部译本与授权" data-ru="Все издания и лицензии">All editions and licences</button>
    <a class="hm-link" href="https://www.openbible.info/geo/" rel="noopener" data-en="Places from OpenBible.info · CC BY" data-zh="地名来源 OpenBible.info · CC BY" data-ru="Места по данным OpenBible.info · CC BY">Places from OpenBible.info · CC BY</a>
    <p data-en="We are still working on the walks and games." data-zh="我们还在改进这些导览和游戏。" data-ru="Мы продолжаем улучшать прогулки и игры.">We are still working on the walks and games.</p>
  </div>
  <div>
    <h3 data-en="Three doors to one Bible" data-zh="同一本圣经的三个入口" data-ru="Три входа в одну Библию">Three doors to one Bible</h3>
    <!-- The sister apps' names follow the reading, like every other Chinese string on the page. Written as plain
         text they stayed 雅伟 (Simplified) on the English and 繁體 pages, where the owner's rule wants 雅偉. -->
    <a href="https://yahwehword.com/" rel="noopener" data-en="雅偉之言 · Yahweh's Words" data-zh="雅伟之言 · Yahweh's Words" data-ru="雅偉之言 · Yahweh's Words">雅偉之言 · Yahweh's Words</a>
    <a href="https://sword.yahwehword.com/" rel="noopener" data-en="雅偉之劍 · Yahweh's Sword" data-zh="雅伟之剑 · Yahweh's Sword" data-ru="雅偉之劍 · Yahweh's Sword">雅偉之劍 · Yahweh's Sword</a>
    <!-- P1-10: whose site this is. The footer named the editions and the apps and never the church. -->
    <p class="hm-church" data-en="Published by Yahweh De Hua Ministry (Christian Disciples Church)." data-zh="由雅伟的话事工（基督徒教会）出品。" data-ru="Издано служением Yahweh De Hua Ministry (Christian Disciples Church).">Published by Yahweh De Hua Ministry (Christian Disciples Church).</p>
  </div>
  <!-- The last line: Privacy · Send feedback on the left in one colour, the version on the right; the language note
       under it as a footnote (the Russian-review line stays until the owner decides). -->
  <div class="hm-base">
    <nav class="hm-base-links" aria-label="Site" data-aria-en="Site" data-aria-zh="网站" data-aria-ru="Сайт">
      <a href="/privacy.html" class="hm-link" id="hm-privacy" data-en="Privacy" data-zh="隐私" data-ru="Конфиденциальность">Privacy</a>
      <button type="button" class="hm-link" id="hm-feedback" data-en="Send feedback" data-zh="反馈意见" data-ru="Оставить отзыв">Send feedback</button>
    </nav>
    <div class="gx-mono hm-version" id="hm-version"></div>
    <p class="hm-note" data-en="Languages: English, 中文 (Simplified and Traditional), Русский." data-zh="界面语言：中文（简体、繁体）、English、Русский。" data-ru="Языки: English, 中文 (упрощённый и традиционный), Русский. Русский текст ещё не прочитан носителем языка.">Languages: English, 中文, Русский.</p>
  </div>
</footer>`;
      applyStatic(body);
      const licences = body.querySelector<HTMLElement>('#hm-all-licences')!;
      licences.onclick = () => void import('./licences.ts').then(m => m.openLicences(licences));
      const feedback = body.querySelector<HTMLElement>('#hm-feedback')!;
      feedback.onclick = () => void import('./feedback.ts').then(m => m.openFeedback(null, feedback));
      void fetch('/version.json').then(r => r.json()).then(v => {
        if (v.version) body.querySelector('#hm-version')!.textContent = 'v' + v.version;
      }).catch(() => {});
    },
  });
}
