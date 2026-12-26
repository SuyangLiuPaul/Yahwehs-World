#!/usr/bin/env python3
"""Draws the meshes scripts/walk-mesh-preview.mjs wrote: front, side, back and top, orthographic, flat clay shading, into <dir>/<name>.png.
Form and proportion only (no material, no room). Usage: python3 -I scripts/walk-mesh-preview.py <dir> [size]"""
import json, sys, os, glob
import numpy as np
from PIL import Image

def render(P, T, view, size):
    r, u, d = (np.array(v, float) for v in view); X, Y, Z = P @ r, P @ u, P @ d
    s = size * .94 / max(np.ptp(X), np.ptp(Y)); cx, cy = (X.max() + X.min()) / 2, (Y.max() + Y.min()) / 2
    px, py = (X - cx) * s + size / 2, size / 2 - (Y - cy) * s
    zb = np.full((size, size), -1e9); img = np.full((size, size), 255.0)
    N = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    L = d * .75 + u * .5 + r * .4; L /= np.linalg.norm(L); sh = np.abs(N @ L) * .78 + .2
    for t in range(len(T)):
        a, b, c = T[t]; xs, ys, zs = px[[a, b, c]], py[[a, b, c]], Z[[a, b, c]]
        x0, x1 = int(max(xs.min(), 0)), int(min(xs.max() + 1, size - 1)); y0, y1 = int(max(ys.min(), 0)), int(min(ys.max() + 1, size - 1))
        if x1 < x0 or y1 < y0: continue
        den = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
        if abs(den) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        w0 = ((ys[1] - ys[2]) * (gx - xs[2]) + (xs[2] - xs[1]) * (gy - ys[2])) / den; w1 = ((ys[2] - ys[0]) * (gx - xs[2]) + (xs[0] - xs[2]) * (gy - ys[2])) / den; w2 = 1 - w0 - w1
        m = (w0 >= 0) & (w1 >= 0) & (w2 >= 0); z = w0 * zs[0] + w1 * zs[1] + w2 * zs[2]
        sub = zb[y0:y1 + 1, x0:x1 + 1]; m &= z > sub; sub[m] = z[m]; img[y0:y1 + 1, x0:x1 + 1][m] = sh[t] * 235
    return Image.fromarray(img.astype(np.uint8)), float(((zb > -1e8).sum()))

VIEWS = {'front': ((0, 0, -1), (0, 1, 0), (1, 0, 0)), 'side': ((1, 0, 0), (0, 1, 0), (0, 0, 1)), 'back': ((0, 0, 1), (0, 1, 0), (-1, 0, 0)), 'top': ((1, 0, 0), (0, 0, -1), (0, 1, 0))}
d = sys.argv[1]; size = int(sys.argv[2]) if len(sys.argv) > 2 else 640
for f in sorted(glob.glob(os.path.join(d, '*.json'))):
    j = json.load(open(f)); P = np.array(j['p'], float).reshape(-1, 3); T = np.array(j['i']).reshape(-1, 3)
    ims = [render(P, T, v, size)[0] for v in VIEWS.values()]
    sheet = Image.new('L', (size * len(ims), size), 255)
    for k, im in enumerate(ims): sheet.paste(im, (k * size, 0))
    out = f[:-5] + '.png'; sheet.save(out); print(out, 'front, side, back, top')
