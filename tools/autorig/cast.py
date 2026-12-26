"""Re-tailor the gallery cast from the last committed MakeHuman originals.
Run from repository root: python3 tools/autorig/cast.py [name ...]
Requires the original git objects, NumPy, SciPy, Pillow. No external inputs.
"""
import io
import sys
from math import sin, cos, pi
from PIL import Image
from scipy.interpolate import PchipInterpolator
from cast_glb import CAST, Rig, Rotation, Path, np, json, struct, subprocess

SOURCE = '8d85bd26040c6ca052dd32587db0f5fb944c0113'
ROOT = Path('public/models/springs')
SIDES = [('Left',1),('Right',-1)]

def smooth(x):
    t = np.clip(x,0,1)
    return t*t*(3-2*t)

def rot(x=0,y=0,z=0):
    return Rotation.from_euler('xyz',[x,y,z],degrees=True).as_matrix()

def unit(v):
    return v/np.maximum(1e-10,np.linalg.norm(v,axis=-1,keepdims=True))

def encode(img,fmt='PNG'):
    buf=io.BytesIO()
    Image.fromarray(img).save(buf,format=fmt,quality=91)
    return buf.getvalue()

def pack(g,b):
    b=bytes(b)+b'\0'*(-len(b)%4)
    g['buffers']=[{'byteLength':len(b)}]
    j=json.dumps(g,separators=(',',':')).encode()
    j+=b' '*(-len(j)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(b),len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b

class Cast:
    def __init__(self,name,far=False):
        self.name=name
        self.far=far
        self.k=k=CAST.index(name)
        self.female=k==3
        self.src=r=Rig(subprocess.check_output(['git','show',f'{SOURCE}:{ROOT}/{name}.glb']))
        self.scale=1.49/r.bind[r.ids['Neck'],1,3]
        self.width=[1.025,1,.99,.92,.93][k]
        self.hem=[.155,.138,.108,.093,.33][k]
        self.b=bytearray()
        self.g={key:[] for key in ['nodes','meshes','materials','accessors','bufferViews','textures','images','animations']}
        self.g.update(asset={'version':'2.0','generator':'Yahwehs World / cast.py'},scene=0,scenes=[{'nodes':[0]}])
        self.g['nodes'].append({'name':'Cast','children':[]})
        self.textures={}
        self.bones={}
        self.origins={}
        self.parents={}
        def joint(n,p,xyz):
            j=len(self.bones)
            self.bones[n]=j
            self.origins[n]=np.array(xyz,float)
            self.parents[n]=p
            self.g['nodes'].append({'name':'mixamorig:'+n,'translation':(self.origins[n]-self.origins.get(p,0)).tolist()})
            self.g['nodes'][self.bones[p]+1 if p else 0].setdefault('children',[]).append(j+1)
        joint('Hips',None,[0,1,0])
        joint('Spine2','Hips',[0,1.27,0])
        joint('Neck','Spine2',[0,1.465,.017])
        joint('Head','Neck',self.point('Head'))
        for side,s in SIDES:
            joint(side+'Arm','Spine2',[s*.185*self.width,1.397,.015])
            joint(side+'ForeArm',side+'Arm',[s*.238*self.width,1.138,-.014])
            joint(side+'Hand',side+'ForeArm',[s*.26*self.width,.889,.05])
            joint(side+'Foot',None,[s*.115,.07,.013])
            joint(side+'Hem','Hips',[s*.12,.26,0])
        joint('Sash','Hips',[.085,1,.13])
        joint('Drape','Spine2',[0,1.26,-.14])
        ibm=np.tile(np.eye(4),(len(self.bones),1,1))
        ibm[:,3,:3]=-np.array(list(self.origins.values()))
        self.g['skins']=[{'inverseBindMatrices':self.acc(ibm.reshape(-1,16)),'joints':list(range(1,len(self.bones)+1)),'skeleton':0}]
        self.materials={}
        self.rng=np.random.default_rng(125+k)
        self.make_materials()
        self.skin()
        self.tailor()
        self.animate()

    def point(self,n):
        return self.src.bind[self.src.ids[n],:3,3]*self.scale

    def view(self,b):
        self.b.extend(bytes(-len(self.b)%4))
        views=self.g['bufferViews']
        views.append({'buffer':0,'byteOffset':len(self.b),'byteLength':len(b)})
        self.b.extend(b)
        return len(views)-1

    def acc(self,x,kind=5126,bounds=False):
        x=np.asarray(x,dtype={5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}[kind])
        a={'componentType':kind,'type':{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[1 if x.ndim==1 else x.shape[1]],'bufferView':self.view(x.tobytes()),'count':len(x)}
        if bounds:
            a.update(min=np.atleast_1d(x.min(0)).tolist(),max=np.atleast_1d(x.max(0)).tolist())
        self.g['accessors'].append(a)
        return len(self.g['accessors'])-1

    def texture(self,key):
        if key not in self.textures:
            if isinstance(key,int):
                r=self.src
                im=r.g['images'][r.g['textures'][key]['source']]
                b=r.view(im['bufferView'])
                if self.far:
                    img=Image.open(io.BytesIO(b))
                    img.thumbnail((384,384),Image.Resampling.LANCZOS)
                    b=encode(np.asarray(img),'PNG' if 'A' in img.mode else 'JPEG')
            else:
                b=self.maps[key]
            i=len(self.textures)
            self.g['images'].append({'bufferView':self.view(b),'mimeType':'image/png' if b.startswith(b'\x89') else 'image/jpeg'})
            self.g['textures'].append({'source':i})
            self.textures[key]=i
        return {'index':self.textures[key]}

    def material(self,name,color,tex=None,normal=None,rough=.86,alpha=None):
        m={'baseColorFactor':list(color)+[1],'roughnessFactor':rough,'metallicFactor':0}
        mat={'name':name,'pbrMetallicRoughness':m,'doubleSided':True}
        if tex is not None:m['baseColorTexture']=self.texture(tex)
        if normal and not self.far:mat['normalTexture']={**self.texture(normal[0]),'scale':normal[1]}
        if alpha is not None:mat.update(alphaMode='MASK',alphaCutoff=alpha)
        self.materials[name]=len(self.g['materials'])
        self.g['materials'].append(mat)

    def make_materials(self):
        k=self.k
        # The sclera and iris are mapped on the outer corneal surface.
        y,x=np.mgrid[-128:128,-128:128]/128
        d=np.hypot(x,y)
        angle=np.arctan2(y,x)
        fibers=(1+.16*np.sin(67*angle+np.sin(19*angle)+d*14)+.1*np.sin(133*angle+d*22))
        eye=np.where((d<.39)[...,None],np.array([95,56,31])*fibers[...,None]*(.42+.58*np.sin(d[...,None]*pi/.39)),np.array([201,183,164])*(1-.37*d[...,None]))
        eye[d<.16]=[21,14,12]
        eye[np.hypot(x-.134,y+.146)<.049]=[255,255,251]
        eye[np.hypot(x+.076,y-.21)<.024]=[202,174,145]
        noise=self.rng.normal(0,1,(512,512))
        self.maps={'eyes':encode(eye.clip(0,255).astype('u1')),'pores':encode(np.dstack([127+np.gradient(noise,axis=i)*34 for i in (0,1)]+[noise*0+246]).clip(0,255).astype('u1'),'JPEG')}
        self.material('Iris',[1,1,1],'eyes',rough=.23)
        for name,m in [(m['name'],m) for m in self.src.g['materials']]:
            p=m['pbrMetallicRoughness']
            tex=p['baseColorTexture']['index']
            color=p.get('baseColorFactor',[1]*4)[:3]
            normal=(m['normalTexture']['index'],.52) if 'normalTexture' in m else None
            if name=='Human.body':
                self.material(name,[[.85,.83,.84],[.95,.78,.63],[.96,.85,.72],[.96,.84,.76],[.87,.81,.78]][k],tex,('pores',.32),.79)
            elif name.startswith('Human.') and 'high-poly' not in name:
                self.material(name,color,tex,normal,.93,.39)
            elif name=='Tunic':
                self.material(name,[[.82,.68,.48],[.59,.37,.21],[.92,.83,.66],[.20,.32,.51],[.71,.65,.47]][k],tex,normal)
                self.material('Trim',[[.34,.18,.085],[.31,.125,.06],[.51,.36,.21],[.67,.48,.23],[.16,.23,.205]][k],tex,normal)
                self.material('Girdle',[[.17,.071,.032],[.21,.1,.042],[.29,.18,.099],[.48,.25,.12],[.26,.16,.077]][k],tex,normal,.65 if k==0 else .85)
            elif name=='Mantle':self.material(name,[.305,.182,.093],tex,normal)
            elif name=='Veil':self.material(name,[.89,.76,.57],tex,normal)

    def mesh(self,name,mat,v,f,uv,weights,n=None,color=None):
        v=np.asarray(v).reshape(-1,3)
        f=np.asarray(f).reshape(-1,3)
        if n is None:
            n=np.zeros_like(v)
            a,b,c=v[f].transpose(1,0,2)
            fn=unit(np.cross(b-a,c-a))
            for j in range(3):np.add.at(n,f[:,j],fn)
            n=unit(n)
        j=np.zeros((len(v),4),int)
        w=np.zeros((len(v),4))
        for col,(bone,value) in enumerate(weights.items()):
            j[:,col]=self.bones[bone]
            w[:,col]=np.asarray(value).ravel()
        w/=w.sum(1,keepdims=True)
        a={'POSITION':self.acc(v,bounds=True),'NORMAL':self.acc(n),'TEXCOORD_0':self.acc(np.asarray(uv).reshape(-1,2)),'JOINTS_0':self.acc(j,5121),'WEIGHTS_0':self.acc(w)}
        if color is not None:a['COLOR_0']=self.acc(np.broadcast_to(np.asarray(color).reshape(-1,3),(len(v),3)).clip(.01,1))
        p={'attributes':a,'indices':self.acc(f.ravel(),5123 if len(v)<65536 else 5125),'material':self.materials[mat]}
        self.g['nodes'][0]['children'].append(len(self.g['nodes']))
        self.g['nodes'].append({'name':name,'skin':0,'mesh':len(self.g['meshes'])})
        self.g['meshes'].append({'name':name,'primitives':[p]})

    def skin(self):
        r=self.src
        bones=np.array([r.nodes[j]['name'].split(':')[-1] for j in r.joints])
        for name,i,p,a in r.parts():
            mat=r.g['materials'][p['material']]['name']
            if not mat.startswith('Human.'):continue
            f=r.read(p['indices']).reshape(-1,3)
            v=a['POSITION'].astype(float)*self.scale
            n=a['NORMAL'].copy()
            uv=a['TEXCOORD_0'].copy()
            if name=='base':
                dominant=bones[a['JOINTS_0'][np.arange(len(v)),a['WEIGHTS_0'].argmax(1)]]
                head=(v[:,1]>1.398)&(abs(v[:,0])<.126)
                foot=v[:,1]<(self.hem+.068)
                hand=np.array(['Hand' in b or 'ForeArm' in b for b in dominant])
                valid=head|foot|hand
                # Keep faces intact at wrists, below the cuffs.
                f=f[valid[f].all(1)]
                idx,remap=np.unique(f,return_inverse=True)
                f=remap.reshape(-1,3)
                v,n,uv=v[idx],n[idx],uv[idx]
                head,foot,hand=head[idx],foot[idx],hand[idx]
                weights={}
                for side,s in SIDES:
                    mask=hand&(s*v[:,0]>0)
                    elbow=self.point(side+'ForeArm')
                    wrist=self.point(side+'Hand')
                    axis=unit(wrist-elbow)
                    dst=self.origins[side+'Hand']-self.origins[side+'ForeArm']
                    R=Rotation.align_vectors(unit(dst),axis)[0].as_matrix()
                    x=(v[mask]-wrist)@R.T
                    curl=smooth((-x[:,1]-.064)/.12)
                    x[:,0]-=s*(.024+.001*self.k)*curl**2
                    thumb=np.array(['Thumb' in b for b in dominant[idx][mask]])
                    x[:,2]-=thumb*.014*smooth((-x[:,1]+.015)/.09)
                    x[:,1]-=thumb*.014
                    x[:,2]-=.006*curl
                    x[:,2]*=1-.32*curl
                    v[mask]=x+self.origins[side+'Hand']
                    n[mask]=n[mask]@R.T
                    h=smooth((.935-v[:,1])/.068)
                    weights[side+'Hand']=mask*h
                    weights[side+'ForeArm']=mask*(1-h)
                    mask=foot&(s*v[:,0]>0)
                    ankle=self.point(side+'Foot')
                    R=rot(y=s*(8 if s==1 else 14))
                    v[mask]=(v[mask]-ankle)@R.T+[s*.115,ankle[1],.013]
                    v[mask,0]-=s*.029*smooth((v[mask,1]-.09)/.24)
                    n[mask]=n[mask]@R.T
                    weights[side+'Foot']=mask*1.
                # Roll the shoulder cut down inside the neckline, retaining the
                # continuous neck under it even at maximum turn.
                rim=smooth((abs(v[:,0])-.047)/.043)*head*(1-smooth((v[:,1]-1.505)/.04))
                v[:,1]-=.083*rim
                v[:,0]*=1-.19*rim
                hw=smooth((v[:,1]-1.465)/.066)
                weights.update(Head=head*hw,Neck=head*(1-hw))
                color=np.ones_like(v)
                # Occlusion just inside the neckline and the cuffs.
                color*=np.where(head,.68+.32*smooth((v[:,1]-1.44)/.1),np.where(hand,.72+.28*smooth((.985-v[:,1])/.095),1))[:,None]
                color[:,1:]-=.12*np.exp(-((abs(v[:,0])-.076)/.014)**2-((v[:,1]-1.595)/.046)**2)[:,None]
                # Pack by vertex so each vertex has at most four influences.
                if self.female:
                    root=smooth((v[:,1]-1.687+.042*(v[:,0]/.073)**2)/.015)*head
                    color*=1-.95*root[:,None]
                self.body(v,f,uv,n,color,weights)
                continue
            if name=='faun_beard':continue
            if name=='beard_sigmund' and self.k==0:
                v[:,1]-=.051*smooth((1.544-v[:,1])/.055)
                v[:,2]+=.01*smooth((1.546-v[:,1])/.058)
            if name=='high-poly':
                mat='Iris'
                for s in [-1,1]:
                    mask=s*v[:,0]>0
                    centre=v[mask][v[mask,2].argmax()]
                    uv[mask]=(v[mask,:2]-centre[:2])*[31,-31]+[.5,.5]
            self.mesh(name,mat,v,f,uv,{'Head':1},n)
            if not self.far and ('short' in name or 'beard' in name):
                # Short, tapered cards at sampled roots, swept along the scalp.
                count=1700 if 'short' in name else 780
                root=self.rng.integers(0,len(f),count)
                tri=f[root]
                bary=self.rng.dirichlet([1,1,1],count)
                x=(v[tri]*bary[:,:,None]).sum(1)
                sample=(uv[tri]*bary[:,:,None]).sum(1)
                tex=r.g['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
                im=r.g['images'][r.g['textures'][tex]['source']]
                alpha=np.array(Image.open(io.BytesIO(r.view(im['bufferView']))).convert('RGBA'))[:,:,3]
                covered=alpha[(sample[:,1]%1*len(alpha)).astype(int),(sample[:,0]%1*alpha.shape[1]).astype(int)]>150
                x,tri,bary=x[covered],tri[covered],bary[covered]
                count=len(tri)
                N=unit((n[tri]*bary[:,:,None]).sum(1))
                comb=np.array([-.27,-1,-.45]) if 'short' in name else np.array([.1,-1,.02])
                flow=unit(comb-N*(N@comb)[:,None]+.24*self.rng.normal(size=x.shape))
                span=unit(np.cross(N,flow))*.00034
                end=x+flow*self.rng.uniform(.003,.008,(count,1))+N*.0016
                verts=np.stack([x-span,x+span,end],axis=1)
                shade=[.084,.048,.027] if self.k!=2 else [.66,.62,.55]
                self.material(name+' wisps',shade)
                self.mesh(name+' wisps',name+' wisps',verts,np.arange(3*count),np.zeros((count*3,2)),{'Head':1},np.repeat(N,3,axis=0),self.rng.uniform(.46,1,(count,1)).repeat(3,0)*np.ones(3))

    def body(self,v,f,uv,n,color,weights):
        for part,bones in [('base',['LeftFoot','RightFoot']),('Hands',['LeftHand','RightHand','LeftForeArm','RightForeArm']),('Face',['Neck','Head'])]:
            keep=sum(weights[b] for b in bones)>0
            idx,remap=np.unique(f[keep[f].all(1)],return_inverse=True)
            self.mesh(part,'Human.body',v[idx],remap,uv[idx],{b:weights[b][idx] for b in bones},n[idx],color[idx])

    def shell(self,name,mat,v,weights,thickness=.003,closed=True,shade=1,tile=.42):
        """Tailored grid. Return along the lining and join both turned edges."""
        rows,cols,_=v.shape
        idx=np.arange(rows*cols).reshape(rows,cols)
        left=idx if closed else idx[:,:-1]
        right=np.roll(idx,-1,axis=1) if closed else idx[:,1:]
        def strip(a,b):
            return np.stack([a[:-1],b[:-1],b[1:],a[1:]],axis=-1).reshape(-1,4)
        outer=strip(left,right)
        # Around the surface: increasing angle then increasing height.
        da=np.roll(v,-1,axis=1)-np.roll(v,1,axis=1)
        if not closed:
            da[:,0]=v[:,1]-v[:,0]
            da[:,-1]=v[:,-1]-v[:,-2]
        normal=unit(np.cross(da,np.gradient(v,axis=0)))
        inner=v-normal*thickness
        count=rows*cols
        quads=[outer,outer[:,::-1]+count]
        for edge in (np.stack([right[0],left[0]],axis=1),np.stack([left[-1],right[-1]],axis=1)):
            quads.append(np.c_[edge,edge[:,::-1]+count])
        if not closed:
            for edge in [idx[:,0],idx[::-1,-1]]:
                quads.append(strip(edge,edge+count)[:,::-1])
        q=np.vstack(quads)
        f=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]])
        u=np.linalg.norm(np.diff(v,axis=1),axis=2).mean(0).cumsum()
        t=np.linalg.norm(np.diff(v,axis=0),axis=2).mean(1).cumsum()
        uv=np.stack(np.meshgrid(np.r_[0,u],np.r_[0,t]),axis=2)/tile
        colors=np.broadcast_to(np.asarray(shade),(rows,cols)).reshape(-1,1)*np.ones(3)
        self.mesh(name,mat,np.vstack([v,inner]),f,np.vstack([uv,uv]),
                  {b:np.tile(np.broadcast_to(w,(rows,cols)).ravel(),2) for b,w in weights.items()},
                  color=np.vstack([colors,colors*.6]))

    def torso(self,y,a):
        k=self.k
        # Ease above the waist, gathers under it. Unequal spacings break
        # the radial symmetry, narrowing into folds under the girdle.
        profiles=np.array([[0,.256,.204],[.35,.232,.182],[.8,.193,.144],[.95,.169,.134],
            [.985,.157,.126],[1.035,.157,.126],[1.061,.18,.146],[1.095,.178,.14],
            [1.19,.18,.137],[1.29,.202,.145],[1.352,.216,.136],[1.412,.214,.112],
            [1.448,.174,.095],[1.478,.108,.079],[1.49,.056,.062]])
        rx,rz=PchipInterpolator(profiles[:,0],profiles[:,1:])(y).transpose(2,0,1)
        rx*=self.width
        flare=smooth((.99-y)/.61)
        rx+=flare*[.004,0,.018,.038,-.005][k]
        rz+=flare*[.019,.015,.017,.018,.024][k]
        tension=smooth((abs(y-1.01)-.016)/.047)
        phase=a+.039*np.sin(3*a+5*y+k)+.053*np.sin(7*a-2*y)+.085*(1-y)*np.sin(2*a+k)
        gather=.011*np.sin(13*phase+k)+.006*np.sin(21*phase+1.7)+.003*np.cos(28*phase+4*y)
        chest=smooth((y-1.12)/.34)
        fold=gather*(1-.86*chest)*(.69+.29*np.sin(3*a+y*5))+.003*np.sin(7*a+5*y)
        fold+=.0045*np.sin(81*y+4*np.cos(a*3+k)+.9*np.sin(6*a))*np.exp(-((y-1.092)/.108)**2)
        fold+=.004*np.cos(45*y-7*np.abs(np.sin(a)))*np.exp(-((y-1.32)/.113)**2)
        fold*=tension*smooth((1.49-y)/.04)
        x=(rx+fold)*np.sin(a)
        z=(rz+fold)*np.cos(a)+.012+.014*np.cos(a)**2+.019*flare
        if self.female:z+=.036*np.maximum(0,np.cos(a))*np.exp(-((y-1.311)/.083)**2)
        # Bias-cut scoop, deeper across the front than at the nape.
        yy=y-smooth((y-1.415)/.075)*(.012+.032*np.maximum(0,np.cos(a))**3)
        yy+=smooth((.6-y)/.25)*(.007*np.sin(5*a+k)+.004*np.sin(13*a))
        return np.stack([x,yy,z],axis=-1),.89+np.clip(fold*6,-.21,.1)-.15*np.exp(-((y-.974)/.021)**2)

    def tailor(self):
        k=self.k
        res=64 if self.far else 128
        def grid(ys,cols=res):return np.meshgrid(np.asarray(ys),np.arange(cols)*2*pi/cols,indexing='ij')
        def weights(y,a):
            h=smooth((.95-y)/.54)
            l=smooth((np.sin(a)+.57)/1.14)
            c=smooth((y-1.06)/.275)
            return {'Hips':1-h-c,'Spine2':c,'LeftHem':l*h,'RightHem':(1-l)*h}
        def robe(label,mat,ys,pad,thick):
            y,a=grid(ys)
            v,shade=self.torso(y,a)
            v+=np.stack([np.sin(a),np.zeros_like(a),np.cos(a)],axis=-1)*pad
            self.shell(label,mat,v,weights(y,a),thick,shade=shade)
        base=np.unique(np.r_[np.linspace(self.hem,.95,12 if self.far else 34),np.linspace(.96,1.49,35 if self.far else 68),1.035,1.061,1.448,1.478])
        robe('Tunic','Tunic',base,0,.004)
        for j,(offset,width) in enumerate([(.003,.009),(.019,.003)]):
            robe('Hem'+str(j),'Trim',np.linspace(self.hem+offset,self.hem+offset+width,3),.0018,.002)
        robe('Collar','Trim',np.linspace(1.479,1.49,6),.002,.0035)
        if k==0:
            robe('Mantle','Mantle',np.linspace(.516,1.482,42 if self.far else 90),.015,.007)
            robe('TrimMantle','Trim',np.linspace(.519,.533,4),.017,.003)
        for side,s in SIDES:
            top=self.origins[side+'Arm']
            elbow=self.origins[side+'ForeArm']
            hand=self.origins[side+'Hand']
            cuff=[.955,.947,.935,.939,1.012][k]
            for j,ys in enumerate([np.linspace(cuff,1.452,30 if self.far else 61),np.linspace(cuff+.004,cuff+.016,4),np.linspace(cuff+.021,cuff+.024,2)]):
                y,a=grid(ys,24 if self.far else 48)
                t=smooth((y-1.098)/.089)
                path=np.stack([np.interp(y,[hand[1],elbow[1],top[1],1.452],[hand[d],elbow[d],top[d],top[d]*.8]) for d in [0,2]],axis=-1)
                r=np.interp(y,[cuff,1.09,1.15,1.32,1.39,1.42,1.452],
                            [[.054,.055,.069,.063,.047][k],.061,.061,.074,.076,.063,.025])
                r+=.0036*np.cos(8*a+6*y)+.0024*np.sin(5*a-12*y)+.0038*np.sin(y*96+2*np.cos(3*a))*np.exp(-((y-1.129)/.083)**2)
                r+=.002 if j else 0
                v=np.stack([path[:,:,0]+r*np.sin(a),y-.012*np.cos(a)*smooth((1.12-y)/.1),path[:,:,1]+r*1.14*np.cos(a)],axis=-1)
                cap=smooth((y-1.33)/.106)
                if k==0 and j==0:
                    # A continuous shoulder flap overlaps the tunic sleeve.
                    part=y[:,0]>1.326
                    flap=v[part].copy()
                    flap[:,:,0]+=.009*np.sin(a[part])
                    flap[:,:,1]+=.007*cap[part]-.023*s*np.sin(a[part])*(1-cap[part])
                    # Terminate the pale sleeve beneath the flap.
                    v[:,:,1]-=.055*smooth((y-1.36)/.095)
                    v[:,:,0]-=.018*s*smooth((y-1.35)/.09)
                    flap[:,:,2]+=.01*np.cos(a[part])
                    self.shell('MantleShoulder'+side,'Mantle',flap,
                               {side+'Arm':1-cap[part],'Spine2':cap[part]},.005)
                self.shell(('Sleeve' if not j else 'Cuff'+str(j))+side,'Trim' if j else 'Tunic',v,
                    {side+'ForeArm':1-t,side+'Arm':t-cap,'Spine2':cap},.0035,shade=.91-.18*np.maximum(0,-s*np.sin(a)))
        # A wrapped girdle, raised rolled borders and two unequal, knotted ends.
        pad=.015 if not k else 0
        for j,(lo,hi) in enumerate([(.988,1.036),(.989,.993),(1.029,1.034)]):
            y,a=grid(np.linspace(lo,hi,5 if j else 18))
            dr=.002*np.sin((y-.976)*296+1.8*np.sin(a*2)) if k else 0
            r=pad+dr+.003*(j>0)
            v=np.stack([(.173*self.width+r)*np.sin(a),y+.008*np.sin(a+.5),(.143+r)*np.cos(a)+.012+.014*np.cos(a)**2],axis=2)
            self.shell('Girdle'+str(j),'Girdle',v,{'Hips':1},.007 if not j else .003,tile=.2)
        for j in range(3):
            t,a=grid(np.linspace(0,1,22),20 if self.far else 32)
            if j==2:
                x=.083+.029*np.sin(a)
                y=.987+t*.059+.008*np.cos(a)
                z=.174+pad+.025*np.cos(a)
            else:
                x=.079+.015*(2*j-1)+(1-t)*(.033*j-.008)+.012*np.sin(a)+.009*np.sin(5*t+j)
                y=1.008-(1-t)*(.245-.086*j+.012*k)
                z=.175+pad+.025*(1-t)+.008*np.cos(a)+.008*np.sin(5*t)
            self.shell('Sash'+str(j),'Girdle',np.stack([x,y,z],axis=2),{'Hips':t,'Sash':1-t},.004,tile=.18)
        if self.female:self.veil()
        if k==0 and not self.far:self.fleece()

    def fleece(self):
        # A short nap, following the very same drape weights as the mantle.
        count=2800
        a=self.rng.uniform(0,2*pi,(count,1))
        y=self.rng.uniform(.518,1.462,(count,1))
        v,_=self.torso(y,a)
        v=v[:,0]
        a=a[:,0]
        y=y[:,0]
        normal=np.stack([np.sin(a),np.zeros_like(a),np.cos(a)],axis=1)
        v+=normal*.0145
        span=np.cross(normal,[0,1,0])*.0012
        tip=v+normal*.004-span*self.rng.normal(size=(count,1))*2
        tip[:,1]-=self.rng.uniform(.008,.019,count)
        h=smooth((.95-y)/.54)
        l=smooth((np.sin(a)+.57)/1.14)
        c=smooth((y-1.06)/.275)
        self.material('Wool',[.19,.105,.052])
        self.mesh('Wool','Wool',np.stack([v-span,v+span,tip],axis=1),np.arange(count*3),np.zeros((3*count,2)),
                  {b:np.repeat(w,3) for b,w in {'Hips':1-h-c,'Spine2':c,'LeftHem':l*h,'RightHem':(1-l)*h}.items()},
                  np.repeat(normal,3,axis=0),np.repeat(self.rng.uniform(.38,1,(count,1)),3,axis=0)*np.ones(3))

    def veil(self):
        # Hood: a continuous arch across the parting, open towards the face.
        # Each longitudinal stripe follows the crown, nape, shoulders and back.
        rows,cols=(32,48) if self.far else (72,96)
        u,t=np.meshgrid(np.linspace(-1,1,cols),np.linspace(0,1,rows))
        # Width, centre, depth and opening angle measured from the scalp.
        rows=np.array([[1.135,.289,.005,.203,.395],[1.28,.309,.009,.215,.43],
            [1.385,.281,.013,.202,.48],[1.447,.24,.018,.177,.56],
            [1.49,.173,.035,.151,.65],[1.55,.134,.044,.134,.74],
            [1.628,.114,.057,.127,.79],[1.687,.103,.064,.124,.62],
            [1.723,.094,.065,.119,.19],[1.74,.085,.064,.108,.002],
            [1.77,.06,.063,.077,.002],[1.788,.024,.062,.035,.002],
            [1.792,.0005,.062,.0006,.002]])
        y=1.135+.657*(1-(1-t)**1.57)
        rx,cz,depth,gap=PchipInterpolator(rows[:,0],rows[:,1:])(y).transpose(2,0,1)
        a=u*(pi-gap)
        dr=(.009*np.sin(14*a+3*t)+.004*np.sin(22*a-2*t))*smooth((1.74-y)/.34)
        x=(rx+dr)*np.sin(a)
        z=cz-(depth+dr)*np.cos(a)+.024*np.sin(a)**4*smooth((1.46-y)/.25)
        y+=smooth((1.44-y)/.28)*(.082*np.sin(a)**2+.013*np.sin(5*a))
        v=np.stack([x,y,z],axis=2)
        b=smooth((y-1.474)/.109)
        d=smooth((1.38-y)/.18)
        self.shell('Veil','Veil',v[:,::-1],{'Head':b,'Spine2':1-b-d,'Drape':d},.003,False,shade=.91+dr*7)
        for j in [0,-1]:
            sel=slice(0,3) if j==0 else slice(-3,None)
            border=v[:,sel].copy()
            border[:,:,2]+=.002
            self.shell('TrimVeil'+str(j),'Trim',border[:,::-1],{'Head':b[:,sel],'Spine2':1-b[:,sel]-d[:,sel],'Drape':d[:,sel]},.002,False)

    def pose(self,c,t):
        k=self.k
        sign=[-1,1,1,-1,-1][k]
        step=c=='walk'
        breath=sin(2*t+k*.86)+.17*sin(4*t+k*.31)
        shift=sin(t+.87*k)+.21*sin(2*t-.44*k)
        x=.022*sin(t) if step else sign*.033+.009*shift
        bob=-.009*cos(2*t) if step else .0017*breath
        twist=4.3*sin(t) if step else .82*shift+sign*2
        hips=np.array([x,bob,0])
        world={}
        def place(n,rotation,offset=None):
            p=self.parents[n]
            if p:
                rp,pp=world[p]
                pos=pp+rp@(self.origins[n]-self.origins[p])
            else:pos=self.origins[n].copy()
            world[n]=(rotation,pos if offset is None else pos+offset)
        place('Hips',rot(0,twist,1.5*sign if not step else 1.7*cos(t)),hips)
        yaw=(31*sin(t)**3-10*sin(2*t)) if c=='look' else 4.8*shift+2*sign
        nod=19+3*breath if c=='pray' else (3*sin(3*t) if c=='speak' else .94*breath)
        place('Spine2',rot(.75+.5*breath,-twist+.26*yaw,-sign*.88+.5*shift),np.array([0,.002*breath,.0023*breath]))
        place('Neck',rot(.47*nod,.58*yaw,.7*shift))
        place('Head',rot(nod+.15,yaw,1.2*shift+.6*sign))
        for side,s in SIDES:
            swing=-s*16*cos(t-.18) if step else 1.9*shift*s+2*s
            elbow=0
            if c=='speak' and s==sign:elbow=26+17*breath
            if c=='pray':elbow=58
            if c=='carry':elbow=70
            out=s*([4.5,5.6,5.4,6.5,5][k]+.57*breath)
            place(side+'Arm',rot(-swing-elbow*.32,0,out))
            place(side+'ForeArm',rot(-swing-elbow,-s*elbow*.40,out))
            place(side+'Hand',rot(-swing-elbow*1.12+2*breath,-s*(4+elbow*.51),s*(1.2+1.1*shift)))
            if step:
                phase=((t/(2*pi))+.5*(s<0))%1
                # Constant backward stance velocity, continuous velocity at toe-off.
                q=max(0,2*phase-1)
                z=(.178-.712*phase+.712*q**3*(10-15*q+6*q*q))*(.70 if k==4 else .87)
                lift=.05*sin(pi*q)**1.3
            else:
                z=-s*sign*.036
                lift=0
            place(side+'Foot',rot(),np.array([s*.004*sign,lift,z]))
            # Feet change direction faster than a sinusoid. Track the same
            # trajectory with a short delay and less travel at the hem.
            lag=(t/(2*pi)+.5*(s<0)-.016)%1
            q=max(0,2*lag-1)
            follow=(.178-.712*lag+.712*q**3*(10-15*q+6*q*q))*(.56 if k==4 else .70) if step else -.016*s*sign+.003*sin(2*t+k-.4)
            place(side+'Hem',rot(0,-twist*.3,0),np.array([-.71*x,-bob,follow]))
        place('Sash',rot(-2.5-1.2*sin(2*t-.5),twist,3*sin(t-.6)))
        place('Drape',rot(1.2*sin(2*t-.6),-twist+.7*shift,0))
        local=[]
        for n,(R,p) in world.items():
            rp,pp=world.get(self.parents[n],(np.eye(3),np.zeros(3)))
            local.append((n,rp.T@(p-pp),rp.T@R))
        return local

    def animate(self):
        for c,duration in [('pray',5.6),('idle',7.08333),('walk',1.29167),('look',5.2),('speak',4.4),('carry',5.9)]:
            duration*=1+[.07,0,.14,-.048,-.095][self.k]
            count=48 if c=="walk" else round(duration*(14 if self.far else 24))
            times=self.acc(np.linspace(0,duration,count+1),bounds=True)
            poses=[self.pose(c,t) for t in np.linspace(0,2*pi,count+1)]
            clip={'name':c,'samplers':[],'channels':[]}
            for track in zip(*poses):
                names,positions,rotations=zip(*track)
                node=self.bones[names[0]]+1
                for path,values in [('translation',np.array(positions)),('rotation',Rotation.from_matrix(np.array(rotations)).as_quat())]:
                    default=self.g['nodes'][node].get(path,[0,0,0,1])
                    if np.allclose(values,default,atol=1e-7):continue
                    clip['channels'].append({'sampler':len(clip['samplers']),'target':{'node':node,'path':path}})
                    clip['samplers'].append({'input':times,'output':self.acc(values)})
            self.g['animations'].append(clip)

    def save(self):
        folder=ROOT/'far' if self.far else ROOT
        folder.mkdir(exist_ok=True)
        (folder/(self.name+'.glb')).write_bytes(pack(self.g,self.b))

if __name__=='__main__':
    for name in (sys.argv[1:] or CAST):
        print(name,flush=True)
        for far in [False,True]:
            Cast(name,far).save()
