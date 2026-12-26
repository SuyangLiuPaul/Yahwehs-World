# Lay the eight panels of one stop (scripts/walk-layer-strip.mjs) out left to right with labels: <out>/strip-<engine>-<walk>-<NN>.png
import sys
from PIL import Image, ImageDraw
out, eng, walk, nn, *labels = sys.argv[1:]
W = 560
panels = []
for label in labels:
    im = Image.open(f"{out}/{eng}-{walk}-{nn}-p{label.split()[0]}.png").convert("RGB")
    panels.append(im.resize((W, round(im.height * W / im.width)), Image.LANCZOS))
H = panels[0].height
strip = Image.new("RGB", (W * len(labels) + (len(labels)-1) * 8, H + 34), (24, 24, 24))
d = ImageDraw.Draw(strip)
for k, im in enumerate(panels):
    x = k * (W + 8)
    strip.paste(im, (x, 34))
    d.text((x + 8, 10), labels[k], fill=(235, 235, 235))
strip.save(f"{out}/strip-{eng}-{walk}-{nn}.png")
print("wrote", f"{out}/strip-{eng}-{walk}-{nn}.png")
