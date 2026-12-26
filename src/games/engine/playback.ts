import type { ReplayEntry } from '../core/contracts.ts';
/** Owns the full save while a time-lapse renders prefixes. Natural end and Skip share one completion. */
export class ReplayPlayback {
    private full: ReplayEntry[] | undefined;
    private done: (() => void) | undefined;
    start(replay: ReplayEntry[], done: () => void) { this.full = replay; this.done = done; }
    finish(restore: (replay: ReplayEntry[]) => void) {
        const replay = this.full, done = this.done;
        this.full = undefined; this.done = undefined;
        if (!replay) return;
        restore(replay);
        done?.();
    }
}
