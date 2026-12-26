#!/usr/bin/env python3
"""Gold scan for round 6 (A2: R1/R2; A2b: F1 to F10). Fixed patches on the cr-desk lit-room stops, tabernacle 7-11 and temple 6-10.
Usage: python3 -I scripts/walk-gold-scan.py <dir> [<dir> ...] [--prefix cr-desk] [--overlay <outdir>]
Boxes are fractions of the 1440x900 frame (fixed cameras). Colour is the MEDIAN of a patch (a seam, a boss or a flame's glare does not move it).
Rows, by kind:
  patch    hex, hue (deg), HSV saturation, Rec.709 luma (0-255), luma std, lowest channel, saturation of the brightest 1 %, pale share.
           Targets (ROUND6-PHASEA2-REVIEW section 2): temple furniture hue 38.5-42.0 (within 1.5 of its wall); tabernacle furniture 37.5-42.0; unlit wall sat >= 68 (inner rooms and hekhal 66-80), luma 125-160; furniture sat >= 64,
           luma 140-175; a lit pool's peak sat >= 45 (P3: 50), luma <= 200; unlit temple floor luma 82-104, sat <= 78, no channel under 16.
  ratio    median luma of A over B (lit / shade side of a piece: 1.4-1.8 within 3 cubits of a flame, 1.2-1.45 at 3-8 cubits; ark top / side 0.79-0.86;
           floor at the chest's foot / open floor 0.82-0.90; under a table foot 0.80-0.85).
  profile  a round leg or shaft cut into strips across its width: darker edge / brightest strip (<= 0.80) and where the brightest strip sits (0 = left edge).
  run      F1 (c): along a 1000 px row of unlit wall, (max - min) / mean of 40 px medians, in % (8-15 in the Holy Place and hekhal).
  sheets   F1 (b), (d): std of the mean luma of neighbouring sheets, % of their mean (2-4; inner rooms: under the evenness gate), and the mean luma
           std inside one sheet (>= 2.5 at 2880 px width).
  step     F10: the largest tone step between neighbouring strips down a column of floor, % (<= 8).
  radial   P3-3: floor luma outward from the lampstand's foot; the lit pool must not rise again once it has begun to fall (rise <= 2 %).
  bands    F13 (A2c): the luma of a wall or floor patch split by Gaussian blur radius (sigma, px at 2880 width; the image is blurred with a 300 px margin
           round the patch, then cropped): std of G2-G8, G8-G32, G32-G96, and the 8 px low-pass's range as % of its mean (whole range, and the 0.5 to 99.5
           centile range, which a seam or a corner does not move). Hand-beaten leaf lives in the 2-8 band; energy in 8-32 reads as damp plaster.
           Review targets (its own patch reader; this one reads the A2b frames about 15 % lower in the bands, see the "before" row in the report):
           inner rooms 2-8 >= 1.3, 8-32 <= 0.80, 32-96 <= 0.75, low-pass range <= 6.5 %; Holy Place and hekhal 8-32 <= 1.1; temple floor 8-32 <= 1.0.
  seam     F15 (A2c): a hairline across a face: in 24 px bands, the medians along the band against their own 41 px running median; the deepest dip
           over all bands, across x and across y, % (the mercy seat, one piece of gold, may show none over 1.5 %).
  black    N3 (step 14): the share of the top 40 % of the frame under luma 20, % (0.0 at phone tabernacle 7 and 10 and desk 10). Any prefix.
  rg       P2-2 (step 14): red over green of a floor strip under the veil's hem against the open floor's, % apart (within 5).
  dip      F5: across a recessed panel's frame, the cavity band's depth below the panel's own level, % (10-18), and nothing above the level before."""
import sys, os, colorsys, runpy
from pathlib import Path
from PIL import ImageFilter
import numpy as np
from PIL import Image

