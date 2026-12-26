"""Clean a raw TRELLIS cherub body into a pack-ready source (round 6 B5 item 2, ROUND6-PHASEB4B-REVIEW 3.2).

    /Users/pliu0036/Documents/CodingProject/trellis3d/.venv/bin/python -I clean-trellis.py <raw.glb> <out.glb> [--strip-slab] [--target 55000]
        [--pitch 0.003] [--sigma 1.0] [--close R|auto]

Input: a raw TRELLIS.2 mesh (millions of triangles, open, non-manifold, inconsistently wound, floating fragments), axes as the model writes them:
height on +Z, nose toward -Y. --strip-slab cuts the kneeling figure's base slab (its top is at raw z = -0.455), as simplify-trellis.py did.
Output: a closed, consistently wound 2-manifold of about --target triangles with smooth vertex normals, in the axes scripts/cherub-mesh-pack.mjs
expects (height on +Z, soles at Z = 0, crown at Z = 1, nose toward -Y, centred in x and y).

Why not the obvious routes (all tried on these meshes in rounds B4a/B4b):
  - Blender decimate and meshopt simplifySloppy on the raw mesh fold it into "crumpled foil";
  - a plain voxel remesh of the raw shell destroyed it (the shell has holes and floating fragments, so the inside is not defined);
  - quadric simplification alone (simplify-trellis.py) keeps every hole and flipped face.
What works, in order:
  1. Strip the slab, normalise to height 1.
  2. Voxelise the raw vertices (the raw triangles are smaller than a voxel) and close the shell with a ball (distance transform; radius found by
     auto_close: the smallest at which the solid's volume stops leaking, 0.04 to 0.05 H for these meshes, because the raw shell has 33k small
     holes, a few long open seams and a hem that is open underneath). The base is capped. A flood fill from the grid corner then marks the outside;
     everything else is solid. Specks and floating fragments are dropped. The closing also fills gaps narrower than twice its radius (sleeve against robe):
     webbing, which step 5 does not undo (the shrink-wrap leaves it alone), and which reads as cloth hanging from the arm.
  3. Gaussian-blur the 0/1 solid (sigma 1 voxel at 0.003 H). A blur of the solid cannot break the surface, and it gives sub-voxel positions.
  4. Marching tetrahedra at level 0.5 (numpy, written here: this venv has no skimage). The result is a closed 2-manifold by construction; winding is
     made consistent (trimesh fix_winding) and outward.
  5. Shrink-wrap: the blurred proxy has the right topology and soft detail. Each vertex moves along its own normal to the mean offset of its 8 nearest raw
     vertices where those are within 0.008 H (offsets smoothed). That brings back brow, nose, collar, pleats and cuffs. Not on the feet (under 0.02 H
     none, ramp to 0.05 H): the raw toes are a bumpy crust and the proxy's own toes are clean.
  6. Quadric decimation (fast_simplification) to the budget, staged (3x the target, then the target), over a ladder of aggressiveness values until one
     keeps the shell manifold (it does not promise to); a face-removal and fan-cap repair only if none does (1 to 3 edges, in practice).
  7. Taubin smoothing (lambda 0.5, mu -0.53): 6 iterations on the robe, 3 on the face (0.83 to 0.93 H), 4 on the hair, none on the soles (so they stay
     flat). Vertex normals by face area times angle. Soles on Z = 0.
Not done: weighting the triangle budget toward face and hands (fast_simplification takes no per-vertex weights). Uniform quadric gave the face band
(0.80 to 0.87 H) 8.7 % and the hair 10 % of the triangles; the pack script's head-detail count compares the file with itself.
Prints the measured before / after (mesh-metrics.py rows). The packed file's budget checks stay in cherub-mesh-pack.mjs.
"""
import argparse, json, sys, time
from pathlib import Path
import numpy as np
import scipy.ndimage as ndi
import scipy.sparse as sp
import trimesh
import fast_simplification
import importlib.util

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('mesh_metrics', HERE / 'mesh-metrics.py')
mesh_metrics = importlib.util.module_from_spec(spec); spec.loader.exec_module(mesh_metrics)

T0 = time.time()
def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)

