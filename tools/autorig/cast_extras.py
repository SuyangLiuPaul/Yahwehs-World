"""Correct the two route rigs and bake the crowd's walk and idle from the new far man."""
import io
import os
os.environ.setdefault('OPENCV_IO_ENABLE_OPENEXR','1')
import cv2
from PIL import Image
from cast import Cast, SOURCE, ROOT, pack, rot, unit
from cast_glb import Rig, Path, np, subprocess, json, Rotation

cv2.setNumThreads(1)
CROWD=ROOT.parent/'crowd'

def staffage(name):
    path=ROOT.parent/(name+'-v1.glb')
    r=Rig(subprocess.check_output(['git','show',f'{SOURCE}:{path}']))
    binary=bytearray(r.bin)
    clip=next(iter(r.clips))
    a=r.clips[clip]
    for ch in a['channels']:
        target=ch['target']
        k=target['node']
        bone=r.nodes[k]['name']
        if bone not in ['Spine','neck','Head'] or target['path']!='rotation':continue
        s=a['samplers'][ch['sampler']]
        t=r.read(s['input'])
        w=r.world(clip,t)
        parent=w[:,r.parent[k],:3,:3]
        # Neck extension baked into Casual_Walk. Apply the inverse on
        # the child so the (already good) world-space gaze is preserved.
        R=w[:,k,:3,:3]
        if bone=='Spine':
            R=rot(-4)@R
        elif bone=='neck':
            parent=rot(-4)@parent
            R=rot(11)@R
        else:
            parent=rot(11)@parent
        q=Rotation.from_matrix(np.linalg.inv(parent)@R).as_quat()
        acc=r.g['accessors'][s['output']]
        off=r.g['bufferViews'][acc['bufferView']]['byteOffset']+acc['byteOffset']
        binary[off:off+q.size*4]=q.astype('<f4').tobytes()
    # The root was animated 5–10 cm above the bind floor. Ground each
    # sample on its lower sandal without changing the seated bind pose.
    hip=next(ch for ch in a['channels'] if ch['target']=={'node':r.ids['Hips'],'path':'translation'})
    s=a['samplers'][hip['sampler']]
    positions=r.read(s['output']).copy()
    _,i,_,attrs=next(r.parts())
    y=r.positions(r.bind,i,attrs)[:,1]
    soles={key:value[y<y.min()+.035] for key,value in attrs.items()}
    for j,w in enumerate(r.world(clip,r.read(s['input']))):
        positions[j,1]-=(r.positions(w,i,soles)[:,1].min()-y.min())/w[r.parent[r.ids['Hips']],1,1]
    acc=r.g['accessors'][s['output']]
    off=r.g['bufferViews'][acc['bufferView']]['byteOffset']+acc['byteOffset']
    binary[off:off+positions.nbytes]=positions.tobytes()
    path.write_bytes(pack(r.g,binary))

def simplify(r,level):
    # Keep the outer panel only at distance. The lining would consume the
    # silhouette budget. Decimate each material separately, preserving seams.
    targets={'base':(220,60),'Hands':(240,50),'Face':(560,120),'short02':(240,72),
             'beard_sigmund':(160,36),'Tunic':(930,196),'SleeveLeft':(220,52),
             'SleeveRight':(220,52),'Girdle0':(112,32),'Sash0':(48,12),'Sash1':(36,12)}
    parts=[]
    jobs=[]
    for name,i,p,a in r.parts():
        if name not in targets:continue
        f=r.read(p['indices']).reshape(-1,3)
        if name.startswith(('Tunic','Sleeve','Girdle','Sash')):
            f=f[(f<len(a['POSITION'])//2).all(1)]
        v=a['POSITION']
        # Collapse duplicate seam positions for the decimator.
        _,idx,remap=np.unique(v.round(6),axis=0,return_index=True,return_inverse=True)
        jobs.append([v[idx].ravel().tolist(),remap.ravel()[f].ravel().tolist(),targets[name][level]*3])
        parts.append((name,i,p,a,idx))
    js="""
    import {MeshoptSimplifier as s} from 'three/addons/libs/meshopt_simplifier.module.js';
    import {readFileSync} from 'node:fs';
    await s.ready;
    console.log(JSON.stringify(JSON.parse(readFileSync(0)).map(([v,f,n])=>
        Array.from(s.simplify(new Uint32Array(f),new Float32Array(v),3,n,1)[0]))));
    """
    result=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],input=json.dumps(jobs).encode()))
    pos=[];norm=[];uv=[];faces=[];joints=[];weights=[]
    for (name,i,p,a,idx),tri in zip(parts,result):
        sel,remap=np.unique(idx[tri],return_inverse=True)
        faces.append(remap.ravel()+sum(map(len,pos)))
        pos.append(a['POSITION'][sel])
        norm.append(a['NORMAL'][sel])
        joints.append(a['JOINTS_0'][sel])
        weights.append(a['WEIGHTS_0'][sel])
        coords=a['TEXCOORD_0'][sel].copy()
        if name in ['Face','Hands','base']:coords*=.5
        elif name=='short02':coords[:]=[.75,.75]
        elif name=='beard_sigmund':coords[:]=[.25,.75]
        elif name.startswith(('Girdle','Sash')):coords[:]=[.965,.47]
        else:coords=np.minimum(coords*.115,.42)+[.51,.01]
        uv.append(coords)
    return {'POSITION':np.vstack(pos),'NORMAL':np.vstack(norm),'TEXCOORD_0':np.vstack(uv),
            'JOINTS_0':np.vstack(joints),'WEIGHTS_0':np.vstack(weights)},np.concatenate(faces)

