// tools/planetshot.mjs -- `node tools/planetshot.mjs [--frames]`: PLANET CITY stage 1 (src/12u_planet.js, ?sb=planet) headless at a fixed 1/30 s step:
// she lands on the ball, runs (her up's turn per frame), crosses a seam on foot, walks into a tower (its collider), a blast carves it, FLY OUT and back;
// --frames: on the ground / at a seam / halfway up / the whole ball, day + night (844 x 390 @2x) -> images/feedback/planet_*.jpg, each with draws / tris / ms.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 8100 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms)), FR = process.argv.includes('--frames');
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: FR ? 2 : 1, isMobile: true, hasTouch: true })).newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 220))); p.on('console', m => { if (/planet/.test(m.text())) console.error('console', m.text().slice(0, 300)); });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=planet&go=1&noacct${process.env.PLX ? "&plx=" + process.env.PLX : ""}`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && window.__ev('PLN.built'))).catch(() => false)) break; await W(1000); }
    const ev = s => p.evaluate(s => window.__ev(s), s); await W(4000);
    await ev(`(() => { JAX.dt = 1 / 30; window.__fr = () => new Promise(r => requestAnimationFrame(() => r())); window.__run = async (n, fn) => { for (let i = 0; i < n; i++) { if (fn && fn(i, player) === false) break; await __fr(); } };
      window.__face = (k, u, v, h) => { const F = PLNF.find(F => F.k === k); return plnDir(F, u, v).multiplyScalar(PLN.R + h).add(PLN.c); };
      window.__cam = (c, pos, at, up) => plnCam(c, pos, at, up);   /* (a fixed world camera, 12u plnCam) */
      window.__aim = w => { const l = w.clone().applyQuaternion(GF.Qd.clone().invert()); player.yaw = camYaw = Math.atan2(l.x, l.z); };
      window.__info = async () => { const t0 = performance.now(); for (let i = 0; i < 20; i++) await __fr(); const r = renderer.info.render; return { draws: r.calls, tris: r.triangles, msPerFrame: +((performance.now() - t0) / 20).toFixed(1) }; }; return 0; })()`);
    const T = JSON.parse(await ev(`(async () => { const P = player, R = { build: BUILD, R: PLN.R, N: PLN.N, buildings: PLN.blds.length, blocks: PLN.stat.blocks, faces: PLN.stat.faces, cubeCellsIgnored: 0 };
      // 1 LANDING + a RUN (the +y face, along its street): her up's turn per frame, grounded, still owned
      await __run(90, (i, P) => !(i > 5 && P.grounded)); R.landed = { grounded: P.grounded, owned: plnOwns(), alt: +(P.pos.distanceTo(PLN.c) - PLN.R).toFixed(2) };
      const F = PLNF.find(F => F.k === '+y'); __aim(F.t2.clone()); let prev = GF.up.clone(), mx = 0, air = 0, dist = 0, last = P.pos.clone();
      await __run(240, (i, P) => { keys.KeyW = true; mx = Math.max(mx, GF.up.angleTo(prev)); prev.copy(GF.up); if (!P.grounded) air++; dist += P.pos.distanceTo(last); last.copy(P.pos); }); keys.KeyW = false;
      R.run = { metres: +dist.toFixed(1), seconds: 8, airFrames: air, maxUpTurnDegPerFrame: +(mx * 180 / Math.PI).toFixed(3), owned: plnOwns(), twists: PLN.twists || 0 };
      // 2 a SEAM on foot: the +y face's boulevard at its +x edge, run across onto the +x face
      if (GF.kind !== 'flat') orbFlat(true); GF.orb.own = 'world'; const du = 2 / PLN.N, vS = plnCellUV(Math.round(PLN.N / 2 / 4) * 4) + du / 2; P.pos.copy(__face('+y', 1 - 6 * du, vS, 3)); P.vel.set(0, 0, 0); P.grounded = false; await __run(90, (i, P) => !(i > 5 && P.grounded));
      __aim(F.t1.clone()); prev = GF.up.clone(); mx = 0; air = 0; let f0 = PLN.stat.face; await __run(300, (i, P) => { keys.KeyW = true; mx = Math.max(mx, GF.up.angleTo(prev)); prev.copy(GF.up); if (!P.grounded) air++; }); keys.KeyW = false; await __run(3);
      R.seam = { from: f0, to: PLN.stat.face, airFrames: air, maxUpTurnDegPerFrame: +(mx * 180 / Math.PI).toFixed(3), grounded: P.grounded, owned: plnOwns() };
      // 3 a TOWER: walk into the first one (its collider stops her), then a blast carves it
      const B = PLN.blds[0], side = B.o.clone().addScaledVector(new THREE.Vector3(1, 0, 0).applyMatrix4(new THREE.Matrix4().extractRotation(B.M)), B.w / 2 + 6).addScaledVector(B.up, 3);
      if (GF.kind !== 'flat') orbFlat(true); GF.orb.own = 'world'; P.pos.copy(side); P.vel.set(0, 0, 0); P.grounded = false; await __run(90, (i, P) => !(i > 5 && P.grounded));
      __aim(B.o.clone().sub(P.pos).projectOnPlane(GF.up)); let minD = 99; await __run(120, (i, P) => { keys.KeyW = true; const l = P.pos.clone().applyMatrix4(B.Mi); minD = Math.min(minD, Math.max(Math.abs(l.x) - B.w / 2, Math.abs(l.z) - B.d / 2)); }); keys.KeyW = false;
      R.tower = { closestToWallM: +minD.toFixed(2), stoppedOutside: minD > -.05 };
      const n0 = B.g.reduce((t, v) => t + (v ? 1 : 0), 0), t0 = performance.now(); explode(B.o.clone().addScaledVector(B.up, 4).add(new THREE.Vector3().subVectors(side, B.o).projectOnPlane(B.up).setLength(B.w / 2)), 3, 1); const ms = performance.now() - t0;
      R.blast = { blocksGone: n0 - B.g.reduce((t, v) => t + (v ? 1 : 0), 0), ms: +ms.toFixed(1), faces: PLN.stat.faces };
      // 4 FLY OUT and back
      plnFlyOut(); await __run(170); R.flyOut = { alt: PLN.stat.alt, far: !!PLN.isFar, owned: plnOwns() }; plnComeBack(); await __run(120, (i, P) => !(i > 5 && P.grounded)); R.back = { grounded: P.grounded, alt: PLN.stat.alt, far: !!PLN.isFar };
      return JSON.stringify(R); })()`)); console.log(JSON.stringify(T));
    if (FR) { const hide = `(() => { const cv = document.querySelector('canvas.maincv') || document.querySelector('canvas'); for (const e of document.querySelectorAll('body *')) if (e !== cv && !e.contains(cv)) e.style.setProperty('visibility', 'hidden', 'important'); return 0; })()`;
      const SH = [['ground', `(async () => { DBG.camHook = null; plnHome(); await __run(60); __aim(PLNF.find(F => F.k === '+y').t2.clone()); await __run(20, () => { keys.KeyW = true; }); keys.KeyW = false; await __run(30); return 0; })()`],
        ['seam', `(async () => { const du = 2 / PLN.N, F = PLNF.find(F => F.k === '+y'), v = plnCellUV(Math.round(PLN.N / 2 / 4) * 4 + 2), p = __face('+y', 1 - 9 * du, v, 9), q = __face('+y', 1, v, 0); DBG.camHook = c => __cam(c, p, q, p.clone().sub(PLN.c).normalize()); await __run(30); return 0; })()`],
        ['halfway', `(async () => { const up = PLNF.find(F => F.k === '+y').n, side = new THREE.Vector3(1, 0, 0), p = PLN.c.clone().addScaledVector(up, PLN.R + PLN.R * 1.1).addScaledVector(side, PLN.R * .5); DBG.camHook = c => __cam(c, p, PLN.c.clone().addScaledVector(up, PLN.R * .8), new THREE.Vector3(0, 1, 0)); await __run(40); return 0; })()`],
        ['space', `(async () => { plnHome(); await __run(60, (i, P) => !(i > 5 && P.grounded)); plnFlyOut(); await __run(190); return 0; })()`]];
      for (const night of [false, true]) { await ev(`PLN.night = ${night}; TIME.mode = ${night} ? 'NIGHT' : 'DAY'; 0`); await W(3000);
        for (const [name, js] of SH) { await ev(js); await W(2500); const info = await ev('__info()'); await ev(hide); await W(400); const f = `images/feedback/planet_${name}_${night ? 'night' : 'day'}.jpg`;
          await p.screenshot({ path: join(ROOT, f), type: 'jpeg', quality: 84 }); console.log(JSON.stringify({ shot: f, ...info, far: await ev('!!PLN.isFar'), alt: await ev('PLN.stat.alt') })); if (name === 'space') { await ev('plnComeBack(), 0'); await W(3000); } } } } }
  finally { await b.close(); srv.kill(); } })().catch(e => { console.error('planetshot:', e.message); srv.kill(); process.exit(1); });