def compact(v, f):
    keep = np.unique(f); remap = -np.ones(len(v), np.int64); remap[keep] = np.arange(len(keep))
    return v[keep], remap[f]

# ---------------------------------------------------------------- 1. load and normalise
def load_raw(path, strip):
    m = trimesh.load(path, force='mesh', process=False)
    v = np.asarray(m.vertices, np.float64); f = np.asarray(m.faces, np.int64)
    if strip:
        f = f[v[f][:, :, 2].min(axis=1) > -0.453]
    v, f = compact(v, f)
    lo = v.min(0); hi = v.max(0); H = hi[2] - lo[2]
    v = (v - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]) / H
    return v, f

# ---------------------------------------------------------------- 2-3. solid occupancy, smoothed
def solid_mask(v, f, pitch, min_island, close):
    r = close / pitch                                           # closing radius in voxels
    lo = v.min(0) - pitch * (r + 6); hi = v.max(0) + pitch * (r + 6)
    shape = np.ceil((hi - lo) / pitch).astype(int) + 1
    # surface voxels: vertices plus triangle centroids (a raw triangle is much smaller than a voxel; the centroids cover the rest)
    pts = np.concatenate([v, v[f].mean(1)[::7]])
    idx = np.floor((pts - lo) / pitch).astype(int)
    surf = np.zeros(shape, bool); surf[idx[:, 0], idx[:, 1], idx[:, 2]] = True
    # Close the shell. The raw surface has 33k small holes (99 % under 0.02 H across) and a few long open seams; a flood fill leaks through
    # any one of them and finds the inside "outside", so the shell is closed with a ball of radius `close` (default 0.018 H): dilate, erode.
    # It also fills gaps narrower than twice that (sleeve against robe): webbing, accepted; it reads as the cloth hanging from the arm.
    dil = ndi.distance_transform_edt(~surf) <= r
    surf = ndi.distance_transform_edt(dil) > r
    # cap the base: whatever is under the lowest 0.03 H, filled in plan, becomes a floor, so an open hem has an inside
    z0 = int(np.floor((0 - lo[2]) / pitch))
    zc = z0 + int(round(0.03 / pitch))
    plan = surf[:, :, z0:zc].any(axis=2)
    plan = ndi.binary_fill_holes(ndi.binary_closing(plan, iterations=3))
    surf[:, :, z0:z0 + 2] |= plan[:, :, None]
    outside = ~surf
    lab, n = ndi.label(outside, ndi.generate_binary_structure(3, 1))
    # the outside is the component that holds the grid's own corner
    solid = lab != lab[0, 0, 0]
    # drop islands: separate solid components smaller than min_island of the largest
    lab2, n2 = ndi.label(solid, ndi.generate_binary_structure(3, 1))
    if n2 > 1:
        sizes = np.bincount(lab2.ravel())[1:]
        keep = np.flatnonzero(sizes >= sizes.max() * min_island) + 1
        solid = np.isin(lab2, keep)
        log('solid components', n2, 'kept', len(keep), 'sizes', sorted(sizes.tolist())[-4:])
    log('solid volume', round(float(solid.sum()) * pitch ** 3, 5), 'of a bounding box', round(float(np.prod(v.max(0) - v.min(0))), 4))
    return solid, lo

LADDER = [0.016, 0.020, 0.024, 0.028, 0.032, 0.040, 0.050, 0.065]

def auto_close(v, f, min_island):
    """The smallest closing radius from which the inside stays sealed: the solid's volume jumps when the last hole closes. The jump is not monotone
    (a radius that is not a whole number of voxels can leak where its neighbours do not), so take the smallest radius that every larger one agrees with."""
    vols = [float(solid_mask(v, f, 0.005, min_island, c)[0].sum()) for c in LADDER]
    full = vols[-1]
    for i, c in enumerate(LADDER):
        if all(x >= 0.85 * full for x in vols[i:]):
            log('closing radius', c, 'H; solid volume by radius', [round(x * 0.005 ** 3, 4) for x in vols])
            return c, vols[-1] * 0.005 ** 3
    return LADDER[-1], vols[-1] * 0.005 ** 3

