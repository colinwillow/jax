# the city's places for Colin: placed, next, ways to the race tracks: python3 tools/placeplan.py map.json out.png  (map.json: the dump tools/placemap.py reads)
import json, sys; from PIL import Image, ImageDraw, ImageFont
D = json.loads(open(sys.argv[1]).read().split('\n')[0]); R = D['road']; k = 2.6; ox, oz = 330, 235; W, H = 2400, 1300; F = lambda s, b=1: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), s)
im = Image.new('RGB', (W, H), (18, 14, 30)); d = ImageDraw.Draw(im); P = lambda x, z: ((x+ox)*k+20, (z+oz)*k+130); G, Y, C = (110, 230, 130), (255, 215, 80), (255, 95, 175)
d.text((40, 30), 'THE CITY: PLACES AND WAYS TO THE RACE TRACKS', font=F(40), fill='white')
for hi in (0, 1):
  for i in range(len(R)):
    a, b = R[i], R[(i+1) % len(R)]
    if (a[2] > 1.2) == bool(hi): d.line([P(*a[:2]), P(*b[:2])], fill=(70, 170, 215) if hi else (58, 78, 120), width=22 if hi else 26)
def dot(x, z, t, c, r=25):
  X, Z = P(x, z); d.ellipse([X-r, Z-r, X+r, Z+r], fill=c, outline=(18, 14, 30), width=4); d.text((X, Z), t, font=F(26), fill=(18, 14, 30), anchor='mm')
RAB = (148, 40)
PL = [('1', 260, 40, 'THE CAR WASH', 'under the flyover, drive in and out'), ('2', 189, 2, 'THE ARCADE', 'across from the wash; walk in'), ('3', 189, 34, 'THE LAUNDROMAT', 'next door; walk in'), ('4', -97, 146, 'THE STAIR ALLEY', 'from the start line up to the flyover'), ('5', -221, -88, 'THE CANAL ALLEY', 'off the west straight'), ('6', *RAB, 'THE GIANT RABBIT', 'in the hairpin, the thing to steer by')]
NX = [('A', -47, -64, 'THE NAP YARD', 'the plan\'s first pocket, inside the lap'), ('B', 50, 9, 'THE NOODLE LANE', 'a bent shortcut under the flyover'), ('C', 130, -14, 'THE WORKSHOP', 'a garage front, on the way to the wash'), ('D', -150, -116, 'THE CINEMA', 'its sign fills the empty north west')]
RT = [('R1', 214, -84, 'THE RACE TRACK', 'straight on where the flyover bends: 2.3 km', 'of country, a tunnel, a bridge, a crest'), ('R2', 189, -30, 'THE CUBE RACE', 'a cabinet at the back of the arcade:', 'she puts a coin in and is inside it'), ('R3', -246, -88, 'THE WATER TRACK', 'the big pipe at the canal\'s end,', 'out over the sea'), ('R4', RAB[0], RAB[1]-28, 'THE FUN TRACK', 'down the rabbit hole,', 'beside the giant rabbit')]
for L, c in ((PL, G), (NX, Y), (RT, C)):
  for q in L: dot(q[1], q[2], q[0], c)
y = 130; X = 1590
for T, L, c in (('PLACED: go and find them now', PL, G), ('NEXT: built already, my suggested spots (rough)', NX, Y), ('RACE TRACKS: ways in, for you to choose', RT, C)):
  d.text((X, y), T, font=F(28), fill=c); y += 48
  for q in L:
    d.ellipse([X, y, X+46, y+46], fill=c); d.text((X+23, y+23), q[0], font=F(20), fill=(18, 14, 30), anchor='mm'); d.text((X+62, y-3), q[3], font=F(23), fill='white')
    for j, t in enumerate(q[4:]): d.text((X+62, y+25+j*25), t, font=F(20, 0), fill=(190, 185, 215))
    y += 62 + 25*(len(q)-5)
  y += 22
d.line([(40, H-50), (110, H-50)], fill=(70, 170, 215), width=20); d.text((122, H-63), 'flyover', font=F(21, 0), fill='white'); d.line([(260, H-50), (330, H-50)], fill=(58, 78, 120), width=20); d.text((342, H-63), 'street', font=F(21, 0), fill='white'); d.line([(480, H-50), (480+100*k, H-50)], fill='white', width=4); d.text((490+100*k, H-63), '100 m', font=F(21, 0), fill='white')
im.save(sys.argv[2])
