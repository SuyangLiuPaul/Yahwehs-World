"""Offline glTF sampling for the gallery rigs. Coordinates are world Y up, metres before display scaling."""
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation, Slerp

CAST = ['elijah', 'man', 'old-man', 'woman', 'young-man']
HEIGHTS = dict(zip(CAST, [1.70, 1.72, 1.66, 1.62, 1.74]))
DT = {5126:'<f4', 5125:'<u4', 5123:'<u2', 5122:'<i2', 5121:'u1', 5120:'i1'}


class Rig:
    def __init__(self, src):
        raw = src if isinstance(src, bytes) else Path(src).read_bytes()
        end = 20 + struct.unpack_from('<I', raw, 12)[0]
        g = self.g = json.loads(raw[20:end])
        self.bin = raw[end+8:]
        self.decoded = {}
        if 'EXT_meshopt_compression' in g.get('extensionsRequired', []):
            # Decode the actual distributed walkers, including quantized animation.
            js = """
            import { MeshoptDecoder as d } from 'three/addons/libs/meshopt_decoder.module.js';
            import {readFileSync} from 'node:fs';
            await d.ready;
            const b=readFileSync(0), end=20+b.readUInt32LE(12);
            for(const view of JSON.parse(b.subarray(20,end)).bufferViews){
              const m=view.extensions?.EXT_meshopt_compression;
              if(!m)continue;
              const dst=Buffer.alloc(m.count*m.byteStride);
              d.decodeGltfBuffer(dst,m.count,m.byteStride,b.subarray(end+8+(m.byteOffset||0),end+8+(m.byteOffset||0)+m.byteLength),m.mode,m.filter);
              process.stdout.write(dst);
            }"""
            buf = subprocess.check_output(['node','--input-type=module','-e',js],input=raw)
            for i,v in enumerate(g['bufferViews']):
                if 'EXT_meshopt_compression' in v.get('extensions',{}):
                    self.decoded[i],buf = buf[:v['byteLength']],buf[v['byteLength']:]
        self.nodes = g['nodes']
        self.ids = {n['name'].split(':')[-1]:i for i,n in enumerate(self.nodes)}
        self.parent = {j:i for i,n in enumerate(self.nodes) for j in n.get('children',[])}
        self.clips = {a['name']:a for a in g.get('animations',[])}
        self.bind = self.world(None,[0])[0]
        if g.get('skins'):
            s = g['skins'][0]
            self.joints = s['joints']
            self.ibm = self.read(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)

    def view(self,i):
        v = self.g['bufferViews'][i]
        off = v.get('byteOffset',0)
        return self.decoded.get(i,self.bin[off:off+v['byteLength']])

    def read(self,i):
        a = self.g['accessors'][i]
        n = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        j = a['bufferView']
        dt = np.dtype(DT[a['componentType']])
        stride = self.g['bufferViews'][j].get('byteStride',n*dt.itemsize)
        x = np.ndarray((a['count'],n),dt,self.view(j),a.get('byteOffset',0),(stride,dt.itemsize))
        if a.get('normalized'):
            x = np.maximum(-1,x.astype(float)/np.iinfo(dt).max)
        return x[:,0] if n==1 else x

    def duration(self,clip):
        return max(self.read(s['input'])[-1] for s in self.clips[clip]['samplers'])

    def world(self,clip,times):
        values = {}
        if clip:
            a = self.clips[clip]
            for ch in a['channels']:
                s = a['samplers'][ch['sampler']]
                t,v = self.read(s['input']),self.read(s['output'])
                path = ch['target']['path']
                assert s.get('interpolation','LINEAR') in ('LINEAR','STEP')
                if s.get('interpolation')=='STEP':
                    x = v[np.maximum(0,np.searchsorted(t,times,side='right')-1)]
                elif len(t)==1:
                    x = v[0]
                elif path=='rotation':
                    x = Slerp(t,Rotation.from_quat(v))(np.clip(times,t[0],t[-1])).as_quat()
                else:
                    x = np.stack([np.interp(times,t,col) for col in v.T],axis=1)
                values[ch['target']['node'],path] = x
        w = np.tile(np.eye(4),(len(times),len(self.nodes),1,1))
        def visit(i):
            n = self.nodes[i]
            def value(key,default):
                return values.get((i,key),n.get(key,default))
            m = w[:,i]
            m[:,:3,3] = value('translation',[0,0,0])
            m[:,:3,:3] = Rotation.from_quat(value('rotation',[0,0,0,1])).as_matrix()*np.asarray(value('scale',[1,1,1]))[...,None,:]
            if i in self.parent:
                m[:] = w[:,self.parent[i]]@m
            for j in n.get('children',[]):
                visit(j)
        for i in self.g['scenes'][0]['nodes']:
            visit(i)
        return w

    def parts(self):
        for i,n in enumerate(self.nodes):
            if 'mesh' in n:
                mesh = self.g['meshes'][n['mesh']]
                for p in mesh['primitives']:
                    yield mesh['name'],i,p,{k:self.read(j) for k,j in p['attributes'].items()}

    def skin(self,w,i,a):
        if 'skin' not in self.nodes[i]:
            return w[i,:3,:]
        m = (w[self.joints]@self.ibm)[:,:3,:]
        return sum(m[j]*v[:,None,None] for j,v in zip(a['JOINTS_0'].T,a['WEIGHTS_0'].T))

    def positions(self,w,i,a):
        m = self.skin(w,i,a)
        return (m[...,:3]@a['POSITION'][...,None])[...,0]+m[...,3]
