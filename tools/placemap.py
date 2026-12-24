# a plan of the city from the live tool's dump: python3 tools/placemap.py map.json out.png x0 z0 x1 z1 [pixels a metre]
import json, sys; from PIL import Image, ImageDraw
D = json.loads(open(sys.argv[1]).read().split('\n')[0]); x0, z0, x1, z1 = map(float, sys.argv[3:7]); k = float(sys.argv[7]) if len(sys.argv) > 7 else 5
im = Image.new('RGB', (int((x1-x0)*k), int((z1-z0)*k)), (18,14,30)); d = ImageDraw.Draw(im); P = lambda x, z: ((x-x0)*k, (z-z0)*k); R = D['road']; n = len(R)
for g in range(int(x0//20*20), int(x1), 20): d.line([P(g,z0),P(g,z1)], fill=(44,38,64)); d.text(P(g+.3,z0+.3), str(g), fill=(150,150,180))
for g in range(int(z0//20*20), int(z1), 20): d.line([P(x0,g),P(x1,g)], fill=(44,38,64)); d.text(P(x0+.3,g+.3), str(g), fill=(150,150,180))
for low in (1, 0):
  for i in range(n):
    a, b = R[i], R[(i+1) % n]
    if (a[2] < 1.2) != bool(low): continue
    if low: d.line([P(a[0],a[1]),P(b[0],b[1])], fill=(70,70,96), width=int(22.3*k))
    d.line([P(a[0],a[1]),P(b[0],b[1])], fill=(40,150,190) if low else (200,120,40), width=int(14.6*k))
    if i % 10 == 0: d.text(P(a[0],a[1]), f'{i}:{a[2]:.0f}', fill=(255,255,255))
for b in D['boxes']:
  if b[2]>x0 and b[0]<x1 and b[3]>z0 and b[1]<z1: d.rectangle([P(b[0],b[1]),P(b[2],b[3])], outline=(255,90,160), fill=(90,40,80) if b[2]-b[0]>2.4 else (255,220,90))
if D.get('tram'): d.line([P(a[0],a[1]) for a in D['tram']], fill=(255,60,180), width=3)
for a,b,c,e in [z[:4] for z in D['zones']]: d.rectangle([P(a,b),P(c,e)], outline=(120,255,120))
im.save(sys.argv[2])
