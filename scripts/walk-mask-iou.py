"""Round 6 B5 K5 gate pre-condition: a figure mask counts only if it registers to the page's own ID pass at IoU >= 0.95.

    python3 scripts/walk-mask-iou.py <captureDir> [--min 0.95]

For each <prefix>-<walk>-<NN>-id.png beside its capture (node scripts/zz-audit.mjs <dir> --idpass), build the mask with
walk-figure-mask.mjs at the PNG's own size, take the figure pixels (label low bits 1 and 2) and compare them with the ID pass
(luma >= 100). Prints one line per frame and the IoU per figure and for both; exits 1 if the combined IoU of any frame is below --min
(the page's grade and bloom move the two grey levels, so the per-figure values are only informative until calibrated on a capture).
"""
import re, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

def iou(a, b):
    union = np.logical_or(a, b).sum()
    return 1.0 if union == 0 else float(np.logical_and(a, b).sum() / union)

def main():
    args = sys.argv[1:]
    root = Path(args[0]); floor = float(args[args.index('--min') + 1]) if '--min' in args else .95
    script = Path(__file__).with_name('walk-figure-mask.mjs')
    bad = n = 0
    for f in sorted(root.glob('*-id.png')):
        m = re.match(r'(?:wk|cr)-(?:phone|desk)-(temple|tabernacle)-(\d+)-id\.png$', f.name)
        if not m: continue
        walk, stop = m.group(1), int(m.group(2))
        img = np.asarray(Image.open(f).convert('L'))
        h, w = img.shape
        out = subprocess.run(['node', str(script), walk, str(w), str(h), f'--stop={stop}'], capture_output=True)
        if out.returncode:
            print(f.name, 'MASK ERROR', out.stderr.decode()[-200:]); bad += 1; continue
        lab = np.frombuffer(out.stdout, dtype=np.uint8).reshape(h, w) & 15
        # the left figure is painted 200, the right 255; the mask's figure 1 is the left one (sorted by projected x)
        parts = [iou(lab == 1, (img >= 100) & (img < 228)), iou(lab == 2, img >= 228)]
        both = iou((lab == 1) | (lab == 2), img >= 100)
        ok = both >= floor   # per-figure values are informative: the page's grading moves the two greys
        bad += not ok; n += 1
        print(f'{f.name}: figure1 {parts[0]:.3f} figure2 {parts[1]:.3f} both {both:.3f} {"PASS" if ok else "FAIL"}')
    print(f'{n} frames, {bad} below {floor}')
    sys.exit(1 if bad or not n else 0)

if __name__ == '__main__':
    main()
