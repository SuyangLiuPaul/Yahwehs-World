"""Run python3 tests/gallery/cast.test.py from the repository root. Requires NumPy, SciPy and Three."""
import sys
import subprocess
from pathlib import Path
sys.path.insert(0, str(Path('tools/autorig').resolve()))
import numpy as np
from cast_glb import CAST, HEIGHTS, Rig

def edges(r,p,a):
    # Weld texture/normal seams, but not vertices with different skin weights.
    keys = np.column_stack([a[k] for k in ('POSITION','JOINTS_0','WEIGHTS_0') if k in a])
    weld = np.unique(keys.round(6),axis=0,return_inverse=True)[1].ravel()
    tri = weld[r.read(p['indices'])].reshape(-1,3)
    e = np.vstack([tri[:,[i,(i+1)%3]] for i in range(3)])
    e.sort(axis=1)
    counts = np.unique(e[:,0]*len(keys)+e[:,1],return_counts=True)[1]
    return int(sum(counts==1)), int(sum(counts>2))

def radial_gap(vertices, rings):
    """Signed radial distance to the outer tunic, and local hem height.

    This is a clearance probe for protruding shins and fingertips. It
    approximates the surface by the nearest angular column and interpolates
    vertically. It cannot certify arbitrary triangle intersections.
    """
    centre = rings.mean(1)
    hi = np.searchsorted(centre[:,1], vertices[:,1]).clip(1, len(rings)-1)
    lo = hi-1
    t = ((vertices[:,1]-centre[lo,1])/(centre[hi,1]-centre[lo,1])).clip(0,1)[:,None]
    origin = centre[lo]*(1-t)+centre[hi]*t
    x, _, z = (vertices-origin).T
    col = np.rint(np.arctan2(x,z)*rings.shape[1]/(np.pi*2)).astype(int) % rings.shape[1]
    surface = rings[lo,col]*(1-t)+rings[hi,col]*t
    dx, _, dz = (surface-origin).T
    return np.hypot(x,z)-np.hypot(dx,dz), rings[0,col,1]


