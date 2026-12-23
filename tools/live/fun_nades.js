// THE FUN TRACK: grenades onto the loop (inside, outside), the ledge, the lap, a ramp, a stomper; rays through the ribbon (want -0.1 everywhere)
const r=RD.roads[0],O=RD.O,P=player,L=FT.loops[0],V3=THREE.Vector3,o={},C1=FT.cuts.cut1,C2=FT.cuts.cut2,rr=renderer.render;const up=new V3(),q=new V3(),T=[];
const add=(n,p,v,want)=>{throwGrenade(p.clone(),v.clone(),null);const G=grenades.at(-1);T.push({n,G,want,last:p.clone(),hitV:0,v0:v.clone()})};
// loop: from its middle outward at four angles (inside face), from outside at the top, on the deck of the ledge, lap, bank, stomper, jump lip
for(const [n,th] of [['loop up',1.2],['loop top',3.14],['loop down',4.6]]){ftLoopAt(L,th,0,5,q,up);const d=ftLoopAt(L,th,0,0,new V3()).sub(q).normalize();add(n,q,d.multiplyScalar(16),ftLoopAt(L,th,0,0,new V3()))}
{const t=ftLoopAt(L,3.14,0,-6,new V3());add('loop roof',t,new V3(0,-6,0),ftLoopAt(L,3.14,0,-.5,new V3()))}
{const i=Math.round(C2.n*.5),p=new V3(C2.X[i],C2.Y[i]+3,C2.Z[i]);add('ledge deck',p,new V3(),new V3(C2.X[i],C2.Y[i],C2.Z[i]))}
{const i=300,p=new V3(r.X[i],r.Y[i]+3,r.Z[i]);add('lap',p,new V3(),new V3(r.X[i],r.Y[i],r.Z[i]))}
{const i=FT.jumps[1].lip-1,p=new V3(r.X[i],r.Y[i]+3,r.Z[i]);add('ramp',p,new V3(),new V3(r.X[i],r.Y[i],r.Z[i]))}
{const S=FT.st[0];add('stomper',new V3(S.x,S.y+14,S.z),new V3(0,-8,0),new V3(S.x,S.y+FTS.up+FTS.hh+.6,S.z))}
renderer.render=()=>{};for(let k=0;k<110;k++){update(1/60);for(const t of T){if(t.near===undefined)t.near=1e9;if(!grenades.includes(t.G))continue;const p=t.G.m.position;t.near=Math.min(t.near,p.distanceTo(t.want));t.last.copy(p);if(k===45)t.at45=p.distanceTo(t.want);t.fr=k}}renderer.render=rr;for(const t of T)o[t.n]={closest:+t.near.toFixed(2),at45:+(t.at45??-1).toFixed(2),end:+t.last.distanceTo(t.want).toFixed(1),below:+(t.last.y-t.want.y).toFixed(1),frames:t.fr};
// shots: walk a ray through the ribbon
const pr=(th)=>{const a=ftLoopAt(L,th,0,4,new V3()),b=ftLoopAt(L,th,0,-3,new V3());for(let k=0;k<=70;k++)if(solidAt(q.lerpVectors(a,b,k/70)))return +(k/10-4).toFixed(1);return 'NONE'};o.ray=[.6,1.5,3.1,4.5,5.6].map(pr);o.err=FT.errS;return o
