# Blender (4.x / 5.x) headless bake of a walk's static lighting — see docs/design/walks-systems-api.md §5 and the
# roadmap 2026-11-23 §1.3 / §3.1 (bake v2).
#
#   Blender -b -P tools/bake/bake_walk.py -- <workdir> [samples] [samples_int]
#
# <workdir> holds what the page exported (scripts/bake-walk.mjs): scene.glb (lightmap targets lm_* — exterior set —
# and lmi_* — interior set — with their second UV set, occluders occ_*, the ground lmg_ground), sky.hdr (the walk's
# own physical sky, sun disc removed), bake.json (sun, chart rectangles and neutral blocks per set, the registered
# openings) and manifest.json. Writes light.png / light-int.png (RGBA: rgb = cbrt(light / scale), a = the sun's
# visibility), ao.png / ao-int.png, ground.png / ground-ao.png, and updates manifest.json.
#
# Passes (Cycles):
#   AO     — ambient occlusion, 1.5 m rays;
#   sky    — sun hidden, world = the walk's sky: diffuse direct + indirect, colour excluded (sky light and its bounce);
#   bounce — world dark, sun on at the walk's angle: diffuse INDIRECT only (the sun's bounce without its direct light);
#   sunvis — world dark, sun on: diffuse DIRECT only, divided by the unshadowed value E·max(n·l, 0)/π → visibility 0..1,
#            stored in the alpha of the light atlas, used by the app beyond the last shadow cascade;
#   normal — object-space normals, for sunvis and as the denoiser's guide.
# lightmap = (sky + bounce) × π (Cycles' colour-free diffuse pass is irradiance / π; three wants irradiance).
# Light portals (area lights with is_portal) stand in every registered opening so the sky is sampled through the
# windows instead of blindly; diffuse bounces 8; the interior set takes its own sample count. Denoise: OpenImageDenoise
# through the compositor when it runs headless here, else a masked Gaussian; neutral blocks filled per set.
import bpy, json, math, os, sys
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
WORK = argv[0]
SAMPLES = int(argv[1]) if len(argv) > 1 else 256
SAMPLES_INT = int(argv[2]) if len(argv) > 2 else SAMPLES
info = json.load(open(os.path.join(WORK, 'bake.json')))
manifest = json.load(open(os.path.join(WORK, 'manifest.json')))
A = int(manifest['atlas'])
AI = int(manifest['int']['atlas']) if manifest.get('int') else 0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(WORK, 'scene.glb'))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
if os.environ.get('BAKE_THREADS'):   # leave cores for the browser captures that run beside a long bake
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = int(os.environ['BAKE_THREADS'])
try:
    if os.environ.get('BAKE_DEVICE', 'GPU') != 'GPU':
        raise RuntimeError('CPU requested')
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = 'GPU'
    print('bake: devices', [d.name for d in prefs.devices if d.use])
except Exception as e:  # noqa: BLE001
    print('bake: GPU unavailable, CPU', e)
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 10
scene.cycles.diffuse_bounces = 8
scene.cycles.glossy_bounces = 1
scene.cycles.transparent_max_bounces = 8
try:
    scene.cycles.use_light_tree = True
except Exception:  # noqa: BLE001
    pass

# ── world: the walk's sky ──
world = bpy.data.worlds.new('walk-sky')
scene.world = world
nt = world.node_tree
nt.nodes.clear()
env = nt.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(os.path.join(WORK, 'sky.hdr'))
bg = nt.nodes.new('ShaderNodeBackground')
out = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(env.outputs['Color'], bg.inputs['Color'])
nt.links.new(bg.outputs['Background'], out.inputs['Surface'])
try:
    world.light_settings.distance = 1.5
except Exception:  # noqa: BLE001
    pass

