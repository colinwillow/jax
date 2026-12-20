// tools/w1svshot.mjs -- `node tools/w1svshot.mjs [--tag=bNNNN]`: the VOXEL SPHERE (src/12s_w1svox.js) headless. Boots ?sb=w1sphere (the voxel look), frames it
// INTACT (outside, day + night), BLASTED (six craters), INSIDE THE TUNNEL (her drop down the shaft) and THE CORE (her on it), measures the walk (the route
// on the stepped shell, a crater she cannot walk out of, the drop to the core = the beat) and the budget (voxels, chunks, quads, draws, programs).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7550 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const tag = ((process.argv.find(a => a.startsWith('--tag=')) || '').split('=')[1]) || 'test';
const LIB = `(() => {
const sleep = () => new Promise(r => requestAnimationFrame(() => r()));
const S = JAX.w1s, I = S.W1S.list[0];
window.__w = {
  I,
  st() { const P = player, O = GF.orb; return { own: O.own === 'world' ? 'W' : 'S', skin: +(P.pos.distanceTo(I.c) - I.R).toFixed(2), g: P.grounded ? 1 : 0, node: +P.pos.distanceTo(I.crysP).toFixed(1), lit: I.lit ? 1 : 0, y: +P.pos.y.toFixed(1), hp: P.hp, sw: O.switches || 0, tp: GF.tpN }; },
  async run(n, fn) { const out = []; for (let i = 0; i < n; i++) { if (fn) fn(i, player); await sleep(); out.push(this.st()); } return out; },
  clear() { for (const k in keys) keys[k] = false; },
  // face along a world direction (her local frame): yaw from the direction in her frame
  face(dW) { const d = dW.clone().applyQuaternion(GF.Qd.clone().invert()); const y = Math.atan2(d.x, d.z); player.yaw = y; camYaw = y; },
  shot(pos, look, up, w = 960, h = 540) { const c = new THREE.PerspectiveCamera(55, w / h, .5, 2000); c.position.copy(pos); if (up) c.up.copy(up); c.lookAt(look); c.updateMatrixWorld(); const cv = renderer.domElement;
    const keep = [], sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(w, h, false); renderer.render(scene, c); const u = cv.toDataURL('image/jpeg', .85); renderer.setSize(sz.x, sz.y, false); return u; },
};
JAX.dt = 1 / 30; return 'ok'; })()`;
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const c = await b.newContext({ viewport: { width: 640, height: 360 } }), p = await c.newPage(); const errs = []; p.on('pageerror', e => { errs.push(e.message.slice(0, 200)); console.error('pageerror', e.message.slice(0, 200)); });
    await p.route(/src\/12s_w1sphere\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1sphere&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1s && JAX.w1s.W1S.built)).catch(() => false)) break; await W(1000); }
    console.error('w1svshot: in play after', Math.round((Date.now() - t0) / 1000), 's'); await p.addStyleTag({ content: '#fpschip, #spkc, #treschip { display: none !important; }' });
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)), s), evA = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v)), s).then(JSON.parse);
    await ev(LIB); await ev("for (const L of [JAX.w1s.W1S.lchRet, JAX.w1s.W1S.lchIn]) if (L) lchLive(L, false); 'ok'");   /* the sandbox's launchers OFF for every test (she would ride one) */ const save = (name, u) => { const f = `images/feedback/w1sv_${tag}_${name}.jpg`; writeFileSync(join(ROOT, f), Buffer.from(u.split(',')[1], 'base64')); console.error('frame', f); };
    const scr = async name => { await p.waitForTimeout(300); save(name, 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 85 })).toString('base64')); };
    const R = {}; R.build = await ev('BUILD'); R.vox = await evA('JAX.w1s.W1S.list[0].stat.vox || JAX.w1s.W1S.list[0].stat.round || null'); R.c0 = await ev('CPROG.n');
    R.quads = await ev('VOX && VOX.w1s ? VOX.chunks.reduce((a, C) => a + C.quads, 0) : null'); R.groups = await ev('VOX && VOX.w1s ? VOX.chunks.reduce((a, C) => a + C.groups, 0) : null');
    const out = `__w.shot(__w.I.c.clone().add(new THREE.Vector3(-75, 40, -85).multiplyScalar(__w.I.R / 40)), __w.I.c, null, 960, 540)`, close = `__w.shot(__w.I.landP.clone().addScaledVector(__w.I.land, 4.5).addScaledVector(__w.I.B, 5), __w.I.landP.clone().addScaledVector(__w.I.B, -4), __w.I.land, 960, 540)`;
    await ev(`TIME.mode = 'DAY'; 'ok'`); await evA(`(async () => { JAX.w1s.put('land'); __w.clear(); await __w.run(60); return 1; })()`); save('intact_day', await ev(out)); save('close_day', await ev(close)); await scr('intact_day_play');
    await ev(`TIME.mode = 'NIGHT'; 'ok'`); await evA(`(async () => { await __w.run(60); return 1; })()`); save('intact_night', await ev(out)); await ev(`TIME.mode = 'DAY'; 'ok'`);
    // THE ROUTE on the stepped shell (the smooth walk surface): 12 s running
    R.route = await evA(`(async () => { const I = __w.I; for (const L of [JAX.w1s.W1S.lchRet, JAX.w1s.W1S.lchIn]) if (L) lchLive(L, false); /* (the sandbox's launchers: off for the run, or she rides one) */ JAX.w1s.put('land'); __w.clear(); await __w.run(45); __w.face(I.B); const tp0 = GF.tpN; const tr = await __w.run(30 * 12, () => { keys.KeyW = true; }); __w.clear(); return { skinMin: Math.min(...tr.map(s => s.skin)), skinMax: Math.max(...tr.map(s => s.skin)), airFrames: tr.filter(s => !s.g).length, owners: [...new Set(tr.map(s => s.own))], teleports: GF.tpN - tp0 }; })()`);
    // MELEE: three swings into the ground in front of her (a close frame of the bite); the SLAM: a ground pound's crater
    R.melee = await evA(`(async () => { const I = __w.I, P = player, B = typeof W1SR !== 'undefined' && W1SR.on ? W1SR.blocks : null; const alive = () => B ? B.alive.reduce((a, v) => a + v, 0) : VOX.solid; JAX.w1s.put('land'); __w.clear(); await __w.run(40); __w.face(I.A); await __w.run(20, () => { keys.KeyW = true; }); __w.clear(); await __w.run(10); const a0 = alive(); for (let k = 0; k < 3; k++) { input.swing = true; await __w.run(22); } return { killed: a0 - alive() }; })()`);
    await scr('melee_play'); save('melee_view', await ev(`(() => { const P = player, I = __w.I, u = P.pos.clone().sub(I.c).normalize(); return __w.shot(P.pos.clone().addScaledVector(u, 4).add(new THREE.Vector3(1.5, 0, 1.5)), P.pos, u, 960, 540); })()`));
    R.slam = await evA(`(async () => { const I = __w.I, P = player, B = typeof W1SR !== 'undefined' && W1SR.on ? W1SR.blocks : null; const alive = () => B ? B.alive.reduce((a, v) => a + v, 0) : VOX.solid; __w.face(I.B); await __w.run(30, () => { keys.KeyW = true; }); __w.clear(); await __w.run(10); const a0 = alive(), r0 = P.pos.distanceTo(I.c); input.jump = true; input.jumpSide = 'K'; await __w.run(9); input.jump = true; input.jumpSide = 'K'; await __w.run(8); input.slam = true; await __w.run(45); return { killed: a0 - alive(), dropM: +(r0 - P.pos.distanceTo(I.c)).toFixed(2) }; })()`);
    save('slam_view', await ev(`(() => { const P = player, I = __w.I, u = P.pos.clone().sub(I.c).normalize(); return __w.shot(P.pos.clone().addScaledVector(u, 5).add(new THREE.Vector3(2, 0, 2)), P.pos, u, 960, 540); })()`)); await scr('slam_play');
    // BLASTED: six craters + a CRATER she drops into and cannot walk out of (a double jump gets her out)
    R.blast = await evA(`(async () => { const SOL = () => typeof W1SR !== 'undefined' && W1SR.on ? W1SR.blocks.alive.reduce((a, v) => a + v, 0) : VOX.solid; const v0 = SOL(); JAX.w1sv.blast(6); const I = __w.I, P = player, d = I.dirAt(40, 0); explode(I.c.clone().addScaledVector(d, I.R - .5), I.R < 20 ? 2.6 : 4.5, 1); await __w.run(40); return { voxelsKilled: v0 - SOL(), debris: typeof debris !== 'undefined' ? debris.length : -1 }; })()`);
    save('blasted_day', await ev(out));
    R.crater = await evA(`(async () => { const I = __w.I, P = player, d = I.dirAt(40, 0); if (GF.orb.own !== 'world') { orbTake('world', P); orbFlat(true); } P.pos.copy(I.c).addScaledVector(d, I.R + 1.2); P.vel.set(0, 0, 0); P.grounded = false; __w.clear(); await __w.run(60); const r0 = +P.pos.distanceTo(I.c).toFixed(2); let maxOff = 0;
      for (const dir of [I.B, I.A, I.B.clone().negate(), I.A.clone().negate(), I.B.clone().add(I.A).normalize(), I.B.clone().sub(I.A).normalize()]) { __w.face(dir); await __w.run(45, (i, P) => { keys.KeyW = true; maxOff = Math.max(maxOff, P.pos.clone().sub(I.c).normalize().angleTo(d) * 40); }); __w.clear(); }
      return { landedAtR: r0, intactR: +w1svTop0(d).toFixed(2), maxOffAfter6RunsM: +maxOff.toFixed(1), stillInIt: P.pos.distanceTo(I.c) < w1svTop0(d) - 1 }; })()`);
    await scr('crater_play');
    // THE TUNNEL: the drop to the core (a frame mid-shaft), then ON THE CORE (the beat)
    R.tunnel = await evA(`(async () => { const I = __w.I, P = player; JAX.w1s.reset(); JAX.w1sv.tunnel(false); __w.clear(); await __w.run(38); return { rMid: +P.pos.distanceTo(I.c).toFixed(1) }; })()`); await scr('tunnel_play');
    save('tunnel_view', await ev(`__w.shot(__w.I.c.clone().addScaledVector(__w.I.tunnel, 30), __w.I.c, null, 960, 540)`));
    R.core = await evA(`(async () => { const I = __w.I, P = player; const tr = await __w.run(30 * 5); __w.face(new THREE.Vector3(1, 0, 0)); const t2 = await __w.run(60, () => { keys.KeyW = true; }); __w.clear(); return { r: +P.pos.distanceTo(I.c).toFixed(2), grounded: P.grounded, lit: I.lit, airRunning: t2.filter(s => !s.g).length, beats: (W1.beats || []).slice(-2) }; })()`).catch(e => ({ err: String(e).slice(0, 100) }));
    await scr('core_play'); save('core_view', await ev(`__w.shot(__w.I.c.clone().addScaledVector(__w.I.tunnel, 6.2).add(new THREE.Vector3(2.5, 0, 2.5)), __w.I.c, null, 960, 540)`));
    R.c1 = await ev('CPROG.n'); R.round = await evA('(typeof W1SR !== "undefined" && W1SR.on) ? { stat: W1SR.stat, layers: W1SR.L.map(L => L.N), smash: W1SR.smashN || 0 } : null'); R.errs = errs; for (const k in R) console.log(k, JSON.stringify(R[k]));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1svshot:', e.message); srv.kill(); process.exit(1); });
