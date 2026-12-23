# HERO CARS: packs the painted sheets (art/<name>.png, 1536x1024, see docs/HERO_CARS.md) into one 1024 atlas per hero: python3 tools/herocar_atlas.py <artdir>
# Every atlas has the SAME cells (src/12zzm_herocar.js HCA), so a body is only a map swap. The sheet's grey ground is filled with the nearest paint.
import sys, numpy as np
from PIL import Image
D = sys.argv[1]; OUT = 'textures/vehicles/'; import os; os.makedirs(OUT, exist_ok=True)
S = {k: Image.open(f'{D}/{k}.png').convert('RGB') for k in ('mam', 'mech', 'kuro')}
CELL = dict(doorL=(0,0,448,224), doorR=(448,0,448,224), seat=(896,0,128,128), tread=(896,128,128,96), bonnet=(0,224,288,224), front=(288,224,480,160), shield=(768,224,256,208),
  sw=(288,384,480,64), wheel=(0,448,256,256), plain=(256,448,256,160), skid=(512,448,256,160), lug=(768,448,256,160),
  rust=(256,608,128,96), tube=(384,608,128,96), white=(512,608,128,96), check=(640,608,128,96), tusk=(768,608,128,96), belt=(896,608,128,96),
  rad=(0,704,192,160), eng=(192,704,192,160), dash=(384,704,192,128), char=(576,704,224,160), fur=(800,704,224,224), rear=(0,864,320,96), jerry=(320,864,224,160), turbo=(544,864,256,160))
MECH = dict(wheel=(20,12,374,362), tread=(404,24,740,346), rad=(784,24,1134,346), eng=(1166,20,1514,348), rust=(40,384,354,654), tube=(400,384,744,560), white=(790,384,1120,654), check=(1164,384,1508,654), seat=(18,676,360,1004), dash=(392,688,760,996), tusk=(880,752,960,812), char=(1144,688,1514,996), belt=(404,560,740,650))
MAM = dict(doorL=(26,362,546,624), doorR=(576,362,1056,624), bonnet=(634,24,1026,322), front=(20,100,598,268), shield=(1098,350,1488,634), plain=(36,676,488,956), skid=(1070,46,1502,314), lug=(528,674,1050,960), fur=(1110,676,1486,976))
KURO = dict(doorL=(30,406,510,646), doorR=(566,408,1000,644), bonnet=(596,30,968,360), front=(16,198,524,286), shield=(1044,476,1506,616), rear=(1044,476,1506,616), plain=(572,414,712,512), skid=(46,736,496,934), lug=(574,684,986,972), jerry=(574,684,986,972), turbo=(1040,732,1512,934), rad=(1042,94,1494,324))
DEF = dict(doorL=('mech',MECH['char']), doorR=('mech',MECH['char']), bonnet=('mech',MECH['white']), front=('mech',MECH['rust']), shield=('mech',MECH['check']), plain=('mech',MECH['char']), skid=('mech',MECH['white']), lug=('mam',MAM['lug']), fur=('mech',MECH['rust']))
def grey(a):   # the sheet's ground
    f = a.astype(int); return (abs(f[..., 0] - 128) < 12) & (abs(f[..., 1] - 128) < 12) & (abs(f[..., 2] - 129) < 12) & (f.max(-1) - f.min(-1) < 9)
def fill(a):   # flood the ground in from the cell's border only; then grow the nearest paint into it
    g = grey(a); H, W = g.shape; m = np.zeros_like(g); m[0], m[-1], m[:, 0], m[:, -1] = g[0], g[-1], g[:, 0], g[:, -1]
    while True:
        n = m.copy(); n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]; n &= g
        if (n == m).all(): break
        m = n
    for _ in range(3): n = m.copy(); n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]; m = n
    a = a.copy(); k = ~m
    while not k.all():
        d = 0
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
            r, q = np.roll(a, s, ax), np.roll(k, s, ax)
            if ax == 0: q[0 if s > 0 else -1] = False
            else: q[:, 0 if s > 0 else -1] = False
            t = q & ~k; a[t] = r[t]; k = k | t; d += t.sum()
        if not d: break
    return a
LIFT = dict(char=1.45, tube=1.35, belt=1.4, rust=1.25, eng=1.2, dash=1.25, tread=1.15, wheel=1.1)   # the darkest paint, lifted: in the game's night it would be one black shape
def put(im, cell, src, box):
    x, y, w, h = CELL[cell]; a = fill(np.asarray(src.crop(box))); p = 2; k = LIFT.get(cell, 1); a = Image.fromarray(np.clip(a * k + (6 if k > 1 else 0), 0, 255).astype(np.uint8))
    im.paste(a.resize((w, h), Image.LANCZOS), (x, y)); im.paste(a.resize((w - 2 * p, h - 2 * p), Image.LANCZOS), (x + p, y + p))   # 2 px of its own border round every cell
SW = ['#0b0910', '#ff3aa8', '#2c2a36', '#e0a020', '#9a4680', '#f2ead8', '#ffb43c', '#dff4ff', '#8c1c24', '#4a4654']   # ink, hot pink, dark, yellow, purple, cream, amber, lamp, tail red, steel (48 px each)
for name, H in dict(mammoth={k: ('mam', v) for k, v in MAM.items()}, kuro={k: ('kuro', v) for k, v in KURO.items()}, plain=DEF).items():
    im = Image.new('RGB', (1024, 1024), '#1b1922')
    for k, b in MECH.items(): put(im, k, S['mech'], b)
    for k, (s, b) in H.items(): put(im, k, S[s], b)
    for i, c in enumerate(SW): im.paste(c, (288 + i * 48, 384, 336 + i * 48, 448))
    im.save(f'{OUT}herocar_{name}.webp', quality=88, method=6); print(name, os.path.getsize(f'{OUT}herocar_{name}.webp') // 1024, 'KB')