# ── sun ──
sd = info['sun']
light = bpy.data.lights.new('sun', 'SUN')
light.energy = float(sd['intensity'])
c = sd['color']
light.color = (c[0], c[1], c[2])
light.angle = math.radians(0.53)
sun = bpy.data.objects.new('sun', light)
scene.collection.objects.link(sun)
dx, dy, dz = sd['dir']
toward = Vector((dx, -dz, dy)).normalized()          # three (x, y, z) → Blender (x, −z, y)
sun.rotation_euler = toward.to_track_quat('Z', 'Y').to_euler()   # a sun lamp shines down its −Z
SUN_E = float(sd['intensity']) * (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2])

# ── static lamps (oil lamps whose light the bake carries) ──
lamp_objs = []
for i, lp in enumerate(info.get('lamps', [])):
    ld = bpy.data.lights.new(f'lamp{i}', 'POINT')
    ld.energy = float(lp['power'])
    ld.color = tuple(lp['color'])
    ld.shadow_soft_size = 0.18
    lo = bpy.data.objects.new(f'lamp{i}', ld)
    lo.location = tuple(lp['pos'])
    scene.collection.objects.link(lo)
    lamp_objs.append(lo)

# ── light portals in the registered openings (sky sampling through the windows) ──
portals = []
for i, op in enumerate(info.get('openings', [])):
    try:
        cs = [Vector((p[0], -p[2], p[1])) for p in op['corners']]
        u = cs[1] - cs[0]; v = cs[3] - cs[0]
        w, h = u.length, v.length
        if w < 0.05 or h < 0.05:
            continue
        n = u.cross(v).normalized()
        centre = sum(cs, Vector()) / 4
        ld = bpy.data.lights.new(f'portal{i}', 'AREA')
        ld.shape = 'RECTANGLE'; ld.size = w; ld.size_y = h
        ok = False
        for setter in (lambda: setattr(ld, 'is_portal', True), lambda: setattr(ld.cycles, 'is_portal', True)):
            try:
                setter(); ok = True; break
            except Exception:  # noqa: BLE001
                pass
        if not ok:
            break
        lo = bpy.data.objects.new(f'portal{i}', ld)
        lo.location = centre
        # an area light emits down its −Z; align it with the opening's normal and its x with the opening's width
        m = n.to_track_quat('-Z', 'Y').to_matrix()
        lo.rotation_euler = m.to_euler()
        scene.collection.objects.link(lo)
        portals.append(lo)
    except Exception as e:  # noqa: BLE001
        print('bake: portal skipped', e)
print(f'bake: {len(portals)} light portals')

# ── materials: cloth that lets light through carries alpha in its name ──
for mat in bpy.data.materials:
    if '|alpha=' in mat.name and mat.use_nodes:
        a = float(mat.name.split('|alpha=')[1])
        for n in mat.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                n.inputs['Alpha'].default_value = a

# ── the targets ──
def new_image(name, size):
    im = bpy.data.images.new(name, size, size, alpha=True, float_buffer=True)
    im.colorspace_settings.name = 'Non-Color'
    return im

def attach(objs, im):
    for o in objs:
        uvs = o.data.uv_layers
        if len(uvs) < 2:
            raise SystemExit(f'{o.name}: no second UV set')
        uvs.active_index = 1
        for slot in o.material_slots:
            m = slot.material
            if m is None:
                continue
            if not m.use_nodes:
                m.use_nodes = True
            node = m.node_tree.nodes.get('BakeTarget') or m.node_tree.nodes.new('ShaderNodeTexImage')
            node.name = 'BakeTarget'
            node.image = im
            m.node_tree.nodes.active = node

lm = sorted([o for o in scene.objects if o.type == 'MESH' and o.name.startswith('lm_')], key=lambda o: o.name)
lmi = sorted([o for o in scene.objects if o.type == 'MESH' and o.name.startswith('lmi_')], key=lambda o: o.name)
img = new_image('bake', A); attach(lm, img)
imgi = new_image('bakei', AI) if (lmi and AI) else None
if imgi is not None:
    attach(lmi, imgi)
