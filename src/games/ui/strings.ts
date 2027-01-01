import { fullLocale, t } from '../../locale.ts';
import type { Choice, Quest } from '../core/contracts.ts';
import type { Step } from '../core/guide.ts';
export const UI = {
    north: ['North', '北', 'Север'], west: ['West', '西', 'Запад'], south: ['South', '南', 'Юг'], east: ['East', '东', 'Восток'], turned: ['turned to face its way', '已转向本方', 'повёрнуты в свою сторону'], notTurned: ['facing east', '面向东', 'смотрят на восток'],
    home: ['Home', '首页', 'Главная'], read: ['Read', '阅读', 'Читать'], take: ['Take', '取用', 'Взять'], build: ['Build', '建造', 'Строить'], undo: ['Undo', '撤销', 'Отмена'], step: ['Do a step','帮我一步','Шаг за меня'], show: ['Hint', '提示', 'Совет'], how: ['How to play', '怎么玩', 'Как играть'], gotIt: ['Got it', '知道了', 'Понятно'], here: ['here', '放下', 'сюда'], done: ['Done!', '做好了！', 'Готово!'], assist: ['Assist', '辅助', 'Помощь'], settings: ['Settings', '设置', 'Настройки'], quests: ['Quests', '任务', 'Задания'], learn: ['Learn', '了解', 'Сведения'], close: ['Close', '关闭', 'Закрыть'], next: ['Next', '下一步', 'Далее'], skip: ['Skip', '跳过', 'Дальше'], start: ['Play', '玩一玩', 'Играть'], continue: ['Continue', '继续', 'Продолжить'], again: ['Start again', '重新开始', 'Начать заново'], confirm: ['Start again?', '重新开始？', 'Начать заново?'], cancel: ['Cancel', '取消', 'Отмена'], finished: ['Finished', '完工', 'Готово'], cubit: ['To the cubit', '一肘不差', 'До локтя'], sound: ['Sound', '声音', 'Звук'], motion: ['Motion', '动态效果', 'Движение'], auto: ['Follow system', '跟随系统', 'Как в системе'], themeAuto: ['System', '系统', 'Системная'], reduced: ['Reduced', '减少', 'Уменьшено'], full: ['Full', '完整', 'Полное'], grid: ['Grid lines', '网格线', 'Сетка'], theme: ['Theme', '主题', 'Тема'], dark: ['Dark', '深色', 'Тёмная'], light: ['Light', '浅色', 'Светлая'], paper: ['Paper', '纸色', 'Бумага'], language: ['Language', '语言', 'Язык'], expand: ['Expand card', '展开经文卡', 'Развернуть карточку'], collapse: ['Collapse card', '收起经文卡', 'Свернуть карточку'], placed: ['Applied to', '已用于', 'Применено к'], length: ['Length', '长', 'Длина'], width: ['Width', '宽', 'Ширина'], height: ['Height', '高', 'Высота'], opening: ['Opening', '开口', 'Отверстие'], material: ['Material', '材料', 'Материал'], count: ['Count', '数量', 'Количество'], zone: ['Zone', '区域', 'Область'], pick: ['Part', '部件', 'Часть'], replay: ['Replay', '回放', 'Повтор'], look: ['Look around', '四处看看', 'Осмотреться'], pending: ['More stages are in preparation', '其余阶段正在准备中', 'Остальные этапы готовятся'], saveFailed: ['Progress could not be saved', '进度未能保存', 'Не удалось сохранить прогресс'], retry: ['Try again', '重试', 'Повторить'], zoomIn: ['Zoom in', '放大', 'Приблизить'], zoomOut: ['Zoom out', '缩小', 'Отдалить'], rotateLeft: ['Turn left', '向左转', 'Повернуть влево'], rotateRight: ['Turn right', '向右转', 'Повернуть вправо'], frame: ['Frame quest', '查看当前任务', 'Показать задание'], checkAgain: ['Adjust and build again', '调整后再建造', 'Измените и постройте снова'], walk: ['Walk inside at full size', '按原大走进去看', 'Войти: в натуральную величину'], measures: ['Measures', '尺寸', 'Размеры'], cutaway: ['Cutaway', '剖面', 'Разрез'], also: ['More verses', '相关经文', 'Ещё стихи'], girth: ['Around', '周长', 'Обхват'], shelf: ['Build it', '动手建造', 'Построй сам'], chosen: ['Your choice — the text does not say', '你的选择：经文没有记载', 'Ваш выбор — в тексте не сказано'], stage: ['Stage', '阶段', 'Этап'], complete: ['complete', '完成', 'завершён'], allQuests: ['All quests', '全部任务', 'Все задания'], camera: ['Camera', '视角', 'Камера'], minutes: ['min', '分钟', 'мин'], moveLeft: ['Move left', '向左移', 'Сдвинуть влево'], moveRight: ['Move right', '向右移', 'Сдвинуть вправо'], moveUp: ['Move back', '向后移', 'Сдвинуть назад'], moveDown: ['Move forward', '向前移', 'Сдвинуть вперёд'], raise: ['Raise', '升高', 'Поднять'], lower: ['Lower', '降低', 'Опустить'], turn: ['Rotate', '转向', 'Поворот'], more: ['Increase', '增加', 'Больше'], less: ['Decrease', '减少', 'Меньше'], earlier: ['Move earlier', '往前排', 'Раньше'], back: ['Back', '返回', 'Назад'], resume: ['Look around', '四处看看', 'Осмотреться'], timelapse: ['Your build, start to finish', '你建造的全过程', 'Ваша постройка от начала до конца'], reading: ['Reading', '经文', 'Чтение'], credits: ['Credits', '致谢', 'Благодарности'], example: ['example — the text names no kinds', '示例：经文没有说出种类', 'пример — в тексте виды не названы'], toLeft: ['Left', '左', 'Влево'], toRight: ['Right', '右', 'Вправо'], toBack: ['Back', '后', 'Назад'], toFront: ['Forward', '前', 'Вперёд'],
} as const;
/** B4R3 item 15 (R2-P3-1): words whose Traditional form is not the converted Simplified one. The Simplified word for Settings converts character by character; the Traditional word is 設定. */
export const HANT: Partial<Record<keyof typeof UI, string>> = { settings: '設定', toBack: '後' };
export const label = (key: keyof typeof UI) => { const w = UI[key]; return fullLocale() === 'zh-Hant' && HANT[key] ? HANT[key]! : t(w[0], w[1], w[2]); };

