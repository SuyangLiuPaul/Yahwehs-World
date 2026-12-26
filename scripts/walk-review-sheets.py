"""Before/after contact sheets for the walks' fixed review set (spec 2026-11-22 §6): one sheet per walk and device,
before left, after right, one view per row. QA only.

    python3 -I scripts/walk-review-sheets.py SHOTS_ROOT [walk ...]
    AFTER=after2 SHEETS=sheets2 python3 -I scripts/walk-review-sheets.py SHOTS_ROOT …   (a later round's captures)

SHOTS_ROOT holds before/ and after/ (scripts/capture-walk-review.mjs); sheets go to SHOTS_ROOT/sheets/.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(sys.argv[1])
walks = sys.argv[2:] or ['tabernacle', 'ark']
import os
AFTER = os.environ.get('AFTER', 'after')
out = root / os.environ.get('SHEETS', 'sheets')
out.mkdir(exist_ok=True)
for walk in walks:
    for device in ('phone', 'ipad-p', 'ipad-l', 'mac'):
        names = sorted(p.name for p in (root / AFTER).glob(f'{device}-{walk}-*-clean*.png'))
        if not names:
            continue
        tw = 300 if device in ('phone', 'ipad-p') else 480
        first = Image.open(root / AFTER / names[0])
        th = round(tw * first.height / first.width)
        sheet = Image.new('RGB', (tw * 2 + 20, (th + 22) * len(names)), '#101418')
        d = ImageDraw.Draw(sheet)
        for i, n in enumerate(names):
            for j, side in enumerate(('before', AFTER)):
                p = root / side / n
                if not p.exists() and side == 'before':
                    # the RC's Nehemiah had no states: its files carry no -building/-dedication, and N-C is -nostate
                    alt = n.replace('-building', '').replace('-dedication', '')
                    p = root / side / alt
                    if not p.exists():
                        p = root / side / alt.replace('-N-C-', '-N-C-nostate-')
                if p.exists():
                    im = Image.open(p).convert('RGB').resize((tw, th))
                    sheet.paste(im, (j * (tw + 20), i * (th + 22) + 20))
            d.text((4, i * (th + 22) + 4), f'{n}   (before | after)', fill='#e8e0d0')
        sheet.save(out / f'{walk}-{device}.jpg', quality=88)
        print(out / f'{walk}-{device}.jpg', len(names))
