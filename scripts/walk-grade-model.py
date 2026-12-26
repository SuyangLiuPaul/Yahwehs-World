#!/usr/bin/env python3
"""A CPU model of the walks' final pass (render/post.ts: contrast about 0.18, three's AgX, the saturation grade with its bright-end value, the green
trim, the split tint, sRGB) for one metal mid-tone: albedo (F0) x the authored interior environment's colour (1, green, 0.2), scaled until the frame
would read a given luma. It answers "what hue and saturation does this finish land at, at this brightness, in this look" without a capture.
Written for round 6 A2c (F14) while captures were held. Against the A2b frames it reads walls and the floor within 0.5 degree of hue and 2 to 5 points
of saturation high; lamp-lit furniture 1.5 to 2.2 degrees and 8 to 10 points high (the lamp's own colour is not modelled). Use it for differences.
Usage: python3 -I scripts/walk-grade-model.py            (prints the A2b reference rows and the A2c prediction)"""
import numpy as np, colorsys
S2R=np.array([[0.6274,0.0691,0.0164],[0.3293,0.9195,0.0880],[0.0433,0.0113,0.8956]]).T
R2S=np.array([[1.6605,-0.1246,-0.0182],[-0.5876,1.1329,-0.1006],[-0.0728,-0.0083,1.1187]]).T
IN=np.array([[0.856627153315983,0.137318972929847,0.11189821299995],[0.0951212405381588,0.761241990602591,0.0767994186031903],[0.0482516061458583,0.101439036467562,0.811302368396859]]).T
OUT=np.array([[1.1271005818144368,-0.1413297634984383,-0.14132976349843826],[-0.11060664309660323,1.157823702216272,-0.11060664309660294],[-0.016493938717834573,-0.016493938717834257,1.2519364065950405]]).T
W=np.array([.2126,.7152,.0722])
def agx(c):
    c=IN@(S2R@c); c=np.log2(np.maximum(c,1e-10)); c=np.clip((c+12.47393)/(4.026069+12.47393),0,1)
    x2=c*c; x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+0.4298*x2+0.1191*c-0.00232
    c=OUT@c; c=np.maximum(c,0)**2.2; return np.clip(R2S@c,0,1)
def lin(h): 
    v=np.array([(h>>16)&255,(h>>8)&255,h&255])/255; return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def oetf(c): return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def sstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
LOOK={'temple':dict(slope=1.08,sat=1.04,satHi=1.33,hT=0xffd9a8,tint=.035,sT=0x8f9bad,greenHi=.07),'temple-A2b':dict(slope=1.08,sat=1.04,satHi=1.33,hT=0xffd9a8,tint=.035,sT=0x8f9bad),'tabernacle':dict(slope=1.22,sat=1.08,satHi=1.33,hT=0xffd6a0,tint=.04,sT=0x8f9bad)}
def final(c, look):
    g=dict(LOOK[look]) if isinstance(look,str) else look
    c=0.18*(c/0.18+1e-6)**g['slope']; c=agx(c); l=c@W
    w=sstep(.18,.45,l); c=l+(c-l)*(g['sat']+(g['satHi']-g['sat'])*w)
    if g.get('greenHi'):
        c=c*np.array([1,1-g['greenHi']*w,1]); c=c*l/max(c@W,1e-6)
    sh=1-sstep(0,.45,l); hi=sstep(.35,1,l)
    # THREE.Color.set(hex) converts sRGB to linear; post.ts lerps the shadow tint half way to white in linear
    sTl=lin(g['sT'])*.5+.5; sTl=sTl/(sTl@W); hT=lin(g['hT']); hT=hT/(hT@W)
    c=c+(c*sTl-c)*min(g['tint'],.025)*sh; c=c+(c*hT-c)*min(g['tint'],.04)*hi
    return oetf(np.clip(c,0,1))
def read(o):
    h,s,v=colorsys.rgb_to_hsv(*o); return h*360, s*100, float((o*255)@W)
def solve(base, look, luma):
    lo,hi=1e-4,50.
    for _ in range(60):
        m=(lo*hi)**.5
        if read(final(base*m,look))[2]<luma: lo=m
        else: hi=m
    return final(base*lo,look), lo
def metal(hexc, green, look, luma, blue=.2, red=1.0):
    o,x=solve(lin(hexc)*np.array([red,green,blue]),look,luma); h,s,l=read(o); return '#%02x%02x%02x hue %.1f sat %.1f luma %.1f'%(*(o*255).astype(int),h,s,l)
if __name__=='__main__':
    rows=[('temple 7 lit wall',0xad7f2a,150,'41.1-41.5'),('temple 6 wall',0xad7f2a,140,'40.0'),('temple 9 end wall',0xad7f2a,117,'38.8'),('temple 10 wall',0xad7f2a,132,'39.7'),
          ('temple 7 apron',0xc9992f,165,'42.2'),('temple 6 stem',0xc9992f,156,'40.6')]
    for n,h,l,meas in rows: print('%-18s A2b model %s | A2c model %s | A2b frame hue %s'%(n,metal(h,.98,'temple-A2b',l),metal(h,.98,'temple',l),meas))
    print('floor A2b 0x89653a  ',metal(0x89653a,.98,'temple-A2b',101.7),'| frame 39.0 / 74.6')
    o,x0=solve(lin(0x89653a)*np.array([1,.98,.2]),'temple-A2b',101.7); o,x=solve(lin(0x90664c)*np.array([1,.98,.2]),'temple',95)
    print('floor A2c 0x90664c  ',metal(0x90664c,.98,'temple',95),'| env for that luma: %.2f (A2b 1.8)'%(1.8*x/x0))
    print('tabernacle (unchanged look) wall',metal(0xbc8a2e,.98,'tabernacle',140),'| frame 38.7-39.0')
