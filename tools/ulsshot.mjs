// tools/ulsshot.mjs -- `node tools/ulsshot.mjs [out-prefix]`: the STEERABLE UP-LAUNCH (12s_uplaunch) frames + numbers, headless, on the ?sb=w1pads slab:
// straight up, a curve left, a full arc forward back into a ground SLAM (golems waiting there), and mode B (a held release launches that way, then steered).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7500 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'images/feedback/uls/uls';
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const c = await b.newContext({ viewport: { width: 420, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await c.newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 200)));
    await p.addInitScript(() => { try { localStorage.setItem('jax.minimap', '0'); } catch (e) {} });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1pads&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.uls && JAX.w1p && JAX.w1p.sb() && JAX.sess && !JAX.sess.sel() && !(JAX.WARMUP && JAX.WARMUP.hold))).catch(() => false)) break; await W(1000); }
    console.error('in play after', Math.round((Date.now() - t0) / 1000), 's'); await W(2000);
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); });
    const P0 = [-50, 240.05, 378];
    const shot = async n => { await p.screenshot({ path: `${OUT}_${n}.png` }); console.error('shot', n); };
    const atT = async t => { for (let i = 0; i < 300; i++) { const s = await p.evaluate(() => { const F = JAX.uls.U.F; return F ? F.t : -1; }); if (s < 0 || s >= t) return s; await W(60); } };
    const landed = async () => { for (let i = 0; i < 300; i++) { if (await p.evaluate(() => !JAX.uls.U.F && !JAX.uls.U.pend && JAX.player.grounded)) return; await W(100); } };
    const setup = async (mode, camOff) => p.evaluate(([P0, mode, camOff]) => { const P = JAX.player, U = JAX.uls.U; U.mode = mode; U.dbgW = null; P.pos.set(...P0); P.vel.set(0, 0, 0); P.yaw = 0; P.grounded = true;
      JAX.camHook = c => { const q = JAX.player.pos; c.position.set(q.x + camOff[0], q.y + camOff[1], q.z + camOff[2]); c.lookAt(q.x + camOff[3], q.y + camOff[4], q.z + camOff[5]); c.updateMatrixWorld(); };   /* (follows her: offset + look offset) */ }, [P0, mode, camOff]);
    const run = async (tag, mode, camOff, dir, steer, times) => { await setup(mode, camOff); await W(1500);
      const ok = await p.evaluate(d => JAX.uls.go(1, d), dir); const trail = [];
      for (const [t, w] of steer) { await atT(t); await p.evaluate(w => { JAX.uls.U.dbgW = w; }, w); }
      for (const t of times) { await atT(t); await shot(tag + '_' + Math.round(t * 100)); }
      await landed(); await p.evaluate(() => { JAX.uls.U.dbgW = null; }); await W(1200); await shot(tag + '_end');
      console.log(JSON.stringify({ tag, ok, last: await p.evaluate(() => JAX.uls.last()), pos: await p.evaluate(() => JAX.player.pos.toArray().map(v => +v.toFixed(1))), alive: await p.evaluate(() => JAX.uls.alive()), err: await p.evaluate(() => JAX.uls.U.err) })); };
    const side = [11, 1.5, 0, 0, .6, 0];   /* from her right side (+x... the arc runs along +z) */
    if (!process.argv.includes('--arc')) await run('up', 'A', side, null, [], [.25, .6]);
    if (!process.argv.includes('--arc')) await run('left', 'A', [0, 2.5, -10, 0, .8, 0], null, [[.12, [.8, 0]], [.5, null]], [.4, .8]);   /* from behind: the stick +x (her left, facing +z) for .4 s */
    await setup('A', side); await W(1500); await p.evaluate(d => JAX.uls.go(1, d), null); await atT(.08); await p.evaluate(() => { JAX.uls.U.dbgW = [0, 1]; });
    await atT(.3); await shot('arc_30'); await atT(.65); await shot('arc_65'); await atT(.85); await p.evaluate(P0 => { for (const dx of [-2.2, 0, 2.2]) JAX.uls.golem(P0[0] + dx, P0[2] + 18.6, P0[1]); }, P0); await atT(.95); await shot('arc_95');
    await landed(); await p.evaluate(() => { JAX.uls.U.dbgW = null; }); await W(300); await shot('arc_end'); await W(900); await shot('arc_end2');
    console.log(JSON.stringify({ tag: 'arc', last: await p.evaluate(() => JAX.uls.last()), golems: await p.evaluate(() => JAX.uls.tg()), err: await p.evaluate(() => JAX.uls.U.err) }));
    if (!process.argv.includes('--arc')) await run('modeB', 'A+B', [9, 3, -6, 0, .6, 0], [0, 1], [[.25, [.8, 0]]], [.2, .6]);
    console.log(JSON.stringify({ tag: 'compiles in play', log: await p.evaluate(() => JAX.CPROG && JAX.CPROG.log ? JAX.CPROG.log.slice(-8) : null) }));
  } finally { await b.close(); srv.kill(); } })();
