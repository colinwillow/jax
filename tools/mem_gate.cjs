#!/usr/bin/env node
// MEMORY GATE (1446, after the 1436/1437 phone kills: "a feature that adds weight gets caught before it ships"). Headless iPhone-13 boot -> title -> 2 heroes
// on the select screen -> STORY -> spawn + 20 s, then sums what an iPhone tab pays for: GPU textures (JAX.mem, real uploads) + CPU geometry buffers (every
// geometry in the scene / stage) + decoded audio (JAX.audioinfo) + JS heap. FAILS (exit 1) if the total is more than 5 % over tools/mem_baseline.json.
//   node tools/mem_gate.cjs            -> check against the baseline
//   node tools/mem_gate.cjs --update   -> measure and WRITE the baseline (on purpose only)
// Needs: node + the playwright package with a Chromium (this repo's cloud sessions have it). ~3-4 min (swiftshader). Not part of check.sh (too slow per push).
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { console.error('mem_gate: playwright not installed'); process.exit(2); }
const ROOT = path.resolve(__dirname, '..'), BASE = path.join(__dirname, 'mem_baseline.json'), UPDATE = process.argv.includes('--update'), TOL = 1.05;
const PORT = 8800 + Math.floor(Math.random() * 100), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await new Promise(r => setTimeout(r, 800)); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
  try { const dev = { ...pw.devices['iPhone 13'] }; delete dev.defaultBrowserType; const c = await b.newContext({ ...dev, viewport: { width: 390, height: 844 } });
    await c.addInitScript(`try { localStorage.setItem('jax.bots', '3'); localStorage.setItem('jax.char', 'cyanb'); } catch (e) {}`);
    const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
    const cdp = await c.newCDPSession(p); await cdp.send('Performance.enable');
    await p.goto('http://localhost:' + PORT + '/index.html?x=' + Date.now()); await p.waitForFunction(() => window.JAX && window.JAX.model && window.JAX.play, null, { timeout: 400000 }); await p.waitForTimeout(6000);
    for (let i = 0; i < 2; i++) { await p.evaluate(() => JAX.sess && JAX.sess.step(1)); await p.waitForTimeout(5000); }
    await p.evaluate(() => JAX.play()); await p.waitForFunction(() => !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold, null, { timeout: 600000 }); await p.waitForTimeout(20000);
    await p.evaluate(() => { if (window.gc) { gc(); gc(); } }); await p.waitForTimeout(800);
    const m = await cdp.send('Performance.getMetrics'), heap = ((m.metrics.find(x => x.name === 'JSHeapUsedSize') || {}).value || 0) / 1048576;
    const r = await p.evaluate(() => { const gs = new Set(); let geo = 0; for (const R of [JAX.scene, JAX.stage]) if (R) R.traverse(o => { const G = o.geometry; if (!G || gs.has(G)) return; gs.add(G); for (const k in G.attributes) geo += (G.attributes[k].array && G.attributes[k].array.byteLength) || 0; if (G.index) geo += G.index.array.byteLength; });
      let aud = 0; try { const A = JAX.audioinfo(); aud = A.pcm || (A.q2 && A.q2.bytes) || 0; } catch (e) {} const M = JAX.mem(3); return { tex: M.mb, ntex: M.n, geo: geo / 1048576, aud: aud / 1048576, top: M.top }; });
    const row = { tex: +r.tex.toFixed(1), geo: +r.geo.toFixed(1), aud: +r.aud.toFixed(1), heap: +heap.toFixed(1) }; row.total = +(row.tex + row.geo + row.aud + row.heap).toFixed(1);
    console.log('mem_gate: spawn+20s', JSON.stringify(row), 'ntex', r.ntex, 'top', JSON.stringify(r.top)); if (errs.length) console.log('mem_gate: page errors:', errs.slice(0, 3).join(' | '));
    if (UPDATE) { fs.writeFileSync(BASE, JSON.stringify({ ...row, at: new Date().toISOString(), note: 'headless iPhone 13 emulation, spawn + 20 s; update on purpose only (node tools/mem_gate.cjs --update)' }, null, 2) + '\n'); console.log('mem_gate: baseline written', BASE); }
    else { let B = null; try { B = JSON.parse(fs.readFileSync(BASE, 'utf8')); } catch (e) {} if (!B) { console.log('mem_gate: no baseline (run with --update)'); process.exitCode = 2; }
      else { const k = row.total / B.total; console.log('mem_gate: baseline', B.total, 'MB, now', row.total, 'MB (' + (k * 100 - 100).toFixed(1) + '%)'); for (const f of ['tex', 'geo', 'aud', 'heap']) console.log('   ', f, B[f], '->', row[f]);
        if (k > TOL) { console.log('mem_gate: FAIL -- more than ' + Math.round((TOL - 1) * 100) + '% over the baseline'); process.exitCode = 1; } else console.log('mem_gate: ok'); } } }
  finally { await b.close(); srv.kill(); } })().catch(e => { console.error('mem_gate: ERROR', e.message); srv.kill(); process.exit(2); });
