// tools/w1tshot.mjs -- `node tools/w1tshot.mjs [--tag=bNNNN]`: the SPINNING TIERS (src/12s_w1tiers.js) headless. Boots ?sb=w1tiers, frames the block SPINNING,
// ONE STOPPED, a WRONG stop ('nope'), all three LINED UP, the socket OPENING and the block DROPPED IN; then the SOCKET variant (a second block beside it).
// The hits are the game's own entry points: a shot (bulletHit) at the block, a melee blow (voxMelee) next to it, and the puzzle's hit for the timed stops.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7650 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const tag = ((process.argv.find(a => a.startsWith('--tag=')) || '').split('=')[1]) || 'test';
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
    await p.route(/src\/12s_w1tiers\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1tiers&go=1&noacct`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && window.__ev && JAX.w1t && JAX.w1t.W1TR.list.length)).catch(() => false)) break; await W(1000); }
    await W(4000); const evA = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v)), s).then(JSON.parse), ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)), s);
    await ev(`window.__t = { sleep: () => new Promise(r => requestAnimationFrame(() => r())), async run(n) { for (let i = 0; i < n; i++) await this.sleep(); },
      shot(pos, look, w = 960, h = 540) { const c = new THREE.PerspectiveCamera(50, w / h, .3, 900); c.position.copy(pos); c.lookAt(look); c.updateMatrixWorld(); const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(w, h, false); renderer.render(scene, c); const u = renderer.domElement.toDataURL('image/jpeg', .85); renderer.setSize(sz.x, sz.y, false); return u; } }; renderer.setRenderTarget(null); JAX.dt = 1 / 30; TIME.mode = 'DAY'; 1`);
    const save = (name, u) => { const f = `images/feedback/w1t_${tag}_${name}.jpg`; writeFileSync(join(ROOT, f), Buffer.from(u.split(',')[1], 'base64')); console.error('frame', f); };
    const view = k => `(() => { const T = JAX.w1t.W1TR.list[${k}], c = T.at.clone().add(new THREE.Vector3(0, 3.6, 0)); return __t.shot(c.clone().addScaledVector(T.front, 8.5).add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(new THREE.Vector3(-T.front.z, 0, T.front.x), 2.5), c); })()`;
    const R = {}; R.build = await ev('BUILD'); R.c0 = await ev('CPROG.n'); await evA('(async () => { await __t.run(20); return 1; })()'); save('spinning', await ev(view(0)));
    // a REAL SHOT at the block (bulletHit) stops the top tier; a REAL BLOW (voxMelee) next to it stops the middle; the bottom stops on a timed hit (wrong on purpose -> 'nope')
    R.realHits = await evA(`(async () => { const T = JAX.w1t.W1TR.list[0], c = T.block.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 2, 0)); const r1 = bulletHit(c.clone().addScaledVector(T.front, 1.1)); await __t.run(15); const n1 = T.next;
      voxMelee(c.clone().addScaledVector(T.front, 1.6).add(new THREE.Vector3(0, -1, 0)), 1); await __t.run(15); return { shot: r1, afterShot: n1, afterMelee: T.next }; })()`);
    save('one_stopped', await ev(view(0)));
    R.nope = await evA(`(async () => { const W = JAX.w1t, T = W.W1TR.list[0], want = W.front(T.tiers[0]); let n = 0; const bad = () => ((Math.round(T.tiers[2].ang / (Math.PI / 2)) % 4) + 4) % 4; while (n < 200) { const q = bad(), f = (T.tiers[2].off + (4 - q) % 4) % 4; if (f !== want) break; await __t.run(1); n++; } W.hit(T, 'test'); await __t.run(12); const st = T.state; await __t.run(2); return { state: st, fails: T.failN }; })()`);
    save('nope', await ev(view(0))); await evA('(async () => { await __t.run(30); return 1; })()');
    // LINE THEM UP: each tier stopped when its front colour will match the first's
    R.align = await evA(`(async () => { const W = JAX.w1t, T = W.W1TR.list[0], fr = Ti => { const q = ((Math.round(Ti.ang / (Math.PI / 2)) % 4) + 4) % 4; return (Ti.off + (4 - q) % 4) % 4; }; const o = []; let want = -1;
      for (let i = 0; i < 3; i++) { let n = 0; while (n < 240 && (T.cd > 0 || (want >= 0 && fr(T.tiers[i]) !== want))) { await __t.run(1); n++; } if (want < 0) want = fr(T.tiers[i]); W.hit(T, 'test'); o.push(+(n / 30).toFixed(1)); await __t.run(10); if (i === 1) window.__two = 1; }
      return { waitS: o, want, state: T.state }; })()`);
    save('lined_up', await ev(view(0))); await evA('(async () => { await __t.run(14); return 1; })()'); save('opening', await ev(view(0)));
    await evA('(async () => { await __t.run(45); return 1; })()'); R.done = await ev('JAX.w1t.W1TR.list[0].state'); save('dropped', await ev(view(0)));
    // THE SOCKET VARIANT: a second block beside the first, its socket's colour lamp on the front
    R.sock = await evA(`(async () => { const W = JAX.w1t, A = W.W1TR.list[0], side = new THREE.Vector3(-A.front.z, 0, A.front.x); const T = W.make({ at: A.at.clone().addScaledVector(side, -6), front: A.front, mode: 'SOCKET' }); await __t.run(20);
      const fr = Ti => { const q = ((Math.round(Ti.ang / (Math.PI / 2)) % 4) + 4) % 4; return (Ti.off + (4 - q) % 4) % 4; }; for (let i = 0; i < 3; i++) { let n = 0; while (n < 240 && (T.cd > 0 || fr(T.tiers[i]) !== T.sockCol)) { await __t.run(1); n++; } W.hit(T, 'test'); await __t.run(8); }
      await __t.run(10); return { sockCol: T.sockCol, state: T.state }; })()`);
    save('socket_lined', await ev(view(1))); await evA('(async () => { await __t.run(60); return 1; })()'); R.sockDone = await ev('JAX.w1t.W1TR.list[1].state'); save('socket_dropped', await ev(view(1)));
    R.c1 = await ev('CPROG.n'); R.errs = errs; for (const k in R) console.log(k, JSON.stringify(R[k]));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1tshot:', e.message); srv.kill(); process.exit(1); });
