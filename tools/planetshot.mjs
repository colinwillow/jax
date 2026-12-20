// tools/planetshot.mjs -- `node tools/planetshot.mjs [--frames]`: PLANET CITY step 1 (src/12u_planet.js, ?sb=planet: the city grid drawn bent onto a ball) headless
// at a fixed 1/30 s step: one quick walk check (she runs 3 s down her start avenue), FLY OUT and back;
// --frames: her eye / down a curving street / the far side / halfway up (130 m) / the whole ball from space, day + night (844 x 390 @2x) -> images/feedback/planet_*.jpg, each with draws / tris / ms.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 8100 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms)), FR = process.argv.includes('--frames');
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: FR ? 2 : 1, isMobile: true, hasTouch: true })).newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 220))); p.on('console', m => { if (/planet|Shader Error|ERROR: /.test(m.text())) console.error('console', m.text().slice(0, process.env.LONG ? 3000 : 300)); });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    const CITY = !!process.env.CITY; if (CITY) await p.addInitScript(() => { try { localStorage.setItem('jax.planetcity', '1'); } catch (e) {} });   /* CITY=1: the real story city with PLANET CITY: ON */
    await p.goto(CITY ? `http://localhost:${PORT}/index.html?go=1&noacct` : `http://localhost:${PORT}/index.html?sb=planet&go=1&noacct&seed=${process.env.SEED || 4242}`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && window.__ev('PLN.built'))).catch(() => false)) break; await W(1000); }
    const ev = s => p.evaluate(s => window.__ev(s), s); await W(6000);
    await ev(`(() => { JAX.dt = 1 / 30; window.__fr = () => new Promise(r => requestAnimationFrame(() => r())); window.__run = async (n, fn) => { for (let i = 0; i < n; i++) { if (fn && fn(i, player) === false) break; await __fr(); } };
      window.__info = async () => { const t0 = performance.now(); for (let i = 0; i < 20; i++) await __fr(); const r = renderer.info.render; return { draws: r.calls, tris: r.triangles, msPerFrame: +((performance.now() - t0) / 20).toFixed(1) }; }; return 0; })()`);
    const T = JSON.parse(await ev(`(async () => { const P = player, R = PLN.city ? { build: BUILD, R: PLN.R, city: true, chunks: chunks.size } : { build: BUILD, R: PLN.R, seed: CGR.seed, roads: CGR.plan.roads.length, lots: CGR.plan.lots.length, chunks: CGR.stat.chunks, cells: CGR.stat.cells };
      plnHome(); await __run(60, (i, P) => !(i > 10 && P.grounded)); const a = P.pos.clone(); let air = 0; await __run(90, (i, P) => { keys.KeyW = true; if (!P.grounded) air++; }); keys.KeyW = false; await __run(5);
      R.walk = { metres: +P.pos.distanceTo(a).toFixed(1), seconds: 3, airFrames: air, grounded: P.grounded, y: +P.pos.y.toFixed(2) };
      { const Pd = PLN.P, C = PLN.city ? [-16, -16] : CGR.C, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); const ax = Math.abs(f.x) > Math.abs(f.z) ? 'x' : 'z', sg = Math.sign(f[ax]);
        P.pos[ax] = (ax === 'x' ? C[0] : C[1]) + sg * (Pd / 2 - 12); P.vel.set(0, 0, 0); P.grounded = false; await __run(40, (i, P) => !(i > 10 && P.grounded)); const w0 = PLN.stat.wraps || 0; let air = 0, jump = 0, last = P.pos.clone();
        await __run(120, (i, P) => { keys.KeyW = true; if (!P.grounded) air++; const d = P.pos.distanceTo(last); if (d > 50) jump++; last.copy(P.pos); }); keys.KeyW = false;
        R.wrap = { wraps: (PLN.stat.wraps || 0) - w0, axis: ax, airFrames: air, teleports: jump, grounded: P.grounded, fromCity: Math.round(Math.max(Math.abs(P.pos.x - C[0]), Math.abs(P.pos.z - C[1]))), period: Math.round(Pd) }; }
      plnHome(); await __run(40);
      plnFlyOut(); await __run(170); R.flyOut = { alt: PLN.stat.alt, space: PLN.space }; plnHome(); await __run(60, (i, P) => !(i > 10 && P.grounded)); R.back = { grounded: P.grounded, space: PLN.space };
      return JSON.stringify(R); })()`)); console.log(JSON.stringify(T));
    if (FR) { const hide = `(() => { const cv = document.querySelector('canvas.maincv') || document.querySelector('canvas'); for (const e of document.querySelectorAll('body *')) if (e !== cv && !e.contains(cv)) e.style.setProperty('visibility', 'hidden', 'important'); return 0; })()`;
      const SH = [['eye', `(async () => { plnHome(); await __run(60); await __run(25, () => { keys.KeyW = true; }); keys.KeyW = false; await __run(40); return 0; })()`],
        ['street', `(async () => { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); DBG.camHook = c => { c.position.copy(P.pos).addScaledVector(f, -6).add(new THREE.Vector3(0, 6, 0)); c.up.set(0, 1, 0); c.lookAt(P.pos.clone().addScaledVector(f, 70).setY(-6)); }; await __run(30); return 0; })()`],
        ['farside', `(async () => { const P = player, C = PLN.city ? [-16, -16] : CGR.C; P.pos.set(C[0] + PLN.P / 2 - 30, 1, C[1] + 40); P.vel.set(0, 0, 0); await __run(60); await __run(20, () => { keys.KeyW = true; }); keys.KeyW = false; await __run(30); return 0; })()`],
        ['halfway', `(async () => { plnHome(); await __run(40); const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); DBG.camHook = c => { c.position.copy(P.pos).addScaledVector(f, -110).add(new THREE.Vector3(0, 130, 0)); c.up.set(0, 1, 0); c.lookAt(P.pos.clone().addScaledVector(f, 60)); }; await __run(30); return 0; })()`],
        ['space', `(async () => { plnHome(); await __run(40); plnFlyOut(); await __run(190); return 0; })()`]];
      for (const night of [false, true]) { await ev(`PLN.night = ${night}; TIME.mode = ${night} ? 'NIGHT' : 'DAY'; 0`); await W(3000);
        for (const [name, js] of SH.filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').includes(n))) {   /* (ONLY=space,eye: a subset) */ await ev(js); await W(2500); const info = await ev('__info()'); await ev(hide); await W(400); const f = `images/feedback/planet${CITY ? 'city' : ''}_${name}_${night ? 'night' : 'day'}.jpg`;
          await p.screenshot({ path: join(ROOT, f), type: 'jpeg', quality: 84 }); console.log(JSON.stringify({ shot: f, ...info, alt: await ev('PLN.stat.alt'), space: await ev('PLN.space') })); await ev(`(() => { for (const e of document.querySelectorAll('body *')) e.style.removeProperty('visibility'); DBG.camHook = null; return 0; })()`); if (name === 'space') { await ev('plnHome(), 0'); await W(3000); } } } } }
  finally { await b.close(); srv.kill(); } })().catch(e => { console.error('planetshot:', e.message); srv.kill(); process.exit(1); });
