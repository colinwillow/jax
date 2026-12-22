#!/bin/bash
# taview + one contact sheet: tools/tav.sh <dir> <assets or shots.json>
node "$(dirname "$0")/taview.mjs" "$1" "$2" && python3 - "$1" <<'P'
import sys,glob,os
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/*.png'),key=os.path.getmtime)[:6];n=len(f);c=min(3,n);W=Image.new('RGB',(960*c,720*((n+c-1)//c)))
for i,x in enumerate(f): W.paste(Image.open(x).convert('RGB').resize((960,720)),(i%c*960,i//c*720))
W.save(sys.argv[1]+'/m.jpg',quality=88)
P
