// B4R4 item 16 (R3-P3-4): the sound credits of Settings. Pure, so the node tests read the very line the screen shows.
export type SoundRow = { id: string; status: string; author?: string; licence?: string };
const ANIMAL_NAMES: Record<string, [string, string, string]> = { sheep: ['sheep', '绵羊', 'овца'], ox: ['ox', '牛', 'вол'], camel: ['camel', '骆驼', 'верблюд'], elephant: ['elephant', '象', 'слон'], dove: ['dove', '鸽子', 'голубь'], raven: ['raven', '乌鸦', 'ворон'] };
/** The sound credits of Settings in the screen's language: the shipped recordings (animal, author, licence), then the number of original cues. */
export function soundCredits(rows: readonly SoundRow[], tr: (en: string, zh: string, ru: string) => string): string {
    const shipped = rows.filter(r => r.status === 'shipped'), rec = shipped.filter(r => r.id in ANIMAL_NAMES), own = shipped.length - rec.length;
    const licence = (l = '') => /public domain/i.test(l) ? tr('public domain', '公有领域', 'общественное достояние') : l.replace(/ 1\.0$/, '');
    const list = rec.map(r => { const n = ANIMAL_NAMES[r.id]!; return `${tr(n[0], n[1], n[2])}${tr(' (', '（', ' (')}${r.author}${tr(', ', '，', ', ')}${licence(r.licence)}${tr(')', '）', ')')}`; }).join(tr(', ', '、', ', '));
    const recorded = rec.length ? tr(`Recordings from Wikimedia Commons: ${list}. `, `录音取自维基共享资源：${list}。`, `Записи с Wikimedia Commons: ${list}. `) : '';
    return recorded + tr(`The other ${own} sounds are original.`, `其余 ${own} 个音效为原创。`, `Остальные звуки (${own}) — оригинальные.`);
}
