// The Russian tables for a walk page's static markup are fetched only for a Russian reader (at start, or when the language is changed).
import { applyStatic, fullLocale, onLocale } from '../../locale.ts';

export function ruStatic(page: () => Promise<unknown>) {
    let loading: Promise<unknown> | undefined;
    const want = () => {
        if (fullLocale() !== 'ru') return;
        loading ??= Promise.all([import('./common.ts'), page()]).then(() => applyStatic(), () => { loading = undefined; });
    };
    want();
    onLocale(want);
}
