#!/bin/bash
# the fall off an open side, in stills: bash tools/cuberace/fall.sh <outdir> <sheet.jpg> <l> <side 1|-1> [t1,t2,...]
cd "$(dirname "$0")/../.."; O=$1; rm -rf $O; mkdir -p $O; ev() { curl -s -m 60 --data-binary "$1" http://localhost:9811/__ev; echo; }; F=
ev "TIME.mode='${TM:-NIGHT}'; window.__shotAt=null; window.__stop=0; if(!window.__fh){window.__fh=1; const u=update; update=function(){ if(window.__fs) return; const r=u.apply(this,arguments); if(window.__ft!=null&&CT.fall&&CT.fall.t>=window.__ft) window.__fs=1; return r; };} return 1" >/dev/null
ev "const T=VEH.byId.hero; window.__fs=0; CT.fall=null; CBR.auto=0; const l=$3; cbrSpot(l,$4*8,T.pos); T.pos.y+=.6; T.yaw=T.camYaw=CBR.yaw+$4*.75; T.pitch=T.roll=0; T.vel.set(Math.sin(T.yaw)*24,0,Math.cos(T.yaw)*24); T.speed=24; T.camSnap=true; T._cb={a:Math.round(l/CBR.step),l,s:0,up:0,j:null}; CBR.l=l; window.__ft=0.1; return 1" >/dev/null
for t in $(echo ${5:-.15,.4,.6,.8,.95,1.1} | tr , ' '); do ev "window.__ft=$t; if(!(CT.fall&&CT.fall.t>=$t)) window.__fs=0; return 1" >/dev/null; for i in $(seq 120); do sleep .06; [ "$(ev 'return !!window.__fs')" = true ] && break; done; sleep .5; curl -s -m 60 --data-binary "$O/t$t.png" http://localhost:9811/__shot >/dev/null; F="$F $O/t$t.png"; done
ev "window.__ft=null; window.__fs=0; return [CT.pull,CT.fall&&CT.fall.t,CBW.err,CBR.why]"; python3 tools/cuberace/sheet.py $2 640 6 $F
