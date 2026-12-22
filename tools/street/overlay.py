# overlay: the road as BUILT (from the game) on his own trace image
import json,math; from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
d=json.load(open('/tmp/claude-0/s/345743163339/scratchpad/od/built.json')); T=Image.open('/home/user/jax/images/reference/roads/overdrive/overdrive_trace_colin.png').convert('RGB'); W,H=T.size
# fit his image's px to plan metres from the road's extents in the picture
px=T.load(); bg=px[5,5]; xs=[];ys=[]
for y in range(0,H,6):
    for x in range(0,W,6):
        q=px[x,y]
        if sum(abs(a-b) for a,b in zip(q,bg))>120: xs.append(x); ys.append(y)
x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys); print('bg',bg,'ink',x0,x1,y0,y1)
K=10.0; f=lambda p:(x0+14+(p[0]+168)*K,y0+6+(p[1]+117)*K)
P=[f(p) for p in d['P']]; o=T.copy(); D=ImageDraw.Draw(o); D.line(P+[P[0]],fill=(255,40,140),width=12,joint='curve')
for i in range(0,len(P),40): x,y=P[i]; D.ellipse((x-12,y-12,x+12,y+12),fill=(255,230,0))
# error to his OBJ centreline
V=[tuple(map(float,l.split()[1:4])) for l in open('/home/user/jax/images/reference/roads/overdrive/Overdrive.obj') if l.startswith('v ')]; C=[((a[0]+b[0])/2,(a[2]+b[2])/2) for a,b in zip(V[::2],V[1::2])]
e=[min(math.dist(p,c) for c in C) for p in d['P'][::3]]; e2=[min(math.dist(p,c) for p in d['P']) for c in C[::3]]; print('built -> his max %.2f mean %.2f m (plan metres) | his -> built max %.2f'%(max(e),sum(e)/len(e),max(e2)))
o.resize((W//2,H//2),3).save('/tmp/claude-0/s/345743163339/scratchpad/od/overlay.jpg',quality=88)
