#!/usr/bin/env python3
"""Measure settled walks. White means all channels >250, including the disc.
The central third in each dimension is a framing diagnostic, not a subject mask.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image


def measure(path):
    with Image.open(path) as im:
        rgb = np.asarray(im.convert("RGB"))
    h, w = rgb.shape[:2]
    crop = rgb[h // 3: h - h // 3, w // 3: w - w // 3]
    luma = crop.mean(axis=(0, 1)) @ [0.2126, 0.7152, 0.0722]
    return 100 * np.mean(rgb.min(axis=2) > 250), luma


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--ext", default="jpg")
    args = parser.parse_args()
    shots = sorted(args.folder.glob(f"*-*-*-[0-9][0-9].{args.ext}"))
    if not shots:
        parser.error("no walk pictures")
    over = outside = 0
    print("view\twhite_%\tcentre_Y\tflags")
    for shot in shots:
        white, centre = measure(shot)
        over += white > 1
        outside += not 85 <= centre <= 170
        flags = ("white " if white > 1 else "") + ("crop" if not 85 <= centre <= 170 else "")
        print(f"{shot.stem}\t{white:.4f}\t{centre:.1f}\t{flags}".rstrip())
    print(f"{len(shots)} pictures, {over} above 1% white, {outside} crops outside 85–170")
    raise SystemExit(int(over > 0 or outside > 0))
