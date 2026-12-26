#!/usr/bin/env python3
"""Same pixel scan before/after: count near-uniform 24px tiles in each shot's lower-left quarter.
Use the scene-only lab shots (no UI). Outputs measurements, never edits an image.
"""
import collections
import json
from pathlib import Path
import re
import sys
from PIL import Image

rows = []
for path in sorted(Path(sys.argv[1]).glob('*.png')):
    if not re.fullmatch(r'(chrome-desk|webkit-phone)-(a\d\.\d|finish)\.png', path.name):
        continue
    image = Image.open(path).convert('RGB')
    width, height = image.size
    flat = total = 0
    for y in range(height // 2, height - 23, 24):
        for x in range(0, width // 2 - 23, 24):
            pixels = image.crop((x, y, x + 24, y + 24)).getdata()
            total += 1
            flat += collections.Counter(pixels).most_common(1)[0][1] >= 24 * 24 * .98
    rows.append(dict(file=path.name, flat=flat, tiles=total, percent=round(flat / total * 100, 2)))
print(json.dumps(dict(scan='24px tiles, 98% dominant colour, lower-left quarter', shots=rows,
                      flat=sum(r['flat'] for r in rows), tiles=sum(r['tiles'] for r in rows)), indent=2))
