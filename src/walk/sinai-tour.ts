// Mount Sinai, Exodus 19–24 and 32–34, in eight stops. Metres; +x to the right of one who faces the mountain, the mountain on −z; y is
// the height above the plain. `note` says on the card what is written and what is not; it stands under the verse while the stop is held.
import type { Stop } from './tour.ts';
export interface SinaiStop extends Stop { note: { en: string; zh: string; ru: string } }

export const SINAI_TOUR: SinaiStop[] = [
  {
    x: -54, z: 236, y: 17, at: { x: 10, z: -190 }, atY: 128, travel: 0, dwell: 8.5,
    en: 'The camp — Israel encamped before the mountain', zh: '安营 — 以色列在山下安营', ru: 'Стан — Израиль расположился против горы',
    ref: '出 19:1–2 · Ex 19:1–2',
    note: { en: 'Written: the wilderness of Sinai, the camp before the mountain. Which mountain it is, is debated; this is a survey of none.', zh: '经文写明：西乃的旷野，在山下安营。究竟是哪一座山，至今仍有争议；这里没有照哪一座山测绘。', ru: 'Написано: пустыня Синайская, стан против горы. Какая это гора — спорно; ни одна из них здесь не снята.' },
  },
  {
    x: -21.5, z: -15.5, y: 2.1, at: { x: -9, z: -28 }, atY: 1.6, travel: 2.2, dwell: 7.5, cut: true,
    en: 'The bounds — no one may go up the mountain or touch it', zh: '界限 — 不可上山，也不可摸山的边界', ru: 'Черта — не восходить на гору и не прикасаться к ней',
    ref: '出 19:12–13、23 · Ex 19:12–13, 23',
    note: { en: 'Written: bounds all around. What marked them is not written; heaps of stones are our guess.', zh: '经文写明：在山的四围定界限。用什么作记号，经文没有写；石堆是我们的推想。', ru: 'Написано: черта со всех сторон. Чем её обозначили, не сказано; груды камней — наше предположение.' },
  },
  {
    x: 14, z: 60, y: 7.2, at: { x: 6, z: -150 }, atY: 56, travel: 2.2, dwell: 12, cut: true,
    en: 'The third morning — thick cloud, fire and smoke on the mountain', zh: '第三天早晨 — 山上有密云、火和烟', ru: 'Третий день, утро — густое облако, огонь и дым на горе',
    ref: '出 19:16–18 · Ex 19:16–18',
    note: { en: 'Only cloud, fire and smoke are shown: “You heard the sound of the words but saw no form; there was only a voice” (Deut 4:12).', zh: '这里只画云、火和烟：“你们只听见声音，却没有看见形像”（申 4:12）。', ru: 'Показаны только облако, огонь и дым: «образа не видели, а только глас» (Втор 4:12).' },
  },
  {
    x: 45, z: -8.5, y: 2.1, at: { x: 33.5, z: -21 }, atY: 1.7, travel: 2.2, dwell: 8, cut: true,
    en: 'The altar and twelve pillars — at the foot of the mountain', zh: '坛和十二根柱子 — 在山下', ru: 'Жертвенник и двенадцать камней — под горою',
    ref: '出 24:4 · Ex 24:4',
    note: { en: 'Written: an altar, and twelve pillars for the twelve tribes. A stone altar must be of uncut stones (20:25). How the pillars stood is not written.', zh: '经文写明：一座坛，按十二支派立十二根柱子。石坛不可用凿成的石头（20:25）。柱子怎样排列，经文没有写。', ru: 'Написано: жертвенник и двенадцать камней по числу колен. Каменный жертвенник — не из тёсаных камней (20:25). Как стояли камни, не сказано.' },
  },
  {
    x: 5.5, z: -151.5, y: 49, at: { x: -5, z: -166 }, atY: 50, travel: 2.2, dwell: 9, cut: true,
    en: 'The way up — the elders worship from a distance; Moses alone goes near', zh: '上山的路 — 长老远远地下拜，惟独摩西可以亲近', ru: 'Путь наверх — старейшины поклоняются издали, Моисей один приближается',
    ref: '出 24:1–2、13–15 · Ex 24:1–2, 13–15',
    note: { en: 'The elders were told to wait (24:14) and the cloud covered the mountain, so the walk goes no higher. How far up they came is not written.', zh: '长老奉命在这里等着（24:14），云彩遮盖了山，所以路走到这里为止。他们上到多高，经文没有写。', ru: 'Старейшинам велено оставаться (24:14), и облако покрыло гору: дальше прогулка не идёт. Как высоко они поднялись, не сказано.' },
  },
  {
    x: -14.9, z: -29.4, y: 2.4, at: { x: -18.4, z: -32.6 }, atY: 0.95, travel: 2.2, dwell: 9, cut: true,
    en: 'The broken tablets — and the calf burnt, ground to powder, scattered on the water', zh: '摔碎的石版 — 牛犊用火焚烧，磨得粉碎，撒在水面上', ru: 'Разбитые скрижали — а телец сожжён, стёрт в прах и рассыпан по воде',
    ref: '出 32:19–20 · Ex 32:19–20',
    note: { en: 'Ashes and water only, not the calf. The writing on the tablets was God’s (32:16); its shape is not told, so no letters are drawn.', zh: '这里只有灰和水，不画牛犊。版上的字是神写的（32:16）；字是什么样子，经文没有说，所以不画。', ru: 'Только пепел и вода, без тельца. Письмена на скрижалях были Божии (32:16); их вид не описан, поэтому букв нет.' },
  },
  {
    x: 3.6, z: -161.8, y: 49, at: { x: 1.4, z: -174 }, atY: 51.6, ask: { x: 1.6, y: 50.4, z: -171 }, travel: 2.2, dwell: 9, cut: true,
    en: 'The cleft of the rock — “You cannot see My face”', zh: '磐石穴 — “你不能看见我的面”', ru: 'Расселина скалы — «лица Моего не можно тебе увидеть»',
    ref: '出 33:20–23 · Ex 33:20–23',
    note: { en: 'The cleft is empty. What was proclaimed here is given in words only (34:5–7). Which rock it was is not written.', zh: '石穴是空的。这里所宣告的，只用文字表达（34:5–7）。究竟是哪块磐石，经文没有写。', ru: 'Расселина пуста. Возглашённое здесь передано только словами (34:5–7). Какая это была скала, не сказано.' },
  },
  {
    x: 11.6, z: -29.6, y: 2.3, at: { x: 13.2, z: -33.5 }, atY: 1.25, travel: 2.2, dwell: 9, cut: true,
    en: 'The second tablets — cut like the first, carried up early in the morning', zh: '第二次的石版 — 和先前的一样，清早带上山去', ru: 'Вторые скрижали — подобные прежним, рано поутру взяты на гору',
    ref: '出 34:1–4 · Ex 34:1–4',
    note: { en: 'No one was to be seen anywhere on the mountain, and no flock before it (34:3). The stones are blank: not yet written on.', zh: '遍山都不可有人，在山根也不可叫羊群牛群吃草（34:3）。石版上还没有字。', ru: 'Никто не должен был показываться на всей горе, и скот — пастись близ неё (34:3). На камнях ещё ничего не написано.' },
  },
];
