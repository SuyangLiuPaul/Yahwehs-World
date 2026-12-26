# Authored forms for two unmeasured shapes in the Jerusalem walks (walks spec §4.2 D, §3.2 MUST 5; ruling 7):
#   lion.glb — the throne's lions, Iron Age Levantine in manner (Hazor / Tell Tayinat orthostats, Samaria and Megiddo
#              ivories): compact, STANDING (the text's word), mane in rows of flame-locks, mouth closed, tail curled
#              over the haunch. Not a naturalistic lion, not heraldic.
#   ox.glb   — the sea's cast-bronze oxen: heavy, short-legged, dewlap, short forward horns.
# Counts and placement are NOT here: 12 + 2 lions (1 Kgs 10:19–20) and 12 oxen in four threes (1 Kgs 7:25) are
# placed by the walks' code. Only the form is authored. Built from a skin-modifier armature, subdivided, decimated;
# no textures (the walks give them the library gold / bronze).
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/walks_b_sculpts.py -- public/models/walks-b
import bpy, bmesh, sys, math, os
from mathutils import Vector

out_dir = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'public/models/walks-b'
os.makedirs(out_dir, exist_ok=True)

def clear():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)

def skin_object(name, verts, edges, radii):
    me = bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in verts], edges, [])
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    sk = ob.modifiers.new('skin', 'SKIN')
    sk.use_smooth_shade = True
    for i, r in enumerate(radii):
        ob.data.skin_vertices[0].data[i].radius = r
    ob.data.skin_vertices[0].data[0].use_root = True
    sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 2; sub.render_levels = 2
    bpy.ops.object.modifier_apply(modifier='skin')
    bpy.ops.object.modifier_apply(modifier='sub')
    return ob

def chain(pts, rs, verts, edges, radii, attach=None):
    idx = []
    for p, r in zip(pts, rs):
        verts.append(p); radii.append((r, r * 0.92)); idx.append(len(verts) - 1)
    if attach is not None: edges.append((attach, idx[0]))
    for a, b in zip(idx, idx[1:]): edges.append((a, b))
    return idx

def lock(loc, direction, length, radius, normal):
    """A flame-lock: a smooth, flattened lobe lying on the surface, long axis along `direction`."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=7, radius=1.0)
    ob = bpy.context.active_object
    d = Vector(direction).normalized(); n = Vector(normal).normalized()
    side = d.cross(n).normalized(); n = side.cross(d).normalized()
    from mathutils import Matrix
    m = Matrix((side, d, n)).transposed()
    ob.matrix_world = Matrix.Translation(Vector(loc) + d * length * 0.35) @ m.to_4x4() @ Matrix.Diagonal((radius, length * 0.6, radius * 0.45, 1))
    # a point at the tail end: pull the +Y pole out
    for v in ob.data.vertices:
        if v.co.y > 0: v.co.y *= 1.0 + 0.6 * v.co.y; v.co.x *= 1.0 - 0.5 * v.co.y; v.co.z *= 1.0 - 0.5 * v.co.y
    return ob

def teardrop(loc, direction, length, radius, seg=6):
    """A flame-lock: a pointed lobe from loc along direction."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=True, segments=seg, radius1=radius, radius2=0.0, depth=length)
    me = bpy.data.meshes.new('lock'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('lock', me); bpy.context.collection.objects.link(ob)
    d = Vector(direction).normalized()
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    ob.location = Vector(loc) + d * (length * 0.5)
    return ob

def finish(ob_list, name, target_tris, height):
    bpy.ops.object.select_all(action='DESELECT')
    for o in ob_list: o.select_set(True)
    bpy.context.view_layer.objects.active = ob_list[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if tris > target_tris:
        dec = ob.modifiers.new('dec', 'DECIMATE'); dec.ratio = target_tris / tris
        bpy.ops.object.modifier_apply(modifier='dec')
    # normalise: feet on z = 0, height = `height`, centred in x/y
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    minz = min(v.z for v in bb); maxz = max(v.z for v in bb)
    cx = (min(v.x for v in bb) + max(v.x for v in bb)) / 2; cy = (min(v.y for v in bb) + max(v.y for v in bb)) / 2
    s = height / (maxz - minz)
    for v in ob.data.vertices: v.co = Vector(((v.co.x - cx) * s, (v.co.y - cy) * s, (v.co.z - minz) * s))
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def export(ob, path):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_materials='NONE', export_yup=True, export_texcoords=False, export_normals=True)
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    print(f'WROTE {path} tris={tris}')

# ── lion, facing -Y (three's +Z after the glTF axis swap) ──────────────────────────────────────────────────────
clear()
V, E, R = [], [], []
spine = chain([(0, 0.36, 0.52), (0, 0.1, 0.54), (0, -0.18, 0.58), (0, -0.34, 0.62)], [0.17, 0.18, 0.24, 0.27], V, E, R)
neck = chain([(0, -0.46, 0.74), (0, -0.56, 0.82)], [0.27, 0.19], V, E, R, attach=spine[-1])
head = chain([(0, -0.66, 0.84), (0, -0.78, 0.8), (0, -0.87, 0.77)], [0.155, 0.115, 0.085], V, E, R, attach=neck[-1])
for sx in (-1, 1):
    # forelegs straight and planted (standing), hind legs with the Levantine angular hock
    chain([(0.13 * sx, -0.32, 0.44), (0.13 * sx, -0.34, 0.24), (0.13 * sx, -0.35, 0.07), (0.13 * sx, -0.41, 0.04)], [0.11, 0.085, 0.07, 0.075], V, E, R, attach=spine[-2])
    chain([(0.12 * sx, 0.33, 0.44), (0.13 * sx, 0.42, 0.27), (0.13 * sx, 0.39, 0.12), (0.13 * sx, 0.34, 0.04)], [0.14, 0.09, 0.065, 0.07], V, E, R, attach=spine[0])
tail = chain([(0, 0.48, 0.56), (0.02, 0.6, 0.66), (0.04, 0.6, 0.82), (0.07, 0.48, 0.9), (0.09, 0.38, 0.86)], [0.045, 0.04, 0.036, 0.034, 0.065], V, E, R, attach=spine[0])
body = skin_object('lion-body', V, E, R)
parts = [body]
# mane: rows of flame-locks lying on the mane mass, pointing back, overlapping like scales (the ivories' convention)
centre = Vector((0, -0.45, 0.74))
for row in range(5):
    y = -0.58 + row * 0.07
    n = 11 + row
    for k in range(n):
        a = (k + 0.5 * (row % 2)) / n * 2 * math.pi
        if math.sin(a) < -0.55 and row < 2: continue        # leave the face and throat clear
        radial = Vector((math.cos(a), 0, math.sin(a) * 0.95))
        rr = 0.2 + 0.05 * math.sin(row / 4 * math.pi)
        loc = Vector((0, y, centre.z)) + radial * rr
        direction = radial * 0.45 + Vector((0, 1.0, -0.12))
        parts.append(lock(tuple(loc), tuple(direction), 0.16, 0.065, tuple(radial)))
# ears, brow
for sx in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.045, location=(0.1 * sx, -0.6, 0.97)); parts.append(bpy.context.active_object)
lion = finish(parts, 'lion', 6800, 1.0)
export(lion, os.path.join(out_dir, 'lion.glb'))

