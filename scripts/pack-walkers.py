#!/usr/bin/env python3
"""Pack supervisor-supplied rigs using the existing texture packer, then the
same KHR_mesh_quantization used by tools/walk/lite-figures.py. No skin/node
transforms change: all position components already fit [-1,1], so normalized
SHORT preserves the skin's coordinate space (at most 0.03 mm error per axis).
Unchanged animation channels shared by every clip are redundant with the bind
pose and removed; moving channels and reset channels on moving bones remain.
"""
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('pack_figure', ROOT / 'scripts/pack-figure.py')
pack = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pack)
for name in ['man', 'priest', 'woman']:
    src = ROOT / 'handoff/walkers' / (name + '.glb')
    dst = ROOT / 'public/models/walkers' / (name + '.glb')
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, str(ROOT / 'scripts/pack-figure.py'), str(src), str(dst), '--colour', '256', '--maps', '128'], check=True)
    j, binary = pack.read_glb(dst)
    # These exports use tightly packed, unshared attribute views. Fail if the
    # exporter changes; silently quantizing an interleaved skin would corrupt it.
    blobs = {i: binary[v.get('byteOffset', 0):v.get('byteOffset', 0)+v['byteLength']] for i, v in enumerate(j['bufferViews'])}
    def values(index):
        a = j['accessors'][index]
        assert a['componentType'] == 5126 and 'byteStride' not in j['bufferViews'][a['bufferView']]
        width = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        return np.frombuffer(blobs[a['bufferView']], dtype='<f4', count=a['count']*width, offset=a.get('byteOffset',0)).reshape(-1,width)
    for mesh in j['meshes']:
        for primitive in mesh['primitives']:
            for semantic, index in primitive['attributes'].items():
                if semantic not in ['POSITION','NORMAL','TEXCOORD_0','WEIGHTS_0']:
                    continue
                a = j['accessors'][index]
                v = j['bufferViews'][a['bufferView']]
                assert sum(x.get('bufferView') == a['bufferView'] for x in j['accessors']) == 1
                f = values(index)
                signed = semantic in ['POSITION','NORMAL']
                assert f.min() >= (-1 if signed else 0) - 1e-6 and f.max() <= 1 + 1e-6
                limit = 32767 if semantic == 'POSITION' else 127 if semantic == 'NORMAL' else 255 if semantic == 'WEIGHTS_0' else 65535
                dtype = '<i2' if semantic == 'POSITION' else 'i1' if semantic == 'NORMAL' else 'u1' if semantic == 'WEIGHTS_0' else '<u2'
                q = np.rint(f * limit).astype(dtype)
                if semantic == 'WEIGHTS_0':
                    # Preserve a unit sum exactly; no accumulated skin shrink.
                    for row, original in zip(q, f):
                        largest = int(original.argmax())
                        row[largest] = int(row[largest]) + 255 - int(row.sum())
                a['componentType'] = 5122 if semantic == 'POSITION' else 5120 if semantic == 'NORMAL' else 5121 if semantic == 'WEIGHTS_0' else 5123
                a['normalized'] = True
                # Vertex attributes need a four-byte stride, including VEC3 shorts/bytes.
                rowbytes = q.shape[1] * q.dtype.itemsize
                stride = (rowbytes + 3) // 4 * 4
                padded = np.zeros((q.shape[0], stride), dtype=np.uint8)
                padded[:, :rowbytes] = q.view(np.uint8).reshape(q.shape[0], rowbytes)
                v['byteStride'] = stride
                blobs[a['bufferView']] = padded.tobytes()
                a['byteOffset'] = 0
                if 'min' in a: a['min'] = q.min(axis=0).astype(int).tolist()
                if 'max' in a: a['max'] = q.max(axis=0).astype(int).tolist()
    # Only drop a node/path when ALL clips leave it exactly at the authored bind
    # value. This keeps idle's resets for every limb animated by walk or speak.
    keep = set()
    for animation in j['animations']:
        for channel in animation['channels']:
            node, path = channel['target']['node'], channel['target']['path']
            default = j['nodes'][node].get(path, [0,0,0,1] if path == 'rotation' else [1,1,1] if path == 'scale' else [0,0,0])
            if not np.allclose(values(animation['samplers'][channel['sampler']]['output']), default, atol=1e-6):
                keep.add((node,path))
    for animation in j['animations']:
        animation['channels'] = [c for c in animation['channels'] if (c['target']['node'],c['target']['path']) in keep]
        samplers = sorted({c['sampler'] for c in animation['channels']})
        for c in animation['channels']: c['sampler'] = samplers.index(c['sampler'])
        animation['samplers'] = [animation['samplers'][i] for i in samplers]
    # Prune unused accessor/view bytes left by redundant animation tracks.
    used = set()
    for mesh in j['meshes']:
        for p in mesh['primitives']:
            used.update(p['attributes'].values())
            if 'indices' in p: used.add(p['indices'])
    for s in j['skins']: used.add(s['inverseBindMatrices'])
    for a in j['animations']:
        for s in a['samplers']: used.update([s['input'],s['output']])
    remap = {old:new for new,old in enumerate(sorted(used))}
    for mesh in j['meshes']:
        for p in mesh['primitives']:
            p['attributes'] = {k:remap[v] for k,v in p['attributes'].items()}
            if 'indices' in p: p['indices'] = remap[p['indices']]
    for s in j['skins']: s['inverseBindMatrices'] = remap[s['inverseBindMatrices']]
    for a in j['animations']:
        for s in a['samplers']:
            s['input'],s['output'] = remap[s['input']],remap[s['output']]
    j['accessors'] = [j['accessors'][i] for i in sorted(used)]
    views = sorted({a['bufferView'] for a in j['accessors']} | {i['bufferView'] for i in j.get('images',[])})
    viewmap = {old:new for new,old in enumerate(views)}
    output = bytearray()
    for old in views:
        output += b'\0' * (-len(output)%4)
        v = j['bufferViews'][old]
        v['byteOffset'],v['byteLength'] = len(output),len(blobs[old])
        output += blobs[old]
    for a in j['accessors']: a['bufferView'] = viewmap[a['bufferView']]
    for i in j.get('images',[]): i['bufferView'] = viewmap[i['bufferView']]
    j['bufferViews'] = [j['bufferViews'][i] for i in views]
    j['buffers'][0]['byteLength'] = len(output)
    for key in ['extensionsUsed','extensionsRequired']:
        j[key] = sorted(set(j.get(key,[]) + ['KHR_mesh_quantization']))
    pack.write_glb(dst,j,bytes(output))
    print(f'{name}: {src.stat().st_size:,} -> {dst.stat().st_size:,} bytes; {len(keep)} animated node/path pairs kept')
