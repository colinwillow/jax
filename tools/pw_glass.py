# GLASS power icons (his: "the whole HUD rests as minimal white glass"): bakes images/ui/pw_<id>_w.webp from his colour badge pw_<id>.webp --
# the art's own lines (luminance edges + its brightest strokes) as soft WHITE at low alpha over a translucent dark plate in the badge's own silhouette.
# No CSS filter at runtime: the rail cross-fades the two images. Run: python3 tools/pw_glass.py
import os, glob
from PIL import Image, ImageFilter, ImageChops
here = os.path.dirname(os.path.abspath(__file__)); ui = os.path.join(here, '..', 'images', 'ui')
for f in sorted(glob.glob(os.path.join(ui, 'pw_*.webp'))):
    b = os.path.basename(f)[:-5]
    if b.count('_') != 1: continue  # only pw_<id> (not _p / _l / _w)
    im = Image.open(f).convert('RGBA'); a = im.getchannel('A'); L = im.convert('L')
    edge = L.filter(ImageFilter.FIND_EDGES).point(lambda v: min(255, v * 3)).filter(ImageFilter.GaussianBlur(.6))
    bright = L.point(lambda v: max(0, v - 120) * 2)
    lines = ImageChops.lighter(edge, bright)
    la = ImageChops.multiply(lines, a).point(lambda v: int(v * .62))                       # the white strokes, low alpha
    plate = a.filter(ImageFilter.GaussianBlur(1)).point(lambda v: int(v * .30))             # the dark glass plate
    rim = ImageChops.subtract(a, a.filter(ImageFilter.MinFilter(5))).point(lambda v: int(v * .55))  # a hairline edge round the silhouette
    out = Image.new('RGBA', im.size, (12, 14, 22, 0)); out.putalpha(plate)
    white = Image.new('RGBA', im.size, (238, 244, 255, 0)); white.putalpha(ImageChops.lighter(la, rim))
    out = Image.alpha_composite(out, white)
    p = os.path.join(ui, b + '_w.webp'); out.save(p, 'WEBP', quality=90); print(p, out.size)
