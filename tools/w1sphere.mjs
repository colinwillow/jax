// tools/w1sphere.mjs -- `node tools/w1sphere.mjs [--frames-only] [--tag=b2281]`: WORLD 1 PIECE 3 (the gravity sphere, src/12s_w1sphere.js) measured headless.
// Boots ?sb=w1sphere (the city below, enemies off, her on the ball's landing spot), steps at 1/30 s (his phone's FRAME CAP) and drives her with the keyboard
// state: LAND (the touch capture), RUN the route to the node (time, owner changes, height above the skin), a JUMP and a DOUBLE JUMP on it (does it hold her),
// a ROOF (stands on a building box in her frame), the ARC IN (a pad flight captured by its pull: where), FALL OFF (jetpack off the underside: the world
// takes her, the drop, impact speed, health). Frames (game view + an outside view of the ball, day + night) to images/feedback/w1sphere_<tag>_*.jpg.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7700 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const tag = ((process.argv.find(a => a.startsWith('--tag=')) || '').split('=')[1]) || 'test', framesOnly = process.argv.includes('--frames-only');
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
  try { const c = await b.newContext({ viewport: { width: 640, height: 360 } }), p = await c.newPage(); const errs = [];
    p.on('pageerror', e => { errs.push(e.message.slice(0, 200)); console.error('pageerror', e.message.slice(0, 200)); });
    p.on('console', m => { const t = m.text(); if (/w1sphere|TELEPORT/.test(t)) console.error('console:', t.slice(0, 240)); });
    await p.route(/src\/12s_w1sphere\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1sphere&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1s && JAX.w1s.W1S.built)).catch(() => false)) break; await W(1000); }
    console.error('w1sphere: in play after', Math.round((Date.now() - t0) / 1000), 's');
    const ev = s => p.evaluate(s => window.__ev(s), s), evA = s => p.evaluate(s => window.__ev(s).then(v => JSON.stringify(v)), s).then(JSON.parse);
    console.log(JSON.stringify({ build: await ev('BUILD'), lib: await ev(LIB), stat: await ev('JAX.w1s.W1S.list[0].stat'), boxes: await ev('JAX.w1s.W1S.list[0].boxes.length'), plants: await ev('JAX.w1s.W1S.list[0].plantN') }));
    await p.addStyleTag({ content: '#fpschip, #spkc, #treschip { display: none !important; }' });
    const save = (name, u) => { const f = `images/feedback/w1sphere_${tag}_${name}.jpg`; writeFileSync(join(ROOT, f), Buffer.from(u.split(',')[1], 'base64')); console.error('frame', f); };
    const frames = async mode => { await ev(`TIME.mode = '${mode}'; 'ok'`); await evA(`(async () => { JAX.w1s.put('land'); __w.clear(); await __w.run(90); return 1; })()`);
      await p.waitForTimeout(400); save(mode.toLowerCase() + '_play', 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 85 })).toString('base64'));
      save(mode.toLowerCase() + '_out', await ev(`__w.shot(__w.I.c.clone().add(new THREE.Vector3(-70, 45, -95)), __w.I.c)`));
      save(mode.toLowerCase() + '_node', await ev(`__w.shot(__w.I.nodeP.clone().addScaledVector(__w.I.nodeN, 7).addScaledVector(__w.I.A, 5).addScaledVector(__w.I.B, 12), __w.I.nodeP, __w.I.nodeN)`));
      await evA(`(async () => { JAX.w1s.put('node'); __w.clear(); await __w.run(75); __w.face(__w.I.B); await __w.run(3); return 1; })()`); await p.waitForTimeout(400);
      save(mode.toLowerCase() + '_underside_play', 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 85 })).toString('base64')); };
    await frames('DAY'); await frames('NIGHT'); await ev(`TIME.mode = 'DAY'; 'ok'`);
    if (!framesOnly) {
      const R = {};
      R.land = await evA(`(async () => { JAX.w1s.reset(); JAX.w1s.put('land'); __w.clear(); const tr = await __w.run(60); return { captureFrame: tr.findIndex(s => s.own === 'S'), groundedFrame: tr.findIndex(s => s.g && s.own === 'S'), end: tr[tr.length - 1] }; })()`);
      // RUN THE ROUTE: face along it (the great circle land -> node), hold W until the node lights (or 30 s)
      R.route = await evA(`(async () => { JAX.w1s.reset(); JAX.w1s.put('land'); __w.clear(); await __w.run(45); const I = __w.I; __w.face(I.B); const sw0 = GF.orb.switches || 0, tw0 = JAX.w1s.W1S.twistN, tp0 = GF.tpN;
        const tr = await __w.run(30 * 30, () => { keys.KeyW = true; }); const L = tr.findIndex(s => s.lit); __w.clear();
        return { litAfterS: L < 0 ? null : +(L / 30).toFixed(1), owners: [...new Set(tr.map(s => s.own))], skinMax: Math.max(...tr.map(s => s.skin)), airFrames: tr.filter(s => !s.g).length, switches: (GF.orb.switches || 0) - sw0, twists: JAX.w1s.W1S.twistN - tw0, teleports: GF.tpN - tp0 }; })()`);
      R.jumps = await evA(`(async () => { JAX.w1s.put('land'); __w.clear(); await __w.run(45); const o = {}; for (const dj of [0, 12]) { let pk = 0; const tr = await __w.run(75, (i) => { if (i === 0 || (dj && i === dj)) { input.jump = true; input.jumpSide = 'K'; } });
        for (const s of tr) pk = Math.max(pk, s.skin); o[dj ? 'double' : 'single'] = { peakSkin: pk, owners: [...new Set(tr.map(s => s.own))], endSkin: tr[tr.length - 1].skin }; await __w.run(15); } return o; })()`);
      // ROOFS: drop her onto two buildings near the landing (one tier 4 m + slab, two tiers to 9.65 m): does she stand on the box top in her frame
      R.roofs = await evA(`(async () => { const I = __w.I, o = {}; for (const [s, t, h] of [[14, 9, 4.35], [22, -10, 9.65]]) { JAX.w1s.put('land'); __w.clear(); await __w.run(30); const n = I.dirAt(s, t); player.pos.copy(I.c).addScaledVector(n, I.R + h + 2.5); player.vel.set(0, 0, 0); player.grounded = false;
        const tr = await __w.run(50); const e = tr[tr.length - 1]; o['s' + s] = { roofTop: h, standSkin: e.skin, grounded: e.g, owner: e.own }; } return o; })()`);
      // A WALL RUN up a building face from the route (run at it, jump 1.4 m out)
      R.wallrun = await evA(`(async () => { const I = __w.I; JAX.w1s.put('land'); __w.clear(); await __w.run(30); player.pos.copy(I.c).addScaledVector(I.dirAt(22, 1), I.R + .3); player.vel.set(0, 0, 0); await __w.run(30); __w.face(I.A.clone().negate()); let jumped = false, wrF = 0;
        const tr = await __w.run(90, (i, P) => { keys.KeyW = true; const t = P.pos.clone().sub(I.c).dot(I.A); if (!jumped && t < -4.6) { jumped = true; input.jump = true; input.jumpSide = 'K'; } if (P.wr) wrF++; }); __w.clear(); return { peakSkin: Math.max(...tr.map(s => s.skin)), wallRunFrames: wrF, owners: [...new Set(tr.map(s => s.own))] }; })()`);
      // OFF THE ROUTE (a diagonal run): how far her frame's yaw drifts from the buildings' rule, how many invisible twists put it back
      R.diagonal = await evA(`(async () => { const I = __w.I; JAX.w1s.put('land'); __w.clear(); await __w.run(40); __w.face(I.B.clone().add(I.A).normalize()); const tw0 = JAX.w1s.W1S.twistN, tp0 = GF.tpN; let mis = 0;
        const tr = await __w.run(30 * 9, () => { keys.KeyW = true; const z = new THREE.Vector3(0, 0, 1).applyQuaternion(GF.Qd), u = new THREE.Vector3(0, 1, 0).applyQuaternion(GF.Qd), w = I.A.clone().addScaledVector(u, -I.A.dot(u)).normalize(); mis = Math.max(mis, z.angleTo(w) * 57.3); });
        __w.clear(); return { twists: JAX.w1s.W1S.twistN - tw0, maxYawOffDeg: +mis.toFixed(1), teleports: GF.tpN - tp0, owners: [...new Set(tr.map(s => s.own))] }; })()`);
      R.arc = await evA(`(async () => { JAX.w1s.put('arc'); __w.clear(); const tp0 = GF.tpN; const tr = await __w.run(150); const f = tr.findIndex(s => s.own === 'S'), g = tr.findIndex((s, i) => f >= 0 && i > f && s.g); return { captureAtSkin: f >= 0 ? tr[f].skin : null, captureS: +(f / 30).toFixed(2), landS: g >= 0 ? +(g / 30).toFixed(2) : null, teleports: GF.tpN - tp0, end: tr[tr.length - 1] }; })()`);
      // PIECE 4's LAUNCHERS (when 12s_w1launch is loaded): the cube-pad stand-in -> the landing (captured? stays?), and the return launcher on the socket -> the tower roof
      R.launchIn = await evA(`(async () => { if (!JAX.w1s.W1S.padAt) return 'no launcher part'; const P = player; JAX.w1s.put('land'); await __w.run(20); if (GF.orb.own !== 'world') { orbTake('world', P); orbFlat(true); }
        P.pos.copy(JAX.w1s.W1S.padAt).add(new THREE.Vector3(0, .05, 0)); P.vel.set(0, 0, 0); P.grounded = true; __w.clear(); const tr = await __w.run(30 * 9); const c = tr.findIndex(s => s.own === 'S'), g = tr.findIndex(s => s.own === 'S' && s.g);
        return { why: LCH.last && LCH.last.why, vEnd: LCH.last && LCH.last.vEnd, capturedS: +(c / 30).toFixed(2), landedS: +(g / 30).toFixed(2), heldTo9s: tr.slice(g).every(s => s.own === 'S'), end: tr[tr.length - 1] }; })()`);
      R.launchRet = await evA(`(async () => { if (!JAX.w1s.W1S.lchRet) return 'no launcher part'; const P = player, S = __w.I.sockets.ret; JAX.w1s.put('sock'); __w.clear(); await __w.run(60); P.pos.copy(S.pos).addScaledVector(S.up, 1.2); P.vel.set(0, 0, 0); P.grounded = false;
        await __w.run(30 * 9); return { last: LCH.last, aim: S.aim.toArray().map(x => +x.toFixed(1)) }; })()`);
      // FALL OFF: by the node (the underside), jump + hold the jetpack 'up' (away from the ball) until it runs dry; the world takes her; fall to the city
      R.fall = await evA(`(async () => { JAX.w1s.put('node'); __w.clear(); await __w.run(60); const hp0 = player.hp; JET.fuel = JET.max;
        const tr = await __w.run(30 * 30, (i, P) => { if (i === 0) { input.jump = true; input.jumpSide = 'K'; } keys.Space = i > 4 && JET.fuel > 0; });
        __w.clear(); const esc = tr.findIndex(s => s.own === 'W'); return { escapeAtSkin: esc >= 0 ? tr[esc].skin : null, hp0, hp1: player.hp, log: JAX.w1s.W1S.fallLog.slice(-1) }; })()`);
      R.tp = await ev('GF.tpN + " " + (GF.tpLast || "")'); R.errs = errs;
      for (const k in R) console.log(k, JSON.stringify(R[k])); }
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1sphere:', e.message); srv.kill(); process.exit(1); });
