# THE CHANGING MAP, its three phases from above: python3 tools/battle/changing_plan.py out.jpg   (numbers = src/12zzzzz_twoside TSL; docs/MOVING_MAPS.md)
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
S, X0, X1, Z0, Z1 = 9, -50, 50, -46, 46; W, H = (X1 - X0) * S, (Z1 - Z0) * S; HEAD, FOOT, GAP = 96, 132, 26
F = lambda n, b=True: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), n)
PINK, CYAN, ACID, YEL, INK, RUST, GREY = '#ff3f95', '#2fc4e6', '#a6ff1f', '#ffc72e', '#0d0718', '#b5562a', '#8d8799'
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
x, z = np.meshgrid((np.arange(W) + .5) / S + X0, Z1 - (np.arange(H) + .5) / S)
w = 8.8 + 1.1 * np.sin(x * .11 + 1) - 2.4 * sm(9, 2, abs(x + 44)) + 1.2 * sm(12, 3, abs(x - 41)); d = np.hypot(x + 15, z)
riv = np.minimum(np.maximum(w - abs(z), 23.5 - d), d - 15.2); shal = np.maximum(sm(27, 23, d) * sm(6, -1, x) * sm(-36, -29, x), sm(8.5, 5.5, abs(x - 41)))
land = np.zeros((H, W, 3)); land[:] = (52, 40, 74); land[d < 15.2] = (74, 60, 96)
wat = riv > 0; land[wat] = (np.array([22, 40, 92]) * (1 - shal[..., None]) + np.array([38, 92, 130]) * shal[..., None])[wat]; land[(riv > -.35) & (riv <= 0)] = (20, 12, 34)
base = Image.fromarray(land.astype('uint8')); P = lambda a, b: ((a - X0) * S, (Z1 - b) * S)
def panel(k):
    im = base.copy(); D = ImageDraw.Draw(im, 'RGBA'); R = lambda a, b, c, e, **q: D.rectangle([*P(a, e), *P(c, b)], **q)
    def road(pts, w=9.2): D.line([P(*p) for p in pts], fill='#2a2436', width=int(w * S), joint='curve')
    for s in (-1, 1): road([(-44, s * 9.5), (-44, s * 32), (-38, s * 41), (-30, s * 44), (28, s * 44), (38, s * 41), (41, s * 30), (41, s * 13)])
    R(36.6, -13, 45.4, 13, fill=(58, 60, 92, 150)); D.text(P(41, 0), 'FORD', font=F(17), fill='#9fd8ee', anchor='mm'); D.text(P(-44, 0), 'JUMP', font=F(17), fill='#9fd8ee', anchor='mm')
    for s, c, t in ((-1, PINK, 'YOU'), (1, CYAN, 'THEM')): R(-13, min(s * 46, s * 27), 13, max(s * 46, s * 27), outline=c, width=4); D.text(P(0, s * 36), t, font=F(30), fill=c, anchor='mm')
    def arrow(pts, c, big): 
        q = [P(*p) for p in pts]; D.line(q, fill=c, width=13 if big else 6, joint='curve')
        for (a, b), (e, f) in ((q[-2], q[-1]), (q[1], q[0])):
            an = math.atan2(f - b, e - a); r = 26 if big else 15; D.polygon([(e + math.cos(an) * r * .7, f + math.sin(an) * r * .7)] + [(e + math.cos(an + g) * r, f + math.sin(an + g) * r) for g in (2.5, -2.5)], fill=c)
    # the ways: thick acid = the best way across now
    ways = {'bridge': [(14, -24), (14, 24)], 'court': [(-15, -24), (-15, 24)], 'tower': [(28, -24), (28, 24)]}
    if k == 0: R(11, -10, 17, 10, fill='#4a4360', outline=YEL, width=3); D.line([P(11, 0), P(17, 0)], fill=YEL, width=3)
    else:
        for s in (-1, 1): R(11, min(s * 9.4, s * 11.4), 17, max(s * 9.4, s * 11.4), fill=RUST, outline=YEL, width=3)
        D.text(P(14, 0), 'BRIDGE\nFOLDED UP', font=F(15), fill=YEL, anchor='mm', align='center')
    for s in (-1, 1):
        a, b = sorted((s * 3.2, s * 13.2)); col = ['#5b4f78', '#c08a3c', '#120a20'][k]; R(-19, a, -11, b, fill=col, outline=YEL, width=3)
        for r in ((a, a + 3.2), (b - 3.2, b)): 
            if k: R(-19, r[0], -11, r[1], fill=(255, 255, 255, 46) if k == 1 else (120, 100, 170, 90))
        D.text(P(-15, s * 8.2), ['FLAT', 'HILL', 'TRENCH'][k], font=F(15), fill=['#d8cfee', INK, '#d8cfee'][k], anchor='mm')
    # the crane: its mast in the court's middle, two arms, a platform at each end
    if k: D.ellipse([*P(-15 - 20, 20), *P(-15 + 20, -20)], outline=(255, 63, 149, 150), width=3)
    A = [math.radians(0), math.radians(62), math.radians(62)][k]
    for g in (0, math.pi): 
        ex, ez = -15 + 20 * math.cos(A + g), 20 * math.sin(A + g); D.line([P(-15, 0), P(ex, ez)], fill=PINK, width=9); r = 2.6 * S; cx, cy = P(ex, ez); D.rectangle([cx - r, cy - r, cx + r, cy + r], fill='#d9307c', outline=INK, width=3)
    cx, cy = P(-15, 0); D.ellipse([cx - 15, cy - 15, cx + 15, cy + 15], fill=YEL, outline=INK, width=3)
    # the two masts
    for s in (-1, 1):
        if k < 2: cx, cy = P(28, s * 14); D.rectangle([cx - 17, cy - 17, cx + 17, cy + 17], fill=CYAN, outline=INK, width=3); D.text((cx, cy), 'T', font=F(20), fill=INK, anchor='mm')
        else: D.polygon([P(26.4, s * 14), P(29.6, s * 14), P(29.2, 0), P(26.8, 0)], fill=CYAN, outline=INK); D.line([P(26.4, s * 14), P(29.6, s * 14)], fill=INK, width=4)
    if k == 1: D.line([P(28, -14), P(28, 14)], fill=(47, 196, 230, 120), width=2); D.text(P(28, 0), 'SHOOT ONE:\nBOTH FALL', font=F(14), fill=CYAN, anchor='mm', align='center')
    best = ['bridge', 'court', 'tower'][k]
    for n, p in ways.items():
        if n == best: arrow([(p[0][0] - 4.6 if n != 'court' else -23.5, p[0][1]), (p[1][0] - 4.6 if n != 'court' else -23.5, p[1][1])], ACID, True)
        elif (k, n) != (1, 'bridge') and (k, n) != (2, 'bridge') and (k, n) != (0, 'tower') and (k, n) != (1, 'tower'): arrow([(-23.5, -24), (-23.5, 24)] if n == 'court' else p, '#e8e0ff', False)
    return im
