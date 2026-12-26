/** An idle scene has no RAF. Ambient work occurs at 8 Hz and stops when hidden or motion is reduced. */
export function ambient(render: (tick: number) => void, reduced: () => boolean) {
    let timer: ReturnType<typeof setInterval> | undefined, tick = 0;
    const sync = () => { clearInterval(timer); timer = undefined; if (!document.hidden && !reduced())
        timer = setInterval(() => render(++tick), 125); };
    document.addEventListener('visibilitychange', sync);
    sync();
    return { sync, dispose() { clearInterval(timer); document.removeEventListener('visibilitychange', sync); } };
}
