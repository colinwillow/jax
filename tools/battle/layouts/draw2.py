# BATTLE LAYOUTS, SET 2: OPEN LAND, NOT SYMMETRICAL (docs/BATTLE_LAYOUTS.md): python3 -I tools/battle/layouts/draw2.py outdir. Uses the pens of draw.py. Metres, x east, y south, 0,0 = the middle.
import sys, os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'draw.py')).read().split('# ---------------- 1')[0])
def own(m, pts, side):   # the ground that belongs to a home: tinted, with a dashed border
    P = spline(pts, loop=True); c = tuple(int(SIDE[side][i:i+2], 16) for i in (1, 3, 5)); a = Image.fromarray((m.mask(P) * 62).astype('u1')); m.im.paste(Image.new('RGB', (m.W, m.H), c), (0, 0), a); m.d = ImageDraw.Draw(m.im); m.line(P, '#140d20', m.w / 150, (m.w / 45, m.w / 75)); m.line(P, SIDE[side], m.w / 260, (m.w / 45, m.w / 75))
def tint(m, pts, col, k=.5, soft=5): a = gaussian_filter(m.mask(spline(pts, loop=True)), soft * m.z / 2); m.im.paste(Image.new('RGB', (m.W, m.H), col), (0, 0), Image.fromarray((a * 255 * k).astype('u1'))); m.d = ImageDraw.Draw(m.im)
def scatter(m, c, r, n, seed, lo, hi, **k):
    g = rnd(seed)
    for _ in range(n): a, d = g.uniform(0, math.tau), r * math.sqrt(g.uniform()); m.box((c[0] + math.cos(a)*d, c[1] + math.sin(a)*d), g.uniform(lo, hi), g.uniform(lo, hi), g.uniform(0, 90), **k)