gobj = scene.objects.get('lmg_ground')
gimg = None
if gobj is not None:
    gimg = new_image('ground', A)
    gobj.data.uv_layers.active_index = 1
    for slot in gobj.material_slots:
        m = slot.material
        node = m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = gimg
        m.node_tree.nodes.active = node
GROUPS = [(lm + ([gobj] if gobj is not None else []), SAMPLES)]
if lmi:
    GROUPS.append((lmi, SAMPLES_INT))
print(f'bake: exterior set {len(lm)} meshes at {A}², interior set {len(lmi)} meshes at {AI}², samples {SAMPLES}/{SAMPLES_INT}')

def grab(im, size):
    px = np.empty(size * size * 4, dtype=np.float32)
    im.pixels.foreach_get(px)
    out = np.flipud(px.reshape(size, size, 4)).astype(np.float16)    # top row first, like the PNG and the app's uv1
    del px
    return out

def bake(kind, passes=None, samples=None, **extra):
    for im, size in ((img, A), (imgi, AI), (gimg, A)):
        if im is not None:
            im.pixels.foreach_set(np.zeros(size * size * 4, dtype=np.float32))
    for objs, s in GROUPS:
        scene.cycles.samples = samples if samples is not None else s
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        kw = dict(type=kind, margin=8, use_clear=False, target='IMAGE_TEXTURES', **extra)
        if passes is not None:
            kw['pass_filter'] = passes
        bpy.ops.object.bake(**kw)
    res = {'ext': grab(img, A)}
    if imgi is not None:
        res['int'] = grab(imgi, AI)
    if gimg is not None:
        res['ground'] = grab(gimg, A)
    return res

