# The paint shop's ink layer of the vehicles that are no hero cars: python3 -B tools/vehicles/ink.py [gunbuggy hovercraft egg] -> textures/vehicles/herocar_<id>_ink.webp. The recipe is tools/paintshop/make.py's; on top of it the two cells they put their own things in (fan rings, rudders, gun shields).
import sys, os
IDS = sys.argv[1:] or ['gunbuggy', 'hovercraft', 'egg']; sys.argv = ['tools/paintshop/make.py'] + ['car:' + k for k in IDS]; G = {'__name__': 'ink', '__file__': os.path.abspath('tools/paintshop/make.py')}; exec(compile(open('tools/paintshop/make.py', encoding='utf8').read(), 'make', 'exec'), G)
import numpy as np; from PIL import Image
for k in IDS:
    f = 'textures/vehicles/herocar_%s_ink.webp' % k; a = np.asarray(Image.open(f).convert('RGBA')).copy(); im = np.asarray(Image.open(f.replace('_ink', '')).convert('RGB')) / 255.
    for x, y, w, h in ((544, 864, 256, 160), (800, 704, 224, 224)): c = im[y:y + h, x:x + w]; a[y:y + h, x:x + w] = (G['light'](c, None, .9, .5).clip(0, 1) * 255).astype('uint8')
    Image.fromarray(a).save(f, quality=84, alpha_quality=88, method=6); print(k, os.path.getsize(f) // 1024, 'KB')
