#!/usr/bin/env python3
"""Solomon's throne lion (1 Kgs 10:19-20), sculpted as a distance field in numpy and meshed by marching cubes. Our own work: no scan, no model, no AI.

    python3 tools/sculpt/lion.py <out.json>                writes the mesh (tools/sculpt/pack.mjs turns it into public/models/walks-b/lion.glb)
    python3 tools/sculpt/lion.py --preview <out.png>       five views, shaded, for looking at while the form is worked on

An Iron Age Levantine lion as cast gold: standing square, head up and forward, mouth a little open, a ruff round the face and a mane in rows of
pointed locks, heavy forequarters, the tail hanging to a tuft. Faces +z, feet on y = 0, 1 unit high at the crown. Half is modelled, x mirrored."""
import sys, json
import numpy as np

def ell(p, c, r, rx=0.0):
    q = p - np.array(c, np.float32)
    if rx:
        s, k = np.sin(rx), np.cos(rx); q = np.stack([q[..., 0], k * q[..., 1] + s * q[..., 2], -s * q[..., 1] + k * q[..., 2]], -1)
    r = np.array(r, np.float32); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cone(p, a, b, ra, rb):
    a, b = np.array(a, np.float32), np.array(b, np.float32); ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def box(p, c, h, r):
    q = np.abs(p - np.array(c, np.float32)) - np.array(h, np.float32) + r
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def lion(P):
    p = P.copy(); p[..., 0] = np.abs(p[..., 0]); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    # trunk
    d = ell(p, (0, .575, .20), (.150, .185, .215))
    d = smin(d, ell(p, (0, .585, -.10), (.122, .140, .300)), .10)
    d = smin(d, ell(p, (0, .600, -.385), (.128, .150, .180)), .09)
    d = smin(d, ell(p, (.105, .55, .235), (.060, .160, .105), .15), .045)          # shoulder blade
    d = smin(d, ell(p, (.088, .50, -.405), (.072, .165, .130), -.25), .045)        # haunch
    d += .006 * ss(.0, .012, .012 - np.abs(y - .47 - .25 * (z + .1) ** 2)) * ss(.02, .10, z + .26) * ss(.02, .1, .10 - z) # the flank's fold
    ribs = np.sin((z + .35 * y) * 2 * np.pi / .052) * ss(.03, .10, z + .22) * ss(.02, .08, .12 - z) * ss(.46, .52, y) * ss(.0, .06, .665 - y)
    d -= .0032 * ribs
    # forelegs
    leg = cone(p, (.108, .47, .25), (.106, .255, .238), .074, .044)
    leg = smin(leg, cone(p, (.106, .255, .238), (.106, .075, .245), .048, .037), .06)
    leg = smin(leg, ell(p, (.106, .262, .250), (.045, .040, .044)), .05)           # knee
    leg = np.minimum(leg, 9)
    # hind legs
    h = cone(p, (.092, .47, -.40), (.108, .335, -.345), .092, .064)
    h = smin(h, cone(p, (.108, .335, -.345), (.104, .205, -.478), .062, .037), .06)
    h = smin(h, cone(p, (.104, .205, -.478), (.106, .070, -.440), .037, .034), .04)
    h = smin(h, ell(p, (.104, .212, -.492), (.026, .034, .026)), .035)              # hock
    def paw(cz):
        q = ell(p, (.108, .045, cz), (.058, .050, .078))
        for i, tx in enumerate((-.040, -.014, .014, .040)):
            tz = cz + .062 - (.012 if i in (0, 3) else 0)
            q = smin(q, ell(p, (.108 + tx, .034, tz), (.0165, .031, .036)), .008)
            q = np.minimum(q, cone(p, (.108 + tx, .030, tz + .026), (.108 + tx, .012, tz + .046), .0065, .003))   # claw
        return q
    leg = smin(leg, paw(.285), .03); h = smin(h, paw(-.40), .03)
    d = smin(d, leg, .09); d = smin(d, h, .10)
    # tail: from the croup, down behind the hocks to a tuft
    pts = [(0, .655, -.535), (0, .600, -.615), (0, .470, -.650), (0, .340, -.640), (0, .250, -.600)]
    t = np.full(d.shape, 9, np.float32)
    for i in range(4): t = smin(t, cone(p, pts[i], pts[i + 1], .031 - .004 * i, .027 - .004 * i), .04)
    tuft = ell(p, (0, .195, -.590), (.030, .078, .032), -.25)
    tuft -= .006 * np.sin(np.arctan2(x, z + .59) * 7) * ss(.12, .2, y)
    t = smin(t, tuft, .02); d = smin(d, t, .03)
    # mane: a mass over the neck, withers and breast, cut into rows of pointed locks that lie back and down from the face
    axis0 = np.array((0, .800, .520), np.float32); ax = np.array((0, .36, .93), np.float32); ax /= np.linalg.norm(ax)
    m = ell(p, (0, .745, .375), (.176, .205, .175), .25)
    m = smin(m, ell(p, (0, .600, .395), (.128, .200, .100), -.15), .07)
    m = smin(m, ell(p, (0, .735, .215), (.120, .120, .190), .12), .08)
    m = smin(m, ell(p, (0, .815, .455), (.150, .150, .085)), .05)                 # behind the ruff, so head and mane are one mass
    q = p - axis0; along = -(q @ ax); up = np.array((0, .93, -.36), np.float32); hh = q @ up
    ang = np.arctan2(x, hh); rad = np.sqrt(np.maximum((q * q).sum(-1) - along ** 2, 0))
    v = np.hypot(np.maximum(along, 0), .55 * rad) / .050; row = np.floor(v); fv = v - row
    n = 9 + 2 * np.minimum(row, 4); u = ang / np.pi * n + .5 * (row % 2); fu = np.abs(u - np.floor(u) - .5) * 2
    lock = (1 - fu ** 1.6) * (1 - .55 * fv) - .5 * ss(.55, 1.0, fv + .55 * fu) + .12 * np.cos(fu * 9)
    m -= .021 * lock * ss(-.03, .02, along)
    d = smin(d, m, .018)
    # head
    k = ell(p, (0, .845, .515), (.098, .098, .115), .1)
    k = smin(k, ell(p, (.062, .790, .560), (.046, .052, .060)), .035)              # cheek
    bridge = cone(p, (0, .880, .575), (0, .843, .672), .044, .034); k = smin(k, bridge, .03)
    up_l = box(p, (0, .800, .640), (.050, .036, .062), .030); k = smin(k, up_l, .03)
    k = smin(k, ell(p, (.029, .787, .690), (.030, .028, .026)), .014)              # the two lobes of the upper lip
    k = smin(k, box(p, (0, .716, .608), (.040, .021, .064), .018), .022)           # lower jaw
    k = smin(k, ell(p, (0, .704, .655), (.028, .022, .024)), .014)                 # chin
    mouth = box(p, (0, .744, .668), (.060, .0125, .075), .008); k = smax(k, -mouth, .008)
    k = np.minimum(k, cone(p, (.029, .765, .690), (.027, .738, .690), .0085, .003))   # upper fangs
    k = np.minimum(k, cone(p, (.022, .722, .672), (.022, .744, .676), .007, .003))
    k = smin(k, ell(p, (0, .728, .655), (.022, .008, .045)), .006)                 # tongue
    k = smin(k, ell(p, (0, .829, .703), (.030, .019, .017)), .008)                 # nose leather
    k = smax(k, -ell(p, (.014, .822, .718), (.0065, .006, .010)), .004)
    k = smax(k, -cone(p, (0, .812, .716), (0, .772, .722), .0035, .0035), .004)
    k = smax(k, -ell(p, (.050, .866, .612), (.026, .020, .022)), .016)             # eye socket
    k = smin(k, ell(p, (.047, .865, .600), (.021, .0165, .020)), .003)             # eyeball
    k = smax(k, -ell(p, (.051, .866, .621), (.006, .006, .006)), .003)             # pupil
    k = smin(k, cone(p, (.016, .898, .622), (.074, .899, .582), .0135, .0100), .010)  # brow
    for i in range(3): k = smax(k, -cone(p, (.040, .797 - .011 * i, .706 - .004 * i), (.066, .800 - .015 * i, .655), .0022, .0022), .003)  # whisker lines
    k = smax(k, -cone(p, (0, .955, .560), (0, .905, .618), .004, .006), .008)       # furrow of the forehead
    ear = ell(p, (.088, .938, .490), (.034, .040, .020), -.2); ear = smax(ear, -ell(p, (.090, .940, .510), (.021, .027, .016), -.2), .006)
    # ruff: a collar of short flames standing off the cheeks
    rf = np.hypot(x, (y - .825) * .92); a = np.arctan2(x, y - .825); f = np.abs((a / np.pi * 15) % 1 - .5) * 2
    ruff = np.maximum(np.abs(z - .500 + .25 * (rf - .12)) - .020 * (1 - .4 * f), rf - (.158 + .026 * (1 - f)))
    k = smin(k, ruff * .8, .016); k = smin(k, ear, .012)
    d = smin(d, k, .016)
    return smax(d, -y, .004)