# ── ox, facing -Y ──────────────────────────────────────────────────────────────────────────────────────────────
clear()
V, E, R = [], [], []
spine = chain([(0, 0.45, 0.62), (0, 0.15, 0.66), (0, -0.2, 0.69), (0, -0.42, 0.72)], [0.25, 0.28, 0.29, 0.27], V, E, R)
neck = chain([(0, -0.6, 0.7)], [0.19], V, E, R, attach=spine[-1])
head = chain([(0, -0.72, 0.68), (0, -0.82, 0.56), (0, -0.9, 0.44), (0, -0.94, 0.39)], [0.14, 0.11, 0.085, 0.08], V, E, R, attach=neck[-1])
dew = chain([(0, -0.56, 0.5), (0, -0.48, 0.42)], [0.1, 0.07], V, E, R, attach=spine[-1])
for sx in (-1, 1):
    chain([(0.16 * sx, -0.42, 0.5), (0.17 * sx, -0.43, 0.28), (0.17 * sx, -0.44, 0.08), (0.17 * sx, -0.46, 0.03)], [0.12, 0.08, 0.065, 0.072], V, E, R, attach=spine[-1])
    chain([(0.16 * sx, 0.45, 0.5), (0.17 * sx, 0.52, 0.3), (0.17 * sx, 0.48, 0.12), (0.17 * sx, 0.46, 0.03)], [0.15, 0.085, 0.065, 0.072], V, E, R, attach=spine[0])
chain([(0, 0.7, 0.66), (0, 0.76, 0.45), (0, 0.75, 0.25)], [0.035, 0.03, 0.05], V, E, R, attach=spine[0])
body = skin_object('ox-body', V, E, R)
parts = [body]
for sx in (-1, 1):
    # short horns from the poll, out and forward, tips turning up
    h = chain_obj = None
    parts.append(teardrop((0.08 * sx, -0.73, 0.78), (0.7 * sx, -0.55, 0.5), 0.15, 0.035))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.05, location=(0.15 * sx, -0.7, 0.74)); parts.append(bpy.context.active_object)
    parts[-1].scale = (1.0, 0.45, 0.6)
ox = finish(parts, 'ox', 4500, 1.0)
export(ox, os.path.join(out_dir, 'ox.glb'))
