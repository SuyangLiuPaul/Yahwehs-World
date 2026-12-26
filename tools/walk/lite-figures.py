#!/usr/bin/env python3
"""Smaller copies of the six figures aboard the ark, for the gallery build only (2026-11-22).

    python3 -I tools/walk/lite-figures.py            writes public/lite/models/<name>.glb and prints the sizes

The gallery's dist/ has a 300 MiB cap (scripts/verify-gallery.mjs) and the five walks had to fit in what was left of it.
The ark's six generated figures (Higgsfield -> Tripo, public/models/<name>.glb, provenance in handoff/MANIFEST-assets.md)
were 5.6 MB of it. These copies are the same meshes, written smaller:

  * geometry: KHR_mesh_quantization, which three.js's GLTFLoader reads natively. Positions as 16-bit integers (a uniform
    scale and an offset on a child node put them back: at a 1.7 m figure one step is 0.03 mm), normals as 8-bit, texture
    coordinates as 16-bit, indices as 16-bit (every mesh has fewer than 65,536 vertices). Nothing is decimated.
  * the base-colour picture at 1024 px (1536 in the originals; 512 for the 30 cm dove and the raven), JPEG quality 80.
    The two 512 px maps (metal/roughness, normal) are kept byte for byte.

The originals stay where they are: the full surface and the figures page read them. The gallery build publishes these
under the originals' names (public/lite/ mirrors the paths it stands in for: scripts/lib/vite-gallery-surface.mjs, LITE), so
src/walk/ark.ts is unchanged. The tabernacle's film has a lite copy there too, made with:
    ffmpeg -i public/film/tabernacle-court-v1.mp4 -vf scale=960:720 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p \
           -movflags +faststart -an public/lite/film/tabernacle-court-v1.mp4
(1280x960 at 1.2 Mbit/s for a clip the intro shows at most 520 px wide: 680 KiB -> 352 KiB).
"""
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'public/models'
OUT = ROOT / 'public/lite/models'
FIGURES = {'ox': 1024, 'camel': 1024, 'man': 1024, 'woman': 1024, 'dove': 512, 'raven': 512,
           # the tabernacle's people and animals (2026-11-22 walks spec §3.1): the priests, a lamb and a goat
           'priest': 1024, 'lamb': 768, 'goat': 768}

FLOAT, BYTE, USHORT_, SHORT, UINT = 5126, 5120, 5123, 5122, 5125
NP = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5122: np.int16, 5120: np.int8}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def read_glb(path):
    b = path.read_bytes()
    magic, version, _ = struct.unpack('<4sII', b[:12])
    assert magic == b'glTF' and version == 2, path
    jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    bl = struct.unpack('<I', b[20 + jl:24 + jl])[0]
    return j, b[28 + jl:28 + jl + bl]


def view(j, binary, bv_index):
    bv = j['bufferViews'][bv_index]
    off = bv.get('byteOffset', 0)
    return binary[off:off + bv['byteLength']]


def accessor(j, binary, i):
    a = j['accessors'][i]
    bv = j['bufferViews'][a['bufferView']]
    dt = np.dtype(NP[a['componentType']])
    w = WIDTH[a['type']]
    stride = bv.get('byteStride', w * dt.itemsize)
    assert stride % dt.itemsize == 0, 'a stride that is not a whole number of components is not handled'
    raw = view(j, binary, a['bufferView'])
    per = stride // dt.itemsize
    arr = np.frombuffer(raw, dtype=dt, count=a['count'] * per - (per - w), offset=a.get('byteOffset', 0))
    arr = np.lib.stride_tricks.as_strided(arr, shape=(a['count'], w), strides=(stride, dt.itemsize)) if w > 1 or per > 1 else arr
    return np.array(arr) if w > 1 else np.array(arr).reshape(-1)


