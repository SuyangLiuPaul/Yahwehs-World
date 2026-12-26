"""A no-GPU look at a source mesh: matte grey clay, orthographic, front / three-quarter / side / back, smooth vertex normals (numpy splatting).

    python3 -I preview.py <mesh.glb|obj> <out.png> [--flat]     (the trellis venv's python)

For checking a cleaned body by eye next to the raw one; the lead's look sheets still use tripo-cherub/render/render.py. --flat shades by face
normals instead, which shows faceting that smooth normals hide.
"""
import sys
import numpy as np, trimesh
from PIL import Image

def render(v, f, vn, yaw, W=520, Hh=760, flat=False):
    c, s = np.cos(yaw), np.sin(yaw)
    R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])     # turn about the vertical (Z) axis; the nose looks toward -Y at yaw 0
    p = v @ R.T; n = vn @ R.T
    tri = p[f]
    fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-30)
    img = np.zeros((Hh, W, 3), np.float32); zbuf = np.full((Hh, W), np.inf, np.float32)
    # camera on -Y looking +Y; screen x = p.x, screen y = p.z
    sc = Hh * 0.92; ox = W / 2; oy = Hh * 0.96
    bary = np.array([[1/3, 1/3, 1/3], [.7, .15, .15], [.15, .7, .15], [.15, .15, .7], [.5, .5, 0], [0, .5, .5], [.5, 0, .5]])
    for b in bary:
        pts = (tri * b[None, :, None]).sum(1)
        nn = fn if flat else (n[f] * b[None, :, None]).sum(1)
        nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-30)
        vis = fn[:, 1] < 0.15
        x = (ox + pts[:, 0] * sc).astype(int); y = (oy - pts[:, 2] * sc).astype(int); d = pts[:, 1]
        light = np.clip(nn @ np.array([-0.4, -0.7, 0.55]) , 0, 1) * 0.8 + np.clip(nn @ np.array([0.7, -0.4, 0.2]), 0, 1) * 0.35 + 0.12
        for dx in (0, 1):
            for dy in (0, 1):
                xi = np.clip(x + dx, 0, W - 1); yi = np.clip(y + dy, 0, Hh - 1)
                o = np.argsort(-d)         # far first, so near overwrites
                ok = vis[o]
                xs, ys, ds, ls = xi[o][ok], yi[o][ok], d[o][ok], light[o][ok]
                nearer = ds < zbuf[ys, xs]
                zbuf[ys[nearer], xs[nearer]] = ds[nearer]
                img[ys[nearer], xs[nearer]] = ls[nearer, None] * np.array([0.78, 0.76, 0.72])
    return (np.clip(img, 0, 1) * 255).astype(np.uint8)

def main():
    m = trimesh.load(sys.argv[1], force='mesh', process=False)
    v = np.asarray(m.vertices, float); f = np.asarray(m.faces)
    if v[:, 2].max() - v[:, 2].min() > 1.5 or v[:, 2].min() < -.01 or '--normalise' in sys.argv:
        lo = v.min(0); H = v[:, 2].max() - lo[2]; v = (v - [(lo[0] + v[:, 0].max()) / 2, (lo[1] + v[:, 1].max()) / 2, lo[2]]) / H
    vn = np.asarray(m.vertex_normals)
    tiles = [render(v, f, vn, np.radians(a), flat='--flat' in sys.argv) for a in (0, 40, 90, 180)]
    Image.fromarray(np.concatenate(tiles, axis=1)).save(sys.argv[2])

if __name__ == '__main__':
    main()
