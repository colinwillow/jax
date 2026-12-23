await shot('w',2.6,0);const A=[0,3.14,1.2,-2.4];for(let i=0;i<4;i++)await shot('full'+i,2.6,A[i]);
await shot('bare0',0,3.14);await shot('bare1',0,1.9);
for(let i=0;i<8;i++){const t=[.12,.4,.7,.95,1.25,1.6,1.95,2.6][i];await shot('f'+i,t,.45,{w:300,h:640,fl:1});await shot('b'+i,t,3.6,{w:300,h:640,fl:1})}
await shot('boot',2.6,.9,{y:.22,d:1.5,w:600,h:600});await shot('unit',0,3.7,{y:1.3,d:1.7,w:600,h:600});await shot('hd',2.6,.6,{y:1.35,d:1.9,w:600,h:600});
console.log(await p.evaluate(()=>{US.S.f++;return JSON.stringify([US.stats,US.err||'',US.usPoke(US.S)])}));
