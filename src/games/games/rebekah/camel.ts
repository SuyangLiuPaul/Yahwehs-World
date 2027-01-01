import type { Box } from '../../core/contracts.ts';
import { at } from '../../field/land.ts';

// Work along the spine, with paired legs either side of it. Turn the whole skeleton
// at a bend, including the tack, rather than sliding a side view up the road.
export function camel(coat: number, angle = 0, step = 0, fold = 0, sip = 0, packed = true): Box[] {
    const b: Box[] = [], c = Math.cos(angle), s = Math.sin(angle);
    const fur = ['camel','logEnd','gopher'][coat % 3]!, cloth = ['robeRed','robeBlue','purple'][coat % 3]!;
    const block = (u: number, v: number, y: number, w: number, h: number, k: string) => {
        const [x,z] = at(u*c - v*s,u*s + v*c);
        b.push([x-w/2,y,z-w/2,w,h,w,k]);
    };
    // The foreknees come down first. The hindquarters stay high until the second fold.
    const fore = Math.min(1, fold), rear = Math.max(0, fold-1);
    const belly = (u: number) => 1.84 - 1.48 * (rear + (fore-rear) * Math.max(0,Math.min(1,(u+1.18)/2.36)));
    for (const end of [-1,1]) for (const side of [-1,1]) {
        const f = end === 1 ? fore : rear, stride = step ? (step === 1 ? .32 : -.32)*side : 0;
        const u = 1.12*end + side*.14, v = .46*side, y = belly(u);
        const knee = u + end*(.14 + .38*f) + stride*.47, kh = .16 + .83*(1-f);
        block(u,v,kh+.05,.45,y+.55-kh,fur);
        block(knee,v,kh,.34,.37,fur+'@-1');
        block(knee*.6+u*.4,v,kh+.12,.35,.35,fur);
        if (f) {
            for (let j=0;j<5;j++) block(knee-end*j*.24,v,.04,.3,.26,j===4?'face':fur);
        } else {
            block(u+stride,v,.13,.22,1.04,fur);
            block(u+stride+.06,v,.01,.35,.21,'face');
        }
    }
    for (let j=-3;j<=3;j++) {
        const u=j*.39, a=Math.abs(j), y=belly(u);
        block(u,0,y,1.35-a*.08,1.39-a*.08,fur);
        if (packed) block(u,0,y+1.12-a*.04,1.06-a*.08,.36,cloth);
        // A single rounded peak extending above the low panniers.
        block(u-.12,0,y+1.34-a*.04,.93-a*.11,1.03-a*a*.10,fur);
    }
    if (packed) for (const side of [-1,1]) {
        for (let i=-2;i<=2;i++) {
            const u=i*.36, y=belly(u);
            block(u,.77*side,y+.52,.53,.81,cloth);
            block(u,.85*side,y+.72,.49,.14,i%2?'hay':'linen');
            block(u,.8*side,y+1.23,.51,.46,'tentB');
            if (Math.abs(i)===1) block(u,.91*side,y+.46,.23,1.32,'hide');
        }
    }
    block(-1.63,0,belly(-1.2)+.08,.22,1,fur);
    block(-1.66,0,belly(-1.2)-.18,.24,.4,'horse');
    // Sweep the neck forward and down. The lip reaches the water before the head rises.
    const base = belly(1.2), head = base+2.9, low = 1.36;
    for (let j=0;j<10;j++) {
        const t=j/9, u=1.25+1.24*t+.22*Math.sin(Math.PI*t);
        block(u,0,base+.57+2.19*t*t+(low-head)*sip*t,.72-.28*t,.77-.16*t,fur);
    }
    const y=head+(low-head)*sip;
    block(2.52,0,y-.2,.73,.79,fur);
    block(2.98,0,y-.23,.57,.58,fur+'@1');
    block(3.21,0,y-.29,.39,.29,'hide');
    block(3.05,0,y-.32,.44,.1,'face');
    block(2.86,0,y-.23,.59,.13,cloth);
    for (const side of [-1,1]) {
        block(2.26,.25*side,y+.41,.21,.39,fur);
        block(2.62,.38*side,y+.13,.17,.19,'charcoal');
        block(3.17,.26*side,y+.09,.12,.11,'face');
        block(2.4,.34*side,y-.32,.17,.24,cloth);
    }
    return b;
}
