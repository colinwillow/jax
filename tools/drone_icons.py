# DRONE power-up icons (build 1029+): images/ui/pw_<id>{,_p,_l,_w}.webp for the drone power-ups, made from the shield badge's FRAME (his art) with the
# centre repainted (dark plate + a drawn drone glyph in the drone's colour) and, on the _l set, the label redone. _w = the same glass bake as pw_glass.py.
# Run: python3 tools/drone_icons.py
import os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
here = os.path.dirname(os.path.abspath(__file__)); ui = os.path.join(here, '..', 'images', 'ui')
FONT = None
for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf']:
    if os.path.exists(f): FONT = f
DR = {'radar': ((60, 255, 150), 'RADAR'), 'helper': ((255, 190, 60), 'DRONE')}
def glyph(d, cx, cy, s, col, kind):
    dk = tuple(int(c * .35) for c in col)
    if kind == 'radar':  # a top-down quad drone with a radar dish + sweep arcs
        for a in range(4):
            t = math.pi / 4 + a * math.pi / 2; x, y = cx + math.cos(t) * s * .62, cy + math.sin(t) * s * .62
            d.line([cx, cy, x, y], fill=col, width=max(2, int(s * .1)))
            d.ellipse([x - s * .26, y - s * .26, x + s * .26, y + s * .26], outline=col, width=max(2, int(s * .07)))
        d.ellipse([cx - s * .3, cy - s * .3, cx + s * .3, cy + s * .3], fill=dk, outline=col, width=max(2, int(s * .08)))
        for r in (.12, .2): d.arc([cx - s * r, cy - s * r, cx + s * r, cy + s * r], 200, 340, fill=col, width=max(1, int(s * .05)))
        d.ellipse([cx - s * .05, cy - s * .05, cx + s * .05, cy + s * .05], fill=col)
    else:  # a side-on disc with two little guns
        d.ellipse([cx - s * .8, cy - s * .22, cx + s * .8, cy + s * .22], fill=dk, outline=col, width=max(2, int(s * .08)))
        d.ellipse([cx - s * .32, cy - s * .48, cx + s * .32, cy - s * .02], fill=dk, outline=col, width=max(2, int(s * .07)))
        for sx in (-1, 1):
            d.rectangle([cx + sx * s * .35 - s * .06, cy + s * .14, cx + sx * s * .35 + s * .06, cy + s * .55], fill=col)
        d.ellipse([cx - s * .07, cy - s * .33, cx + s * .07, cy - s * .19], fill=col)
def make(kind, src, out, label=None):
    col, name = DR[kind]; im = Image.open(os.path.join(ui, src)).convert('RGBA'); W, H = im.size; d = ImageDraw.Draw(im)
    cx, cy = W * .5, H * (.45 if label else .5); r = W * .355
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(6, 10, 22, 255))
    glyph(d, cx, cy, r * .95, col + (255,), kind)
    if label:
        d.rectangle([W * .2, H * .775, W * .8, H * .91], fill=(14, 8, 24, 255))
        f = ImageFont.truetype(FONT, int(H * .1)) if FONT else ImageFont.load_default()
        w = d.textlength(name, font=f); d.text((W / 2 - w / 2, H * .785), name, font=f, fill=(255, 255, 255, 255))
    im.save(os.path.join(ui, out), 'WEBP', quality=90); return im
def glass(b):  # tools/pw_glass.py's bake, for one id
    im = Image.open(os.path.join(ui, b + '.webp')).convert('RGBA'); a = im.getchannel('A'); L = im.convert('L')
    edge = L.filter(ImageFilter.FIND_EDGES).point(lambda v: min(255, v * 3)).filter(ImageFilter.GaussianBlur(.6))
    bright = L.point(lambda v: max(0, v - 120) * 2); lines = ImageChops.lighter(edge, bright)
    la = ImageChops.multiply(lines, a).point(lambda v: int(v * .62)); plate = a.filter(ImageFilter.GaussianBlur(1)).point(lambda v: int(v * .30))
    rim = ImageChops.subtract(a, a.filter(ImageFilter.MinFilter(5))).point(lambda v: int(v * .55))
    out = Image.new('RGBA', im.size, (12, 14, 22, 0)); out.putalpha(plate); white = Image.new('RGBA', im.size, (238, 244, 255, 0)); white.putalpha(ImageChops.lighter(la, rim))
    Image.alpha_composite(out, white).save(os.path.join(ui, b + '_w.webp'), 'WEBP', quality=90)
for k in DR:
    make(k, 'pw_shield.webp', 'pw_' + k + '.webp'); make(k, 'pw_shield_p.webp', 'pw_' + k + '_p.webp'); make(k, 'pw_shield_l.webp', 'pw_' + k + '_l.webp', True); glass('pw_' + k); print(k)
