// Jericho, Joshua 2 to 6, in seven stops. Metres (the page runs at one to one), +x east, +z south. `note` says on the card what is
// written and what is only likely; it stands under the verse for as long as the stop is held.
import type { Stop } from './tour.ts';
export interface JerichoStop extends Stop { note: { en: string; zh: string; ru: string } }

export const JERICHO_TOUR: JerichoStop[] = [
  {
    x: 8, z: 214, y: 23, at: { x: 104, z: 40 }, atY: 4, travel: 0, dwell: 8,
    en: 'The city of palms — Jericho on the plain west of the Jordan', zh: '棕树城 — 约旦河西平原上的耶利哥', ru: 'Город Пальм — Иерихон на равнине к западу от Иордана',
    ref: '申 34:3；书 5:10 · Deut 34:3; Josh 5:10',
    note: { en: 'Written: its palms, and the plain. Its size is not written.', zh: '经文写明：棕树与平原。城有多大，经文没有写。', ru: 'Написано: пальмы и равнина. Размеры города не названы.' },
  },
  {
    x: 222.5, z: 35.5, y: 1.75, at: { x: 212.5, z: 28.8 }, atY: 1.3, travel: 2.2, dwell: 7.5, cut: true,
    en: 'Gilgal — twelve stones carried out of the Jordan', zh: '吉甲 — 从约旦河里取来的十二块石头', ru: 'Галгал — двенадцать камней, вынесенных из Иордана',
    ref: '书 4:19–20 · Josh 4:19–20',
    note: { en: 'Written: twelve stones, one on each man’s shoulder (4:5). How they stood is not written.', zh: '经文写明：十二块，每人扛一块在肩上（4:5）。怎样摆放，经文没有写。', ru: 'Написано: двенадцать камней, по одному на плече у каждого (4:5). Как они стояли, не сказано.' },
  },
  {
    x: 101, z: -21, y: 1.75, at: { x: 74, z: -9 }, atY: 4.2, travel: 2.2, dwell: 7.5, cut: true,
    en: 'The shut gate — no one went out and no one came in', zh: '关严的城门 — 无人出入', ru: 'Запертые ворота — никто не выходил и никто не входил',
    ref: '书 6:1 · Josh 6:1',
    note: { en: 'No measurement of the city is written. Two walls on a slope follow the digs at Tell es-Sultan; their date is debated.', zh: '经文没有记城的尺寸。坡上两道墙，是照苏丹废丘的发掘；年代仍有争议。', ru: 'Размеров города в Писании нет. Две стены на склоне — по раскопкам Телль-эс-Султана; их датировка спорна.' },
  },
  {
    x: 87, z: 41, y: 1.75, at: { x: 65.5, z: 46.8 }, ask: { x: 66.2, y: 8.4, z: 46.9 }, atY: 8, travel: 7.5, dwell: 8, via: [{ x: 103, z: 4 }],
    en: 'Rahab’s house — a scarlet cord in the window on the wall', zh: '喇合的房子 — 城墙上的窗户系着朱红线绳', ru: 'Дом Раав — червлёная верёвка в окне на городской стене',
    ref: '书 2:15、18、21 · Josh 2:15, 18, 21',
    note: { en: 'Written: the house, the wall, the window, the cord. Where along the wall is not written.', zh: '经文写明：房子、城墙、窗户、线绳。在城墙的哪一段，经文没有写。', ru: 'Написано: дом, стена, окно, верёвка. В какой части стены — не сказано.' },
  },
  {
    x: 108, z: 24, y: 3.2, at: { x: 90, z: -4 }, atY: 3.4, travel: 5, dwell: 11,
    en: 'The march — seven priests with seven rams’ horns before the ark', zh: '绕城 — 七个祭司拿着七个羊角走在约柜前', ru: 'Обход города — семь священников с семью трубами перед ковчегом',
    ref: '书 6:8–9 · Josh 6:8–9',
    note: { en: 'Armed men, priests, the ark, the rear guard (6:9); the people silent (6:10). The ark is covered for carrying (Num 4:5–6).', zh: '带兵器的、祭司、约柜、后队（6:9）；百姓不出声（6:10）。抬行时约柜是遮盖的（民 4:5–6）。', ru: 'Вооружённые, священники, ковчег, замыкающие (6:9); народ молчит (6:10). В пути ковчег покрыт (Числ 4:5–6).' },
  },
  {
    x: 146, z: 66, y: 8.5, at: { x: 80, z: 4 }, atY: 8, travel: 2.2, dwell: 9, cut: true,
    en: 'The seventh day — up at dawn, seven times round the city', zh: '第七日 — 黎明起来，绕城七次', ru: 'Седьмой день — встали на заре и обошли город семь раз',
    ref: '书 6:15 · Josh 6:15',
    note: { en: 'Written: the dawn and the seven times. Which way round they went is not written.', zh: '经文写明：黎明，绕了七次。朝哪个方向绕，经文没有写。', ru: 'Написано: заря и семь раз. В какую сторону шли — не сказано.' },
  },
  {
    x: 97, z: 57, y: 2.1, at: { x: 73, z: 41 }, atY: 6, ask: { x: 67, y: 7, z: 47.4 }, travel: 2.2, dwell: 11, cut: true,
    en: 'The wall fallen flat — Rahab and her household brought out', zh: '城墙塌陷 — 喇合和她的全家被带出来', ru: 'Стена обрушилась — Раав и весь её дом вывели',
    ref: '书 6:20、22–23 · Josh 6:20, 22–23',
    note: { en: 'Likely, not written: that her part of the wall still stood. She was brought out of her house (6:22), and it was on the wall (2:15).', zh: '推断，经文没有明写：她那一段城墙仍然立着。她是从家里被带出来的（6:22），她的房子在城墙上（2:15）。', ru: 'Вывод, прямо не сказано: её часть стены устояла. Её вывели из дома (6:22), а дом был в стене (2:15).' },
  },
];