W709 = np.array([.2126, .7152, .0722])
P = {
 'tabernacle-07': [
  ('patch', 'wall', (.86, .30, .94, .50)), ('patch', 'wall-lit', (.64, .07, .74, .22)), ('patch', 'wall-pool(A2)', (.58, .30, .74, .55)), ('patch', 'lamp-base', (.46, .66, .53, .72)),
  ('patch', 'lamp-shaft', (.493, .56, .503, .64)), ('black', 'ceiling (top 40 %)'), ('rg', 'floor under the hem / open floor', (.05, .525, .25, .56), (.10, .70, .35, .85)),
  ('patch', 'socket side (warm silver)', (.633, .653, .708, .707)), ('ratio', 'lamp base / shaft (.72-.92)', (.46, .66, .53, .72), (.493, .56, .503, .64)),
  ('radial', 'floor from foot', (.498, .735), -1, (.052, .060, .070, .085, .10, .12, .15, .19, .24)),
 ],
 'tabernacle-08': [
  ('patch', 'table', (.41, .40, .57, .46)), ('patch', 'wall', (.55, .05, .75, .22)),
  ('profile', 'front leg', (.4445, .58, .4565, .64), 5), ('profile', 'right leg', (.577, .48, .590, .57), 5),
  ('ratio', 'floor under table / beside', (.47, .60, .55, .64), (.62, .70, .72, .76)), ('ratio', 'floor at front foot / beside', (.457, .672, .469, .684), (.33, .70, .40, .74)),
  ('run', 'wall row y .18', .18, .08, .4272), ('run', 'wall row toward the veil', .18, .40, .7472),
  ('bands', 'wall', (.05, .05, .60, .30)),
  ('sheets', 'wall sheets', [(.105, .12, .165, .24), (.235, .12, .305, .24), (.340, .12, .410, .24), (.455, .12, .495, .24), (.512, .12, .535, .24), (.580, .12, .612, .24)]),
 ],
 'tabernacle-09': [
  ('patch', 'altar', (.45, .46, .58, .66)), ('patch', 'wall', (.78, .05, .95, .30)), ('rg', 'floor under the hem / open floor', (.05, .67, .25, .71), (.30, .80, .60, .92)),
  ('ratio', 'altar faces lit / shade', (.505, .50, .57, .58), (.445, .50, .48, .60)),
 ],
 'tabernacle-10': [('black', 'ceiling (top 40 %)'), ('patch', 'wall', (.78, .30, .97, .60)), ('patch', 'altar', (.485, .80, .555, .97))],
 'tabernacle-11': [
  ('patch', 'wall', (.05, .05, .28, .30)), ('patch', 'ark top', (.40, .48, .50, .56)), ('patch', 'ark side L', (.34, .60, .42, .74)), ('patch', 'ark side R', (.50, .63, .62, .72)),
  ('ratio', 'ark top / sides', (.40, .48, .50, .56), (.50, .63, .62, .72)),
  ('ratio', 'floor at chest / at 0.8 cubit', (.352, .79, .368, .81), (.285, .79, .32, .83)),
  ('ratio', 'floor at 0.7 cubit / open floor', (.305, .79, .32, .81), (.20, .80, .25, .86)),
  ('dip', 'panel frame (watch)', (.452, .69, .487, .72), 'x'), ('seam', 'mercy seat top', (.509, .499, .540, .514)),
  ('bands', 'wall (review patch)', (.05, .05, .45, .30)), ('patch', 'socket (silver, rear row)', (.613, .397, .679, .433)),
  ('sheets', 'wall sheets', [(.02, .06, .07, .16), (.10, .06, .15, .16), (.18, .06, .23, .16), (.02, .20, .07, .30), (.10, .20, .15, .30), (.18, .20, .23, .30)]),
 ],
 'temple-06': [
  ('patch', 'wall', (.30, .05, .44, .16)), ('patch', 'wall-near', (.86, .35, .95, .50)), ('patch', 'wall-lit(A2)', (.55, .05, .72, .25)),
  ('patch', 'stem', (.636, .50, .646, .58)), ('patch', 'floor-lit', (.40, .80, .60, .95)),
  ('patch', 'base (front stand)', (.70, .90, .78, .94)), ('patch', 'base (third stand)', (.445, .62, .475, .64)),
  ('ratio', 'base front / stem (F12: .72-.90)', (.70, .90, .78, .94), (.636, .50, .646, .58)),
 ],
 'temple-07': [
  ('patch', 'table', (.60, .52, .80, .59)), ('patch', 'wall', (.35, .05, .60, .25)), ('patch', 'apron', (.60, .595, .80, .625)), ('patch', 'arm', (.787, .38, .798, .50)),
  ('patch', 'floor', (.15, .65, .35, .85)),
  ('profile', 'front leg', (.6315, .70, .6505, .80), 5), ('profile', 'table 3 leg', (.4315, .50, .443, .57), 5),
  ('run', 'wall row y .12', .12, .50, .8472),
  ('step', 'floor column x .04-.08', (.04, .37, .08, .52), 38),
  ('bands', 'floor', (.15, .65, .35, .85)), ('bands', 'wall', (.35, .05, .60, .25)),
 ],
 'temple-08': [('patch', 'altar', (.52, .40, .60, .62)), ('patch', 'floor', (.55, .80, .90, .95)), ('patch', 'floor far (F14)', (.15, .62, .40, .72)), ('ratio', 'altar faces', (.52, .40, .60, .62), (.455, .40, .50, .62))],
 'temple-09': [('patch', 'wall', (.05, .05, .25, .35)), ('patch', 'wall-unlit', (.62, .30, .78, .55)), ('patch', 'floor', (.15, .88, .45, .98))],
 'temple-10': [
  ('patch', 'wall', (.80, .15, .95, .45)), ('patch', 'wall L', (.04, .15, .14, .45)), ('patch', 'floor', (.10, .90, .40, .98)), ('patch', 'chest front', (.478, .705, .522, .79)),
  ('ratio', 'floor at chest / open floor', (.457, .792, .466, .808), (.395, .790, .430, .806)),
  ('bands', 'wall L', (.04, .15, .14, .45)),
  ('ratio','floor at sole / open floor', (.283,.815,.296,.824),(.280,.852,.303,.866)),
 ],
}

