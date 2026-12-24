// THE PIT, hundreds of matches on four cores, several sets of rules side by side: node tools/pit/many.mjs '{"now":{},"other":{"num":{"back":3},"a":0.9}}' 400   (400 matches: about 50 s). num = changes to BPS, a / b = the bots' skill, o = options, rep = [[text, other text]] in the sources
import fs from 'fs'; import { Worker, isMainThread, workerData, parentPort } from 'worker_threads';
const R=new URL('../..',import.meta.url).pathname.replace(/\/$/,'');
if(isMainThread){const cfgs=JSON.parse(process.argv[2]),n=+(process.argv[3]||200),W=4;
 for(const [name,c] of Object.entries(cfgs)){const t0=Date.now();const L=(await Promise.all([0,1,2,3].map(w=>new Promise((r,j)=>{const k=new Worker(new URL(import.meta.url),{workerData:{c,n:n/W,w}});k.on('message',r);k.on('error',j)})))).flat();
 const p=(A,q)=>A.sort((a,b)=>a-b)[Math.floor(A.length*q)];const T=L.map(q=>q.t);
 console.log(name.padEnd(22),`wins ${L.filter(q=>q.win===0).length}:${L.filter(q=>q.win===1).length}  len ${p(T,.1)|0}/${p(T,.5)|0}/${p(T,.9)|0}  lead changed ${(100*L.filter(q=>q.sw).length/L.length).toFixed(0)}%  behind at 120s won ${(100*L.filter(q=>q.b2).length/L.length).toFixed(0)}%  hp left ${p(L.map(q=>q.wh),.5)|0} picks ${JSON.stringify(L.reduce((o,q)=>{for(const k in q.pk){o[k]=(o[k]||0)+q.pk[k]}return o},{}))} avg n ${(L.reduce((a,q)=>a+q.avg,0)/L.length).toFixed(0)} ${((Date.now()-t0)/1000).toFixed(0)}s`);}
}else{const {c,n,w}=workerData;const src=['bpt0_sim','bpt4_team'].map(q=>fs.readFileSync(R+`/src/12zzzzz_${q}.js`,'utf8').split('//@GAME')[0]).join('\n');
 let src2=src;for(const [a,b] of c.rep||[]){if(!src2.includes(a))throw new Error('no '+a);src2=src2.split(a).join(b)}
 const G=new Function(src2+'\nreturn { BPS, BPU, BTM, bptNew, bptStep, bptAct };')();Object.assign(G.BPS,c.num||{});const out=[];
 for(let m=0;m<n;m++){const S=G.bptNew(50000+(w*10000+m)*131+(c.seed||0),{...(c.o||{})});S.sides[0].bot={q:c.a??.7};S.sides[1].bot={q:c.b??.7};if(c.pre)new Function('S','G',c.pre)(S,G);let lead=0,sw=0,b=-1,sum=0,k=0;const pk={};
  while(S.ph==='play'&&S.t<480){G.bptStep(S,G.BPS.step);for(const e of S.ev)if(e.k==='rescue')pk[e.u]=(pk[e.u]||0)+1;S.ev.length=0;k++;sum+=S.sides[0].n+S.sides[1].n;const h=(S.sides[0].hp-S.sides[1].hp)/G.BPS.gen;if(Math.abs(h)>.08&&Math.sign(h)!==lead){if(lead)sw++;lead=Math.sign(h)}if(b<0&&S.t>120)b=Math.abs(h)<.03?2:h>0?0:1;}
  out.push({t:S.t,win:S.win,sw,b2:b<2&&S.win>=0&&S.win!==b,wh:S.win>=0?S.sides[S.win].hp:0,avg:sum/k,pk});}parentPort.postMessage(out);}
