// tools/w1vox.mjs -- `node tools/w1vox.mjs [outdir]`: WORLD 1 VOXEL-BEAM NETWORK, headless (?sb=world1&w1layout=VOXNET, 390 x 844 at 2x).
// Checks the beam gravity (docs/WORLD1_VOXNET.md): ONTO a beam (the flat world hands her to it), INTO a column (she walks up its face: gravity turns 90 deg),
// ROUND an edge onto a beam's UNDERSIDE, the FACE SWITCH (a double jump up off a4's top, the high bar's underside takes her), OFF a plaza edge back to the
// flat world, a FALL (DEATH: the watched fall, the respawn). Frames: a wide shot from the south-west (his sketch's angle), her on an underside, the face
// switch, the fall. Draws / tris at each. Writes <outdir>/w1vox.json + PNGs (default images/world1/voxnet/run/).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || join(ROOT, 'images/world1/voxnet/run'), PORT = 7300 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
const LIB = `(() => { JAX.dt = 1 / 30; const S = W1.inst, P = player, O = S.O;
  const r0 = renderer.render.bind(renderer); window.__dr = {}; renderer.render = function (sc, cam) { const o = r0(sc, cam); if (sc === scene) { __dr.calls = renderer.info.render.calls; __dr.tris = renderer.info.render.triangles; } return o; };
  const fr = () => new Promise(r => requestAnimationFrame(() => r())); window.__fr = async n => { for (let i = 0; i < n; i++) await fr(); };
  window.__loc = () => [+(P.pos.x - O[0]).toFixed(1), +(P.pos.y - O[1]).toFixed(1), +(P.pos.z - O[2]).toFixed(1)];
  window.__up = () => { const u = new THREE.Vector3(0, 1, 0).applyQuaternion(GF.Qd); return [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)]; };
  window.__own = () => { const o = GF.orb && GF.orb.own; if (o === 'world' || o == null) return 'world'; const B = GF.orb.bodies[o]; return B.arm || ('body' + o); };
  window.__reset = () => { try { if (GF.orb && GF.kind !== 'flat') { if (GF.orb.own !== 'world') orbTake('world', P); orbFlat(true); } } catch (e) {} W1.die = null; DBG.camHook = null; keys.KeyW = false; keys.Space = false; };
  window.__put = async (x, y, z, yaw) => { __reset(); await __fr(2); P.pos.set(O[0] + x, O[1] + y + .05, O[2] + z); P.vel.set(0, 0, 0); P.yaw = camYaw = yaw; P.grounded = true; W1.lastG = P.pos.clone(); await __fr(3); };
  window.__jump = () => { input.jump = true; input.jumpSide = 'K'; };
  return { err: W1.err, pieces: S.P && S.P.log, bodies: S.vox && S.vox.bodies.length, orb: GF.orb && GF.orb.bodies.length, layout: W1.layout }; })()`;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const R = { errors: [] };
  try { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => R.errors.push(e.message.slice(0, 200)));
    await c.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.spkc', '0'); localStorage.setItem('jax.w1story', 'OFF'); } catch (e) {} });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=world1&w1layout=VOXNET&go=1&noacct`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1 && JAX.w1.inst && JAX.w1.inst.vox)).catch(() => false)) break; await W(1000); }
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v ?? null)), s).then(JSON.parse);
    const hud = on => p.evaluate(on => { for (const e of document.querySelectorAll('body > div, body > button, body > img, body > svg, body > span')) e.style.visibility = on ? '' : 'hidden'; }, on);
    const shot = async n => { await hud(false); await p.screenshot({ path: join(OUT, n + '.png') }); await hud(true); (R.frames = R.frames || []).push(n); };
    R.setup = await ev(LIB);
    /* WIDE: from the south-west, high, like his sketch */
    await ev(`(async () => { const O = W1.inst.O; W1.cullOn = false; W1.fogFar = 1600; W1.fogNear = 400; camera.far = 2000; camera.updateProjectionMatrix(); try { SKYLIFE.g.visible = false; } catch (e) {} JAX.camHook = cam => { cam.up.set(0, 1, 0); cam.position.set(O[0] - 330, O[1] + 230, O[2] - 430); cam.lookAt(O[0] + 10, O[1] + 10, O[2] - 40); }; await __fr(20); return 1; })()`);
    await shot('vox_wide'); R.perf_wide = await ev('({ draws: __dr.calls, tris: __dr.tris })'); await ev('(SKYLIFE.g.visible = true, 1)');
    R.net = await ev(`(() => { const S = W1.inst; let t = 0; for (const m of S.cells) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; return { meshes: S.cells.length, tris: t | 0, statics: S.statics.length }; })()`);
    await ev(`(async () => { JAX.camHook = null; W1.cullOn = true; W1.fogFar = 560; W1.fogNear = 140; camera.far = 700; camera.updateProjectionMatrix(); await __fr(5); return 1; })()`);
    /* 1 ONTO: on a1's top (the flat world owns her) -> a1 takes her */
    R.onto = await ev(`(async () => { await __put(-4, 0, -170, 0); await __fr(10); return { own: __own(), up: __up(), at: __loc() }; })()`);
    /* 2 INTO + UP: a2's top east of its gap, run east into the column's west face -> it takes her, she walks UP it */
    R.column = await ev(`(async () => { await __put(60, 0, -65.5, Math.PI / 2); const tr = []; let maxY = 0; for (let f = 0; f < 30 * 7; f++) { keys.KeyW = true; await __fr(1); const l = __loc(); maxY = Math.max(maxY, l[1]); if (f % 15 === 0) tr.push([f, __own(), l, __up()]); } keys.KeyW = false;
      return { maxY, own: __own(), up: __up(), at: __loc(), tr, log: W1.inst.vox.log.slice(-4) }; })()`);
    /* 3 ROUND THE EDGE onto an UNDERSIDE: the high bar's top west of its gap (x 84), run east off its end (x 88) -> down its end face -> its underside */
    R.under = await ev(`(async () => { await __put(83, 48, -68, Math.PI / 2); const tr = []; let underF = 0; for (let f = 0; f < 30 * 6; f++) { keys.KeyW = true; await __fr(1); const u = __up(); if (u[1] < -.9 && player.grounded) underF++; if (f % 15 === 0) tr.push([f, __own(), __loc(), u, player.grounded]); if (underF > 20) break; } keys.KeyW = false;
      await __fr(10); return { underF, own: __own(), up: __up(), at: __loc(), grounded: player.grounded, tr }; })()`);
    await ev(`(async () => { const p = player.pos.clone(); JAX.camHook = cam => { cam.up.set(0, 1, 0); cam.position.set(p.x + 3, p.y - 6, p.z + 18); cam.lookAt(p.x, p.y - 1, p.z); }; await __fr(4); return 1; })()`);
    await shot('vox_underside'); await ev('(JAX.camHook = null, 1)'); R.perf_under = await ev('({ draws: __dr.calls, tris: __dr.tris })');
    /* 4 FACE SWITCH: on a4's top (y 32) under the bar (x 100): a double jump straight up -> the bar's underside (y 40) takes her */
    R.faceSwitch = await ev(`(async () => { await __put(100, 32, -68, Math.PI / 2); await __fr(8); const own0 = __own(); __jump(); await __fr(11); __jump(); const tr = []; let shotF = -1;
      const O = W1.inst.O; JAX.camHook = cam => { cam.up.set(0, 1, 0); cam.position.set(O[0] + 94, O[1] + 34, O[2] - 44); cam.lookAt(O[0] + 102, O[1] + 36, O[2] - 68); };
      for (let f = 0; f < 15; f++) { await __fr(1); if (f % 6 === 0) tr.push([f, __own(), __loc(), __up(), player.grounded]); } window.__fsTr = tr; return 1; })()`);
    await shot('vox_faceswitch');
    R.faceSwitch = await ev(`(async () => { const tr = window.__fsTr, own0 = tr[0][1]; for (let f = 15; f < 30 * 3; f++) { await __fr(1); if (f % 6 === 0) tr.push([f, __own(), __loc(), __up(), player.grounded]); }
      return { own0, own: __own(), up: __up(), at: __loc(), grounded: player.grounded, tr, log: W1.inst.vox.log.slice(-3) }; })()`);
    await shot('vox_faceswitch_after'); await ev('(JAX.camHook = null, 1)');
    /* 5 OFF: a beam's top onto a plaza (a1's north end -> the hub) -> the flat world takes her back */
    R.off = await ev(`(async () => { await __put(-4, 0, -100, 0); await __fr(6); const own0 = __own(); for (let f = 0; f < 30 * 3; f++) { keys.KeyW = true; await __fr(1); } keys.KeyW = false; await __fr(10); return { own0, own: __own(), kind: GF.kind, at: __loc() }; })()`);
    /* 6 FALL: off a1's west side -> the world takes her, she falls -> the watched fall -> the respawn (checkpoint HUB) */
    R.fall = await ev(`(async () => { W1.ckpt = 'HUB'; await __put(-6.5, 0, -130, -Math.PI / 2); let f = 0; const tr = []; for (; f < 30 * 14 && !W1.die; f++) { keys.KeyW = f < 45; if (f === 2) __jump(); if (f === 13) __jump(); await __fr(1); if (f % 15 === 0) tr.push([f, __own(), GF.kind, __loc()]); } keys.KeyW = false; return { died: !!W1.die, s: +(f / 30).toFixed(1), at: __loc(), tr }; })()`);
    await ev('__fr(30)'); await shot('vox_fall');
    R.respawn = await ev(`(async () => { let f = 0; while (W1.die && f < 30 * 5) { await __fr(1); f++; } await __fr(5); return { at: __loc(), ckpt: W1.ckpt, own: __own(), log: W1.fallLog }; })()`);
    R.perf_pad = await ev(`(async () => { await __put(-4, 0, -200, 0); await __fr(30); return { draws: __dr.calls, tris: __dr.tris, programs: renderer.info.programs.length }; })()`); await shot('vox_pad');
    R.err = await ev('W1.err'); R.pieces = await ev('W1.inst.P && W1.inst.P.log');
  } finally { await b.close(); srv.kill(); writeFileSync(join(OUT, 'w1vox.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); } })().catch(e => { console.error('w1vox:', e.message); srv.kill(); process.exit(1); });