def bake():
    src=ROOT/'far/man.glb'
    (CROWD/'man-full.glb').write_bytes(src.read_bytes())
    r=Rig(src)
    atlas=np.zeros((1024,1024,3),'u1')
    atlas[512:,:512]=[63,44,32]
    atlas[512:,512:]=[57,37,27]
    atlas[:512,512:]=[92,55,30]
    for name,i,p,a in r.parts():
        if name not in ['Face','Tunic']:continue
        m=r.g['materials'][p['material']]['pbrMetallicRoughness']
        im=r.g['images'][r.g['textures'][m['baseColorTexture']['index']]['source']]
        size=512 if name=='Face' else 456
        img=Image.open(io.BytesIO(r.view(im['bufferView']))).convert('RGB').resize((size,size))
        start=0 if name=='Face' else 512
        atlas[:size,start:start+size]=np.asarray(img)*np.power(m['baseColorFactor'][:3],1/2.2)
    Image.fromarray(atlas).save(CROWD/'man-atlas.png')
    meta={'source':'man-full.glb','srcFps':14,'atlas':'man-atlas.png','facing':[0,0,1],'lods':[],'clips':{}}
    meta['height']=float(np.ptp(np.vstack([a['POSITION'] for _,_,_,a in r.parts()])[:,1]))
    for level in range(2):
        a,f=simplify(r,level)
        v=a['POSITION']
        g=Cast.__new__(Cast)
        g.b=bytearray()
        g.g={'asset':{'version':'2.0'},'buffers':[],'accessors':[],'bufferViews':[],'scene':0,
             'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':'crowd'}]}
        attrs={key:g.acc(a[key],bounds=key=='POSITION') for key in ['POSITION','NORMAL','TEXCOORD_0']}
        g.g['meshes']=[{'name':'crowd','primitives':[{'attributes':attrs,'indices':g.acc(f,5123)}]}]
        prefix='man-lod'+str(level)
        (CROWD/(prefix+'.glb')).write_bytes(pack(g.g,g.b))
        W=min(2048,1<<(len(v)-1).bit_length())
        rows=(len(v)+W-1)//W
        frames=[]
        for clip,n in [('walk',32),('idle',86)]:
            duration=float(r.duration(clip))
            poses=r.world(clip,np.linspace(0,duration,n))
            ps=[]
            first=len(frames)
            for pose in poses:
                M=r.skin(pose,next(r.parts())[1],a)
                pos=(M[:,:,:3]@v[:,:,None])[:,:,0]+M[:,:,3]
                normal=unit((M[:,:,:3]@a['NORMAL'][:,:,None])[:,:,0])
                ps.append(pos)
                frame=np.zeros((rows*W,6),np.float32)
                frame[:len(v)]=np.hstack([pos,normal*.5+.5])
                frames.append(frame)
            if level==0:
                meta['clips'][clip]={'first':first,'frames':n,'duration':duration,'fps':(n-1)/duration,
                                    'min':np.min(ps,(0,1)).tolist(),'max':np.max(ps,(0,1)).tolist()}
                if clip=='walk':meta['clips'][clip]['speed']=.712*.87/duration
        tex=np.array(frames).reshape(-1,W,6)[::-1]
        pos=np.dstack([tex[:,:,[2,1,0]],np.ones(tex.shape[:2],np.float32)])
        assert cv2.imwrite(str(CROWD/(prefix+'-pos.exr')),pos,[cv2.IMWRITE_EXR_TYPE,cv2.IMWRITE_EXR_TYPE_HALF])
        Image.fromarray(np.rint(tex[:,:,3:]*255).astype('u1')).save(CROWD/(prefix+'-nrm.png'))
        meta['lods'].append({'mesh':prefix+'.glb','pos':prefix+'-pos.exr','nrm':prefix+'-nrm.png',
            'verts':len(v),'tris':len(f)//3,'texWidth':W,'texHeight':len(tex),'rowsPerFrame':rows,'frames':len(frames),
            'bounds':{'min':v.min(0).tolist(),'max':v.max(0).tolist()}})
    (CROWD/'man.json').write_text(json.dumps(meta,indent=1)+'\n')

if __name__=='__main__':
    for name in ['shepherd','traveller']:staffage(name)
    bake()
