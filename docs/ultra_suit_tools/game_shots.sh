HERE=$(cd "$(dirname "$0")" && pwd); export SUIT_OUT=${SUIT_OUT:-/tmp/suit}; S=$SUIT_OUT; P=7961; mkdir -p $S/su
for i in $(seq 1 16); do r=$(curl -s -m 100 localhost:$P/ -d 'return Object.keys(JAX.RECS.cyanbase.full||{}).length+" "+JAX.PLOAD.on'); [ "$r" = "60 false" ] && break; sleep 20; done; echo $r
e(){ curl -s -m 200 localhost:$P/ -d "$1" | grep -v undef; }; sh(){ curl -s -m 90 localhost:$P/shot/su/$1.png >/dev/null; }
e 'const s=document.createElement("style");s.textContent="body>*:not(canvas):not(:has(canvas)){display:none!important}";document.head.appendChild(s);window.CAM=(a,d=3,h=1.2,l=.85)=>{JAX.camHook=c=>{const p=JAX.player.pos,y=JAX.player.yaw+a;c.position.set(p.x+Math.sin(y)*d,p.y+h,p.z+Math.cos(y)*d);c.lookAt(p.x,p.y+l,p.z)}};window.W=t=>new Promise(r=>setTimeout(r,t))'
if [ "$1" != "p" ]; then i=0; for t in 0 .4 .7 .95 1.25 1.6 1.95 2.6; do e "JAX.ultraSuit.hold=$t;CAM(.45,2.9);await W(1200)"; sh f$i; e "CAM(3.6,2.9);await W(900)"; sh b$i; i=$((i+1)); done; fi
e 'JAX.ultraSuit.hold=null;JAX.usSet(true,true);CAM(1.1);JAX.pads.L.y=-1;await W(4000)'; sh run; e 'JAX.pads.L.y=0;JAX.pads.R.y=-1;CAM(.6);await W(4000)'; sh aim; e 'CAM(-1.2,2.4,1.4,1);await W(1500)'; sh aim2; e 'JAX.pads.R.y=0;await W(2500)'
e 'CAM(1.2,3.6);JAX.wmelKatana(1);await W(500)'; sh kat1; e 'await W(3500)'
e 'CAM(1.2,3.8);JAX.player.vel.y=9;JAX.player.grounded=false;await W(250);JAX.flipStart(null);await W(400)'; sh flip1; sh flip2; e 'await W(3000)'
e 'CAM(0,3);await W(2500)'; sh idle; e 'CAM(3.14,3);await W(1500)'; sh back; e 'JAX.csk.on=true;CAM(.9,3);await W(5000)'; sh skate; e 'JAX.csk.on=false;await W(2500)'; e 'CAM(.5,.95,1.6,1.42);await W(1500)'; sh face; e 'CAM(3.4,1.2,1.5,1.25);await W(1500)'; sh unit
curl -s -m 500 localhost:$P/ --data-binary @$HERE/overlap.js; e 'const r=JAX.ultraSuit;return JSON.stringify([r.stats,r.err||0,r.S.mesh.parent&&r.S.mesh.parent.type,r.sec])'; curl -s localhost:$P/log
python3 - <<'P2'
from PIL import Image
import os
S=os.environ['SUIT_OUT']+'/su/'
o=Image.new('RGB',(2400,1200))
for i in range(8):
  for j,c in enumerate('fb'): o.paste(Image.open(S+c+str(i)+'.png').convert('RGB').crop((40,130,360,730)).resize((300,562)),(300*i,600*j))
o.save(S+'T.png')
o=Image.new('RGB',(2000,1200))
for i,k in enumerate(['idle','back','run','aim','aim2','kat1','flip1','skate','face','unit']): o.paste(Image.open(S+k+'.png').convert('RGB').crop((0,100,400,700)),(400*(i%5),600*(i//5)))
o.save(S+'P.png')
P2
