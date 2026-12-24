"""PNG renders -> cropped WebP used by the samples. Images in one group share a crop so variants and on/off shots line up."""
import os, sys
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); OUT=H+'/out/'; DST=H+'/../src/assets/'
os.makedirs(DST, exist_ok=True)
GROUPS=[['ostrel-rust','ostrel-pine','ostrel-chalk'],['pellam-chalk','pellam-on','pellam-graphite','pellam-ochre'],['karsk-ochre','karsk-moss','karsk-ink'],['ostrel-brush'],['ostrel-gaskets'],['ostrel-open'],['pellam-cable'],['pellam-adapter']]
FLAT=['ostrel-macro','ostrel-grain','pellam-desk','pellam-head','pellam-joint','pellam-dial','karsk-macro','karsk-roll']
MAXH=1400
for g in GROUPS:
    ims={n:Image.open(OUT+n+'.png').convert('RGBA') for n in g if os.path.exists(OUT+n+'.png')}
    if not ims: continue
    sz=max((i.size for i in ims.values())); ims={n:(i if i.size==sz else i.resize(sz,Image.LANCZOS)) for n,i in ims.items()}
    bb=[i.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox() for i in ims.values()]; m=6
    b=(max(0,min(x[0] for x in bb)-m),max(0,min(x[1] for x in bb)-m),min(sz[0],max(x[2] for x in bb)+m),min(sz[1],max(x[3] for x in bb)+m))
    for n,i in ims.items():
        c=i.crop(b); cap=MAXH if n.split('-')[1] not in('brush','gaskets','cable','adapter','open') else 700
        if c.height>cap: c=c.resize((round(c.width*cap/c.height),cap),Image.LANCZOS)
        c.save(DST+n+'.webp',quality=88,method=6,alpha_quality=95); print(n,c.size,os.path.getsize(DST+n+'.webp')//1024,'KB')
for n in FLAT:
    if os.path.exists(OUT+n+'.png'):
        i=Image.open(OUT+n+'.png').convert('RGB'); i.save(DST+n+'.webp',quality=82,method=6); print(n,i.size,os.path.getsize(DST+n+'.webp')//1024,'KB')
