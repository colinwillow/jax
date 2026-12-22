# tools/graffiti_placeholder.py -- a PLACEHOLDER for the shared graffiti sheet, textures/graffiti_atlas.webp: 2048 x 2048, 4 x 4 cells of 512, WHITE PAINT ON BLACK (a mask: src/03d_graffiti.js tints it).
# Colin paints the real sheet at the same layout: overwrite the file, nothing else changes. Keep ~24 px clear round every cell. Row by row from the top left:
#   tags: scrawl, underlined tag, tall tag, crossed-out tag | throw-ups: bubble shapes | marks: crown, star, arrow, eye | paint: splat, smear, long drips, spray cloud with a hole
import math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import os
R = 512; S = 2; N = R * S; random.seed(7)
def new(): return Image.new('L', (N, N), 0)
def stroke(im, pts, w, taper=.35, skip=0.0):
    d = ImageDraw.Draw(im); L = []
    for i in range(len(pts) - 1):
        p0 = pts[max(0, i - 1)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(len(pts) - 1, i + 2)]
        for k in range(48):
            t = k / 48; f = lambda a: .5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t ** 3); L.append((f(0) * N, f(1) * N))
    n = len(L)
    for i, (x, y) in enumerate(L):
        u = i / n; r = w * N * .5 * (taper + (1 - taper) * min(1, math.sin(math.pi * min(1, .12 + u * .9)) * 1.5)) * (1 + .1 * math.sin(i * .21))
        if skip and random.random() < skip: continue
        d.ellipse((x - r, y - r, x + r, y + r), fill=255)
def drip(im, x, y, l, w):
    d = ImageDraw.Draw(im); x *= N; y *= N; l *= N; w *= N * .5; d.polygon([(x - w, y), (x + w, y), (x + w * .55, y + l), (x - w * .55, y + l)], fill=255); d.ellipse((x - w * .95, y + l - w, x + w * .95, y + l + w * 1.3), fill=255)
def spray(im, x, y, r, n, big=.008):
    d = ImageDraw.Draw(im)
    for _ in range(n):
        a = random.random() * 6.283; q = r * (random.random() ** .6) * (1.15 if random.random() < .15 else 1); s = N * big * random.uniform(.15, 1) ** 2 + 1; px = (x + math.cos(a) * q) * N; py = (y + math.sin(a) * q) * N; d.ellipse((px - s, py - s, px + s, py + s), fill=255)
def worn(im, k=.35):     # dry brush streaks + scuffs bitten out of the paint
    m = Image.new('L', (N, N), 255); d = ImageDraw.Draw(m)
    for _ in range(int(260 * k)):
        x = random.random() * N; y = random.random() * N; l = random.uniform(.03, .2) * N; a = random.gauss(.25, .2); d.line((x, y, x + math.cos(a) * l, y + math.sin(a) * l), fill=0, width=random.choice([2, 2, 3, 5]))
    for _ in range(int(120 * k)):
        x = random.random() * N; y = random.random() * N; s = random.uniform(2, 13); d.ellipse((x - s, y - s * .6, x + s, y + s * .6), fill=0)
    return ImageChops.multiply(im, m)
def P(*a): return [(a[i], a[i + 1]) for i in range(0, len(a), 2)]
def bubble(shapes, fillk):   # a fat outline with a sketchy, half-filled inside
    a = new()
    for s in shapes: stroke(a, s, .17, .8)
    inn = a.filter(ImageFilter.MinFilter(9))
    for _ in range(3): inn = inn.filter(ImageFilter.MinFilter(9))
    line = ImageChops.subtract(a, inn); h = new(); d = ImageDraw.Draw(h)
    for i in range(-N, N * 2, 15): d.line((i, 0, i - N * .5, N), fill=255 if random.random() < fillk else 0, width=9)
    return ImageChops.lighter(line, ImageChops.multiply(inn, h))
