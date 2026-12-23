#!/usr/bin/env python3
"""The fitted suit beside sheet B: python3 tools/armour/beside.py out.jpg <four 700x1100 views side by side: front, three-quarter, her right side, back (tools/outfits/view.mjs, white)>"""
import sys; from PIL import Image
D = 'images/reference/characters/cyan_ultra_suit/'; v = Image.open(sys.argv[2]).convert('RGB'); C = [v.crop((i * 700, 0, i * 700 + 700, 1100)) for i in range(4)]
def sheet(n, flip=False):
    s = Image.open(D + n + '.webp').convert('RGB'); k = 1060 / 1388; s = s.resize((int(s.width * k), int(s.height * k)), Image.LANCZOS); s = s.transpose(Image.FLIP_LEFT_RIGHT) if flip else s; o = Image.new('RGB', (700, 1100), 'white'); o.paste(s, (350 - s.width // 2, 1094 - s.height)); return o
L = [sheet('b_front'), C[0], C[1], sheet('b_left', True), C[2], C[3], sheet('b_back')]; o = Image.new('RGB', (700 * len(L), 1100), 'white')
for i, c in enumerate(L): o.paste(c, (700 * i, 0))
o.resize((o.width * 7 // 10, 770), Image.LANCZOS).save(sys.argv[1], quality=90)
