#!/usr/bin/env python3
"""Most Holy Place picture gate (church rule, owner 2026-11-28: no light, glow, halo, pool or shaft above or around the ark; ruling of
2026-12-22: the gold may read as metal, through its roughness and through reflections of the room itself, but never through emission, bloom, a
halo, a beam or a blown-out highlight). It replaced the evenness gate, which held every wall block within 12 levels of the mean and so asked for
yellow plaster. That nothing in the room emits is held on the scene and the shader by tests/gallery/walk-room-gold.test.ts.

Usage: python3 -I scripts/measure-mhp-evenness.py <dir> [--ext jpg]   (reads cr-desk-, wk-desk-, cr-phone-, wk-phone- temple-10 and tabernacle-11)

Surfaces are found by projecting the walk's own meshes through the stop's camera (walk-figure-mask.mjs), so a moved camera needs no new boxes.
  1. peak: no pixel of the frame over PEAK, no channel at or over CLIP: nothing is blown out;
  2. above the ark: the wall straight above the chest and its cherubim may not be the bright place of the room: its brightest block stays under the
     brightest block of the wall elsewhere, plus ABOVE_MARGIN;
  3. halo: the wall within a ring round the ark and the figures is no brighter than the wall beyond the ring by more than HALO_MARGIN;
  4. objects: no block on the ark, the mercy seat or the cherubim is brighter than the brightest wall block plus OBJECT_MARGIN.
Exits 1 and lists every failure."""
import sys, os, subprocess
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image
PEAK, CLIP = 200.0, 250
# HALO_MARGIN was 6 while every wall was one flat tone. Walls that mirror the room are deeper high up, where they face the covering, than at eye height, all
# the way round (2026-12-31): on a phone's upright frame the ring holds the eye-height wall and the wall beyond it the high part, and the difference reads
# 12.0 with no light place round the ark (the same height at the frame's far edge is as bright). 25.6 (2026-12-26) and 25.8 were a bright corner, and fail.
ABOVE_MARGIN, HALO_MARGIN, OBJECT_MARGIN = 4.0, 14.0, 12.0
COVERAGE = .60
MIN_SURFACE = .0001   # of the frame: a registered surface smaller than this is an occlusion or a camera mismatch
STOPS = {'temple-10': 'temple', 'tabernacle-11': 'tabernacle'}
PREFIXES = ('cr-desk', 'wk-desk', 'cr-phone', 'wk-phone')
@lru_cache(maxsize=4)
def figure_labels(walk, width, height, stop=None):
    script = Path(__file__).with_name('walk-figure-mask.mjs')
    result = subprocess.run(['node', str(script), walk, str(width), str(height), *([] if stop is None else [f'--stop={stop}'])], capture_output=True)
    if result.returncode:
        raise RuntimeError(result.stderr.decode())
    return np.frombuffer(result.stdout, dtype=np.uint8).reshape(height, width)

def blocks(values, mask, size):
    """Means of size x size blocks (stepped by half) in which the mask covers at least COVERAGE, over the masked pixels."""
    m = mask.astype(np.float64)
    def box(a):
        i = np.pad(a.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
        return i[size::, size::] - i[:-size, size:] - i[size:, :-size] + i[:-size, :-size]
    if min(values.shape) < size: return np.array([])
    n, t = box(m), box(values * m)
    step = max(1, size // 2); n, t = n[::step, ::step], t[::step, ::step]
    keep = n >= COVERAGE * size * size
    return t[keep] / n[keep]

def measure(name, rgb, labels):
    from PIL import ImageFilter
    bad, h, w = [], *labels.shape
    luma = rgb.astype(np.float64) @ [.2126, .7152, .0722]
    # The page's credit bar lies over the frame (navy, white letters): its letters were read as a blown-out highlight of the room (12-31). Its rows are
    # known by their navy ground, which nothing in a gold room has.
    room = np.median(rgb[..., 2].astype(int) - rgb[..., 0], axis=1) < 20
    peak, clip = luma[room].max(), int(rgb[room].max())
    size = max(8, round(min(w, h) * .036))
    wall, thing = labels == 3, np.isin(labels & 15, [1, 2]) | np.isin(labels, [5, 6])
    for code, surface in [(5, 'cover plate'), (6, 'chest side')]:
        if (labels == code).sum() < MIN_SURFACE * w * h: bad.append(f'{name} missing registered {surface}')
    for i in (1, 2):
        if ((labels & 15) == i).sum() < MIN_SURFACE * w * h: bad.append(f'{name} missing registered figure {i}')
    if bad: return bad
    y, x = np.nonzero(thing)
    above = np.zeros_like(wall); above[:y.max(), x.min():x.max() + 1] = True
    r = 2 * (round(min(w, h) * .05) // 2) + 1
    small = Image.fromarray(thing.astype(np.uint8) * 255)
    for _ in range(2): small = small.filter(ImageFilter.MaxFilter(r))
    ring = (np.asarray(small) > 0) & wall
    a, rest, all_wall = blocks(luma, wall & above, size), blocks(luma, wall & ~above, size), blocks(luma, wall, size)
    objects, halo, beyond = blocks(luma, thing, size), luma[ring], luma[wall & ~ring]
    if not len(all_wall) or not len(objects) or not len(halo) or not len(beyond): return [f'{name} no eligible wall or object blocks']
    # a phone's frame may hold no wall beside the ark at all: the ring and the object cap still speak there
    over = a.max() - rest.max() if len(a) and len(rest) >= 6 else None
    rows = [('peak luma', peak, PEAK), ('highest channel', clip, CLIP - 1), ('wall above the ark over the wall elsewhere', over, ABOVE_MARGIN),
            ('ring round the ark over the wall beyond', np.median(halo) - np.median(beyond), HALO_MARGIN),
            ('brightest object block over the brightest wall block', objects.max() - all_wall.max(), OBJECT_MARGIN)]
    print(f'{name}: wall median {np.median(luma[wall]):.1f}, 1st to 99th centile {np.percentile(luma[wall], 1):.0f} to {np.percentile(luma[wall], 99):.0f}')
    for key, value, limit in rows:
        if value is None: print(f'   {key}: no wall beside the ark in this frame'); continue
        print(f'   {key}: {value:.1f} (limit {limit:g})')
        if value > limit: bad.append(f'{name} {key} {value:.1f} > {limit:g}')
    return bad

def main(directory, ext='png'):
    bad = []
    for prefix in PREFIXES:
        for stop, walk in STOPS.items():
            f = os.path.join(directory, f'{prefix}-{stop}.{ext}')
            if not os.path.exists(f): bad.append(f'{prefix}-{stop} missing'); continue
            rgb = np.asarray(Image.open(f).convert('RGB'))
            bad += measure(f'{prefix}-{stop}', rgb, figure_labels(walk, rgb.shape[1], rgb.shape[0]))
    print('\n'.join(bad) if bad else 'most holy place: nothing glows')
    return 1 if bad else 0
if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('directory')
    parser.add_argument('--ext', default='png')
    args = parser.parse_args()
    sys.exit(main(args.directory, args.ext))
