/* ON FOOT, no picture: throwers, lifts, the footbridge, the breaches, the side gates (bgProbe), and how the bots get about (bgBotRun(seconds)). As drive.js */
window.bgProbe=()=>{ const O=RD.O,P=player,rel=p=>[p.x-O.x,p.y-O.y,p.z-O.z].map(v=>+v.toFixed(1)),out={};BG.bots=0;botMatch(0);
 const go=(x,z,y)=>{P.pos.set(O.x+x,y===undefined?rdGroundAt(O.x+x,O.z+z,O.y+9)+.05:O.y+y,O.z+z);P.vel.set(0,0,0);P.grounded=true;};
 out.thr=LCH.list.map((L,i)=>{go(...BGP.launch[i].a);P.pos.y=L.p.y+2;let n=0,fl=false,t=0;for(;n<420;n++){update(1/60);if(LCH.F){fl=true;t++;}if(fl&&!LCH.F&&P.grounded)break;}return [fl,+(t/60).toFixed(1),rel(P.pos),rel(L.to.p)];});
 out.lift=BG.lift.map(L=>{P.pos.set(L.x,L.y0+.5,L.z);P.vel.set(0,0,0);let n=0;for(;n<360;n++){update(1/60);if(n>60&&P.grounded)break;}return [n,rel(P.pos)];});
 /* on foot along a line: the body's own collision, pushed by hand at a run */
 const walk=(L,y)=>{go(L[0][0],L[0][1],y);let k=1,n=0,low=99;for(;n<60*30&&k<L.length;n++){const dx=O.x+L[k][0]-P.pos.x,dz=O.z+L[k][1]-P.pos.z,d=Math.hypot(dx,dz);if(d<.7){k++;continue;}P.vel.x=dx/d*6.8;P.vel.z=dz/d*6.8;update(1/60);low=Math.min(low,P.pos.y-O.y);}return [k>=L.length,+(n/60).toFixed(1),+low.toFixed(1),rel(P.pos)];};
 out.foot=walk([[BGP.foot[0][0]-5,BGP.foot[0][1]],...BGP.foot.map(p=>[p[0],p[1]]),[BGP.foot[4][0]+5,BGP.foot[4][1]]]);
 out.breach=[0,1,2,3].map(i=>{const H=bgHome(i);return walk([H.at(-22*H.m,4.7),H.at(-12*H.m,4.7),H.at(-7*H.m,2)]);});
 out.side=[0,1,2,3].map(i=>{const H=bgHome(i);return walk([H.at(20*H.m,2),H.at(0,4)]);}); out.err=[BG.errS,TS.errS]; return out; };
window.bgBotRun=s=>{const O=RD.O;BG.bots=3;bgStand(0);bgBots();for(let i=0;i<240;i++)update(1/60);const L=BOT.list.map(B=>({d:0,p:B.pos.clone(),still:0,w:0}));for(let i=0;i<60*s;i++){update(1/60);player.hp=999;if(i%60===0)BOT.list.forEach((B,k)=>{const d=L[k].p.distanceTo(B.pos);if(d<1)L[k].still++;if(B.pos.y<O.y-2)L[k].w++;L[k].d+=d;L[k].p.copy(B.pos);});}return BOT.list.map((B,k)=>({team:B.team,m:Math.round(L[k].d),still:L[k].still,wet:L[k].w,k:B.k,d:B.d,at:[B.pos.x-O.x,B.pos.y-O.y,B.pos.z-O.z].map(Math.round)}));};
