# python3 tools/tracks/sheet.py <dir> : the contact sheet out of the five pictures (title + map only)
import sys; from PIL import Image
d=sys.argv[1]; w=1000; g=24; W=2*w+3*g
def im(n,h,w): return Image.open(f'{d}/{n}.jpg').crop((0,0,1500,h)).resize((w,round(h*w/1500)),Image.LANCZOS)
rows=[[im('peak',1290,w),im('lake',1290,w)],[im('trinity',1318,w),im('ball',1318,w)],[im('joust',925,2*w+g)]]
H=g+sum(r[0].height+g for r in rows); o=Image.new('RGB',(W,H),(16,40,56)); y=g
for r in rows:
    for k,i in enumerate(r): o.paste(i,(g+k*(w+g),y))
    y+=r[0].height+g
o.save(f'{d}/all_five.jpg',quality=86); print(o.size)