# ---------------- A · THE DRY LAKE: one huge open floor, four very different homes round it
def lake():
    m = Map('THE DRY LAKE', 'LARGE  ·  4 players  ·  cars, off-road  ·  8 minutes', 640, 560); m.g[:] = 9 + 5 * m.noise
    bed = spline([(-150, -120), (-20, -168), (110, -130), (205, -40), (190, 90), (70, 150), (-60, 120), (-170, 130), (-235, 40), (-215, -60)], loop=True)
    m.area(bed, 0, 9); m.area(spline([(-330, -290), (-120, -290), (-140, -200), (-235, -130), (-330, -110)], loop=True), 30, 13); m.disc((250, -235), 80, 17, 30); m.area([(-320, 300), (-120, 230), (60, 265), (330, 300)], 14, 18, 60)
    m.water(spline([(118, 205), (190, 168), (262, 182), (330, 150), (330, 290), (170, 290), (105, 250)], loop=True)); isl = np.hypot((m.x - 238) / 66, (m.y - 226) / 34) < 1; m.wet &= ~isl; m.base()
    tint(m, bed[::24], '#d9c3a0', .62, 9)
    own(m, [(-312, -272), (-180, -276), (-150, -212), (-222, -146), (-306, -138)], 'VIOLET'); own(m, [(120, -262), (220, -268), (306, -200), (300, -88), (232, -66), (150, -138)], 'ORANGE'); own(m, [(-300, 60), (-236, 96), (-150, 160), (-140, 246), (-232, 268), (-306, 220)], 'GREEN'); own(m, [(176, 212), (232, 192), (298, 210), (296, 246), (232, 260), (178, 246)], 'PINK')
    m.road([(-232, -205), (-196, -168), (-214, -128), (-176, -96), (-128, -92)], 11); m.road([(212, -160), (170, -120), (128, -92)], 12); m.road([(250, -90), (300, -10), (290, 80), (268, 150), (246, 200)], 12); m.road([(-220, 180), (-180, 130), (-120, 96)], 12, 'dirt'); m.road([(-206, 196), (-110, 214), (0, 196), (90, 178), (180, 214)], 11, 'dirt')
    # the fallen giant, off centre
    m.box((-62, -14), 78, 34, 24, '#7a6d92', 14); m.box((-8, 20), 34, 26, 24, '#8c7fa6', 11); m.box((-128, -22), 74, 13, -28, '#7a6d92', 9); m.box((-70, 50), 62, 13, 70, '#7a6d92', 9); m.box((-30, -58), 58, 12, -40, '#7a6d92', 9)
    for x, y, r in ((110, 20, 13), (128, -34, 9), (66, 92, 11), (150, 50, 8), (-172, 62, 11), (52, -112, 10)): m.trees((x, y), r * .4, 2, int(x + y) % 7, 1); m.box((x, y), r * 1.5, r, x, '#a98d86', 6)
    scatter(m, (232, -204), 38, 12, 4, 10, 19, col='#a9807c', tall=6); scatter(m, (-222, 196), 48, 10, 8, 7, 13, col='#a08bc4', tall=4); m.wall([(-300, -146), (-226, -152), (-206, -164)], w=6); m.wall([(-184, -186), (-156, -214), (-178, -270)], w=6); m.boxes([(-262, -196, 16, 26, 0), (-216, -246, 30, 14, 0)], col='#8f7bb4', tall=8)
    for i, c in enumerate(((-90, 236), (30, 240), (-40, -236), (40, -220), (232, 40))): m.trees(c, 26, 10, i, 8)
    m.jump((-150, -196), (-78, -148)); m.jump((60, -196), (72, -132))
    m.home((-250, -232), 'VIOLET', 38); m.home((240, -130), 'ORANGE', 38); m.home((-256, 160), 'GREEN', 38); m.home((258, 228), 'PINK', 32); m.pad((-40, 4), 13, '#c6ff2e', '!'); m.tag((60, -30), 'OPEN GROUND, NO ROADS', '#ffd23d', .8)
    m.num((-104, 30), 1); m.num((-176, -122), 2); m.num((160, -222), 3); m.num((-180, 226), 4); m.num((186, 190), 5)
    m.out('A_dry_lake', ['A dry lake 400 metres wide. No roads on it: drive where you want. The only big cover is a giant dead robot, off to one side. Reach its heart (!) and its gun arm fires once for you.', 'THE CLIFF: walls and one road up. Very hard to attack, but everybody sees you come out. You can jump a car off the edge.', 'THE JUNK TOWN: big, full of alleys and shops to hide in. Too many ways in to guard them all.', 'THE FARM: wide open and easy to hit, but the most room to build. Biggest army.', 'THE ISLAND: small, with water round it. Two narrow roads lead in, easy to block. Hover cars can come from anywhere.'], 160)

