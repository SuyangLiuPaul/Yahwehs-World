"""Half-size copies of a bake's atlases: a plain 2x2 mean per channel, alpha not used as a weight (the alpha of a light
atlas is the sun's visibility, not coverage).   python3 -I tools/bake/half.py <workdir>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
work = Path(sys.argv[1])
for name in ('light', 'ao', 'ground', 'ground-ao', 'light-int', 'ao-int'):
    src = work / f'{name}.png'
    if not src.exists():
        continue
    a = np.asarray(Image.open(src)).astype(np.uint16)
    h, w = a.shape[0] // 2, a.shape[1] // 2
    a = a[:h * 2, :w * 2]
    m = (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2] + 2) // 4
    Image.fromarray(m.astype(np.uint8)).save(work / f'{name}-half.png')
