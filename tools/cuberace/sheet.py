import sys
from PIL import Image,ImageDraw
out,h,cols=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);L=[]
for f in sys.argv[4:]:
    im=Image.open(f).convert('RGB');im=im.resize((round(im.width*h/im.height),h),Image.LANCZOS);ImageDraw.Draw(im).text((6,6),f.split('/')[-2]+' '+f.split('/')[-1],fill=(255,255,0));L.append(im)
w=max(i.width for i in L);r=-(-len(L)//cols);o=Image.new('RGB',(w*cols,h*r))
for k,i in enumerate(L):o.paste(i,(k%cols*w,k//cols*h))
o.save(out,quality=88)