def solid_field(v, f, pitch, sigma, min_island, close):
    solid, lo = solid_mask(v, f, pitch, min_island, close)
    return ndi.gaussian_filter(solid.astype(np.float32), sigma), lo

# ---------------------------------------------------------------- 4. marching tetrahedra (numpy)
# cube corner i = (i&1, (i>>1)&1, (i>>2)&1); six tets round the 0-7 diagonal
CUBE_OFF = np.array([[i & 1, (i >> 1) & 1, (i >> 2) & 1] for i in range(8)])
TETS = np.array([[0, 1, 3, 7], [0, 3, 2, 7], [0, 2, 6, 7], [0, 6, 4, 7], [0, 4, 5, 7], [0, 5, 1, 7]])

def marching_tets(field, lo, pitch, level=0.5):
    nx, ny, nz = field.shape
    f = field - level                       # inside positive
    cells = np.argwhere((np.maximum.reduce([f[i:nx - 1 + i, j:ny - 1 + j, k:nz - 1 + k] for i, j, k in CUBE_OFF]) > 0)
                        & (np.minimum.reduce([f[i:nx - 1 + i, j:ny - 1 + j, k:nz - 1 + k] for i, j, k in CUBE_OFF]) <= 0))
    log('surface cells', len(cells))
    lin = lambda p: (p[..., 0] * ny + p[..., 1]) * nz + p[..., 2]
    tris = []
    for tet in TETS:
        corners = cells[:, None, :] + CUBE_OFF[tet][None, :, :]            # (n,4,3)
        val = f[corners[..., 0], corners[..., 1], corners[..., 2]]
        inside = val > 0
        code = inside @ np.array([1, 2, 4, 8])
        ids = lin(corners)
        for c in range(1, 15):
            sel = np.flatnonzero(code == c)
            if not len(sel): continue
            ins = [k for k in range(4) if c >> k & 1]; out = [k for k in range(4) if not c >> k & 1]
            if len(ins) in (1, 3):
                odd = ins[0] if len(ins) == 1 else out[0]
                others = [k for k in range(4) if k != odd]
                polys = [[(odd, o) for o in others]]
            else:
                a, b = ins; cc, d = out
                polys = [[(a, cc), (a, d), (b, d)], [(a, cc), (b, d), (b, cc)]]
            for poly in polys:
                tris.append((sel, poly, corners, val, ids))
    # unique edge vertices
    keys, pos_a, pos_b, va, vb = [], [], [], [], []
    tri_edges = []
    for sel, poly, corners, val, ids in tris:
        e = []
        for (p, q) in poly:
            ia, ib = ids[sel, p], ids[sel, q]
            keys.append(np.minimum(ia, ib) * (nx * ny * nz) + np.maximum(ia, ib))
            sw = ia > ib
            pa = np.where(sw[:, None], corners[sel, q], corners[sel, p]); pb = np.where(sw[:, None], corners[sel, p], corners[sel, q])
            fa = np.where(sw, val[sel, q], val[sel, p]); fb = np.where(sw, val[sel, p], val[sel, q])
            pos_a.append(pa); pos_b.append(pb); va.append(fa); vb.append(fb)
            e.append(len(keys) - 1)
        tri_edges.append(e)
    allkeys = np.concatenate(keys)
    uk, first, inv = np.unique(allkeys, return_index=True, return_inverse=True)
    PA = np.concatenate(pos_a)[first].astype(np.float64); PB = np.concatenate(pos_b)[first].astype(np.float64)
    FA = np.concatenate(va)[first].astype(np.float64); FB = np.concatenate(vb)[first].astype(np.float64)
    t = FA / (FA - FB)
    verts = lo + (PA + (PB - PA) * t[:, None]) * pitch
    off = np.cumsum([0] + [len(k) for k in keys])
    faces = []
    for e in tri_edges:
        cols = [inv[off[i]:off[i + 1]] for i in e]
        faces.append(np.stack(cols, 1))
    faces = np.concatenate(faces)
    # Orientation: make the winding consistent across edges (a closed manifold has exactly two consistent orientations per component), then pick the
    # one whose normals point down the field's gradient (the field falls toward the outside) by a vote over the component.
    tm = trimesh.Trimesh(verts, faces, process=False)
    trimesh.repair.fix_winding(tm)
    faces = np.asarray(tm.faces).copy()
    grad = np.stack(np.gradient(f, pitch), -1)
    c = verts[faces].mean(1); gi = np.clip(np.round((c - lo) / pitch).astype(int), 0, np.array(f.shape) - 1)
    g = grad[gi[:, 0], gi[:, 1], gi[:, 2]]
    n = np.cross(verts[faces[:, 1]] - verts[faces[:, 0]], verts[faces[:, 2]] - verts[faces[:, 0]])
    for comp in trimesh.graph.connected_components(tm.face_adjacency, nodes=np.arange(len(faces))):
        if len(comp) and (n[comp] * g[comp]).sum() > 0:
            faces[comp] = faces[comp][:, ::-1]
    return verts, faces

