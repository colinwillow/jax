# the wardrobe's small pictures: /tmp/wardrobe_items.png + .json (itemthumbs.step.js) -> images/ui/wardrobe_items.webp, each piece cut out and centred, 10 across, 128 px; prints the order for DRSPIC in src/12zzs_dressup.js
import json
from PIL import Image
im = Image.open('/tmp/wardrobe_items.png').convert('RGBA'); L = json.load(open('/tmp/wardrobe_items.json')); n = 256; C = im.width // n; N = 128; W = 10
out = Image.new('RGBA', (W * N, -(-len(L) // W) * N))
for i, k in enumerate(L):
    c = im.crop((i % C * n, i // C * n, i % C * n + n, i // C * n + n)); b = c.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
    if not b: print('EMPTY', k); continue
    c = c.crop(b); s = (N - 10) / max(c.size); s = min(s, 1.6); c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS); out.paste(c, (i % W * N + (N - c.width) // 2, i // W * N + (N - c.height) // 2))
out.save('images/ui/wardrobe_items.webp', quality=66, method=6); print(out.size, ' '.join(L))
