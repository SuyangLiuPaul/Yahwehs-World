#!/bin/bash
# Dev aid: capture a few review views and tile them into one sheet. walk-sheet.sh WALK DEVICE VIEWS(comma) OUTDIR [extra args]
W=$1; DEV=$2; V=$3; D=$4; shift 4
node "$(dirname "$0")/capture-walk-review.mjs" --url "${WALK_URL:-http://127.0.0.1:5391}" --out "$D" --walks "$W" --devices "$DEV" --variants clean --views "$V" "$@" 2>&1 | grep -iv "done\|^saved" 
python3 - "$W" "$DEV" "$V" "$D" <<'PY'
import sys
from PIL import Image
w,dev,views,d=sys.argv[1:5]
fs=[]
import os
for v in views.split(','):
    for suf in ('-clean.png','-clean-storm.png'):
        f=f'{d}/{dev}-{w}-{v}{suf}'
        if os.path.exists(f) and f not in fs: fs.append(f)
ims=[Image.open(f).convert('RGB') for f in fs]
tw=720; th=int(ims[0].height*tw/ims[0].width)
cols=2; rows=(len(ims)+1)//2
sheet=Image.new('RGB',(tw*cols,th*rows))
for i,im in enumerate(ims): sheet.paste(im.resize((tw,th)),((i%cols)*tw,(i//cols)*th))
sheet.save(f'{d}/sheet.png'); print(f'{d}/sheet.png', len(ims))
PY