/** The kinds of animal by name, for the tap that asks what one is. Plain words, the ones a child uses. */
const BEASTS: Record<string, [string, string, string]> = {
    sheep: ['sheep', '绵羊', 'овца'], goat: ['goat', '山羊', 'коза'], ass: ['donkey', '驴', 'осёл'], ox: ['ox', '牛', 'вол'],
    horse: ['horse', '马', 'конь'], camel: ['camel', '骆驼', 'верблюд'], elephant: ['elephant', '大象', 'слон'],
    giraffe: ['giraffe', '长颈鹿', 'жираф'], wolf: ['wolf', '狼', 'волк'], swine: ['pig', '猪', 'свинья'],
    dove: ['dove', '鸽子', 'голубь'], doveleaf: ['dove', '鸽子', 'голубь'], raven: ['raven', '乌鸦', 'ворон'], bird: ['bird', '鸟', 'птица'],
};
export const beastName = (kind: string): string => { const n = BEASTS[kind]; return n ? t(n[0], n[1], n[2]) : ''; };

/** «5 cubits», «5 肘», «5 локтей»: a number on a label never stands without its unit. */
export const cubits = (n: number): string => {
    const ruWord = !Number.isInteger(n) ? 'локтя' : n % 10 === 1 && n % 100 !== 11 ? 'локоть' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'локтей' : 'локтей';
    const unit = t(n === 1 ? 'cubit' : 'cubits', '肘', n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'локтя' : ruWord);
    const num = fullLocale() === 'ru' ? String(n).replace('.', ',') : String(n);   // a Russian decimal is written with a comma
    return `${num} ${unit}`;
};
/** The three storeys of the side chambers by name (1 Kgs 6:6), never «width 1». */
export const storey = (n: number): string => [t('Lowest', '下层', 'Нижний'), t('Middle', '中层', 'Средний'), t('Top', '上层', 'Верхний')][n - 1]!;
/** What is still wrong, said so that it can be put right. */
export function mend(q: Quest, c: Choice, places: string[]): string {
    if (places.length) return t(`${places[0]}: how many cubits? See the verse.`, `${places[0]}应是几肘？看经文。`, `${places[0]}: сколько локтей? Смотрите стих.`);
    const e = q.expect;
    if (e.count !== undefined && c.count !== e.count) return t('The number is not complete yet. See the verse.', '数目还不对，再看经文。', 'Число ещё не то. Смотрите стих.');
    if (e.order && (c.order?.length ?? 0) >= e.order.length) return t('All are there, but not in the right order. Move one earlier with its arrow.', '都齐了，只是次序不对。点箭头往前移。', 'Всё есть, но порядок другой. Передвиньте стрелкой.');
    if (e.zone && c.x !== undefined) return t('Not in its place yet. See the verse.', '位置还不对，再看经文。', 'Место ещё не то. Смотрите стих.');
    return t('A word of the verse is still missing.', '经文中还有词没有取。', 'Ещё не все слова стиха взяты.');
}