# ---------------- B · THE SIEGE: one big fortress against three camps
def siege():
    m = Map('THE SIEGE', 'LARGE  ·  1 against 3, then you swap  ·  6 minutes a round', 520, 520); m.g[:] = 3 + 4 * m.noise; m.disc((96, -128), 150, 12, 40); m.disc((112, -146), 104, 24, 10); m.disc((132, -166), 58, 33, 9)
    riv = spline([(-270, -110), (-190, -96), (-130, -130), (-60, -70), (-46, 10), (20, 54), (110, 52), (190, 96), (270, 90)]); m.area(riv, -2, 6, 26); m.water(riv, 17); m.base()
    own(m, [(40, -226), (130, -248), (222, -212), (230, -120), (168, -58), (70, -60), (24, -130)], 'VIOLET'); own(m, [(-246, -236), (-150, -240), (-128, -180), (-186, -136), (-246, -150)], 'PINK'); own(m, [(-240, 110), (-140, 90), (-90, 160), (-130, 236), (-238, 236)], 'ORANGE'); own(m, [(96, 142), (190, 130), (240, 176), (226, 240), (110, 240)], 'GREEN')
    tint(m, [(-210, 10), (-110, -40), (-70, 40), (20, 90), (60, 190), (-50, 220), (-90, 110), (-200, 70)], '#c9b48a', .45, 12)
    m.road([(-186, -196), (-128, -190), (-60, -176), (0, -170), (44, -150)], 11); m.road([(-166, 150), (-110, 60), (-52, 6), (10, -20), (58, -52), (80, -84)], 12, 'dirt'); m.road([(160, 180), (150, 110), (140, 70), (186, 10), (214, -50), (196, -96)], 11)
    m.wall([(36, -190), (30, -158)], w=8, sp=False); m.wall([(34, -138), (44, -98), (66, -74)], w=8); m.wall([(94, -62), (140, -56), (180, -82)], w=8); m.wall([(208, -102), (226, -150), (212, -210), (140, -240), (70, -228), (36, -190)], w=8)
    m.boxes([(74, -190, 26, 18, 10), (76, -134, 18, 26, 0), (120, -96, 34, 14, 5), (176, -120, 16, 24, 8), (186, -186, 22, 18, 0), (110, -214, 28, 12, 0)], col='#8f7bb4', tall=8)
    scatter(m, (-196, -190), 30, 6, 2, 7, 13, col='#a08bc4'); scatter(m, (-180, 180), 42, 9, 5, 7, 14, col='#a9807c'); scatter(m, (176, 200), 36, 7, 9, 7, 14, col='#a08bc4'); scatter(m, (-60, 120), 70, 8, 12, 6, 12, col='#a98d86')
    for i, c in enumerate(((-60, -220), (-20, -110), (110, 100), (40, 230), (-226, 50), (230, 40))): m.trees(c, 22, 9, i, 7)
    m.under([(-20, -64), (20, -78), (60, -110), (96, -140)], 7); m.jump((10, 40), (60, -30)); m.jump((-46, -120), (12, -120))
    m.home((142, -168), 'VIOLET', 50); m.home((-200, -196), 'PINK', 28); m.home((-186, 160), 'ORANGE', 28); m.home((180, 190), 'GREEN', 28); m.pad((-40, 60), 12, '#c6ff2e', 'RAM')
    m.num((150, -112), 1); m.num((-74, 90), 2); m.num((36, -152), 3); m.num((-14, -44), 4)
    m.out('B_siege', ['One player owns the whole hill: big walls, big guns, one giant Mother. The other three have small camps and must work together.', 'Open fields below the hill, with hardly any cover. In the middle lies a RAM: get it into a car and it goes through any wall.', 'Three gates, three different fights: the main road, a dirt track over the river and up the slope, and the road round the back.', 'An old sewer comes up inside the walls. On foot only, so somebody has to sneak while the others make noise.'], 120)

