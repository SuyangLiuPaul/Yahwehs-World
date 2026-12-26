# SUPERSEDED (round 6 B5 item 2): clean-trellis.py closes, remeshes and smooths first. This quadric-only route keeps every hole and flipped face of the raw shell.
import sys, numpy as np, trimesh, fast_simplification
# Output keeps the raw TRELLIS axes, which scripts/cherub-mesh-pack.mjs expects:
# height on +Z (soles at Z=0, crown at Z=1), nose toward -Y, centred in x and y.
src,out,target,strip=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4]=="1"
m=trimesh.load(src,force='mesh')
v=np.asarray(m.vertices,dtype=np.float64); f=np.asarray(m.faces)
if strip:  # kneeling: cut the base slab (its top is at raw z = -0.455)
    f=f[v[f][:,:,2].min(axis=1)>-0.453]
vs,fs=fast_simplification.simplify(v,f,1-target/len(f),agg=9)
if len(fs)>target*1.1: vs,fs=fast_simplification.simplify(vs,fs,1-target/len(fs),agg=9)
mm=trimesh.Trimesh(vs,fs,process=True); mm.remove_unreferenced_vertices()
trimesh.repair.fix_normals(mm,multibody=False)
b=mm.bounds; H=b[1][2]-b[0][2]
mm.apply_translation([-(b[0][0]+b[1][0])/2,-(b[0][1]+b[1][1])/2,-b[0][2]]); mm.apply_scale(1/H)
print("OUT",len(mm.faces),"ext",np.round((b[1]-b[0])/H,3))
_=mm.vertex_normals
mm.export(out,include_normals=True)