/** Quests that ask the player to weigh the verse: the line says how many words are missing, never which. */
/** The quests that ask the player to think which one, in what order, or which way: the line names no word in these, and neither does the mark on
 *  the card — all the candidates stand in gold, and none of them is pointed at (Paul, 2026-12-27: "mark all the candidates, not the answer"). */
export const THINK = new Set(['a4.2', 's3.3', 's4.1', 's5.2', 't3.3', 't4.3']);
const short = (w: string, n: number) => w.length > n ? `${w.slice(0, n - 1).trimEnd()}…` : w;
export const missing = (n: number) => t(`${n} more to go`, `还差 ${n} 个`, `Ещё ${n}`);
/** The one line that is always there: what to do now, first of all with the finger. */
const coarse = () => typeof matchMedia !== 'function' || matchMedia('(pointer:coarse)').matches;
export function taskLine(step: Step, quest: Quest, next: string, left: number, teach: boolean): string {
    if (step === 'watch') return t('Just watch. Nothing to do here.', '看一看就好，不用动手。', 'Просто смотрите, делать ничего не нужно.');
    if (step === 'build') return t('All there! Now tap Build.', '都齐了！点「建造」。', 'Всё есть! Нажмите «Строить».');
    /* 2026-12-27, Paul: "one tap on the word, no dragging, no choosing a place first" — so the line says the tap, and names the gold frame the
       word stands in. Dragging still works and is still taught in the first quest; it is no longer what the line asks for. */
    if (THINK.has(quest.id) && !teach) return t(left === 1 ? 'One word in a gold frame is still missing. Tap it.' : `${left} words in gold frames are still missing. Tap them.`, `还差 ${left} 个金框里的字，点一下就行。`, left === 1 ? 'Остаётся одно слово в золотой рамке. Нажмите на него.' : `Остаётся слов в золотых рамках: ${left}. Нажмите на них.`);
    const w = short(next.trim().replace(/[,.;:，。；：、]+$/, ''), fullLocale().startsWith('zh') ? 12 : 30);
    // a mouse has no finger: the same step, said the way the player's own hand works
    if (!coarse()) return teach ? t(`Click “${w}”, or drag it down into the picture.`, `点一下「${w}」，拖到下面的图上也行。`, `Нажмите «${w}» или перетащите вниз, на картинку.`)
        : t(`Click “${w}” in the gold frame.`, `点一下金框里的「${w}」。`, `Нажмите «${w}» в золотой рамке.`);
    return teach ? t(`Tap “${w}”, or pull it down into the picture.`, `点一下「${w}」，拉到下面的图上也行。`, `Нажмите «${w}» или перетащите вниз, на картинку.`)
        : t(`Tap “${w}” in the gold frame.`, `点一下金框里的「${w}」。`, `Нажмите «${w}» в золотой рамке.`);
}
