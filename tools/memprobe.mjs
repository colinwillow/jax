// MEMORY PROBE for the iPhone title / play / hub crashes (b2273-2274): node tools/memprobe.mjs <label> [--q=go=1] [--root=DIR] [--secs=40] [--rapier=DIR]
// iPhone-13 emulation (LOW). Every 2 s: GPU BUFFER bytes (every gl.bufferData tracked, minus deleted buffers), texture MB (12f GMEM), render buffers MB, live
// programs, JS heap, and the context-lost / restored events. Prints the peak of each and when it happened.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), label = process.argv[2] || 'run', Q = arg('q') || 'go=1', SECS = +(arg('secs') || 40);
const port = 9200 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 160))); page.on('console', m => { const t = m.text(); if (/context|lost|restor/i.test(t)) errs.push('console: ' + t.slice(0, 160)); });
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.bots', '0']]) localStorage.setItem(k, v); } catch (e) {}
    const M = window.__mp = { buf: new Map(), bytes: 0, peak: 0, peakAt: 0, lost: [], big: [] }; const t0 = performance.now();
    for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) { const bb = P.bindBuffer, bd = P.bufferData, db = P.deleteBuffer; const cur = new Map();
      P.bindBuffer = function (t, b) { cur.set(t, b); return bb.call(this, t, b); };
      P.bufferData = function (t, d, u) { const b = cur.get(t), n = typeof d === 'number' ? d : (d && d.byteLength) || 0; if (b) { M.bytes += n - (M.buf.get(b) || 0); M.buf.set(b, n); if (M.bytes > M.peak) { M.peak = M.bytes; M.peakAt = Math.round(performance.now() - t0); } if (n > 4e6) M.big.push([Math.round(performance.now() - t0), +(n / 1e6).toFixed(1)]); } return bd.apply(this, arguments); };
      P.deleteBuffer = function (b) { M.bytes -= M.buf.get(b) || 0; M.buf.delete(b); return db.call(this, b); }; }
    document.addEventListener('webglcontextlost', e => M.lost.push(['lost', Math.round(performance.now() - t0)]), true); document.addEventListener('webglcontextrestored', e => M.lost.push(['restored', Math.round(performance.now() - t0)]), true); });
  await page.goto(`http://localhost:${port}/?${Q}&noacct&x=${Date.now()}`);
  const rows = []; for (let s = 2; s <= SECS; s += 2) { await W(2000); const r = await page.evaluate(() => { const M = window.__mp, J = window.JAX; let tex = -1, rb = -1, progs = -1, geo = -1, st = '';
      try { tex = J.mem ? J.mem(1).mb : -1; } catch (e) {} try { progs = J.renderer.info.programs.length; geo = J.renderer.info.memory.geometries; } catch (e) {} try { st = J.sess ? (J.sess.sel() ? 'title' : 'play') : 'boot'; } catch (e) {}
      return { buf: +(M.bytes / 1e6).toFixed(1), tex, progs, geo, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : -1, st }; }).catch(e => ({ err: String(e).slice(0, 80) })); r.t = s; rows.push(r); }
  const fin = await page.evaluate(() => ({ peak: +(window.__mp.peak / 1e6).toFixed(1), peakAt: window.__mp.peakAt, lost: window.__mp.lost, big: window.__mp.big.slice(0, 12), top: window.JAX && window.JAX.mem ? window.JAX.mem(8).top : null })).catch(e => ({ err: String(e) }));
  console.log(`[${label}] ${Q}`); for (const r of rows) console.log('  ' + JSON.stringify(r)); console.log('  buffers peak', fin.peak, 'MB @', fin.peakAt, 'ms · big buffers', JSON.stringify(fin.big), '· context', JSON.stringify(fin.lost)); console.log('  top textures', JSON.stringify(fin.top)); if (errs.length) console.log('  errors', JSON.stringify(errs.slice(0, 6)));
  writeFileSync(path.join(path.resolve(path.dirname(new URL(import.meta.url).pathname)), `memprobe_${label}.json`), JSON.stringify({ rows, fin, errs }, null, 1));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