# ---------------- C · TOWN AND COUNTRY: two halves that play completely differently
def town():
    m = Map('TOWN AND COUNTRY', 'MEDIUM  ·  2 teams  ·  everything  ·  5 minutes', 480, 330); m.g[:] = 4 + 5 * m.noise; m.area([(-250, -175), (-70, -175), (-30, -60), (-70, 40), (-20, 175), (-250, 175)], 5, 5); m.disc((150, -100), 44, 15, 26); m.disc((60, 104), 34, 11, 22)
    riv = spline([(-40, -180), (-22, -110), (24, -60), (0, 10), (-34, 60), (8, 120), (0, 180)]); m.area(riv, -2, 5, 28); m.water(riv, 18); m.base()
    tint(m, [(-250, -175), (-70, -175), (-48, -90), (-26, -40), (-56, 30), (-60, 90), (-40, 175), (-250, 175)], '#4a4256', .75, 4)
    for q in ([(60, -40), (128, -52), (140, 8), (72, 20)], [(120, 60), (214, 48), (224, 128), (130, 140)], [(40, -150), (96, -156), (92, -104), (50, -92)]): tint(m, q, '#c8a24a', .5, 3)
    own(m, [(-232, -70), (-160, -84), (-126, -20), (-136, 62), (-230, 70)], 'PINK'); own(m, [(150, -60), (214, -70), (234, 0), (216, 52), (150, 40)], 'VIOLET')
    m.road([(-150, -170), (-146, -80), (-112, -30), (-108, 60), (-150, 110), (-146, 170)], 12); m.road([(-236, -112), (-146, -104), (-70, -122), (-20, -112), (40, -124), (110, -76), (176, -40)], 11); m.road([(-112, 14), (-60, -4), (0, 0), (60, 34), (110, 26), (160, 8)], 10, 'dirt'); m.road([(-236, 116), (-140, 108), (-60, 128), (4, 122)], 10)
    for x, y, w, h in ((-206, -140, 38, 26), (-176, -142, 16, 30), (-118, -140, 30, 20), (-80, -146, 26, 22), (-92, -88, 28, 34), (-66, -58, 16, 22), (-82, -30, 20, 26), (-80, 30, 24, 22), (-84, 66, 26, 28), (-74, 98, 24, 20), (-120, 140, 30, 18), (-82, 152, 28, 18), (-200, 142, 40, 22), (-50, 152, 20, 20)): m.box((x, y), w, h, (x * 7) % 9 - 4, '#8f7bb4' if x % 4 else '#a9807c', 9)
    scatter(m, (190, 22), 34, 6, 3, 7, 13, col='#a9807c'); scatter(m, (90, 0), 80, 7, 21, 5, 9, col='#a98d86')
    for i, c in enumerate(((110, 120), (36, 70), (180, -146), (226, -110), (70, -70), (212, 146))): m.trees(c, 17, 9, i, 5.4)
    m.rail([(-112, -96), (-90, -62), (-58, -40), (-50, 4)]); m.rail([(-60, 130), (-90, 118), (-108, 90)]); m.jump((108, -96), (40, -70)); m.jump((56, 84), (-14, 78))
    m.boxes([(-214, -44, 16, 20, 0), (-168, -50, 22, 12, 0), (-216, 42, 18, 16, 0), (-160, 44, 18, 18, 0)], col='#a9807c', tall=6); m.home((-190, 0), 'PINK', 36); m.home((190, -10), 'VIOLET', 36); m.pad((4, 122), 10, '#36f4ff', 'F'); m.pad((-20, -112), 10, '#c6ff2e', 'B')
    m.num((-60, -100), 1); m.num((104, -14), 2); m.num((-32, -90), 3); m.num((28, 122), 4)
    m.out('C_town_and_country', ['THE TOWN: tight streets, roofs, rails, shops you can go inside. Great on blades and on foot, terrible for a big car.', 'THE COUNTRY: hills, corn and open fields. Great for cars and big robots, but there is nowhere to hide.', 'So each team is strong at home and weak across the river. You swap sides halfway through.', 'The bridge (B) can be blown up. Then only the shallow ford (F) in the south is left, until somebody rebuilds it.'], 100)

