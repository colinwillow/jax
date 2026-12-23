await shot('w',2.6,0);
const r=await p.evaluate(()=>{US.on=true;US.sec=2.6;return US.S.P.filter(p=>p.g&&p.side>0).map(p=>[p.name,p.g,p.at.map(x=>+x.toFixed(2)).join('-'),p.limb,p.pop?'pop on '+p.pop.par.name:p.pin?'wing on '+p.pin.par.name:'t '+(+p.seat[0].toFixed(2))+', '+p.seat[1]+' deg',p.both?2:1,p.n])});
console.log(r.map(x=>'| '+x.join(' | ')+' |').join('\n'));
