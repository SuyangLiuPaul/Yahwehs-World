"""Chart-wise smoothing of a bake's interior light atlas.   python3 -I tools/bake/smooth.py <workdir> [sigma_texels]

OpenImageDenoise cannot clean a chart that is a dozen texels wide (the cedar hall's column flats are 16-texel strips):
it takes the strip edges for features and leaves the path-tracing speckle, which reads on the trunks as dark blotches.
Bounce light in a room is smooth over 10 cm, so each chart of the interior set is blurred on its own (never across a
chart edge, so nothing bleeds between surfaces), in linear light, sigma 2 texels (about 10 cm at 20 texels/m). Contact
detail lives in the AO atlas and the sun's visibility in alpha: neither is touched. Runs once per bake (manifest
`smoothed`), so re-encoding an existing bake does not blur it twice.
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
work = Path(sys.argv[1])
sigma = float(sys.argv[2]) if len(sys.argv) > 2 else 2.0
man = json.loads((work / 'manifest.json').read_text())
info = json.loads((work / 'bake.json').read_text())
src = work / 'light-int.png'
if man.get('smoothed') or not src.exists() or not info.get('chartsInt'):
    sys.exit(0)

r = int(np.ceil(sigma * 2.5))
k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2).astype(np.float32)
k /= k.sum()


def blur(a):
    """Separable Gaussian with edge replication, a: (h, w, 3)."""
    p = np.pad(a, ((r, r), (0, 0), (0, 0)), mode='edge')
    a = sum(p[i:i + a.shape[0]] * k[i] for i in range(2 * r + 1))
    p = np.pad(a, ((0, 0), (r, r), (0, 0)), mode='edge')
    return sum(p[:, i:i + a.shape[1]] * k[i] for i in range(2 * r + 1))


img = np.asarray(Image.open(src)).copy()
lin = (img[..., :3].astype(np.float32) / 255.0) ** 3          # cube-root encoded; the scale is a constant factor
H, W = lin.shape[:2]
n = 0
for c in info['chartsInt']:
    x0, y0 = max(0, c['x']), max(0, c['y'])
    x1, y1 = min(W, c['x'] + c['w']), min(H, c['y'] + c['h'])
    if x1 - x0 < 2 or y1 - y0 < 2:
        continue
    lin[y0:y1, x0:x1] = blur(lin[y0:y1, x0:x1])
    n += 1
img[..., :3] = np.clip(np.round(np.cbrt(lin) * 255.0), 0, 255).astype(np.uint8)
Image.fromarray(img).save(src)
man['smoothed'] = sigma
(work / 'manifest.json').write_text(json.dumps(man, indent=1))
print(f'smooth: {n} interior charts, sigma {sigma} texels')
