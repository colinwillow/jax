// tools/w1shot.mjs -- `node tools/w1shot.mjs [outdir]`: WORLD 1's blockout frames (?sb=world1), headless (swiftshader, a 390 x 844 phone at 2x).
// Boots the sandbox, lets the DROP-IN play (the skydive onto the start pad), then: AERIAL (a debug camera over the slab, the far cull + fog opened for it),
// HER EYE VIEW ON THE PAD (the game camera), THE STREET (on the boulevard, facing the 9 m wall), the FIGHT (in the crossroads' trigger: 6 spiders out of
// the drain) and the FIGHT CLEARED (the spiders killed by the test, the crate, the sector's 'fight1' beat). Per frame: the scene pass's draws + tris
// (renderer.render wrapped: the scene's own call, not the post passes). Prints JSON; writes PNGs to outdir (default images/world1/).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || join(ROOT, 'images/world1'), PORT = 7500 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const R = { errors: [] };
  try { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => R.errors.push(e.message.slice(0, 160))); await c.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.spkc', '0'); } catch (e) {} });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=world1&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1 && JAX.w1.inst)).catch(() => false)) break; await W(1000); }
    R.boot = Math.round((Date.now() - t0) / 1000);
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v ?? null)), s).then(JSON.parse);
    await ev(`(() => { JAX.dt = 1 / 30; const r0 = renderer.render.bind(renderer); window.__dr = { calls: 0, tris: 0 }; renderer.render = function (sc, cam) { const o = r0(sc, cam); if (sc === scene) { window.__dr.calls = renderer.info.render.calls; window.__dr.tris = renderer.info.render.triangles; } return o; };
      window.__fr = n => new Promise(res => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); });
      window.__w = (x, z, yaw) => { const S = W1.inst, [X, Z] = secTf(S, x, z); player.pos.set(X, S.O[1] + .05, Z); player.vel.set(0, 0, 0); player.yaw = camYaw = yaw; player.grounded = true; }; return 1; })()`);
    const shot = async (name) => { const d = await ev('window.__dr'); await p.screenshot({ path: join(OUT, name + '.png') }); R[name] = { draws: d.calls, tris: d.tris, png: 'images/world1/' + name + '.jpg (from the png)' }; };
    /* 0. the DROP-IN: wait for her to land */
    const land = await ev(`(async () => { const S = W1.inst, t = []; let i = 0; for (; i < 30 * 30; i++) { await __fr(1); if (i % 15 === 0) t.push(+(player.pos.y - S.O[1]).toFixed(1)); if (player.grounded && !CONSD.ph && i > 10) break; }
      const [px, pz] = secTf(S, S.T.pads[0].c[0], S.T.pads[0].c[1]); return { s: +(i / 30).toFixed(1), heights: t.slice(0, 40), onPad: Math.hypot(player.pos.x - px, player.pos.z - pz) < S.T.pads[0].r, y: +(player.pos.y - S.O[1]).toFixed(2), dove: W1.story }; })()`);
    R.dropIn = land; await ev('__fr(30)');
    /* 1. HER EYE VIEW ON THE PAD (after the landing, facing up the bridge) */
    await ev(`(async () => { __w(-114, -272, 0); await __fr(45); return 1; })()`); await shot('w1_pad'); R.drawsBy = await ev(`(() => { const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), o = {}; scene.traverseVisible(m => { if (!(m.isMesh || m.isPoints || m.isLine || m.isSprite)) return; if (m.frustumCulled !== false && m.geometry && (m.geometry.boundingSphere || m.geometry.computeBoundingSphere(), m.geometry.boundingSphere) && !fr.intersectsSphere(m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld))) return; let q = m; while (q.parent && q.parent !== scene) q = q.parent; const k = (q.name || q.type).slice(0, 24); o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 14); })()`); R.nearPad = await ev(`(() => { const o = []; scene.traverse(m => { if (m.isMesh && m.visible) { const w = m.getWorldPosition(new THREE.Vector3()); if (w.distanceTo(player.pos) < 25 && w.distanceTo(player.pos) > 2.5) { let q = m; while (q.parent && q.parent !== scene) q = q.parent; o.push(q.name || q.type); } } }); return [...new Set(o)].slice(0, 15); })()`);
    /* 2. THE STREET (the boulevard, the 9 m wall ahead) */
    await ev(`(async () => { __w(-106, -238, -.32); await __fr(45); return 1; })()`); await shot('w1_street');
    /* the TEACHING moves, played: the bridge's 5 m gap (a running jump) and the 9 m wall (a wall run from a run) */
    R.moves = await ev(`(async () => { const S = W1.inst, Y = S.O[1], loc = () => { const dx = player.pos.x - S.O[0], dz = player.pos.z - S.O[2]; return [+dx.toFixed(1), +(player.pos.y - Y).toFixed(1), +dz.toFixed(1)]; }, o = {};
      const go = async (x, z, jumpAt, n) => { __w(x, z, 0); await __fr(3); let j = false, maxY = 0; for (let i = 0; i < n; i++) { keys.KeyW = true; const lz = player.pos.z - S.O[2]; if (!j && lz > jumpAt) { input.jump = true; input.jumpSide = 'K'; j = true; } await __fr(1); maxY = Math.max(maxY, player.pos.y - Y); } keys.KeyW = false; await __fr(10); return { end: loc(), maxY: +maxY.toFixed(1) }; };
      o.gapRunJump = await go(-114, -262, -253.6, 60); o.gapRunJump.pass = o.gapRunJump.end[2] > -247.5 && Math.abs(o.gapRunJump.end[1]) < .3;
      o.gapWalkOff = await (async () => { __w(-114, -254, 0); let lo = 0; for (let i = 0; i < 40; i++) { keys.KeyW = true; await __fr(1); lo = Math.min(lo, player.pos.y - Y); } keys.KeyW = false; await __fr(150); return { fellTo: +lo.toFixed(1), backOnPad: Math.hypot(player.pos.x - S.O[0] + 114, player.pos.z - S.O[2] + 275) < 15 }; })();
      o.wallRun = await go(-114, -205, -182.8, 150); o.wallRun.pass = o.wallRun.maxY > 8.8 && o.wallRun.end[2] > -181.5;
      return o; })()`);
    /* 3. AERIAL (debug camera; the cull + fog opened so the whole slab shows) */
    await ev(`(async () => { const S = W1.inst; W1.cullOn = false; W1.fogFar = 2400; W1.fogNear = 900; camera.far = 2400; camera.updateProjectionMatrix();
      JAX.camHook = cam => { cam.position.set(S.O[0] - 430, S.O[1] + 330, S.O[2] - 470); cam.lookAt(S.O[0] - 20, S.O[1] - 40, S.O[2] + 10); }; await __fr(20); return 1; })()`); await shot('w1_aerial');
    await ev(`(async () => { JAX.camHook = null; W1.cullOn = true; W1.fogFar = 560; W1.fogNear = 140; camera.far = 700; camera.updateProjectionMatrix(); await __fr(5); return 1; })()`);
    /* 4. THE FIGHT: into the trigger, the 6 spiders out of the drain; then killed by the test -> CLEARED, the crate, the beat */
    R.fight = await ev(`(async () => { const E = W1.inst.enc[0]; __w(-114, -126, 0); let i = 0; for (; i < 30 * 12; i++) { await __fr(1); if (E.mine.length >= 6) break; } await __fr(40);
      return { st: E.st, spawned: E.mine.length, ambient: golems.filter(G => G.alive && !G.enc).slice(0, 6).map(G => [G.kind || G.type || (G.spider ? 'spider' : '?'), Math.round(G.pos.x - W1.inst.O[0]), Math.round(G.pos.y), Math.round(G.pos.z - W1.inst.O[2]), G.hiveHome ? 'hive' : '', G.bot ? 'bot' : '']), nAmb: golems.filter(G => G.alive && !G.enc).length, t: +(i / 30).toFixed(1) }; })()`);
    await shot('w1_fight');
    R.cleared = await ev(`(async () => { const E = W1.inst.enc[0]; for (const G of E.mine) try { if (G.alive) hurtGolem(G, 999, new THREE.Vector3(0, 0, 1), G.pos.clone()); } catch (e) {} let i = 0; for (; i < 30 * 15; i++) { await __fr(1); if (E.st === 'CLEARED') break; } await __fr(60);
      return { st: E.st, beats: W1.beats, crate: !!E.crate, t: +(i / 30).toFixed(1) }; })()`);
    await shot('w1_cleared');
    R.api = await ev(`(() => { let heard = null; secListen('s01', 'padLive', d => heard = d); secEmit('s01', 'padLive', { id: 'x' }); const n0 = secNext('s01'); return { win: ['secBeat', 'secOn', 'secEmit', 'secListen', 'secSpotSet', 'secSpotGet', 'secNext', 'secNextFn'].map(k => typeof window[k]).join(), heard, nextAfterFight: n0, fight1Spot: secSpotGet('s01', 'fight1') }; })()`); R.err = await ev('W1.err'); require('fs').writeFileSync(join(OUT, 'w1shot.json'), JSON.stringify(R, null, 1));
  } finally { await b.close(); srv.kill(); } console.log(JSON.stringify(R, null, 1)); })().catch(e => { console.error('w1shot:', e.message); srv.kill(); process.exit(1); });
