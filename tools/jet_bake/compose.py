import json
from PIL import Image, ImageDraw, ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
cols=[('src','SOURCE: jet_unsegmented.glb (Tripo, textured)'),('jet','BAKED: jet.glb (segmented, rebaked 2K)'),('far','FAR: Body_far (~1k quads)')]
rows=['front34','top']
R=900
W=Image.new('RGB',(R*3,R*2+70),(20,20,26)); d=ImageDraw.Draw(W)
for ci,(k,t) in enumerate(cols):
    d.text((ci*R+20,20),t,font=f2,fill=(240,240,240))
    for ri,v in enumerate(rows):
        W.paste(Image.open('r_%s_%s.png'%(k,v)),(ci*R,70+ri*R))
W.save('jet_bake_compare.png')
im=Image.open('r_exploded.png').convert('RGB'); d=ImageDraw.Draw(im)
lab=json.load(open('r_exploded.json'))
for n,(x,y,t) in lab.items():
    font=F if t=='MESH' else f2
    col=(255,255,255) if t=='MESH' else (255,220,60)
    dx = 12 if t!='MESH' else -40
    for ox,oy in [(-2,0),(2,0),(0,-2),(0,2)]: d.text((x+dx+ox,y-12+oy),n,font=font,fill=(0,0,0))
    d.text((x+dx,y-12),n,font=font,fill=col)
d.text((20,20),'jet.glb exploded: moving parts (white) + empties (yellow). Body = all static pieces in one mesh.',font=f2,fill=(255,255,255))
im.save('jet_bake_exploded.png')
