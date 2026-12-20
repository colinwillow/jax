// tools/w1coreshot.mjs -- `node tools/w1coreshot.mjs <outdir> [--climb] [--noshots]`: WORLD 1 piece 1 (the puzzle core tower, src/12s_w1core.js) headless.
// Boots ?sb=w1core, hides the HUD and shoots the tower DEAD / HALF / FULL / OPEN by day and by night from fixed cameras (the start, far, the base),
// printing the frame's draws / tris and the piece's own (JAX.w1core.stat()). --climb: drives her up the south face with the keyboard state at a fixed
// 1/30 s step (his phone's FRAME CAP) -- hold forward, jump whenever she stands within 1 m of the next face -- and prints each ledge she reached.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), climb = process.argv.includes('--climb'), brk = process.argv.includes('--break'), shots = !process.argv.includes('--noshots'); fs.mkdirSync(out, { recursive: true });
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try { const p = await b.newPage({ viewport: { width: 960, height: 600 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|w1core/.test(t)) errs.push(t.slice(0, 300)); });
  await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
  await p.route(/src\/12s_w1core\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
  await p.goto(`http://localhost:${port}/index.html?sb=w1core&go=1&noacct`);
  await p.waitForFunction(() => window.JAX && JAX.w1core && JAX.w1core.W1K.inst && window.LOADDONE && !document.getElementById('load') && window.__ev, null, { timeout: 600000, polling: 500 });
  const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19)); log('booted'); await p.waitForTimeout(4000);
  const R = { stat: await p.evaluate(() => JAX.w1core.stat()), cprogStart: await p.evaluate(() => __ev('typeof CPROG !== "undefined" ? CPROG.n : null')) };
  const C = await p.evaluate(() => { const c = JAX.w1core.W1K.deck.c; return [c.x, c.y, c.z]; });
  if (shots) {
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
      const J = window.JAX, Rr = J.renderer, r0 = Rr.render.bind(Rr); window.__cam = null;
      Rr.render = (sc, cam) => { if (cam === J.camera && window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
        const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: Rr.info.render.calls, tris: Rr.info.render.triangles }; return o; }; });
    const cams = { start: [[0, 3, -70], [0, 34, 0], 62], far: [[-150, 70, -190], [0, 60, 30], 50], base: [[-14, 6, -40], [0, 6, 0], 60], arc: [[95, 25, -30], [24, 30, 40], 60] };
    const shoot = async (name, cam) => { const [q, l, f] = cams[cam]; await p.evaluate(([q, l, f, C]) => { window.__cam = [[q[0] + C[0], q[1] + C[1], q[2] + C[2]], [l[0] + C[0], l[1] + C[1], l[2] + C[2]], f]; }, [q, l, f, C]); await p.waitForTimeout(2500);
      await p.screenshot({ path: path.join(out, 'w1core_' + name + '.png') }); R[name] = await p.evaluate(() => ({ ...window.__info, state: JAX.w1core.state() })); log(name); };
    for (const night of [false, true]) { const tag = night ? '_night' : '_day';
      await p.evaluate(n => { __ev(`TIME.mode = '${n ? 'NIGHT' : 'DAY'}'`); JAX.w1core.reset(); }, night); await p.waitForTimeout(3000);
      await shoot('dead_start' + tag, 'start'); await shoot('dead_far' + tag, 'far');
      await p.evaluate(() => window.dispatchEvent(new CustomEvent('sec:nodeLit', { detail: { sec: 'w1sb', id: 'cube' } }))); await p.waitForFunction(() => JAX.w1core.W1K.inst.I.kA >= 1, null, { timeout: 120000, polling: 500 }); await shoot('half_start' + tag, 'start');
      await p.evaluate(() => window.dispatchEvent(new CustomEvent('sec:nodeLit', { detail: { sec: 'w1sb', id: 'sphere' } }))); await p.waitForFunction(() => JAX.w1core.W1K.inst.I.kB >= 1, null, { timeout: 120000, polling: 500 }); await shoot('full_far' + tag, 'far');
      await p.waitForFunction(() => { const I = JAX.w1core.W1K.inst.I; return I.open && I.kO >= 1; }, null, { timeout: 120000, polling: 500 }); await shoot('open_far' + tag, 'far'); await shoot('open_base' + tag, 'base'); await shoot('open_arc' + tag, 'arc');
      if (!night) R.beamC = await p.evaluate(() => { const m = JAX.w1core.W1K.inst.I.beams[2], U = JAX.w1core.W1K.inst.I.UC; return { vis: m.visible, inScene: !!m.parent, on: U.uOn.value, len: U.uLen.value, bs: m.geometry.boundingSphere && [m.geometry.boundingSphere.center.toArray().map(v => +v.toFixed(1)), +m.geometry.boundingSphere.radius.toFixed(1)], deck: JAX.w1core.W1K.deck.c.toArray().map(v => +v.toFixed(1)) }; }); }
    await p.evaluate(() => { window.__cam = null; JAX.w1core.reset(); __ev(`TIME.mode = 'DAY'`); }); }
  if (brk) { // BREAKABLES: blasts at a face-bay panel (tier 1), a corner buttress (the base) and a ledge lip (20 m), frames before / after, cells + ms, compiles
    if (!shots) await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
      const J = window.JAX, Rr = J.renderer, r0 = Rr.render.bind(Rr); Rr.render = (sc, cam) => { if (cam === J.camera && window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } return r0(sc, cam); }; });
    const cam = [[C[0] - 22, C[1] + 14, C[2] - 52], [C[0] - 4, C[1] + 11, C[2]], 55];
    await p.evaluate(c => { window.__cam = c; __ev(`TIME.mode = 'DAY'`); }, cam); await p.waitForTimeout(3000); await p.screenshot({ path: path.join(out, 'w1core_break_before.png') });
    R.brk = await p.evaluate(async C => { const c0 = __ev('CPROG.n'), out = []; for (const [x, y, z] of [[-6, 14, -13.4 - .5], [13.6, 5, -14.6], [-4, 19.8, -15.2], [6, 13, -13.9]]) { const P = new JAX.THREE.Vector3(C[0] + x, C[1] + y, C[2] + z); __ev('explode')(P, 2.3, 1); for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); out.push(__ev('JSON.stringify(W1K.lastBreak || null)')); }
      for (let i = 0; i < 30; i++) await new Promise(r => requestAnimationFrame(r)); return { blasts: out, broken: __ev('W1K.inst.I.brokenN'), units: __ev('W1K.inst.I.units.length'), cells: __ev('W1K.cellsN'), worstMs: __ev('W1K.cellMs'), cprog: [c0, __ev('CPROG.n')], stat: JAX.w1core.stat() }; }, C);
    await p.waitForTimeout(2500); await p.screenshot({ path: path.join(out, 'w1core_break_after.png') });
    R.melee = await p.evaluate(C => { const V = JAX.THREE.Vector3, cm = __ev('conMelee'), m = { hitT: new Map(), t: 0 }, b0 = __ev('W1K.inst.I.brokenN');
      cm(new V(C[0] - 9, C[1] + 24, C[2] - 12.3), new V(C[0] - 8, C[1] + 24.4, C[2] - 11.75), m, null); const b1 = __ev('W1K.inst.I.brokenN');   /* a swing INTO a tier-2 panel (its collider face at z -11.8: the fist at the face) */
      cm(new V(C[0] + 6, C[1] + 24, C[2] - 13.4), new V(C[0] + 5, C[1] + 24.4, C[2] - 13.0), m, null);   /* a swing 1.2 m off the same face */ return { into: b1 - b0, offWall1m5: __ev('W1K.inst.I.brokenN') - b1, last: __ev('JSON.stringify(W1K.lastBreak)') }; }, C);
    R.revert = await p.evaluate(async C => { const P = __ev('player'), n0 = __ev('W1K.cellsN'), b0 = __ev('W1K.inst.I.brokenN'); __ev('W1K.home.hold = 0'); P.pos.set(C[0] + 60, C[1] + .2, C[2] - 60); P.vel.set(0, 0, 0);
      for (let i = 0; i < 120; i++) { P.pos.set(C[0] + 60, C[1] + .2, C[2] - 60); await new Promise(r => requestAnimationFrame(r)); }
      return { brokenBefore: b0, brokenAfter: __ev('W1K.inst.I.brokenN'), cellsBefore: n0, cellsAfter: __ev('W1K.cellsN'), reverts: __ev('W1K.reverts || 0'), cellsLeft: __ev('W1K.inst.I.units.filter(U => U.broken).reduce((a, U) => a + ((structs.get(U.sid) || { size: 0 }).size), 0)') }; }, C);
    await p.evaluate(c => { window.__cam = [[c[0] - 22, c[1] + 14, c[2] - 52], [c[0] - 4, c[1] + 11, c[2]], 55]; }, C); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(out, 'w1core_break_reverted.png') });
    await p.evaluate(c => { window.__cam = [[c[0] + 14, c[1] + 9, c[2] - 30], [c[0] + 4, c[1] + 9, c[2] - 14], 50]; }, C); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(out, 'w1core_break_close.png') });
    await p.evaluate(() => { window.__cam = null; }); log('break'); }
  if (climb) { // the climb: south face, x = -10 (off the door), from 8 m back
    R.climb = await p.evaluate(() => __ev(`(async () => { const P = player, c = W1K.deck.c, Y = W1K.deck.Y; JAX.dt = 1 / 30; for (const k in keys) keys[k] = false; let evOpen = 0; window.addEventListener('sec:coreOpen', e => { if (e.detail.sec === 'w1sb') evOpen++; });
      P.pos.set(c.x - 10, Y + .01, c.z - 23); P.vel.set(0, 0, 0); P.yaw = camYaw = 0; P.grounded = true; P.wr = null; JET.fuel = 0; W1K.home.hold = 0;
      const sleep = () => new Promise(r => requestAnimationFrame(() => r())), face = k => c.z - W1KT.tiers[k] - HALF, lv = () => Math.round((P.pos.y - Y) / W1KT.tierH * 10) / 10;
      const out = { ledges: [], peak: 0, frames: 0 }; let last = -1, cd = 0;
      let sg = 1, px = P.pos.x, bad = 0; const xt = k => c.x + (k <= 1 ? -10 : -3.5);   /* the column: off the door low down, toward the middle on the narrow upper tiers (she walks the 20 m ledge across) */
      for (let i = 0; i < 30 * 40; i++) { keys.KeyW = true; const h = P.pos.y - Y, k = Math.min(W1KT.tiers.length - 1, Math.max(0, Math.round(h / W1KT.tierH))); cd--;
        const ex = xt(k) - P.pos.x, steer = P.grounded && Math.abs(ex) > .6; keys.KeyA = steer && sg > 0; keys.KeyD = steer && sg < 0; if (steer) { if ((P.pos.x - px) * ex < 0) { if (++bad > 6) { sg = -sg; bad = 0; } } else bad = 0; } px = P.pos.x;
        if (steer) { await sleep(); out.frames++; continue; }
        if (P.grounded && cd <= 0 && P.pos.z > face(k) - 1.0 && k < W1KT.tiers.length) { input.jump = true; input.jumpSide = 'K'; cd = 12; }
        await sleep(); out.frames++; out.peak = Math.max(out.peak, h);
        if (P.grounded) { const g = Math.round(h * 10) / 10; if (Math.abs(g - last) > .5) { out.ledges.push([g, +(i / 30).toFixed(1)]); last = g; } }
        if (P.grounded && h > W1KT.tiers.length * W1KT.tierH - 1.2) { out.top = +(i / 30).toFixed(1); for (let q = 0; q < 20; q++) await sleep(); break; } }
      out.sg = sg; for (const k in keys) keys[k] = false; out.peak = +out.peak.toFixed(2); out.end = [+(P.pos.x - c.x).toFixed(1), +(P.pos.y - Y).toFixed(1), +(P.pos.z - c.z).toFixed(1)];
      // the events: light both, wait for the open
      window.dispatchEvent(new CustomEvent('sec:nodeLit', { detail: { sec: 'w1sb', id: 'cube' } })); window.dispatchEvent(new CustomEvent('sec:nodeLit', { detail: { sec: 'w1sb', id: 'sphere' } }));
      for (let q = 0; q < 30 * 5; q++) await sleep(); out.state = JAX.w1core.state(); out.coreOpenEvents = evOpen; out.doorCollider = STATIC.includes(W1K.inst.I.doorBox); return out; })()`)); log('climb'); }
  R.cprogEnd = await p.evaluate(() => __ev('typeof CPROG !== "undefined" ? [CPROG.n, CPROG.log.slice(-6).map(l => l[1] + " / " + l[2])] : null'));
  R.errs = errs.slice(0, 8); console.log(JSON.stringify(R, null, 1));
} finally { await b.close(); srv.kill(); }
