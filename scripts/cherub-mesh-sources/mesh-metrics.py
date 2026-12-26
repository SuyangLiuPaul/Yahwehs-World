"""Mesh-quality metrics for a cherub body (round 6 B5 item 2, ROUND6-PHASEB4B-REVIEW 3.2).

    python3 -I mesh-metrics.py <mesh.glb|obj> [--raw-strip]   (run with the trellis venv's python)

The mesh is in the sources' axes: height on +Z (soles at Z=0, crown at Z=1 for a source; a raw TRELLIS file is normalised here by its bounds),
nose toward -Y. --raw-strip cuts the kneeling base slab (top at raw z = -0.455) before normalising, as simplify-trellis.py does.
Prints JSON: triangles, boundary edges, non-manifold edges, flipped share (face winding against its own vertex normals, > 90 degrees),
aspect > 8 share, vertex normal vs face normal > 30 degrees share, robe-band (0.10 to 0.50 H) dihedral median, hair share (> 0.87 H, the kneeling
head sits lower so the share is only the standing figure's), per-band rows.
"""
import json, sys
import numpy as np, trimesh

def load(path, strip=False):
    m = trimesh.load(path, force='mesh', process=False)
    v = np.asarray(m.vertices, dtype=np.float64); f = np.asarray(m.faces)
    if strip: f = f[v[f][:, :, 2].min(axis=1) > -0.453]
    keep = np.unique(f); remap = -np.ones(len(v), int); remap[keep] = np.arange(len(keep))
    v = v[keep]; f = remap[f]
    if strip or v[:, 2].min() < -1e-3 or v[:, 2].max() > 1 + 1e-3:
        lo = v.min(0); H = v[:, 2].max() - lo[2]
        v = (v - [(lo[0] + v[:, 0].max()) / 2, (lo[1] + v[:, 1].max()) / 2, lo[2]]) / H
    return v, f, getattr(m, 'vertex_normals', None)

def metrics(v, f, vn=None):
    tri = v[f]
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1)
    u, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True)
    boundary = int((cnt == 1).sum()); nonman = int((cnt > 2).sum())
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); area = np.linalg.norm(n, axis=1) / 2
    fn = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-30)
    l = np.stack([np.linalg.norm(tri[:, 1] - tri[:, 0], axis=1), np.linalg.norm(tri[:, 2] - tri[:, 1], axis=1), np.linalg.norm(tri[:, 0] - tri[:, 2], axis=1)], 1)
    aspect = l.max(1) ** 2 / np.maximum(4 * np.sqrt(3) / 3 * 0 + 2 * area, 1e-30)   # longest edge squared over twice the area
    sliver = (aspect > 8) | (area < 1e-14)
    z = tri[:, :, 2].mean(1)
    out = {'triangles': int(len(f)), 'boundary_edges': boundary, 'nonmanifold_edges': nonman,
           'aspect_gt8_share': float(sliver.mean())}
    if vn is not None:
        mv = vn[f].mean(1); cos = (fn * mv).sum(1) / np.maximum(np.linalg.norm(mv, axis=1), 1e-30)
        out['flipped_share'] = float((cos < 0).mean()); out['normal_gt30_share'] = float((cos < np.cos(np.radians(30))).mean())
        bands = {'feet<.035': z < .035, 'lower robe .1-.5': (z > .1) & (z < .5), 'upper robe .5-.8': (z > .5) & (z < .8),
                 'neck/face .80-.87': (z > .8) & (z < .87), 'hair/crown >.87': z > .87}
        out['bands'] = {k: {'faces': int(b.sum()), 'aspect_gt8': round(float(sliver[b].mean()), 3), 'normal_gt30': round(float((cos[b] < np.cos(np.radians(30))).mean()), 3),
                            'flipped': round(float((cos[b] < 0).mean()), 3)} for k, b in bands.items()}
    # dihedral over manifold edges, face normals taken as they are wound
    face_of_edge = np.tile(np.arange(len(f)), 3)
    order = np.argsort(inv, kind='stable'); inv_s = inv[order]; fe = face_of_edge[order]
    first = np.flatnonzero(np.r_[True, inv_s[1:] != inv_s[:-1]]); pair = cnt[inv_s[first]] == 2
    a, b = fe[first[pair]], fe[first[pair] + 1]
    ang = np.degrees(np.arccos(np.clip((fn[a] * fn[b]).sum(1), -1, 1)))
    ez = (z[a] + z[b]) / 2
    for name, lo, hi in (('robe', .1, .5), ('hair', .87, 2)):
        s = (ez > lo) & (ez < hi)
        out['dihedral_median_' + name] = float(np.median(ang[s])) if s.any() else None
    out['hair_triangle_share'] = float((z > .87).mean())
    return out

if __name__ == '__main__':
    path = sys.argv[1]
    v, f, vn = load(path, '--raw-strip' in sys.argv)
    print(json.dumps(metrics(v, f, vn), indent=1))
