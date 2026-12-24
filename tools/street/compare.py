# Picture beside picture: python3 tools/street/compare.py out.webp <design sheet.webp> <outdir>/each_ id,id,... [street shots...]   the design on top, ours below it, the street under that
import sys
from PIL import Image
out,sheet,pre,ids,*st=sys.argv[1:]; ids=ids.split(','); W=1680; c=(len(ids)+1)//2 if len(ids)<=10 else 5
a=Image.open(sheet).convert('RGB'); a=a.resize((W,a.height*W//a.width),Image.LANCZOS); cw=W//c; ims=[Image.open(pre+i+'.png').convert('RGB') for i in ids]; ch=ims[0].height*cw//ims[0].width; rows=(len(ims)+c-1)//c
S=[Image.open(f).convert('RGB') for f in st]; per=6; sh=0; R=[]
for i in range(0,len(S),per):
    g=S[i:i+per]; w=W//len(g); h=max(int(x.height*w/x.width) for x in g); h=min(h,620); R.append((g,w,h)); sh+=h
o=Image.new('RGB',(W,a.height+rows*ch+sh),(16,14,24)); o.paste(a,(0,0)); y=a.height
for i,m in enumerate(ims): o.paste(m.resize((cw,ch),Image.LANCZOS),(i%c*cw,y+i//c*ch))
y+=rows*ch
for g,w,h in R:
    for i,m in enumerate(g):
        m=m.resize((w,m.height*w//m.width),Image.LANCZOS); t=max(0,(m.height-h)//2); o.paste(m.crop((0,t,w,t+h)),(i*w,y))
    y+=h
o.save(out,quality=86); print(o.size)