print('bake: normal'); NRM = bake('NORMAL', samples=16, normal_space='OBJECT')
print('bake: AO'); AO = bake('AO', samples=max(64, SAMPLES // 2))
sun.hide_render = True
for lo in lamp_objs:
    lo.hide_render = True
bg.inputs['Strength'].default_value = 1.0
print('bake: sky'); SKY = bake('DIFFUSE', {'DIRECT', 'INDIRECT'})
sun.hide_render = False
bg.inputs['Strength'].default_value = 0.0
for lo in portals:
    lo.hide_render = True            # portals only matter for the sky
print('bake: sun bounce'); BOUNCE = bake('DIFFUSE', {'INDIRECT'})
print('bake: sun visibility'); DIRECT = bake('DIFFUSE', {'DIRECT'}, samples=max(32, SAMPLES // 4))
LAMPS = None
if lamp_objs:
    sun.hide_render = True
    for lo in lamp_objs:
        lo.hide_render = False
    print('bake: lamps'); LAMPS = bake('DIFFUSE', {'DIRECT', 'INDIRECT'})

# ── denoise ──
def gauss(x, m, sigma):
    """Masked separable Gaussian: light varies smoothly over a chart; the atlas is sampled bilinearly anyway."""
    r = int(math.ceil(sigma * 2.5))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2).astype(np.float32)
    w = m.astype(np.float32)
    xw = x * (w[..., None] if x.ndim == 3 else w)
    acc = np.zeros_like(xw); wacc = np.zeros_like(w)
    for i, kv in enumerate(k):
        o = i - r
        acc += np.roll(xw, o, 0) * kv; wacc += np.roll(w, o, 0) * kv
    acc2 = np.zeros_like(xw); wacc2 = np.zeros_like(w)
    for i, kv in enumerate(k):
        o = i - r
        acc2 += np.roll(acc, o, 1) * kv; wacc2 += np.roll(wacc, o, 1) * kv
    res = acc2 / (np.maximum(wacc2, 1e-6)[..., None] if x.ndim == 3 else np.maximum(wacc2, 1e-6))
    return np.where((m[..., None] if x.ndim == 3 else m), res, x)

def oidn(rgb, nrm, size):
    """OpenImageDenoise via the compositor's Denoise node (normal-guided). Returns None if it cannot run headless."""
    try:
        src = bpy.data.images.new('dn_src', size, size, alpha=True, float_buffer=True); src.colorspace_settings.name = 'Non-Color'
        nim = bpy.data.images.new('dn_nrm', size, size, alpha=True, float_buffer=True); nim.colorspace_settings.name = 'Non-Color'
        rgba = np.ones((size, size, 4), dtype=np.float32); rgba[..., :3] = rgb
        src.pixels.foreach_set(np.flipud(rgba).ravel())
        rgba[..., :3] = nrm
        nim.pixels.foreach_set(np.flipud(rgba).ravel())
        sc = bpy.data.scenes.new('dn')
        cam = bpy.data.objects.new('dn_cam', bpy.data.cameras.new('dn_cam'))
        sc.collection.objects.link(cam); sc.camera = cam
        sc.render.engine = 'BLENDER_EEVEE' if hasattr(bpy.types, 'RenderEngine') else 'CYCLES'
        try:
            sc.render.engine = 'BLENDER_EEVEE_NEXT'
        except Exception:  # noqa: BLE001
            try:
                sc.render.engine = 'BLENDER_EEVEE'
            except Exception:  # noqa: BLE001
                sc.render.engine = 'CYCLES'; sc.cycles.samples = 1
        sc.render.resolution_x = sc.render.resolution_y = size
        sc.render.resolution_percentage = 100
        sc.render.use_compositing = True
        if hasattr(sc, 'compositing_node_group'):          # Blender 5.x: the compositor is a node group with a Group Output
            t = bpy.data.node_groups.new('dn', 'CompositorNodeTree')
            t.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
            sc.compositing_node_group = t
            no = t.nodes.new('NodeGroupOutput')
        else:                                              # 4.x
            sc.use_nodes = True
            t = sc.node_tree
            t.nodes.clear()
            no = t.nodes.new('CompositorNodeComposite')
        ni = t.nodes.new('CompositorNodeImage'); ni.image = src
        nn = t.nodes.new('CompositorNodeImage'); nn.image = nim
        nd = t.nodes.new('CompositorNodeDenoise')
        if 'HDR' in nd.inputs:
            nd.inputs['HDR'].default_value = True
            for k, val in (('Prefilter', 'Accurate'), ('Quality', 'High')):
                try:
                    nd.inputs[k].default_value = val
                except Exception as e:  # noqa: BLE001
                    print('bake: denoise option', k, e)
        else:
            nd.use_hdr = True
            try:
                nd.prefilter = 'ACCURATE'
            except Exception:  # noqa: BLE001
                pass
        t.links.new(ni.outputs['Image'], nd.inputs['Image'])
        t.links.new(nn.outputs['Image'], nd.inputs['Normal'])
        t.links.new(nd.outputs['Image'], no.inputs['Image'])
        sc.render.image_settings.file_format = 'OPEN_EXR'
        sc.render.image_settings.color_depth = '32'
        sc.render.image_settings.color_mode = 'RGB'
        path = os.path.join(WORK, f'dn_{size}.exr')
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True, scene=sc.name)
        res = bpy.data.images.load(path)
        px = np.empty(size * size * 4, dtype=np.float32)
        res.pixels.foreach_get(px)
        outp = np.flipud(px.reshape(size, size, 4))[..., :3].copy()
        bpy.data.images.remove(res); bpy.data.images.remove(src); bpy.data.images.remove(nim); bpy.data.scenes.remove(sc)
        if not np.isfinite(outp).all() or outp.max() <= 0:
            return None
        return outp
    except Exception as e:  # noqa: BLE001
        print('bake: OIDN unavailable, Gaussian denoise', e)
        return None

def finish(key, size, charts, neutrals, sigma):
    ao = AO[key]
    mask = ao[..., 3] > 0.5
    light = (SKY[key][..., :3].astype(np.float32) + BOUNCE[key][..., :3].astype(np.float32)) * math.pi
    if LAMPS is not None:
        light += LAMPS[key][..., :3].astype(np.float32) * math.pi
    nrm = NRM[key][..., :3].astype(np.float32) * 2.0 - 1.0
    # the sun's visibility: direct / unshadowed; faces turned from the sun take 1 (the shader's n·l is 0 there anyway)
    ndl = nrm @ np.array([toward.x, toward.y, toward.z], dtype=np.float32)
    direct = DIRECT[key][..., :3].astype(np.float32) @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32) * math.pi
    vis = np.where(ndl > 0.08, np.clip(direct / np.maximum(SUN_E * ndl, 1e-4), 0.0, 1.0), 1.0).astype(np.float32)
    # Never let a denoiser see another island or atlas-black outside its own gutter.
    # The packer reserves ten texels per edge; Cycles fills eight. Extend the
    # remaining two inside each rectangle before filtering/half-size encoding.
    aoc = ao[..., 0].astype(np.float32).copy()
    for r in charts:
        ys = slice(r['y'], r['y'] + r['h']); xs = slice(r['x'], r['x'] + r['w'])
        mk = mask[ys, xs].copy()
        fields = np.concatenate([light[ys, xs], aoc[ys, xs, None], vis[ys, xs, None]], axis=2)
        for _ in range(10):
            if mk.all():
                break
            total = np.zeros_like(fields); count = np.zeros(mk.shape, dtype=np.float32)
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                valid = np.roll(mk, (dy, dx), axis=(0, 1))
                if dy == -1: valid[-1, :] = False
                if dy == 1: valid[0, :] = False
                if dx == -1: valid[:, -1] = False
                if dx == 1: valid[:, 0] = False
                total += np.roll(fields, (dy, dx), axis=(0, 1)) * valid[..., None]
                count += valid
            grow = ~mk & (count > 0)
            fields[grow] = total[grow] / count[grow, None]
            mk |= grow
        light[ys, xs] = gauss(fields[..., :3], mk, sigma)
        aoc[ys, xs] = gauss(fields[..., 3], mk, 1.0)
        vis[ys, xs] = gauss(fields[..., 4], mk, 0.8)
        mask[ys, xs] = mk
    # per-axis neutral blocks: the mean of that axis's real charts in this set
    NB = 6
    for nb in neutrals:
        cls = nb['cls']
        tot = np.zeros(3); n = 0; aot = 0.0; vt = 0.0
        for r in charts:
            if r['cls'] != cls:
                continue
            y0, x0 = r['y'], r['x']
            sub = light[y0:y0 + r['h'], x0:x0 + r['w']]
            mk = mask[y0:y0 + r['h'], x0:x0 + r['w']]
            if mk.any():
                tot += sub[mk].sum(0); aot += aoc[y0:y0 + r['h'], x0:x0 + r['w']][mk].sum(); vt += vis[y0:y0 + r['h'], x0:x0 + r['w']][mk].sum(); n += int(mk.sum())
        mean = tot / n if n else (light[mask].mean(0) if mask.any() else np.zeros(3))
        aom = aot / n if n else 0.8
        vm = vt / n if n else 1.0
        y0, x0 = nb['y'] - 2, nb['x'] - 2
        light[y0:y0 + NB + 4, x0:x0 + NB + 4] = mean
        aoc[y0:y0 + NB + 4, x0:x0 + NB + 4] = aom
        vis[y0:y0 + NB + 4, x0:x0 + NB + 4] = vm
        mask[y0:y0 + NB + 4, x0:x0 + NB + 4] = True
    lum = light @ np.array([0.2126, 0.7152, 0.0722])
    scale = float(np.percentile(lum[mask], 99.7)) * 1.15 if mask.any() else 1.0
    scale = max(scale, 1e-4)
    rb = light[mask].mean(0) if mask.any() else np.ones(3)
    print(f'bake: {key}: scale {scale:.4f}, covered {mask.mean() * 100:.1f}%, mean chroma R/B {rb[0] / max(rb[2], 1e-6):.2f}')
    return light, aoc, vis, mask, scale

def save(name, size, rgb, alpha=None):
    out = bpy.data.images.new(name, size, size, alpha=alpha is not None, float_buffer=False)
    out.colorspace_settings.name = 'Non-Color'
    rgba = np.ones((size, size, 4), dtype=np.float32)
    # Dither the encoded atlas before 8-bit quantization; final-screen dither
    # cannot remove rings already stored in a large, smooth lightmap gradient.
    if name.startswith('light') or name == 'ground':
        yy, xx = np.indices((size, size), dtype=np.uint32)
        state = xx + yy * np.uint32(size) + np.uint32(0x6d2b79f5)
        state ^= state >> 16; state *= np.uint32(0x7feb352d)
        state ^= state >> 15; state *= np.uint32(0x846ca68b); state ^= state >> 16
        noise = ((state & 255).astype(np.float32) / 255.0 - 0.5) / 255.0
        rgb = np.clip(rgb + noise[..., None], 0, 1)
    rgba[..., :3] = rgb
    if alpha is not None:
        rgba[..., 3] = alpha
    out.pixels.foreach_set(np.flipud(rgba).ravel())
    out.filepath_raw = os.path.join(WORK, name + '.png')
    out.file_format = 'PNG'
    out.save()

def cube(x, scale):
    return np.cbrt(np.clip(x / scale, 0, 1))

light, aoc, vis, mask, scale = finish('ext', A, info['charts'], info['neutral'], 1.0)
save('light', A, cube(light, scale), np.clip(vis, 0, 1))
save('ao', A, np.repeat(np.clip(aoc, 0, 1)[..., None], 3, axis=2))
manifest['scale'] = scale
manifest['encoding'] = 'cube'
if imgi is not None:
    li, aoi, visi, maski, scalei = finish('int', AI, info.get('chartsInt', []), info.get('neutralInt', []), 2.0)
    save('light-int', AI, cube(li, scalei), np.clip(visi, 0, 1))
    save('ao-int', AI, np.repeat(np.clip(aoi, 0, 1)[..., None], 3, axis=2))
    manifest['int']['scale'] = scalei
if gimg is not None:
    gao = AO['ground']
    gmask = gao[..., 3] > 0.5
    glin = (SKY['ground'][..., :3].astype(np.float32) + BOUNCE['ground'][..., :3].astype(np.float32) + (LAMPS['ground'][..., :3].astype(np.float32) if LAMPS is not None else 0)) * math.pi
    gnrm = NRM['ground'][..., :3].astype(np.float32) * 2.0 - 1.0
    gndl = gnrm @ np.array([toward.x, toward.y, toward.z], dtype=np.float32)
    gdirect = DIRECT['ground'][..., :3].astype(np.float32) @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32) * math.pi
    gvis = np.where(gndl > 0.08, np.clip(gdirect / np.maximum(SUN_E * gndl, 1e-4), 0.0, 1.0), 1.0).astype(np.float32)
    glin = gauss(glin, gmask, 1.0)
    gaoc = gauss(gao[..., 0].astype(np.float32), gmask, 1.0)
    gvis = gauss(gvis, gmask, 0.8)
    # texels the square's crop never reached (outside the kept triangles) take the open-ground mean
    if gmask.any():
        glin[~gmask] = np.median(glin[gmask], axis=0)
        gaoc[~gmask] = 1.0
        gvis[~gmask] = 1.0
    glum = glin @ np.array([0.2126, 0.7152, 0.0722])
    gscale = max(float(np.percentile(glum, 99.7)) * 1.15, 1e-4)
    save('ground', A, cube(glin, gscale), np.clip(gvis, 0, 1))
    save('ground-ao', A, np.repeat(np.clip(gaoc, 0, 1)[..., None], 3, axis=2))
    manifest['ground']['scale'] = gscale
json.dump(manifest, open(os.path.join(WORK, 'manifest.json'), 'w'), indent=1)
print(f'bake: done, scale {scale:.4f}, covered {mask.mean() * 100:.1f}% of the atlas')
