# Enlarge every PNG in <dir>/crops three times into <dir>/crops3x (nearest neighbour, so texels stay square).
import os, sys
from PIL import Image
D = sys.argv[1]; os.makedirs(D + '/crops3x', exist_ok=True); n = 0
for f in sorted(os.listdir(D + '/crops')):
    if f.endswith('.png'):
        i = Image.open(f'{D}/crops/{f}'); i.resize((i.width * 3, i.height * 3), Image.NEAREST).save(f'{D}/crops3x/{f}'); n += 1
print('crops3x', n)