C = []
c = new(); stroke(c, P(.1, .6, .18, .3, .24, .62, .32, .34, .38, .62, .5, .3, .5, .66, .62, .4, .7, .62, .82, .3, .9, .5), .045); stroke(c, P(.12, .75, .5, .7, .9, .77), .028); drip(c, .5, .64, .17, .022); drip(c, .24, .6, .1, .016); C.append(worn(c, .3))
c = new(); stroke(c, P(.12, .35, .3, .25, .22, .55, .12, .5, .32, .42), .05); stroke(c, P(.4, .28, .38, .56, .52, .54, .54, .3, .55, .58), .05); stroke(c, P(.86, .3, .66, .3, .68, .44, .86, .46, .84, .6, .64, .58), .05); stroke(c, P(.08, .72, .4, .68, .92, .74, .6, .8, .3, .79), .035); drip(c, .68, .58, .2, .02); C.append(worn(c, .3))
c = new(); stroke(c, P(.2, .85, .28, .15, .36, .8), .06); stroke(c, P(.22, .55, .5, .48), .04); stroke(c, P(.52, .15, .5, .85), .06); stroke(c, P(.52, .2, .8, .25, .54, .5, .84, .85), .06); drip(c, .5, .82, .12, .024); C.append(worn(c, .45))
c = new(); stroke(c, P(.15, .5, .25, .35, .35, .6, .45, .35, .55, .6, .65, .35, .75, .6, .85, .4), .05); stroke(c, P(.08, .3, .5, .5, .93, .72), .05, .7); stroke(c, P(.1, .73, .5, .5, .92, .26), .05, .7); spray(c, .5, .5, .4, 160, .006); C.append(worn(c, .4))
C.append(worn(bubble([P(.2, .3, .16, .7), P(.2, .32, .38, .36, .3, .5, .2, .5), P(.52, .3, .48, .68, .66, .7), P(.84, .3, .74, .5, .84, .7), P(.7, .5, .84, .5)], .7), .25))
C.append(worn(bubble([P(.3, .34, .16, .42, .2, .66, .34, .66), P(.5, .34, .42, .52, .52, .68, .62, .5, .5, .34), P(.72, .68, .72, .34, .86, .5, .74, .52)], .55), .25))
c = bubble([P(.22, .28, .4, .32, .24, .5, .42, .68, .2, .7), P(.6, .28, .56, .7), P(.6, .3, .82, .34, .8, .62, .6, .7)], .8); drip(c, .3, .74, .16, .024); drip(c, .7, .74, .1, .02); C.append(worn(c, .3))
c = new()
for r, w in ((.36, .05), (.24, .04)): stroke(c, [(.5 + r * math.cos(a) * (1 + .06 * math.sin(a * 3)), .5 + r * math.sin(a)) for a in [i * .42 for i in range(17)]], w, .8)
stroke(c, P(.3, .32, .7, .68), .05); stroke(c, P(.7, .32, .3, .68), .05); drip(c, .5, .86, .06, .02); C.append(worn(c, .35))
c = new(); stroke(c, P(.15, .7, .13, .3), .05, .8); stroke(c, P(.13, .3, .32, .52), .05, .8); stroke(c, P(.32, .52, .5, .2), .05, .8); stroke(c, P(.5, .2, .68, .52), .05, .8); stroke(c, P(.68, .52, .87, .3), .05, .8); stroke(c, P(.87, .3, .85, .7), .05, .8); stroke(c, P(.13, .7, .5, .74, .87, .7), .05, .8); drip(c, .32, .72, .16, .022); C.append(worn(c, .3))
c = new(); star = [(.5 + .38 * math.cos(-1.571 + i * 2.513), .5 + .38 * math.sin(-1.571 + i * 2.513)) for i in range(6)]
for i in range(5): stroke(c, [star[i], star[i + 1]], .045, .75)
spray(c, .5, .5, .3, 120, .005); C.append(worn(c, .3))
c = new(); stroke(c, P(.1, .7, .3, .74, .45, .5, .6, .3, .86, .3), .07, .7); stroke(c, P(.68, .14, .9, .3, .74, .5), .07, .8); drip(c, .3, .75, .14, .025); C.append(worn(c, .4))
c = new(); stroke(c, P(.1, .5, .5, .26, .9, .5), .05, .6); stroke(c, P(.1, .5, .5, .74, .9, .5), .05, .6); d = ImageDraw.Draw(c); d.ellipse((N * .4, N * .4, N * .6, N * .6), fill=255); d.ellipse((N * .49, N * .43, N * .55, N * .49), fill=0)
for x in (.3, .5, .7): stroke(c, P(x, .28 if x != .5 else .23, x + (x - .5) * .3, .12), .03, .6)
drip(c, .5, .72, .18, .03); C.append(worn(c, .25))
c = new(); spray(c, .48, .42, .2, 900, .03); spray(c, .5, .45, .4, 260, .014)
for x, l in ((.4, .25), (.52, .33), (.6, .18)): drip(c, x, .5, l, .02)
C.append(worn(c, .2))
c = new()
for i in range(26): y = .34 + i * .012; stroke(c, P(.06 + random.random() * .12, y + .03, .4, y - .02 + random.uniform(-.01, .01), .78 + random.random() * .16, y + .02), .011, .6, .1)
C.append(worn(c, .9))
c = new(); stroke(c, P(.08, .16, .5, .12, .92, .17), .1, .8)
for x in (.14, .23, .3, .41, .5, .57, .69, .78, .86): drip(c, x, .16, random.uniform(.15, .66), random.uniform(.014, .034))
C.append(worn(c, .3))
c = new(); spray(c, .5, .5, .4, 5200, .009); d = ImageDraw.Draw(c); d.rectangle((N * .36, N * .38, N * .66, N * .62), fill=0); C.append(c)
A = Image.new('L', (2048, 2048), 0); edge = Image.new('L', (R, R), 0); ImageDraw.Draw(edge).rectangle((16, 16, R - 17, R - 17), fill=255); edge = edge.filter(ImageFilter.GaussianBlur(5))
for i, c in enumerate(C): A.paste(ImageChops.multiply(c.resize((R, R), Image.LANCZOS), edge), ((i % 4) * R, (i // 4) * R))
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'textures', 'graffiti_atlas.webp'); A.convert('RGB').save(out, quality=82, method=6); print(len(C), os.path.getsize(out))
