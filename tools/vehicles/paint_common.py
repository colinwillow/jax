# What the painters of the fleet share: the hero cars' own helpers (tools/herocar_sheet.py + the top of tools/herocar_rodeo.py) with another design sheet. from here: exec(open(...).read()) after SHEET = '<name>.webp'
_src = open('tools/herocar_rodeo.py', encoding='utf8').read().split('# the door, squared up')[0].replace('rodeo_truck.webp', SHEET)
exec(compile(_src, 'paint_common', 'exec'))
C.update(skirt=(0,448,256,256), wick=(800,768,112,112), glass=(912,768,112,112), fanr=(544,864,128,80), rope=(544,944,64,80), rudr=(800,704,224,64)); C.update(haz=(800,704,224,64), olive=(800,768,112,112), drum=(912,768,112,112), botf=(320,864,112,112), botb=(320,976,112,48), jacket=(544,864,128,80), brass=(544,944,64,80), bone=(672,864,128,160), deck=(432,864,112,160), gunm=(608,944,64,80))
BONE, MUST, PLUM, OLIVE, GUN = '#e2d6cc', '#e0982a', '#4a3048', '#5e6038', '#4a4450'
def onto(im, cell, f, k=4): x, y, w, h = C[cell]; b = im.crop((x, y, x + w, y + h)).resize((w * k, h * k)); f(ImageDraw.Draw(b), k, b); im.paste(b.resize((w, h), Image.LANCZOS), (x, y))
def stripes(w, h, a, b, step=26, lean=.6, seed=0):   # hazard stripes with chipped edges
    A, B = rusty(w, h, a, .9, 10), rusty(w, h, b, .7, 6); m = Image.new('L', (w * 3, h * 3)); d = ImageDraw.Draw(m)
    for x in range(-h * 3, w * 3 + h * 3, step * 3): d.polygon([(x, h * 3), (x + step * 1.5, h * 3), (x + step * 1.5 + h * 3 * lean, 0), (x + h * 3 * lean, 0)], fill=255)
    A.paste(B, (0, 0), m.resize((w, h), Image.LANCZOS)); return A
def blotch(a, base, n, r, seed):   # another colour showing through in soft-edged flakes, a dark line round them
    w, h = a.size; q = noise(w * 2, h * 2, r, seed) * .7 + noise(w * 2, h * 2, max(3, r // 3), seed + 1) * .3; m = np.clip((q - n) / .02, 0, 1); e = np.clip((q - n + .02) / .02, 0, 1); f = lambda z: Image.fromarray((z * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
    a = a.copy(); a.paste(Image.new('RGB', (w, h), '#3a1c22'), (0, 0), f(e)); a.paste(rusty(w, h, base), (0, 0), f(m)); return a
def seams(d, L, k=1, c=INK, w=2): [d.line([tuple(v * k for v in p) for p in l], fill=c, width=w * k) for l in L]
def rivets(d, P, k=1, r=2.4, c='#8a7a80'): [(d.ellipse([(x - r - 1) * k, (y - r - 1) * k, (x + r + 1) * k, (y + r + 1) * k], fill=INK), d.ellipse([(x - r + .6) * k, (y - r + .4) * k, (x + r - .8) * k, (y + r - 1) * k], fill=c)) for x, y in P]
def wheelart(rim, dark, light, face):   # the sheet's wheel: a dished rim in one colour, bolts, the hub's cap
    def f(d, k, i):
        c = 128 * k; R0 = c * .98; ri = .62; ring = lambda r, f: d.ellipse([c - r * R0, c - r * R0, c + r * R0, c + r * R0], fill=f); d.rectangle([0, 0, 9999, 9999], fill='#2a2633'); ring(1, '#2a2633')
        for j in range(24): a = j / 24 * 6.283; d.line([(c + math.cos(a) * R0 * .99, c + math.sin(a) * R0 * .99), (c + math.cos(a + .06) * R0 * .86, c + math.sin(a + .06) * R0 * .86)], fill='#0f0d15', width=6 * k)
        ring(.82, '#423c4c'); ring(.8, '#2a2633'); ring(ri + .03, INK); ring(ri, '#a89a94'); d.pieslice([c - ri * R0, c - ri * R0, c + ri * R0, c + ri * R0], 20, 120, fill='#75656a'); ring(ri * .84, INK); ring(ri * .8, rim); d.pieslice([c - ri * .8 * R0, c - ri * .8 * R0, c + ri * .8 * R0, c + ri * .8 * R0], 15, 115, fill=dark); d.pieslice([c - ri * .8 * R0, c - ri * .8 * R0, c + ri * .8 * R0, c + ri * .8 * R0], 200, 285, fill=light)
        for j in range(8): a = j / 8 * 6.283 + .2; x, y, r = c + math.cos(a) * R0 * ri * .6, c + math.sin(a) * R0 * ri * .6, R0 * ri * .075; d.ellipse([x - r, y - r, x + r, y + r], fill=INK); d.ellipse([x - r * .6, y - r * .8, x + r * .5, y + r * .3], fill='#8a7a80')
        for j in range(40): a = rng.random() * 6.283; r = (.55 + rng.random() * .43) * ri * R0; x, y, q = c + math.cos(a) * r, c + math.sin(a) * r, rng.uniform(2, 6) * k; d.ellipse([x - q, y - q * .6, x + q, y + q * .6], fill=('#7c4a30', '#5a2c30')[j % 2])
        ring(ri * .4, INK); ring(ri * .36, face)
    return scale2(f, 256, 256)
def basics(im):   # the cells every one of them shares: frames, tubes, tread, ink colours
    a = np.asarray(im.crop((896, 128, 1024, 224))).astype(float).mean(-1, keepdims=True); paste(im, 'tread', Image.fromarray(np.clip(a * np.array([.98, .92, 1.0]) + 10, 0, 255).astype(np.uint8)))
    R_ = np.asarray(im.crop((0, 704, 192, 864))).astype(float); paste(im, 'rad', Image.fromarray(np.clip(R_ * np.array([.8, .7, .78]), 0, 255).astype(np.uint8))); paste(im, 'char', rusty(224, 160, PLUM))
    paste(im, 'gunm', rusty(64, 80, GUN, .75, 6)); paste(im, 'olive', rusty(112, 112, OLIVE, .8, 9)); paste(im, 'bone', rusty(128, 160, BONE, 1.05, 14)); paste(im, 'tube', rusty(128, 96, '#55364f', .92, 5)); paste(im, 'belt', rusty(128, 96, '#5a3a2e', .3, 4))
    a = np.asarray(im.crop((384, 704, 576, 832))).astype(float); paste(im, 'dash', Image.fromarray(np.clip(a * np.array([1.12, .92, 1.02]) + 8, 0, 255).astype(np.uint8)))
    for c, i in [(INK, 0), ('#e0428e', 1), ('#2e2430', 2), ('#e0982a', 3), ('#7a3a62', 4), (CR, 5), ('#ff9a2c', 6), ('#ffd8a0', 7), ('#e02840', 8), ('#7a6e7c', 9)]: im.paste(c, (288 + i * 48, 384, 336 + i * 48, 448))
def save(im, name): im.save(OUT % name, quality=90, method=6); print(name, os.path.getsize(OUT % name) // 1024, 'KB')
