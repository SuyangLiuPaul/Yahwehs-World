#!/usr/bin/env python3
"""Reads the pairs written by scripts/walk-lamp-off.mjs and prints the lamp-off A/B numbers (also to <dir>/lamp-off.txt, or lamp-off-masked.txt).
Usage: python3 -I scripts/walk-lamp-off.py <dir> [--mask]
Veil boxes are fractions of the desk frame (fixed cameras). Pass: max per-channel difference <= 1/255 on the veil (stops with a veil box) and
over the whole image (the Most Holy Place stops). Any other stop given to the .mjs is printed whole-image, for diagnosis, without a verdict.
Exits 1 when a veil or a Most Holy Place stop fails."""
import sys, os, glob, re
import numpy as np
from PIL import Image
# boxes on the cloth only: clear of the incense altar, its horns, rings and poles and the censer on it (gold and embers in the lit room, which the
# lamps do light). temple 9's box runs behind the incense wisps (lit smoke that also drifts between two shots): the plain run reads them
# (2 to 8 / 255 in a column 0.012 of the frame wide), and --mask hides them in both shots to show that nothing else in the box moves.
VEIL = {'tabernacle-09': [(.02, .04, .22, .40)], 'tabernacle-10': [(.28, .20, .72, .68)], 'temple-08': [(.27, .04, .40, .32)], 'temple-09': [(.41, .20, .59, .73)]}
MHP = ('tabernacle-11', 'temple-10')
d = sys.argv[1]; tag = 'm' if '--mask' in sys.argv else ''
lines = []; bad = 0
def say(s):
    print(s); lines.append(s)
say(f"lamp term on / off, same page and pose (WALK_ENV.lampN = 0){' with the incense wisps hidden in both shots' if tag else ''}; pass = max |diff| <= 1/255")
for on in sorted(glob.glob(os.path.join(d, f'*-on{tag}-*.png'))):
    m = re.match(rf'(.+)-on{tag}-(.+)\.png$', os.path.basename(on)); eng, stop = m.group(1), m.group(2)
    off = os.path.join(d, f'{eng}-off{tag}-{stop}.png')
    if not os.path.exists(off): continue
    a = np.asarray(Image.open(on).convert('RGB')).astype(np.int16); b = np.asarray(Image.open(off).convert('RGB')).astype(np.int16)
    H, W = a.shape[:2]; diff = np.abs(a - b)
    luma = lambda x: x @ np.array([.2126, .7152, .0722])
    if stop in VEIL and eng.endswith('desk'):
        ra = []; mx = 0
        for x0, y0, x1, y1 in VEIL[stop]:
            X0, Y0, X1, Y1 = int(x0*W), int(y0*H), int(x1*W), int(y1*H)
            for j in range(3):
                for i in range(3):
                    sl = (slice(Y0 + (Y1-Y0)*j//3, Y0 + (Y1-Y0)*(j+1)//3), slice(X0 + (X1-X0)*i//3, X0 + (X1-X0)*(i+1)//3))
                    ra.append(luma(a[sl]).mean() / max(luma(b[sl]).mean(), 1e-6))
            mx = max(mx, int(diff[Y0:Y1, X0:X1].max()))
        ok = mx <= 1; bad += not ok
        say(f'{eng} {stop} veil ({len(VEIL[stop])} box{"es" if len(VEIL[stop]) > 1 else ""}): block ratio on/off {min(ra):.4f} to {max(ra):.4f}  max |diff| {mx}/255  whole image max {int(diff.max())}/255 ({(diff.max(axis=2) > 1).mean()*100:.2f} % of pixels over 1)  {"PASS" if ok else "FAIL"}')
    elif stop in MHP:
        mx = int(diff.max()); ok = mx <= 1; bad += not ok
        say(f'{eng} {stop} whole image: max |diff| {mx}/255  mean {diff.mean():.4f}  frame max luma on {luma(a).max():.0f}  {"PASS" if ok else "FAIL"}')
    else:
        say(f'{eng} {stop} whole image (no verdict): max |diff| {int(diff.max())}/255  mean {diff.mean():.3f}  pixels over 1: {(diff.max(axis=2) > 1).mean()*100:.2f} %  mean luma on {luma(a).mean():.1f} off {luma(b).mean():.1f}')
open(os.path.join(d, 'lamp-off-masked.txt' if tag else 'lamp-off.txt'), 'w').write('\n'.join(lines) + '\n')
sys.exit(1 if bad else 0)
