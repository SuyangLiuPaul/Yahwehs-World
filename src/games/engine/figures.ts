import type { Box } from '../core/contracts.ts';
/** Hand-built box models (LOOK-SPEC §3, ported from the reference renderer). Authored in cubits; people are 4 cubits tall. */
type Spec = { L: number; H: number; W: number; leg: number; key: string; lw?: number; legKey?: string; neck?: number[]; head: number[]; headY?: number; headIn?: number; headKey?: string; extra?: Box[] };
function quad(o: Spec): { boxes: Box[]; head: number } {
    const { L, H, W, leg, key } = o, lw = o.lw ?? Math.max(.3, W * .28), b: Box[] = [], x0 = -L / 2, z0 = -W / 2, lk = o.legKey ?? key;
    b.push([x0, leg, z0, L, H - leg, W, key]);
    for (const lx of [x0, x0 + L - lw]) for (const lz of [z0, z0 + W - lw]) b.push([lx, 0, lz, lw, leg, lw, lk]);
    const [hl, hh, hw] = o.head as [number, number, number], hy = o.headY ?? H - hh * .55;
    if (o.neck) b.push([x0 - o.neck[0]! * .2, H - .4, -o.neck[2]! / 2, o.neck[0]!, o.neck[1]!, o.neck[2]!, key]);
    const head = b.length;
    b.push([x0 - hl + (o.headIn ?? .2), hy, -hw / 2, hl, hh, hw, o.headKey ?? key]);
    for (const e of o.extra ?? []) b.push(e);
    return { boxes: b, head };
}
const SPECS: Record<string, () => { boxes: Box[]; head: number }> = {
    sheep: () => quad({ L: 2.2, H: 1.7, W: 1.2, leg: .55, key: 'wool', legKey: 'face', head: [.7, .7, .7], headKey: 'face' }),
    goat: () => quad({ L: 2.2, H: 1.7, W: .9, leg: .8, key: 'goat', head: [.7, .7, .6], extra: [[-1.6, 1.9, -.3, .25, .5, .2, 'face'], [-1.6, 1.9, .1, .25, .5, .2, 'face']] }),
    ass: () => quad({ L: 3, H: 2.6, W: 1, leg: 1.2, key: 'ass', head: [1, .9, .7], headY: 2.3, extra: [[-1.9, 3.2, -.3, .25, .7, .2, 'ass'], [-1.9, 3.2, .1, .25, .7, .2, 'ass'], [1.5, 1.4, -.1, .2, 1, .2, 'face']] }),
    ox: () => quad({ L: 4.4, H: 3.2, W: 1.7, leg: 1.2, key: 'ox', head: [1.2, 1.2, 1.2], headY: 2.2, extra: [[-3, 3.3, -1, .3, .3, .5, 'wool'], [-3, 3.3, .5, .3, .3, .5, 'wool'], [2.2, 1.6, -.1, .2, 1.4, .2, 'post']] }),
    horse: () => quad({ L: 4.2, H: 3.4, W: 1.2, leg: 1.7, key: 'horse', neck: [1, 1.6, .8], head: [1.3, .9, .7], headY: 4.3, extra: [[-2.1, 3.4, -.15, 1.1, 1.8, .3, 'post'], [2.1, 1.6, -.15, .25, 1.7, .3, 'post']] }),
    camel: () => quad({ L: 5, H: 4.2, W: 1.5, leg: 2.2, key: 'camel', neck: [.9, 2.4, .8], head: [1.4, .9, .8], headY: 6.1, extra: [[-.6, 4.2, -.6, 2, 1.1, 1.2, 'camel']] }),
    elephant: () => quad({ L: 7, H: 6.5, W: 3.4, leg: 2.4, lw: 1.2, key: 'eleph', legKey: 'eleph@-1', head: [2.4, 3.2, 3], headY: 3.6, headIn: .4, extra: [[-6.2, .6, -.5, 1, 3.4, 1, 'eleph'], [-4.5, 3.5, -2.9, .6, 2.9, 1.5, 'wolf'], [-4.5, 3.5, 1.4, .6, 2.9, 1.5, 'wolf'], [-6.4, 2.8, -1.1, 1.3, .35, .35, 'wool'], [-6.4, 2.8, .75, 1.3, .35, .35, 'wool'], [-7.3, 1.0, -.3, .7, 3.4, .6, 'eleph'], [-7.0, .9, -.3, .4, .3, .6, 'gopherDark'], [-3.4, 6.1, -1.6, 6.6, .45, 3.2, 'eleph@1'], [-3.4, 2.5, -1.75, 6.6, .9, 3.5, 'eleph@-1']] }),  /* B4R1 N-P2-10: a trunk hanging to the knee. B4R3 item 17 (R2-P3-4): the ears are plates in the darker grey of the palette (the wolf's), standing 1.4 out from each side of the head, so the head reads apart from the body */
    giraffe: () => quad({ L: 4.6, H: 6, W: 1.4, leg: 3.6, key: 'giraffe', neck: [.9, 4.6, .9], head: [1.5, .9, .8], headY: 10.3, extra: [[-.9, 4.2, -.72, 1.2, 1, 1.44, 'spot'], [.8, 4.6, -.72, 1, 1, 1.44, 'spot'], [-2.4, 7.2, -.47, .98, 1, .94, 'spot'], [-2.4, 9, -.47, .98, .7, .94, 'spot']] }),
    wolf: () => quad({ L: 2.6, H: 1.7, W: .8, leg: .8, key: 'wolf', head: [.9, .7, .6], extra: [[1.3, 1.2, -.1, .9, .3, .2, 'wolf']] }),
    swine: () => quad({ L: 2.2, H: 1.4, W: 1, leg: .45, key: 'swine', head: [.7, .8, .8] }),
};
export const ANIMAL_KINDS = ['sheep', 'goat', 'ass', 'ox', 'horse', 'camel', 'elephant', 'giraffe', 'wolf', 'swine', 'dove', 'raven', 'bird'] as const;
export type AnimalKind = typeof ANIMAL_KINDS[number];
const BIRD_KEY: Record<string, string> = { dove: 'wool', doveleaf: 'wool', raven: 'charcoal', bird: 'hide' };
/** Turn a box list by `q` quarter turns about the origin (front stays +z at q = 0). */
export function turn(bs: Box[], q: number): Box[] {
    q = ((q % 4) + 4) % 4;
    return q ? bs.map(([x, y, z, w, h, d, k]) => q === 1 ? [-z - d, y, x, d, h, w, k] : q === 2 ? [-x - w, y, -z - d, w, h, d, k] : [z, y, -x - w, d, h, w, k]) : bs;
}
/** Idle pose bits: 1 = head turned / dropped / arm up / step, 2 = tail, ear, trunk or head sway. Level of detail by zoom. */
export function animalBoxes(kind: string, pose = 0, far = false, close = false): Box[] {
    if (kind in BIRD_KEY) { const k = BIRD_KEY[kind]!, y = pose & 1 ? .3 : 0; const bird: Box[] = [[-.4, y, -.25, .8, .5, .5, k], [-.6, y + .4, -.2, .4, .4, .4, k]];
        // the dove of Gen 8:11 carries the olive leaf in her beak, and her wings are two flat boxes so she reads as a bird in flight
        if (kind === 'doveleaf') bird.push([-1.15, y + .45, -.1, .55, .08, .2, 'leaf'], [-.95, y + .53, -.08, .3, .1, .16, 'leafL'], [-.3, y + .5, -.9, .7, .12, .65, 'wool'], [-.3, y + .5, .25, .7, .12, .65, 'wool']);
        return bird; }
    const m = SPECS[kind]?.() ?? SPECS.sheep!();
    let b = m.boxes.map(x => [...x] as Box);
    const head = b[m.head]!;
    if (pose & 1 && !['elephant', 'giraffe', 'wolf'].includes(kind)) head[1] -= head[4] * (kind === 'horse' || kind === 'camel' ? .9 : .7);
    if (pose & 2) { const last = b[b.length - 1]!; if (kind === 'elephant') b[6]![0] += .35; else if (kind === 'giraffe') head[0] -= .3; else last[1] += .3; }
    /* Close to, a beast needs a face or it is a box on legs: an eye on each side of the head and a darker muzzle at the front of it.
       (2026-12-27, with the people: Paul asked that the animals pass the same test — would a stranger name it?) */
    if (close && !far) {
        const h = head, e = Math.max(.14, h[5] * .16), lid = Math.max(.12, h[4] * .13);
        const ey = h[1] + h[4] * .55, ex = h[0] + h[3] * .12;
        b.push([ex, ey, h[2] - e * .4, e * 1.2, lid, e * .6, 'charcoal'], [ex, ey, h[2] + h[5] - e * .2, e * 1.2, lid, e * .6, 'charcoal']);
        b.push([h[0] - .08, h[1] + h[4] * .12, h[2] + h[5] * .22, Math.max(.18, h[3] * .18), h[4] * .34, h[5] * .56, 'face']);
    }
    if (far) b = [b[0]!, head];
    return b;
}
export interface PersonOpts { beard?: boolean; staff?: boolean; carry?: boolean; load?: 'beam' | 'none'; cloth?: string; work?: boolean; pose?: number; priest?: boolean; grey?: boolean; q?: number }
/** How large a person is drawn on the screen, in CSS pixels, at each step of detail. `personBoxes` takes that size, not the zoom:
 *  a figure is as legible as the pixels it has, and the same zoom gives it a different number of them on a phone and on a desktop. */
