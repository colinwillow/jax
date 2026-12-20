// tools/w1arch.mjs -- `node tools/w1arch.mjs [outdir]`: WORLD 1 ARCHIPELAGO, headless (?sb=world1, 390 x 844 at 2x). Plays EVERY ROUTE LINK of the platform table
// (docs/WORLD1_ARCHIPELAGO.md) with one driver: run at the next platform, JUMP when the ground ahead drops away (+ a second jump for a double, the jetpack held for
// the jet gap, a jump at the face for the wall run), wait for a mover's pose before boarding; a link passes when she stands on the next platform. Then: the
// MOVERS carry her (slider x, lift y, rotator turn), a FALL (DEATH: the watched fall, the respawn on the checkpoint), a SECRET catch. Frames: the establishing
// shot (the drop), her on a mover, the fall. Writes <outdir>/w1arch.json + PNGs (default images/world1/archi/).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || join(ROOT, 'images/world1/archi'), PORT = 7200 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
const LIB = `(() => { JAX.dt = 1 / 30; const S = W1.inst, A = S.T.arch, P = player, O = S.O;
  const r0 = renderer.render.bind(renderer); window.__dr = {}; renderer.render = function (sc, cam) { const o = r0(sc, cam); if (sc === scene) { __dr.calls = renderer.info.render.calls; __dr.tris = renderer.info.render.triangles; } return o; };
  const fr = () => new Promise(r => requestAnimationFrame(() => r())); window.__fr = async n => { for (let i = 0; i < n; i++) await fr(); };
  const pl = id => { const p = A.P.find(q => q[0] === id); if (p) return { x: p[2], z: p[3], w: p[4], d: p[5], y: p[6] }; if (id === 'START') return { x: -114, z: -275, w: 26, d: 26, y: 0 }; if (id === 'EXIT') return { x: 215, z: 285, w: 26, d: 26, y: 0 }; return null; };
  const mv = id => S.movers.find(V => V.id === id), loc = () => [+(P.pos.x - O[0]).toFixed(1), +(P.pos.y - O[1]).toFixed(1), +(P.pos.z - O[2]).toFixed(1)];
  const onP = (id, tol = .7) => { const q = pl(id), V = mv(id); let x = q.x, z = q.z, y = q.y; if (V) { x = V.pose.x - O[0]; z = V.pose.z - O[2]; y = V.pose.y - O[1]; }
    return P.grounded && Math.abs(P.pos.y - O[1] - y) < tol && Math.abs(P.pos.x - O[0] - x) < q.w / 2 + .5 && Math.abs(P.pos.z - O[2] - z) < (V && V.M.kind === 'rot' ? q.d / 2 + 2 : q.d / 2 + .5); };
  if (!window.__sprP) { const _sh = sprintHeld; sprintHeld = (Q, w) => window.__spr ? (Q.grounded && w.length() > .3) : _sh(Q, w); window.__sprP = 1; }
  window.__put = (x, y, z, yaw) => { P.pos.set(O[0] + x, O[1] + y + .05, O[2] + z); P.vel.set(0, 0, 0); P.yaw = camYaw = yaw; P.grounded = true; W1.lastG = P.pos.clone(); };
  /* one LINK: from a spot on 'from' (back from its edge toward 'to'), run at 'to'; how = jump | double | wallrun | jet | walk; wait() = board when true */
  window.__link = async (from, to, how, o = {}) => { const a = pl(from), b = pl(to); let ax = a.x, az = a.z, ay = a.y; const Va = mv(from); if (Va) { ax = Va.pose.x - O[0]; az = Va.pose.z - O[2]; ay = Va.pose.y - O[1]; }
    let tx = o.tx ?? b.x, tz = o.tz ?? b.z; const dx = tx - ax, dz = tz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const half = Math.abs(ux) > Math.abs(uz) ? a.w / 2 : a.d / 2, back = o.back ?? Math.min(half - 1, 7);
    if (!o.stay) __put(ax + ux * (half - back), ay, az + uz * (half - back), Math.atan2(ux, uz)); await __fr(3);
    let f = 0, j = 0, jf = -99, t0 = clock; if (o.wait) { while (f < 30 * 20 && !o.wait()) { await fr(); f++; } }
    window.__spr = !!o.sprint || how === 'double' || how === 'wallrun' || how === 'jet';
    for (; f < 30 * 25; f++) { const ddx = O[0] + tx - P.pos.x, ddz = O[2] + tz - P.pos.z; if (!(o.noSteer && j)) P.yaw = camYaw = Math.atan2(ddx, ddz); keys.KeyW = !(o.stopNear && Math.hypot(ddx, ddz) < 1.5);
      const ah = new THREE.Vector3(P.pos.x + Math.sin(P.yaw) * 1.0, P.pos.y + 1, P.pos.z + Math.cos(P.yaw) * 1.0);
      const drop = P.grounded && floorBelow(ah.x, ah.z, P.pos.y + .6) < P.pos.y - .6, wall = P.grounded && solidAt(new THREE.Vector3(P.pos.x + Math.sin(P.yaw) * 1.1, P.pos.y + 1.2, P.pos.z + Math.cos(P.yaw) * 1.1));
      if (j === 0 && how !== 'walk' && ((how === 'wallrun' && wall) || (how !== 'wallrun' && drop))) { input.jump = true; input.jumpSide = 'K'; j = 1; jf = f; if (how === 'jet') JET.fuel = JET.max; }
      if (j === 1 && how === 'double' && f === jf + 11) { input.jump = true; input.jumpSide = 'K'; j = 2; }
      keys.Space = how === 'jet' && j >= 1 && f > jf + 8 && (Math.abs(P.pos.x - O[0] - b.x) > b.w / 2 - 3 || Math.abs(P.pos.z - O[2] - b.z) > b.d / 2 - 3) && P.pos.y - O[1] < b.y + 12;
      await fr(); if (f > 4 && onP(to)) { keys.KeyW = false; keys.Space = false; await __fr(4); break; } if (P.pos.y - O[1] < Math.min(ay, b.y) - 8) break; }
    keys.KeyW = false; keys.Space = false; window.__spr = false; const ok = onP(to);
    const r = { link: from + '->' + to, how, ok, s: +(clock - t0).toFixed(1), end: loc() }; (window.__L = window.__L || []).push(r); if (!ok) { W1.die = null; DBG.camHook = null; } return r; };
  return { movers: S.movers.map(V => V.id), err: W1.err, pieces: S.P && S.P.log }; })()`;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const R = { errors: [] };
  try { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => R.errors.push(e.message.slice(0, 160)));
    await c.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.spkc', '0'); } catch (e) {} });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=world1&go=1&noacct`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1 && JAX.w1.inst && JAX.w1.inst.movers)).catch(() => false)) break; await W(1000); }
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v ?? null)), s).then(JSON.parse);
    const shot = async n => { await p.screenshot({ path: join(OUT, n + '.png') }); (R.frames = R.frames || []).push(n); };
    R.setup = await ev(LIB);
    R.drop = await ev(`(async () => { let i = 0; for (; i < 30 * 30; i++) { await __fr(1); if (player.grounded && !CONSD.ph && i > 10) break; } return +(i / 30).toFixed(1); })()`);
    /* ESTABLISHING: the archipelago from off its south-west corner, low, so the drop shows under the platforms */
    await ev(`(async () => { const O = W1.inst.O; W1.cullOn = false; W1.fogFar = 1400; W1.fogNear = 300; camera.far = 1600; camera.updateProjectionMatrix(); JAX.camHook = cam => { cam.position.set(O[0] - 260, O[1] + 70, O[2] - 380); cam.lookAt(O[0] - 20, O[1] - 25, O[2] - 20); }; await __fr(20); return 1; })()`);
    await shot('arch_establish'); R.perf_establish = await ev('({ draws: __dr.calls, tris: __dr.tris })');
    await ev(`(async () => { JAX.camHook = null; W1.cullOn = true; W1.fogFar = 560; W1.fogNear = 140; camera.far = 700; camera.updateProjectionMatrix(); await __fr(5); return 1; })()`);
    /* THE ROUTE, link by link */
    const links = [['P1', 'S1', 'jump'], ['S1', 'S2', 'jump'], ['S2', 'S3', 'double'], ['S3', 'P2', 'wallrun', { back: 4 }],
      ['P2', 'M1', 'jump', { wait: "() => mv('M1').pose.x - W1.inst.O[0] < -71.5" }], ['M1', 'I1', 'jump', { stay: 1, wait: "() => mv('M1').pose.x - W1.inst.O[0] > -53" }],
      ['I1', 'R1', 'walk', { wait: "() => Math.abs(Math.sin(mv('R1').pose.a)) < .12", tz: -80, stopNear: 1 }], ['R1', 'S4', 'jump', { stay: 1, wait: "() => Math.abs(Math.sin(mv('R1').pose.a)) < .1" }],
      ['S4', 'P3', 'double'], ['P3', 'P4', 'jet', { back: 4 }], ['P4', 'L2', 'walk', { wait: "() => mv('L2').pose.y - W1.inst.O[1] < 6.3", stopNear: 1 }],
      ['L2', 'P5', 'double', { stay: 1, wait: "() => mv('L2').pose.y - W1.inst.O[1] > 25.7" }], ['P6', 'M3', 'jump', { wait: "() => mv('M3').pose.x - W1.inst.O[0] < 131", tx: 130, tz: 200 }],
      ['M3', 'P7', 'jump', { stay: 1, wait: "() => mv('M3').pose.x - W1.inst.O[0] > 189" }]];
    R.links = [];
    for (const [a, bb, how, o] of links) { const os = o ? '{ ' + Object.entries(o).map(([k, v]) => k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v))).join(', ') + ' }' : '{}';
      const r = await ev(`(async () => { const mv = id => W1.inst.movers.find(V => V.id === id); return await __link('${a}', '${bb}', '${how}', ${os}); })()`); R.links.push(r);
      if (a === 'P2' && bb === 'M1') { await ev('__fr(20)'); await shot('arch_on_slider'); } }
    /* the MOVERS carry her (put on each, measure the ride) */
    R.carry = await ev(`(async () => { const out = {}, S = W1.inst, O = S.O; for (const id of ['M1', 'L2', 'R1']) { const V = S.movers.find(V => V.id === id); player.pos.set(V.pose.x + (id === 'R1' ? Math.sin(V.pose.a) * 8 : 0), V.pose.y + .05, V.pose.z + (id === 'R1' ? Math.cos(V.pose.a) * 8 : 0)); player.vel.set(0, 0, 0); player.grounded = true; await __fr(6);
        const p0 = player.pos.clone(), v0 = Object.assign({}, V.pose); await __fr(60); const on = Math.abs(player.pos.y - V.pose.y) < .5; out[id] = { moved: +player.pos.distanceTo(p0).toFixed(1), moverMoved: +Math.hypot(V.pose.x - v0.x, V.pose.y - v0.y, V.pose.z - v0.z, (V.pose.a - v0.a) * 8).toFixed(1), stillOn: on }; } return out; })()`);
    /* a FALL (off P2's west edge: nothing below) -> the watched fall -> the respawn at the checkpoint */
    R.fall = await ev(`(async () => { W1.ckpt = 'P2'; __put(-147, 9, -101, -Math.PI / 2); let f = 0; for (; f < 30 * 8 && !W1.die; f++) { keys.KeyW = true; await __fr(1); } keys.KeyW = false; return { died: !!W1.die, f }; })()`);
    await ev('__fr(32)'); await shot('arch_fall_watch');
    R.respawn = await ev(`(async () => { let f = 0; while (W1.die && f < 30 * 5) { await __fr(1); f++; } await __fr(5); const S = W1.inst; return { at: [+(player.pos.x - S.O[0]).toFixed(1), +(player.pos.y - S.O[1]).toFixed(1), +(player.pos.z - S.O[2]).toFixed(1)], ckpt: W1.ckpt, log: W1.fallLog }; })()`);
    /* a SECRET catch: off P2's east edge near its SE corner -> SEC1 below */
    R.secret = await ev(`(async () => { __put(-82, 9, -134, Math.PI / 2); let f = 0; for (; f < 30 * 6; f++) { keys.KeyW = f < 20; await __fr(1); if (f > 20 && player.grounded) break; } keys.KeyW = false; const S = W1.inst; return { landedY: +(player.pos.y - S.O[1]).toFixed(1), at: [+(player.pos.x - S.O[0]).toFixed(1), +(player.pos.z - S.O[2]).toFixed(1)], died: !!W1.die }; })()`);
    await ev('__fr(10)'); await shot('arch_secret');
    R.perf_pad = await ev(`(async () => { __put(-114, 0, -275, 0); await __fr(30); return { draws: __dr.calls, tris: __dr.tris, programs: renderer.info.programs.length }; })()`); await shot('arch_pad');
    R.ckptLog = await ev('W1.ckptLog'); R.err = await ev('W1.err');
  } finally { await b.close(); srv.kill(); writeFileSync(join(OUT, 'w1arch.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R)); } })().catch(e => { console.error('w1arch:', e.message); srv.kill(); process.exit(1); });
