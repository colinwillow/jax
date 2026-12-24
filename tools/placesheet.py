# pictures side by side: python3 tools/placesheet.py out.jpg columns width a.jpg b.jpg ...
import sys, os; from PIL import Image, ImageDraw
o, c, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L = [Image.open(f).convert('RGB') for f in sys.argv[4:]]; L = [i.resize((w, round(i.height*w/i.width))) for i in L]; h = max(i.height for i in L); r = -(-len(L)//c)
S = Image.new('RGB', (c*w+(c-1)*6, r*(h+6)-6), (8,6,12)); d = ImageDraw.Draw(S)
for k, i in enumerate(L): x, y = k%c*(w+6), k//c*(h+6); S.paste(i, (x, y)); d.rectangle([x,y,x+7*len(os.path.basename(sys.argv[4+k]))-20,y+13], fill=(0,0,0)); d.text((x+3,y+1), os.path.basename(sys.argv[4+k])[:-4], fill=(255,255,255))
S.save(o, quality=86)
