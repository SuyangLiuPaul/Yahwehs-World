/** The stop the tour stands at, told by tour-player.ts and asked by ui/ask.ts: a tap on the very thing that stop shows is answered even
 *  when a solid stands before it. Null on the way to a stop, and when the visitor walks alone. */
export const shown: { at: () => { stop: import('./tour.ts').Stop; cubit: number } | null } = { at: () => null };
