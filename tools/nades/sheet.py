# pictures side by side: python3 -I tools/nades/sheet.py out.jpg columns a.jpg b.jpg ...
import sys
from PIL import Image
I = [Image.open(f).convert('RGB') for f in sys.argv[3:]]; n = int(sys.argv[2]); w, h = I[0].size; o = Image.new('RGB', (w * min(n, len(I)), h * ((len(I) + n - 1) // n)))
for i, m in enumerate(I): o.paste(m.resize((w, h)), (i % n * w, i // n * h))
o.save(sys.argv[1], quality=88)
