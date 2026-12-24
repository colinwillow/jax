// A PICTURE OF THE KIT'S MACHINES without the game (~8 s): node tools/hive/view.mjs shots.json out.png [columns]
//   a shot = { T: second of the unfolding, sty: a player style or null, foe: 1, yaw, pitch, dist, at: [x, y, z], w, h, kind: 'tower', 'walker', 'builder', 'garage', 'eggs', 'beacon', 'momkit' (what a pod grows), 'home' (the home portal, metres), 'mother' (S: her state, up: her upgrades; metres: dist ~9), any robot of 12zzx_rb*, or none (the hive ball); set: JS run on the rig R before it is posed; fly: 1 (a flyer out), far: 1, atlas: 1 (the picture itself) }
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; const { chromium } = createRequire(import.meta.url)('playwright'), R = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const src = n => !fs.existsSync(R + '/src/' + n + '.js') ? '' : fs.readFileSync(R + '/src/' + n + '.js', 'utf8').split('//@GAME')[0], dep = fs.readFileSync(R + '/src/05zk_deploy.js', 'utf8'), rig = dep.slice(dep.indexOf('// ---- the rig'), dep.indexOf('// ---- the FX of a beat'));
const page = `<!doctype html><body style="margin:0"><script type="module">import * as THREE from '/vendor/three.module.min.js';const BUILD=0,JAX={},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
${src('12zzm_herocar')}
${rig}
${src('12zzr_paints')}
${src('12zzx_hivekit')}
${src('12zzx_hivetower')}
${src('12zzx_hivewalker')}
${src('12zzx_hivebuilder')}
${src('12zzx_hivegarage')}
${src('12zzx_hiveeggs')}
${src('12zzx_hivebeacon')}
${src('12zzx_podgun')}
${src('12zzx_podscreen')}
${src('12zzx_podarm')}
${src('12zzx_podturret')}
${fs.readdirSync(R + '/src').filter(f => /^12zzx_rb\d_/.test(f)).sort().map(f => src(f.slice(0, -3))).join('\n')}
${src('12zzx_homekit')}
${src('12zzx_mother')}
${src('12zzx_motherkit')}
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.shadowMap.enabled=true;const sc=new THREE.Scene();sc.background=new THREE.Color(0xb9b6bb);sc.add(new THREE.HemisphereLight(0xffffff,0xa090b0,2.3));const d=new THREE.DirectionalLight(0xffffff,2.2);d.position.set(-3,6,5);d.castShadow=true;d.shadow.mapSize.set(2048,2048);d.shadow.camera.left=d.shadow.camera.bottom=-3;d.shadow.camera.right=d.shadow.camera.top=3;d.shadow.bias=-.002;sc.add(d);
const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xa9a6ad}));fl.receiveShadow=true;sc.add(fl);
window.shot=async s=>{const w=s.w||512,h=s.h||683,E=hvTex(s.sty,s.foe);await E.ready;if(s.atlas)return{u:E.cv.toDataURL(),i:{}};const t0=performance.now(),X=s.kind==='tower'?hvTower(E):s.kind==='walker'?hvWalker(E):s.kind==='builder'?hvBuilder(E):s.kind==='garage'?hvGarage(E):s.kind==='eggs'?hvEggs(E):s.kind==='beacon'?hvBeacon(E):s.kind==='gun'?hvGunCrown(E):s.kind==='skirt'?hvSkirt(E):s.kind==='wall'?hvWall(E):s.kind==='arm'?hvArm(E):s.kind==='bay'?hvBay(E):s.kind==='turret'?hvCannon(E):s.kind==='gate'?hvGate(E):s.kind==='home'?hmpMachine():s.kind==='mother'?hvMother(E):s.kind==='momkit'?mtgKit(E):s.kind&&s.kind!=='ball'?RBMAKE[s.kind](E):hvBall(E);sc.add(X.root);if(s.gt)X.gt=s.gt;if(s.k)X.eggs[s.k-1].k=1;if(s.set)new Function('R','THREE',s.set)(X,THREE);if(s.S)Object.assign(X.S,s.S);if(s.up)Object.assign(X.up,s.up);dpPose(X,s.T??9);if(s.fly&&s.kind==='eggs'){const b=X.birds[1];b.st='fly';b.g.position.set(1.2,.2,2);b.g.rotation.set(0,.5,0);hvBugPose(b,.17);s.fly=0;}if(s.fly){const b=X.birds[0];b.st='fly';b.g.position.set(.9,s.kind?4.6:5.4,1.6);b.g.rotation.set(-.1,1.1,-.15);hvWings(b,1,.3);}hvLod(X,!!s.far);X.root.updateMatrixWorld(true);let X2=null;if(s.pod){X2={ball:hvBall,tower:hvTower,garage:hvGarage,eggs:hvEggs,beacon:hvBeacon}[s.pod](E);X2.root.position.set((s.px??0)*HVU.S,0,(s.pz??2.9)*HVU.S);dpPose(X2,9);sc.add(X2.root);}const ms=performance.now()-t0;
r.setSize(w,h);const c=new THREE.PerspectiveCamera(24,w/h,.1,50),y=(s.yaw??18)*Math.PI/180,p=(s.pitch??8)*Math.PI/180,D=s.dist||5,A=s.at||[0,.78,0];c.position.set(A[0]+Math.sin(y)*Math.cos(p)*D,A[1]+Math.sin(p)*D,A[2]+Math.cos(y)*Math.cos(p)*D);c.lookAt(...A);r.info.reset();r.render(sc,c);const o=r.domElement.toDataURL(),G=X.geo.g.userData;sc.remove(X.root);if(X2)sc.remove(X2.root);return{u:o,i:{ms:+ms.toFixed(1),tris:(G.all-G.skip)/3,far:G.far/3,lights:X.geo.l.userData.all/3,bones:X.geo.n}}};window.ready=1;</script>`;
const T = { js: 'text/javascript', webp: 'image/webp', html: 'text/html' }, srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u === '/') { s.setHeader('Content-Type', 'text/html'); return s.end(page); } fs.readFile(R + u, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[u.split('.').pop()] || 'application/octet-stream'); s.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /error|warn/.test(m.type()) && console.log(m.text().slice(0, 500))); await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction(() => window.ready, null, { timeout: 8000 });
const L = JSON.parse(process.argv[2].startsWith('[') ? process.argv[2] : fs.readFileSync(process.argv[2])), out = process.argv[3], n = +process.argv[4] || 3, imgs = []; for (const s of L) { const r = await p.evaluate(s => shot(s), s); console.log(JSON.stringify(r.i)); imgs.push(r.u); }
const w = L[0].atlas ? 1024 : L[0].w || 512, h = L[0].atlas ? 1280 : L[0].h || 683; await p.setViewportSize({ width: w * Math.min(n, imgs.length), height: h * Math.ceil(imgs.length / n) }); await p.setContent('<body style="margin:0;font-size:0">' + imgs.map(u => `<img src="${u}" style="width:${w}px;height:${h}px">`).join('')); await p.waitForTimeout(400); await p.screenshot({ path: out }); await b.close(); srv.close();
