// The licences sheet: every edition in the build with its licence text in the reader's language, from the reader
// module's catalogue (Words' own wording). Loaded on demand from the home page's footer.
import { t } from '../locale.ts';
import { EDITIONS } from '../reader/index.ts';
import { readerSession } from './reader-bridge.ts';
import { openSheet } from './sheet.ts';
import { ANIMAL_CREDITS, CC_BY_3 } from '../walk/ark-animals-credits.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The holder is a name (Berean Bible, eBible.org, Yahweh De Hua Ministry); two English phrases around the names follow the reader's language. */
const holderText = (h: string) => (h === 'Public domain' ? readerSession().tr('licencePD') : h.replace('name restored by Yahweh’s Words', t('name restored by Yahweh’s Words', '神名由「雅伟之言」还原', 'имя восстановлено в Yahweh’s Words')).replace('(editorial restoration)', t('(editorial restoration)', '（编辑还原）', '(редакторское восстановление)')));

export function openLicences(returnFocus?: HTMLElement | null) {
  const s = readerSession();
  openSheet({
    title: t('Editions and licences', '译本与授权', 'Издания и лицензии'),
    returnFocus,
    className: 'center',
    render(body) {
      body.innerHTML = EDITIONS.map((e) => {
        const chip = e.licence.kind === 'cc0' ? 'CC0' : e.licence.kind === 'permission' ? '©' : s.tr('licencePD');
        const src = e.licence.url ? ` · <a href="${esc(e.licence.url)}" rel="noopener">${esc(e.licence.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>` : '';
        return `<div class="gx-lic" lang="${e.language}"><div class="gx-h3">${esc(e.menu)} <span class="lic gx-mono">${esc(chip)}</span></div>` +
          `<p class="gx-lede" lang="${s.ui}">${esc(e.licence.note[s.ui])}</p><div class="gx-mono">${esc(holderText(e.licence.holder))}${src}</div></div>`;
      }).join('') + walkCredits() + animalCredits() + aiCredits();
    },
  });
}

/** The CC0 models, textures and sounds the 3D walks use (public/walks/; LICENSES.md in the asset library). No attribution
 *  is required for CC0; it is given as courtesy, and every imported asset must appear here. */
function walkCredits(): string {
  const row = (title: string, body: string) => `<div class="gx-credit"><div class="gx-h3">${esc(title)} <span class="lic gx-mono">CC0</span></div><p class="gx-lede">${esc(body)}</p></div>`;
  const PH = 'Dario Barresi, Dimitrios Savva, Greg Zaal, James Ray Cock, Jenelle van Heerden, Rico Cilliers, Rob Tuytel, Sebastian Platen';
  const FS = 'achats57, Artiom_Constantinov, bmacphail, craigsmith, emanuele.caro, felix.blume, gecop, Kirschsaft, laft2k, nathankwright, Phil25, Sauron974, swiftoid';
  return row(t('3D walks — models and textures', '3D 漫游 · 模型与材质', '3D-прогулки — модели и текстуры'),
    t(`Poly Haven (polyhaven.com), ambientCG (ambientcg.com, Lennart Demes), Quaternius (quaternius.com; via Poly Pizza and OpenGameArt) — CC0 1.0. Poly Haven authors: ${PH}.`,
      `Poly Haven（polyhaven.com）、ambientCG（ambientcg.com，Lennart Demes）、Quaternius（quaternius.com，经 Poly Pizza 与 OpenGameArt）——CC0 1.0。Poly Haven 作者：${PH}。`,
      `Трёхмерные модели, деревья, камни, животные и текстуры поверхностей для прогулок по скинии, храму, ковчегу, дворцу и Иерусалиму взяты из общественного достояния по лицензии CC0 1.0 с сайтов Poly Haven, ambientCG (автор Lennart Demes) и у автора Quaternius; указывать авторство не требуется, но мы благодарим авторов Poly Haven: ${PH}.`))
    + row(t('3D walks — ambient sound', '3D 漫游 · 环境声', '3D-прогулки — фоновый звук'),
      t(`Freesound (freesound.org), recordings by ${FS} — CC0 1.0.`, `Freesound（freesound.org），录音作者：${FS}——CC0 1.0。`, `Фоновые звуки прогулок (ветер, птицы, огонь, далёкие неразборчивые голоса, дождь) — записи из общественного достояния с сайта Freesound по лицензии CC0 1.0; мы свели их, зациклили и выровняли по громкости, по умолчанию звук выключен; благодарим авторов записей: ${FS}.`));
}

/** Four figures made with AI tools, which the owner allows; said here so that a reader knows (src/walk/figures.ts). */
function aiCredits(): string {
  return `<div class="gx-credit"><p class="gx-lede">${esc(t(
    'The ox, camel, dove and raven were made for this app with AI (Higgsfield, Tripo).',
    '牛、骆驼、鸽子和乌鸦是用 AI（Higgsfield、Tripo）为本应用制作的。',
    'Вол, верблюд, голубь и ворон созданы для этого приложения с помощью ИИ (Higgsfield, Tripo).'))}</p></div>`;
}

/** The beasts in Noah's ark (public/models/ark-animals.glb). CC0 needs no credit but gets one; CC-BY 3.0 requires the
 *  author, the title, the source and the licence, which are listed here, one line per kind (src/walk/ark-animals-credits.ts). */
function animalCredits(): string {
  const cc0 = ANIMAL_CREDITS.filter((c) => c.licence === 'CC0 1.0');
  const by = ANIMAL_CREDITS.filter((c) => c.licence === 'CC-BY 3.0');
  const link = (u: string) => `<a href="${esc(u)}" rel="noopener">${esc(u.replace(/^https?:\/\//, ''))}</a>`;
  const line = (c: (typeof ANIMAL_CREDITS)[number]) => `<li>“${esc(c.title)}” — ${esc(c.author)} — ${link(c.url)}</li>`;
  const note = t(
    'Low-poly models, posed once and re-coloured into one palette for the ark; the shapes are otherwise unchanged.',
    '低多边形模型，为方舟摆好姿势并统一配色，形体未改动。',
    'Низкополигональные модели: позы зафиксированы, цвета сведены в одну палитру; формы не менялись.');
  return `<div class="gx-credit"><div class="gx-h3">${esc(t('Noah’s ark — the animals', '挪亚方舟 · 动物', 'Ноев ковчег — животные'))} <span class="lic gx-mono">CC0</span></div>` +
    `<p class="gx-lede">${esc(note)} ${esc(t('CC0 1.0 (no credit required, given as courtesy): ', 'CC0 1.0（无需署名，谨致谢意）：', 'CC0 1.0 (указание авторства не требуется, из уважения): '))}Quaternius (quaternius.com).</p>` +
    `<ul class="gx-mono">${cc0.map(line).join('')}</ul></div>` +
    `<div class="gx-credit"><div class="gx-h3">${esc(t('Noah’s ark — the animals', '挪亚方舟 · 动物', 'Ноев ковчег — животные'))} <span class="lic gx-mono">CC BY 3.0</span></div>` +
    `<p class="gx-lede">${esc(t('Creative Commons Attribution 3.0 — credit to the authors named below, from poly.pizza (the Google Poly archive): ', '知识共享署名 3.0——致谢以下作者，来自 poly.pizza（Google Poly 存档）：', 'Creative Commons Attribution 3.0 — авторство указано ниже; модели с poly.pizza (архив Google Poly): '))}${link(CC_BY_3)}</p>` +
    `<ul class="gx-mono">${by.map(line).join('')}</ul></div>`;
}