def hsv(rgb):
    h, s, v = colorsys.rgb_to_hsv(*(float(c) / 255 for c in rgb)); return h * 360, s * 100
def crop(a, b):
    H, Wd = a.shape[:2]; x,y = int(b[0]*Wd),int(b[1]*H)
    return a[y:max(y+1,int(b[3]*H)), x:max(x+1,int(b[2]*Wd))]
def med_luma(a, b):
    return float(np.median(crop(a, b).reshape(-1, 3), axis=0) @ W709)
def strips(a, b, n, axis='x'):
    c = crop(a, b) @ W709
    if axis == 'y': c = c.T
    edges = np.linspace(0, c.shape[1], n + 1).astype(int)
    return [float(np.median(c[:, edges[i]:edges[i+1]])) for i in range(n)]

def gblur(a, s):
    r = int(3 * s + .5); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    p = np.pad(a, ((r, r), (0, 0)), mode='reflect'); a = np.stack([np.convolve(p[:, j], k, 'valid') for j in range(p.shape[1])], 1)
    p = np.pad(a, ((0, 0), (r, r)), mode='reflect'); return np.stack([np.convolve(p[i], k, 'valid') for i in range(p.shape[0])], 0)
def bands(a, b):
    H, Wd = a.shape[:2]; sc = Wd / 2880; x0, y0, x1, y1 = int(b[0]*Wd), int(b[1]*H), int(b[2]*Wd), int(b[3]*H); m = int(300 * sc)
    X0, Y0 = max(x0 - m, 0), max(y0 - m, 0); c = a[Y0:y1 + m, X0:x1 + m] @ W709
    g = {r: gblur(c, r * sc)[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] for r in (2, 8, 32, 96)}; mean = float(g[8].mean())
    lo, hi = np.percentile(g[8], [0.5, 99.5])
    return float((g[2] - g[8]).std()), float((g[8] - g[32]).std()), float((g[32] - g[96]).std()), float(np.ptp(g[8]) / mean * 100), float((hi - lo) / mean * 100), mean

