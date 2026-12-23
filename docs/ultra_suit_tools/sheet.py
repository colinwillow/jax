from PIL import Image
import os
S=os.environ.get('SUIT_OUT','/tmp/suit')+'/us/'
o=Image.new('RGB',(2400,800))
for i,k in enumerate(['full0','full1','full2','full3','bare0','bare1']): o.paste(Image.open(S+k+'.png').convert('RGB'),(400*i,0))
o.save(S+'A.png'); o=Image.new('RGB',(2400,1280))
for i in range(8):
  for j,c in enumerate('fb'): o.paste(Image.open(S+c+str(i)+'.png').convert('RGB'),(300*i,640*j))
o.save(S+'T.png'); o=Image.new('RGB',(1800,600))
for i,k in enumerate(['boot','unit','hd']): o.paste(Image.open(S+k+'.png').convert('RGB'),(600*i,0))
o.save(S+'C.png')