# ---------------- D · THE LONG BEACH: a strip with a moving fight
def beach():
    m = Map('THE LONG BEACH', 'LARGE  ·  3 players or 2 teams  ·  cars, hover, on foot  ·  7 minutes', 760, 330); m.g[:] = 5 + 3 * m.noise; cl = [(-390, -80), (-280, -96), (-170, -60), (-60, -92), (60, -70), (160, -104), (270, -66), (390, -90)]; m.area(spline(cl) + [(390, -175), (-390, -175)], 21, 8); m.disc((40, -128), 30, 30, 10)
    sea = spline([(-390, 74), (-300, 60), (-210, 98), (-90, 78), (20, 112), (130, 84), (230, 108), (310, 70), (390, 84)]) + [(390, 180), (-390, 180)]; m.area(sea, -2, 12); m.water(sea); m.base()
    tint(m, [(-385, -40), (-250, -52), (-150, -18), (-40, -48), (70, -30), (170, -56), (290, -24), (385, -44), (385, 74), (230, 96), (20, 100), (-90, 68), (-210, 88), (-385, 62)], '#e6cf9f', .6, 8)
    own(m, [(-370, -60), (-268, -62), (-226, 0), (-252, 52), (-366, 50)], 'GREEN'); own(m, [(-40, -166), (90, -168), (112, -112), (40, -96), (-34, -108)], 'VIOLET'); own(m, [(244, -54), (364, -58), (368, 60), (270, 58), (226, 6)], 'ORANGE')
    m.road([(-330, -30), (-268, -96), (-180, -110), (-90, -132), (0, -128), (110, -132), (200, -138), (276, -96), (330, -40)], 12); m.road([(20, -112), (-14, -78), (20, -52), (-8, -20)], 10, 'dirt')
    # the ship on the sand, pier, wrecks
    P = [(-150, 6), (-112, -16), (-40, -8), (4, 22), (-44, 36), (-116, 32)]; q = [m.T(p) for p in P]; m.shadow(lambda D: D.polygon(q, fill=255), 9, 3, .7); m.d.polygon(q, fill='#a9807c', outline='#1a1228'); m.boxes([(-116, 8, 26, 26, 14), (-66, 12, 30, 20, 14), (-28, 18, 16, 14, 14)], col='#c9a09a', tall=6)
    m.wall([(150, 40), (158, 142)], '#b98d5f', 13, False); m.box((160, 142), 44, 30, 4, '#8f7bb4', 5); m.boxes([(80, 30, 20, 9, 30), (196, -10, 16, 10, -20), (-196, -6, 18, 9, 50), (110, -14, 12, 9, 10), (-226, 70, 16, 8, 0), (212, 52, 18, 8, 60)], col='#a98d86', tall=5); scatter(m, (-306, 0), 42, 9, 6, 9, 17, col='#a08bc4'); scatter(m, (306, 4), 44, 9, 13, 9, 17, col='#a9807c'); m.boxes([(-14, -142, 24, 16, 0), (82, -142, 18, 20, 0)], col='#8f7bb4', tall=8)
    for i, c in enumerate(((-220, -140), (-130, -84), (150, -130), (330, -140), (-340, -130), (232, -96))): m.trees(c, 18, 9, i, 6.4)
    m.jump((-30, -100), (-70, -34)); m.jump((92, -104), (124, -36)); m.rail([(150, -100), (160, -40), (150, 30)])
    m.home((-316, 0), 'GREEN', 38); m.home((36, -136), 'VIOLET', 34); m.home((314, 4), 'ORANGE', 38); m.pad((160, 142), 11, '#c6ff2e', 'T'); m.tag((40, 72), 'LOW TIDE: SAND  /  HIGH TIDE: SEA', '#36f4ff', .66)
    m.num((70, 0), 1); m.num((-90, -2), 2); m.num((36, -100), 3); m.num((134, 130), 4)
    m.out('D_long_beach', ['One long open beach, 700 metres of sand. No lanes at all. Race along the water or spread out over the whole width.', 'A huge ship lies on the sand, a little to the west. You can fight inside it, on top of it, or drive through the hole in its side.', 'The cliff home looks down on everybody. It is the best place to shoot from, but it has the least room to build.', 'The tide switch (T) at the end of the pier brings the sea in to the cliffs for half a minute. Then you hover, climb or swim.'], 150)