export const PERSON_FAR = 20, PERSON_NEAR = 46;
/** A person, drawn so that a stranger would say "a man" (LOOK-SPEC §3.1).
 *
 *  2026-12-27, Paul on his iPhone at the ark's first quest: "穿帮了 这是人吗" — is that a man? 2026-12-28, after two picture passes, still no.
 *  What the crops at the screen's own pixels showed, and what each line below answers:
 *    - the whole figure was one tan lump, because the skin was on the legs, the arms AND a head a third of its height. The robe now has
 *      sleeves, the skin is kept for the face, the hands and the shins, and the head with its hair is a quarter of the man, not a third.
 *    - the brightest, largest shape on him was a pale cube of cloth on top: that is the "cylinder head on a brown block" the owner saw.
 *      The crown is dark hair now, with a beard framing a lit face between them, and the headcloth is a band and a tail, not a cube.
 *    - the arms were slabs welded to the body. There is a cubit-tenth of air between each arm and the torso, so two arms can be counted.
 *    - the beam lay across the chest and climbed to the head, because in this view anything running along x or z runs diagonally up the
 *      screen. The load is a staircase along (+x, -z), which is the screen's own horizontal: it lies flat on the shoulder and never
 *      touches the head.
 *  Exactly four cubits from sole to crown at every step, as the checks assert; the load is carried above that. */
