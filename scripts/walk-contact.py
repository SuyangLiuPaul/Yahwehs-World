#!/usr/bin/env python3
"""Contact sheets for a round 6 capture folder: one JPEG per walk and engine set, stops in order, labelled.
Usage: python3 -I scripts/walk-contact.py <dir> [<other dir>]   writes <dir>/contact-<set>-<walk>.jpg
With a second directory the sheet pairs each stop: <other> (before) on the left, <dir> (after) on the right."""
import sys, os
from PIL import Image, ImageDraw
# Round 6 A2: --sheets <outdir> --pick tabernacle:7-11,temple:6-10 writes one sheet per walk, set and the picked stops into <outdir> (the A2 review sheets).
args = sys.argv[1:]
def opt(k):
    if k in args:
        i = args.index(k); v = args[i + 1]; del args[i:i + 2]; return v
    return None
outdir = opt('--sheets'); pick = opt('--pick')
d = args[0]; other = args[1] if len(args) > 1 else None
WALKS = {'tabernacle': 12, 'temple': 13, 'ark': 15, 'palace': 13, 'nehemiah': 14, 'herod': 18, 'ezekiel': 18}
STOPS = None
if pick:
    STOPS = {}
    for part in pick.split(','):
        w, r = part.split(':'); a, b = r.split('-'); STOPS[w] = range(int(a), int(b) + 1)
    WALKS = {w: WALKS[w] for w in STOPS}
if outdir: os.makedirs(outdir, exist_ok=True)
for s in ('cr-desk', 'wk-desk', 'cr-phone', 'wk-phone'):
    phone = 'phone' in s
    tw = (220 if STOPS else 150) if phone else (480 if STOPS else 320); th = round(tw * (812 / 375 if phone else 900 / 1440))
    for w, n in WALKS.items():
        files = [(i, os.path.join(d, f'{s}-{w}-{i:02d}.png')) for i in (STOPS[w] if STOPS else range(n))]
        files = [(i, f) for i, f in files if os.path.exists(f)]
        if not files: continue
        per = 2 if other else 1
        cols = (5 if phone else 2) if STOPS else (8 if phone else 4) // per
        rows = (len(files) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * per * tw, rows * (th + 14)), '#111a22'); dr = ImageDraw.Draw(sheet)
        for k, (i, f) in enumerate(files):
            x, y = (k % cols) * per * tw, (k // cols) * (th + 14)
            if other:
                o = os.path.join(other, os.path.basename(f))
                if os.path.exists(o):
                    im = Image.open(o).convert('RGB'); im.thumbnail((tw, th)); sheet.paste(im, (x, y + 14))
                x += tw
            im = Image.open(f).convert('RGB'); im.thumbnail((tw, th)); sheet.paste(im, (x, y + 14))
            dr.text((x - (tw if other else 0) + 3, y + 1), f'{w} {i:02d}' + (' before | after' if other else ''), fill='white')
        out = os.path.join(outdir or d, f'contact-{s}-{w}{"-vs-base" if other else ""}.jpg')
        sheet.save(out, quality=82)
        print(out)