def sample(step):
    xs, ys, zs = (np.arange(a, b, step, np.float32) for a, b in ((-.26, .26 + step), (-.02, 1.03), (-.72, .80)))
    V = np.empty((len(xs), len(ys), len(zs)), np.float32)
    for i, xv in enumerate(xs):
        Y, Z = np.meshgrid(ys, zs, indexing='ij'); V[i] = lion(np.stack([np.full_like(Y, xv), Y, Z], -1))
    return V, np.array((xs[0], ys[0], zs[0])), step

def preview(out):
    from PIL import Image
    from scipy.ndimage import map_coordinates, gaussian_filter
    V, o, s = sample(.0075); tiles = []; N = 460
    for yaw, pitch in ((0, .12), (.65, .15), (1.5708, .05), (2.6, .2), (.25, .5)):
        fw = np.array((np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch))); rt = np.array((np.cos(yaw), 0, -np.sin(yaw))); up = np.cross(fw, rt)
        g = np.linspace(-.86, .86, N); U, W = np.meshgrid(g, -g); c = np.array((0, .5, .0)) + fw * 1.1
        base = c + U[..., None] * rt + W[..., None] * up; T = np.zeros((N, N)); hit = np.zeros((N, N), bool); f = lambda q: map_coordinates(V, ((q - o) / s).reshape(-1, 3).T, order=1, mode='constant', cval=.1).reshape(N, N)
        for _ in range(150):
            v = f(base - T[..., None] * fw); hit |= v < .0015; T += np.where(hit, 0, np.maximum(v * .7, .0015))
        q = base - T[..., None] * fw; e = .006
        nn = np.stack([f(q + e * a) - f(q - e * a) for a in np.eye(3)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True) + 1e-6
        R = 2 * (nn @ fw)[..., None] * nn - fw; el = R[..., 1]
        lum = .12 + .75 * ss(-.35, .55, el) * (1 - .45 * ss(.6, 1, el)) + .25 * np.clip(nn @ np.array((.4, .7, .55)), 0, 1) ** 2
        ao = np.clip(f(q + .03 * nn) / .03, .25, 1); lum *= ao
        img = np.where((hit & (T < 2.2))[..., None], np.clip(lum[..., None] * np.array((1.0, .76, .33)), 0, 1) ** (1 / 1.9), np.array((.32, .30, .30)))
        tiles.append((img * 255).astype(np.uint8))
    Image.fromarray(np.concatenate(tiles, 1)).save(out)

if __name__ == '__main__':
    if sys.argv[1] == '--preview': preview(sys.argv[2]); sys.exit()
    from skimage.measure import marching_cubes
    V, o, s = sample(.0052); v, f, _, _ = marching_cubes(V, 0, spacing=(s, s, s)); v = v + o
    e = 1e-3; n = np.stack([lion((v + e * a).astype(np.float32)) - lion((v - e * a).astype(np.float32)) for a in np.eye(3)], -1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    json.dump({'position': np.round(v, 5).ravel().tolist(), 'normal': np.round(n, 4).ravel().tolist(), 'index': f[:, ::-1].ravel().tolist() if np.einsum('ij,ij->i', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), n[f[:, 0]]).mean() < 0 else f.ravel().tolist()}, open(sys.argv[1], 'w'))
    print(len(v), 'vertices', len(f), 'triangles', v.min(0), v.max(0))
