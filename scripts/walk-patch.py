#!/usr/bin/env python3
"""Patch statistics for the round 6 before/after numbers (ROUND6-SPEC "accept" lines).
Usage: python3 -I scripts/walk-patch.py <dir> <name> x0,y0,x1,y1 [x0,y0,x1,y1 ...]
  <name> is a file stem such as cr-desk-tabernacle-11; the boxes are fractions of the image.
Prints per box: mean colour (#rrggbb), per-channel std, luma std (8-bit), luma mean, share of pixels with luma > 240 (clip) and < 20."""
import sys, os
from PIL import Image
def stats(im, box):
    W, H = im.size
    c = im.crop(tuple(int(v) for v in (box[0]*W, box[1]*H, box[2]*W, box[3]*H))).convert('RGB')
    px = list(c.getdata()); n = len(px)
    mean = [sum(p[i] for p in px)/n for i in range(3)]
    std = [(sum((p[i]-mean[i])**2 for p in px)/n)**.5 for i in range(3)]
    luma = [0.2126*p[0]+0.7152*p[1]+0.0722*p[2] for p in px]
    lm = sum(luma)/n; ls = (sum((v-lm)**2 for v in luma)/n)**.5
    return mean, std, lm, ls, sum(v > 240 for v in luma)/n, sum(v < 20 for v in luma)/n
def main(d, name, *boxes):
    im = Image.open(os.path.join(d, name if name.endswith('.png') else name + '.png'))
    for b in boxes:
        box = [float(v) for v in b.split(',')]
        mean, std, lm, ls, clip, dark = stats(im, box)
        print(f'{name} {b}: mean #{int(mean[0]):02x}{int(mean[1]):02x}{int(mean[2]):02x}  chan std {std[0]:.1f}/{std[1]:.1f}/{std[2]:.1f}  luma mean {lm:.1f} std {ls:.1f}  clip {clip:.1%}  dark {dark:.1%}')
main(*sys.argv[1:])