def rows_for(stop, prefix):
    rows = P[stop].copy()
    # These rows are measured from projected surfaces, at either camera.
    rows = [r for r in rows if not (r[1].startswith('socket') or r[1] in
        ('ark top','ark side L','ark side R','ark top / sides','floor at sole / open floor','floor at chest / at 0.8 cubit','floor at chest / open floor','floor at 0.7 cubit / open floor'))]
    if 'phone' in prefix:
        adjusted = {
            ('tabernacle-07','lamp-base'): ((.476,.640,.493,.649),),
            ('tabernacle-07','lamp-shaft'): ((.496,.579,.504,.603),),
            ('tabernacle-07','lamp base / shaft (.72-.92)'): ((.476,.640,.493,.649),(.496,.579,.504,.603)),
            ('temple-06','base (front stand)'): ((.667,.693,.69,.701),),
            ('temple-06','base (third stand)'): ((.406,.609,.415,.613),),
            ('temple-06','base front / stem (F12: .72-.90)'): ((.667,.693,.69,.701),(.698,.626,.706,.640)),
            ('tabernacle-11','wall (review patch)'): ((.375,.09,.44,.19),),
            ('tabernacle-11','mercy seat top'): ((.546,.497,.584,.508),),
            ('temple-10','wall'): ((.36,.50,.425,.56),),
            ('temple-10','floor'): ((.40,.84,.75,.92),),
        }
        rows = [(r[0],r[1],*adjusted[(stop,r[1])]) if (stop,r[1]) in adjusted else r if r[0]=='black' else ('n/a',r[1]) for r in rows]
    return rows

surface_ids = runpy.run_path(str(Path(__file__).with_name('measure-mhp-evenness.py')))['figure_labels']

def navy_pixels(rgb, labels):
    hue,sat,_ = np.asarray(Image.fromarray(rgb.astype(np.uint8)).convert('HSV')).transpose(2,0,1)
    degrees = hue.astype(float)*360/255
    return (labels==15) & (degrees>=205) & (degrees<=240) & (sat>=64)

def socket_box(labels, code):
    """First choose the deepest pure square in this face; never search by brightness."""
    ys,xs = np.nonzero(labels==code)
    if not len(xs): return None
    x,y,r,t = xs.min(),ys.min(),xs.max()+1,ys.max()+1
    face = labels[y:t,x:r]==code
    integral = np.pad(face,((1,0),(1,0))).cumsum(0,dtype=np.int32).cumsum(1,dtype=np.int32)
    for size in (9,7,5,3,2):
        if size>min(face.shape): continue
        sums = integral[size:,size:]-integral[:-size,size:]-integral[size:,:-size]+integral[:-size,:-size]
        rows,cols = np.nonzero(sums==size*size)
        if len(rows):
            k = len(rows)//2
            px,py = x+cols[k],y+rows[k]
            return (px,py,px+size,py+size)
    return None

