#!/bin/sh
# tools/sheet.sh out.jpg cols files...   contact sheet for review
out=$1; cols=$2; shift 2
python3 - "$out" "$cols" "$@" <<'P'
import sys
from PIL import Image
o,c,f=sys.argv[1],int(sys.argv[2]),sys.argv[3:]
w=int(1900/c); ims=[Image.open(x).convert('RGB') for x in f]; h=int(w*ims[0].height/ims[0].width)
s=Image.new('RGB',(c*w,-(-len(ims)//c)*h),'white')
for i,m in enumerate(ims): s.paste(m.resize((w-6,h-6),Image.LANCZOS),((i%c)*w,(i//c)*h))
s.save(o,quality=88)
P
