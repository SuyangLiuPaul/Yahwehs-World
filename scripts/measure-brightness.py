#!/usr/bin/env python3
"""Brightness and contrast gates for walk captures (owner 2026-11-27: 「感觉很暗呢」; round 4: round 3 lifted everything into a flat haze).
Usage: python3 -I scripts/measure-brightness.py <dir>   (reads cr-desk-*.png and wk-phone-*.png)
Brightness: each stop must have mean luma >= 0.30 and at most 5% near-black pixels (luma < 20/255).
Contrast:   each stop's luma standard deviation (0-1) must be >= MIN_STD. The threshold is set from the good stops of round 3
            (palace and nehemiah medians 0.11-0.14, lower quartile of all stops 0.08; the flat-haze stops of round 3 were 0.047-0.065): 0.085 (the original round-4 floor; never lowered). The two Most Holy Place stops
            (temple 10, tabernacle 11) are held even by the church rule (no pool, no band above the ark) and are measured
            against a lower floor, MIN_STD_EVEN; their evenness is gated by measure-mhp-evenness.py.
Exits 1 and lists every stop that fails either gate."""
import sys, glob, os
from PIL import Image
MIN_MEAN, MAX_BLACK = 0.30, 0.05
MIN_STD, MIN_STD_EVEN = 0.085, 0.045
EVEN = ('-temple-10.png', '-tabernacle-11.png')
bad = []; stds = []
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*-*-*.png'))):
    im = Image.open(f).convert('L').resize((360, 225))
    h = im.histogram(); n = sum(h)
    mean = sum(i * c for i, c in enumerate(h)) / n / 255
    std = (sum(c * (i / 255 - mean) ** 2 for i, c in enumerate(h)) / n) ** .5
    black = sum(h[:20]) / n
    floor = MIN_STD_EVEN if f.endswith(EVEN) else MIN_STD
    stds.append(std)
    why = []
    if mean < MIN_MEAN: why.append(f'mean={mean:.2f}<{MIN_MEAN}')
    if black > MAX_BLACK: why.append(f'black={black:.0%}')
    if std < floor: why.append(f'contrast std={std:.3f}<{floor}')
    if why: bad.append(f"{os.path.basename(f)} " + ' '.join(why))
print('\n'.join(bad) if bad else 'all stops pass brightness and contrast')
if stds: print(f'luma std: min {min(stds):.3f}  median {sorted(stds)[len(stds)//2]:.3f}  stops {len(stds)}')
sys.exit(1 if bad else 0)
