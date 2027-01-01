export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] { const n = document.createElement(tag); n.className = className; if (text) n.textContent = text; return n; }
export function button(text: string, run: () => void, className = '') { const b = el('button', className, text); b.type = 'button'; b.addEventListener('click', run); return b; }
export function link(text: string, href: string, className = '') { const a = el('a', className, text); a.href = href; return a; }
/** An original 24 px stroke icon from icons.css (a CSS mask: it takes currentColor). */
export function ico(name: string) { const i = el('i', `ico i-${name}`); i.setAttribute('aria-hidden', 'true'); return i; }
/** A labelled button in the cream-and-wood set: kind is '', 'go', 'wood', 'gold' or 'quiet'. A label is one line and never wraps. */
export function gbtn(kind: string, icon: string, text: string, run: () => void, extra = '', iconAfter = false) {
    const b = el('button', `g-btn${kind ? ` g-btn--${kind}` : ''}${extra ? ` ${extra}` : ''}`);
    b.type = 'button';
    const label = el('span', '', text);
    if (icon && !iconAfter) b.append(ico(icon));
    b.append(label);
    if (icon && iconAfter) b.append(ico(icon));
    b.addEventListener('click', run);
    return b;
}
/** A 44 px icon-only button; the label is both aria-label and title. */
export function ibtn(icon: string, text: string, run: () => void, extra = '') {
    const b = el('button', `g-icon${extra ? ` ${extra}` : ''}`);
    b.type = 'button';
    b.setAttribute('aria-label', text);
    b.title = text;
    b.append(ico(icon));
    b.addEventListener('click', run);
    return b;
}
/** A game's name cut short in the bar takes a second line, and a third under large text: asked again whenever its size changes (on being shown, a late font, larger text). */
export function fitName(bar: HTMLElement) {
    const name = bar.querySelector('.g-sign b'); if (!name || typeof ResizeObserver !== 'function') return;
    new ResizeObserver(() => {
        if (name.scrollWidth > name.clientWidth) name.classList.add('two');
        if (name.classList.contains('two') && name.scrollHeight > name.clientHeight + parseFloat(getComputedStyle(name).fontSize) / 2) name.classList.add('three');   // large text
    }).observe(name);
}