def keep_big_components(v, f, share=0.01):
    """Drop shells smaller than `share` of the largest: specks the blur split off (connected through vertices; a marching-tetrahedra shell is manifold)."""
    import scipy.sparse.csgraph as cg
    n = len(v)
    a = np.r_[f[:, 0], f[:, 1], f[:, 2]]; b = np.r_[f[:, 1], f[:, 2], f[:, 0]]
    k, lab = cg.connected_components(sp.coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)), directed=False)
    sizes = np.bincount(lab[f[:, 0]], minlength=k)
    keep = sizes >= sizes.max() * share
    log('shells', k, 'kept', int(keep.sum()))
    return compact(v, f[keep[lab[f[:, 0]]]])

# ---------------------------------------------------------------- 4b. shrink-wrap the proxy back onto the raw surface
def shrinkwrap(v, f, raw_v, tol, passes=2, k=8):
    """The solid is a blurred, closed proxy of the raw shell: sound topology, soft detail. Move each proxy vertex along its own normal to the mean
    signed distance of its k nearest raw vertices, where those lie within `tol`; elsewhere (the closing's webbing, the capped base) the proxy stands.
    Normal-only motion keeps the triangles' shape; the offsets are smoothed so the raw's own grain does not come back."""
    from scipy.spatial import cKDTree
    n = vertex_normals(v, f)
    d, idx = cKDTree(raw_v).query(v, k=k)
    off = ((raw_v[idx] - v[:, None, :]) * n[:, None, :]).sum(2)            # (n, k) signed offsets along the normal
    near = (d < tol * 1.5) & (np.abs(off) < tol)
    cnt = near.sum(1)
    t = np.where(cnt > 0, (off * near).sum(1) / np.maximum(cnt, 1), 0.0)
    L = laplacian(len(v), f)
    w = (cnt >= k // 2).astype(float)
    for _ in range(passes):                                                 # smooth the offset field, weighted by where it is defined
        t = np.where(w > 0, t, L @ (t * w) / np.maximum(L @ w, 1e-9))
        t = 0.5 * t + 0.5 * (L @ t)
    log('shrink-wrap: moved', round(float((np.abs(t) > 1e-5).mean()), 3), 'of vertices, mean |offset|', round(float(np.abs(t).mean()), 5), 'max', round(float(np.abs(t).max()), 4))
    # Feet: the raw toes are a rough, bumpy crust. The proxy already has toes (0.06 H apart is 20 voxels), so let it stand under 0.05 H.
    ramp = np.clip((v[:, 2] - 0.02) / 0.03, 0, 1)
    return v + n * (t * ramp)[:, None]

# ---------------------------------------------------------------- 5. decimation and repair
def topology(f):
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1)
    _, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True)
    return int((cnt == 1).sum()), int((cnt > 2).sum()), cnt[inv].reshape(3, -1).T

def decimate(v, f, target, agg):
    v2, f2 = fast_simplification.simplify(v, f, target_count=target, agg=agg)
    return compact(v2, f2)

