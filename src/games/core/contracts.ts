/** P1 frozen contract, 2026-11-25. Engine/core/ui: P1; data/<id> and games/<id>: game owner; cards/takes: content owner. */
export type GameId = 'ark' | 'tabernacle' | 'temple';
export type Edition = 'bsb-yhwh' | 'cuvs-yhwh' | 'cuvs-yhwh-tr' | 'rst-yhwh';
export interface Words {
    en: string;
    zh: string;
    ru: string;
}
export type Vec2 = [
    number,
    number
];
export type Rect = [
    number,
    number,
    number,
    number
];
/** All games: cubits, +x east, +z south, +y up. Origins and placements are numeric, never walk-relative. */
export interface WorldFrame {
    origin: [
        number,
        number,
        number
    ];
    bounds: Rect;
    placements: Record<string, [
        number,
        number,
        number
    ]>;
}
export interface Zone {
    rect: Rect;
    y?: Vec2;
    label: Words;
}
/** x,y,z,w,h,d,palette key. Half-open boxes; figures use 1/8-cubit coordinates converted at author time. */
export type Box = [
    number,
    number,
    number,
    number,
    number,
    number,
    string
];
export interface PartBase {
    id: string;
    footprint: Vec2;
    snap: 1 | 0.5;
    rotations: 0 | 2 | 4;
    instanced: boolean;
    palette: string[];
    tri: number;
}
export type PartDef = PartBase & ({
    boxes: Box[];
    builder?: never;
} | {
    boxes?: never;
    builder: string;
});
export interface Reference {
    b: number;
    c: number;
    v: Vec2;
    role: 'card' | 'chip' | 'next';
}
export interface Take {
    text: string;
    slot: string;
    value: number | string;
    occurrence?: number;
    /** Position of this take in the quest's table (same in every edition); keys a take for counting and order. */
    id?: string;
    /** Index into Quest.refs of the verse this take is in. Absent means the first ref (the card). Multi-card quests carry takes on `next` refs. */
    ref?: number;
}
export interface ResolvedTake extends Take {
    start: number;
    end: number;
}
export interface Card {
    ref: Reference;
    text: string;
    takes: ResolvedTake[];
}
export type Cards = Record<string, Record<Edition, Card[]>>;
export type Mechanic = 'measure' | 'place' | 'count' | 'order' | 'gather' | 'orient' | 'choose' | 'watch';
export interface Expect {
    dims?: Record<string, number>;
    count?: number;
    /** Count that comes from chips and is added without a take (tabernacle posts). */
    auto?: number;
    zone?: string;
    order?: string[];
    facing?: number;
    pick?: string;
    set?: string[];
    cover?: {
        faces: 'outer' | 'inner' | 'top';
        pct: 100;
    };
}
export interface Quest {
    id: string;
    mech: Mechanic;
    part: string;
    title: Words;
    prompt: Words;
    refs: Reference[];
    takes: Record<Edition, Take[]>;
    expect: Expect;
    /** Where a thing that is set in its place stands before the player moves it: the place the scene draws it, so the arrows, a finger and the
     *  picture all begin at the same point. Left out, it is the middle of the quest's zone (Step B, 2026-12-27). */
    start?: { x?: number; y?: number; z?: number };
    /** "Your choice" / "the game fixes this" notes, one Words per note (CONTENT.md). Empty when the text is not silent. */
    interp: Words[];
    cam: {
        target: Vec2;
        zoom: 1 | 2 | 3 | 4 | 6 | 8;
        yaw: number;
    };
    /** One drawn wall line, repeated by count; rooms are never 24 hand placements. */
    rooms?: {
        line: [
            Vec2,
            Vec2
        ];
        count: number;
        decks: number[];
    };
    /** No input. Auto-advance; skip always available; reduced motion uses stills with Next. */
    watch?: {
        ms: number;
        stills: number;
    };
    /** Set on the last quest of a stage: the stage's named moment (CONTENT.md, M2). */
    moment?: Moment;
}
export type Moment = 'scale' | 'pitch' | 'daylight' | 'parade' | 'hush' | 'bow' | 'overflow' | 'bars' | 'colour' | 'lamps' | 'court' | 'silence' | 'offsets' | 'gold' | 'pillars' | 'oxen' | 'procession';
export interface Stage {
    id: string;
    title: Words;
    /** Learn sheet text, from CONTENT.md. */
    learn?: Words;
    quests: Quest[];
}
export interface GameDef {
    id: GameId;
    title: Words;
    world: WorldFrame;
    zones: Record<string, Zone>;
    parts: PartDef[];
    stages: Stage[];
    /** Text-only final card refs (tabernacle 40:34, temple 8:10–11). Built into cards.final. */
    final?: Reference[];
}
export interface Choice {
    dims?: Record<string, number>;
    x?: number;
    y?: number;
    z?: number;
    rot?: number;
    count?: number;
    order?: string[];
    facing?: number;
    pick?: string;
    set?: string[];
    cells?: string[];
    /** Take keys already counted (count quests sum distinct takes). */
    taken?: string[];
    slots?: Record<string, string | number>;
}
export interface Settings {
    sound: boolean;
    assist: boolean;
    motion: 'auto' | 'reduced' | 'full';
    grid: boolean;
}
export interface ReplayEntry {
    quest: string;
    choice: Choice;
}
export interface Progress {
    replay: ReplayEntry[];
    hints: number;
    cardsRead: string[];
    playMs: number;
    finishedAt?: number;
    /** When this run was begun with "Start again" (ms); absent in a first run. The later run wins over a longer replay of an earlier one. */
    run?: number;
}
export interface Save {
    v: 1;
    settings: Settings;
    games: Partial<Record<GameId, Progress>>;
    achievements: Record<string, number>;
}
export type Effect = {
    type: 'preview' | 'settle' | 'save' | 'camera' | 'sound' | 'reveal';
    id?: string;
};
export interface State {
    phase: 'title' | 'playing' | 'reveal' | 'finished';
    at: number;
    choice: Choice;
    undo: Choice[];
    misses: number;
    hinted: boolean;
    progress: Progress;
}
export type Intent = {
    type: 'start' | 'undo' | 'check' | 'hint' | 'next' | 'read';
} | {
    type: 'choose';
    choice: Choice;
} | {
    type: 'take';
    take: Take;
    slot: string;
};
