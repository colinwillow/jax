// OUR GUNS WITHOUT THE GAME (5 s a sheet): node tools/guns/view.mjs shots.json out.jpg [columns] [cell w] [cell h]
// a shot = { gun: 'pistol' | 'mega' | ..., label, yaw (90 = her right side, muzzle right), pitch, span: metres across, mv: [shot, spin, fold, vent], gl: [charge, heat, time, fire], u: unfold clock 0 folded .. 1 ready, bg, sil: 1 = black shape, at: [x, y, z] }
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), R = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), src = n => fs.readFileSync(R + '/src/' + n + '.js', 'utf8');
const [, , sj, out, cols = 4, W = 420, H = 300] = process.argv, shots = JSON.parse(fs.existsSync(sj) ? fs.readFileSync(sj, 'utf8') : sj);
const cut = (s, a) => { const i = s.indexOf(a); if (i < 0) throw new Error('no marker ' + a); return s.slice(0, i); }, opt = n => fs.existsSync(R + '/src/' + n + '.js') ? src(n).split('//@GAME')[0] : '';
const page = `<!doctype html><body style="margin:0"><script type="module">import * as THREE from '/vendor/three.module.min.js';const BUILD=0,JAX={},DBG={},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const clock=0;
${cut(src('12qa_cannon'), 'function scSteam')}
${cut(src('12qb_arsenal'), '// ---------------------------------------------------------------- IN PLAY')}
ARZ.P1={pistol:1,uzi:1,arc:1,ink:1};
${opt('12qc_unfold')}
${opt('12qd_newguns')}
${opt('12qf_hammer')}
${opt('12qg_kicker')}
window.ARZ=ARZ;const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(${W},${H});const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xd8ccff,0x584468,1.5));const d=new THREE.DirectionalLight(0xfff0ea,2.2);d.position.set(-3,5,2);sc.add(d);const G={},U={uMv:{value:new THREE.Vector4()},uGl:{value:new THREE.Vector4(.75,0,0,0)},uCl:{value:3},uFd:{value:1}},mat=scMat(U),blk=new THREE.MeshBasicMaterial({color:0});
const geo=n=>{if(G[n])return G[n];const g=n==='mega'?scGeo().geo():arzGeo(n);if(n==='mega')UNF(g,n);return G[n]=g;};window.info=n=>{const g=geo(n);g.computeBoundingBox();return{tris:g.attributes.position.count/3,box:[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()].map(v=>+v.toFixed(3))};};
window.shot=async s=>{const w=${W},h=${H},m=new THREE.Mesh(geo(s.gun),s.sil?blk:mat);sc.background=new THREE.Color(s.bg||0x6b5f8c);U.uMv.value.set(...(s.mv||[0,0,0,0]));U.uGl.value.set(...(s.gl||[.75,0,3,0]));if(U.uFd)U.uFd.value=s.u==null?1:s.u;sc.add(m);const sp=s.span||1.4,c=new THREE.OrthographicCamera(-sp/2,sp/2,sp/2*h/w,-sp/2*h/w,.01,20),y=(s.yaw??90)*Math.PI/180,p=(s.pitch??8)*Math.PI/180,a=s.at||[0,.08,.25];c.position.set(a[0]-Math.sin(y)*Math.cos(p)*5,a[1]+Math.sin(p)*5,a[2]+Math.cos(y)*Math.cos(p)*5);c.lookAt(...a);
if(!mat.map.image)await new Promise(o=>{const t=setInterval(()=>{if(mat.map.image&&mat.map.image.width){clearInterval(t);o();}},30);});r.render(sc,c);const o=r.domElement.toDataURL('image/png');sc.remove(m);return o;};
window.sheet=async(S,cols)=>{const cv=document.createElement('canvas'),n=S.length;cv.width=${W}*cols;cv.height=${H}*Math.ceil(n/cols);const x=cv.getContext('2d');for(let i=0;i<n;i++){const I=new Image();I.src=await shot(S[i]);await I.decode();const X=(i%cols)*${W},Y=Math.floor(i/cols)*${H};x.drawImage(I,X,Y);x.font='bold 17px sans-serif';x.fillStyle='#fff';x.strokeStyle='#000';x.lineWidth=4;const l=S[i].label||S[i].gun;x.strokeText(l,X+8,Y+22);x.fillText(l,X+8,Y+22);}return cv.toDataURL('image/jpeg',.88);};window.ready=1;</script>`;
const T = { js: 'text/javascript', webp: 'image/webp' }, srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u === '/') { s.setHeader('Content-Type', 'text/html'); return s.end(page); } fs.readFile(R + u, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[u.split('.').pop()] || 'application/octet-stream'); s.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /error|warn/.test(m.type()) && !/GPU stall|404/.test(m.text()) && console.log(m.text().slice(0, 700)));
await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction('window.ready', null, { timeout: 30000 }).catch(() => console.log('page never ready'));
if (process.env.INFO) for (const n of [...new Set(shots.map(s => s.gun))]) console.log(n, JSON.stringify(await p.evaluate(n => info(n), n)));
const u = await p.evaluate(([s, c]) => sheet(s, c), [shots, +cols]); fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64')); await b.close(); srv.close();
