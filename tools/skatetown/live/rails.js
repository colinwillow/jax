// window.RT={mode:'touch'|'pad', btn, v:[..], fr:[..], off:2, only}
window.RTR=null;(async()=>{const Q=window.RT,O=RD.O,out=[],S=JAX.skt;if(S.BYR.st!=='free')S.free();const pn=performance.now.bind(performance),gg=navigator.getGamepads,rr=renderer.render,us=update;let T=pn();performance.now=()=>T;renderer.render=()=>{};
let gp=null;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>gp?[gp]:[]});const loop=update;update=()=>{};
const ev=(t,id,x,y)=>{try{renderer.domElement.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',isPrimary:id===11,clientX:x,clientY:y}))}catch(e){}};const W=innerWidth,H=innerHeight;
const seen=[];GRIND.byChunk.forEach(E=>E.rails.forEach(R=>{if(!seen.includes(R))seen.push(R)}));
try{let nn=0;for(const R of seen){const L=R.len||R.L||R.pts[R.n].distanceTo(R.pts[0]);const nm=(R.S&&R.S.n||'rail')+' '+Math.round(L)+'m';const nmi=nm+'#'+seen.indexOf(R);if(Q.only&&!nmi.includes(Q.only))continue;
 for(const dir of (Q.dirs||[1]))for(const side of [1,-1])for(const v of Q.v)for(const f of Q.fr){const A=new THREE.Vector3(),Tn=new THREE.Vector3();grAt(R,(R.len||L)*(dir>0?f:1-f),A,Tn);Tn.multiplyScalar(dir);const h=Math.hypot(Tn.x,Tn.z),tx=Tn.x/h,tz=Tn.z/h,P=player;
  const back=v*.12,x=A.x-tx*back+tz*side*Q.off,z=A.z-tz*back-tx*side*Q.off,y=groundUnder(x,z,A.y+1.2);const dy=A.y-y;
  if(!(dy>-1&&dy<2.6)){out.push([nmi,side,v,f,'noground '+dy.toFixed(1)]);continue}
  ev('pointerup',11,100,H*.7);ev('pointerup',12,W*.75,H*.6);gp=null;T+=400;P.pos.set(x,y+.03,z);P.grind=P.wr=null;P.kd=0;P.grindWant=0;GRIND.lastR=null;GRIND.cdT=0;P.yaw=camYaw=Math.atan2(tx,tz);P.vel.set(tx*v,0,tz*v);P.grounded=true;P.jumps=0;P.aflip=null;for(let w=0;w<120&&!P.sk;w++){T+=1000/60;loop(1/60);if(P.sk){P.pos.set(x,y+.03,z);P.vel.set(tx*v,0,tz*v);P.yaw=camYaw=Math.atan2(tx,tz);P.grounded=true;P.grind=null}}const K=P.sk;if(!K){out.push([nmi,side,v,f,'noskates']);continue}K.v.copy(P.vel);K.gnd=true;K.air=0;K.H.set(tx,0,tz);K.steerAz=P.yaw;K.thA=null;
  TPS.pad=Q.mode==='pad';if(Q.mode==='touch'){ev('pointerdown',11,100,H*.7);ev('pointermove',11,100,H*.7-60)}else gp={id:'t',index:0,connected:true,mapping:'standard',axes:[0,-1,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  let on=-1,rt=0,ask=-1,gnd='';for(let i=0;i<78;i++){T+=1000/60;
   if(Q.mode==='touch'){if(i===2)ev('pointerdown',12,W*.75,H*.6);if(i>2&&i<=7)ev('pointermove',12,W*.75,H*.6+(i-2)*14);if(i===8)ev('pointerup',12,W*.75,H*.6+70)}else{for(const b of [].concat(Q.btn)){const d=i>=4&&i<=8;gp.buttons[b]={pressed:d,value:d?1:0}}}
   const a0=GRTRIG.asks;loop(1/60);if(GRTRIG.asks>a0&&ask<0)ask=i;if(P.grind){if(on<0){on=i;gnd=P.grind.R===R?'':' other'}rt++}else if(on>=0)break}
  out.push([nmi,side,v,f,on>=0?(rt>=Math.min(12,(R.len||L)/v*60*.35)?'ok':'short '+(rt/60).toFixed(2))+gnd:ask<0?'NOASK':'MISS']);if(++nn%6===0)await new Promise(r=>setTimeout(r,0))}}
}catch(e){out.push(['ERR '+e.message+e.stack.slice(0,200)])}finally{ev('pointerup',11,0,0);ev('pointerup',12,0,0);gp=null;TPS.pad=false;performance.now=pn;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]});renderer.render=rr;update=us}
window.RTR=out})();return 1
