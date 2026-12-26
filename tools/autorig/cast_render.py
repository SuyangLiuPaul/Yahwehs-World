"""CPU contact sheets and 600 x 760 plates. Run from repo root with NUMBA_NUM_THREADS=1."""
import io, sys, math
from PIL import Image
from numba import njit
from cast_glb import Rotation, Rig, CAST, Path, np, subprocess

OUT = Path.home()/'Builds/codex-world/cast-shots'
@njit
def raster(buf, depth, verts, faces, tex, cutoff):
    h,w = depth.shape
    for i,j,k in faces:
        a,b,c = verts[i],verts[j],verts[k]
        x,y = a[0],a[1]
        dx,dy,ex,ey = b[0]-x,b[1]-y,c[0]-x,c[1]-y
        det = dx*ey-ex*dy
        if abs(det)<1e-8: continue
        for row in range(max(0,math.ceil(min(y,b[1],c[1]))), min(h,1+math.floor(max(y,b[1],c[1])))):
            for col in range(max(0,math.ceil(min(x,b[0],c[0]))), min(w,1+math.floor(max(x,b[0],c[0])))):
                u = ((col-x)*ey-(row-y)*ex)/det
                v = ((row-y)*dx-(col-x)*dy)/det
                t = 1-u-v
                if min(u,v,t)<-1e-6:continue
                z = t*a[2]+u*b[2]+v*c[2]
                if z>=depth[row,col]:continue
                tx = int((t*a[3]+u*b[3]+v*c[3])%1*tex.shape[1])
                ty = int((t*a[4]+u*b[4]+v*c[4])%1*tex.shape[0])
                if tex[ty,tx,3]<cutoff:continue
                depth[row,col]=z
                for l in range(3):
                    colr=(t*a[5+l]+u*b[5+l]+v*c[5+l])*(tex[ty,tx,l]/255)**2.2
                    # Filmic shoulder
                    val=colr*(2.51*colr+.03)/(colr*(2.43*colr+.59)+.14)
                    buf[row,col,l]=min(255,255*val**.45455)

def unit(x):
    return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)

