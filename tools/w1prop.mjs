// tools/w1prop.mjs -- `node tools/w1prop.mjs [outdir]`: WORLD 1 PROPELLER, headless (?sb=world1&w1layout=PROPELLER, 390 x 844 at 2x). docs/WORLD1_PROPELLER.md.
// Checks: the pieces build; each blade's generator (its needs: purple fight1 + the seal blown by a blast, green's cell, orange's sphere beat, yellow's beat +
// its 3 plates incl. the UNDERSIDE one) -> its beam; 4 / 4 -> the hub launcher goes live; a purple CHANNEL walked into the hub cube (the cube takes her);
// the green FLIP DOOR (a slam on the front face: through the slab, her up flips, out on the far face, the door repaired); the hub launch to the final deck; a FALL.
// Frames: wide (the sketch's angle), the flip mid-pass, after it, 4/4 (all beams), the final deck. Writes <outdir>/w1prop.json + PNGs (default images/world1/prop/run/).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || join(ROOT, 'images/world1/prop/run'), PORT = 7400 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
const LIB = `(() => { JAX.dt = 1 / 30; const S = W1.inst, P = player, O = S.O;
  const r0 = renderer.render.bind(renderer); window.__dr = {}; renderer.render = function (sc, cam) { const o = r0(sc, cam); if (sc === scene) { __dr.calls = renderer.info.render.calls; __dr.tris = renderer.info.render.triangles; } return o; };
  const fr = () => new Promise(r => requestAnimationFrame(() => r())); window.__fr = async n => { for (let i = 0; i < n; i++) await fr(); };
  window.__loc = () => [+(P.pos.x - O[0]).toFixed(1), +(P.pos.y - O[1]).toFixed(1), +(P.pos.z - O[2]).toFixed(1)];
  window.__up = () => { const u = new THREE.Vector3(0, 1, 0).applyQuaternion(GF.Qd); return [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)]; };
  window.__own = () => { const o = GF.orb && GF.orb.own; if (o === 'world' || o == null) return 'world'; const B = GF.orb.bodies[o]; return B.arm || (S.P.cube && B === S.P.cube.body ? 'HUBCUBE' : S.P.sphere && B === S.P.sphere.body ? 'SPHERE' : 'body' + o); };
  window.__reset = () => { try { if (GF.orb && GF.kind !== 'flat') { if (GF.orb.own !== 'world') orbTake('world', P); orbFlat(true); } } catch (e) {} W1.die = null; DBG.camHook = null; keys.KeyW = false; keys.Space = false; };
  window.__put = async (x, y, z, yaw, body) => { __reset(); await __fr(2); P.pos.set(O[0] + x, O[1] + y + .05, O[2] + z); P.vel.set(0, 0, 0); P.yaw = camYaw = yaw; P.grounded = true; W1.lastG = P.pos.clone();
    if (body) { const v = S.vox.byArm[body]; orbTake(v.k, P); } await __fr(3); };
  window.__jump = () => { input.jump = true; input.jumpSide = 'K'; };
  const L = typeof LCH !== 'undefined' ? LCH.list.map(L => ({ id: L.id, live: L.live })) : null;
  return { err: W1.err, pieces: S.P && S.P.log, bodies: S.vox && S.vox.bodies.length, orb: GF.orb && GF.orb.bodies.length, layout: W1.layout, launchers: L, hubL: !!(S.prop && S.prop.hubL), hubLive: S.prop && S.prop.hubL && S.prop.hubL.live }; })()`;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const R = { errors: [] };
  try { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => R.errors.push(e.message.slice(0, 200)));
    await c.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.spkc', '0'); localStorage.setItem('jax.w1story', 'OFF'); } catch (e) {} });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=world1&w1layout=PROP&go=1&noacct`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1 && JAX.w1.inst && JAX.w1.inst.prop)).catch(() => false)) break; await W(1000); }
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v ?? null)), s).then(JSON.parse);
    const hud = on => p.evaluate(on => { for (const e of document.querySelectorAll('body > div, body > button, body > img, body > svg, body > span')) e.style.visibility = on ? '' : 'hidden'; }, on);
    const shot = async n => { await hud(false); await p.screenshot({ path: join(OUT, n + '.png') }); await hud(true); (R.frames = R.frames || []).push(n); };
    const wide = `(async () => { const O = W1.inst.O; W1.cullOn = false; W1.fogFar = 1600; W1.fogNear = 500; camera.far = 2400; camera.updateProjectionMatrix(); JAX.camHook = cam => { cam.up.set(0, 1, 0); cam.position.set(O[0] - 400, O[1] + 300, O[2] - 430); cam.lookAt(O[0] + 10, O[1] + 70, O[2] + 10); }; await __fr(20); return 1; })()`;
    const unwide = `(async () => { JAX.camHook = null; W1.cullOn = true; W1.fogFar = 560; W1.fogNear = 140; camera.far = 700; camera.updateProjectionMatrix(); await __fr(5); return 1; })()`;
    R.setup = await ev(LIB);
    await ev(wide); await shot('prop_wide'); R.perf_wide = await ev('({ draws: __dr.calls, tris: __dr.tris })'); await ev(unwide);
    /* 1 PURPLE: before fight1 + the seal the generator is not ready; then fight1's beat + a grenade blast at the seal -> ready -> touch -> lit */
    R.purple = await ev(`(async () => { const S = W1.inst, V = S.T.prop, g = S.prop.gens.purple; await __put(18, 63, -58, 0); await __fr(10); const before = { ready: g.ready, on: g.on };
      secBeat(S, 'fight1'); const sc = S.prop.sealC.clone(); explode(sc, 3); await __fr(4); const seal = S.prop.seal; await __put(18, 63, -52, 0); await __fr(10);
      return { before, seal, ready: g.ready, on: g.on, lit: S.prop.lit, own: __own() }; })()`);
    /* 2 the purple CHANNEL into the HUB: from the channel's top, run +z into the cube's -z face -> the cube takes her */
    R.channel = await ev(`(async () => { await __put(18, 63, -31, 0, 'ch_purple'); const tr = []; for (let f = 0; f < 30 * 6; f++) { keys.KeyW = true; await __fr(1); if (f % 15 === 0) tr.push([f, __own(), __loc(), __up()]); } keys.KeyW = false;
      return { own: __own(), up: __up(), at: __loc(), tr, log: W1.inst.vox.log.slice(-4) }; })()`);
    /* 3 the GREEN FLIP DOOR: on the front face over the door (owned by green), jump, slam -> through the slab -> the far face */
    R.flip = await ev(`(async () => { const S = W1.inst; await __put(-80, 60, -21.05, 0, 'green'); await __fr(30); const own0 = __own(), up0 = __up(), at0 = __loc(); __jump(); await __fr(9); input.slam = true;
      const tr = []; window.__flipShot = 0; for (let f = 0; f < 30 * 4; f++) { await __fr(1); const l = __loc(); if (f % 3 === 0 || S.prop.door !== 'shut') tr.push([f, __own(), l, __up(), player.grounded, S.prop.door]); if (!window.__flipShot && S.prop.door === 'open') { window.__flipShot = f; break; } }
      window.__flipTr = tr; return { own0, up0, at0, door: S.prop.door, f: window.__flipShot }; })()`);
    await ev(`(async () => { const O = W1.inst.O; JAX.camHook = cam => { cam.up.set(0, 1, 0); cam.position.set(O[0] - 52, O[1] + 66, O[2] - 18); cam.lookAt(O[0] - 80, O[1] + 60, O[2] - 18); }; await __fr(1); return 1; })()`);
    await shot('prop_flip_pass');
    R.flip2 = await ev(`(async () => { const S = W1.inst, tr = window.__flipTr; for (let f = 0; f < 30 * 4; f++) { await __fr(1); if (f % 3 === 0) tr.push(['b' + f, __own(), __loc(), __up(), player.grounded, S.prop.door]); }
      return { own: __own(), up: __up(), at: __loc(), grounded: player.grounded, door: S.prop.door, flips: S.prop.flips, log: S.prop.log.slice(-4), ups: tr.slice(0, 12).map(r => r[3]), tr: tr.slice(0, 40) }; })()`);
    await shot('prop_flip_after'); await ev('(JAX.camHook = null, 1)');
    /* 3b BACK through the door from the far face, the turn set to ROLL (the compare switch) */
    R.flipBack = await ev(`(async () => { const S = W1.inst; W1.flipTurn = 'ROLL'; await __put(-80, 60, -14.95, Math.PI, 'green'); await __fr(30); const up0 = __up(); __jump(); await __fr(9); input.slam = true; const ups = [];
      for (let f = 0; f < 30 * 4; f++) { await __fr(1); if (f % 3 === 0 && ups.length < 14) ups.push(__up()); } W1.flipTurn = 'PITCH';
      return { up0, own: __own(), up: __up(), at: __loc(), grounded: player.grounded, door: S.prop.door, flips: S.prop.flips, ups, log: S.prop.log.slice(-3) }; })()`);
    /* 4 the other generators: green's cell, orange's sphere beat, yellow's beat + its 3 plates (one on the UNDERSIDE) */
    R.gens = await ev(`(async () => { const S = W1.inst, V = S.T.prop, out = {}; const touch = async (x, y, z) => { await __put(x, y, z, 0); await __fr(6); };
      const c = V.cell; await touch(c[0], c[1], c[2] + 1); await touch(-62, 60, -22.5); out.green = S.prop.gens.green.on;
      secBeat(S, 'sphere'); await touch(-13.5, 60, 42); out.orange = S.prop.gens.orange.on;
      secBeat(S, 'yellow'); for (const q of V.plates) await touch(q[0], q[1] + q[4], q[2]); out.plates = S.prop.plates.slice(); await touch(52, 63, 18); out.yellow = S.prop.gens.yellow.on;
      out.lit = S.prop.lit; out.hubLive = S.prop.hubL && S.prop.hubL.live; out.beats = [...S.done]; out.log = S.prop.log.slice(-8); return out; })()`);
    await ev(wide); await shot('prop_4of4'); await ev(unwide);
    /* 5 the HUB LAUNCH: onto the cube's top socket -> the final deck */
    R.launch = await ev(`(async () => { const S = W1.inst, L = S.prop.hubL; if (!L) return { none: 1 }; __reset(); await __fr(2); player.pos.copy(L.p).addScaledVector(L.up, .3); player.vel.set(0, 0, 0); player.grounded = true; let f = 0, fired = false, maxY = 0;
      const tr = []; for (; f < 30 * 12; f++) { await __fr(1); if (LCH.F) fired = true; maxY = Math.max(maxY, __loc()[1]); if (f % 6 === 0) tr.push([f, LCH.F && LCH.F.ph, __own(), __loc(), player.grounded]); if (fired && !LCH.F && player.grounded) break; } return { fired, f, maxY, at: __loc(), own: __own(), grounded: player.grounded, to: L.to && L.to.p && L.to.p.toArray().map(v => +v.toFixed(1)), tr }; })()`);
    await ev('__fr(20)'); await shot('prop_final');
    /* 6 a FALL off purple's west edge -> the watched fall -> the checkpoint */
    R.fall = await ev(`(async () => { W1.ckpt = 'PURPLE'; await __put(-13, 63, -64, -Math.PI / 2, 'purple'); let f = 0; for (; f < 30 * 14 && !W1.die; f++) { keys.KeyW = false; if (f === 1) { player.vel.set(-24, 12, 0); player.grounded = false; } await __fr(1); } keys.KeyW = false; return { died: !!W1.die, s: +(f / 30).toFixed(1), at: __loc() }; })()`);
    await ev('__fr(30)'); R.respawn = await ev(`(async () => { let f = 0; while (W1.die && f < 30 * 5) { await __fr(1); f++; } await __fr(5); return { at: __loc(), ckpt: W1.ckpt, own: __own() }; })()`);
    R.perf_pad = await ev(`(async () => { await __put(18, 63, -110, 0); await __fr(30); return { draws: __dr.calls, tris: __dr.tris, programs: renderer.info.programs.length }; })()`); await shot('prop_pad');
    R.net = await ev(`(() => { const S = W1.inst; let t = 0; for (const m of S.cells) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; return { meshes: S.cells.length + S.prop.g.children.length, tris: t | 0 }; })()`);
    R.err = await ev('W1.err'); R.pieces = await ev('W1.inst.P && W1.inst.P.log');
  } finally { await b.close(); srv.kill(); writeFileSync(join(OUT, 'w1prop.json'), JSON.stringify(R, null, 1)); } })().catch(e => { console.error('w1prop:', e.message); srv.kill(); process.exit(1); });
