# strips of frames under each other: python3 tools/street/strips.py out.png <dir>/life_ id,id,... n
import sys
from PIL import Image
o, pre, ids, n = sys.argv[1], sys.argv[2], sys.argv[3].split(','), int(sys.argv[4]); a = Image.open(f'{pre}{ids[0]}_0.png'); w, h = a.size; W = Image.new('RGB', (w * n, h * len(ids)))
for j, k in enumerate(ids):
    for i in range(n): W.paste(Image.open(f'{pre}{k}_{i}.png').convert('RGB'), (i * w, j * h))
W.save(o)