def clearance(r, clip, scale):
    """Sample the baked pose keys, including the wrap frame, in both LODs."""
    parts = {name:(i,a) for name,i,_,a in r.parts()}
    def subset(name, which):
        node, attrs = parts[name]
        return node, {k:v[which] for k,v in attrs.items() if k in ('POSITION','WEIGHTS_0','JOINTS_0')}

    garment = parts['Tunic'][1]['POSITION']
    first_row = parts['Tunic'][1]['TEXCOORD_0'][:,1] == 0
    cols = int(first_row.sum()//2)
    panel = subset('Tunic', slice(0,len(garment)//2))
    hands = subset('Hands', parts['Hands'][1]['POSITION'][:,1]<.905)
    legs = subset('base', slice(None))
    times = np.unique(np.concatenate([r.read(s['input']) for s in r.clips[clip]['samplers']]))
    minimum = np.full(2, np.inf)
    for world in r.world(clip,times):
        rings = r.positions(world,*panel).reshape(-1,cols,3)
        points = r.positions(world,*legs)
        gap, bottom = radial_gap(points,rings)
        fingers, _ = radial_gap(r.positions(world,*hands),rings)
        minimum = np.minimum(minimum, [-gap[points[:,1]>bottom].max(initial=-np.inf), fingers.min()])
    return minimum*scale*1000


def scan(file):
    r = Rig(subprocess.check_output(['git','show',f'8d85bd2:{file}']) if '--baseline' in sys.argv else file)
    stature = (HEIGHTS.get(file.stem,1.72) if 'springs' in file.parts else
               {'man':1.72,'woman':1.63,'man-full':1.72}.get(file.stem,1.70))
    cloth = {}
    points = []
    for name,i,p,a in r.parts():
        if name.startswith(('Tunic','Girdle','Veil','Sleeve','Robe','Mantle','Trim','Cord','Collar','Hem','Cuff','Sash')):
            cloth[name] = edges(r,p,a)
        points.append(r.positions(r.bind,i,a))
        if name in ('base','char1') or name.startswith('tripo_mesh'):
            body = (i,a)
    points = np.vstack(points)
    floor = points[:,1].min()
    scale = stature/np.ptp(points[:,1])
    i,a = body
    pos = r.positions(r.bind,i,a)
    soles = (pos[:,1]-pos[:,1].min())*scale < .035
    mid = (pos[:,0].min()+pos[:,0].max())/2
    left = pos[soles,0]>mid
    foot = {k:v[soles] for k,v in a.items()}
    # The route rig numbers spines downwards. Take the joint that
    # parents the neck on both hierarchies, independent of its spelling.
    neck = r.ids['Neck'] if 'Neck' in r.ids else r.ids['neck']
    joints = [r.ids['Head'],neck,r.parent[neck],r.ids['Hips']]
    if not any('walk' in c.lower() for c in r.clips):
        raise AssertionError(f'{file} has no walk')
    print(file, 'boundary/nonmanifold',cloth)
    failed = any(x or y for x,y in cloth.values())
    if 'springs' in file.parts or 'crowd' in file.parts:
        failed |= not cloth or set(r.clips)!=set('idle walk pray look speak carry'.split())
        required = {'Tunic','Girdle0','SleeveLeft','SleeveRight'}
        if file.stem=='woman':required.add('Veil')
        if file.stem=='elijah':required.add('Mantle')
        failed |= not required.issubset(cloth)
    for clip in r.clips:
        duration = float(r.duration(clip))
        t = np.linspace(0,duration,int(np.ceil(duration*48))+1)
        w = r.world(clip,np.r_[.5,t])
        # Transport world up by the skin rotation relative to neutral. Local
        # joint Y alone measures the sculpted S curve, even in a level pose.
        d = w[:,joints]@np.linalg.inv(r.bind[joints])
        up = d[:,:,:3,1]
        angle = np.degrees(np.arccos(np.clip(up[:,:,1]/np.linalg.norm(up,axis=2),-1,1)))
        mean = angle[1:].mean(0)
        f = np.array([r.positions(m,i,foot) for m in w[1:]])
        y = (f[:,:,1]-floor)*scale*1000
        # Sole patch centroid excursion, in the stationary viewer. On a
        # treadmill report contact residual after subtracting belt travel too.
        slides = []
        contacts = 0
        for mask in (left,~left):
            xz = f[:,mask][:,:,[0,2]].mean(1)*scale*1000
            down = y[:,mask].min(1)<10
            steps = np.diff(xz,axis=0)
            stance = down[:-1]&down[1:]
            contacts += int(stance.sum())
            if 'walk' in clip.lower() and stance.any():
                # Estimate ground speed from the central portion of low
                # contacts. A foot which never reaches the ground is
                # reported separately in the lift column.
                steps -= np.median(steps[stance],axis=0)
            stops = np.flatnonzero(~stance)+1
            slides.append(max(np.linalg.norm(np.ptp(s,axis=0)) for s in np.split(np.vstack([np.zeros(2),np.cumsum(steps,axis=0)]),stops)))
        slide = f'{max(slides):5.1f}' if contacts else '  n/a'
        print(f'{clip:16}',*(f'{v:5.1f}' for v in mean),f'  slide {slide} sink {max(0,-y.min()):5.1f} lift {max(0,y.min(1).max()):5.1f}', 'card '+str(angle[0].round(1)) if clip=='idle' else '')
        if '--clearance' in sys.argv and 'springs' in file.parts and 'Hands' in r.ids:
            gap = clearance(r,clip,scale)
            print('  tunic clearance mm (leg, hand)',gap.round(1))
            failed |= not np.all(gap>0)
        if 'walk' in clip.lower() or clip=='idle':
            failed |= not np.all(mean[:3]<=8)
    return failed

if __name__=='__main__':
    root = Path('public/models')
    files = [root/f'{d}/{n}.glb' for d in ['springs','springs/far'] for n in CAST]
    files += [root/f'walkers/{n}.glb' for n in ['man','woman','priest']]
    files += [root/f'{n}.glb' for n in ['crowd/man-full','shepherd-v1','traveller-v1']]
    if '--baseline' in sys.argv:
        files = [f for f in files if 'far' not in f.parts]
    failures = [str(f) for f in files if scan(f)]
    if failures:
        sys.exit('Missing clips, unsafe clearance, open cloth or mean tilt above 8 degrees: '+', '.join(failures))