def surface_rows(stop, prefix, rgb, draw=None):
    if stop not in ('tabernacle-07','tabernacle-10','tabernacle-11','temple-10'): return
    h,w = rgb.shape[:2]
    walk,index = stop.split('-')
    labels = surface_ids(walk,w,h,int(index))
    lum = rgb @ W709
    def result(name,values,limits=None):
        if draw: return
        if not len(values):
            print(f'{stop} {name}: n/a (no registered pixels)')
            return
        med = np.median(values)
        status = '' if limits is None else (' PASS' if limits[0]<=med<=limits[1] else ' FAIL')
        print(f'{stop} {name}: {med:.2f}{status} ({len(values)} samples)')
    def outline(mask,color):
        if draw is not None:
            edge = Image.fromarray(mask.astype(np.uint8)*255).filter(ImageFilter.FIND_EDGES)
            draw.bitmap((0,0),edge,fill=color)
    if stop=='tabernacle-10' or stop=='tabernacle-07' and 'phone' in prefix:
        mask = navy_pixels(rgb,labels)
        outline(mask,'cyan')
        data = lum[mask]
        result('navy ground median',data,(55,75))
        result('ceiling-dark (%)',[100*np.mean(data<.70*np.median(data))] if len(data) else [],(0,.5))
    if stop in ('tabernacle-07','tabernacle-11'):
        for offset in ([0,32] if stop.endswith('11') else [0]):
            patches = {}
            for code,label in [(9,'ledge'),(10,'upper face'),(11,'lower face'),(12,'bottom tarnish'),(13,'joint')]:
                title = ('rear ' if offset else 'long ')+'socket '+label
                box = socket_box(labels,code+offset)
                if box is None:
                    result(title,[])
                    continue
                x,y,r,t = box
                patch = rgb[y:t,x:r].reshape(-1,3)
                luma = patch @ W709
                if draw: draw.rectangle((x,y,r-1,t-1),outline='cyan')
                elif luma.std()>6: print(f'{stop} {title}: n/a (std {luma.std():.1f} > 6)')
                else:
                    med = np.median(patch,axis=0)
                    patches[code]=np.median(luma)
                    print(f'{stop} {title}: hue {hsv(med)[0]:.1f} sat {hsv(med)[1]:.1f} luma {patches[code]:.1f} std {luma.std():.1f} px {box}')
            result(('rear' if offset else 'long')+' socket upper / lower',
                   [patches[10]/patches[11]] if patches.get(11) and 10 in patches else [],(1.18,1.33))
    if stop in ('tabernacle-11','temple-10'):
        wall = lum[labels==3]
        for fig in (1,2):
            recess = labels==48+fig
            near = np.asarray(Image.fromarray(recess.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(7)))>0
            vane = (labels==32+fig)&near
            # Compare only neighbouring recess and vane pixels.
            near_vane = np.asarray(Image.fromarray(vane.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(7)))>0
            recess &= near_vane
            outline(recess,'magenta')
            outline(vane,'cyan')
            r,v = lum[recess],lum[vane]
            result(f'wing recess {fig} (%)',[100*(1-np.median(r)/np.median(v))] if r.size and v.size and np.median(v)>0 else [],(10,18))
            edge = lum[labels==64+fig]
            result(f'wing edge {fig} peak minus wall median',[edge.max()-np.median(wall)] if edge.size and wall.size else [],(-np.inf,12))
        for title,a,b,limits in [('ark top / sides',5,6,(.79,.86)),('floor at sole / open floor',7,8,(.76,.88)),('floor at chest / at 0.8 cubit',19,21,(.82,.90)),('floor at 0.7 cubit / open floor',20,21,None)]:
            if a==7 and walk!='temple': continue
            A,B = lum[labels==a],lum[labels==b]
            outline(labels==a,'yellow')
            outline(labels==b,'orange')
            result(title,[np.median(A)/np.median(B)] if A.size and B.size and np.median(B)>0 else [],limits)

