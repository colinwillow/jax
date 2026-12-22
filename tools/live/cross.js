// (tools/live/page.mjs) needs PART / STEP / ANG set in front, e.g. const PART=3,STEP=7,ANG=[60,90];  -- how deep a tyre goes under the road when a car comes on from the grass
// the REAL car physics, driven from the grass onto the road: 8 angles x 10/20/30 m/s, every ~20 m of the lap, both sides, no renderer
const r=RD.roads[0], res={}, bad=[]; const _r={}; 
const cars=[['truck',TRK],...VEH.list.map(V=>[V.id,V])]; const savT=cars.map(([n,T])=>[T,T.pos.clone(),T.vel.clone(),T.yaw,T.ride]);
const sfx=sfxSet; sfxSet=()=>true; const t0=performance.now(); let runs=0;
try { for(const [name,T] of cars){ const R=res[name]={runs:0,deep:[],long:[],under:0,stuck:0}; const wR=T.wR;
 for(let i=PART;i<r.n;i+=STEP) for(const sd of [-1,1]){ if(r.BR[i]||r.GP[i]||(r.WL[i]&(sd<0?1:2))) continue; const nx=-r.TZ[i]*sd,nz=r.TX[i]*sd; const E=r.W[i]+.55; 
  const oX=r.X[i]+nx*(E+9), oZ=r.Z[i]+nz*(E+9); if(rdLapWater(oX,oZ)>.2||rdLapWater(r.X[i]+nx*(E+4),r.Z[i]+nz*(E+4))>.2) continue; if(rdRoadAt(oX,oZ,1e5)) continue; const tO=rdTerrAt(oX,oZ); if(tO<-1e8) continue;
  for(const ang of ANG) for(const v of [10,20,30]){ const a=ang*Math.PI/180; /* 90 = straight across */ const dx=-nx*Math.sin(a)+r.TX[i]*Math.cos(a), dz=-nz*Math.sin(a)+r.TZ[i]*Math.cos(a); const back=9/Math.max(.26,Math.sin(a));
   const sx=r.X[i]+nx*E-dx*back, sz=r.Z[i]+nz*E-dz*back; if(rdRoadAt(sx,sz,1e5)) continue; const st=rdTerrAt(sx,sz); if(st<-1e8||taMoundAt(sx,sz)) continue;
   const H=T===TRK?T.rest+T.wR-T.mountY:T.rest+T.wR-T.mountY; T.pos.set(sx,st+H-.05,sz); T.vel.set(dx*v,0,dz*v); T.yaw=Math.atan2(dx,dz); T.pitch=T.roll=T.pv=T.rv=T.yr=0; T.vfPrev=v; T.air=0; T.boosting=false; T.hopT=0; T.hopLoad=0; for(const W of T.wheels){W.lenPrev=undefined;W.s=T.rest;}
   let deep=0,time=0,und=false; const dt=1/60; for(let k=0;k<Math.min(150,(back+9)/v*60*1.4);k++){ (T===TRK?tkPhys:(d,I)=>vehPhys(T,d,I))(dt,{thr:.5,steer:0}); if(T===TRK){const rr=T.ride;T.ride=true;try{rdWalls();}finally{T.ride=rr;}} else vehRoadWall(T); 
     let d=0; for(const W of T.wheels){ const m=T===TRK?tkLocal(W.lx,T.mountY-W.s-wR,W.lz,new THREE.Vector3()):(vehFrame(T),vehLocal(T,W.lx,T.mountY-W.s-wR,W.lz,new THREE.Vector3())); const q=rdRoadAt(m.x,m.z,1e5,_r); if(q&&(q.ri!==0||q.u*sd>0)&&q.h-m.y<3.6&&!RD.roads[q.ri].BR[q.i]&&!RD.roads[q.ri].BR[(q.i+1)%RD.roads[q.ri].n]) d=Math.max(d,q.h-m.y); }
     if(d>.12) time+=dt; if(d>deep) deep=d; if(d>.9) und=true; }
   R.runs++; runs++; R.deep.push(deep); R.long.push(time); if(und) R.under++; if(deep>.6) bad.push([name,i,sd,ang,v,+deep.toFixed(2),+time.toFixed(2)]); } } } }
finally { sfxSet=sfx; for(const [T,p,v,y,rd] of savT){T.pos.copy(p);T.vel.copy(v);T.yaw=y;T.pitch=T.roll=0;} }
const q=(a,p)=>a.length?+a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)].toFixed(2):null;
for(const n in res){const R=res[n]; res[n]={runs:R.runs,deepest_med_p90_p99_max:[.5,.9,.99,1].map(p=>q(R.deep,p)),secUnder12cm_med_p90_max:[.5,.9,1].map(p=>q(R.long,p)),halfUnder:R.under}; }
return {ms:Math.round(performance.now()-t0),runs,res,bad:bad.sort((a,b)=>b[5]-a[5]).slice(0,10)};
