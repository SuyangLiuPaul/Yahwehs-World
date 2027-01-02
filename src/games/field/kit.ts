import type { Words } from '../core/contracts.ts';
import type { Look } from '../engine/look.ts';
import type { SoundId } from '../engine/audio.ts';
import type { FieldScene, P3, Subject } from './scene.ts';
export interface Ref { b: number; c: number; v: number }
/** Something a finger can take hold of, or (tap) press. `at` is its middle. */
export interface Piece { id: string; at: P3; r: number; name: Words; tap?: boolean }
export interface Target { id: string; at: P3; r: number; name: Words }
/** A plaque standing in the picture: a name, a number. It is never a button. */
export interface Tag { id: string; at: P3; text: string; colour?: string; strong?: boolean }
export interface Hint { piece?: string; target?: string; press?: P3; /** the hand shows the stage's own doing */ own?: boolean }
/** How the finger moved since the last word of it. `angle` is where it stands about the middle of the thing (0 right, a quarter turn = down), `turned`
 *  how far it went round since, `path` how far it went (1 = the thing's own radius), `ms` how long it has been held. */
export interface Stroke { ground: [number, number]; angle: number; turned: number; path: number; ms: number }
/** A doing that is not carrying: to lead a person along a road, to rub, to hold on, to swing round and let go, to pull a thing its own way. A touch or a key does a part of it too (`once`). */
export interface Own {
    id: string; kind: 'lead' | 'rub' | 'hold' | 'swing' | 'pull'; name: Words; at: P3; r: number;
    /** lead: the ringed place ahead */ goal?: P3;
    /** the ring fills from 0 to 1 */ full?: number; /** the finger may be put down anywhere so many cubits round it (flakes lying over the whole ground) */ about?: number;
    /** swing: the middle of the arc in which to let go, half its width, and whether the stone is in it now */ letGo?: number; wide?: number; ready?: boolean;
    begin?(): void; move?(s: Stroke): void; end?(s: Stroke): void; once(): void;
    /** the way the hand shows it, in the picture */ trace?(): P3[];
}
/** One stage while it is being played. All of its state is in `state()`; the picture is drawn from it. */
export interface Run {
    begin(): void;
    subject(): Subject;
    pieces(): Piece[]; targets(piece: string): Target[]; tags(): Tag[];
    /** Why this thing is not to be taken now; nothing when it may. */
    refuse?(piece: string): Words | undefined;
    lift?(piece: string): void; back?(piece: string): void;
    /** A goal the line speaks of while nothing is in hand yet: it is ringed in the picture, and touching the ring does the move. */
    mark?(): { piece: string; target: string } | undefined;
    drop(piece: string, target: string): void;
    tap?(piece: string): void;
    task(): Words; count(): { n: number; of: number };
    hint(): Hint | undefined;
    /** The verse of the part now being played, where a stage has more than one. */ ref?(): Ref;
    own?(): Own | undefined;
    state(): unknown;
    dispose?(): void;
}
export interface Kit {
    scene: FieldScene;
    say(words: Words, kind?: 'ok' | 'no'): void;
    sound(id: SoundId | 'horn', rate?: number): void;
    /** Something changed: write the line, the count and the save again. */
    changed(): void;
    done(): void;
    wait(ms: number): Promise<void>;
    /** False once the player has left this stage: a walk that ends later must not touch the next one. */
    alive(): boolean;
}
export interface StageDef {
    id: string; title: Words; ref: Ref; strong?: Words;
    /** What the player will do, said before the stage opens. */ lead: Words;
    /** Verses to read together before the question. */ reading?: Ref[];
    says: Words; finds?: Words; likely: Words; ours: Words;
    make(kit: Kit, saved?: unknown): Run;
}
export interface GameSpec {
    id: 'joseph' | 'ruth' | 'david' | 'jonah' | 'nehemiah' | 'daniel' | 'elijah' | 'manna' | 'esther' | 'voyage' | 'sower' | 'samaritan' | 'gideon' | 'lost' | 'rebekah' | 'loaves' | 'passover' | 'builder'; title: Words; book: string; /** where the cards come from more than one book: its English name by number */ books?: Readonly<Record<number, string>>; chapter: Words; intro: Words; how: Words;
    look: Look; coast: [number, number, number, number]; stages: StageDef[];
    title_(kit: Kit): Subject;
    finish: { title: Words; line: Words; ref: Ref; draw(kit: Kit): Subject };
}
export const W = (en: string, zh: string, ru: string): Words => ({ en, zh, ru });
/** Where the foot of a name plaque stands: over its person, but never half under the verse. `roof` is the verse's lower edge, and its wooden rod reaches a little below; one whose person is
 *  himself well behind the verse is left where it is, out of sight with him. */
export const plaqueFoot = (y: number, high: number, roof: number) => y > roof - 12 && y - high < roof + 7 ? roof + 7 + high : y;
