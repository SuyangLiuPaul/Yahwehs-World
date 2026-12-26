#!/usr/bin/env python3
"""Look sheets for round 6 phase B4b (cleaned cherub meshes). Debug / QA only, not product code.
Usage: python3 -I scripts/walk-look-b4b.py <walks-r6 dir>     (the folder that holds phaseB3, phaseB4a, phaseB4b)
Writes into <walks-r6>/phaseB4b/look/:
  oracle-cherubim-1to1-{wk,cr}.png, cover-pair-1to1-{wk,cr}.png   B1 | B2 | B3 | B4a | B4b, 1:1 crops of the desk frames
  b4a-vs-b4b-<view>-{wk,cr}.png     views: oracle-front, cover-front, cover-top, oracle-top, cover-side-tab, cover-side-temple, oracle-side
  b3-vs-b4b-{oracle-front,cover-side-tab}-{wk,cr}.png
  side-profiles-b4b.png, oracle-front-top-side-b4b.png, cover-pair-front-top-side-b4b.png
Missing inputs are skipped and listed."""
import sys, os
from PIL import Image, ImageDraw
R = sys.argv[1]; OUT = os.path.join(R, 'phaseB4b', 'look'); os.makedirs(OUT, exist_ok=True)
ORC = (480, 340, 1480, 1490); COV = (1000, 500, 1900, 1050)
def load(p, box=None, scale=1.0):
    if not os.path.exists(p): print('missing', p); return None
    im = Image.open(p).convert('RGB')
    if box: im = im.crop(box)
    if scale != 1: im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    return im
def sheet(panels, labels, path, gap=12):
    pairs = [(p, l) for p, l in zip(panels, labels) if p is not None]
    if not pairs: return
    h = max(p.height for p, _ in pairs); w = sum(p.width for p, _ in pairs) + gap * (len(pairs) - 1)
    c = Image.new('RGB', (w, h + 34), (24, 24, 28)); d = ImageDraw.Draw(c); x = 0
    for p, l in pairs:
        c.paste(p, (x, 34)); d.text((x + 8, 10), l, fill=(255, 255, 255)); x += p.width + gap
    c.save(path); print('wrote', path)
ph = lambda n, f: os.path.join(R, n, f)
P = ('phaseB1', 'phaseB2', 'phaseB3', 'phaseB4a', 'phaseB4b'); L = ['B1', 'B2', 'B3', 'B4a', 'B4b']
for e in ('wk', 'cr'):
    sheet([load(ph(p, f'{e}-desk-temple-10.png'), ORC) for p in P], L, os.path.join(OUT, f'oracle-cherubim-1to1-{e}.png'))
    sheet([load(ph(p, f'{e}-desk-tabernacle-11.png'), COV) for p in P], L, os.path.join(OUT, f'cover-pair-1to1-{e}.png'))
    views = {
        'oracle-front': (f'{e}-desk-temple-10.png', ORC), 'cover-front': (f'{e}-desk-tabernacle-11.png', COV),
        'cover-top': (f'topdown/{e}-desk-topdown-tabernacle-11.png', None), 'oracle-top': (f'topdown/{e}-desk-topdown-temple-10.png', None),
        'cover-side-tab': (f'topdown/{e}-desk-cover-side-tabernacle-11.png', None), 'cover-side-temple': (f'topdown/{e}-desk-cover-side-temple-10.png', None),
        'oracle-side': (f'topdown/{e}-desk-oracle-side-temple-10.png', None)}
    for v, (f, box) in views.items():
        sheet([load(ph(p, f), box) for p in ('phaseB4a', 'phaseB4b')], ['B4a', 'B4b'], os.path.join(OUT, f'b4a-vs-b4b-{v}-{e}.png'))
    for v in ('oracle-front', 'cover-side-tab'):
        f, box = views[v]
        sheet([load(ph(p, f), box) for p in ('phaseB3', 'phaseB4b')], ['B3', 'B4b'], os.path.join(OUT, f'b3-vs-b4b-{v}-{e}.png'))
sheet([load(ph('phaseB4b', f'topdown/wk-desk-{k}.png'), None, .5) for k in ('cover-side-tabernacle-11', 'cover-side-temple-10', 'oracle-side-temple-10')],
      ['cover-side tabernacle 11', 'cover-side temple 10', 'oracle-side temple 10'], os.path.join(OUT, 'side-profiles-b4b.png'))
b = 'phaseB4b'
sheet([load(ph(b, 'wk-desk-tabernacle-11.png'), COV), load(ph(b, 'topdown/wk-desk-topdown-tabernacle-11.png'), None, .5), load(ph(b, 'topdown/wk-desk-cover-side-tabernacle-11.png'), None, .5)],
      ['cover pair front (wk-desk 1:1)', 'top (half)', 'side (half)'], os.path.join(OUT, 'cover-pair-front-top-side-b4b.png'))
sheet([load(ph(b, 'wk-desk-temple-10.png'), ORC), load(ph(b, 'topdown/wk-desk-topdown-temple-10.png'), None, .5), load(ph(b, 'topdown/wk-desk-oracle-side-temple-10.png'), None, .5)],
      ['oracle front (wk-desk 1:1)', 'top (half)', 'side (half)'], os.path.join(OUT, 'oracle-front-top-side-b4b.png'))