def boundary_loops(f):
    """Directed boundary edges (those with no opposite edge in the mesh), chained into loops of vertex indices."""
    d = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    key = d[:, 0] * (d.max() + 1) + d[:, 1]; rkey = d[:, 1] * (d.max() + 1) + d[:, 0]
    free = d[~np.isin(key, rkey)]
    nxt = {}
    for a, b in free: nxt.setdefault(int(a), []).append(int(b))
    loops, seen = [], set()
    for a0, b0 in free:
        a0, b0 = int(a0), int(b0)
        if (a0, b0) in seen: continue
        loop, a, b = [a0], a0, b0; seen.add((a0, b0))
        while b != a0:
            loop.append(b)
            cand = [c for c in nxt.get(b, []) if (b, c) not in seen]
            if not cand: loop = None; break
            seen.add((b, cand[0])); a, b = b, cand[0]
        if loop and len(loop) >= 3: loops.append(loop)
    return loops

def fill_loops(v, f):
    """Close each boundary loop with a fan round its centroid (new vertex), wound to match the neighbouring faces."""
    loops = boundary_loops(f)
    nv, nf = [], []
    base = len(v)
    for loop in loops:
        c = v[loop].mean(0); ci = base + len(nv); nv.append(c)
        for k in range(len(loop)):
            a, b = loop[k], loop[(k + 1) % len(loop)]
            nf.append([b, a, ci])         # the free edge ran a -> b inside its face, so the cap runs b -> a
    if not nv: return v, f, 0
    return np.vstack([v, np.array(nv)]), np.vstack([f, np.array(nf, np.int64)]), len(loops)

def repair_manifold(v, f, rounds=8):
    """Until the shell has no boundary edge and no non-manifold edge: drop faces on non-manifold edges and degenerate faces, cap the holes left."""
    for r in range(rounds):
        b, nm, per_edge = topology(f)
        if b == 0 and nm == 0: break
        f = f[~(per_edge > 2).any(1)]
        v, f = compact(v, f)
        v, f, n = fill_loops(v, f)
        log('  repair round', r + 1, 'loops capped', n)
    return v, f

# ---------------------------------------------------------------- 6. smoothing
def laplacian(n, f):
    a = np.r_[f[:, 0], f[:, 1], f[:, 2], f[:, 1], f[:, 2], f[:, 0]]; b = np.r_[f[:, 1], f[:, 2], f[:, 0], f[:, 0], f[:, 1], f[:, 2]]
    A = sp.coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)).tocsr(); A.data[:] = 1
    return sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A

def taubin_masked(v, f, iters_by_vertex, lam=0.5, mu=-0.53):
    """Taubin smoothing where each vertex has its own iteration count (0 = pinned)."""
    L = laplacian(len(v), f)
    for it in range(int(iters_by_vertex.max())):
        live = (iters_by_vertex > it)[:, None]
        v = v + live * lam * (L @ v - v)
        v = v + live * mu * (L @ v - v)
    return v

def smoothing_iterations(v):
    z = v[:, 2]
    it = np.full(len(v), 6)                       # robe and sleeves
    it[(z > 0.83) & (z < 0.93)] = 3               # face
    it[z > 0.93] = 4                              # hair and crown (the carved waves are shallow)
    it[z < 0.035] = 0                             # soles stay flat
    return it

def vertex_normals(v, f):
    tri = v[f]
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    out = np.zeros_like(v)
    for k in range(3):
        e1 = tri[:, (k + 1) % 3] - tri[:, k]; e2 = tri[:, (k + 2) % 3] - tri[:, k]
        ang = np.arccos(np.clip((e1 * e2).sum(1) / np.maximum(np.linalg.norm(e1, axis=1) * np.linalg.norm(e2, axis=1), 1e-30), -1, 1))
        np.add.at(out, f[:, k], n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-30) * ang[:, None])
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-30)

