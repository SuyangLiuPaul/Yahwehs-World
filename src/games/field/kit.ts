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
export interface Hint { piece?: string; target?: string; press?: P3 }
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
    state(): unknown;
    dispose?(): void;
}
export interface Kit {
    scene: FieldScene;
    say(words: Words, kind?: 'ok' | 'no'): void;
    sound(id: SoundId, rate?: number): void;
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
    says: Words; likely: Words; ours: Words;
    make(kit: Kit, saved?: unknown): Run;
}
export interface GameSpec {
    id: 'joseph' | 'ruth'; title: Words; book: string; chapter: Words; intro: Words; how: Words;
    look: Look; coast: [number, number, number, number]; stages: StageDef[];
    title_(kit: Kit): Subject;
    finish: { title: Words; line: Words; ref: Ref; draw(kit: Kit): Subject };
}
export const W = (en: string, zh: string, ru: string): Words => ({ en, zh, ru });
