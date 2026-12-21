// BLOCKOUT VIEW frames + numbers (src/12y_blockout.js): node tools/blkshot.mjs [label] [--sb=tunnel] [--secs=4]
// Headless iPhone 13 (LOW by phone default). Boots the story city (or ?sb=<name>: tunnel = she starts beside a manhole), waits for play + 10 s, then -- she
// stands still, the SAME camera -- four modes: NORMAL | BLOCKOUT (enemies, fx, dressing off) | + FLAT | + FLAT + LOGIC OVERLAY. Per mode: a frame
// (images/feedback/blk_<label>_<mode>.jpg) and draws / ktris / frame ms (swiftshader: relative only) averaged over --secs. tools/blkshot_<label>.json.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', SB = arg('sb'), SECS = +(arg('secs') || 4);
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }); const W = ms => new Promise(r => setTimeout(r, ms));
let code = 0;
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.bots', '0'], ['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0'], ['jax.blk', '{"on":false,"enemies":true,"fx":true,"dressing":true,"flat":false,"overlay":false}']]) localStorage.setItem(k, v); } catch (e) {}
    const M = window.__bk = { rec: false, n: 0, ms: 0, last: 0, calls: 0, tris: 0, f: 0 }; const tick = t => { requestAnimationFrame(tick); if (M.rec && M.last) { M.n++; M.ms += t - M.last; } M.last = t; }; requestAnimationFrame(tick); });
  const t0 = Date.now(); await page.goto(`http://localhost:${port}/?go=1&noacct${SB ? '&sb=' + SB : ''}&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.blk)).catch(() => false)) break; await W(1000); }
  console.error(`[${label}] in play after ${Math.round((Date.now() - t0) / 1000)} s${SB ? ' (?sb=' + SB + ')' : ''}`); await W(10000);
  await page.evaluate(() => { const R = JAX.renderer, M = window.__bk, inf = R.info, r0 = inf.reset.bind(inf); inf.reset = function () { if (M.rec) { M.calls += inf.render.calls; M.tris += inf.render.triangles; M.f++; } return r0(); };
    const P = JAX.player; M.p = P.pos.clone(); M.yaw = P.yaw; M.hold = setInterval(() => { P.pos.copy(M.p); if (P.vel) P.vel.set(0, 0, 0); P.yaw = M.yaw; }, 16); });
  await page.addStyleTag({ content: '#fpschip, #spkc, #treschip, #pfbcard { display: none !important; }' });
  const modes = [['normal', { on: false }], ['blockout', { on: true, flat: false, overlay: false }], ['flat', { on: true, flat: true, overlay: false }], ['overlay', { on: true, flat: true, overlay: true }]], rows = [];
  for (const [name, set] of modes) {
    const r = await page.evaluate(async ([set, SECS]) => { const B = JAX.blk, M = window.__bk; for (const k in set) B.BLK[k] = set[k]; B.sweep(); if (!set.on) { B.BLK.list = []; B.BLK.swap = []; }
      await new Promise(r => setTimeout(r, 2500)); Object.assign(M, { n: 0, ms: 0, calls: 0, tris: 0, f: 0, last: 0 }); M.rec = true; await new Promise(r => setTimeout(r, SECS * 1000)); M.rec = false;
      const f = Math.max(1, M.f); return { draws: Math.round(M.calls / f), ktris: +(M.tris / f / 1000).toFixed(1), ms: +(M.ms / Math.max(1, M.n)).toFixed(1), progs: JAX.renderer.info.programs.length, stat: B.stat() }; }, [set, SECS]);
    r.mode = name; rows.push(r); const f = `images/feedback/blk_${label}_${name}.jpg`; writeFileSync(path.join(root, f), await page.screenshot({ type: 'jpeg', quality: 82 }));
    console.log(`${name.padEnd(9)} ${String(r.draws).padStart(4)} draws · ${String(r.ktris).padStart(6)}k tris · ${r.ms} ms · ${r.progs} progs · hidden ${r.stat.hidden} · flat ${r.stat.flat} · overlay ${r.stat.overlayLines} lines ${JSON.stringify(r.stat.byKind)}${r.stat.err ? ' · ERR ' + r.stat.err : ''}  -> ${f}`); }
  writeFileSync(path.join(root, 'tools', 'blkshot_' + label + '.json'), JSON.stringify({ label, sb: SB, rows, errs }, null, 1));
  if (errs.length) console.log('page errors:', JSON.stringify(errs.slice(0, 5)));
} catch (e) { console.error('blkshot:', e.message); code = 1; } finally { await browser.close(); srv.kill(); }
process.exit(code);