def report(tag, v, f):
    m = mesh_metrics.metrics(v, f, vertex_normals(v, f))
    log(tag, json.dumps({k: (round(x, 4) if isinstance(x, float) else x) for k, x in m.items() if k != 'bands'}))
    return m

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('raw'); ap.add_argument('out')
    ap.add_argument('--strip-slab', action='store_true')
    ap.add_argument('--target', type=int, default=55000)
    ap.add_argument('--pitch', type=float, default=0.003)
    ap.add_argument('--sigma', type=float, default=1.0)
    ap.add_argument('--min-island', type=float, default=0.02)
    ap.add_argument('--wrap', type=float, default=0.008, help='shrink-wrap tolerance in H (0 = off)')
    ap.add_argument('--close', type=float, default=None, help='closing radius, in H, that seals the raw shell\'s holes (default: the smallest that stops the inside leaking)')
    ap.add_argument('--agg', type=int, default=5)
    ap.add_argument('--skip-remesh', action='store_true', help='mutation switch for the tests: no solid, no marching tetrahedra, no repair')
    a = ap.parse_args()

    v, f = load_raw(a.raw, a.strip_slab)
    raw_v = v
    log('raw', len(v), 'vertices', len(f), 'triangles')
    raw_m = report('raw', v, f) if len(f) < 3_000_000 else None
    if a.skip_remesh:     # mutation switch for the tests: the old pipeline's shape (raw quadric, holes kept)
        log('SKIPPING the remesh: boundary and non-manifold edges will stay')
        v, f = decimate(v, f, a.target, 7)
    else:
        if a.close is not None: close, ref = a.close, None
        else: close, ref = auto_close(v, f, a.min_island)
        while True:
            solid, lo = solid_mask(v, f, a.pitch, a.min_island, close)
            vol = float(solid.sum()) * a.pitch ** 3
            # at the real pitch the seal can fail where the coarse one held: step the radius up until the volume agrees
            if ref is None or vol >= 0.85 * ref or close >= LADDER[-1]: break
            close = next(c for c in LADDER if c > close); log('leak at the fine pitch; closing radius ->', close)
        field = ndi.gaussian_filter(solid.astype(np.float32), a.sigma); del solid
        log('field', field.shape)
        v, f = marching_tets(field, lo, a.pitch)
        v, f = keep_big_components(v, f)
        log('marching tets', len(v), len(f)); del field
        b, nm, _ = topology(f); log('after marching tets: boundary', b, 'nonmanifold', nm)
        if a.wrap > 0: v = shrinkwrap(v, f, raw_v, a.wrap)
    if not a.skip_remesh:
        # The simplifier does not promise to keep a shell manifold. Try its aggressiveness values until one does; repair only if none does.
        src_v, src_f, best = v, f, None
        for agg in dict.fromkeys([a.agg, 4, 6, 3, 7, 8, 9, 2, 10]):
            for staged in (True, False):
                v, f = (decimate(*decimate(src_v, src_f, a.target * 3, agg), a.target, agg) if staged else decimate(src_v, src_f, a.target, agg))
                b, nm, _ = topology(f)
                log('decimation agg', agg, 'staged' if staged else 'direct', ': triangles', len(f), 'boundary', b, 'nonmanifold', nm)
                if best is None or b + nm < best[0]: best = (b + nm, v, f)
                if b == 0 and nm == 0: break
            if b == 0 and nm == 0: break
        v, f = best[1], best[2]
        b, nm, _ = topology(f)
        if b or nm:
            v, f = repair_manifold(v, f); b, nm, _ = topology(f); log('after repair: boundary', b, 'nonmanifold', nm)
    v = taubin_masked(v, f, smoothing_iterations(v))
    # soles on Z = 0, centred, height 1 (smoothing moved things by a hair)
    lo_, hi_ = v.min(0), v.max(0); H = hi_[2] - lo_[2]
    v = (v - [(lo_[0] + hi_[0]) / 2, (lo_[1] + hi_[1]) / 2, lo_[2]]) / H
    tm = trimesh.Trimesh(v, f, process=False)
    if tm.volume < 0: f = f[:, ::-1].copy(); tm = trimesh.Trimesh(v, f, process=False)
    final = report('clean', v, f)
    tm.vertex_normals  # noqa: B018 (cache)
    out = trimesh.Trimesh(v, f, vertex_normals=vertex_normals(v, f), process=False)
    out.export(a.out, include_normals=True)
    log('wrote', a.out, 'extents', np.round(v.max(0) - v.min(0), 3).tolist())
    print('RESULT', json.dumps({'raw': raw_m, 'clean': final}))

if __name__ == '__main__':
    main()
