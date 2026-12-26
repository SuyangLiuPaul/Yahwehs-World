# B4R3: side-by-side strips (WebKit left, Chromium right) and one contact sheet per item and browser.
#   python3 -I scripts/contact-sheets-b4r3.py <shots dir>
import os, sys, math
from PIL import Image, ImageDraw
D = sys.argv[1]; os.makedirs(D + '/strips', exist_ok=True); os.makedirs(D + '/sheets', exist_ok=True)
files = sorted(f for f in os.listdir(D) if f.endswith('.png') and f.split('-', 1)[0] in ('webkit', 'chromium'))
keys = {}
for f in files:
    b, rest = f.split('-', 1); keys.setdefault(rest, {})[b] = f
n = 0
for rest, d in keys.items():
    ims = [Image.open(f'{D}/{d[b]}').convert('RGB') for b in ('webkit', 'chromium') if b in d]
    h = min(700, max(i.height for i in ims)); ims = [i.resize((max(1, int(i.width * h / i.height)), h)) for i in ims]
    im = Image.new('RGB', (sum(i.width for i in ims) + 10 * (len(ims) - 1), h), 'white'); x = 0
    for i in ims: im.paste(i, (x, 0)); x += i.width + 10
    im.save(f'{D}/strips/{rest}'); n += 1
print('strips', n)
items = {}
for f in files:
    b, rest = f.split('-', 1); items.setdefault((b, rest.split('-', 1)[0]), []).append(f)
TH = 260; COLS = 6; PER = 36; s = 0
for (b, item), fs in sorted(items.items()):
    for p in range(0, len(fs), PER):
        chunk = fs[p:p + PER]; thumbs = []
        for f in chunk:
            i = Image.open(f'{D}/{f}').convert('RGB'); i = i.resize((max(1, int(i.width * TH / i.height)), TH)); thumbs.append((f, i))
        cw = max(t.width for _, t in thumbs); rows = math.ceil(len(thumbs) / COLS)
        sheet = Image.new('RGB', (COLS * (cw + 6), rows * (TH + 6)), 'white'); dr = ImageDraw.Draw(sheet)
        for k, (f, t) in enumerate(thumbs):
            x, y = (k % COLS) * (cw + 6), (k // COLS) * (TH + 6); sheet.paste(t, (x, y)); dr.text((x + 3, y + 3), f.split('-', 1)[1][:int(cw / 6)], fill='red')
        sheet.save(f'{D}/sheets/{b}-{item}-{p // PER + 1}.png'); s += 1
print('sheets', s)
