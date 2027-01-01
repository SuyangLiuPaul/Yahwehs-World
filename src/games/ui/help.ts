import { activities } from '../../gallery/activities.ts';
import { t } from '../../locale.ts';
import { button } from './dom.ts';
import { label } from './strings.ts';

export function gameHelp(replay: () => void) {
    const help = button('?', replay, 'g-icon g-plate g-help');
    help.dataset.k = 'help';
    help.setAttribute('aria-label', label('how'));
    return help;
}

export function gameIntro(id: string) {
    const card = activities.find(a => a.kind === 'games' && a.id === id);
    return card ? t(card.line[0], card.line[1], card.line[2]) : '';
}
