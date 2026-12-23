# After a merge conflict in the part lists: both sides kept, theirs first, ours (13*) after. python3 tools/assets/mergeparts.py
import re
p='src/PARTS.txt'; s=open(p).read()
s=re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',lambda m:m[2]+''.join(l+'\n' for l in m[1].split() if l not in m[2].split()),s,flags=re.S)
L=s.split(); assert len(L)==len(set(L)),'twice'; open(p,'w').write('\n'.join(L)+'\n')
p='index.html'; s=open(p).read()
s=re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',lambda m:m[2],s,flags=re.S)
m=re.search(r"PARTS\s*=\s*('[^']*'\.split\([^)]*\)|\[[^\]]*\])",s); b=m[1]
if b[0]=='[': n='['+', '.join("'%s'"%x for x in L)+']'
else: n=re.sub(r"^'[^']*'","'"+' '.join(L)+"'",b)
open(p,'w').write(s[:m.start(1)]+n+s[m.end(1):]); print(len(L),'parts')