def lite(name, size):
    j, binary = read_glb(SRC / f'{name}.glb')
    assert len(j['meshes']) == 1 and len(j['meshes'][0]['primitives']) == 1 and len(j['nodes']) == 1, f'{name}: not the single-mesh layout this expects'
    prim = j['meshes'][0]['primitives'][0]
    pos = accessor(j, binary, prim['attributes']['POSITION']).astype(np.float64)
    nor = accessor(j, binary, prim['attributes']['NORMAL']).astype(np.float64)
    uv = accessor(j, binary, prim['attributes']['TEXCOORD_0']).astype(np.float64)
    idx = accessor(j, binary, prim['indices'])
    assert len(pos) < 65536 and uv.min() >= 0 and uv.max() <= 1, name

    lo, hi = pos.min(0), pos.max(0)
    centre = (lo + hi) / 2
    step = float((hi - lo).max() / 2 / 32767)
    qpos = np.round((pos - centre) / step).astype(np.int16)
    n = nor / np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-12)
    qnor = np.zeros((len(n), 4), np.int8)
    qnor[:, :3] = np.round(n * 127).astype(np.int8)
    quv = np.round(uv * 65535).astype(np.uint16)
    qidx = idx.astype(np.uint16)

    pieces, views, accessors = [], [], []

    def add(data, target=None, stride=None):
        while sum(len(p) for p in pieces) % 4:
            pieces.append(b'\0')
        off = sum(len(p) for p in pieces)
        pieces.append(data)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target:
            v['target'] = target
        if stride:
            v['byteStride'] = stride
        views.append(v)
        return len(views) - 1

    def acc(bv, ctype, count, typ, normalized=False, mn=None, mx=None):
        a = {'bufferView': bv, 'componentType': ctype, 'count': count, 'type': typ}
        if normalized:
            a['normalized'] = True
        if mn is not None:
            a['min'], a['max'] = mn, mx
        accessors.append(a)
        return len(accessors) - 1

    # a VEC3 of shorts is 6 bytes and of bytes 3: vertex attributes must start on 4-byte boundaries, so each is padded
    padded = np.zeros((len(qpos), 4), np.int16)
    padded[:, :3] = qpos
    a_pos = acc(add(padded.tobytes(), 34962, 8), SHORT, len(qpos), 'VEC3', mn=qpos.min(0).astype(int).tolist(), mx=qpos.max(0).astype(int).tolist())
    a_nor = acc(add(qnor.tobytes(), 34962, 4), BYTE, len(qnor), 'VEC3', normalized=True)
    a_uv = acc(add(quv.tobytes(), 34962, 4), USHORT_, len(quv), 'VEC2', normalized=True)
    a_idx = acc(add(qidx.tobytes(), 34963), USHORT_, len(qidx), 'SCALAR')

    images = []
    for k, img in enumerate(j['images']):
        data = view(j, binary, img['bufferView'])
        if k == j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index'] and max(Image.open(io.BytesIO(data)).size) > size:
            im = Image.open(io.BytesIO(data)).convert('RGB').resize((size, size), Image.LANCZOS)
            out = io.BytesIO()
            im.save(out, 'JPEG', quality=80, optimize=True, progressive=False)
            data = out.getvalue()
        images.append({'bufferView': add(data), 'mimeType': img.get('mimeType', 'image/jpeg')})

    node = j['nodes'][0]
    child = {'name': f'{node.get("name", name)}-dequantize', 'mesh': 0, 'translation': centre.tolist(), 'scale': [step, step, step]}
    parent = {k: v for k, v in node.items() if k != 'mesh'}
    parent['children'] = [1]
    prim_out = {'attributes': {'POSITION': a_pos, 'NORMAL': a_nor, 'TEXCOORD_0': a_uv}, 'indices': a_idx}
    if 'material' in prim:
        prim_out['material'] = prim['material']
    if 'mode' in prim:
        prim_out['mode'] = prim['mode']
    body = b''.join(pieces)
    body += b'\0' * (-len(body) % 4)
    out = {
        'asset': {**j['asset'], 'generator': f"{j['asset'].get('generator', '')}; tools/walk/lite-figures.py"},
        'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
        'scene': j.get('scene', 0), 'scenes': j['scenes'], 'nodes': [parent, child],
        'meshes': [{**{k: v for k, v in j['meshes'][0].items() if k != 'primitives'}, 'primitives': [prim_out]}],
        'materials': j['materials'], 'textures': j['textures'], 'images': images,
        'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(body)}],
    }
    if 'samplers' in j:
        out['samplers'] = j['samplers']
    js = json.dumps(out, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    glb = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(body)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(body), b'BIN\0') + body
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f'{name}.glb').write_bytes(glb)
    # the round trip, so a wrong offset fails here and not in a browser
    j2, b2 = read_glb(OUT / f'{name}.glb')
    back = accessor(j2, b2, j2['meshes'][0]['primitives'][0]['attributes']['POSITION'])
    err = np.abs(back * step + centre - pos).max()
    assert err <= step, f'{name}: position error {err}'
    return len((SRC / f'{name}.glb').read_bytes()), len(glb), err


if __name__ == '__main__':
    total = [0, 0]
    for name, size in FIGURES.items():
        a, b, err = lite(name, size)
        total[0] += a
        total[1] += b
        print(f'{name:6} {a / 1024:7.0f} KiB -> {b / 1024:6.0f} KiB   (largest position error {err:.1e} model units, under one quantization step)')
    print(f'total  {total[0] / 1048576:.2f} MiB -> {total[1] / 1048576:.2f} MiB')
    sys.exit(0)