T = [('MINUTE 0', 'THE BRIDGE IS OUT', ['Bridge down: the straight, wide way for robots and cars.', 'The court is flat and open: fast, but no cover.', 'The crane stands still, the two towers stand.']),
     ('MINUTE 2', 'THE COURT IS A HILL', ['The bridge folds up: two walls, no way over.', 'Two hills rise in the court: high ground and cover.', 'The crane swings: ride a platform from bank to bank.']),
     ('MINUTE 4', 'THE TOWERS COME DOWN', ['Both towers fall together and meet: a new way on the right.', '(Shoot one down before that and they fall early.)', 'The hills sink to trenches: a covered way through the court.'])]
O = Image.new('RGB', (W * 3 + GAP * 4, H + HEAD + FOOT + 58), INK); D = ImageDraw.Draw(O); D.text((GAP, 16), 'THE CHANGING ONE: three phases, from above', font=F(32), fill='#ffffff'); D.text((O.width - GAP, 24), 'thick green = the best way across now     both sides are mirrored over the river', font=F(21, False), fill=ACID, anchor='ra')
for k in range(3):
    X = GAP + k * (W + GAP); O.paste(panel(k), (X, HEAD + 40)); D.text((X, 74), T[k][0], font=F(38), fill=PINK); D.text((X + 240, 84), T[k][1], font=F(27), fill='#ffffff')
    for i, t in enumerate(T[k][2]): D.text((X, H + HEAD + 54 + i * 36), t, font=F(24, False), fill='#e8e0ff')
O.save(sys.argv[1], quality=88); print(O.size)