# ---------------- E · THE CUBE: six sides, six worlds, unfolded flat
def cube():
    F = 150; m = Map('CUBE DOMINATION', 'You fight round all six sides  ·  4 players  ·  take over sides  ·  7 minutes', 640, 480); O = {'top': (-75, -150), 'a': (-225, 0), 'b': (-75, 0), 'c': (75, 0), 'd': (225, 0), 'bot': (-75, 150)}; h = F / 2 - 1.5
    sq = lambda k, i=0: [(O[k][0] + x * (h - i), O[k][1] + y * (h - i)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    at = lambda k, x, y: (O[k][0] + x, O[k][1] + y)
    m.g[:] = 4 + 4 * m.noise
    for x, y, z, w in ((-28, -30, 9, 26), (30, 24, 7, 24), (26, -36, 6, 18)): c = at('a', x, y); m.disc(c, w * .6, z, w * .9)
    for x, y in ((-30, 34), (34, -28)): m.disc(at('b', x, y), 24, 11, 5)
    m.water([at('d', x, y) for x, y in ((-h, -h), (h, -h), (h, h), (-h, h))]); 
    for x, y, q in ((-40, -34, 15), (36, 30, 20), (30, -42, 11), (-34, 40, 12), (0, 0, 17)): m.wet &= np.hypot(m.x - O['d'][0] - x, m.y - O['d'][1] - y) > q
    m.water(spline([at('c', x, y) for x, y in ((-72, 20), (-30, 6), (0, 26), (34, 4), (72, 14))]), 9); m.base()
    flat = lambda k, col, a: tint(m, [q for i in range(4) for q in (sq(k)[i],)] , col, a, .5)
    for k, col, a in (('a', '#e0b877', .72), ('b', '#4c4460', .86), ('c', '#2f8f5a', .5), ('d', '#2aa6b8', .12), ('top', '#dff3ff', .86), ('bot', '#a5512e', .74)):
        im = Image.fromarray((m.mask(sq(k)) * 255 * a).astype('u1')); m.im.paste(Image.new('RGB', (m.W, m.H), col), (0, 0), im); m.d = ImageDraw.Draw(m.im)
    # desert
    m.boxes([(*at('a', 6, 52), 18, 9, 20), (*at('a', -52, 20), 12, 8, 60), (*at('a', 54, -8), 10, 14, 10), (*at('a', 8, -56), 14, 8, -30)], col='#b98d6a', tall=4); m.jump(at('a', -6, -22), at('a', 38, -6))
    # city
    m.road([at('b', x, y) for x, y in ((-70, -10), (-20, -8), (10, 4), (70, 8))], 10); m.road([at('b', x, y) for x, y in ((2, -70), (-6, -20), (4, 20), (0, 70))], 10); m.boxes([(*at('b', x, y), w, k, a) for x, y, w, k, a in ((-46, -46, 26, 24, 0), (-26, 38, 18, 26, 0), (-54, 38, 18, 20, 0), (34, 44, 26, 22, 0), (52, -38, 18, 30, 0), (26, -40, 14, 22, 0))], col='#8f7bb4', tall=8); m.rail([at('b', x, y) for x, y in ((-60, -26), (-20, -24), (16, -20), (60, -14))])
    # jungle
    for i, (x, y, q) in enumerate(((-46, -44, 20), (-6, -52, 14), (46, -40, 22), (-50, 52, 17), (44, 50, 20), (0, 56, 10))): m.trees(at('c', x, y), q, 9, i, 5.5)
    m.jump(at('c', -30, -14), at('c', 14, -22)); m.jump(at('c', 24, 34), at('c', -18, 44))
    # ocean
    for x, y, q in ((-40, -34, 7), (36, 30, 10), (30, -42, 6)): m.trees(at('d', x, y), q * .5, 3, int(q), 3)
    # ice: cracks and slides
    for P in (((-70, -20), (-30, -34), (0, -14), (36, -30), (70, -18)), ((-40, 70), (-30, 34), (-48, 6)), ((30, 70), (26, 40), (56, 22), (70, 26))): m.line(spline([at('top', *p) for p in P]), '#6fb4d6', 2)
    m.boxes([(*at('top', x, y), w, k, a) for x, y, w, k, a in ((-46, -50, 14, 11, 30), (44, 52, 16, 12, -20), (50, -52, 12, 10, 50), (-16, 48, 11, 9, 10))], col='#a9d8ee', tall=6)
    # scrap
    scatter(m, O['bot'], 58, 17, 5, 8, 18, col='#8a7468', tall=6); m.pad(at('bot', -44, 44), 9, '#ffd23d', 'M+'); m.pad(at('bot', 46, -42), 9, '#ffd23d', 'M+')
    for k in ('a', 'b', 'c', 'd'):
        s = SIDE[dict(a='PINK', b='ORANGE', c='GREEN', d='VIOLET')[k]]; q = sq(k); m.line(q + q[:1], '#140d20', 5); m.line(q + q[:1], s, 2.8)
    for k in ('top', 'bot'): q = sq(k); m.line(q + q[:1], '#140d20', 5); m.line(q + q[:1], '#ffffff', 2.4, (8, 5))
    snap = m.im.copy()
    for k, s in zip('abcd', SN): m.home(at(k, 0, 0), s, 26)
    for k in ('top', 'bot'): m.pad(O[k], 15, '#c6ff2e', 'HOLE')
    for k, t, y in (('a', 'DESERT', -62), ('b', 'CITY', -62), ('c', 'JUNGLE', -62), ('d', 'OCEAN', -62), ('top', 'ICE', -62), ('bot', 'SCRAPYARD', -62)): m.tag(at(k, 0, y), t, '#ffffff', .62)
    # black round the net, and a small folded cube
    a = np.ones((m.H, m.W), bool)
    for k in O: a &= ~((abs(m.x - O[k][0]) < F/2) & (abs(m.y - O[k][1]) < F/2))
    m.im.paste(Image.new('RGB', (m.W, m.H), '#14101f'), (0, 0), Image.fromarray((a * 255).astype('u1'))); m.d = ImageDraw.Draw(m.im)
    def side(k, P, dim):
        x, y = m.T((O[k][0] - F/2, O[k][1] - F/2)); n = int(F * m.z); t = snap.crop((int(x), int(y), int(x) + n, int(y) + n)); q = [m.T(p) for p in P]; src = [(0, 0), (n, 0), (n, n), (0, n)]; A = []
        for (X, Y), (u, v) in zip(q, src): A += [[X, Y, 1, 0, 0, 0, -u*X, -u*Y], [0, 0, 0, X, Y, 1, -v*X, -v*Y]]
        co = np.linalg.solve(np.array(A, float), np.array([c for p in src for c in p], float)); w = t.transform((m.W, m.H), Image.PERSPECTIVE, tuple(co), Image.BICUBIC).point(lambda v: int(v * dim)); M = Image.new('L', (m.W, m.H)); ImageDraw.Draw(M).polygon(q, fill=255); m.im.paste(w, (0, 0), M); m.d = ImageDraw.Draw(m.im)
    C = (170, -148); u = 74; X = lambda x, y: (C[0] + x * u, C[1] + y * u); side('top', [X(-.87, -.5), X(0, -1), X(.87, -.5), X(0, 0)], 1.05); side('b', [X(-.87, -.5), X(0, 0), X(0, 1), X(-.87, .5)], .95); side('c', [X(0, 0), X(.87, -.5), X(.87, .5), X(0, 1)], .72)
    m.tag((-226, -150), 'UNFOLDED FLAT', '#ffd23d', .7); m.tag((276, -84), 'FOLDED UP', '#ffd23d', .7)
    m.num(at('b', 56, -62), 1); m.num(at('top', 28, 0), 2); m.num(at('c', 60, 4), 3); m.num(at('d', 56, -4), 4); m.num(at('bot', 28, 0), 5)
    m.out('E_cube', ['Everybody starts with one side of the cube, and each side is its own world. Take out the machine in the middle of a side and that side becomes yours.', 'Ice on top and the scrapyard below belong to nobody. All four homes touch both, so the war starts there. Hold the ground round the hole to claim it.', 'Every side plays differently. Desert: cars. City: blades and rails. Jungle: jumping and hiding. Ice: everything slides.', 'Ocean: hover cars and small islands. Scrapyard: giant magnets (M+) that grab cars out of the air.', 'The HOLE goes right through the middle of the cube. Jump in on the ice and gravity flips you out in the scrapyard.', 'Whoever owns the most sides when the time runs out wins. Own four and you win right away.'], 100)

if __name__ == '__main__':
    from multiprocessing import get_context
    P = [get_context('fork').Process(target=f) for f in [f for f in (lake, siege, town, beach, cube) if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]]]; [q.start() for q in P]; [q.join() for q in P]