def scan(d, prefix):
    for stop in P:
        rows = rows_for(stop, prefix)
        f = os.path.join(d, f'{prefix}-{stop}.png')
        if not os.path.exists(f): continue
        a = np.asarray(Image.open(f).convert('RGB')).astype(float); H, Wd = a.shape[:2]
        surface_rows(stop,prefix,a)
        for row in rows:
            kind, name = row[0], row[1]; head = f'{stop:14s} {kind:7s} {name:28s}'
            if kind == 'n/a': print(f'{head} (desktop camera only)')
            elif kind == 'patch':
                px = crop(a, row[2]).reshape(-1, 3); m = np.median(px, axis=0); lum = px @ W709; h, s = hsv(m)
                top = px[np.argsort(lum)[-max(1, len(px) // 100):]]; tsat = np.mean([hsv(p)[1] for p in top[:: max(1, len(top) // 200)]])
                mx = px.max(axis=1); sat = np.where(mx > 0, 1 - px.min(axis=1) / np.maximum(mx, 1), 0); pale = float(((lum > 170) & (sat < .30)).mean()) * 100
                print(f'{head} #{int(m[0]):02x}{int(m[1]):02x}{int(m[2]):02x} hue {h:4.1f} sat {s:4.1f} luma {m @ W709:5.1f} std {lum.std():4.1f} min-ch {int(m.min()):3d} top1% sat {tsat:3.0f} pale {pale:4.1f}%')
            elif kind == 'ratio':
                A, B = med_luma(a, row[2]), med_luma(a, row[3]); print(f'{head} {A:5.1f} / {B:5.1f} = {A / B:.3f}')
            elif kind == 'profile':
                s = strips(a, row[2], row[3]); k = int(np.argmax(s)); edge = min(s[0], s[-1])
                print(f'{head} strips {" ".join(f"{v:.0f}" for v in s)}  darker edge / peak {edge / max(s):.2f}  peak at {k / (len(s) - 1):.2f}  brighter edge / darker edge {max(s[0], s[-1]) / edge:.2f}')
            elif kind == 'run':
                y, x0, x1 = row[2:5]; Y = int(y * H); c = a[Y-20:Y+20, int(x0*Wd):int(x1*Wd)] @ W709
                m = [float(np.median(c[:, i:i+40])) for i in range(0, c.shape[1] - 39, 40)]; lo, hi = min(m), max(m)
                print(f'{head} {c.shape[1]} px: {lo:.1f} to {hi:.1f}, run {(hi - lo) / np.mean(m) * 100:.1f} %  (ends {m[0]:.1f} -> {m[-1]:.1f})')
            elif kind == 'sheets':
                means = [float((crop(a, b) @ W709).mean()) for b in row[2]]; ins = [float((crop(a, b) @ W709).std()) for b in row[2]]
                print(f'{head} means {" ".join(f"{v:.1f}" for v in means)}  std {np.std(means) / np.mean(means) * 100:.2f} % of mean  in-sheet std {np.mean(ins):.2f}')
            elif kind == 'step':
                s = strips(a, row[2], row[3], 'y'); st = [abs(s[i+1] - s[i]) / max(s[i], s[i+1]) * 100 for i in range(len(s) - 1)]
                print(f'{head} {min(s):.0f} to {max(s):.0f}, largest step {max(st):.1f} %')
            elif kind == 'radial':
                (cx, cy), sg, rs = row[2], row[3], row[4]
                v = [med_luma(a, (cx + sg * r - .006, cy - .012, cx + sg * r + .006, cy + .012)) for r in rs]; k = int(np.argmax(v))
                rise = max([(max(v[i+1:]) - v[i]) / v[i] * 100 for i in range(k, len(v) - 1)] + [0.0])
                print(f'{head} {" ".join(f"{x:.0f}" for x in v)}  at the foot / peak {v[0] / max(v):.2f}  peak at sample {k}  rise after the peak {rise:.1f} %')
            elif kind == 'bands':
                v = bands(a, row[2]); print(f'{head} 2-8 px {v[0]:.2f}  8-32 px {v[1]:.2f}  32-96 px {v[2]:.2f}  low-pass range {v[3]:.1f} % (centile {v[4]:.1f} %)  mean {v[5]:.1f}')
            elif kind == 'ceiling-dark':
                lum = crop(a,row[2]) @ W709
                pct = 100*np.mean(lum < .70*np.median(lum))
                print(f'{head} {pct:.2f}% (limit 0.5%) {"PASS" if pct <= .5 else "FAIL"}')
            elif kind == 'black':
                top = a[:int(.4 * H)] @ W709; print(f'{head} {float((top < 20).mean()) * 100:.2f} % under luma 20')
            elif kind == 'rg':
                A, B = np.median(crop(a, row[2]).reshape(-1, 3), axis=0), np.median(crop(a, row[3]).reshape(-1, 3), axis=0)
                print(f'{head} {A[0] / A[1]:.3f} against {B[0] / B[1]:.3f}: {(A[0] / A[1] / (B[0] / B[1]) - 1) * 100:+.1f} %')
            elif kind == 'seam':
                c = crop(a, row[2]) @ W709; out = []
                band = max(3, min(round(24*Wd/2880),*c.shape))
                for ax in (0, 1):
                    cc = c if ax == 0 else c.T; best = (0.0, 0)
                    for j in range(0, cc.shape[0] - band + 1, band):   # 24 px bands: a seam slanted by perspective is not smeared away
                        m = np.median(cc[j:j + band], axis=0); k = max(3,round(20*Wd/2880)); run = np.array([np.median(m[max(0, i - k):i + k + 1]) for i in range(len(m))]); dev = (run - m) / run * 100
                        dev = np.minimum(dev, np.maximum(np.roll(dev, 1), np.roll(dev, -1)) + 0.4)   # a single noisy pixel is not a line
                        if dev[2:-2].max() > best[0]: best = (float(dev[2:-2].max()), int(np.argmax(dev[2:-2])) + 2)
                    out.append(best)
                print(f'{head} deepest dip across x {out[0][0]:.1f} % (at px {out[0][1]}), across y {out[1][0]:.1f} % (at px {out[1][1]})')
            elif kind == 'dip':
                s = strips(a, row[2], 24, row[3]); base = float(np.median(s[-8:])) if s[-1] > 0 else 1; lo = min(s)
                print(f'{head} strips {" ".join(f"{v:.0f}" for v in s)}  panel level {base:.1f}  band {lo:.1f}  dip {(1 - lo / base) * 100:.1f} %')

def overlay(d, prefix, out):
    from PIL import ImageDraw
    os.makedirs(out, exist_ok=True)
    for stop in P:
        rows = rows_for(stop, prefix)
        f = os.path.join(d, f'{prefix}-{stop}.png')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGB'); dr = ImageDraw.Draw(im); Wd, H = im.size
        surface_rows(stop,prefix,np.asarray(im),dr)
        def box(b, lab, col=(0, 255, 255)):
            dr.rectangle([b[0]*Wd, b[1]*H, b[2]*Wd, b[3]*H], outline=col); dr.text((b[0]*Wd + 2, b[1]*H - 11), lab, fill=col)
        for row in rows:
            if row[0] in ('patch', 'profile', 'step', 'dip', 'bands', 'seam', 'rg', 'ceiling-dark'): box(row[2], row[1])
            if row[0] in ('ratio', 'rg'): box(row[3], 'B', (255, 160, 0))
            if row[0] == 'ratio': box(row[2], row[1] + ' A', (255, 255, 0))
            elif row[0] == 'run': dr.line([row[3]*Wd, row[2]*H, row[4]*Wd, row[2]*H], fill=(255, 0, 255), width=2)
            elif row[0] == 'sheets':
                for i, b in enumerate(row[2]): box(b, f's{i+1}', (0, 255, 0))
            elif row[0] == 'radial':
                for r in row[4]: box((row[2][0] + row[3]*r - .006, row[2][1] - .012, row[2][0] + row[3]*r + .006, row[2][1] + .012), '', (255, 0, 0))
        im.thumbnail((1440,1440))
        im.save(os.path.join(out, f'{prefix}-{stop}-patches.jpg'), quality=85)

if __name__ == '__main__':
    args = sys.argv[1:]
    prefix = 'cr-desk'; ov = None
    if '--prefix' in args: i = args.index('--prefix'); prefix = args[i+1]; del args[i:i+2]
    if '--overlay' in args: i = args.index('--overlay'); ov = args[i+1]; del args[i:i+2]
    for d in args:
        print('==', d); scan(d, prefix)
        if ov: overlay(d, prefix, ov)
