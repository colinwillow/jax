# BATTLE LAYOUTS ON PAPER (docs/BATTLE_LAYOUTS.md): python3 -I tools/battle/layouts/draw.py outdir. Metres, x east, y south, 0,0 = the middle. Change a number, run again.
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
OUT = sys.argv[1]; PX = 1500; SS = 2
SIDE = {'PINK': '#ff3f95', 'ORANGE': '#ffa31a', 'GREEN': '#86d62a', 'VIOLET': '#8f6bff'}
def font(s): 
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        try: return ImageFont.truetype(p, int(s))
        except OSError: pass
    return ImageFont.load_default(int(s))
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def spline(P, n=24, loop=False):
    P = [tuple(map(float, p)) for p in P]; Q = [P[-1]] + P + [P[0], P[1]] if loop else [P[0]] + P + [P[-1]]; o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i-1:i+3]
        for k in range(n):
            t = k / n; o.append(tuple(.5 * (2*b[j] + (c[j]-a[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0, 1)))
    o.append(o[0] if loop else P[-1]); return o
def rot(p, k): x, y = p[:2]; k %= 4; return [(x, y), (-y, x), (-x, -y), (y, -x)][k]
def rnd(seed): return np.random.default_rng(seed)
class Map:
    def __init__(s, name, sub, w, h):
        s.name, s.sub, s.w, s.h = name, sub, w, h; s.z = PX * SS / w; s.W, s.H = PX * SS, int(PX * SS * h / w)
        ys, xs = np.mgrid[0:s.H, 0:s.W]; s.x = xs / s.z - w / 2; s.y = ys / s.z - h / 2; s.g = np.zeros((s.H, s.W)); s.wet = np.zeros((s.H, s.W), bool); s.ops = []
        r = rnd(5); n = gaussian_filter(r.normal(size=(s.H // 8 + 2, s.W // 8 + 2)), 9); n /= abs(n).max(); s.noise = np.asarray(Image.fromarray(n.astype('f4')).resize((s.W, s.H), Image.BICUBIC))
    def T(s, p): return ((p[0] + s.w / 2) * s.z, (p[1] + s.h / 2) * s.z)
    def mask(s, pts, wide=None):
        im = Image.new('L', (s.W, s.H)); d = ImageDraw.Draw(im); q = [s.T(p) for p in pts]
        if wide is None: d.polygon(q, fill=255)
        else:
            d.line(q, fill=255, width=int(wide * s.z), joint='curve'); r = wide * s.z / 2
            for a in (q[0], q[-1]): d.ellipse([a[0]-r, a[1]-r, a[0]+r, a[1]+r], fill=255)
        return np.asarray(im) / 255.
    def disc(s, c, r, h, soft=3): k = 1 - sm(r - soft, r + soft, np.hypot(s.x - c[0], s.y - c[1])); s.g = s.g * (1 - k) + h * k
    def area(s, pts, h, soft=3, wide=None): k = gaussian_filter(s.mask(pts, wide), soft * s.z / 2); s.g = s.g * (1 - k) + h * k
    def water(s, pts, wide=None): s.wet |= s.mask(pts, wide) > .5
    def pool(s, c, r, seed=1):
        g = rnd(seed); a = np.linspace(0, math.tau, 11)[:-1]; s.water(spline([(c[0] + math.cos(t) * r * g.uniform(.75, 1.15), c[1] + math.sin(t) * r * g.uniform(.75, 1.15)) for t in a], loop=True))
    def base(s):
        lo, hi = s.g.min(), s.g.max(); t = np.clip((s.g - 0) / 18, -.3, 1); n = s.noise * .5
        c = np.stack([66 + 92*t + 16*n, 92 + 58*t + 18*n, 74 + 62*t + 10*n], -1); gy, gx = np.gradient(s.g, 1 / s.z); L = np.clip(1 - (gx + gy) * .42, .38, 1.55); c *= L[..., None]
        steep = np.clip(np.hypot(gx, gy) - .55, 0, 1)[..., None]; c = c * (1 - steep * .75) + np.array([104, 78, 104]) * L[..., None] * steep * .75
        q = np.abs(s.g / 3 - np.round(s.g / 3)) * 3; c[(q < .07) & (np.hypot(gx, gy) > .03) & (np.hypot(gx, gy) < .6)] *= .84
        if s.wet.any():
            w = s.wet.astype(float); e = gaussian_filter(w, 2.2 * s.z); deep = np.clip((e - .5) * 2, 0, 1)[..., None]; wc = np.array([60, 178, 190]) * (1 - deep) + np.array([22, 84, 122]) * deep; c = np.where(s.wet[..., None], wc, c); shore = (gaussian_filter(w, .8 * s.z) > .12) & ~s.wet; c[shore] = c[shore] * .45 + np.array([150, 134, 92]) * .55
        s.im = Image.fromarray(np.clip(c, 0, 255).astype('u1')); s.d = ImageDraw.Draw(s.im)
    def line(s, P, col, w, dash=None):
        q = [s.T(p) for p in P]; w = max(1, int(w * s.z))
        if not dash:
            s.d.line(q, fill=col, width=w)
            if w > 5:
                h = w / 2 - .5
                for a in q[1:-1]: s.d.ellipse([a[0]-h, a[1]-h, a[0]+h, a[1]+h], fill=col)
            return
        on, off = dash[0] * s.z, dash[1] * s.z; acc = 0; seg = []
        for a, b in zip(q, q[1:]):
            L = math.dist(a, b); n = max(1, int(L / 2))
            for i in range(n):
                t = i / n; p = (a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t); acc += L / n
                if acc % (on + off) < on: seg.append(p)
                elif seg:
                    if len(seg) > 1: s.d.line(seg, fill=col, width=w)
                    seg = []
        if len(seg) > 1: s.d.line(seg, fill=col, width=w)
    def shadow(s, fn, off=1.2, blur=1.0, k=.55):
        m = Image.new('L', (s.W, s.H)); D = ImageDraw.Draw(m); fn(D); m = m.transform(m.size, Image.AFFINE, (1, 0, -off * s.z, 0, 1, -off * s.z)).filter(ImageFilter.GaussianBlur(blur * s.z / 2)); s.im.paste(Image.new('RGB', (s.W, s.H), '#0a0714'), (0, 0), m.point(lambda v: int(v * k))); s.d = ImageDraw.Draw(s.im)
    def road(s, P, w=10, kind='road', loop=False, br=False):
        P = spline(P, loop=loop); q = [s.T(p) for p in P]
        if br: s.shadow(lambda D: D.line(q, fill=255, width=int((w + 2) * s.z), joint='curve'), 2.4, 1.6, .7)
        if kind == 'dirt': s.line(P, '#5d4a3c', w + 1); s.line(P, '#8a6d52', w - 1); return
        if kind == 'path': s.line(P, '#4d4560', w + .8); s.line(P, '#9a8fb0', w); return
        s.line(P, '#e9e4f2' if not br else '#ffd23d', w + 1.6); s.line(P, '#d8385f' if not br else '#40304f', w + 1.6, (3, 3)); s.line(P, '#3b3548', w); s.line(P, '#e8e2f4', .35 + w * .02, (4, 5))
    def under(s, P, w=6): P = spline(P); s.line(P, '#0d0a18', w + 1.4, (5, 3)); s.line(P, '#36f4ff', w * .3, (5, 3))
    def rail(s, P): P = spline(P); s.line(P, '#1b1026', 1.7); s.line(P, '#36f4ff', .9)
    def jump(s, a, b, col='#c6ff2e'):
        mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2; L = math.dist(a, b); n = ((a[1]-b[1])/L, (b[0]-a[0])/L); c = (mx + n[0]*L*.18, my + n[1]*L*.18); P = [((1-t)**2*a[0]+2*t*(1-t)*c[0]+t*t*b[0], (1-t)**2*a[1]+2*t*(1-t)*c[1]+t*t*b[1]) for t in np.linspace(0, 1, 30)]; u = s.w / 220
        s.line(P, '#140d20', 2.2*u, (4*u, 2.4*u)); s.line(P, col, 1.2*u, (4*u, 2.4*u)); e, f = P[-1], P[-4]; k = math.atan2(e[1]-f[1], e[0]-f[0]); r = 5.5*u; s.d.polygon([s.T((e[0]+math.cos(k+j)*r*m, e[1]+math.sin(k+j)*r*m)) for j, m in ((0, 1), (2.4, .9), (-2.4, .9))], fill=col, outline='#140d20')
    def box(s, c, w, h, a=0, col='#7d6f96', tall=3):
        a = math.radians(a); P = [(c[0] + x*math.cos(a) - y*math.sin(a), c[1] + x*math.sin(a) + y*math.cos(a)) for x, y in ((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2))]; q = [s.T(p) for p in P]; s.shadow(lambda D: D.polygon(q, fill=255), tall * .45, .8, .65); s.d.polygon(q, fill=col, outline='#1a1228'); s.d.line(q + [q[0]], fill='#1a1228', width=max(2, int(.35*s.z)))
        i = .72; s.d.polygon([s.T((c[0]+(p[0]-c[0])*i, c[1]+(p[1]-c[1])*i)) for p in P], fill=tuple(min(255, int(v*1.18)) for v in Image.new('RGB', (1, 1), col).getpixel((0, 0))))
    def boxes(s, L, **k):
        for b in L: s.box(b[:2], b[2], b[3], b[4] if len(b) > 4 else 0, **k)
    def wall(s, P, col='#cbbbe6', w=1.6, sp=True): P = spline(P) if sp else P; q = [s.T(p) for p in P]; s.shadow(lambda D: D.line(q, fill=255, width=int(w * s.z)), 1, .7, .6); s.line(P, '#1a1228', w + .9); s.line(P, col, w)
    def trees(s, c, r, n, seed=3, tr=3.4):
        g = rnd(seed); 
        for _ in range(n):
            a, d = g.uniform(0, math.tau), r * math.sqrt(g.uniform()); x, y = c[0] + math.cos(a)*d, c[1] + math.sin(a)*d; X, Y = s.T((x, y)); R = tr * g.uniform(.7, 1.15) * s.z; s.d.ellipse([X-R+R*.35, Y-R+R*.4, X+R+R*.35, Y+R+R*.4], fill='#1d1a2a'); s.d.ellipse([X-R, Y-R, X+R, Y+R], fill=['#b8465f', '#c9587a', '#94405e'][int(g.integers(3))]); s.d.ellipse([X-R*.6, Y-R*.7, X+R*.2, Y+R*.1], fill='#dd7f97')
    def home(s, c, side, size=22, a=0):
        col = SIDE[side]; s.box(c, size, size, a, '#2b2238', 4); r = size * .30; X, Y = s.T(c); R = r * s.z; s.d.ellipse([X-R, Y-R, X+R, Y+R], fill=col, outline='#0d0916', width=int(.5*s.z)); P = [(c[0]+x*size*.5, c[1]+y*size*.5) for x, y in ((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))]; k = math.radians(a); P = [(c[0]+(p[0]-c[0])*math.cos(k)-(p[1]-c[1])*math.sin(k), c[1]+(p[0]-c[0])*math.sin(k)+(p[1]-c[1])*math.cos(k)) for p in P]; s.line(P, col, size * .07); f = font(R * 1.25); s.d.text((X, Y), 'M', fill='#120a1c', font=f, anchor='mm')
    def pad(s, c, r=6, col='#f3ecff', t=''):
        X, Y = s.T(c); R = r * s.z; q = [(X + math.cos(i*math.tau/6)*R, Y + math.sin(i*math.tau/6)*R) for i in range(6)]; s.d.polygon(q, fill='#1a1228', outline=col, width=int(r*.2*s.z)); s.d.text((X, Y), t or 'P', fill=col, font=font(R*(1.05 if len(t) < 2 else 1.9 / len(t))), anchor='mm')
    def tag(s, c, t, col='#ffffff', k=1.0):
        f = font(31 * SS * k); X, Y = s.T(c); L = t.split('\n'); lh = 38 * SS * k; w = max(s.d.textlength(q, font=f) for q in L); s.d.rounded_rectangle([X-w/2-14*SS, Y-lh*len(L)/2-7*SS, X+w/2+14*SS, Y+lh*len(L)/2+7*SS], 8*SS, fill='#120b1d', outline=col, width=2*SS)
        for i, q in enumerate(L): s.d.text((X, Y + (i-(len(L)-1)/2)*lh), q, fill=col, font=f, anchor='mm')
    def num(s, c, n):
        X, Y = s.T(c); R = 25 * SS; s.d.ellipse([X-R, Y-R, X+R, Y+R], fill='#c6ff2e', outline='#120b1d', width=4*SS); s.d.text((X, Y), str(n), fill='#120b1d', font=font(34*SS), anchor='mm')
    def out(s, fn, notes, scale):
        im = s.im.resize((PX, s.H // SS), Image.LANCZOS); top, rows = 128, []
        for i, n in enumerate(notes):
            f = font(30); w = ''; first = True; D = ImageDraw.Draw(im)
            for q in n.split():
                if D.textlength(w + ' ' + q, font=f) > PX - 150: rows.append((i + 1 if first else 0, w)); w = q; first = False
                else: w = (w + ' ' + q).strip()
            rows.append((i + 1 if first else 0, w))
        o = Image.new('RGB', (PX, top + im.height + 40 + len(rows) * 44 + 34), '#14101f'); D = ImageDraw.Draw(o); D.text((36, 18), s.name, fill='#ff3f95', font=font(56)); D.text((36, 84), s.sub, fill='#d9cdee', font=font(27)); o.paste(im, (0, top)); y = top + im.height + 28; L = scale * PX / s.w; X0 = PX - 40 - L; Y0 = top - 26; D.line([X0, Y0, X0 + L, Y0], fill='#ffffff', width=6); D.text((X0 + L/2, Y0 - 30), f'{scale} m', fill='#ffffff', font=font(28), anchor='mm')
        for n, t in rows:
            if n: D.ellipse([36, y, 76, y + 40], fill='#c6ff2e'); D.text((56, y + 20), str(n), fill='#120b1d', font=font(26), anchor='mm')
            D.text((94, y + 20), t, fill='#f3ecff', font=font(30), anchor='lm'); y += 44
        o.save(f'{OUT}/{fn}.jpg', quality=88); s.im.resize((int(PX * s.w / 640), int(PX * s.h / 640)), Image.LANCZOS).save(f'{OUT}/{fn}_s.png')
SN = list(SIDE)

# ---------------- 1 · SMALL: THE PINWHEEL
def pinwheel():
    m = Map('THE PINWHEEL', 'SMALL  ·  4 players  ·  on foot and skates  ·  2 to 3 minutes', 160, 160); m.g[:] = 9
    m.disc((0, 0), 74, 7, 3); m.disc((0, 0), 45, 0, 2); 
    for k in range(4): m.area([rot(p, k) for p in ((-52, -40), (-30, -50), (-10, -46), (6, -37), (16, -26))], 3.5, 4, 9)
    m.disc((0, 0), 10, 3.2, 1.2)
    for k in range(4): m.pool(rot((-24, -14), k), 5.5, 4 + k)
    m.base(); m.road([(math.cos(a) * 59, math.sin(a) * 59) for a in np.linspace(0, math.tau, 17)[:-1]], 7, 'path', True)
    for k in range(4): m.road([rot(p, k) for p in ((-50, -44), (-32, -50), (-12, -47), (5, -38), (15, -26), (17, -15))], 8)
    for k in range(4):
        m.wall([rot(p, k) for p in ((-22, -39.5), (-31, -33), (-38, -25))], w=1.3); m.rail([rot(p, k) for p in ((0, -56), (-5, -36), (-4, -20), (-1, -10))])
        for b in ((27, -24, 6, 3, 40), (31, 6, 3, 7, 10), (22, -3, 4, 4, 30), (11, -15, 5, 2.4, -30)): c = rot(b, k); m.box(c, b[2], b[3], b[4] + 90 * k, '#a08bc4', 2.4)
        m.trees(rot((66, -18), k), 5, 4, k + 2, 2.6); m.trees(rot((67, 20), k), 5, 4, k + 9, 2.6)
    for k, s in enumerate(SN): m.home(rot((-51, -51), k), s, 19, 45)
    m.pad((0, 0), 7.5, '#c6ff2e', 'LIFT')
    m.num((-6, -51), 1); m.num((14, -2), 2); m.num((-10, -28), 3); m.num((59, 6), 4)
    m.out('1_small_pinwheel', ['Every home has one fast ramp, and it lands in front of the next home, clockwise. So you attack one way and get attacked from the other.', 'The lift in the middle throws you onto a sky plate above it. From there you can shoot into all four ramps, but it has no cover.', 'Grind rails cut straight from the rim to the middle: the quickest way in, and everybody hears you coming.', 'The path along the rim is the slow, safe way to a neighbour. Good for sneaking a tower up behind their wall.'], 40)
# ---------------- 2 · MEDIUM: FOUR CIRCLES
def circles():
    m = Map('FOUR CIRCLES', 'MEDIUM  ·  4 players  ·  cars and on foot  ·  4 to 6 minutes', 330, 330); m.g[:] = 17; C = 69
    H = {(-1, -1): 9, (1, -1): 1, (1, 1): 9, (-1, 1): 1}
    for (a, b), h in H.items(): m.disc((a * C, b * C), 73, h, 3)
    m.disc((0, 0), 27, 5, 6); 
    for p, q in (((-24, -74), (24, -74)), ((74, -24), (74, 24)), ((24, 74), (-24, 74)), ((-74, 24), (-74, -24))): m.area([p, q], 5, 7, 24)
    m.pool((62, -62), 27, 3); m.pool((-62, 62), 27, 8); m.disc((62, -62), 9, 3, 2); m.disc((-62, 62), 9, 3, 2)
    for c in ((62, -62), (-62, 62)): m.wet &= np.hypot(m.x - c[0], m.y - c[1]) > 9
    m.disc((-62, -62), 17, 14, 3); m.disc((62, 62), 17, 14, 3); m.base()
    for a, b in H: m.road([(a * C + math.cos(t) * 47, b * C + math.sin(t) * 47) for t in np.linspace(0, math.tau, 17)[:-1]], 10, 'road', True)
    for k in range(4): m.road([rot(p, k) for p in ((-34, -98), (-14, -80), (0, -74), (14, -80), (34, -98))], 11, 'road'); m.road([rot(p, k) for p in ((-38, -36), (-22, -20), (-8, -7))], 7, 'dirt')
    for k in range(4): m.under([rot(p, k) for p in ((40, -68), (28, -52), (22, -34), (9, -14))], 5) if k % 2 == 0 else None
    for k in range(4):
        for b in ((-20, -40, 9, 6, 40), (-98, -50, 8, 6, 20), (-50, -98, 6, 8, 20), (-128, -44, 7, 10, 25)): c = rot(b, k); m.box(c, b[2], b[3], b[4] + 90 * k, '#8f7bb4' if k % 2 else '#a9807c', 4)
    for k in range(4): m.trees(rot((-132, -72), k), 5, 4, k + 3, 4.2); m.trees(rot((-72, -132), k), 5, 4, k + 13, 4.2); m.trees(rot((-46, -128), k), 4, 3, k + 23, 4)
    m.jump((-30, -58), (30, -52)); m.jump((58, 30), (52, -30)); m.jump((30, 58), (-30, 52)); m.jump((-58, -30), (-52, 30))
    for k, s in enumerate(SN): m.home(rot((-104, -104), k), s, 25, 45)
    for k in range(4): m.pad(rot((0, -74), k), 8.5, '#ffffff', 'G')
    m.pad((0, 0), 12, '#c6ff2e', 'KEY'); m.tag((-62, -62), 'HIGH', '#ffd23d'); m.tag((62, 62), 'HIGH', '#ffd23d'); m.tag((62, -62), 'LOW', '#36f4ff'); m.tag((-62, 62), 'LOW', '#36f4ff')
    m.num((0, -96), 1); m.num((-44, -62), 2); m.num((20, 14), 3); m.num((34, -40), 4)
    m.out('2_medium_four_circles', ['Four round valleys that touch. Two are high and dry, two are low with a lake. Neighbours only meet at a gate (G) you can shut or blow open.', 'High to low is one big car jump. Low to high is a climb round the ring. High homes attack fast, but it is a long way back.', 'The middle holds a KEY: carry it to any gate to lock it for a minute, so you choose who fights whom.', 'Low homes have a secret: a pipe under the ground from their lake straight to the middle.'], 80)
# ---------------- 3 · MEDIUM, TWO TEAMS: THREE DECKS
def decks():
    m = Map('THREE DECKS', 'MEDIUM  ·  2 teams  ·  1 on 1 up to 4 on 4  ·  5 minutes', 360, 250); m.g[:] = 12; m.area([(-165, -78), (165, -96), (168, 78), (-165, 96)], 4, 6)
    can = spline([(-128, 62), (-80, 40), (-36, 52), (0, 26), (0, -26), (36, -52), (80, -40), (128, -62)]); m.area(can, -3, 2.5, 21); m.water(can, 11); m.base()
    m.road([(-128, -8), (-84, -6), (-42, 8), (0, 0), (42, -8), (84, 6), (128, 8)], 12)
    m.road([(-134, 12), (-122, 40), (-104, 74), (-52, 84), (-12, 76), (24, 66)], 9); m.road([(134, -12), (122, -40), (104, -74), (52, -84), (12, -76), (-24, -66)], 9)
    for q in ((1, 1), (-1, -1)):
        for x, y, w, h in ((-96, -36, 20, 18), (-66, -34, 20, 16), (-90, 20, 14, 11), (-60, 22, 16, 11), (-36, -28, 14, 16), (-32, 28, 14, 9), (-70, 62, 18, 10), (-40, 66, 16, 10)): m.box((x*q[0], y*q[1]), w, h, 4*q[0], '#8f7bb4' if q[0] > 0 else '#a9807c', 6)
    m.road([(-136, -12), (-128, -44), (-108, -74), (-60, -66), (-20, -44), (20, 44), (60, 66), (108, 74), (128, 44), (136, 12)], 11, 'road', br=True)
    m.road([(-24, -66), (-46, -57)], 7, 'path'); m.road([(24, 66), (46, 57)], 7, 'path')
    for q in (1, -1): m.trees((-152*q, 70*q), 14, 9, 4, 4.6); m.trees((-150*q, -74*q), 12, 7, 6, 4.6); m.rail([(-96*q, -80*q), (-88*q, -50*q), (-80*q, -26*q)]); m.pad((-116*q, 57*q), 6, '#36f4ff', 'H'); m.pad((-9*q, 14*q), 6, '#36f4ff', 'H')
    m.jump((-8, -20), (12, 34)) if 0 else None
    m.home((-142, 0), 'PINK', 28); m.home((142, 0), 'VIOLET', 28); m.pad((0, 0), 11, '#c6ff2e', 'B'); m.num((-60, -84), 1); m.num((-42, -7), 2); m.num((-84, 41), 3); m.num((24, -16), 4)
    m.out('3_medium_three_decks', ['THE HIGHWAY (yellow edge), up on pillars. The fastest way for cars, but no cover, and everybody can see you.', 'THE STREET, in the middle. The robots march here, between shops you can fight inside.', 'THE CANAL, down below. Slow and hidden, on foot, skates or hover. It comes up through manholes (H) behind their wall.', 'The big button (B) drops the middle piece of the highway onto the street. Whoever is on it falls, whoever is under it is squashed.'], 80)
# ---------------- 4 · LARGE: THE DAM
def dam():
    m = Map('THE DAM', 'LARGE  ·  4 players or 2 teams  ·  you need a car  ·  8 to 10 minutes', 640, 640); m.g[:] = 10 + 5 * m.noise
    e = (abs(m.x)**4 + abs(m.y)**4) ** .25 + 34 * m.noise; m.g += 18 * sm(292, 350, e); riv = spline([(0, -128), (16, -84), (-22, -34), (-14, 22), (30, 66), (22, 124), (-24, 176), (-10, 236), (0, 330)]); m.area(riv, 3, 14, 96); m.area(riv, -1, 6, 44); m.area([(-150, -300), (150, -300), (130, -170), (0, -150), (-130, -170)], 16, 12)
    m.disc((-190, 0), 48, 26, 22); m.disc((192, 26), 50, 26, 22); m.disc((-205, -4), 16, 32, 10); m.water(spline([(-150, -250), (-60, -286), (60, -284), (150, -246), (128, -186), (60, -160), (0, -152), (-60, -160), (-128, -186)], loop=True)); m.water(spline([(-60, 250), (-20, 226), (40, 232), (80, 262), (40, 292), (-30, 290)], loop=True)); m.water(riv, 9); m.base()
    P = [(-216, -222), (-160, -138), (-60, -134), (0, -141), (60, -134), (160, -138), (216, -222)]
    m.road([(-226, -196), (-262, -110), (-252, -20), (-268, 70), (-246, 150), (-226, 206)], 13); m.road([(226, -196), (262, -110), (258, 0), (268, 90), (246, 150), (226, 206)], 13); m.road([(-216, 226), (-130, 250), (-70, 214), (0, 206), (74, 216), (130, 250), (216, 226)], 13, br=False)
    m.road([(-204, -204), (-150, -150), (-104, -96), (-50, -62), (-48, -28), (-42, 22), (0, 68), (-8, 122), (-54, 166), (-120, 186), (-204, 204)], 12, 'dirt'); m.road([(204, -204), (150, -150), (100, -92), (44, -56), (12, -26), (18, 22), (60, 64), (52, 122), (92, 158), (150, 180), (204, 204)], 12, 'dirt'); m.road([(-48, -30), (-18, -32), (12, -28)], 10, 'dirt'); m.road([(-4, 100), (24, 98), (56, 100)], 10, 'dirt')
    m.road([(-250, -30), (-190, -44), (-130, 4), (-66, 14), (0, 18), (66, 24), (130, 10), (190, 74), (258, 20)], 12, br=True); m.under([(-252, 40), (-208, 30), (-160, 40), (-116, 60), (-60, 66)], 9); m.under([(258, -46), (214, -30), (160, -30), (110, -40), (58, -46)], 9)
    m.wall([(-132, -164), (-70, -142), (0, -134), (70, -142), (132, -164)], '#cfc4dc', 11); m.box((0, -108), 46, 18, 0, '#a9807c', 8)
    for q in (1, -1): m.boxes([(-96*q, 44, 18, 14, 10), (-84*q, 100, 22, 16, -8), (-124*q, 98, 16, 20, 14), (-78*q, -46, 14, 14, 20), (-128*q, -52, 20, 14, -12), (-104*q, 134, 14, 14, 4)], col='#8f7bb4', tall=9)
    for i, c in enumerate(((-168, 104), (170, 122), (-196, 90), (176, -92), (-186, -98), (200, 128), (-120, 296), (140, 296))): m.trees(c, 24, 12, i, 8)
    m.jump((-190, 4), (-108, 8)); m.jump((196, 30), (116, 12))
    for k, s in enumerate(SN): m.home(rot((-222, -222), k), s, 44, 45 if 0 else 0)
    m.pad((0, -140), 17, '#c6ff2e', 'W'); m.pad((0, 208), 15, '#36f4ff', 'D'); m.pad((0, 18), 15, '#ffffff', 'P'); m.pad((-196, -44), 13, '#ffffff', 'P'); m.pad((194, 70), 13, '#ffffff', 'P')
    m.tag((0, -230), 'LAKE', '#36f4ff'); m.num((34, -160), 1); m.num((82, 108), 2); m.num((36, 214), 3); m.num((-96, 10), 4); m.num((-160, 36), 5)
    m.out('4_large_the_dam', ['The wheel on top of the dam (W) opens it. Ten seconds of sirens, then the whole valley floods for half a minute.', 'The dirt road down in the valley is the shortest way to everybody. Cars and robots in it get washed away. Hover cars ride the wave.', 'The drain (D) at the far end empties the valley early. So the two northern homes own the flood, the southern ones own the cure.', 'The long bridge is always dry, and it is the best place to get ambushed. You can jump off the hills onto it.', 'Two tunnels go through the mountains: safe from the flood and from the air, but only one car wide.'], 160)
if __name__ == '__main__':
    from multiprocessing import get_context
    P = [get_context('fork').Process(target=f) for f in (pinwheel, circles, decks, dam)]; [q.start() for q in P]; [q.join() for q in P]
L = [('1_small_pinwheel', 'THE PINWHEEL  160 m'), ('2_medium_four_circles', 'FOUR CIRCLES  330 m'), ('3_medium_three_decks', 'THREE DECKS  360 m'), ('4_large_the_dam', 'THE DAM  640 m')]
I = [Image.open(f'{OUT}/{a}_s.png') for a, _ in L]; W = 1500; k = .5; I = [i.resize((int(i.width * k), int(i.height * k)), Image.LANCZOS) for i in I]; o = Image.new('RGB', (W, 1010), '#14101f'); D = ImageDraw.Draw(o); D.text((36, 24), 'ALL FOUR AT THE SAME SCALE', fill='#ff3f95', font=font(48))
pos = [(36, 560), (290, 560), (36, 130), (720, 130)]
for (a, t), i, (x, y) in zip(L, I, pos): o.paste(i, (x, y)); D.text((x, y + i.height + 10), t.replace('  ', '\n', 1) if i.width < 300 else t, fill='#f3ecff', font=font(24))
o.save(f'{OUT}/0_same_scale.jpg', quality=88)
