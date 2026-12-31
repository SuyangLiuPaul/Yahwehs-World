# PNG stills of scripts/capture-game-stills.mjs -> public/games/<id>.webp (960 x 540). Lossless where it fits the budget (pixel art: flat tones),
# otherwise the highest quality that does.   python3 -I scripts/game-stills-webp.py <dir with ark.png, tabernacle.png, temple.png>
import os, sys
from PIL import Image
src, dst, BUDGET = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'games'), 75 * 1024
for g in sys.argv[2:] or ('ark', 'tabernacle', 'temple'):
    im = Image.open(f'{src}/{g}.png').convert('RGB'); assert im.size == (960, 540), im.size
    out = f'{dst}/{g}.webp'; im.save(out, 'WEBP', lossless=True, method=6); how = 'lossless'
    q = 95
    while os.path.getsize(out) > BUDGET and q >= 50: im.save(out, 'WEBP', quality=q, method=6); how = f'q{q}'; q -= 5
    print(g, os.path.getsize(out), how)
