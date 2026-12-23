#!/usr/bin/env python3
"""The suit beside sheet B, same angle + size: python3 tools/ultrasuit_beside.py <out.jpg> <three views of tools/ultrasuit_view.mjs .png> [the same, before]"""
import sys; from PIL import Image
D = 'images/reference/characters/cyan_ultra_suit/'; H = 900; vs = [Image.open(f).convert('RGB') for f in sys.argv[2:]]; o = Image.new('RGB', (3 * 560 * (1 + len(vs)), H), 'white')
for i, n in enumerate(['b_front', 'b_left', 'b_back']):
    s = Image.open(D + n + '.webp').convert('RGB'); k = .594; s = s.resize((int(s.width * k), int(s.height * k)))
    cells = [v.crop((v.width // 3 * i + v.width // 6 - 280, 0, v.width // 3 * i + v.width // 6 + 280, v.height)) for v in reversed(vs)]
    x = i * 560 * (1 + len(vs))
    for j, c in enumerate(cells[:-1] if len(cells) > 1 else []): o.paste(c, (x + j * 560, 0))
    p = x + 560 * (len(cells) - 1 if len(cells) > 1 else 0); o.paste(s, (p + 280 - s.width // 2, 872 - int(1388 * k))); o.paste(cells[-1], (p + 560, 0))
o.save(sys.argv[1], quality=90)