export function personBoxes(robe: string, o: PersonOpts = {}, px = 60): Box[] {
    const pose = o.pose ?? 0, cloth = o.cloth ?? 'linen';
    /* Far off a person is seven boxes: two legs with daylight between them, a body wider at the shoulder than at the feet, an arm clear
       of each side, and a dark head over a lighter face. Under about twenty pixels nothing finer than that survives the downsample. */
    if (px < PERSON_FAR) return [[-.46, 0, -.26, .38, 1.1, .52, 'hide'], [.08, 0, -.26, .38, 1.1, .52, 'hide'],
        [-.58, 1.05, -.4, 1.16, 1.8, .8, robe], [-.84, 1.35, -.24, .26, 1.25, .48, 'skin'], [.58, 1.35, -.24, .26, 1.25, .48, 'skin'],
        [-.4, 2.78, -.4, .8, .92, .8, 'skin'], [-.46, 3.48, -.46, .92, .52, .92, o.grey ? 'hairWhite' : 'face']];
    const walk = (pose & 1) === 1, near = px >= PERSON_NEAR;
    const hair = o.grey ? 'hairWhite' : 'face';          // Noah and the elders are grey; the rest are dark-haired
    const sleeve = o.priest ? 'linen' : `${robe}@-1`;    // the arm's own shade of the robe, so a sleeve is not a flat patch of it
    const front = walk ? .34 : .12, back = walk ? -.34 : -.12;   // in mid stride one foot is forward and one behind
    /* THE BODY IS BUILT FACING THE CAMERA, and turned backwards by the man's own quarter so that the turn outside this function puts it
       back. Everything below hangs on that. In this view one cubit of +x and one cubit of +z pull opposite ways across the screen and the
       same way up it, so a limb set out to one side only — an arm at -x, two legs apart in x — is squarely BEHIND the body at two of the
       four quarter turns: the man loses an arm, and his legs close into one post. That is what the owner was looking at. The head is the
       one part that still turns with him, because a head is a near cube and its face has to be on the side he faces. */
    const inv = (4 - ((((o.q ?? 0) % 4) + 4) % 4)) % 4;
    const body: Box[] = [], b: Box[] = [];
    // the ground tells the eye where a person stands: without it they seem to float, or to sink into a pile of timber
    body.push([-.58, .012, -.56, .92, .02, .84, 'goatHair']);   // the palette is full at sixty-four keys, so the shadow takes the dark goat grey
    /* Legs, set apart across the screen — one left and a little nearer, one right and a little further — and bare below the tunic: skin
       against a dark hem is what tells the eye they are legs at all. */
    body.push([-.44, .17, front + .02, .32, .95, .40, 'skin'], [.12, .17, back - .34, .32, .95, .40, 'skin']);
    body.push([-.48, 0, front - .06, .40, .17, .56, 'hide'], [.08, 0, back - .42, .40, .17, .56, 'hide']);          // sandals
    body.push([-.48, 0, front - .06, .40, .05, .56, 'charcoal'], [.08, 0, back - .42, .40, .05, .56, 'charcoal']);  // a thin dark sole, not a boot
    /* The robe: a hem flared wider than the hips, the skirt, a sash, and a chest wider again, so the silhouette narrows at the waist.
       The hem takes the robe's own darker step, so the skirt above it is not one flat colour a quarter of the man high. */
    body.push([-.60, 1.00, -.48, 1.20, .28, .92, `${robe}@-1`]);
    body.push([-.52, 1.28, -.40, 1.04, .74, .78, robe]);
    body.push([-.54, 2.02, -.42, 1.08, .14, .82, o.priest ? 'scarlet' : 'hide']);           // the sash
    body.push([-.56, 2.16, -.44, 1.12, .62, .86, o.priest ? 'linen' : robe]);               // chest and shoulders
    /* Arms, set out along the screen's own horizontal with a tenth of a cubit of air between each and the body — two texels of the dark
       outline the shader draws round a figure, which is what makes two arms countable instead of one block. */
    const up = (o.work && walk) || o.carry;
    const armL = (y: number, h: number, k: string): Box => [-.96, y, .42, .26, h, .50, k];
    const armR = (y: number, h: number, k: string): Box => [.70, y, -.92, .26, h, .50, k];
    const hauling = !!o.carry && o.load !== 'none';
    /* A man under a log does not stand with an arm out sideways. The near arm goes up the way a man steadies a load: the upper arm down
       the side of the chest, the forearm up beside the log and clear of it in x, and the hand on TOP of the round with a line of knuckle
       down its near face — skin against wood, so you can see what holds it. The far arm hangs at his side. Neither arm enters the log's
       own volume. Before this the near arm stood out sideways with the forearm hanging and the hand in the air beside the load, which is
       what the owner read, twice, as a man standing in front of a log rather than carrying one (2026-12-28). */
    if (hauling) {
        body.push([-.78, 2.30, .40, .26, .48, .46, sleeve], [-.74, 1.46, .52, .24, .84, .40, 'skin'], [-.72, 1.26, .56, .22, .22, .34, 'skin@1']);
        body.push([.58, 1.90, -.30, .26, .74, .44, sleeve], [.88, 2.24, -.30, .24, .94, .40, 'skin'],
            [.50, 3.02, -.50, .32, .30, .40, 'skin@1'], [.82, 2.82, -.50, .09, .28, .40, 'skin']);   // the hand over the top, fingers down the near face
    } else {
        body.push(armL(2.18, .52, sleeve), armL(1.44, .74, 'skin'), armL(1.24, .20, 'skin@1'));   // the far arm hangs: sleeve, forearm, and a hand lit off the wrist
        if (!up) body.push(armR(2.18, .52, sleeve), armR(1.44, .74, 'skin'), armR(1.24, .20, 'skin@1'));
        else body.push(armR(2.22, .42, sleeve), armR(2.64, .30, 'skin'), [.64, 2.60, -.90, .32, .22, .48, 'skin']);   // or comes up, hand open
    }
    /* The adze at the top of its swing: a haft in the raised hand and the iron on the end of it. The iron alone, up beside the ear, read
       as a second small head (2026-12-28). */
    if (o.work && walk) body.push([.74, 2.72, -.96, .12, .62, .12, 'trunk'], [.56, 3.30, -.84, .46, .18, .36, 'iron']);
    if (o.staff) body.push([.98, 0, -1.14, .16, 4.4, .16, 'trunk']);
    body.push([-.15, 2.72, -.13, .30, .26, .28, 'skin']);                   // the neck, clear of the shoulders so the head is not sunk into them
    if (near) body.push([-.14, .17, front, .04, .95, .44, 'skin@-2'], [.10, .17, back - .32, .04, .95, .44, 'skin@-2'],   // the inner side of each leg
        [-.48, .12, front - .06, .40, .05, .56, 'hide@1'], [.08, .12, back - .42, .40, .05, .56, 'hide@1']);              // the sandal strap
    /* The load lies FRONT TO BACK over the near shoulder: along the depth axis, so on the screen it runs from low in front of his chest
       up to high behind his shoulder, its underside on the top of the shoulder, its near half drawn over the body because it is nearer
       the camera than the chest. Laid level across both shoulders instead it stood behind the man as a bar either side of him, which
       read as two arms held out and not as a log at all (the owner, twice: 2026-12-27 and 2026-12-28). It stops short of the face: the
       near end is a body's breadth below the chin, and the far end is behind the shoulder, not over the head. */
    if (o.carry && o.load !== 'none') {
        const step = .40, d = .36, sh = 2.66;   // the underside bedded on the top of the near shoulder
        for (let i = 0; i <= 5; i++) {
            const z = -2.05 + i * step;   // it runs the way the camera looks, over the shoulder beside his head, not across both of them
            body.push([.46, sh, z, d, d, d, i === 0 ? 'gopher' : i % 2 ? 'trunk' : 'beam']);
            body.push([.46, sh + d - .06, z, d, .06, d, 'log']);   // the lit top of the round, so it is a log and not a bar
        }
    }
    /* The head. A lit face, with dark hair over the crown and down the back of it and a beard along the jaw: three tones is what a face
       needs to be a face at twenty pixels. The hair does not come round the cheeks — it did, and it ate the face. Four cubits at the
       crown exactly, as every check asserts. This part alone turns with the man. */
    b.push([-.33, 2.94, -.30, .66, .62, .64, 'skin']);                   // the face and the head
    b.push([-.36, 3.48, -.34, .72, .52, .64, o.priest || o.grey ? cloth : hair]);         // the crown, to four cubits
    b.push([-.36, 3.08, -.36, .72, .44, .14, hair]);                     // the hair down the back of the head
    if (o.priest || o.grey) b.push([-.37, 3.42, -.35, .74, .12, .66, `${cloth}@-1`], [-.29, 3.00, -.42, .58, .60, .10, cloth]);   // a band, and the cloth falling behind
    b.push(o.beard || o.grey
        ? [-.27, 2.94, .28, .54, .36, .10, o.grey ? 'hairWhite' : hair]                   // a beard along the jaw
        : [-.25, 2.98, .30, .50, .08, .06, hair]);                                        // or a clean-shaven jaw line
    if (near) {
        /* A face at arm's length: two eyes in the dark the animals' are drawn in, and a nose between them (2026-12-28, judged on crops
           at the device's own pixels). */
        b.push([-.26, 3.28, .33, .18, .13, .04, 'charcoal'], [.08, 3.28, .33, .18, .13, .04, 'charcoal']);   // two eyes
        b.push([-.06, 3.14, .34, .12, .15, .03, 'skin@-2']);                              // the nose between them
        if (!(o.beard || o.grey)) b.push([-.19, 3.00, .34, .38, .06, .03, 'hide']);       // a mouth line
    }
    b.push(...turn(body, inv));
    return b;
}
export const ROBES = ['robeBlue', 'robeRed', 'robeGreen', 'robeOchre', 'robeGrey'];