class Model:
    def __init__(self,r):
        self.r=r
        self.parts=[]
        pts=[]
        for name,i,p,a in r.parts():
            mat = r.g['materials'][p['material']]
            m = mat['pbrMetallicRoughness']
            tex=np.full((1,1,4),255,np.uint8)
            if 'baseColorTexture' in m:
                texture=r.g['textures'][m['baseColorTexture']['index']]
                img=r.g['images'][texture.get('source',texture.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))]
                tex=np.asarray(Image.open(io.BytesIO(r.view(img['bufferView']))).convert('RGBA'))
            f=r.read(p['indices']).reshape(-1,3).astype(np.int32)
            tint=np.array(m.get('baseColorFactor',[1]*4)[:3])*a.get('COLOR_0',np.ones((1,3)))[:,:3]
            self.parts.append((i,a,tex,f,tint,mat.get('alphaCutoff',.3)*255 if mat.get('alphaMode')=='MASK' else 0))
            pts.append(r.positions(r.bind,i,a))
        pts=np.vstack(pts)
        self.h=np.ptp(pts[:,1])
        self.mid=(pts.min(0)+pts.max(0))*.5

    def pose(self,w):
        out=[]
        for i,a,tex,f,tint,cut in self.parts:
            mat=self.r.skin(w,i,a)
            v=(mat[...,:3]@a['POSITION'][...,None])[...,0]+mat[...,3]
            n=unit((mat[...,:3]@a['NORMAL'][...,None])[...,0])
            out.append((v,n,a['TEXCOORD_0'],tex,f,tint,cut))
        return out

    def shadow(self,parts):
        # Sample a small area key. In the browser the light uses PCF.
        occlusion=[np.zeros(len(p[0])) for p in parts]
        for direction in [[2.4,3.4,2.8],[2.0,3.6,3.1],[2.8,3.2,2.6]]:
            front=unit(direction)
            right=unit(np.cross([0,1,0],front))
            cam=np.stack([right,np.cross(front,right),front]).T
            buf=np.zeros((1024,1024,3),np.uint8)
            depth=np.full((1024,1024),np.inf)
            coords=[]
            for v,n,uv,tex,f,tint,cut in parts:
                p=(v-self.mid)@cam
                p[:,:2]=p[:,:2]*500+512
                p[:,2]*=-1
                coords.append(p)
                raster(buf,depth,np.ascontiguousarray(np.c_[p,uv,n*0]),f,tex,float(cut))
            for j,p in enumerate(coords):
                x,y=np.rint(p[:,:2]).astype(int).clip(1,1022).T
                for dx,dy in [(0,0),(1,0),(0,1),(-1,0),(0,-1)]:
                    occlusion[j]+=(depth[y+dy,x+dx]+.004<p[:,2])/15
        return [(v,n,uv,tex,f,tint*(1-.47*o[:,None]),cut)
                for (v,n,uv,tex,f,tint,cut),o in zip(parts,occlusion)]

    def render(self,parts,angle=0,size=(300,380),target=None,span=None,card=False):
        w,h=size
        H=self.h
        mid=self.mid.copy()
        if card:
            parts=self.shadow(parts)
            pts=np.vstack([p[0] for p in parts])
            mid=(pts.min(0)+pts.max(0))*.5
            H=np.ptp(pts[:,1])
        if target is not None:mid=target
        a=np.radians(angle)
        dist=(span/(2*np.tan(np.pi/12))) if span else H*(2.1 if card else 2.2)
        eye=np.array([dist*np.sin(a),0 if span else H*(.22 if card else .2),dist*np.cos(a)])
        front=unit(eye)
        right=unit(np.cross([0,1,0],front))
        up=np.cross(front,right)
        cam=np.stack([right,up,front]).T
        buf=np.full((h,w,3),[11,22,34],np.uint8)
        depth=np.full((h,w),np.inf)
        focal=h/(2*np.tan(np.pi/12))
        if not span:
            row=np.arange(h)[:,None]
            z=front[1]+(row-h/2)/focal*up[1]
            d=(mid[1]+eye[1])/np.maximum(1e-7,z)
            fwd=dist-d*(up[1]-(row-h/2)/focal*front[1])
            side=(np.arange(w)-w/2)*d/focal
            floor=fwd**2+side**2<36
            ground=40+np.clip((h-row)/h*28,0,17)
            shade=np.zeros_like(side)
            for sign in [-1,1]:
                x=sign*.12*np.cos(a)-.05*np.sin(a)
                y=sign*.12*np.sin(a)+.05*np.cos(a)
                shade+=.45*np.exp(-((fwd-y)**2/.028+(side-x)**2/.016))
            for v,*_ in parts:
                if v[:,1].min()>.015:continue
                for sign in [-1,1]:
                    patch=v[(v[:,1]<.015)&(v[:,0]*sign>0)]
                    if not len(patch):continue
                    for pt in patch[::max(1,len(patch)//7)]:
                        x=(pt-mid)@right
                        y=(pt-mid)@np.array([np.sin(a),0,np.cos(a)])
                        shade+=.16*np.exp(-((fwd-y)**2+(side-x)**2)/.0036)
            shade+=.16*np.exp(-((fwd+.08)**2+side**2)*5)
            buf[floor]=((ground[:,:,None]+[-1,11,29])*(1-np.minimum(.92,shade[:,:,None])))[floor]
        for v,n,uv,tex,f,tint,cut in parts:
            p=(v-mid-eye)@cam
            p[:,2]*=-1
            p[:,:2]=p[:,:2]/p[:,2,None]*[focal,-focal]+[w/2,h/2]
            nn=n@cam if not card else n
            light=(.25+nn[:,1:2]*.125)*[.9,.95,1.11]
            for vec,color in [([2.4,3.4,2.8],[.83,.74,.63]),([-2.6,1.6,-1.4],[.15,.18,.23]),([-.6,2.2,-3.4],[.44,.38,.32])]:
                light+=np.maximum(0,nn@unit(vec))[:,None]*color
            raster(buf,depth,np.ascontiguousarray(np.c_[p,uv,light*tint]),f,tex,float(cut))
        return Image.fromarray(buf)

def review(name,r,folder,full):
    folder.mkdir(exist_ok=True,parents=True)
    model=Model(r)
    w=r.world('idle',[.5])[0]
    parts=model.pose(w)
    card=model.render(parts,50.4,(1200,1520),card=True).resize((600,760),Image.Resampling.LANCZOS)
    card.save(folder/f'{name}.jpg',quality=92)
    sheet=Image.new('RGB',(1200,760))
    for k,a in enumerate([0,45,90,180]):
        sheet.paste(model.render(parts,a),(k*300,0))
    def joint(n):return w[r.ids[n],:3,3]
    head=joint('Head')+[0,.08,.03]
    for k,(a,point,span) in enumerate([(15,head,.32),(28,joint('Neck')-[0,.12,0],.69),(55,joint('LeftHand')-[0,.04,0],.37),(30,[0,.19,.07],.57)]):
        sheet.paste(model.render(parts,a,(300,380),point,span),(k*300,380))
    sheet.save(folder/f'{name}-study.jpg',quality=94)
    if full:
        for c in r.clips:
            poses=r.world(c,np.arange(8)*r.duration(c)/8)
            sheet=Image.new('RGB',(8*208,4*384))
            close=Image.new('RGB',(8*208,4*240))
            for j,w in enumerate(poses):
                parts=model.pose(w)
                for k,a in enumerate([0,45,90,180]):
                    sheet.paste(model.render(parts,a,(208,384)),(j*208,k*384))
                for k,(a,point,span) in enumerate([(15,joint('Head')+[0,.08,.03],.32),(28,joint('Neck')-[0,.12,0],.69),(55,joint('LeftHand')-[0,.04,0],.37),(30,[0,.19,.07],.57)]):
                    close.paste(model.render(parts,a,(208,240),point,span),(j*208,k*240))
            for suffix,img in [('',sheet),('-detail',close)]:
                img.save(folder/f'{name}-{c}{suffix}.jpg',quality=92)

def crowd_plate():
    """Render the full man and both baked meshes on the crowd bench palette."""
    import os
    os.environ.setdefault('OPENCV_IO_ENABLE_OPENEXR','1')
    import cv2
    import json
    cv2.setNumThreads(1)
    base=Path('public/models/crowd')
    meta=json.loads((base/'man.json').read_text())
    atlas=np.asarray(Image.open(base/meta['atlas']).convert('RGBA'))
    m=Model(Rig(base/'man-full.glb'))
    tiers=[]
    for lod in meta['lods']:
        r=Rig(base/lod['mesh'])
        _,_,p,a=next(r.parts())
        f=r.read(p['indices']).reshape(-1,3).astype(np.int32)
        def read(file):
            data=cv2.imread(str(base/file),-1)[::-1,:,:3][:,:,::-1]
            return data.reshape(lod['frames'],-1,3)[:,:lod['verts']].astype(float)
        tiers.append((read(lod['pos']),read(lod['nrm'])/127.5-1,a['TEXCOORD_0'],f))
    rng=np.random.default_rng(12345)
    w,h=1200,1520
    buf=np.full((h,w,3),[191,211,230],np.uint8)
    buf[319:]=[171,149,111]
    depth=np.full((h,w),np.inf)
    for row in range(29):
        for col in range(-row-1,row+2):
            x=col*1.19+rng.uniform(-.41,.41)
            z=1.99+1.42*row+rng.uniform(-.34,.34)
            if row==0:x=col*1.19
            if abs(x)>.43*z+.4:continue
            phase=rng.integers(0,31)
            yaw=rng.uniform(-.47,.47)
            scale=rng.uniform(.945,1.035)
            R=Rotation.from_euler('y',yaw).as_matrix()
            if row<4:
                parts=m.pose(m.r.world('walk',[m.r.duration('walk')*phase/31])[0])
            else:
                v,n,uv,f=tiers[int(row>14)]
                parts=[(v[phase],n[phase],uv,atlas,f,np.ones((1,3)),0)]
            for v,n,uv,tex,f,tint,cut in parts:
                p=(v-m.mid*[1,0,1])@R.T*scale
                p[:,2]=z-p[:,2]
                p[:,:2]=(p[:,:2]+[x,-1.62])/p[:,2,None]*[1440,-1440]+[w/2,318]
                nn=n@R.T
                light=(.29+.09*nn[:,1:2])*[1,1,1.07]+np.maximum(0,nn@unit([.6,.9,.4]))[:,None]*[.7,.61,.52]
                raster(buf,depth,np.ascontiguousarray(np.c_[p,uv,light*tint]),f,tex,float(cut))
    Image.fromarray(buf).resize((600,760),Image.Resampling.LANCZOS).save(OUT/'full/crowd.jpg',quality=92)

def viewport_studies():
    """The viewer canvas, excluding the surrounding web page. Language independent."""
    dst=OUT/'viewports'
    dst.mkdir(exist_ok=True)
    for name in CAST:
        for folder,widths in [('far',[375]),('',[768,1440])]:
            r=Rig(Path('public/models/springs')/folder/(name+'.glb'))
            model=Model(r)
            parts=model.shadow(model.pose(r.world('idle',[.5])[0]))
            for width in widths:
                height={375:812,768:1024,1440:900}[width]
                img=model.render(parts,0,(min(560,width-24)-34,min(420,round(height*.52))))
                img.save(dst/f'{width}x{height}-{name}.png')
    for name in ['traveller-v1','shepherd-v1']:
        model=Model(Rig('public/models/'+name+'.glb'))
        c=next(iter(model.r.clips))
        sheet=Image.new('RGB',(8*180,4*350))
        for j,w in enumerate(model.r.world(c,np.arange(8)*model.r.duration(c)/8)):
            parts=model.pose(w)
            for i,a in enumerate([0,45,90,180]):
                sheet.paste(model.render(parts,a,(180,350)),(180*j,i*350))
        sheet.save(dst/f'{name}.jpg',quality=94)


if __name__ == '__main__':
    if len(sys.argv)<2:
        raise SystemExit('cast_render.py before|full|far|study|extras [name ...]')
    mode = sys.argv[1]
    if mode == 'extras':
        crowd_plate()
        viewport_studies()
    else:
        for name in (sys.argv[2:] or CAST):
            print(name,flush=True)
            src = Path('public/models/springs')/('far' if mode=='far' else '')/(name+'.glb')
            rig = Rig(subprocess.check_output(['git','show','8d85bd2:'+str(src)]) if mode=='before' else src)
            review(name,rig,OUT/mode,mode in ('full','far','before'))
